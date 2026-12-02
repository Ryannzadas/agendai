import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SeloHydra } from "@/components/marca/SeloHydra";
import { Logo } from "@/components/marca/Logo";
import { carregarVitrine } from "@/lib/agenda";
import { linkFontes, temaParaVariaveis } from "@/lib/clima/css";
import { usuarioAtual } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { Fluxo } from "./Fluxo";

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const v = await carregarVitrine(criarClienteAdmin(), slug);
  if (!v) return { title: "Agendaí" };
  const descricao = `Marque seu horário na ${v.nome}${v.endereco ? ` (${v.endereco})` : ""} sem precisar ligar.`;
  return {
    title: `${v.nome} · Agende seu horário`,
    description: descricao,
    openGraph: { title: v.nome, description: descricao, type: "website", locale: "pt_BR" },
    robots: v.demo ? { index: false } : undefined,
  };
}

export default async function PaginaPublica({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const v = await carregarVitrine(criarClienteAdmin(), slug);
  if (!v) notFound();

  // Quem é da equipe deste estabelecimento ganha o atalho de volta ao painel (o cliente não vê).
  const u = await usuarioAtual();
  const daEquipe = u ? (await criarClienteAdmin().from("membros").select("id").eq("estabelecimento_id", v.id).eq("usuario_id", u.id).eq("ativo", true).maybeSingle()).data : null;

  // Só o que o navegador precisa: sem os WhatsApps da equipe.
  // Quem não faz nenhum serviço não aparece (clicar nele mostraria uma lista vazia).
  const comServico = new Set(v.servicos.flatMap((s) => s.profissionais));
  const membros = v.membros.filter((m) => comServico.has(m.id)).map(({ id, nome, fotoUrl }) => ({ id, nome, fotoUrl }));
  const iniciais = v.nome
    .split(/\s+/)
    .filter((p) => p.length > 2)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

  return (
    <div
      className={`flex min-h-full flex-1 flex-col bg-pagina text-tinta ${v.tema ? "font-[family-name:var(--fonte-texto)]" : ""}`}
      style={(v.tema ? temaParaVariaveis(v.tema) : { "--cor-principal": v.cor }) as React.CSSProperties}
    >
      {v.tema && <link rel="stylesheet" href={linkFontes(v.tema)} precedence="default" />}
      {daEquipe && (
        <Link href={`/painel/${v.id}`} className="block bg-principal px-4 py-2 text-center text-sm font-extrabold text-sobre-principal">
          ← Voltar ao painel
        </Link>
      )}
      <header className="relative h-44 bg-principal bg-cover bg-center sm:h-56" style={v.capaUrl ? { backgroundImage: `url(${v.capaUrl})` } : undefined}>
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/20 to-black/70" />
        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-xl items-center gap-3 px-4 pb-4 text-white">
          {v.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={v.logoUrl} alt="" className="h-14 w-14 rounded-2xl border-2 border-white object-cover" />
          ) : (
            <div className="grid h-14 w-14 place-items-center rounded-2xl border-2 border-white bg-tinta text-lg font-extrabold text-principal">{iniciais || v.nome[0]}</div>
          )}
          <div className="min-w-0">
            <h1 className="truncate font-titulo text-2xl leading-tight font-extrabold tracking-tight">{v.nome}</h1>
            {v.endereco && <p className="truncate text-sm opacity-85">{v.endereco}</p>}
          </div>
        </div>
      </header>

      {v.demo && (
        <p className="bg-tinta px-4 py-2 text-center text-xs font-bold text-fundo">
          Demonstração do Agendaí: estabelecimento fictício. Pode marcar à vontade, nada é enviado.
        </p>
      )}
      <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-4 pb-32">
        {v.servicos.length === 0 ? (
          <p className="rounded-2xl border border-linha bg-cartao p-6 text-center text-suave">Este estabelecimento ainda está montando a agenda. Volte em breve!</p>
        ) : (
          <Fluxo
            slug={v.slug}
            nome={v.nome}
            fuso={v.fuso}
            diasAFrente={v.diasAFrente}
            demo={v.demo}
            membros={membros}
            servicos={v.servicos}
          />
        )}
      </main>

      <footer className="flex flex-col items-center gap-3 border-t border-linha bg-fundo px-4 py-6 text-sm text-suave">
        <Link href="/" className="flex items-center gap-2">
          Agenda feita com <Logo className="text-base text-tinta" />
        </Link>
        <SeloHydra />
      </footer>
    </div>
  );
}
