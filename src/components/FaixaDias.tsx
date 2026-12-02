"use client";

import { useRef } from "react";

type Dia = { iso: string; semana: string; numero: number };

/**
 * Faixa de dias que rola de lado: no celular com o dedo; no computador arrastando com o mouse
 * ou pelas setas. Arrastar não escolhe o dia em que o mouse foi solto.
 */
export function FaixaDias({ dias, escolhido, aoEscolher }: { dias: Dia[]; escolhido: string; aoEscolher: (iso: string) => void }) {
  const faixa = useRef<HTMLDivElement>(null);
  const arraste = useRef({ ativo: false, x: 0, scroll: 0, moveu: false });

  const rolar = (sentido: 1 | -1) => faixa.current?.scrollBy({ left: sentido * faixa.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <div className="relative">
      <button type="button" aria-label="Dias anteriores" onClick={() => rolar(-1)} className="absolute top-1/2 -left-3 z-10 hidden h-8 w-8 -translate-y-1/2 place-items-center rounded-full border border-linha bg-fundo font-bold shadow-sm sm:grid">
        ‹
      </button>
      <div
        ref={faixa}
        data-testid="faixa-dias"
        className="-mx-1 flex cursor-grab gap-2 overflow-x-auto px-1 pb-1 select-none [scrollbar-width:none] active:cursor-grabbing"
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || !faixa.current) return;
          arraste.current = { ativo: true, x: e.clientX, scroll: faixa.current.scrollLeft, moveu: false };
        }}
        onPointerMove={(e) => {
          const a = arraste.current;
          if (!a.ativo || !faixa.current) return;
          const dx = e.clientX - a.x;
          if (Math.abs(dx) > 5) a.moveu = true;
          faixa.current.scrollLeft = a.scroll - dx;
        }}
        onPointerUp={() => (arraste.current.ativo = false)}
        onPointerLeave={() => (arraste.current.ativo = false)}
        onClickCapture={(e) => {
          // Fim de um arraste: o clique não vale como escolha de dia.
          if (arraste.current.moveu) {
            e.stopPropagation();
            e.preventDefault();
            arraste.current.moveu = false;
          }
        }}
      >
        {dias.map((d) => (
          <button
            key={d.iso}
            type="button"
            draggable={false}
            onClick={() => aoEscolher(d.iso)}
            aria-pressed={escolhido === d.iso}
            aria-label={`${d.semana} ${d.numero}`}
            className="group w-14 shrink-0 overflow-hidden rounded-xl border border-linha bg-cartao text-center aria-pressed:border-principal"
          >
            <span className="block bg-linha py-0.5 text-[10px] font-extrabold tracking-wider group-aria-pressed:bg-principal group-aria-pressed:text-sobre-principal">{d.semana}</span>
            <b className="block pt-0.5 pb-1 text-xl tabular-nums">{d.numero}</b>
          </button>
        ))}
      </div>
      <button type="button" aria-label="Próximos dias" onClick={() => rolar(1)} className="absolute top-1/2 -right-3 z-10 hidden h-8 w-8 -translate-y-1/2 place-items-center rounded-full border border-linha bg-fundo font-bold shadow-sm sm:grid">
        ›
      </button>
    </div>
  );
}
