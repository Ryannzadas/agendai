import { SeletorMembro } from "@/components/SeletorMembro";
import { membroAlvo } from "@/lib/membro-alvo";
import { contextoPainel } from "@/lib/painel";
import { EditorJornada } from "./EditorJornada";

export default async function MeusHorarios({ params, searchParams }: PageProps<"/painel/[estab]/meus-horarios">) {
  const { estab } = await params;
  const ctx = await contextoPainel(estab);
  const { alvo, equipe } = await membroAlvo(ctx, (await searchParams).membro);
  const { data } = await ctx.db.from("jornadas").select("dia_semana, inicio, fim").eq("membro_id", alvo.id).order("dia_semana").order("inicio");
  const jornadas = (data ?? []).map((j) => ({ diaSemana: j.dia_semana as number, inicio: (j.inicio as string).slice(0, 5), fim: (j.fim as string).slice(0, 5) }));
  return (
    <div className="flex max-w-2xl flex-col gap-5">
      <h1 className="text-3xl font-extrabold tracking-tight">Horários de {alvo.id === ctx.membro.id ? "trabalho" : alvo.nome}</h1>
      <SeletorMembro base={`/painel/${estab}/meus-horarios`} equipe={equipe} atual={alvo.id} />
      <p className="text-suave">Os clientes só conseguem marcar dentro destes horários. Use dois intervalos no mesmo dia para deixar o almoço livre.</p>
      <EditorJornada key={alvo.id} estabId={estab} membroId={alvo.id} inicial={jornadas} />
    </div>
  );
}
