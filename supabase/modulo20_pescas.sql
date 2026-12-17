-- ============================================================
-- QUÉX · Módulo 20 · Pescas (lotes com data e validade)
--
-- O vendedor cadastra o produto uma vez (nome, preço, fotos) e, a cada
-- pesca, registra quanto pescou, em que dia e até quando a pesca é boa.
-- O comprador escolhe a pesca (o dia) e a quantidade.
--
-- - produto_lote: as pescas. Uma pesca sai de venda sozinha depois de
--   valido_ate (data de São Paulo) ou quando o vendedor a encerra.
-- - produto.quantidade passa a ser SEMPRE a soma das pescas à venda,
--   calculada por gatilho. Qualquer escrita direta nela é recalculada.
-- - Cancelar uma entrega (por qualquer caminho) devolve as quantidades
--   às pescas de onde saíram.
-- - O estoque atual de cada produto vira uma pesca de hoje, boa por 2 dias.
-- - criar_pedido_atomico passa a exigir a pesca de cada item.
--
-- Rode inteiro no SQL Editor do Supabase. Pode rodar de novo sem problema.
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. "Hoje" no fuso de Santa Catarina
-- ------------------------------------------------------------

create or replace function public.quex_hoje()
returns date
language sql
stable
as $$
  select (now() at time zone 'America/Sao_Paulo')::date
$$;

-- ------------------------------------------------------------
-- 2. Tabela das pescas
-- ------------------------------------------------------------

create table if not exists public.produto_lote (
  id bigserial primary key,
  produto_id integer not null
    references public.produto(id) on delete cascade,
  data_pesca date not null,
  valido_ate date not null,
  quantidade integer not null default 0,
  quantidade_inicial integer not null,
  criado_em timestamptz not null default now(),
  encerrado_em timestamptz,
  vencido_em timestamptz,
  constraint chk_produto_lote_quantidade check (quantidade >= 0),
  constraint chk_produto_lote_inicial check (quantidade_inicial > 0),
  constraint chk_produto_lote_datas check (valido_ate >= data_pesca)
);

create index if not exists ix_produto_lote_produto
  on public.produto_lote (produto_id, valido_ate);

create index if not exists ix_produto_lote_vencer
  on public.produto_lote (valido_ate)
  where vencido_em is null and encerrado_em is null;

-- Só o servidor (service_role) acessa, como as demais tabelas.
alter table public.produto_lote enable row level security;

alter table public.item_carrinho
  add column if not exists lote_id bigint
    references public.produto_lote(id) on delete cascade;

alter table public.pedido_item
  add column if not exists lote_id bigint
    references public.produto_lote(id) on delete set null;

-- Um produto pode estar no carrinho em mais de uma pesca (dias diferentes).
drop index if exists public.ux_item_carrinho_produto;

create unique index if not exists ux_item_carrinho_lote
  on public.item_carrinho (carrinho_id, produto_id, coalesce(lote_id, 0));

-- ------------------------------------------------------------
-- 3. Estoque atual vira a pesca de hoje (boa por 2 dias)
--    Só roda para produtos que ainda não têm nenhuma pesca.
-- ------------------------------------------------------------

insert into public.produto_lote (
  produto_id, data_pesca, valido_ate, quantidade, quantidade_inicial
)
select p.id,
       public.quex_hoje(),
       public.quex_hoje() + 2,
       p.quantidade,
       p.quantidade
  from public.produto p
 where p.quantidade > 0
   and not exists (
     select 1 from public.produto_lote l where l.produto_id = p.id
   );

-- Itens que já estavam no carrinho passam a apontar para essa pesca.
update public.item_carrinho ic
   set lote_id = l.id
  from (
    select distinct on (produto_id) id, produto_id
      from public.produto_lote
     order by produto_id, id
  ) l
 where ic.lote_id is null
   and l.produto_id = ic.produto_id;

-- ------------------------------------------------------------
-- 4. produto.quantidade = soma das pescas à venda
-- ------------------------------------------------------------

create or replace function public.quex_estoque_produto(p_produto_id integer)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(sum(l.quantidade), 0)::integer
    from public.produto_lote l
   where l.produto_id = p_produto_id
     and l.encerrado_em is null
     and l.valido_ate >= public.quex_hoje()
$$;

create or replace function public.quex_produto_estoque_das_pescas()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.quantidade := public.quex_estoque_produto(new.id);
  return new;
end;
$$;

drop trigger if exists trg_produto_estoque_das_pescas on public.produto;
create trigger trg_produto_estoque_das_pescas
  before insert or update on public.produto
  for each row
  execute function public.quex_produto_estoque_das_pescas();

create or replace function public.quex_pesca_atualiza_produto()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- A atualização "vazia" faz o gatilho do produto recalcular o total.
  update public.produto
     set quantidade = quantidade
   where id = coalesce(new.produto_id, old.produto_id);

  if tg_op = 'UPDATE' and new.produto_id <> old.produto_id then
    update public.produto
       set quantidade = quantidade
     where id = old.produto_id;
  end if;

  return null;
end;
$$;

drop trigger if exists trg_pesca_atualiza_produto on public.produto_lote;
create trigger trg_pesca_atualiza_produto
  after insert or update or delete on public.produto_lote
  for each row
  execute function public.quex_pesca_atualiza_produto();

-- Acerta os totais agora (produtos sem pesca ficam com 0).
update public.produto set quantidade = quantidade;

-- ------------------------------------------------------------
-- 5. Pescas vencidas saem do total
--    O servidor chama esta função de tempos em tempos (ao listar produtos
--    e ao abrir o carrinho). Ela só marca; não apaga nada.
-- ------------------------------------------------------------

create or replace function public.quex_vencer_pescas()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  update public.produto_lote
     set vencido_em = now()
   where vencido_em is null
     and valido_ate < public.quex_hoje();

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke execute on function public.quex_vencer_pescas() from public, anon, authenticated;
grant execute on function public.quex_vencer_pescas() to service_role;

-- ------------------------------------------------------------
-- 6. Cancelou a entrega? As quantidades voltam para as pescas.
--    Vale para rejeitar pagamento, cancelamento do vendedor e do
--    comprador. As funções antigas ainda somam direto no produto, mas
--    o gatilho do item 4 recalcula, então não há soma em dobro.
-- ------------------------------------------------------------

create or replace function public.quex_devolver_pescas_entrega()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item record;
  v_lot_id bigint;
begin
  for v_item in
    select pi.produto_id, pi.lote_id, pi.quantidade
      from public.pedido_item pi
      join public.produto p on p.id = pi.produto_id
     where pi.pedido_id = new.pedido_id
       and p.vendedor_id = new.vendedor_id
  loop
    v_lot_id := null;

    if v_item.lote_id is not null then
      select id into v_lot_id
        from public.produto_lote
       where id = v_item.lote_id;
    end if;

    -- Pedido de antes das pescas: volta para a pesca mais nova do produto,
    -- ou vira uma pesca de hoje (2 dias) se o produto não tiver nenhuma.
    if v_lot_id is null then
      select id into v_lot_id
        from public.produto_lote
       where produto_id = v_item.produto_id
         and encerrado_em is null
       order by data_pesca desc, id desc
       limit 1;
    end if;

    if v_lot_id is null then
      insert into public.produto_lote (
        produto_id, data_pesca, valido_ate, quantidade, quantidade_inicial
      )
      values (
        v_item.produto_id,
        public.quex_hoje(),
        public.quex_hoje() + 2,
        v_item.quantidade,
        v_item.quantidade
      );
    else
      update public.produto_lote
         set quantidade = quantidade + v_item.quantidade
       where id = v_lot_id;
    end if;
  end loop;

  return new;
end;
$$;

drop trigger if exists trg_devolver_pescas_entrega on public.entrega;
create trigger trg_devolver_pescas_entrega
  after update of status on public.entrega
  for each row
  when (
    new.status = 'cancelado'
    and old.status in (
      'pendente', 'aguardando_pagamento', 'pago', 'em_preparo', 'pronto'
    )
  )
  execute function public.quex_devolver_pescas_entrega();

-- ------------------------------------------------------------
-- 7. Checkout: cada item sai da pesca escolhida
--    (mesma função do módulo 15; mudam só os trechos de estoque)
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

  -- Pescas (módulo 20)
  v_lot_id bigint;
  v_lot_qty integer;
  v_lot_valid date;
  v_lot_closed timestamptz;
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
    v_lot_id := nullif(v_json->>'lote_id', '')::bigint;

    if v_lot_id is null then
      raise exception 'Escolha a data da pesca de cada item do carrinho.' using errcode = 'P0001';
    end if;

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
       and ic.lote_id = v_lot_id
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

    -- A quantidade sai da pesca escolhida, que precisa estar dentro da validade.
    select l.quantidade, l.valido_ate, l.encerrado_em
      into v_lot_qty, v_lot_valid, v_lot_closed
      from public.produto_lote l
     where l.id = v_lot_id
       and l.produto_id = v_product_id
     for update;

    if not found
       or v_lot_closed is not null
       or v_lot_valid < public.quex_hoje() then
      raise exception 'Uma pesca do seu carrinho não está mais à venda. Atualize o carrinho.' using errcode = 'P0001';
    end if;

    if v_quantity > v_lot_qty then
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
    v_lot_id := (v_json->>'lote_id')::bigint;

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
      subtotal,
      lote_id
    )
    values (
      v_order_id,
      v_product_id,
      v_quantity,
      v_effective_price,
      v_subtotal,
      v_lot_id
    );

    -- A baixa é na pesca; o total do produto se atualiza pelo gatilho.
    update public.produto_lote
       set quantidade = quantidade - v_quantity
     where id = v_lot_id;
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

commit;

notify pgrst, 'reload schema';
