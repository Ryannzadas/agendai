"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { Folhinha } from "@/components/Folhinha";
import { Aviso, Botao, Campo } from "@/components/ui";
import { formatarPreco } from "@/lib/whatsapp";

type Membro = { id: string; nome: string; fotoUrl: string | null };
type Servico = { id: string; nome: string; precoCentavos: number; duracaoMin: number; fotoUrl: string | null; profissionais: string[] };
type Props = { slug: string; nome: string; fuso: string; diasAFrente: number; demo: boolean; membros: Membro[]; servicos: Servico[] };
type Confirmado = { token: string; whatsapp: string | null; profissional: string };

const QUALQUER = "qualquer";
const SEMANA = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];
const CHAVE_CLIENTE = "agendai:cliente";

function proximosDias(fuso: string, n: number) {
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: fuso }).format(new Date());
  const [a, m, d] = hoje.split("-").map(Number);
  return Array.from({ length: n }, (_, i) => {
    const dt = new Date(Date.UTC(a, m - 1, d + i));
    return { iso: dt.toISOString().slice(0, 10), semana: SEMANA[dt.getUTCDay()], numero: dt.getUTCDate() };
  });
}

function Foto({ url, nome, className }: { url: string | null; nome: string; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (url) return <img src={url} alt="" className={`${className} object-cover`} />;
  return <div className={`${className} grid place-items-center bg-apoio font-extrabold`}>{nome[0]?.toUpperCase()}</div>;
}

export function Fluxo({ slug, nome, fuso, diasAFrente, demo, membros, servicos }: Props) {
  const [membroId, setMembroId] = useState<string | null>(membros.length === 1 ? membros[0].id : null);
  const [servicoId, setServicoId] = useState<string | null>(null);
  const dias = useMemo(() => proximosDias(fuso, Math.min(diasAFrente + 1, 21)), [fuso, diasAFrente]);
  const [dia, setDia] = useState(dias[0].iso);
  const [horarios, setHorarios] = useState<string[] | null>(null);
  const [hora, setHora] = useState<string | null>(null);
  const [cliente, setCliente] = useState(() => {
    // Lembra nome e telefone de quem já marcou neste aparelho (só conveniência).
    try {
      if (typeof window !== "undefined") return JSON.parse(localStorage.getItem(CHAVE_CLIENTE) ?? "") as { nome: string; telefone: string };
    } catch {}
    return { nome: "", telefone: "" };
  });
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [feito, setFeito] = useState<Confirmado | null>(null);

  const servicosVisiveis = servicos.filter((s) => !membroId || membroId === QUALQUER || s.profissionais.includes(membroId));
  const servico = servicos.find((s) => s.id === servicoId) ?? null;
  const membro = membros.find((m) => m.id === membroId) ?? null;

  useEffect(() => {
    if (!servicoId || !membroId) return;
    let vivo = true;
    fetch(`/api/horarios?${new URLSearchParams({ slug, servico: servicoId, membro: membroId, dia })}`)
      .then((r) => r.json())
      .then((j) => vivo && setHorarios(j.horarios ?? []))
      .catch(() => vivo && setHorarios([]));
    return () => {
      vivo = false;
    };
  }, [slug, servicoId, membroId, dia]);

  /** Troca de profissional, serviço ou dia: os horários antigos deixam de valer. */
  const limparHorario = () => (setHorarios(null), setHora(null));

  const fmtHora = (iso: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    if (!servico || !membroId || !hora) return;
    setErro(null);
    setEnviando(true);
    try {
      localStorage.setItem(CHAVE_CLIENTE, JSON.stringify(cliente));
    } catch {}
    const r = await fetch("/api/agendar", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ slug, servicoId: servico.id, membroId, inicio: hora, nome: cliente.nome, telefone: cliente.telefone }),
    }).catch(() => null);
    setEnviando(false);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (!r || !r.ok) {
      setErro(j.erro ?? "Sem conexão. Confira a internet e tente de novo.");
      if (r?.status === 409) setHorarios((h) => h?.filter((x) => x !== hora) ?? null);
      return;
    }
    setFeito({ token: j.token, whatsapp: j.whatsapp, profissional: membro?.nome ?? "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (j.whatsapp) setTimeout(() => (window.location.href = j.whatsapp), 900);
  }

  if (feito && servico && hora) {
    return (
      <div className="flex flex-col gap-4 py-2">
        <p className="flex items-center justify-center gap-2 text-base font-extrabold">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-sucesso text-sm text-white">✓</span> Horário marcado!
        </p>
        <Folhinha animar d={{ inicio: hora, fuso, profissional: membroId === QUALQUER ? "Primeiro disponível" : feito.profissional, servico: servico.nome, precoCentavos: servico.precoCentavos, estabelecimento: nome }} />
        {feito.whatsapp ? (
          <a href={feito.whatsapp} className="inline-flex h-12 items-center justify-center rounded-full bg-principal font-extrabold text-white">
            Enviar comprovante no WhatsApp
          </a>
        ) : demo ? (
          <Aviso>Isto é uma demonstração: num estabelecimento de verdade, o WhatsApp abriria agora com o comprovante.</Aviso>
        ) : null}
        <a href={`/c/${feito.token}`} className="text-center text-sm font-bold text-suave underline">
          Ver comprovante ou cancelar
        </a>
        <p className="text-center text-xs text-suave">Guarde este link: ele é a única forma de cancelar o horário.</p>
      </div>
    );
  }

  return (
    <motion.div layout transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }} className="flex flex-col gap-5 rounded-3xl border border-linha bg-fundo p-4">
      <section>
        <h2 className="mb-2 text-xs font-extrabold tracking-wide text-suave">PROFISSIONAL</h2>
        <div className={`grid gap-2 ${membros.length + (membros.length > 1 ? 1 : 0) <= 4 ? "grid-cols-4" : "grid-cols-3 sm:grid-cols-4"}`}>
          {membros.length > 1 && (
            <button onClick={() => (setMembroId(QUALQUER), setServicoId(null), limparHorario())} aria-pressed={membroId === QUALQUER} className="flex flex-col items-center gap-1.5 rounded-2xl border border-linha bg-cartao p-2 text-xs font-bold aria-pressed:border-principal aria-pressed:bg-apoio">
              <div className="grid aspect-square w-full place-items-center rounded-xl bg-pagina text-2xl">✦</div>
              Qualquer um
            </button>
          )}
          {membros.map((m) => (
            <button key={m.id} onClick={() => (setMembroId(m.id), setServicoId(null), limparHorario())} aria-pressed={membroId === m.id} className="flex flex-col items-center gap-1.5 rounded-2xl border border-linha bg-cartao p-2 text-xs font-bold aria-pressed:border-principal aria-pressed:bg-apoio">
              <Foto url={m.fotoUrl} nome={m.nome} className="aspect-square w-full rounded-xl" />
              <span className="truncate">{m.nome}</span>
            </button>
          ))}
        </div>
      </section>

      <AnimatePresence initial={false}>
        {membroId && (
          <motion.section key="servicos" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}>
            <h2 className="mb-2 text-xs font-extrabold tracking-wide text-suave">SERVIÇO</h2>
            <div className="flex flex-col gap-2">
              {servicosVisiveis.map((s) => (
                <button key={s.id} onClick={() => (setServicoId(s.id), limparHorario())} aria-pressed={servicoId === s.id} className="flex items-center gap-3 rounded-2xl border border-linha bg-cartao p-2.5 text-left aria-pressed:border-principal aria-pressed:bg-apoio">
                  <Foto url={s.fotoUrl} nome={s.nome} className="h-12 w-12 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <b className="block truncate">{s.nome}</b>
                    <span className="text-sm text-suave">{s.duracaoMin} min</span>
                  </div>
                  <b className="tabular-nums whitespace-nowrap">{formatarPreco(s.precoCentavos)}</b>
                </button>
              ))}
            </div>
          </motion.section>
        )}

        {servico && (
          <motion.section key="horario" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}>
            <h2 className="mb-2 text-xs font-extrabold tracking-wide text-suave">DIA</h2>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
              {dias.map((d) => (
                <button key={d.iso} onClick={() => (setDia(d.iso), limparHorario())} aria-pressed={dia === d.iso} aria-label={`${d.semana} ${d.numero}`} className="group w-14 shrink-0 overflow-hidden rounded-xl border border-linha bg-cartao text-center aria-pressed:border-principal">
                  <span className="block bg-linha py-0.5 text-[10px] font-extrabold tracking-wider group-aria-pressed:bg-principal group-aria-pressed:text-white">{d.semana}</span>
                  <b className="block pt-0.5 pb-1 text-xl tabular-nums">{d.numero}</b>
                </button>
              ))}
            </div>
            <h2 className="mt-4 mb-2 text-xs font-extrabold tracking-wide text-suave">HORÁRIO</h2>
            {horarios === null ? (
              <p className="text-sm text-suave">Carregando horários…</p>
            ) : horarios.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-linha p-4 text-center text-sm text-suave">Nenhum horário livre neste dia. Tente outro dia.</p>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {horarios.map((h) => (
                  <button key={h} onClick={() => setHora(h)} aria-pressed={hora === h} className="h-10 rounded-full border border-linha bg-cartao text-sm font-bold tabular-nums transition-transform active:scale-95 aria-pressed:border-tinta aria-pressed:bg-tinta aria-pressed:text-fundo">
                    {fmtHora(h)}
                  </button>
                ))}
              </div>
            )}
          </motion.section>
        )}

        {hora && (
          <motion.form key="dados" onSubmit={confirmar} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }} className="flex flex-col gap-3">
            <h2 className="text-xs font-extrabold tracking-wide text-suave">SEUS DADOS</h2>
            <Campo id="nome" rotulo="Nome" required autoComplete="name" maxLength={60} value={cliente.nome} onChange={(e) => setCliente({ ...cliente, nome: e.target.value })} />
            <Campo id="telefone" rotulo="WhatsApp" required type="tel" autoComplete="tel" inputMode="tel" value={cliente.telefone} onChange={(e) => setCliente({ ...cliente, telefone: e.target.value })} placeholder="(81) 98677-0000" />
            {erro && <Aviso tipo="erro">{erro}</Aviso>}
            <div className="fixed inset-x-0 bottom-0 z-10 border-t border-linha bg-fundo/95 px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] backdrop-blur">
              <div className="mx-auto flex max-w-xl items-center gap-3">
                <div className="min-w-0 flex-1 text-xs leading-tight text-suave">
                  <b className="block truncate text-sm text-tinta">
                    {dias.find((d) => d.iso === dia)?.semana} {dias.find((d) => d.iso === dia)?.numero} às {fmtHora(hora)}
                  </b>
                  <span className="block truncate">
                    {servico?.nome} · {membroId === QUALQUER ? "qualquer profissional" : membro?.nome} · {servico && formatarPreco(servico.precoCentavos)}
                  </span>
                </div>
                <Botao disabled={enviando}>{enviando ? "Marcando…" : "Confirmar"}</Botao>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
