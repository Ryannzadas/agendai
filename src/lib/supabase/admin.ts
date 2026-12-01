import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Cliente com a chave secreta: ignora a RLS. Só no servidor, e só depois de conferir quem pediu. */
export function criarClienteAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) throw new Error("Supabase não configurado (NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY).");
  return createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
}
