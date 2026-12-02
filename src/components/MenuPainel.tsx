"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Menu lateral do painel: a tela aberta fica destacada (aria-current="page"). */
export function MenuPainel({ itens }: { itens: [rotulo: string, href: string][] }) {
  const caminho = usePathname();
  return (
    <nav aria-label="Menu do painel" className="flex gap-1 overflow-x-auto md:flex-col">
      {itens.map(([rotulo, href]) => {
        const ativo = caminho === href || caminho.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={ativo ? "page" : undefined}
            className={`rounded-xl px-3 py-2 text-sm font-bold whitespace-nowrap transition-colors ${
              ativo ? "bg-apoio text-tinta" : "text-suave hover:bg-apoio/60 hover:text-tinta"
            }`}
          >
            {rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
