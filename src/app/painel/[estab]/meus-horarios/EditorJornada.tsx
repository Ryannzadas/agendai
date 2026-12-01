"use client";

import { useState, useTransition } from "react";
import { Aviso, Botao } from "@/components/ui";
import type { JornadaEntrada } from "@/lib/nucleo/validacao";
import { salvarJornada } from "../../acoes";

const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const ORDEM = [1, 2, 3, 4, 5, 6, 0];

export function EditorJornada({ estabId, membroId, inicial }: { estabId: string; membroId: string; inicial: JornadaEntrada[] }) {
  const [lista, setLista] = useState(inicial);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [pendente, comecar] = useTransition();

  const doDia = (d: number) => lista.map((j, i) => ({ ...j, i })).filter((j) => j.diaSemana === d);
  const muda = (i: number, campo: "inicio" | "fim", v: string) => setLista((l) => l.map((j, k) => (k === i ? { ...j, [campo]: v } : j)));
  const adiciona = (d: number) => {
    const ultimo = doDia(d).at(-1);
    setLista((l) => [...l, ultimo ? { diaSemana: d, inicio: ultimo.fim, fim: ultimo.fim < "18:00" ? "18:00" : "20:00" } : { diaSemana: d, inicio: "09:00", fim: "18:00" }]);
  };
  const remove = (i: number) => setLista((l) => l.filter((_, k) => k !== i));
  const copiarSegunda = () => setLista((l) => [...l.filter((j) => ![2, 3, 4, 5].includes(j.diaSemana)), ...[2, 3, 4, 5].flatMap((d) => l.filter((j) => j.diaSemana === 1).map((j) => ({ ...j, diaSemana: d })))]);

  function salvar() {
    setMsg(null);
    comecar(async () => {
      const r = await salvarJornada(estabId, membroId, lista);
      setMsg("erro" in r ? { tipo: "erro", texto: r.erro } : { tipo: "ok", texto: "Horários salvos!" });
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {ORDEM.map((d) => (
        <div key={d} className="flex flex-col gap-2 rounded-2xl border border-linha bg-cartao p-3 sm:flex-row sm:items-start">
          <b className="w-24 pt-2">{DIAS[d]}</b>
          <div className="flex flex-1 flex-col gap-2">
            {doDia(d).length === 0 && <span className="pt-2 text-sm text-suave">Fechado</span>}
            {doDia(d).map((j) => (
              <div key={j.i} className="flex items-center gap-2">
                <input type="time" aria-label={`${DIAS[d]} início`} value={j.inicio} onChange={(e) => muda(j.i, "inicio", e.target.value)} className="h-10 rounded-xl border border-linha bg-fundo px-2 tabular-nums" />
                <span className="text-suave">às</span>
                <input type="time" aria-label={`${DIAS[d]} fim`} value={j.fim} onChange={(e) => muda(j.i, "fim", e.target.value)} className="h-10 rounded-xl border border-linha bg-fundo px-2 tabular-nums" />
                <button onClick={() => remove(j.i)} aria-label="Remover intervalo" className="ml-1 h-10 w-10 rounded-full text-suave hover:bg-apoio">
                  ×
                </button>
              </div>
            ))}
          </div>
          <button onClick={() => adiciona(d)} className="self-start pt-2 text-sm font-bold text-principal">
            + intervalo
          </button>
        </div>
      ))}
      <button onClick={copiarSegunda} className="self-start text-sm font-bold underline">
        Copiar segunda para terça a sexta
      </button>
      {msg && <Aviso tipo={msg.tipo}>{msg.texto}</Aviso>}
      <Botao onClick={salvar} disabled={pendente} className="self-start">
        {pendente ? "Salvando…" : "Salvar horários"}
      </Botao>
    </div>
  );
}
