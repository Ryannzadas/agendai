import { notFound } from "next/navigation";
import { contextoPainel } from "@/lib/painel";
import { Servicos } from "./Servicos";

export default async function PaginaServicos({ params }: PageProps<"/painel/[estab]/servicos">) {
  const { estab } = await params;
  const { db, estab: e, ehDono } = await contextoPainel(estab);
  if (!ehDono) notFound();
  const [{ data: servicos }, { data: membros }] = await Promise.all([
    db.from("servicos").select("id, nome, preco_centavos, duracao_min, foto_url, servico_profissional(membro_id)").eq("estabelecimento_id", e.id).eq("ativo", true).order("ordem").order("criado_em"),
    db.from("membros").select("id, nome_exibicao, atende").eq("estabelecimento_id", e.id).eq("ativo", true),
  ]);
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Serviços</h1>
      <Servicos
        estabId={e.id}
        servicos={(servicos ?? []).map((s) => ({ ...s, profissionais: (s.servico_profissional as { membro_id: string }[]).map((x) => x.membro_id) }))}
        membros={(membros ?? []).filter((m) => m.atende)}
      />
    </div>
  );
}
