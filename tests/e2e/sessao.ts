import type { BrowserContext } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

/**
 * Entra no Agendaí local como um usuário de teste (só no banco de desenvolvimento):
 * define uma senha aleatória pelo admin, faz login e grava o cookie de sessão no navegador,
 * no mesmo formato do @supabase/ssr (base64url, dividido em pedaços se for grande).
 */
export async function entrarComo(contexto: BrowserContext, usuarioId: string, baseURL: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const senha = `t-${crypto.randomUUID()}`;
  const { data: u, error: e1 } = await admin.auth.admin.updateUserById(usuarioId, { password: senha });
  if (e1) throw e1;
  const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  const { data, error } = await anon.auth.signInWithPassword({ email: u.user.email!, password: senha });
  if (error) throw error;

  const ref = new URL(url).hostname.split(".")[0];
  const nome = `sb-${ref}-auth-token`;
  const valor = `base64-${Buffer.from(JSON.stringify(data.session)).toString("base64url")}`;
  const TAM = 3180;
  const pedacos = valor.length <= TAM ? [[nome, valor]] : Array.from({ length: Math.ceil(valor.length / TAM) }, (_, i) => [`${nome}.${i}`, valor.slice(i * TAM, (i + 1) * TAM)]);
  await contexto.addCookies(pedacos.map(([name, value]) => ({ name, value, url: baseURL, sameSite: "Lax" as const })));
}
