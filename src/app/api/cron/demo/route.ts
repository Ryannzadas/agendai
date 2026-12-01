import { timingSafeEqual } from "node:crypto";
import { criarClienteAdmin } from "@/lib/supabase/admin";

/**
 * Vercel Cron (todo dia): apaga os agendamentos da demonstração, limpa contadores de limite vencidos
 * e, de quebra, mantém o Supabase grátis acordado (ele pausa depois de 1 semana parado).
 */
function autorizado(request: Request): boolean {
  const segredo = process.env.CRON_SECRET;
  const veio = request.headers.get("authorization") ?? "";
  if (!segredo) return false;
  const a = Buffer.from(veio);
  const b = Buffer.from(`Bearer ${segredo}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: Request) {
  if (!autorizado(request)) return Response.json({ erro: "Não autorizado." }, { status: 401 });
  const db = criarClienteAdmin();
  const { data: demos } = await db.from("estabelecimentos").select("id").eq("demo", true);
  const ids = (demos ?? []).map((d) => d.id);
  if (ids.length) await db.from("agendamentos").delete().in("estabelecimento_id", ids);
  await db.from("limites").delete().lt("expira_em", new Date().toISOString());
  return Response.json({ ok: true, demos: ids.length });
}
