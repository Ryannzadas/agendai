import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Folhinha } from "@/components/Folhinha";
import { Logo } from "@/components/marca/Logo";
import { Aviso } from "@/components/ui";
import { linkFontes, temaParaVariaveis } from "@/lib/clima/css";
import { buscarComprovante } from "@/lib/comprovante";
import { urlDoSite } from "@/lib/site";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { BotaoCancelar } from "./BotaoCancelar";

export const metadata: Metadata = { title: "Comprovante · Agendaí", robots: { index: false, follow: false } };

export default async function Comprovante({ params }: PageProps<"/c/[token]">) {
  const { token } = await params;
  // Só leitura: abrir este link (inclusive pela prévia do WhatsApp) nunca cancela nada.
  const c = await buscarComprovante(criarClienteAdmin(), token, urlDoSite());
  if (!c) notFound();
  const cancelado = c.status === "cancelado";
  const passou = c.passou;

  return (
    <main
      className={`flex flex-1 flex-col items-center bg-pagina px-4 py-8 text-tinta ${c.tema ? "font-[family-name:var(--fonte-texto)]" : ""}`}
      style={(c.tema ? temaParaVariaveis(c.tema) : { "--cor-principal": c.cor }) as React.CSSProperties}
    >
      {c.tema && <link rel="stylesheet" href={linkFontes(c.tema)} precedence="default" />}
      <div className="flex w-full max-w-sm flex-col gap-4">
        <p className="text-center text-base font-extrabold">{cancelado ? "Agendamento cancelado" : passou ? "Este horário já passou" : `${c.cliente}, seu horário está marcado`}</p>
        <Folhinha d={{ inicio: c.inicio, fuso: c.fuso, profissional: c.profissional, servico: c.servico, precoCentavos: c.precoCentavos, estabelecimento: c.estabelecimento, cancelado }} />
        {c.whatsapp && !passou && (
          <a href={c.whatsapp} className="inline-flex h-12 items-center justify-center rounded-full bg-principal font-extrabold text-sobre-principal">
            Enviar comprovante no WhatsApp
          </a>
        )}
        {c.demo && <Aviso>Isto é uma demonstração.</Aviso>}
        {!cancelado && !passou && <BotaoCancelar token={token} />}
        {cancelado && (
          <Link href={`/${c.slug}`} className="inline-flex h-12 items-center justify-center rounded-full border border-linha bg-cartao font-extrabold">
            Marcar outro horário
          </Link>
        )}
        <Link href="/" className="mt-4 flex justify-center">
          <Logo className="text-base" />
        </Link>
      </div>
    </main>
  );
}
