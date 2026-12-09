-- =====================================================
-- QUÉX - MÓDULO 18: POLÍTICAS E ACEITE (rode UMA vez no SQL Editor)
-- =====================================================
-- * politica: texto atual de cada política (termos, privacidade, reembolso).
--   Enquanto não houver linha, o site usa o rascunho que está no código.
-- * politica_historico: cada versão publicada, para provar o que foi aceito.
-- * usuario.aceitou_politicas: false obriga a pessoa a ler e aceitar de novo
--   na próxima vez que usar o site. Começa false para todo mundo.
-- É idempotente e não apaga dados.
-- =====================================================

begin;

create table if not exists public.politica (
  id serial primary key,
  tipo text not null unique,
  titulo text not null,
  conteudo text not null,
  versao integer not null default 1,
  atualizado_em timestamptz not null default now(),
  atualizado_por integer references public.usuario(id) on delete set null,
  constraint chk_politica_tipo check (tipo in ('termos', 'privacidade', 'reembolso')),
  constraint chk_politica_titulo check (char_length(titulo) between 3 and 120),
  constraint chk_politica_conteudo check (char_length(conteudo) between 20 and 100000)
);

create table if not exists public.politica_historico (
  id serial primary key,
  tipo text not null,
  versao integer not null,
  titulo text not null,
  conteudo text not null,
  publicado_em timestamptz not null default now(),
  publicado_por integer references public.usuario(id) on delete set null,
  pediu_novo_aceite boolean not null default true,
  constraint uq_politica_historico unique (tipo, versao)
);

-- Só a API (chave de serviço) lê e grava; o navegador não acessa direto.
alter table public.politica enable row level security;
alter table public.politica_historico enable row level security;

alter table public.usuario
  add column if not exists aceitou_politicas boolean not null default false;

alter table public.usuario
  add column if not exists politicas_aceitas_em timestamptz;

-- Versões aceitas, ex.: "termos:2;privacidade:1;reembolso:1"
alter table public.usuario
  add column if not exists politicas_versao_aceita text;

create index if not exists ix_usuario_aceitou_politicas
  on public.usuario (aceitou_politicas)
  where aceitou_politicas = true;

commit;
