import Link from "next/link";
import { agruparPorDia, diasDaSemana, somarDias } from "@/lib/agrupar";
import { hojeNoFuso, localParaUtc } from "@/lib/horarios";
import { contextoPainel } from "@/lib/painel";
import { Agenda, type ItemAgenda } from "./Agenda";

const titulo = (dia: string, fuso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, ...o }).format(localParaUtc(dia, "12:00", fuso));

export default async function PaginaAgenda({ params, searchParams }: PageProps<"/painel/[estab]/agenda">) {
  const { estab } = await params;
  const q = await searchParams;
  const { db, estab: e, ehDono, membro } = await contextoPainel(estab);
  const fuso = e.fuso;
  const hoje = hojeNoFuso(new Date(), fuso);
  const dia = typeof q.dia === "string" && /^\d{4}-\d{2}-\d{2}$/.test(q.dia) ? q.dia : hoje;
  const semana = q.visao === "semana";
  const filtro = ehDono && typeof q.membro === "string" ? q.membro : null;

  const dias = semana ? diasDaSemana(dia) : [dia];
  const de = localParaUtc(dias[0], "00:00", fuso);
  const ate = new Date(localParaUtc(dias.at(-1)!, "00:00", fuso).getTime() + 86_400_000);

  // A RLS garante: o profissional só recebe os dele; o dono recebe os da equipe.
  let consulta = db
    .from("agendamentos")
    .select("id, inicio, fim, status, cliente_nome, cliente_telefone, servico_nome, membro_id, membros(nome_exibicao, foto_url)")
    .eq("estabelecimento_id", e.id)
    .gte("inicio", de.toISOString())
    .lt("inicio", ate.toISOString())
    .order("inicio");
  if (filtro) consulta = consulta.eq("membro_id", filtro);
  if (!ehDono) consulta = consulta.eq("membro_id", membro.id);
  const [{ data }, { data: equipe }] = await Promise.all([
    consulta,
    ehDono ? db.from("membros").select("id, nome_exibicao").eq("estabelecimento_id", e.id).eq("ativo", true).eq("atende", true) : Promise.resolve({ data: [] }),
  ]);

  const itens: ItemAgenda[] = (data ?? []).map((a) => {
    const m = a.membros as unknown as { nome_exibicao: string; foto_url: string | null };
    return { id: a.id, inicio: a.inicio, status: a.status, cliente: a.cliente_nome, telefone: a.cliente_telefone, servico: a.servico_nome, profissional: m.nome_exibicao, foto: m.foto_url };
  });
  const grupos = agruparPorDia(itens, fuso);
  const passo = semana ? 7 : 1;
  const base = `/painel/${e.id}/agenda`;
  const link = (extra: Record<string, string | null>) => {
    const p = new URLSearchParams();
    const tudo = { dia, visao: semana ? "semana" : null, membro: filtro, ...extra };
    for (const [k, v] of Object.entries(tudo)) if (v) p.set(k, v);
    return `${base}?${p}`;
  };

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight first-letter:uppercase">
          {semana ? `Semana de ${titulo(dias[0], fuso, { day: "numeric", month: "short" })}` : titulo(dia, fuso, { weekday: "long", day: "numeric", month: "long" })}
        </h1>
        <div className="flex items-center gap-1">
          <Link href={link({ dia: somarDias(dia, -passo) })} aria-label="Anterior" className="grid h-10 w-10 place-items-center rounded-full border border-linha bg-cartao font-bold">
            ‹
          </Link>
          <Link href={link({ dia: hoje })} className="h-10 rounded-full border border-linha bg-cartao px-4 py-2 text-sm font-bold">
            Hoje
          </Link>
          <Link href={link({ dia: somarDias(dia, passo) })} aria-label="Próximo" className="grid h-10 w-10 place-items-center rounded-full border border-linha bg-cartao font-bold">
            ›
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href={link({ visao: null })} aria-current={!semana} className={`rounded-full border px-3.5 py-1.5 text-sm font-bold ${!semana ? "border-tinta bg-tinta text-fundo" : "border-linha bg-cartao"}`}>
          Dia
        </Link>
        <Link href={link({ visao: "semana" })} aria-current={semana} className={`rounded-full border px-3.5 py-1.5 text-sm font-bold ${semana ? "border-tinta bg-tinta text-fundo" : "border-linha bg-cartao"}`}>
          Semana
        </Link>
        {ehDono && (equipe ?? []).length > 1 && (
          <>
            <span className="mx-1 w-px bg-linha" />
            <Link href={link({ membro: null })} className={`rounded-full border px-3.5 py-1.5 text-sm font-bold ${!filtro ? "border-tinta bg-tinta text-fundo" : "border-linha bg-cartao"}`}>
              Todos
            </Link>
            {(equipe ?? []).map((m) => (
              <Link key={m.id} href={link({ membro: m.id })} className={`rounded-full border px-3.5 py-1.5 text-sm font-bold ${filtro === m.id ? "border-tinta bg-tinta text-fundo" : "border-linha bg-cartao"}`}>
                {m.nome_exibicao}
              </Link>
            ))}
          </>
        )}
      </div>

      <Agenda estabId={e.id} fuso={fuso} dias={dias} grupos={Object.fromEntries(grupos)} mostrarProfissional={ehDono} />
    </div>
  );
}
