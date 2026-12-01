import { Logo } from "@/components/marca/Logo";
import { SeloHydra } from "@/components/marca/SeloHydra";

export default function Inicio() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-10 px-4 py-16">
      <Logo className="text-5xl" />
      <footer className="mt-auto">
        <SeloHydra />
      </footer>
    </main>
  );
}
