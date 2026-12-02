-- Agendaí: clima da página (tema por estabelecimento) e cache das respostas da IA.

alter table estabelecimentos add column tema jsonb;
grant update (tema) on estabelecimentos to authenticated;

create table clima_cache (
  chave text primary key,
  tema jsonb not null,
  criado_em timestamptz not null default now()
);
alter table clima_cache enable row level security;
revoke all on clima_cache from anon, authenticated;
