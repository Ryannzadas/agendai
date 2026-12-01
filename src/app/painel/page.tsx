import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/marca/Logo";
import { Aviso } from "@/components/ui";
import { meusEstabelecimentos } from "@/lib/painel";
import { CriarEstabelecimento } from "./CriarEstabelecimento";

export const metadata = { title: "Painel · Agendaí" };

export default async function Painel({ searchParams }: PageProps<"/painel">) {
  const { usuario, lista } = await meusEstabelecimentos();
  const { novo } = await searchParams;
  if (lista.length === 1 && !novo) redirect(`/painel/${lista[0].estabelecimentos.id}`);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 py-10">
      <div className="flex items-center justify-between">
        <Logo className="text-2xl" />
        <form action="/auth/sair" method="post">
          <button className="text-sm text-suave underline">Sair</button>
        </form>
      </div>

      {lista.length > 0 && (
        <section className="flex flex-col gap-3">
          <h1 className="text-3xl font-extrabold tracking-tight">Seus estabelecimentos</h1>
          {lista.map((m) => (
            <Link key={m.id} href={`/painel/${m.estabelecimentos.id}`} className="flex items-center justify-between rounded-2xl border border-linha bg-cartao p-4 font-bold">
              {m.estabelecimentos.nome}
              <span className="text-sm text-suave">{m.papel === "dono" ? "dono" : "profissional"}</span>
            </Link>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-extrabold tracking-tight">{lista.length ? "Criar outro" : "Crie sua agenda"}</h2>
        {!usuario.emailConfirmado ? (
          <Aviso tipo="erro">Confirme seu e-mail (abra o link que enviamos) para criar um estabelecimento.</Aviso>
        ) : (
          <CriarEstabelecimento />
        )}
        <p className="text-sm text-suave">Foi convidado por um estabelecimento? Abra o link de convite que o dono te mandou.</p>
        <Link href="/demo" target="_blank" className="text-sm font-bold text-principal">
          Ver como o cliente vê (demonstração) ↗
        </Link>
      </section>
    </main>
  );
}
