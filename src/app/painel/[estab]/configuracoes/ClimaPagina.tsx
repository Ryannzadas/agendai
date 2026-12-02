"use client";

import { useState, useTransition } from "react";
import { MiniaturaPagina } from "@/components/MiniaturaPagina";
import { Aviso, Botao, Chip } from "@/components/ui";
import { ehEscuro } from "@/lib/clima/contraste";
import { SUGESTOES } from "@/lib/clima/lista";
import type { Tema } from "@/lib/clima/tipos";
import type { PedidoTema } from "@/lib/nucleo/tema";
import { aplicarTemaAcao, gerarTemaAcao } from "../../acoes";

/** "Clima da sua página": o dono descreve o clima e vê a miniatura. Nenhum código de cor ou nome de fonte aparece. */
export function ClimaPagina({ estabId, nome, temaAtual }: { estabId: string; nome: string; temaAtual: Tema | null }) {
  const [tema, setTema] = useState<Tema | null>(temaAtual);
  const [texto, setTexto] = useState("");
  const [semente, setSemente] = useState(1);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro" | "info"; texto: string } | null>(null);
  const [pendente, comecar] = useTransition();

  function gerar(pedido: PedidoTema) {
    setMsg(null);
    comecar(async () => {
      const r = await gerarTemaAcao(estabId, pedido);
      if ("erro" in r) return setMsg({ tipo: "erro", texto: r.erro });
      setTema(r.tema);
      if (r.aviso) setMsg({ tipo: "info", texto: r.aviso });
    });
  }

  function aplicar(t: Tema | null) {
    setMsg(null);
    comecar(async () => {
      const r = await aplicarTemaAcao(estabId, t);
      if ("erro" in r) return setMsg({ tipo: "erro", texto: r.erro });
      if (!t) setTema(null);
      setMsg({ tipo: "ok", texto: t ? "Clima aplicado na sua página!" : "Sua página voltou ao visual padrão." });
    });
  }

  const escuro = tema ? ehEscuro(tema) : false;

  return (
    <section aria-labelledby="clima-titulo" className="flex flex-col gap-4 rounded-2xl border border-linha p-4">
      <div>
        <h2 id="clima-titulo" className="text-xl font-extrabold tracking-tight">
          Clima da sua página
        </h2>
        <p className="text-sm text-suave">Descreva o clima do seu lugar e veja como a página de agendamento fica. Só muda depois que você aplicar.</p>
      </div>

      <div className="grid items-start gap-5 sm:grid-cols-[minmax(0,1fr)_260px]">
        <div className="flex flex-col gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (texto.trim()) gerar({ texto });
            }}
            className="flex gap-2"
          >
            <label htmlFor="clima-texto" className="sr-only">
              Descreva o clima
            </label>
            <input
              id="clima-texto"
              value={texto}
              maxLength={120}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Ex.: barbearia clássica, salão rosa e moderno…"
              className="h-11 min-w-0 flex-1 rounded-xl border border-linha bg-cartao px-3 text-base outline-none focus:border-principal"
            />
            <Botao disabled={pendente || !texto.trim()}>Ver</Botao>
          </form>
          <div className="flex flex-wrap gap-2">
            {SUGESTOES.map((s) => (
              <Chip key={s} type="button" onClick={() => (setTexto(s), gerar({ texto: s }))} disabled={pendente}>
                {s}
              </Chip>
            ))}
          </div>
          {tema && (
            <div className="flex flex-wrap gap-2">
              <Botao type="button" variante="contorno" disabled={pendente} onClick={() => (setSemente((n) => n + 1), gerar({ variarDe: tema, semente }))}>
                ↻ Outra opção
              </Botao>
              <Botao type="button" variante="contorno" disabled={pendente} onClick={() => gerar(escuro ? { clarearDe: tema } : { escurecerDe: tema })}>
                {escuro ? "☀ Mais claro" : "☾ Mais escuro"}
              </Botao>
            </div>
          )}
          {msg && <Aviso tipo={msg.tipo === "info" ? "info" : msg.tipo}>{msg.texto}</Aviso>}
          <div className="flex flex-wrap gap-2 pt-1">
            <Botao type="button" disabled={pendente || !tema} onClick={() => aplicar(tema)}>
              {pendente ? "Um instante…" : "Aplicar"}
            </Botao>
            <Botao type="button" variante="texto" disabled={pendente} onClick={() => aplicar(null)}>
              Voltar ao padrão
            </Botao>
          </div>
        </div>
        <div className="flex justify-center">
          <MiniaturaPagina tema={tema} nome={nome} />
        </div>
      </div>
    </section>
  );
}
