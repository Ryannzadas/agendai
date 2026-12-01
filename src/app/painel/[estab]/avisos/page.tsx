import { contextoPainel } from "@/lib/painel";
import { AtivarAvisos } from "./AtivarAvisos";

export default async function Avisos({ params }: PageProps<"/painel/[estab]/avisos">) {
  const { estab } = await params;
  const { ehDono, db, membro } = await contextoPainel(estab);
  const { data } = await db.from("membros").select("avisos_equipe").eq("id", membro.id).single();
  return (
    <div className="flex max-w-xl flex-col gap-5">
      <h1 className="text-3xl font-extrabold tracking-tight">Avisos no celular</h1>
      <p className="text-suave">Receba um aviso a cada horário novo ou cancelado, mesmo com o Agendaí fechado.</p>
      <AtivarAvisos estabId={estab} ehDono={ehDono} avisosEquipe={data?.avisos_equipe ?? true} vapid={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""} />
    </div>
  );
}
