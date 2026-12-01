import { Logo } from "@/components/marca/Logo";
import { exigirUsuario } from "@/lib/sessao";
import { Aceitar } from "./Aceitar";

export const metadata = { title: "Convite · Agendaí", robots: { index: false } };

export default async function Convite({ params }: PageProps<"/convite/[token]">) {
  const { token } = await params;
  const u = await exigirUsuario(`/convite/${token}`);
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <Logo className="text-3xl" />
      <h1 className="text-2xl font-extrabold tracking-tight">Você foi convidado para uma equipe</h1>
      <p className="text-suave">Entrando como {u.email}. Ao aceitar, você terá sua própria agenda dentro do estabelecimento.</p>
      <Aceitar token={token} />
    </main>
  );
}
