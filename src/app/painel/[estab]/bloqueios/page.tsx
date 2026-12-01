import { SeletorMembro } from "@/components/SeletorMembro";
import { membroAlvo } from "@/lib/membro-alvo";
import { contextoPainel } from "@/lib/painel";
import { Folgas } from "./Folgas";

export default async function Bloqueios({ params, searchParams }: PageProps<"/painel/[estab]/bloqueios">) {
  const { estab } = await params;
  const ctx = await contextoPainel(estab);
  const { alvo, equipe } = await membroAlvo(ctx, (await searchParams).membro);
  const { data } = await ctx.db.from("bloqueios").select("id, inicio, fim, motivo").eq("membro_id", alvo.id).gte("fim", new Date().toISOString()).order("inicio");
  return (
    <div className="flex max-w-2xl flex-col gap-5">
      <h1 className="text-3xl font-extrabold tracking-tight">Folgas{alvo.id === ctx.membro.id ? "" : ` de ${alvo.nome}`}</h1>
      <SeletorMembro base={`/painel/${estab}/bloqueios`} equipe={equipe} atual={alvo.id} />
      <p className="text-suave">Dias ou horários em que você não atende (férias, médico, feriado). Ninguém consegue marcar nesse período.</p>
      <Folgas key={alvo.id} estabId={estab} membroId={alvo.id} fuso={ctx.estab.fuso} lista={data ?? []} />
    </div>
  );
}
