"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Aviso, Botao } from "@/components/ui";
import { aceitarConvite } from "@/app/painel/acoes";

export function Aceitar({ token }: { token: string }) {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, comecar] = useTransition();
  return (
    <div className="flex w-full flex-col gap-3">
      <Botao
        disabled={pendente}
        onClick={() =>
          comecar(async () => {
            const r = await aceitarConvite(token);
            if ("erro" in r) setErro(r.erro);
            else router.push(`/painel/${r.estabelecimentoId}/meu-perfil`);
          })
        }
      >
        {pendente ? "Entrando…" : "Aceitar convite"}
      </Botao>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
    </div>
  );
}
