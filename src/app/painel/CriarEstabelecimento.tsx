"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Aviso, Botao, Campo } from "@/components/ui";
import { criarEstabelecimento } from "./acoes";

/** "Barbearia do Zé" → "barbearia-do-ze" */
export const paraSlug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

export function CriarEstabelecimento() {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [slug, setSlug] = useState("");
  const [mexeuSlug, setMexeuSlug] = useState(false);
  const [atendo, setAtendo] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, comecar] = useTransition();

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    comecar(async () => {
      const r = await criarEstabelecimento({ nome, slug, atendo });
      if ("erro" in r) setErro(r.erro);
      else router.push(`/painel/${r.id}`);
    });
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4">
      <Campo
        id="nome"
        rotulo="Nome do estabelecimento"
        required
        value={nome}
        onChange={(e) => {
          setNome(e.target.value);
          if (!mexeuSlug) setSlug(paraSlug(e.target.value));
        }}
        placeholder="Barbearia do Zé"
      />
      <Campo
        id="slug"
        rotulo="Link da sua página"
        required
        value={slug}
        onChange={(e) => {
          setMexeuSlug(true);
          setSlug(paraSlug(e.target.value));
        }}
        dica={`agendai-br.vercel.app/${slug || "seu-link"}`}
      />
      <label className="flex items-center gap-3 text-sm font-bold">
        <input type="checkbox" checked={atendo} onChange={(e) => setAtendo(e.target.checked)} className="h-5 w-5 accent-[var(--cor-principal)]" />
        Eu também atendo clientes
      </label>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      <Botao disabled={pendente}>{pendente ? "Criando…" : "Criar minha agenda"}</Botao>
    </form>
  );
}
