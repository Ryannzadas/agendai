"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Aviso, Botao } from "@/components/ui";

export function BotaoCancelar({ token }: { token: string }) {
  const router = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function cancelar() {
    setEnviando(true);
    setErro(null);
    const r = await fetch("/api/cancelar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token }) }).catch(() => null);
    setEnviando(false);
    if (!r?.ok) {
      const j = r ? await r.json().catch(() => ({})) : {};
      setErro(j.erro ?? "Sem conexão. Tente de novo.");
      return;
    }
    router.refresh();
  }

  if (!confirmando)
    return (
      <Botao variante="texto" onClick={() => setConfirmando(true)}>
        Cancelar agendamento
      </Botao>
    );

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-linha bg-cartao p-4 text-center">
      <p className="font-bold">Cancelar este horário? Ele volta a ficar livre para outra pessoa.</p>
      <div className="flex justify-center gap-2">
        <Botao variante="escuro" onClick={cancelar} disabled={enviando}>
          {enviando ? "Cancelando…" : "Sim, cancelar"}
        </Botao>
        <Botao variante="contorno" onClick={() => setConfirmando(false)}>
          Manter
        </Botao>
      </div>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
    </div>
  );
}
