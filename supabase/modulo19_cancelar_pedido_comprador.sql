-- QUÉX: módulo 19 — o comprador cancela um pedido que ainda não saiu
--
-- O comprador cancela o pedido inteiro enquanto nenhuma parte dele foi
-- enviada, retirada ou entregue: aguardando pagamento, pago, em preparo ou
-- pronto. Partes que um vendedor já cancelou ficam como estão.
--
-- Na mesma transação:
--   * marca como canceladas as entregas ainda abertas;
--   * devolve ao estoque só os itens dessas entregas (o que um vendedor já
--     cancelou já voltou ao estoque);
--   * cancela o pedido;
--   * avisa cada vendedor afetado.
--
-- Com o pagamento pendente, o pagamento continua "pendente" no registro,
-- mas não pode mais ser confirmado: as funções de confirmação exigem o
-- pedido aguardando pagamento.
--
-- Idempotente: pode rodar de novo sem erro.

begin;

create or replace function public.cancelar_pedido_comprador(
  p_pedido_id integer,
  p_comprador_id integer,
  p_motivo text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
  v_reason text := nullif(btrim(coalesce(p_motivo, '')), '');
  v_sellers integer[];
  v_blocked integer;
  v_seller integer;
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

  if v_order.comprador_id <> p_comprador_id then
    raise exception 'Este pedido não é seu.' using errcode = '42501';
  end if;

  if v_order.status = 'cancelado' then
    raise exception 'Este pedido já foi cancelado.' using errcode = 'P0001';
  end if;

  perform 1
     from public.entrega
    where pedido_id = p_pedido_id
    for update;

  select count(*)
    into v_blocked
    from public.entrega e
   where e.pedido_id = p_pedido_id
     and e.status not in (
       'cancelado', 'pendente', 'aguardando_pagamento', 'pago', 'em_preparo', 'pronto'
     );

  if v_blocked > 0 then
    raise exception 'O pedido já saiu para entrega ou foi entregue. Fale com o vendedor pelo chat.' using errcode = 'P0001';
  end if;

  select coalesce(array_agg(distinct e.vendedor_id), '{}')
    into v_sellers
    from public.entrega e
   where e.pedido_id = p_pedido_id
     and e.status <> 'cancelado';

  if coalesce(array_length(v_sellers, 1), 0) = 0 then
    raise exception 'Não há nada para cancelar neste pedido.' using errcode = 'P0001';
  end if;

  update public.entrega
     set status = 'cancelado'
   where pedido_id = p_pedido_id
     and status <> 'cancelado';

  -- Devolve ao estoque só os itens das lojas canceladas agora.
  update public.produto p
     set quantidade = p.quantidade + reservado.total
    from (
      select pi.produto_id, sum(pi.quantidade) as total
        from public.pedido_item pi
        join public.produto pr on pr.id = pi.produto_id
       where pi.pedido_id = p_pedido_id
         and pr.vendedor_id = any(v_sellers)
       group by pi.produto_id
    ) reservado
   where p.id = reservado.produto_id;

  update public.pedido
     set status = 'cancelado'
   where id = p_pedido_id;

  if to_regprocedure(
    'public.quex_notificar_mod13(integer,varchar,varchar,text,varchar)'
  ) is not null then
    foreach v_seller in array v_sellers loop
      perform public.quex_notificar_mod13(
        v_seller,
        'pedido_atualizado',
        'Pedido cancelado pelo comprador',
        'O comprador cancelou o pedido #' || p_pedido_id ||
          '. Os itens voltaram ao seu estoque.' ||
          coalesce(' Motivo: ' || v_reason, ''),
        '/seller/dashboard'
      );
    end loop;
  end if;

  return jsonb_build_object(
    'pedido_id', p_pedido_id,
    'pedido_status', 'cancelado',
    'vendedores', to_jsonb(v_sellers),
    'motivo', v_reason
  );
end;
$$;

revoke execute
  on function public.cancelar_pedido_comprador(integer, integer, text)
  from public, anon, authenticated;

grant execute
  on function public.cancelar_pedido_comprador(integer, integer, text)
  to service_role;

commit;

notify pgrst, 'reload schema';
