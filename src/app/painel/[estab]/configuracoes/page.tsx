import { notFound } from "next/navigation";
import { temaEsquema } from "@/lib/clima/tipos";
import { contextoPainel } from "@/lib/painel";
import { ClimaPagina } from "./ClimaPagina";
import { FormEstabelecimento } from "./FormEstabelecimento";

export default async function Configuracoes({ params }: PageProps<"/painel/[estab]/configuracoes">) {
  const { estab } = await params;
  const { estab: e, ehDono } = await contextoPainel(estab);
  if (!ehDono) notFound();
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Estabelecimento</h1>
      <ClimaPagina estabId={e.id} nome={e.nome} temaAtual={temaEsquema.safeParse(e.tema).data ?? null} />
      <div className="max-w-xl">
        <FormEstabelecimento estab={e} />
      </div>
    </div>
  );
}
