import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { exigirUsuario } from "./sessao";
import { criarClienteServidor } from "./supabase/server";

export type Estabelecimento = {
  id: string;
  slug: string;
  nome: string;
  logo_url: string | null;
  capa_url: string | null;
  cor: string;
  endereco: string | null;
  whatsapp: string | null;
  aviso: string | null;
  fuso: string;
  passo_min: number;
  antecedencia_min: number;
  dias_a_frente: number;
  ativo: boolean;
  demo: boolean;
  tema: unknown;
};

/** Estabelecimentos do usuário logado (a RLS só devolve os dele). */
export async function meusEstabelecimentos() {
  const u = await exigirUsuario("/painel");
  const db = await criarClienteServidor();
  const { data } = await db
    .from("membros")
    .select("id, papel, estabelecimentos(id, slug, nome, logo_url, cor)")
    .eq("usuario_id", u.id)
    .eq("ativo", true);
  type Linha = { id: string; papel: string; estabelecimentos: Pick<Estabelecimento, "id" | "slug" | "nome" | "logo_url" | "cor"> };
  return { usuario: u, lista: (data ?? []) as unknown as Linha[] };
}

/**
 * Contexto de uma página do painel: quem é, que papel tem e o estabelecimento. 404 se não for da equipe.
 * Com cache(): o layout e a página usam a mesma consulta no mesmo pedido.
 */
export const contextoPainel = cache(async (estabId: string) => {
  const u = await exigirUsuario(`/painel/${estabId}`);
  if (!/^[0-9a-f-]{36}$/.test(estabId)) notFound();
  const db = await criarClienteServidor();
  const [{ data: membro }, { data: estab }] = await Promise.all([
    db.from("membros").select("id, papel, nome_exibicao, foto_url, whatsapp, atende").eq("estabelecimento_id", estabId).eq("usuario_id", u.id).eq("ativo", true).maybeSingle(),
    db.from("estabelecimentos").select("*").eq("id", estabId).maybeSingle(),
  ]);
  if (!membro || !estab) notFound();
  return { usuario: u, db, membro, estab: estab as Estabelecimento, ehDono: membro.papel === "dono" };
});
