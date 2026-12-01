-- Agendaí: limites de envio, registros do admin, tentativas de invasão e inscrições de notificação.

create table limites (
  chave text primary key,
  contagem int not null,
  expira_em timestamptz not null
);

-- true = passou do limite. Atômica: dois pedidos ao mesmo tempo contam os dois.
create function public.bater_limite(p_chave text, p_max int, p_janela_seg int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  insert into public.limites as l (chave, contagem, expira_em)
  values (p_chave, 1, now() + make_interval(secs => p_janela_seg))
  on conflict (chave) do update set
    contagem = case when l.expira_em < now() then 1 else l.contagem + 1 end,
    expira_em = case when l.expira_em < now() then now() + make_interval(secs => p_janela_seg) else l.expira_em end
  returning contagem into n;
  return n > p_max;
end $$;

create table admin_registro (
  id bigint generated always as identity primary key,
  quem text not null,
  acao text not null,
  detalhes jsonb,
  criado_em timestamptz not null default now()
);

create table admin_tentativas (
  id bigint generated always as identity primary key,
  uid uuid,
  email text,
  ip text,
  criado_em timestamptz not null default now()
);

create table push_inscricoes (
  id uuid primary key default gen_random_uuid(),
  membro_id uuid not null references membros (id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://'),
  p256dh text not null,
  auth text not null,
  criado_em timestamptz not null default now()
);

alter table limites enable row level security;
alter table admin_registro enable row level security;
alter table admin_tentativas enable row level security;
alter table push_inscricoes enable row level security;

-- Só o servidor (service_role) mexe nessas tabelas e na função de limite.
revoke all on limites, admin_registro, admin_tentativas from anon, authenticated;
revoke all on push_inscricoes from anon;
revoke update on push_inscricoes from authenticated;
revoke execute on function public.bater_limite(text, int, int) from public, anon, authenticated;
grant execute on function public.bater_limite(text, int, int) to service_role;

-- Cada membro cadastra e apaga as inscrições dos próprios aparelhos.
create policy proprias on push_inscricoes for select to authenticated using (public.eh_o_membro(membro_id));
create policy cadastra on push_inscricoes for insert to authenticated with check (public.eh_o_membro(membro_id));
create policy apaga on push_inscricoes for delete to authenticated using (public.eh_o_membro(membro_id));
