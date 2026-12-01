"use client";

import { useState, useTransition } from "react";
import { EnviarImagem } from "@/components/EnviarImagem";
import { AreaTexto, Aviso, Botao, Campo } from "@/components/ui";
import type { Estabelecimento } from "@/lib/painel";
import { formatarTelefone } from "@/lib/telefone";
import { salvarEstabelecimento } from "../../acoes";

export function FormEstabelecimento({ estab }: { estab: Estabelecimento }) {
  const [f, setF] = useState({
    nome: estab.nome,
    cor: estab.cor,
    endereco: estab.endereco ?? "",
    whatsapp: estab.whatsapp ? formatarTelefone(estab.whatsapp) : "",
    aviso: estab.aviso ?? "",
    logoUrl: estab.logo_url,
    capaUrl: estab.capa_url,
    passoMin: estab.passo_min as 15 | 30 | 60,
    antecedenciaMin: estab.antecedencia_min,
    diasAFrente: estab.dias_a_frente,
  });
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [pendente, comecar] = useTransition();
  const muda = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    comecar(async () => {
      const r = await salvarEstabelecimento(estab.id, f);
      setMsg("erro" in r ? { tipo: "erro", texto: r.erro } : { tipo: "ok", texto: "Salvo!" });
    });
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-5">
      <div className="flex gap-4">
        <EnviarImagem estabId={estab.id} tipo="logo" rotulo="Logo" url={f.logoUrl} aoEnviar={(u) => muda("logoUrl", u)} />
        <div className="flex-1">
          <EnviarImagem estabId={estab.id} tipo="capa" rotulo="Capa" formato="largo" url={f.capaUrl} aoEnviar={(u) => muda("capaUrl", u)} />
        </div>
      </div>
      <Campo id="nome" rotulo="Nome" value={f.nome} onChange={(e) => muda("nome", e.target.value)} required />
      <Campo id="endereco" rotulo="Endereço" value={f.endereco} onChange={(e) => muda("endereco", e.target.value)} placeholder="Rua, número, bairro, cidade" />
      <Campo id="whatsapp" rotulo="WhatsApp do estabelecimento" value={f.whatsapp} onChange={(e) => muda("whatsapp", e.target.value)} inputMode="tel" dica="Usado quando o profissional não cadastrou o dele." />
      <div className="flex items-end gap-3">
        <Campo id="cor" rotulo="Cor da página" value={f.cor} onChange={(e) => muda("cor", e.target.value.toLowerCase())} className="flex-1" />
        <input type="color" aria-label="Escolher cor" value={f.cor} onChange={(e) => muda("cor", e.target.value)} className="h-12 w-14 rounded-xl border border-linha" />
      </div>
      <AreaTexto id="aviso" rotulo="Aviso no comprovante" value={f.aviso} maxLength={500} onChange={(e) => muda("aviso", e.target.value)} placeholder="Chegue 10 minutos antes. Atrasos de mais de 10 minutos podem ser cancelados." />
      <fieldset className="grid grid-cols-3 gap-3">
        <legend className="mb-1.5 text-sm font-bold">Regras da agenda</legend>
        <label className="flex flex-col gap-1 text-xs text-suave">
          De quanto em quanto
          <select value={f.passoMin} onChange={(e) => muda("passoMin", Number(e.target.value) as 15 | 30 | 60)} className="h-11 rounded-xl border border-linha bg-cartao px-2 text-base text-tinta">
            <option value={15}>15 min</option>
            <option value={30}>30 min</option>
            <option value={60}>1 hora</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-suave">
          Antecedência (min)
          <input type="number" min={0} max={10080} value={f.antecedenciaMin} onChange={(e) => muda("antecedenciaMin", Number(e.target.value))} className="h-11 rounded-xl border border-linha bg-cartao px-2 text-base text-tinta" />
        </label>
        <label className="flex flex-col gap-1 text-xs text-suave">
          Até quantos dias
          <input type="number" min={1} max={180} value={f.diasAFrente} onChange={(e) => muda("diasAFrente", Number(e.target.value))} className="h-11 rounded-xl border border-linha bg-cartao px-2 text-base text-tinta" />
        </label>
      </fieldset>
      {msg && <Aviso tipo={msg.tipo}>{msg.texto}</Aviso>}
      <Botao disabled={pendente}>{pendente ? "Salvando…" : "Salvar"}</Botao>
    </form>
  );
}
