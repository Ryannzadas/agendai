"use client";

import { useState, useTransition } from "react";
import { Aviso, Botao } from "@/components/ui";
import { criarConvite, removerMembro } from "../../acoes";

type Membro = { id: string; papel: string; nome_exibicao: string; foto_url: string | null; atende: boolean; euMesmo: boolean };

export function Equipe({ estabId, membros }: { estabId: string; membros: Membro[] }) {
  const [link, setLink] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, comecar] = useTransition();

  function convidar() {
    setErro(null);
    setCopiado(false);
    comecar(async () => {
      const r = await criarConvite(estabId);
      if ("erro" in r) setErro(r.erro);
      else setLink(r.link);
    });
  }

  function remover(m: Membro) {
    if (!confirm(`Tirar ${m.nome_exibicao} da equipe? Os horários dele deixam de aparecer na sua página.`)) return;
    comecar(async () => {
      const r = await removerMembro(estabId, m.id);
      if ("erro" in r) setErro(r.erro);
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <ul className="flex flex-col gap-2">
        {membros.map((m) => (
          <li key={m.id} className="flex items-center gap-3 rounded-2xl border border-linha bg-cartao p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {m.foto_url ? <img src={m.foto_url} alt="" className="h-10 w-10 rounded-xl object-cover" /> : <div className="grid h-10 w-10 place-items-center rounded-xl bg-apoio font-extrabold">{m.nome_exibicao[0]?.toUpperCase()}</div>}
            <div className="flex-1">
              <b>{m.nome_exibicao}</b> {m.euMesmo && <span className="text-sm text-suave">(você)</span>}
              <div className="text-sm text-suave">{m.papel === "dono" ? (m.atende ? "dono · atende" : "dono") : "profissional"}</div>
            </div>
            {!m.euMesmo && (
              <button onClick={() => remover(m)} className="text-sm text-suave underline">
                Remover
              </button>
            )}
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-3 rounded-2xl border border-linha p-4">
        <b>Convidar profissional</b>
        <p className="text-sm text-suave">Gere um link e mande pelo WhatsApp. Ele vale por 7 dias e para uma pessoa só.</p>
        {link ? (
          <div className="flex flex-col gap-2">
            <code className="rounded-xl bg-pagina p-3 text-sm break-all">{link}</code>
            <div className="flex flex-wrap gap-2">
              <Botao
                type="button"
                variante="escuro"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link);
                    setCopiado(true);
                  } catch {
                    setCopiado(false);
                  }
                }}
              >
                {copiado ? "Copiado!" : "Copiar link"}
              </Botao>
              <a href={`https://wa.me/?text=${encodeURIComponent(`Entre na nossa equipe no Agendaí: ${link}`)}`} target="_blank" rel="noopener" className="inline-flex h-11 items-center rounded-full border border-linha px-5 text-sm font-extrabold">
                Mandar no WhatsApp
              </a>
            </div>
          </div>
        ) : (
          <Botao type="button" onClick={convidar} disabled={pendente}>
            {pendente ? "Gerando…" : "Gerar link de convite"}
          </Botao>
        )}
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
      </div>
    </div>
  );
}
