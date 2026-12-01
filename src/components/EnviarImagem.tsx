"use client";

import { useRef, useState, useTransition } from "react";
import { enviarImagem } from "@/app/painel/acoes";

type Props = {
  estabId: string;
  tipo: "logo" | "capa" | "servico" | "membro";
  url: string | null;
  rotulo: string;
  aoEnviar: (url: string) => void;
  formato?: "quadrado" | "largo";
};

export function EnviarImagem({ estabId, tipo, url, rotulo, aoEnviar, formato = "quadrado" }: Props) {
  const entrada = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, comecar] = useTransition();

  function escolher(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    setErro(null);
    const dados = new FormData();
    dados.set("arquivo", arquivo);
    comecar(async () => {
      const r = await enviarImagem(estabId, tipo, dados);
      if ("erro" in r) setErro(r.erro);
      else aoEnviar(r.url);
    });
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-bold">{rotulo}</span>
      <button
        type="button"
        onClick={() => entrada.current?.click()}
        className={`relative overflow-hidden rounded-xl border border-dashed border-linha bg-pagina text-sm text-suave ${formato === "largo" ? "aspect-[3/1] w-full" : "h-24 w-24"}`}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <span>{pendente ? "Enviando…" : "Escolher imagem"}</span>
        )}
      </button>
      <input ref={entrada} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={escolher} />
      {erro && <p className="text-sm text-perigo">{erro}</p>}
    </div>
  );
}
