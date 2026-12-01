import { SeletorMembro } from "@/components/SeletorMembro";
import { membroAlvo } from "@/lib/membro-alvo";
import { contextoPainel } from "@/lib/painel";
import { formatarTelefone } from "@/lib/telefone";
import { FormPerfil } from "./FormPerfil";

export default async function MeuPerfil({ params, searchParams }: PageProps<"/painel/[estab]/meu-perfil">) {
  const { estab } = await params;
  const ctx = await contextoPainel(estab);
  const { alvo, equipe } = await membroAlvo(ctx, (await searchParams).membro);
  const { data: m } = await ctx.db.from("membros").select("nome_exibicao, foto_url, whatsapp").eq("id", alvo.id).single();
  return (
    <div className="flex max-w-xl flex-col gap-5">
      <h1 className="text-3xl font-extrabold tracking-tight">{alvo.id === ctx.membro.id ? "Meu perfil" : `Perfil de ${alvo.nome}`}</h1>
      <SeletorMembro base={`/painel/${estab}/meu-perfil`} equipe={equipe} atual={alvo.id} />
      <p className="text-suave">É assim que os clientes te veem na página. O WhatsApp recebe os comprovantes de agendamento.</p>
      <FormPerfil key={alvo.id} estabId={estab} membroId={alvo.id} inicial={{ nome: m?.nome_exibicao ?? "", foto: m?.foto_url ?? null, whatsapp: m?.whatsapp ? formatarTelefone(m.whatsapp) : "" }} />
    </div>
  );
}
