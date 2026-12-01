-- Agendaí: tira as funções de apoio das permissões e a extensão btree_gist do schema exposto pela API.
-- As políticas continuam funcionando (apontam para as funções pelo identificador interno).

create schema if not exists privado;
revoke all on schema privado from public;
grant usage on schema privado to anon, authenticated, service_role;

alter function public.eh_membro(uuid) set schema privado;
alter function public.eh_dono(uuid) set schema privado;
alter function public.eh_o_membro(uuid) set schema privado;
alter function public.dono_do_membro(uuid) set schema privado;
alter function public.estab_ativo(uuid) set schema privado;
alter function public.pasta_do_membro(text) set schema privado;
alter function public.protege_membro() set schema privado;

-- Corpos que chamavam public.eh_dono / public.eh_membro.
create or replace function privado.dono_do_membro(membro uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membros m where m.id = membro and privado.eh_dono(m.estabelecimento_id));
$$;

create or replace function privado.pasta_do_membro(nome text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare partes text[] := string_to_array(nome, '/');
begin
  if partes[1] is distinct from 'estab' or partes[2] !~ '^[0-9a-f-]{36}$' then return false; end if;
  return privado.eh_membro(partes[2]::uuid);
end $$;

create or replace function privado.protege_membro() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (auth.uid() is not null)
     and (new.atende is distinct from old.atende or new.ativo is distinct from old.ativo)
     and not privado.eh_dono(old.estabelecimento_id) then
    raise exception 'Só o dono pode mudar isso.' using errcode = '42501';
  end if;
  return new;
end $$;

-- As políticas rodam com o papel de quem pediu, então anon/authenticated precisam executar as funções.
revoke execute on all functions in schema privado from public;
grant execute on function privado.eh_membro(uuid), privado.eh_dono(uuid), privado.eh_o_membro(uuid),
  privado.dono_do_membro(uuid), privado.estab_ativo(uuid), privado.pasta_do_membro(text) to anon, authenticated, service_role;

create schema if not exists extensions;
alter extension btree_gist set schema extensions;
