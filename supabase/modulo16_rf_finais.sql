-- ============================================================
-- QUÉX - Requisitos finais (RF10 e RF01.4)
-- ============================================================
-- Migration idempotente. Não remove tabelas, colunas nem dados.
--
-- RF10   : produto "próprio para sushi" (filtro de busca).
-- RF01.4 : mensagens de áudio no chat do pedido, guardadas no
--          bucket privado "chat-audio". As conversas são temporárias:
--          a API só mostra mensagens das últimas 48 horas.
-- RF01.1.5: o novo status "pronto" (entre "em preparo" e
--          "enviado"/"entregue") não precisa de alteração no banco.
-- ============================================================

begin;

alter table public.produto
  add column if not exists para_sushi boolean not null default false;

alter table public.mensagem_chat
  add column if not exists audio_path text,
  add column if not exists audio_duracao integer;

do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conname = 'chk_mensagem_chat_audio_duracao_rf'
       and conrelid = 'public.mensagem_chat'::regclass
  ) then
    alter table public.mensagem_chat
      add constraint chk_mensagem_chat_audio_duracao_rf
      check (audio_duracao is null or audio_duracao between 1 and 60);
  end if;
end
$$;

create index if not exists ix_mensagem_chat_chat_data_rf
  on public.mensagem_chat (chat_id, data_envio);

-- Bucket privado: os arquivos só são lidos por URL assinada gerada pela API.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chat-audio',
  'chat-audio',
  false,
  1572864,
  array['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/aac']
)
on conflict (id) do nothing;

commit;

notify pgrst, 'reload schema';
