import { notFound } from "next/navigation";
import { contextoPainel } from "@/lib/painel";
import { FormEstabelecimento } from "./FormEstabelecimento";

export default async function Configuracoes({ params }: PageProps<"/painel/[estab]/configuracoes">) {
  const { estab } = await params;
  const { estab: e, ehDono } = await contextoPainel(estab);
  if (!ehDono) notFound();
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Estabelecimento</h1>
      <FormEstabelecimento estab={e} />
    </div>
  );
}
