import type { SupabaseClient } from "@supabase/supabase-js";
import { type Tema, temaEsquema } from "./clima/tipos";
import { cancelarEsquema } from "./esquemas";
import type { Resultado, Usuario } from "./nucleo/estabelecimentos";
import { papelNo } from "./nucleo/estabelecimentos";
import { limitar, travado } from "./seguranca";
import { hashToken } from "./tokens";
import { linkWhatsApp, montarMensagem } from "./whatsapp";

/** Comprovante pelo link secreto (/c/<token>) e cancelamento. Abrir o link NUNCA cancela: só o POST do botão. */

type Db = SupabaseClient;

export type Comprovante = {
  id: string;
  status: "confirmado" | "cancelado";
  inicio: string;
  fuso: string;
  estabelecimento: string;
  slug: string;
  cor: string;
  tema: Tema | null;
  profissional: string;
  servico: string;
  precoCentavos: number;
  cliente: string;
  whatsapp: string | null;
  demo: boolean;
  /** O horário já começou (não dá mais para cancelar pelo link). */
  passou: boolean;
};

const SELECAO = "id, status, inicio, fim, membro_id, estabelecimento_id, servico_nome, preco_centavos, cliente_nome, cliente_telefone, estabelecimentos(nome, slug, cor, tema, fuso, aviso, whatsapp, demo), membros(nome_exibicao, whatsapp)";

type Linha = {
  id: string;
  status: "confirmado" | "cancelado";
  inicio: string;
  fim: string;
  membro_id: string;
  estabelecimento_id: string;
  servico_nome: string;
  preco_centavos: number;
  cliente_nome: string;
  cliente_telefone: string;
  estabelecimentos: { nome: string; slug: string; cor: string; tema: unknown; fuso: string; aviso: string | null; whatsapp: string | null; demo: boolean };
  membros: { nome_exibicao: string; whatsapp: string | null };
};

async function porToken(db: Db, token: string): Promise<Linha | null> {
  if (!cancelarEsquema.safeParse({ token }).success) return null;
  const { data } = await db.from("agendamentos").select(SELECAO).eq("token_hash", await hashToken(token)).maybeSingle();
  return data as unknown as Linha | null;
}

export async function buscarComprovante(db: Db, token: string, siteUrl: string, agora = new Date()): Promise<Comprovante | null> {
  const a = await porToken(db, token);
  if (!a) return null;
  const e = a.estabelecimentos;
  const numero = a.membros.whatsapp ?? e.whatsapp;
  const mensagem = montarMensagem({
    estabelecimento: e.nome,
    cliente: a.cliente_nome,
    telefone: a.cliente_telefone,
    inicio: new Date(a.inicio),
    fuso: e.fuso,
    profissional: a.membros.nome_exibicao,
    servico: a.servico_nome,
    precoCentavos: a.preco_centavos,
    aviso: e.aviso,
    linkCancelar: `${siteUrl}/c/${token}`,
  });
  return {
    id: a.id,
    status: a.status,
    inicio: a.inicio,
    fuso: e.fuso,
    estabelecimento: e.nome,
    slug: e.slug,
    cor: e.cor,
    tema: e.tema ? (temaEsquema.safeParse(e.tema).data ?? null) : null,
    profissional: a.membros.nome_exibicao,
    servico: a.servico_nome,
    precoCentavos: a.preco_centavos,
    cliente: a.cliente_nome,
    whatsapp: e.demo || !numero || a.status !== "confirmado" ? null : linkWhatsApp(numero, mensagem),
    demo: e.demo,
    passou: new Date(a.inicio).getTime() <= agora.getTime(),
  };
}

export type RespostaCancelar =
  | { status: 200; corpo: { ok: true }; aviso?: { membroId: string; estabelecimentoId: string; cliente: string; servico: string; inicio: string } }
  | { status: 400 | 404 | 409 | 429 | 503; corpo: { erro: string } };

export async function cancelarPorToken(db: Db, token: string, ctx: { ip: string; agora?: Date }): Promise<RespostaCancelar> {
  if (travado()) return { status: 503, corpo: { erro: "O Agendaí está em manutenção e só aceita consultas agora. Tente de novo mais tarde." } };
  if (!cancelarEsquema.safeParse({ token }).success) return { status: 400, corpo: { erro: "Link inválido." } };
  if (await limitar("cancelar", ctx.ip, 20, 3600)) return { status: 429, corpo: { erro: "Muitas tentativas. Espere um pouco." } };
  const a = await porToken(db, token);
  if (!a) return { status: 404, corpo: { erro: "Agendamento não encontrado." } };
  if (a.status === "cancelado") return { status: 200, corpo: { ok: true } };
  if (new Date(a.inicio).getTime() <= (ctx.agora ?? new Date()).getTime())
    return { status: 409, corpo: { erro: "Esse horário já começou e não pode mais ser cancelado por aqui." } };
  const { error } = await db
    .from("agendamentos")
    .update({ status: "cancelado", cancelado_por: "cliente", cancelado_em: new Date().toISOString() })
    .eq("id", a.id)
    .eq("status", "confirmado");
  if (error) return { status: 409, corpo: { erro: "Não deu para cancelar agora. Tente de novo." } };
  return {
    status: 200,
    corpo: { ok: true },
    aviso: { membroId: a.membro_id, estabelecimentoId: a.estabelecimento_id, cliente: a.cliente_nome, servico: a.servico_nome, inicio: a.inicio },
  };
}

/** Profissional (o próprio agendamento) ou dono (qualquer um do estabelecimento) cancela pelo painel. */
export async function cancelarPeloPainel(db: Db, u: Usuario, agendamentoId: string): Promise<Resultado> {
  const { data: a } = await db.from("agendamentos").select("estabelecimento_id, membro_id, status, membros(usuario_id)").eq("id", agendamentoId).maybeSingle();
  if (!a) return { erro: "Agendamento não encontrado." };
  const papel = await papelNo(db, u.id, a.estabelecimento_id);
  const dele = (a.membros as unknown as { usuario_id: string }).usuario_id === u.id;
  if (papel !== "dono" && !(papel && dele)) return { erro: "Você não pode cancelar este agendamento." };
  if (a.status === "cancelado") return { ok: true };
  const { error } = await db
    .from("agendamentos")
    .update({ status: "cancelado", cancelado_por: papel === "dono" ? "dono" : "profissional", cancelado_em: new Date().toISOString() })
    .eq("id", agendamentoId);
  return error ? { erro: "Não deu para cancelar agora." } : { ok: true };
}
