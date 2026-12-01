import Link from "next/link";
import { Folhinha } from "@/components/Folhinha";
import { Logo } from "@/components/marca/Logo";
import { SeloHydra } from "@/components/marca/SeloHydra";

const PASSOS = [
  ["Crie sua página", "Nome, link e serviços com preço e duração. Leva uns 5 minutos."],
  ["Mande o link", "Coloque no Instagram e no WhatsApp. O cliente escolhe profissional, dia e horário."],
  ["Receba o aviso", "O comprovante chega no seu WhatsApp e o celular apita a cada horário novo."],
];

const RECURSOS = [
  ["Equipe inteira", "Cada profissional com login, horários e folgas próprios. O dono vê tudo."],
  ["Sem horário duplicado", "O sistema nunca deixa dois clientes no mesmo horário com a mesma pessoa."],
  ["Cancelamento pelo link", "O cliente cancela sozinho e o horário volta a ficar livre."],
  ["Grátis", "Sem mensalidade e sem limite de agendamentos."],
];

// Fundo de pontos em meio-tom que somem nas bordas (ideia do topo do pro.reactbits.dev).
const PONTOS = {
  backgroundImage: "radial-gradient(color-mix(in oklab, var(--cor-principal) 55%, transparent) 1.2px, transparent 1.6px)",
  backgroundSize: "14px 14px",
  maskImage: "radial-gradient(ellipse 70% 60% at 70% 45%, #000 20%, transparent 75%)",
};

export default function Inicio() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5">
        <Logo className="text-2xl" />
        <Link href="/painel" className="rounded-full border border-linha px-4 py-2 text-sm font-bold">
          Entrar
        </Link>
      </header>

      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0" style={PONTOS} />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pt-6 pb-16 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:pt-14">
          <div className="flex flex-col gap-6">
            <h1 className="text-[clamp(38px,6vw,64px)] leading-[1.02] font-extrabold tracking-[-0.03em]">Sua agenda num link. O cliente marca sozinho.</h1>
            <p className="max-w-[46ch] text-lg text-suave">Para barbearia, salão, manicure, personal e tatuador. O comprovante cai no seu WhatsApp e o celular avisa a cada horário novo.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/painel" className="inline-flex h-12 items-center rounded-full bg-principal px-6 font-extrabold text-white transition-transform active:scale-[0.97]">
                Criar minha agenda grátis
              </Link>
              <Link href="/demo" className="inline-flex h-12 items-center rounded-full border border-linha bg-cartao px-6 font-extrabold">
                Ver demonstração
              </Link>
            </div>
          </div>
          <div className="mx-auto w-full max-w-[340px] rotate-[2deg] p-4 pt-6 md:justify-self-end" style={{ "--pagina": "var(--fundo)" } as React.CSSProperties}>
            <Folhinha d={{ inicio: "2026-12-07T13:30:00.000Z", fuso: "America/Sao_Paulo", profissional: "Rafa", servico: "Corte degradê", precoCentavos: 3000, estabelecimento: "Barbearia Exemplo" }} />
          </div>
        </div>
      </section>

      <section className="border-t border-linha bg-pagina">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 md:grid-cols-3">
          {PASSOS.map(([t, d], i) => (
            <div key={t} className="flex flex-col gap-2">
              <span className="text-5xl font-extrabold text-principal tabular-nums">{i + 1}</span>
              <h2 className="text-xl font-extrabold">{t}</h2>
              <p className="text-suave">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-14 sm:grid-cols-2">
        {RECURSOS.map(([t, d]) => (
          <div key={t} className="rounded-2xl border border-linha bg-cartao p-5">
            <h3 className="text-lg font-extrabold">{t}</h3>
            <p className="text-suave">{d}</p>
          </div>
        ))}
      </section>

      <section className="bg-tinta text-fundo">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-5 px-4 py-14 md:flex-row md:items-center md:justify-between">
          <h2 className="text-3xl font-extrabold tracking-tight">Seu primeiro cliente pode marcar ainda hoje.</h2>
          <Link href="/painel" className="inline-flex h-12 items-center rounded-full bg-principal px-6 font-extrabold text-white">
            Criar minha agenda
          </Link>
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-suave sm:flex-row">
        <div className="flex gap-4">
          <Link href="/privacidade" className="underline">
            Privacidade
          </Link>
          <Link href="/demo" className="underline">
            Demonstração
          </Link>
        </div>
        <SeloHydra />
      </footer>
    </div>
  );
}
