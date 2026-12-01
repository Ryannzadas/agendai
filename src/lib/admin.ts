import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Usuario } from "./nucleo/estabelecimentos";
import { travado } from "./seguranca";
import { ehAdmin } from "./sessao-regras";

/** Painel da plataforma (/admin): só os e-mails de ADMIN_EMAILS. Toda tentativa de fora fica registrada. */

type Db = SupabaseClient;

export async function conferirAdmin(db: Db, u: Usuario | null, ip: string): Promise<boolean> {
  if (u && u.emailConfirmado && ehAdmin(u.email)) return true;
  await db.from("admin_tentativas").insert({ uid: u?.id ?? null, email: u?.email ?? null, ip });
  // Guarda só as 1000 mais recentes.
  const { data: corte } = await db.from("admin_tentativas").select("id").order("id", { ascending: false }).range(1000, 1000);
  if (corte?.[0]) await db.from("admin_tentativas").delete().lte("id", corte[0].id);
  return false;
}

export async function resumoAdmin(db: Db) {
  const semana = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const [{ count: estabelecimentos }, { count: agendamentosSemana }, { data: tentativas }, { data: registro }, { data: lista }] = await Promise.all([
    db.from("estabelecimentos").select("id", { count: "exact", head: true }),
    db.from("agendamentos").select("id", { count: "exact", head: true }).gte("criado_em", semana),
    db.from("admin_tentativas").select("uid, email, ip, criado_em").order("id", { ascending: false }).limit(100),
    db.from("admin_registro").select("quem, acao, detalhes, criado_em").order("id", { ascending: false }).limit(500),
    db.from("estabelecimentos").select("id, slug, nome, ativo, demo, criado_em").order("criado_em", { ascending: false }).limit(200),
  ]);
  return {
    numeros: { estabelecimentos: estabelecimentos ?? 0, agendamentosSemana: agendamentosSemana ?? 0 },
    tentativas: (tentativas ?? []) as { uid: string | null; email: string | null; ip: string | null; criado_em: string }[],
    registro: (registro ?? []) as { quem: string; acao: string; detalhes: unknown; criado_em: string }[],
    estabelecimentos: (lista ?? []) as { id: string; slug: string; nome: string; ativo: boolean; demo: boolean; criado_em: string }[],
    travado: travado() !== null,
  };
}

const TABELAS = ["estabelecimentos", "membros", "convites", "servicos", "servico_profissional", "jornadas", "bloqueios", "agendamentos", "push_inscricoes", "admin_registro", "admin_tentativas"] as const;

/** Cópia de todas as tabelas (menos os contadores de limite, que são descartáveis). */
export async function gerarBackup(db: Db): Promise<{ geradoEm: string; tabelas: Record<string, unknown[]> }> {
  const tabelas: Record<string, unknown[]> = {};
  for (const t of TABELAS) {
    const linhas: unknown[] = [];
    for (let de = 0; ; de += 1000) {
      const { data, error } = await db.from(t).select("*").range(de, de + 999);
      if (error) throw new Error(`Backup falhou em ${t}: ${error.message}`);
      linhas.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
    tabelas[t] = linhas;
  }
  return { geradoEm: new Date().toISOString(), tabelas };
}

const acaoEsquema = z.object({ acao: z.enum(["desativar-estabelecimento", "reativar-estabelecimento"]), id: z.uuid() });

export async function acaoAdmin(db: Db, quem: Usuario, entrada: z.input<typeof acaoEsquema>): Promise<{ ok: true } | { erro: string }> {
  const p = acaoEsquema.safeParse(entrada);
  if (!p.success) return { erro: "Ação inválida." };
  const { acao, id } = p.data;
  const { error } = await db.from("estabelecimentos").update({ ativo: acao === "reativar-estabelecimento" }).eq("id", id);
  if (error) return { erro: "Não deu para fazer isso agora." };
  await db.from("admin_registro").insert({ quem: quem.email, acao, detalhes: { id } });
  return { ok: true };
}
