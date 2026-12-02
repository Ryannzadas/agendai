import Link from "next/link";
import { Logo } from "@/components/marca/Logo";

export default function NaoEncontrado() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center gap-5 px-4 py-16 text-center">
      <Logo className="text-3xl" />
      <h1 className="text-2xl font-extrabold tracking-tight">Página não encontrada</h1>
      <p className="text-suave">O link pode estar errado, ou essa página não é da sua conta.</p>
      <Link href="/" className="inline-flex h-11 items-center rounded-full bg-principal px-5 font-extrabold text-white">
        Ir para o início
      </Link>
    </main>
  );
}
