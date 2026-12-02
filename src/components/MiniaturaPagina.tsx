import { linkFontes, temaParaVariaveis } from "@/lib/clima/css";
import type { Tema } from "@/lib/clima/tipos";

/** Mini página de agendamento pintada com o tema (ou com o visual padrão do Agendaí quando tema = null). */
export function MiniaturaPagina({ tema, nome }: { tema: Tema | null; nome: string }) {
  const vars = (tema ? temaParaVariaveis(tema) : {}) as React.CSSProperties;
  const titulo = tema ? "var(--fonte-titulo)" : undefined;
  return (
    <div
      data-testid="miniatura"
      aria-hidden="true"
      className="w-full max-w-[260px] overflow-hidden rounded-[22px] border-4 border-[#17120f] bg-fundo text-tinta shadow-[0_14px_30px_-18px_#17120f90] select-none"
      style={{ ...vars, fontFamily: tema ? "var(--fonte-texto)" : undefined }}
    >
      {tema && <link rel="stylesheet" href={linkFontes(tema)} precedence="default" />}
      <div className="bg-principal px-3 pt-6 pb-3 text-sobre-principal">
        <div className="text-[15px] leading-tight font-extrabold" style={{ fontFamily: titulo }}>
          {nome}
        </div>
        <div className="text-[10px] opacity-80">Agende seu horário</div>
      </div>
      <div className="flex flex-col gap-2 bg-pagina p-3">
        <div className="text-[9px] font-extrabold tracking-wide text-suave">PROFISSIONAL</div>
        <div className="grid grid-cols-3 gap-1.5">
          {["R", "D", "A"].map((l, i) => (
            <div key={l} className={`grid aspect-square place-items-center rounded-lg border text-[11px] font-extrabold ${i === 0 ? "border-principal bg-apoio" : "border-linha bg-cartao"}`}>
              {l}
            </div>
          ))}
        </div>
        {[
          ["Corte", "R$ 35"],
          ["Barba", "R$ 25"],
        ].map(([s, p]) => (
          <div key={s} className="flex items-center justify-between rounded-lg border border-linha bg-cartao px-2 py-1.5 text-[11px]">
            <b style={{ fontFamily: titulo }}>{s}</b>
            <span className="font-bold">{p}</span>
          </div>
        ))}
        <div className="flex gap-1">
          {["SEG", "TER", "QUA", "QUI"].map((d, i) => (
            <div key={d} className={`flex-1 overflow-hidden rounded-md border text-center ${i === 1 ? "border-principal" : "border-linha"}`}>
              <div className={`text-[7px] font-extrabold ${i === 1 ? "bg-principal text-sobre-principal" : "bg-linha"}`}>{d}</div>
              <div className="text-[11px] font-extrabold">{8 + i}</div>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between rounded-full bg-destaque px-2 py-0.5 text-[9px] font-extrabold text-sobre-destaque">
          <span>Horário livre</span>
          <span>10:30</span>
        </div>
        <div className="mt-1 rounded-full bg-principal py-1.5 text-center text-[11px] font-extrabold text-sobre-principal">Confirmar</div>
      </div>
    </div>
  );
}
