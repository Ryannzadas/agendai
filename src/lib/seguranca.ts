import "server-only";
import { criarClienteAdmin } from "./supabase/admin";

/** Proteções comuns das rotas: modo trava, limite de envios e IP de quem chamou. */

const resposta = (erro: string, status: number) => Response.json({ erro }, { status, headers: { "cache-control": "no-store" } });

/** Modo trava: com SOMENTE_LEITURA=1 o site fica no ar só para consulta; nada é gravado. */
export function travado(): Response | null {
  const valor = (process.env.SOMENTE_LEITURA ?? "").trim().toLowerCase();
  if (!["1", "true", "sim", "on"].includes(valor)) return null;
  return resposta("O Agendaí está em manutenção e só aceita consultas agora. Tente de novo mais tarde.", 503);
}

/** Limite de envios por pessoa numa janela de tempo. Devolve 429 quando passa do limite; senão, null. */
export async function limitar(acao: string, quem: string, max: number, janelaSeg: number): Promise<Response | null> {
  const { data, error } = await criarClienteAdmin().rpc("bater_limite", { p_chave: `${acao}:${quem}`, p_max: max, p_janela_seg: janelaSeg });
  if (error) throw new Error(`Falha ao conferir o limite: ${error.message}`);
  if (data === true) return resposta("Você fez isso vezes demais em pouco tempo. Espere um pouco e tente de novo.", 429);
  return null;
}

/** IP de quem chamou (a Vercel põe o IP real no começo do x-forwarded-for). */
export const ipDe = (request: Request) => (request.headers.get("x-forwarded-for") ?? "anon").split(",")[0].trim() || "anon";
