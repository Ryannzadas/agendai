import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { criarClienteServidor } from "./supabase/server";

export type Usuario = { id: string; email: string; emailConfirmado: boolean };

/** Usuário logado (conferido no servidor de login do Supabase) ou null. */
export const usuarioAtual = cache(async (): Promise<Usuario | null> => {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  return { id: data.user.id, email: data.user.email ?? "", emailConfirmado: !!data.user.email_confirmed_at };
});

/** Exige login; sem sessão, manda para /entrar e depois volta para a rota pedida. */
export async function exigirUsuario(rota = "/painel"): Promise<Usuario> {
  const usuario = await usuarioAtual();
  if (!usuario) redirect(`/entrar?volta=${encodeURIComponent(rota)}`);
  return usuario;
}
