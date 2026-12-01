"use client";

import { useState, useTransition } from "react";
import { EnviarImagem } from "@/components/EnviarImagem";
import { Aviso, Botao, Campo } from "@/components/ui";
import { salvarPerfilMembro } from "../../acoes";

export function FormPerfil({ estabId, membroId, inicial }: { estabId: string; membroId: string; inicial: { nome: string; foto: string | null; whatsapp: string } }) {
  const [f, setF] = useState(inicial);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [pendente, comecar] = useTransition();

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    comecar(async () => {
      const r = await salvarPerfilMembro(estabId, membroId, { nomeExibicao: f.nome, fotoUrl: f.foto, whatsapp: f.whatsapp });
      setMsg("erro" in r ? { tipo: "erro", texto: r.erro } : { tipo: "ok", texto: "Perfil salvo!" });
    });
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-4">
      <EnviarImagem estabId={estabId} tipo="membro" rotulo="Foto" url={f.foto} aoEnviar={(u) => setF({ ...f, foto: u })} />
      <Campo id="nome" rotulo="Nome que aparece para o cliente" required maxLength={60} value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} />
      <Campo id="whatsapp" rotulo="WhatsApp" inputMode="tel" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} placeholder="(81) 98677-0000" />
      {msg && <Aviso tipo={msg.tipo}>{msg.texto}</Aviso>}
      <Botao disabled={pendente} className="self-start">
        {pendente ? "Salvando…" : "Salvar"}
      </Botao>
    </form>
  );
}
