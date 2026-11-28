-- ============================================================
-- QUÉX - RF07 (Pagamento) e RF01.1.8 (Rejeitar pagamento)
-- ============================================================
-- Migration idempotente. Não remove tabelas, colunas nem dados.
--
-- RF07
--   * Formas aceitas: pix, cartao, boleto e dinheiro.
--   * Dinheiro é pago em mãos ao vendedor, na retirada: só vale para
--     pedidos de um único vendedor com retirada em mãos.
--   * O pagamento nasce 'pendente'. O pedido só sai de
--     'aguardando_pagamento' depois de uma confirmação válida:
--       - pix, cartão e boleto: confirmação do provedor (hoje, o mock);
--       - dinheiro: o vendedor confirma que recebeu.
--
-- RF01.1.8
--   * O vendedor do pedido pode rejeitar um pagamento pendente.
--   * Ficam registrados: status 'rejeitado' (equivale a REJECTED),
--     quem rejeitou, o motivo (opcional) e a data da ação.
--   * Rejeitar cancela o pedido e devolve o estoque, para que uma
--     recusa nunca aprove o pedido.
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. COLUNAS DE AUDITORIA DO PAGAMENTO
-- ------------------------------------------------------------

alter table public.pagamento
  add column if not exists rejeitado_por integer,
  add column if not exists motivo_rejeicao varchar(500),
  add column if not exists data_rejeicao timestamptz,
  add column if not exists confirmado_por integer;

do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conname = 'fk_pagamento_rejeitado_por_rf07'
       and conrelid = 'public.pagamento'::regclass
  ) then
    alter table public.pagamento
      add constraint fk_pagamento_rejeitado_por_rf07
      foreign key (rejeitado_por)
      references public.usuario(id)
      on delete set null;
  end if;

  if not exists (
    select 1 from pg_constraint
     where conname = 'fk_pagamento_confirmado_por_rf07'
       and conrelid = 'public.pagamento'::regclass
  ) then
    alter table public.pagamento
      add constraint fk_pagamento_confirmado_por_rf07
      foreign key (confirmado_por)
      references public.usuario(id)
      on delete set null;
  end if;

  -- NOT VALID: vale para linhas novas e alteradas, sem reprovar
  -- pagamentos antigos que usem outra grafia.
  if not exists (
    select 1 from pg_constraint
     where conname = 'chk_pagamento_forma_rf07'
       and conrelid = 'public.pagamento'::regclass
  ) then
    alter table public.pagamento
      add constraint chk_pagamento_forma_rf07
      check (forma_pagamento in ('pix', 'cartao', 'dinheiro', 'boleto'))
      not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
     where conname = 'chk_pagamento_status_rf07'
       and conrelid = 'public.pagamento'::regclass
  ) then
    alter table public.pagamento
      add constraint chk_pagamento_status_rf07
      check (status in ('pendente', 'aprovado', 'rejeitado'))
      not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
     where conname = 'chk_pagamento_rejeicao_rf07'
       and conrelid = 'public.pagamento'::regclass
  ) then
    alter table public.pagamento
      add constraint chk_pagamento_rejeicao_rf07
      check (status <> 'rejeitado' or data_rejeicao is not null)
      not valid;
  end if;
end
$$;

-- ------------------------------------------------------------
-- 2. CHECKOUT ATÔMICO COM AS QUATRO FORMAS DE PAGAMENTO
--    (mesma função do Módulo 11; mudam só as formas aceitas
--     e a regra do dinheiro)
-- ------------------------------------------------------------

create or replace function public.criar_pedido_atomico(
  p_comprador_id integer,
  p_itens jsonb,
  p_entregas jsonb,
  p_forma_pagamento varchar,
  p_gateway_id varchar,
  p_link_pagamento text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cart_id integer;
  v_buyer_address text;
  v_buyer_lat numeric;
  v_buyer_lng numeric;
  v_seller_count integer;
  v_delivery_count integer;
  v_tax_percent numeric(6,3);
  v_order_id integer;
  v_payment_id integer;
  v_product_total numeric(12,2) := 0;
  v_shipping_total numeric(12,2) := 0;
  v_grand_total numeric(12,2) := 0;

  v_json jsonb;
  v_delivery_json jsonb;

  v_product_id integer;
  v_quantity integer;
  v_seller_id integer;
  v_shipping_type varchar;
  v_distance numeric;
  v_shipping_value numeric;
  v_rate numeric;
  v_effective_price numeric;
  v_subtotal numeric;
  v_seller_product_total numeric;
  v_fee numeric;

  v_cart_quantity integer;
  v_stock integer;
  v_active boolean;
  v_original_price numeric;
  v_promotional_price numeric;
  v_promotion_expires timestamptz;
begin
  if p_comprador_id is null then
    raise exception 'Comprador inválido.' using errcode = '22023';
  end if;

  if jsonb_typeof(p_itens) <> 'array'
     or jsonb_array_length(p_itens) = 0 then
    raise exception 'O checkout não possui itens.' using errcode = '22023';
  end if;

  if jsonb_typeof(p_entregas) <> 'array'
     or jsonb_array_length(p_entregas) = 0 then
    raise exception 'As opções de entrega não foram informadas.' using errcode = '22023';
  end if;

  if lower(trim(coalesce(p_forma_pagamento, '')))
     not in ('pix', 'cartao', 'dinheiro', 'boleto') then
    raise exception 'Forma de pagamento inválida.' using errcode = '22023';
  end if;

  if coalesce(trim(p_gateway_id), '') = '' then
    raise exception 'Identificador do pagamento inválido.' using errcode = '22023';
  end if;

  select
    u.endereco,
    u.lat,
    u.lng
    into
      v_buyer_address,
      v_buyer_lat,
      v_buyer_lng
    from public.usuario u
    join public.comprador c
      on c.id = u.id
   where u.id = p_comprador_id
     and u.is_active = true
     and u.banido_em is null;

  if not found then
    raise exception 'Comprador não encontrado ou inativo.' using errcode = '23503';
  end if;

  if v_buyer_lat is null or v_buyer_lng is null then
    raise exception 'O endereço do comprador não possui coordenadas.' using errcode = '22023';
  end if;

  if coalesce(btrim(v_buyer_address), '') = '' then
    raise exception 'O comprador não possui endereço completo.' using errcode = '22023';
  end if;

  select id
    into v_cart_id
    from public.carrinho
   where comprador_id = p_comprador_id
   for update;

  if v_cart_id is null then
    raise exception 'Carrinho não encontrado.' using errcode = 'P0001';
  end if;

  if (
    select count(*)
      from public.item_carrinho
     where carrinho_id = v_cart_id
  ) <> jsonb_array_length(p_itens) then
    raise exception 'O carrinho mudou. Atualize o checkout.' using errcode = 'P0001';
  end if;

  select count(distinct p.vendedor_id)
    into v_seller_count
    from public.item_carrinho ic
    join public.produto p
      on p.id = ic.produto_id
   where ic.carrinho_id = v_cart_id;

  if v_seller_count <= 0 then
    raise exception 'Seu carrinho está vazio.' using errcode = 'P0001';
  end if;

  if jsonb_array_length(p_entregas) <> v_seller_count then
    raise exception 'Escolha uma opção de entrega para cada vendedor.' using errcode = '22023';
  end if;

  select count(*)
    into v_delivery_count
    from (
      select distinct (item->>'vendedor_id')::integer
        from jsonb_array_elements(p_entregas) item
    ) choices;

  if v_delivery_count <> v_seller_count then
    raise exception 'As opções de entrega possuem vendedores duplicados ou ausentes.' using errcode = '22023';
  end if;

  -- RF07: dinheiro é pago em mãos ao vendedor, na retirada.
  -- Por isso só vale com um único vendedor e sem entrega.
  if lower(trim(p_forma_pagamento)) = 'dinheiro' then
    if v_seller_count <> 1 then
      raise exception 'Pagamento em dinheiro só vale para pedidos de um único vendedor.' using errcode = '22023';
    end if;

    if exists (
      select 1
        from jsonb_array_elements(p_entregas) item
       where lower(trim(coalesce(item->>'tipo_frete', ''))) <> 'retirada'
    ) then
      raise exception 'Pagamento em dinheiro só vale para retirada em mãos.' using errcode = '22023';
    end if;
  end if;

  -- Validação e recálculo de cada item com os preços atuais do banco.
  for v_json in
    select value
      from jsonb_array_elements(p_itens)
  loop
    v_product_id := nullif(v_json->>'produto_id', '')::integer;
    v_quantity := nullif(v_json->>'quantidade', '')::integer;

    if v_product_id is null
       or v_quantity is null
       or v_quantity <= 0 then
      raise exception 'Item de checkout inválido.' using errcode = '22023';
    end if;

    select
      ic.quantidade,
      p.quantidade,
      p.ativo,
      p.preco,
      p.preco_promocional,
      p.promocao_expira_em
      into
        v_cart_quantity,
        v_stock,
        v_active,
        v_original_price,
        v_promotional_price,
        v_promotion_expires
      from public.item_carrinho ic
      join public.produto p
        on p.id = ic.produto_id
     where ic.carrinho_id = v_cart_id
       and ic.produto_id = v_product_id
     for update of ic, p;

    if not found then
      raise exception 'Um item não pertence ao seu carrinho.' using errcode = 'P0001';
    end if;

    if v_cart_quantity <> v_quantity then
      raise exception 'A quantidade de um item mudou. Atualize o checkout.' using errcode = 'P0001';
    end if;

    if not v_active then
      raise exception 'Um produto não está mais disponível.' using errcode = 'P0001';
    end if;

    if v_quantity > v_stock then
      raise exception 'Estoque insuficiente para um dos produtos.' using errcode = 'P0001';
    end if;

    v_effective_price :=
      case
        when v_promotional_price is not null
         and v_promotion_expires is not null
         and v_promotion_expires > current_timestamp
         and v_promotional_price > 0
         and v_promotional_price < v_original_price
        then v_promotional_price
        else v_original_price
      end;

    v_product_total :=
      v_product_total +
      round((v_quantity * v_effective_price)::numeric, 2);
  end loop;

  -- Validação e recálculo de frete usando a distância confiável obtida
  -- pelo backend via OpenRouteService e a tarifa ATUAL do vendedor no banco.
  for v_delivery_json in
    select value
      from jsonb_array_elements(p_entregas)
  loop
    v_seller_id :=
      nullif(v_delivery_json->>'vendedor_id', '')::integer;

    v_shipping_type :=
      lower(trim(coalesce(v_delivery_json->>'tipo_frete', '')));

    if v_seller_id is null
       or v_shipping_type not in ('retirada', 'entrega') then
      raise exception 'Opção de entrega inválida.' using errcode = '22023';
    end if;

    if not exists (
      select 1
        from public.item_carrinho ic
        join public.produto p
          on p.id = ic.produto_id
       where ic.carrinho_id = v_cart_id
         and p.vendedor_id = v_seller_id
    ) then
      raise exception 'Vendedor inválido para este carrinho.' using errcode = '22023';
    end if;

    if v_shipping_type = 'entrega' then
      select valor_por_km
        into v_rate
        from public.vendedor
       where id = v_seller_id
         and entrega_disponivel = true
         and valor_por_km > 0;

      if not found then
        raise exception 'Um vendedor não oferece mais entrega.' using errcode = 'P0001';
      end if;

      if not exists (
        select 1
          from public.usuario u
         where u.id = v_seller_id
           and u.lat is not null
           and u.lng is not null
      ) then
        raise exception 'O endereço de um vendedor não possui coordenadas.' using errcode = 'P0001';
      end if;

      v_distance :=
        nullif(v_delivery_json->>'distancia_km', '')::numeric;

      if v_distance is null or v_distance <= 0 then
        raise exception 'Distância de entrega inválida.' using errcode = '22023';
      end if;

      v_shipping_value :=
        round((v_distance * v_rate)::numeric, 2);

      v_shipping_total :=
        v_shipping_total + v_shipping_value;
    end if;
  end loop;

  select taxa_percentual
    into v_tax_percent
    from public.configuracao_plataforma
   order by id asc
   limit 1;

  v_tax_percent := coalesce(v_tax_percent, 5.0);
  v_product_total := round(v_product_total, 2);
  v_shipping_total := round(v_shipping_total, 2);
  v_grand_total := round(v_product_total + v_shipping_total, 2);

  insert into public.pedido (
    comprador_id,
    status,
    data_criacao,
    subtotal_produtos,
    valor_frete,
    valor_total
  )
  values (
    p_comprador_id,
    'aguardando_pagamento',
    current_timestamp,
    v_product_total,
    v_shipping_total,
    v_grand_total
  )
  returning id into v_order_id;

  -- Itens + baixa de estoque, ainda dentro da mesma transação.
  for v_json in
    select value
      from jsonb_array_elements(p_itens)
  loop
    v_product_id := (v_json->>'produto_id')::integer;
    v_quantity := (v_json->>'quantidade')::integer;

    select
      p.preco,
      p.preco_promocional,
      p.promocao_expira_em
      into
        v_original_price,
        v_promotional_price,
        v_promotion_expires
      from public.produto p
     where p.id = v_product_id;

    v_effective_price :=
      case
        when v_promotional_price is not null
         and v_promotion_expires is not null
         and v_promotion_expires > current_timestamp
         and v_promotional_price > 0
         and v_promotional_price < v_original_price
        then v_promotional_price
        else v_original_price
      end;

    v_subtotal :=
      round((v_quantity * v_effective_price)::numeric, 2);

    insert into public.pedido_item (
      pedido_id,
      produto_id,
      quantidade,
      preco_unitario,
      subtotal
    )
    values (
      v_order_id,
      v_product_id,
      v_quantity,
      v_effective_price,
      v_subtotal
    );

    update public.produto
       set quantidade = quantidade - v_quantity
     where id = v_product_id;
  end loop;

  -- Uma entrega/retirada por vendedor.
  for v_delivery_json in
    select value
      from jsonb_array_elements(p_entregas)
  loop
    v_seller_id := (v_delivery_json->>'vendedor_id')::integer;
    v_shipping_type := lower(v_delivery_json->>'tipo_frete');

    if v_shipping_type = 'entrega' then
      select valor_por_km
        into v_rate
        from public.vendedor
       where id = v_seller_id;

      v_distance :=
        (v_delivery_json->>'distancia_km')::numeric;

      v_shipping_value :=
        round((v_distance * v_rate)::numeric, 2);
    else
      v_distance := null;
      v_shipping_value := 0;
    end if;

    insert into public.entrega (
      pedido_id,
      vendedor_id,
      endereco_destino,
      data_agendada,
      codigo_rastreio,
      status,
      via_food,
      tipo_frete,
      valor_frete,
      distancia_km
    )
    values (
      v_order_id,
      v_seller_id,
      case
        when v_shipping_type = 'entrega'
        then v_buyer_address
        else 'Retirada em mãos'
      end,
      null,
      null,
      'aguardando_pagamento',
      false,
      v_shipping_type,
      v_shipping_value,
      v_distance
    );
  end loop;

  -- Taxa por vendedor. Ela é RETIDA do vendedor e não adicionada ao comprador.
  for v_seller_id in
    select distinct p.vendedor_id
      from public.item_carrinho ic
      join public.produto p
        on p.id = ic.produto_id
     where ic.carrinho_id = v_cart_id
  loop
    select
      round(
        sum(
          ic.quantidade *
          case
            when p.preco_promocional is not null
             and p.promocao_expira_em is not null
             and p.promocao_expira_em > current_timestamp
             and p.preco_promocional > 0
             and p.preco_promocional < p.preco
            then p.preco_promocional
            else p.preco
          end
        )::numeric,
        2
      )
      into v_seller_product_total
      from public.item_carrinho ic
      join public.produto p
        on p.id = ic.produto_id
     where ic.carrinho_id = v_cart_id
       and p.vendedor_id = v_seller_id;

    v_seller_product_total :=
      coalesce(v_seller_product_total, 0);

    v_fee :=
      round(
        (
          v_seller_product_total *
          (v_tax_percent / 100)
        )::numeric,
        2
      );

    insert into public.receita_plataforma (
      pedido_id,
      vendedor_id,
      valor_produto,
      valor_taxa,
      percentual_aplicado,
      data_criacao
    )
    values (
      v_order_id,
      v_seller_id,
      v_seller_product_total,
      v_fee,
      v_tax_percent,
      current_timestamp
    );
  end loop;

  insert into public.pagamento (
    pedido_id,
    forma_pagamento,
    valor,
    data_pagamento,
    status,
    gateway_id,
    link_pagamento,
    data_aprovacao
  )
  values (
    v_order_id,
    lower(trim(p_forma_pagamento)),
    v_grand_total,
    null,
    'pendente',
    trim(p_gateway_id),
    p_link_pagamento,
    null
  )
  returning id into v_payment_id;

  delete from public.item_carrinho
   where carrinho_id = v_cart_id;

  update public.carrinho
     set valor_total = 0
   where id = v_cart_id;

  return jsonb_build_object(
    'id', v_order_id,
    'comprador_id', p_comprador_id,
    'status', 'aguardando_pagamento',
    'subtotal_produtos', v_product_total,
    'valor_frete', v_shipping_total,
    'valor_total', v_grand_total,
    'pagamento_id', v_payment_id
  );
end;
$$;

revoke execute
  on function public.criar_pedido_atomico(integer, jsonb, jsonb, varchar, varchar, text)
  from public, anon, authenticated;

grant execute
  on function public.criar_pedido_atomico(integer, jsonb, jsonb, varchar, varchar, text)
  to service_role;

-- ------------------------------------------------------------
-- 3. CONFIRMAÇÃO DO PROVEDOR (MOCK): NUNCA APROVA DINHEIRO
-- ------------------------------------------------------------

create or replace function public.confirmar_pagamento_mock(
  p_pedido_id integer,
  p_comprador_id integer,
  p_gateway_id varchar
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment record;
  v_order record;
begin
  select *
    into v_order
    from public.pedido
   where id = p_pedido_id
     and comprador_id = p_comprador_id
   for update;

  if not found then
    raise exception 'Pedido não encontrado.' using errcode = 'P0001';
  end if;

  select *
    into v_payment
    from public.pagamento
   where pedido_id = p_pedido_id
     and gateway_id = p_gateway_id
   for update;

  if not found then
    raise exception 'Pagamento não encontrado.' using errcode = 'P0001';
  end if;

  if v_payment.forma_pagamento = 'dinheiro' then
    raise exception 'Pagamento em dinheiro é confirmado pelo vendedor, na retirada.' using errcode = 'P0001';
  end if;

  if v_payment.status = 'aprovado' then
    return jsonb_build_object(
      'pedido_id', p_pedido_id,
      'gateway_id', p_gateway_id,
      'status', 'aprovado'
    );
  end if;

  if v_payment.status = 'rejeitado' then
    raise exception 'Este pagamento foi rejeitado e não pode mais ser aprovado.' using errcode = 'P0001';
  end if;

  if v_payment.status <> 'pendente' then
    raise exception 'Este pagamento não está pendente.' using errcode = 'P0001';
  end if;

  if v_order.status <> 'aguardando_pagamento' then
    raise exception 'O pedido não está aguardando pagamento.' using errcode = 'P0001';
  end if;

  update public.pagamento
     set status = 'aprovado',
         data_aprovacao = current_timestamp,
         data_pagamento = current_timestamp
   where id = v_payment.id;

  update public.pedido
     set status = 'em_preparo'
   where id = p_pedido_id;

  update public.entrega
     set status = 'em_preparo'
   where pedido_id = p_pedido_id;

  return jsonb_build_object(
    'pedido_id', p_pedido_id,
    'gateway_id', p_gateway_id,
    'status', 'aprovado',
    'pedido_status', 'em_preparo',
    'aprovado_em', current_timestamp
  );
end;
$$;

revoke execute
  on function public.confirmar_pagamento_mock(integer, integer, varchar)
  from public, anon, authenticated;

grant execute
  on function public.confirmar_pagamento_mock(integer, integer, varchar)
  to service_role;

-- ------------------------------------------------------------
-- 4. VENDEDOR CONFIRMA O RECEBIMENTO EM DINHEIRO (RF07)
-- ------------------------------------------------------------

create or replace function public.confirmar_pagamento_dinheiro(
  p_pedido_id integer,
  p_vendedor_id integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment record;
  v_order record;
begin
  select *
    into v_order
    from public.pedido
   where id = p_pedido_id
   for update;

  if not found then
    raise exception 'Pedido não encontrado.' using errcode = 'P0001';
  end if;

  if not exists (
    select 1
      from public.entrega e
     where e.pedido_id = p_pedido_id
       and e.vendedor_id = p_vendedor_id
  ) then
    raise exception 'Este pedido não pertence à sua loja.' using errcode = '42501';
  end if;

  select *
    into v_payment
    from public.pagamento
   where pedido_id = p_pedido_id
   for update;

  if not found then
    raise exception 'Pagamento não encontrado.' using errcode = 'P0001';
  end if;

  if v_payment.forma_pagamento <> 'dinheiro' then
    raise exception 'Só pagamentos em dinheiro são confirmados pelo vendedor.' using errcode = 'P0001';
  end if;

  if v_payment.status <> 'pendente' then
    raise exception 'Este pagamento não está mais pendente.' using errcode = 'P0001';
  end if;

  if v_order.status <> 'aguardando_pagamento' then
    raise exception 'O pedido não está aguardando pagamento.' using errcode = 'P0001';
  end if;

  update public.pagamento
     set status = 'aprovado',
         data_aprovacao = current_timestamp,
         data_pagamento = current_timestamp,
         confirmado_por = p_vendedor_id
   where id = v_payment.id;

  update public.pedido
     set status = 'em_preparo'
   where id = p_pedido_id;

  update public.entrega
     set status = 'em_preparo'
   where pedido_id = p_pedido_id;

  return jsonb_build_object(
    'pedido_id', p_pedido_id,
    'status', 'aprovado',
    'pedido_status', 'em_preparo',
    'aprovado_em', current_timestamp
  );
end;
$$;

revoke execute
  on function public.confirmar_pagamento_dinheiro(integer, integer)
  from public, anon, authenticated;

grant execute
  on function public.confirmar_pagamento_dinheiro(integer, integer)
  to service_role;

-- ------------------------------------------------------------
-- 5. VENDEDOR REJEITA UM PAGAMENTO PENDENTE (RF01.1.8)
-- ------------------------------------------------------------

create or replace function public.rejeitar_pagamento(
  p_pedido_id integer,
  p_vendedor_id integer,
  p_motivo text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment record;
  v_order record;
  v_reason text := nullif(btrim(coalesce(p_motivo, '')), '');
  v_now timestamptz := current_timestamp;
begin
  if v_reason is not null and char_length(v_reason) > 500 then
    raise exception 'O motivo pode ter no máximo 500 caracteres.' using errcode = '22023';
  end if;

  select *
    into v_order
    from public.pedido
   where id = p_pedido_id
   for update;

  if not found then
    raise exception 'Pedido não encontrado.' using errcode = 'P0001';
  end if;

  if not exists (
    select 1
      from public.entrega e
     where e.pedido_id = p_pedido_id
       and e.vendedor_id = p_vendedor_id
  ) then
    raise exception 'Este pedido não pertence à sua loja.' using errcode = '42501';
  end if;

  -- Rejeitar cancela o pedido inteiro. Com mais de um vendedor, um deles
  -- cancelaria as vendas dos outros, então só vale para vendedor único.
  if (
    select count(distinct e.vendedor_id)
      from public.entrega e
     where e.pedido_id = p_pedido_id
  ) <> 1 then
    raise exception 'Pedidos com mais de um vendedor não podem ter o pagamento rejeitado por um vendedor.' using errcode = '42501';
  end if;

  select *
    into v_payment
    from public.pagamento
   where pedido_id = p_pedido_id
   for update;

  if not found then
    raise exception 'Pagamento não encontrado.' using errcode = 'P0001';
  end if;

  if v_payment.status = 'rejeitado' then
    raise exception 'Este pagamento já foi rejeitado.' using errcode = 'P0001';
  end if;

  if v_payment.status <> 'pendente' then
    raise exception 'Só é possível rejeitar um pagamento pendente.' using errcode = 'P0001';
  end if;

  if v_order.status <> 'aguardando_pagamento' then
    raise exception 'O pedido não está aguardando pagamento.' using errcode = 'P0001';
  end if;

  update public.pagamento
     set status = 'rejeitado',
         rejeitado_por = p_vendedor_id,
         motivo_rejeicao = v_reason,
         data_rejeicao = v_now
   where id = v_payment.id;

  -- Devolve ao estoque o que o checkout tinha reservado.
  update public.produto p
     set quantidade = p.quantidade + reservado.total
    from (
      select pi.produto_id, sum(pi.quantidade) as total
        from public.pedido_item pi
       where pi.pedido_id = p_pedido_id
       group by pi.produto_id
    ) reservado
   where p.id = reservado.produto_id;

  update public.pedido
     set status = 'cancelado'
   where id = p_pedido_id;

  update public.entrega
     set status = 'cancelado'
   where pedido_id = p_pedido_id;

  if to_regprocedure(
    'public.quex_notificar_mod13(integer,varchar,varchar,text,varchar)'
  ) is not null then
    perform public.quex_notificar_mod13(
      v_order.comprador_id,
      'pedido_atualizado',
      'Pagamento rejeitado',
      'O vendedor rejeitou o pagamento do pedido #' || p_pedido_id ||
        '. O pedido foi cancelado e nada foi cobrado.',
      '/orders/' || p_pedido_id
    );
  end if;

  return jsonb_build_object(
    'pedido_id', p_pedido_id,
    'status', 'rejeitado',
    'pedido_status', 'cancelado',
    'rejeitado_por', p_vendedor_id,
    'motivo_rejeicao', v_reason,
    'data_rejeicao', v_now
  );
end;
$$;

revoke execute
  on function public.rejeitar_pagamento(integer, integer, text)
  from public, anon, authenticated;

grant execute
  on function public.rejeitar_pagamento(integer, integer, text)
  to service_role;

commit;

notify pgrst, 'reload schema';
