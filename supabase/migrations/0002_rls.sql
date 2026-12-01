-- Agendaí: permissões por estabelecimento e papel (RLS) e bucket de imagens.

-- Funções de apoio (security definer para não cair em recursão nas políticas de membros).
create function public.eh_membro(estab uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membros m where m.estabelecimento_id = estab and m.usuario_id = auth.uid() and m.ativo);
$$;

create function public.eh_dono(estab uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membros m where m.estabelecimento_id = estab and m.usuario_id = auth.uid() and m.ativo and m.papel = 'dono');
$$;

create function public.eh_o_membro(membro uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membros m where m.id = membro and m.usuario_id = auth.uid() and m.ativo);
$$;

create function public.dono_do_membro(membro uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membros m where m.id = membro and public.eh_dono(m.estabelecimento_id));
$$;

create function public.estab_ativo(estab uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.estabelecimentos e where e.id = estab and e.ativo);
$$;

alter table estabelecimentos enable row level security;
alter table membros enable row level security;
alter table convites enable row level security;
alter table servicos enable row level security;
alter table servico_profissional enable row level security;
alter table jornadas enable row level security;
alter table bloqueios enable row level security;
alter table agendamentos enable row level security;

-- Ninguém do navegador cria ou apaga estabelecimento, membro, convite ou agendamento: isso passa pelo servidor.
revoke insert, delete on estabelecimentos, membros, convites, agendamentos from anon, authenticated;
revoke update on convites from anon, authenticated;
revoke all on estabelecimentos, membros, convites, servicos, servico_profissional, jornadas, bloqueios, agendamentos from anon;
grant select on estabelecimentos, membros, servicos, servico_profissional to anon;

-- Colunas que cada um pode mudar.
revoke update on estabelecimentos, membros, agendamentos from authenticated;
grant update (nome, logo_url, capa_url, cor, endereco, whatsapp, aviso, passo_min, antecedencia_min, dias_a_frente) on estabelecimentos to authenticated;
grant update (nome_exibicao, foto_url, whatsapp, atende, ativo) on membros to authenticated;
grant update (status, cancelado_por, cancelado_em) on agendamentos to authenticated;

-- estabelecimentos
create policy vitrine on estabelecimentos for select using (ativo or public.eh_membro(id));
create policy dono_edita on estabelecimentos for update to authenticated using (public.eh_dono(id)) with check (public.eh_dono(id));

-- membros
create policy vitrine on membros for select using ((ativo and atende and public.estab_ativo(estabelecimento_id)) or public.eh_membro(estabelecimento_id));
create policy edita on membros for update to authenticated
  using (usuario_id = auth.uid() or public.eh_dono(estabelecimento_id))
  with check (usuario_id = auth.uid() or public.eh_dono(estabelecimento_id));

-- Só o dono muda "atende" e "ativo" (o profissional não se desativa nem some da vitrine sozinho).
create function public.protege_membro() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (auth.uid() is not null)
     and (new.atende is distinct from old.atende or new.ativo is distinct from old.ativo)
     and not public.eh_dono(old.estabelecimento_id) then
    raise exception 'Só o dono pode mudar isso.' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger protege_membro before update on membros for each row execute function public.protege_membro();
revoke execute on function public.protege_membro() from public, anon, authenticated;

-- convites: o dono vê os do seu estabelecimento
create policy dono_ve on convites for select to authenticated using (public.eh_dono(estabelecimento_id));

-- servicos
create policy vitrine on servicos for select using ((ativo and public.estab_ativo(estabelecimento_id)) or public.eh_membro(estabelecimento_id));
create policy dono_cria on servicos for insert to authenticated with check (public.eh_dono(estabelecimento_id));
create policy dono_edita on servicos for update to authenticated using (public.eh_dono(estabelecimento_id)) with check (public.eh_dono(estabelecimento_id));
create policy dono_apaga on servicos for delete to authenticated using (public.eh_dono(estabelecimento_id));

-- servico_profissional
create policy vitrine on servico_profissional for select using (true);
create policy dono_cria on servico_profissional for insert to authenticated with check (public.dono_do_membro(membro_id));
create policy dono_apaga on servico_profissional for delete to authenticated using (public.dono_do_membro(membro_id));

-- jornadas e bloqueios: o próprio profissional ou o dono
create policy edita on jornadas for all to authenticated
  using (public.eh_o_membro(membro_id) or public.dono_do_membro(membro_id))
  with check (public.eh_o_membro(membro_id) or public.dono_do_membro(membro_id));
create policy edita on bloqueios for all to authenticated
  using (public.eh_o_membro(membro_id) or public.dono_do_membro(membro_id))
  with check (public.eh_o_membro(membro_id) or public.dono_do_membro(membro_id));

-- agendamentos: o profissional vê os seus; o dono vê todos do estabelecimento
create policy ve on agendamentos for select to authenticated using (public.eh_o_membro(membro_id) or public.eh_dono(estabelecimento_id));
create policy cancela on agendamentos for update to authenticated
  using (public.eh_o_membro(membro_id) or public.eh_dono(estabelecimento_id))
  with check (public.eh_o_membro(membro_id) or public.eh_dono(estabelecimento_id));

-- Imagens: leitura pública; envio só por membro do estabelecimento, na pasta estab/<id>/...
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('imagens', 'imagens', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

create function public.pasta_do_membro(nome text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare partes text[] := string_to_array(nome, '/');
begin
  if partes[1] is distinct from 'estab' or partes[2] !~ '^[0-9a-f-]{36}$' then return false; end if;
  return public.eh_membro(partes[2]::uuid);
end $$;

create policy imagens_envia on storage.objects for insert to authenticated with check (bucket_id = 'imagens' and public.pasta_do_membro(name));
create policy imagens_troca on storage.objects for update to authenticated using (bucket_id = 'imagens' and public.pasta_do_membro(name));
create policy imagens_apaga on storage.objects for delete to authenticated using (bucket_id = 'imagens' and public.pasta_do_membro(name));
