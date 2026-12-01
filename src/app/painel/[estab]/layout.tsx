import Link from "next/link";
import { Logo } from "@/components/marca/Logo";
import { contextoPainel } from "@/lib/painel";

export default async function LayoutPainel({ children, params }: LayoutProps<"/painel/[estab]">) {
  const { estab } = await params;
  const { estab: e, ehDono } = await contextoPainel(estab);
  const base = `/painel/${e.id}`;
  const itens = [
    ["Agenda", `${base}/agenda`],
    ["Meus horários", `${base}/meus-horarios`],
    ["Folgas", `${base}/bloqueios`],
    ["Meu perfil", `${base}/meu-perfil`],
    ...(ehDono
      ? [
          ["Serviços", `${base}/servicos`],
          ["Equipe", `${base}/equipe`],
          ["Estabelecimento", `${base}/configuracoes`],
        ]
      : []),
    ["Avisos no celular", `/painel/notificacoes?estab=${e.id}`],
  ];

  return (
    <div className="flex min-h-full flex-1 flex-col md:flex-row">
      <aside className="flex flex-col gap-1 border-b border-linha p-4 md:w-56 md:border-r md:border-b-0">
        <Link href="/painel?novo=1" className="mb-3">
          <Logo className="text-xl" />
        </Link>
        <div className="mb-2 truncate text-sm font-bold text-suave">{e.nome}</div>
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          {itens.map(([rotulo, href]) => (
            <Link key={href} href={href} className="rounded-xl px-3 py-2 text-sm font-bold whitespace-nowrap text-suave hover:bg-apoio hover:text-tinta">
              {rotulo}
            </Link>
          ))}
        </nav>
        <a href={`/${e.slug}`} target="_blank" className="mt-3 text-sm font-bold text-principal">
          Ver minha página ↗
        </a>
      </aside>
      <main className="flex-1 px-4 py-6 md:px-8">{children}</main>
    </div>
  );
}
