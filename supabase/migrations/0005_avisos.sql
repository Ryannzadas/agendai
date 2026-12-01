-- Agendaí: o dono pode desligar os avisos da equipe; o mesmo aparelho pode receber avisos de mais de um estabelecimento.

alter table membros add column avisos_equipe boolean not null default true;
grant update (avisos_equipe) on membros to authenticated;

alter table push_inscricoes drop constraint push_inscricoes_endpoint_key;
alter table push_inscricoes add constraint push_inscricoes_membro_endpoint unique (membro_id, endpoint);
