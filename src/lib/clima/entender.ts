import type { SupabaseClient } from "@supabase/supabase-js";
import { limitar, travado } from "../seguranca";
import { perguntarIA } from "./ia";
import { buscarNaLista, CLIMAS, normalizar } from "./lista";
import { type Tema, temaEsquema } from "./tipos";

/** O cérebro misto: lista pronta → cache → IA. Nunca lança erro: no pior caso devolve o clima padrão. */

export type Entendido = { origem: "lista" | "cache" | "ia" | "padrao"; tema: Tema; aviso?: string };

const TRINTA_DIAS = 30 * 86_400_000;
const PADRAO: Entendido = { origem: "padrao", tema: CLIMAS[0].tema, aviso: "Não entendi esse clima agora. Tente uma das sugestões." };

export async function entenderClima(db: SupabaseClient, texto: string, deps?: { ia?: typeof perguntarIA }): Promise<Entendido> {
  const limpo = texto.trim().slice(0, 120);
  const daLista = buscarNaLista(limpo);
  if (daLista) return { origem: "lista", tema: daLista };

  const chave = normalizar(limpo);
  if (!chave) return PADRAO;
  const { data: guardado } = await db.from("clima_cache").select("tema, criado_em").eq("chave", chave).maybeSingle();
  if (guardado && Date.now() - new Date(guardado.criado_em).getTime() < TRINTA_DIAS) {
    const p = temaEsquema.safeParse(guardado.tema);
    if (p.success) return { origem: "cache", tema: p.data };
  }

  if (travado() || (await limitar("clima-ia", "global", 500, 86_400))) return PADRAO;
  const tema = await (deps?.ia ?? perguntarIA)(limpo);
  if (!tema) return PADRAO;
  await db.from("clima_cache").upsert({ chave, tema, criado_em: new Date().toISOString() });
  return { origem: "ia", tema };
}
