import { formatarPreco } from "@/lib/whatsapp";

export type DadosFolhinha = {
  inicio: string;
  fuso: string;
  profissional: string;
  servico: string;
  precoCentavos: number;
  estabelecimento: string;
  cancelado?: boolean;
};

const partes = (iso: string, fuso: string) => {
  const d = new Date(iso);
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, ...o }).format(d);
  return {
    mes: `${f({ month: "long" })} ${f({ year: "numeric" })}`.toUpperCase(),
    dia: f({ day: "numeric" }),
    semana: f({ weekday: "long" }).toUpperCase(),
    hora: f({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
  };
};

/** Comprovante em forma de folha de folhinha arrancada (ideia da folhinha de destacar). */
export function Folhinha({ d, animar = false }: { d: DadosFolhinha; animar?: boolean }) {
  const p = partes(d.inicio, d.fuso);
  return (
    <div className={`serrilhado relative rounded-t-sm rounded-b-2xl bg-cartao shadow-[0_10px_24px_-16px_#17120f70] ${animar ? "animate-[cai_.7s_cubic-bezier(.2,.9,.3,1.2)]" : ""} ${d.cancelado ? "opacity-60" : ""}`}>
      <div className="rounded-t-sm bg-principal pt-3.5 pb-2 text-center text-[13px] font-extrabold tracking-[.06em] text-sobre-principal">{p.mes}</div>
      <div className="pt-1 text-center">
        <b className={`block font-titulo text-[104px] leading-none font-extrabold tracking-[-.05em] tabular-nums ${d.cancelado ? "line-through" : ""}`}>{p.dia}</b>
        <span className="text-[13px] font-extrabold tracking-[.06em] text-principal">{p.semana}</span>
      </div>
      <dl className="mx-4 mt-3.5 grid gap-2 border-t border-dashed border-linha py-3 pb-4 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-suave">Horário</dt>
          <dd className="flex text-[28px] font-extrabold tabular-nums">
            {[...p.hora].map((c, i) => (
              <span key={i} className={animar ? "inline-block animate-[tambor_.45s_cubic-bezier(.3,1.4,.5,1)_both]" : ""} style={animar ? { animationDelay: `${i * 45}ms` } : undefined}>
                {c}
              </span>
            ))}
          </dd>
        </div>
        {[
          ["Profissional", d.profissional],
          ["Serviço", d.servico],
          ["Valor", formatarPreco(d.precoCentavos)],
          ["Onde", d.estabelecimento],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3">
            <dt className="text-suave">{k}</dt>
            <dd className="text-right font-bold">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
