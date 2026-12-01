"use client";

import { useState, useTransition } from "react";
import { Aviso, Botao, Campo } from "@/components/ui";
import { localParaUtc } from "@/lib/horarios";
import { apagarBloqueio, criarBloqueio } from "../../acoes";

type Bloqueio = { id: string; inicio: string; fim: string; motivo: string | null };

export function Folgas({ estabId, membroId, fuso, lista }: { estabId: string; membroId: string; fuso: string; lista: Bloqueio[] }) {
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: fuso }).format(new Date());
  const [f, setF] = useState({ diaInicio: hoje, diaFim: hoje, diaInteiro: true, horaInicio: "12:00", horaFim: "14:00", motivo: "" });
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [pendente, comecar] = useTransition();
  const fmt = (iso: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const inicio = localParaUtc(f.diaInicio, f.diaInteiro ? "00:00" : f.horaInicio, fuso);
    // Dia inteiro: até a meia-noite do dia seguinte ao último dia.
    const fim = f.diaInteiro ? new Date(localParaUtc(f.diaFim, "00:00", fuso).getTime() + 86_400_000) : localParaUtc(f.diaFim, f.horaFim, fuso);
    comecar(async () => {
      const r = await criarBloqueio(estabId, membroId, { inicio: inicio.toISOString(), fim: fim.toISOString(), motivo: f.motivo });
      if ("erro" in r) setMsg({ tipo: "erro", texto: r.erro });
      else setMsg(r.aviso ? { tipo: "erro", texto: `Folga salva. ${r.aviso}` } : { tipo: "ok", texto: "Folga salva!" });
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <ul className="flex flex-col gap-2">
        {lista.length === 0 && <li className="text-sm text-suave">Nenhuma folga marcada.</li>}
        {lista.map((b) => (
          <li key={b.id} className="flex items-center gap-3 rounded-2xl border border-linha bg-cartao p-3">
            <div className="flex-1">
              <b className="tabular-nums">
                {fmt(b.inicio)} → {fmt(b.fim)}
              </b>
              {b.motivo && <div className="text-sm text-suave">{b.motivo}</div>}
            </div>
            <button onClick={() => comecar(async () => void (await apagarBloqueio(estabId, b.id)))} className="text-sm text-suave underline">
              Apagar
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={salvar} className="flex flex-col gap-4 rounded-2xl border border-linha p-4">
        <b>Nova folga</b>
        <label className="flex items-center gap-3 text-sm font-bold">
          <input type="checkbox" checked={f.diaInteiro} onChange={(e) => setF({ ...f, diaInteiro: e.target.checked })} className="h-5 w-5 accent-[var(--cor-principal)]" />
          Dia inteiro
        </label>
        <div className="grid grid-cols-2 gap-3">
          <Campo id="diaInicio" rotulo="De" type="date" value={f.diaInicio} min={hoje} onChange={(e) => setF({ ...f, diaInicio: e.target.value, diaFim: e.target.value > f.diaFim ? e.target.value : f.diaFim })} />
          <Campo id="diaFim" rotulo="Até" type="date" value={f.diaFim} min={f.diaInicio} onChange={(e) => setF({ ...f, diaFim: e.target.value })} />
          {!f.diaInteiro && (
            <>
              <Campo id="horaInicio" rotulo="Hora de início" type="time" value={f.horaInicio} onChange={(e) => setF({ ...f, horaInicio: e.target.value })} />
              <Campo id="horaFim" rotulo="Hora de fim" type="time" value={f.horaFim} onChange={(e) => setF({ ...f, horaFim: e.target.value })} />
            </>
          )}
        </div>
        <Campo id="motivo" rotulo="Motivo (só você vê)" value={f.motivo} maxLength={120} onChange={(e) => setF({ ...f, motivo: e.target.value })} placeholder="Férias" />
        {msg && <Aviso tipo={msg.tipo}>{msg.texto}</Aviso>}
        <Botao disabled={pendente} className="self-start">
          {pendente ? "Salvando…" : "Salvar folga"}
        </Botao>
      </form>
    </div>
  );
}
