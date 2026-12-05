"use server";

import { revalidatePath } from "next/cache";
import type { Tema } from "@/lib/clima/tipos";
import { cancelarPeloPainel as cancelarAgendamento } from "@/lib/comprovante";
import { aplicarTema, gerarTema, type PedidoTema } from "@/lib/nucleo/tema";
import * as equipe from "@/lib/nucleo/equipe";
import * as nucleo from "@/lib/nucleo/estabelecimentos";
import { papelNo } from "@/lib/nucleo/estabelecimentos";
import { tipoPeloConteudo, validarImagem } from "@/lib/nucleo/validacao";
import { limitar, travado } from "@/lib/seguranca";
import { usuarioAtual } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";

type Erro = { erro: string };

/** Confere login e modo trava antes de qualquer ação do painel. */
async function preparar(): Promise<{ u: nucleo.Usuario; db: ReturnType<typeof criarClienteAdmin> } | Erro> {
  const u = await usuarioAtual();
  if (!u) return { erro: "Sua sessão expirou. Entre de novo." };
  if (travado()) return { erro: "O Agendaí está em manutenção e só aceita consultas agora." };
  return { u, db: criarClienteAdmin() };
}

export async function criarEstabelecimento(dados: { nome: string; slug: string; atendo: boolean }) {
  const p = await preparar();
  if ("erro" in p) return p;
  const r = await nucleo.criarEstabelecimento(p.db, p.u, dados);
  revalidatePath("/painel");
  return r;
}

export async function salvarEstabelecimento(id: string, campos: Parameters<typeof nucleo.salvarEstabelecimento>[3]) {
  const p = await preparar();
  if ("erro" in p) return p;
  const r = await nucleo.salvarEstabelecimento(p.db, p.u, id, campos);
  revalidatePath(`/painel/${id}`, "layout");
  return r;
}

export async function salvarServico(estabId: string, dados: Parameters<typeof nucleo.salvarServico>[3]) {
  const p = await preparar();
  if ("erro" in p) return p;
  const r = await nucleo.salvarServico(p.db, p.u, estabId, dados);
  revalidatePath(`/painel/${estabId}/servicos`);
  return r;
}

export async function arquivarServico(estabId: string, servicoId: string) {
  const p = await preparar();
  if ("erro" in p) return p;
  const r = await nucleo.arquivarServico(p.db, p.u, servicoId);
  revalidatePath(`/painel/${estabId}/servicos`);
  return r;
}

export async function criarConvite(estabId: string): Promise<{ link: string } | Erro> {
  const p = await preparar();
  if ("erro" in p) return p;
  const r = await nucleo.criarConvite(p.db, p.u, estabId);
  if ("erro" in r) return r;
  const base = process.env.SITE_URL ?? "http://localhost:3000";
  return { link: `${base}/convite/${r.token}` };
}

export async function aceitarConvite(token: string) {
  const p = await preparar();
  if ("erro" in p) return p;
  return nucleo.aceitarConvite(p.db, p.u, token);
}

export async function removerMembro(estabId: string, membroId: string) {
  const p = await preparar();
  if ("erro" in p) return p;
  const r = await nucleo.removerMembro(p.db, p.u, membroId);
  revalidatePath(`/painel/${estabId}/equipe`);
  return r;
}

export async function salvarPerfilMembro(estabId: string, membroId: string, d: Parameters<typeof equipe.salvarPerfilMembro>[3]) {
  const p = await preparar();
  if ("erro" in p) return p;
  const r = await equipe.salvarPerfilMembro(p.db, p.u, membroId, d);
  revalidatePath(`/painel/${estabId}`, "layout");
  return r;
}

export async function salvarJornada(estabId: string, membroId: string, jornadas: Parameters<typeof equipe.salvarJornada>[3]) {
  const p = await preparar();
  if ("erro" in p) return p;
  const r = await equipe.salvarJornada(p.db, p.u, membroId, jornadas);
  revalidatePath(`/painel/${estabId}/meus-horarios`);
  return r;
}

export async function criarBloqueio(estabId: string, membroId: string, d: Parameters<typeof equipe.criarBloqueio>[3]) {
  const p = await preparar();
  if ("erro" in p) return p;
  const r = await equipe.criarBloqueio(p.db, p.u, membroId, d);
  revalidatePath(`/painel/${estabId}/bloqueios`);
  return r;
}

export async function apagarBloqueio(estabId: string, bloqueioId: string) {
  const p = await preparar();
  if ("erro" in p) return p;
  const r = await equipe.apagarBloqueio(p.db, p.u, bloqueioId);
  revalidatePath(`/painel/${estabId}/bloqueios`);
  return r;
}

export async function cancelarPeloPainel(estabId: string, agendamentoId: string) {
  const p = await preparar();
  if ("erro" in p) return p;
  const r = await cancelarAgendamento(p.db, p.u, agendamentoId);
  revalidatePath(`/painel/${estabId}/agenda`);
  return r;
}

/** O dono liga/desliga os avisos dos horários da equipe (os próprios continuam chegando). */
export async function salvarAvisosEquipe(estabId: string, ligado: boolean) {
  const p = await preparar();
  if ("erro" in p) return p;
  const { data: m } = await p.db.from("membros").select("id, papel").eq("estabelecimento_id", estabId).eq("usuario_id", p.u.id).eq("ativo", true).maybeSingle();
  if (m?.papel !== "dono") return { erro: "Só o dono pode fazer isso." };
  const { error } = await p.db.from("membros").update({ avisos_equipe: ligado }).eq("id", m.id);
  return error ? { erro: "Não deu para salvar." } : { ok: true as const };
}

export async function gerarTemaAcao(estabId: string, pedido: PedidoTema) {
  const p = await preparar();
  if ("erro" in p) return p;
  return gerarTema(p.db, p.u, estabId, pedido);
}

export async function aplicarTemaAcao(estabId: string, tema: Tema | null) {
  const p = await preparar();
  if ("erro" in p) return p;
  const r = await aplicarTema(p.db, p.u, estabId, tema);
  revalidatePath(`/painel/${estabId}/configuracoes`);
  const { data } = await p.db.from("estabelecimentos").select("slug").eq("id", estabId).maybeSingle();
  if (data) revalidatePath(`/${data.slug}`);
  return r;
}

const EXTENSAO: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Envia logo, capa, foto de serviço (dono) ou foto do próprio membro. Devolve a URL pública. */
export async function enviarImagem(estabId: string, tipo: "logo" | "capa" | "servico" | "membro", dados: FormData): Promise<{ url: string } | Erro> {
  const p = await preparar();
  if ("erro" in p) return p;
  const papel = await papelNo(p.db, p.u.id, estabId);
  if (!papel || (tipo !== "membro" && papel !== "dono")) return { erro: "Você não pode enviar essa imagem." };
  const arquivo = dados.get("arquivo");
  if (!(arquivo instanceof File)) return { erro: "Escolha uma imagem." };
  const invalida = validarImagem(arquivo);
  if (invalida) return { erro: invalida };
  // O tipo informado pelo navegador pode ser falso: confere pelos primeiros bytes do arquivo.
  if (tipoPeloConteudo(new Uint8Array(await arquivo.slice(0, 12).arrayBuffer())) !== arquivo.type) return { erro: "Envie uma imagem JPG, PNG ou WebP." };
  if (await limitar("imagem", p.u.id, 20, 3600)) return { erro: "Muitos envios em pouco tempo. Espere um pouco." };

  const caminho = `estab/${estabId}/${tipo}/${crypto.randomUUID()}.${EXTENSAO[arquivo.type]}`;
  const { error } = await p.db.storage.from("imagens").upload(caminho, arquivo, { contentType: arquivo.type, cacheControl: "31536000" });
  if (error) return { erro: "Não deu para enviar a imagem. Tente de novo." };
  return { url: p.db.storage.from("imagens").getPublicUrl(caminho).data.publicUrl };
}
