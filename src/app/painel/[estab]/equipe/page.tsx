import { notFound } from "next/navigation";
import { contextoPainel } from "@/lib/painel";
import { Equipe } from "./Equipe";

export default async function PaginaEquipe({ params }: PageProps<"/painel/[estab]/equipe">) {
  const { estab } = await params;
  const { db, estab: e, ehDono, usuario } = await contextoPainel(estab);
  if (!ehDono) notFound();
  const { data: membros } = await db.from("membros").select("id, usuario_id, papel, nome_exibicao, foto_url, atende").eq("estabelecimento_id", e.id).eq("ativo", true).order("criado_em");
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Equipe</h1>
      <Equipe estabId={e.id} membros={(membros ?? []).map((m) => ({ ...m, euMesmo: m.usuario_id === usuario.id }))} />
    </div>
  );
}
