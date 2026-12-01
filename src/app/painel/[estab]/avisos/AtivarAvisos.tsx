"use client";

import { useEffect, useState, useTransition } from "react";
import { Aviso, Botao } from "@/components/ui";
import { salvarAvisosEquipe } from "../../acoes";

type Estado = "carregando" | "sem-suporte" | "iphone-instalar" | "bloqueado" | "desligado" | "ligado";

const paraBytes = (base64: string) => {
  const b = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
};

export function AtivarAvisos({ estabId, ehDono, avisosEquipe, vapid }: { estabId: string; ehDono: boolean; avisosEquipe: boolean; vapid: string }) {
  const [estado, setEstado] = useState<Estado>("carregando");
  const [erro, setErro] = useState<string | null>(null);
  const [equipe, setEquipe] = useState(avisosEquipe);
  const [pendente, comecar] = useTransition();

  useEffect(() => {
    (async () => {
      const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent);
      const instalado = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
      let proximo: Estado;
      if (iphone && !instalado) proximo = "iphone-instalar";
      else if (!("serviceWorker" in navigator) || !("PushManager" in window) || !vapid) proximo = "sem-suporte";
      else if (Notification.permission === "denied") proximo = "bloqueado";
      else {
        const reg = await navigator.serviceWorker.register("/sw.js");
        proximo = (await reg.pushManager.getSubscription()) ? "ligado" : "desligado";
      }
      setEstado(proximo);
    })().catch(() => setEstado("sem-suporte"));
  }, [vapid]);

  async function ligar() {
    setErro(null);
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      if ((await Notification.requestPermission()) !== "granted") return setEstado("bloqueado");
      const inscricao = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: paraBytes(vapid) });
      const r = await fetch("/api/push", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ estabId, inscricao }) });
      if (!r.ok) throw new Error();
      setEstado("ligado");
    } catch {
      setErro("Não deu para ativar agora. Tente de novo.");
    }
  }

  async function desligar() {
    const reg = await navigator.serviceWorker.getRegistration("/sw.js");
    const inscricao = await reg?.pushManager.getSubscription();
    if (inscricao) {
      await fetch("/api/push", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ estabId, endpoint: inscricao.endpoint }) });
      await inscricao.unsubscribe();
    }
    setEstado("desligado");
  }

  return (
    <div className="flex flex-col gap-4">
      {estado === "carregando" && <p className="text-suave">Verificando este aparelho…</p>}
      {estado === "sem-suporte" && <Aviso>Este navegador não recebe avisos. No Android, use o Chrome; no computador, Chrome, Edge ou Firefox.</Aviso>}
      {estado === "bloqueado" && <Aviso tipo="erro">Os avisos estão bloqueados para este site. Libere nas configurações do navegador (ícone de cadeado ao lado do endereço) e volte aqui.</Aviso>}
      {estado === "iphone-instalar" && (
        <div className="flex flex-col gap-2 rounded-2xl border border-linha bg-cartao p-4">
          <b>No iPhone, instale o Agendaí primeiro:</b>
          <ol className="list-decimal pl-5 text-sm leading-relaxed">
            <li>Abra esta página no Safari.</li>
            <li>
              Toque em <b>Compartilhar</b> (o quadrado com a seta para cima).
            </li>
            <li>
              Escolha <b>Adicionar à Tela de Início</b>.
            </li>
            <li>Abra o Agendaí pelo ícone novo e volte nesta tela.</li>
          </ol>
          <p className="text-xs text-suave">Precisa do iOS 16.4 ou mais novo.</p>
        </div>
      )}
      {estado === "desligado" && <Botao onClick={ligar}>Ativar avisos neste aparelho</Botao>}
      {estado === "ligado" && (
        <div className="flex flex-col gap-2">
          <Aviso tipo="ok">Avisos ligados neste aparelho.</Aviso>
          <Botao variante="texto" onClick={desligar} className="self-start">
            Desligar neste aparelho
          </Botao>
        </div>
      )}
      {erro && <Aviso tipo="erro">{erro}</Aviso>}

      {ehDono && (
        <label className="flex items-center gap-3 rounded-2xl border border-linha bg-cartao p-4 text-sm font-bold">
          <input
            type="checkbox"
            checked={equipe}
            disabled={pendente}
            onChange={(e) => {
              const v = e.target.checked;
              setEquipe(v);
              comecar(async () => {
                const r = await salvarAvisosEquipe(estabId, v);
                if ("erro" in r) setEquipe(!v);
              });
            }}
            className="h-5 w-5 accent-[var(--cor-principal)]"
          />
          Também quero os avisos dos horários da equipe
        </label>
      )}
    </div>
  );
}
