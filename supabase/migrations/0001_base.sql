-- Agendaí: tabelas principais e regra contra conflito de horário.
create extension if not exists btree_gist;

create table estabelecimentos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,39}$'),
  nome text not null check (char_length(nome) between 2 and 80),
  logo_url text,
  capa_url text,
  cor text not null default '#ff5a1f' check (cor ~ '^#[0-9a-f]{6}$'),
  endereco text check (char_length(endereco) <= 200),
  whatsapp text check (whatsapp ~ '^55[0-9]{10,11}$'),
  aviso text check (char_length(aviso) <= 500),
  fuso text not null default 'America/Sao_Paulo',
  passo_min int not null default 30 check (passo_min in (15, 30, 60)),
  antecedencia_min int not null default 60 check (antecedencia_min between 0 and 10080),
  dias_a_frente int not null default 30 check (dias_a_frente between 1 and 180),
  plano text not null default 'gratis',
  ativo boolean not null default true,
  demo boolean not null default false,
  criado_em timestamptz not null default now()
);

create table membros (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references estabelecimentos (id) on delete cascade,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  papel text not null check (papel in ('dono', 'profissional')),
  atende boolean not null default true,
  nome_exibicao text not null check (char_length(nome_exibicao) between 1 and 60),
  foto_url text,
  whatsapp text check (whatsapp ~ '^55[0-9]{10,11}$'),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (estabelecimento_id, usuario_id)
);

create table convites (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references estabelecimentos (id) on delete cascade,
  token_hash text not null unique,
  expira_em timestamptz not null default now() + interval '7 days',
  usado_em timestamptz,
  criado_em timestamptz not null default now()
);

create table servicos (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references estabelecimentos (id) on delete cascade,
  nome text not null check (char_length(nome) between 2 and 60),
  preco_centavos int not null check (preco_centavos >= 0),
  duracao_min int not null check (duracao_min between 5 and 480),
  foto_url text,
  ordem int not null default 0,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

create table servico_profissional (
  servico_id uuid not null references servicos (id) on delete cascade,
  membro_id uuid not null references membros (id) on delete cascade,
  primary key (servico_id, membro_id)
);

create table jornadas (
  id uuid primary key default gen_random_uuid(),
  membro_id uuid not null references membros (id) on delete cascade,
  dia_semana smallint not null check (dia_semana between 0 and 6),
  inicio time not null,
  fim time not null,
  check (fim > inicio)
);

create table bloqueios (
  id uuid primary key default gen_random_uuid(),
  membro_id uuid not null references membros (id) on delete cascade,
  inicio timestamptz not null,
  fim timestamptz not null,
  motivo text check (char_length(motivo) <= 120),
  criado_em timestamptz not null default now(),
  check (fim > inicio)
);

create table agendamentos (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references estabelecimentos (id) on delete cascade,
  membro_id uuid not null references membros (id) on delete cascade,
  servico_id uuid references servicos (id) on delete set null,
  -- cópia do serviço na hora da marcação (o serviço pode mudar depois)
  servico_nome text not null,
  preco_centavos int not null,
  duracao_min int not null,
  cliente_nome text not null check (char_length(cliente_nome) between 2 and 60),
  cliente_telefone text not null check (cliente_telefone ~ '^55[0-9]{10,11}$'),
  inicio timestamptz not null,
  fim timestamptz not null,
  status text not null default 'confirmado' check (status in ('confirmado', 'cancelado')),
  cancelado_por text check (cancelado_por in ('cliente', 'profissional', 'dono')),
  cancelado_em timestamptz,
  token_hash text not null unique,
  criado_em timestamptz not null default now(),
  check (fim > inicio),
  constraint sem_conflito exclude using gist (membro_id with =, tstzrange(inicio, fim, '[)') with &&) where (status = 'confirmado')
);

create index agendamentos_membro_inicio on agendamentos (membro_id, inicio);
create index agendamentos_estab_inicio on agendamentos (estabelecimento_id, inicio);
create index bloqueios_membro_inicio on bloqueios (membro_id, inicio);
create index membros_usuario on membros (usuario_id);
