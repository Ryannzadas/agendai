import Link from "next/link";
import { contextoPainel } from "@/lib/painel";

/** Primeiros passos: o dono vê o que falta para a página receber agendamentos. */
export default async function Inicio({ params }: PageProps<"/painel/[estab]">) {
  const { estab } = await params;
  const { db, estab: e, membro, ehDono } = await contextoPainel(estab);
  const [{ count: servicos }, { count: jornadas }] = await Promise.all([
    db.from("servicos").select("id", { count: "exact", head: true }).eq("estabelecimento_id", e.id).eq("ativo", true),
    db.from("jornadas").select("id", { count: "exact", head: true }).eq("membro_id", membro.id),
  ]);
  const passos = [
    ...(ehDono ? [{ feito: (servicos ?? 0) > 0, texto: "Cadastre seus serviços (nome, preço e duração)", href: "servicos" }] : []),
    { feito: (jornadas ?? 0) > 0 || !membro.atende, texto: "Defina seus horários de trabalho", href: "meus-horarios" },
    { feito: !!membro.whatsapp, texto: "Coloque seu WhatsApp para receber os comprovantes", href: "meu-perfil" },
    ...(ehDono ? [{ feito: !!e.logo_url, texto: "Envie o logo e a capa da página", href: "configuracoes" }] : []),
  ];
  const faltam = passos.filter((p) => !p.feito).length;

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <h1 className="text-3xl font-extrabold tracking-tight">{faltam ? `Faltam ${faltam} passo${faltam > 1 ? "s" : ""}` : "Tudo pronto!"}</h1>
      <ol className="flex flex-col gap-2">
        {passos.map((p) => (
          <li key={p.href}>
            <Link href={`/painel/${e.id}/${p.href}`} className="flex items-center gap-3 rounded-2xl border border-linha bg-cartao p-4 font-bold">
              <span className={`grid h-6 w-6 place-items-center rounded-full text-xs ${p.feito ? "bg-sucesso text-white" : "border border-linha"}`}>{p.feito ? "✓" : ""}</span>
              <span className={p.feito ? "text-suave line-through" : ""}>{p.texto}</span>
            </Link>
          </li>
        ))}
      </ol>
      <p className="text-suave">
        Seu link: <a className="font-bold text-principal" href={`/${e.slug}`} target="_blank">agendai-br.vercel.app/{e.slug}</a>
      </p>
      <Link href={`/painel/${e.id}/agenda`} className="font-bold underline">
        Ir para a agenda
      </Link>
    </div>
  );
}
