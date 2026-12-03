-- QUÉX: módulo 17 — RF01.1.5 (vendedor cancela um pedido aberto)
--
-- O vendedor cancela só a parte do pedido que é da loja dele (a sua
-- entrega). Vale depois do pagamento validado e antes do envio: pago, em
-- preparo ou pronto. Com pagamento pendente, o caminho é rejeitar o
-- pagamento (módulo 15); assim a confirmação de um pagamento pendente nunca
-- reabre uma entrega já cancelada, e o estoque não volta duas vezes.
--
-- Na mesma transação:
--   * marca a entrega da loja como cancelada;
--   * devolve ao estoque os itens dessa loja;
--   * se todas as entregas do pedido estiverem canceladas, cancela o pedido;
--   * avisa o comprador, com o motivo.
--
-- Idempotente: pode rodar de novo sem erro.

begin;

create or replace function public.cancelar_pedido_vendedor(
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
  v_order record;
  v_delivery record;
  v_reason text := nullif(btrim(coalesce(p_motivo, '')), '');
  v_open_left integer;
begin
  if v_reason is null then
    raise exception 'Informe o motivo do cancelamento.' using errcode = '22023';
  end if;

  if char_length(v_reason) > 500 then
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

  select *
    into v_delivery
    from public.entrega
   where pedido_id = p_pedido_id
     and vendedor_id = p_vendedor_id
   for update;

  if not found then
    raise exception 'Este pedido não pertence à sua loja.' using errcode = '42501';
  end if;

  if v_delivery.status = 'cancelado' then
    raise exception 'Este pedido já foi cancelado.' using errcode = 'P0001';
  end if;

  if v_delivery.status = 'aguardando_pagamento' then
    raise exception 'Com o pagamento pendente, rejeite o pagamento em vez de cancelar.' using errcode = 'P0001';
  end if;

  if v_delivery.status not in ('pago', 'em_preparo', 'pronto') then
    raise exception 'Só é possível cancelar pedidos que ainda não foram enviados ou entregues.' using errcode = 'P0001';
  end if;

  update public.entrega
     set status = 'cancelado'
   where id = v_delivery.id;

  -- Devolve ao estoque só os itens desta loja.
  update public.produto p
     set quantidade = p.quantidade + reservado.total
    from (
      select pi.produto_id, sum(pi.quantidade) as total
        from public.pedido_item pi
        join public.produto pr on pr.id = pi.produto_id
       where pi.pedido_id = p_pedido_id
         and pr.vendedor_id = p_vendedor_id
       group by pi.produto_id
    ) reservado
   where p.id = reservado.produto_id;

  select count(*)
    into v_open_left
    from public.entrega e
   where e.pedido_id = p_pedido_id
     and e.status <> 'cancelado';

  if v_open_left = 0 then
    update public.pedido
       set status = 'cancelado'
     where id = p_pedido_id;
  end if;

  if to_regprocedure(
    'public.quex_notificar_mod13(integer,varchar,varchar,text,varchar)'
  ) is not null then
    perform public.quex_notificar_mod13(
      v_order.comprador_id,
      'pedido_atualizado',
      'Pedido cancelado pelo vendedor',
      'O vendedor cancelou a parte dele do pedido #' || p_pedido_id ||
        '. Motivo: ' || v_reason,
      '/orders/' || p_pedido_id
    );
  end if;

  return jsonb_build_object(
    'pedido_id', p_pedido_id,
    'entrega_status', 'cancelado',
    'pedido_cancelado', v_open_left = 0,
    'motivo', v_reason
  );
end;
$$;

revoke execute
  on function public.cancelar_pedido_vendedor(integer, integer, text)
  from public, anon, authenticated;

grant execute
  on function public.cancelar_pedido_vendedor(integer, integer, text)
  to service_role;

commit;

notify pgrst, 'reload schema';
