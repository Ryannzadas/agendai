-- Agendaí: a lista da equipe (WhatsApp e conta de cada profissional) só é visível para a própria equipe.
-- A página pública carrega a vitrine pelo servidor, então o visitante não precisa ler membros pela API.

revoke select on membros from anon;
drop policy vitrine on membros;
create policy equipe_ve on membros for select to authenticated using (privado.eh_membro(estabelecimento_id));
