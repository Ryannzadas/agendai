"use client";

import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import { formatarTelefone } from "@/lib/telefone";
import { cancelarPeloPainel } from "../../acoes";

export type ItemAgenda = { id: string; inicio: string; status: string; cliente: string; telefone: string; servico: string; profissional: string; foto: string | null };

type Props = { estabId: string; fuso: string; dias: string[]; grupos: Record<string, ItemAgenda[]>; mostrarProfissional: boolean };

export function Agenda({ estabId, fuso, dias, grupos, mostrarProfissional }: Props) {
  const router = useRouter();
  const [pendente, comecar] = useTransition();

  // Atualiza sozinha a cada minuto e ao voltar para a aba.
  useEffect(() => {
    const atualizar = () => document.visibilityState === "visible" && router.refresh();
    const t = setInterval(atualizar, 60_000);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, [router]);

  const hora = (iso: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
  const nomeDia = (dia: string) => {
    const [a, m, d] = dia.split("-").map(Number);
    return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "short" }).format(new Date(Date.UTC(a, m - 1, d, 12)));
  };

  function cancelar(it: ItemAgenda) {
    if (!confirm(`Cancelar o horário de ${it.cliente} às ${hora(it.inicio)}? Avise o cliente pelo WhatsApp.`)) return;
    comecar(async () => {
      await cancelarPeloPainel(estabId, it.id);
      router.refresh();
    });
  }

  return (
    <div className={`flex flex-col gap-6 ${pendente ? "opacity-60" : ""}`}>
      {dias.map((dia) => {
        const itens = grupos[dia] ?? [];
        return (
          <section key={dia}>
            {dias.length > 1 && <h2 className="mb-2 text-sm font-extrabold text-suave first-letter:uppercase">{nomeDia(dia)}</h2>}
            {itens.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-linha p-4 text-sm text-suave">Nenhum agendamento.</p>
            ) : (
              <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4">
                {itens.map((it) => {
                  const cancelado = it.status === "cancelado";
                  return (
                    <div key={it.id} className="contents">
                      <div className={`pt-3 text-xl font-extrabold tabular-nums ${cancelado ? "text-suave line-through" : ""}`}>{hora(it.inicio)}</div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-linha py-3">
                        <div className="min-w-0 flex-1 basis-full sm:basis-auto">
                          <b className={cancelado ? "text-suave" : ""}>{it.cliente}</b>
                          <span className="block text-sm text-suave">
                            {it.servico} · {formatarTelefone(it.telefone)}
                            {mostrarProfissional && ` · ${it.profissional}`}
                          </span>
                        </div>
                        {cancelado ? (
                          <span className="rounded-full border border-linha px-2 py-0.5 text-xs font-bold text-suave line-through">cancelado</span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <a href={`https://wa.me/${it.telefone}`} target="_blank" rel="noopener" className="rounded-full bg-apoio px-3 py-1.5 text-xs font-extrabold">
                              WhatsApp
                            </a>
                            <a href={`tel:+${it.telefone}`} className="rounded-full border border-linha px-3 py-1.5 text-xs font-extrabold">
                              Ligar
                            </a>
                            <button onClick={() => cancelar(it)} className="text-xs text-suave underline">
                              Cancelar
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
