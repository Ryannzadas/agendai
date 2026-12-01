import Link from "next/link";

/** Chips para o dono trocar de quem está vendo os horários, folgas ou perfil. */
export function SeletorMembro({ base, equipe, atual }: { base: string; equipe: { id: string; nome_exibicao: string }[]; atual: string }) {
  if (equipe.length < 2) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {equipe.map((m) => (
        <Link
          key={m.id}
          href={`${base}?membro=${m.id}`}
          aria-current={m.id === atual}
          className={`rounded-full border px-3.5 py-1.5 text-sm font-bold ${m.id === atual ? "border-tinta bg-tinta text-fundo" : "border-linha bg-cartao"}`}
        >
          {m.nome_exibicao}
        </Link>
      ))}
    </div>
  );
}
