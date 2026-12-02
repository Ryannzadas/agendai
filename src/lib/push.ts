import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import * as webpush from "web-push";
import { criarClienteAdmin } from "./supabase/admin";

/** Avisos no celular da equipe (Web Push). Nunca lança erro para quem chamou. */

export type AvisoAgendamento = { tipo: "novo" | "cancelado"; membroId: string; estabelecimentoId: string; cliente: string; servico: string; inicio: string };
export type Inscricao = { endpoint: string; keys: { p256dh: string; auth: string } };
export type Enviar = (inscricao: Inscricao, carga: string) => Promise<void>;

function enviarDeVerdade(): Enviar | null {
  const publica = process.env.VAPID_PUBLIC_KEY;
  const privada = process.env.VAPID_PRIVATE_KEY;
  if (!publica || !privada) return null;
  webpush.setVapidDetails(process.env.SITE_URL ?? "https://agendai-br.vercel.app", publica, privada);
  return async (inscricao, carga) => {
    await webpush.sendNotification(inscricao, carga, { TTL: 3600, urgency: "high" });
  };
}

export async function avisarEquipe(aviso: AvisoAgendamento, deps?: { db?: SupabaseClient; enviar?: Enviar }): Promise<void> {
  try {
    const enviar = deps?.enviar ?? enviarDeVerdade();
    if (!enviar) return;
    const db = deps?.db ?? criarClienteAdmin();

    const [{ data: est }, { data: donos }] = await Promise.all([
      db.from("estabelecimentos").select("fuso").eq("id", aviso.estabelecimentoId).single(),
      db.from("membros").select("id").eq("estabelecimento_id", aviso.estabelecimentoId).eq("papel", "dono").eq("ativo", true).eq("avisos_equipe", true),
    ]);
    const destino = [...new Set([aviso.membroId, ...(donos ?? []).map((d) => d.id)])];
    const { data: inscricoes } = await db.from("push_inscricoes").select("id, endpoint, p256dh, auth").in("membro_id", destino);
    if (!inscricoes?.length) return;

    const fuso = est?.fuso ?? "America/Sao_Paulo";
    const quando = new Date(aviso.inicio);
    const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, ...o }).format(quando);
    const dia = new Intl.DateTimeFormat("en-CA", { timeZone: fuso }).format(quando);
    const carga = JSON.stringify({
      titulo: aviso.tipo === "novo" ? "Novo agendamento" : "Agendamento cancelado",
      corpo: `${aviso.cliente} · ${aviso.servico} · ${f({ day: "2-digit", month: "2-digit" })} às ${f({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}`,
      url: `/painel/${aviso.estabelecimentoId}/agenda?dia=${dia}`,
    });

    const vencidas: string[] = [];
    // O mesmo aparelho pode estar inscrito por mais de um membro (dono que também atende): manda uma vez só.
    const unicas = [...new Map(inscricoes.map((i) => [i.endpoint, i])).values()];
    await Promise.all(
      unicas.map(async (i) => {
        try {
          await enviar({ endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } }, carga);
        } catch (e) {
          const status = (e as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) vencidas.push(i.endpoint);
        }
      }),
    );
    if (vencidas.length) await db.from("push_inscricoes").delete().in("endpoint", vencidas);
  } catch {
    // Aviso é extra: falhar aqui nunca pode atrapalhar o agendamento.
  }
}
