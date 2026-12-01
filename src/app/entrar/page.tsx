import { Logo } from "@/components/marca/Logo";
import { rotaVoltaSegura } from "@/lib/sessao-regras";
import { Formulario } from "./Formulario";

export const metadata = { title: "Entrar · Agendaí" };

export default async function Entrar({ searchParams }: PageProps<"/entrar">) {
  const p = await searchParams;
  const volta = rotaVoltaSegura(typeof p.volta === "string" ? p.volta : null);
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center gap-8 px-4 py-16">
      <Logo className="text-4xl" />
      <h1 className="text-center text-2xl font-extrabold tracking-tight">Entre para cuidar da sua agenda</h1>
      {p.erro && <p className="text-center text-sm text-red-600">O link expirou ou já foi usado. Peça outro.</p>}
      <Formulario volta={volta} />
    </main>
  );
}
