"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function BotaoEstabelecimento({ id, ativo }: { id: string; ativo: boolean }) {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);

  async function alternar() {
    if (ativo && !confirm("Tirar este estabelecimento do ar? A página dele some até você reativar.")) return;
    setEnviando(true);
    await fetch("/api/admin", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ acao: ativo ? "desativar-estabelecimento" : "reativar-estabelecimento", id }),
    });
    setEnviando(false);
    router.refresh();
  }

  return (
    <button onClick={alternar} disabled={enviando} className={`rounded-full px-3 py-1 text-xs font-extrabold ${ativo ? "border border-linha" : "bg-principal text-white"}`}>
      {ativo ? "Desativar" : "Reativar"}
    </button>
  );
}
