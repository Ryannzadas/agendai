"use client";

import { useState, useTransition } from "react";
import { EnviarImagem } from "@/components/EnviarImagem";
import { Aviso, Botao, Campo } from "@/components/ui";
import { formatarPreco } from "@/lib/whatsapp";
import { arquivarServico, salvarServico } from "../../acoes";

type Servico = { id: string; nome: string; preco_centavos: number; duracao_min: number; foto_url: string | null; profissionais: string[] };
type Membro = { id: string; nome_exibicao: string };

const vazio = (membros: Membro[]) => ({ id: undefined as string | undefined, nome: "", preco: "", duracao: "30", foto: null as string | null, profissionais: membros.map((m) => m.id) });

export function Servicos({ estabId, servicos, membros }: { estabId: string; servicos: Servico[]; membros: Membro[] }) {
  const [f, setF] = useState(vazio(membros));
  const [aberto, setAberto] = useState(servicos.length === 0);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, comecar] = useTransition();

  function editar(s: Servico) {
    setF({ id: s.id, nome: s.nome, preco: (s.preco_centavos / 100).toFixed(2).replace(".", ","), duracao: String(s.duracao_min), foto: s.foto_url, profissionais: s.profissionais });
    setAberto(true);
  }

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const precoCentavos = Math.round(Number(f.preco.replace(/\./g, "").replace(",", ".")) * 100);
    if (!Number.isFinite(precoCentavos)) return setErro("Preço inválido. Ex.: 30,00");
    comecar(async () => {
      const r = await salvarServico(estabId, { id: f.id, nome: f.nome, precoCentavos, duracaoMin: Number(f.duracao), fotoUrl: f.foto, profissionais: f.profissionais });
      if ("erro" in r) return setErro(r.erro);
      setF(vazio(membros));
      setAberto(false);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-2">
        {servicos.map((s) => (
          <li key={s.id} className="flex items-center gap-3 rounded-2xl border border-linha bg-cartao p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {s.foto_url ? <img src={s.foto_url} alt="" className="h-12 w-12 rounded-xl object-cover" /> : <div className="h-12 w-12 rounded-xl bg-pagina" />}
            <div className="flex-1">
              <b>{s.nome}</b>
              <div className="text-sm text-suave">
                {s.duracao_min} min · {formatarPreco(s.preco_centavos)}
              </div>
            </div>
            <button onClick={() => editar(s)} className="text-sm font-bold text-principal">
              Editar
            </button>
            <button onClick={() => comecar(async () => void (await arquivarServico(estabId, s.id)))} className="text-sm text-suave underline">
              Arquivar
            </button>
          </li>
        ))}
      </ul>

      {!aberto ? (
        <Botao variante="contorno" onClick={() => setAberto(true)}>
          + Novo serviço
        </Botao>
      ) : (
        <form onSubmit={salvar} className="flex flex-col gap-4 rounded-2xl border border-linha p-4">
          <div className="flex gap-4">
            <EnviarImagem estabId={estabId} tipo="servico" rotulo="Foto" url={f.foto} aoEnviar={(u) => setF((x) => ({ ...x, foto: u }))} />
            <div className="flex flex-1 flex-col gap-3">
              <Campo id="nome" rotulo="Nome" required value={f.nome} onChange={(e) => setF((x) => ({ ...x, nome: e.target.value }))} placeholder="Corte degradê" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Campo id="preco" rotulo="Preço (R$)" required inputMode="decimal" value={f.preco} onChange={(e) => setF((x) => ({ ...x, preco: e.target.value }))} placeholder="30,00" />
            <Campo id="duracao" rotulo="Duração (min)" required type="number" min={5} max={480} value={f.duracao} onChange={(e) => setF((x) => ({ ...x, duracao: e.target.value }))} />
          </div>
          {membros.length > 0 && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-bold">Quem faz</legend>
              {membros.map((m) => (
                <label key={m.id} className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="h-5 w-5 accent-[var(--cor-principal)]"
                    checked={f.profissionais.includes(m.id)}
                    onChange={(e) => setF((x) => ({ ...x, profissionais: e.target.checked ? [...x.profissionais, m.id] : x.profissionais.filter((p) => p !== m.id) }))}
                  />
                  {m.nome_exibicao}
                </label>
              ))}
            </fieldset>
          )}
          {erro && <Aviso tipo="erro">{erro}</Aviso>}
          <div className="flex gap-3">
            <Botao disabled={pendente}>{pendente ? "Salvando…" : f.id ? "Salvar alterações" : "Adicionar serviço"}</Botao>
            <Botao type="button" variante="texto" onClick={() => (setAberto(false), setF(vazio(membros)))}>
              Cancelar
            </Botao>
          </div>
        </form>
      )}
    </div>
  );
}
