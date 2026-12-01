import "server-only";
import type { contextoPainel } from "./painel";

type Ctx = Awaited<ReturnType<typeof contextoPainel>>;

/**
 * De quem é a tela de horários/folgas/perfil: o próprio membro, ou (para o dono) quem ele escolher em ?membro=.
 * Devolve também a lista da equipe para o seletor do dono.
 */
export async function membroAlvo(ctx: Ctx, pedido: string | string[] | undefined) {
  const { db, estab, membro, ehDono } = ctx;
  if (!ehDono) return { alvo: { id: membro.id, nome: membro.nome_exibicao }, equipe: [] as { id: string; nome_exibicao: string }[] };
  const { data } = await db.from("membros").select("id, nome_exibicao").eq("estabelecimento_id", estab.id).eq("ativo", true).order("criado_em");
  const equipe = data ?? [];
  const escolhido = equipe.find((m) => m.id === pedido) ?? equipe.find((m) => m.id === membro.id)!;
  return { alvo: { id: escolhido.id, nome: escolhido.nome_exibicao }, equipe };
}
