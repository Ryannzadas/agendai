import type { SupabaseClient } from "@supabase/supabase-js";
import { type Tema, temaEsquema } from "./clima/tipos";
import { agendarEsquema } from "./esquemas";
import { hojeNoFuso, horariosLivres, type Intervalo, type Jornada, localParaUtc } from "./horarios";
import { limitar, travado } from "./seguranca";
import { normalizarTelefone } from "./telefone";
import { gerarToken, hashToken } from "./tokens";
import { linkWhatsApp, montarMensagem } from "./whatsapp";

/** Página pública e criação de agendamentos. Usa o cliente admin: o público nunca grava direto no banco. */

type Db = SupabaseClient;

export type MembroVitrine = { id: string; nome: string; fotoUrl: string | null; whatsapp: string | null };
export type ServicoVitrine = { id: string; nome: string; precoCentavos: number; duracaoMin: number; fotoUrl: string | null; profissionais: string[] };
export type Vitrine = {
  id: string;
  slug: string;
  nome: string;
  logoUrl: string | null;
  capaUrl: string | null;
  cor: string;
  endereco: string | null;
  aviso: string | null;
  whatsapp: string | null;
  fuso: string;
  passoMin: number;
  antecedenciaMin: number;
  diasAFrente: number;
  demo: boolean;
  /** Clima da página escolhido pelo dono (null = visual padrão do Agendaí). */
  tema: Tema | null;
  membros: MembroVitrine[];
  servicos: ServicoVitrine[];
};

export async function carregarVitrine(db: Db, slug: string): Promise<Vitrine | null> {
  if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(slug)) return null;
  const { data: e } = await db.from("estabelecimentos").select("*").eq("slug", slug).eq("ativo", true).maybeSingle();
  if (!e) return null;
  const [{ data: membros }, { data: servicos }] = await Promise.all([
    db.from("membros").select("id, nome_exibicao, foto_url, whatsapp").eq("estabelecimento_id", e.id).eq("ativo", true).eq("atende", true).order("criado_em"),
    db.from("servicos").select("id, nome, preco_centavos, duracao_min, foto_url, servico_profissional(membro_id)").eq("estabelecimento_id", e.id).eq("ativo", true).order("ordem").order("criado_em"),
  ]);
  const ativos = new Set((membros ?? []).map((m) => m.id));
  return {
    id: e.id,
    slug: e.slug,
    nome: e.nome,
    logoUrl: e.logo_url,
    capaUrl: e.capa_url,
    cor: e.cor,
    endereco: e.endereco,
    aviso: e.aviso,
    whatsapp: e.whatsapp,
    fuso: e.fuso,
    passoMin: e.passo_min,
    antecedenciaMin: e.antecedencia_min,
    diasAFrente: e.dias_a_frente,
    demo: e.demo,
    tema: e.tema ? (temaEsquema.safeParse(e.tema).data ?? null) : null,
    membros: (membros ?? []).map((m) => ({ id: m.id, nome: m.nome_exibicao, fotoUrl: m.foto_url, whatsapp: m.whatsapp })),
    servicos: (servicos ?? [])
      .map((s) => ({
        id: s.id,
        nome: s.nome,
        precoCentavos: s.preco_centavos,
        duracaoMin: s.duracao_min,
        fotoUrl: s.foto_url,
        profissionais: (s.servico_profissional as { membro_id: string }[]).map((x) => x.membro_id).filter((id) => ativos.has(id)),
      }))
      .filter((s) => s.profissionais.length > 0),
  };
}

const janelaDoDia = (dia: string, fuso: string) => {
  const inicio = localParaUtc(dia, "00:00", fuso);
  return { inicio, fim: new Date(inicio.getTime() + 86_400_000) };
};

async function livresDoMembro(db: Db, v: Vitrine, membroId: string, duracaoMin: number, dia: string, agora: Date): Promise<Date[]> {
  const j = janelaDoDia(dia, v.fuso);
  const [{ data: jornadas }, { data: ags }, { data: bls }] = await Promise.all([
    db.from("jornadas").select("dia_semana, inicio, fim").eq("membro_id", membroId),
    db.from("agendamentos").select("inicio, fim").eq("membro_id", membroId).eq("status", "confirmado").lt("inicio", j.fim.toISOString()).gt("fim", j.inicio.toISOString()),
    db.from("bloqueios").select("inicio, fim").eq("membro_id", membroId).lt("inicio", j.fim.toISOString()).gt("fim", j.inicio.toISOString()),
  ]);
  const ocupados: Intervalo[] = [...(ags ?? []), ...(bls ?? [])].map((o) => ({ inicio: new Date(o.inicio), fim: new Date(o.fim) }));
  const lista: Jornada[] = (jornadas ?? []).map((x) => ({ diaSemana: x.dia_semana, inicio: x.inicio.slice(0, 5), fim: x.fim.slice(0, 5) }));
  return horariosLivres({ dia, fuso: v.fuso, jornadas: lista, ocupados, duracaoMin, passoMin: v.passoMin, agora, antecedenciaMin: v.antecedenciaMin, diasAFrente: v.diasAFrente });
}

export async function horariosDoDia(db: Db, p: { slug: string; servicoId: string; membroId: string; dia: string; agora?: Date }): Promise<string[]> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.dia)) return [];
  const v = await carregarVitrine(db, p.slug);
  const s = v?.servicos.find((x) => x.id === p.servicoId);
  if (!v || !s) return [];
  const quem = p.membroId === "qualquer" ? s.profissionais : s.profissionais.filter((id) => id === p.membroId);
  const listas = await Promise.all(quem.map((m) => livresDoMembro(db, v, m, s.duracaoMin, p.dia, p.agora ?? new Date())));
  return [...new Set(listas.flat().map((d) => d.toISOString()))].sort();
}

export type RespostaAgendar =
  | { status: 201; corpo: { token: string; whatsapp: string | null; comprovante: string }; aviso: { membroId: string; estabelecimentoId: string; cliente: string; servico: string; inicio: string } }
  | { status: 400 | 404 | 409 | 429 | 503; corpo: { erro: string } };

const OCUPADO = "Esse horário acabou de ser ocupado. Escolha outro.";
const falha = (status: 400 | 404 | 409 | 429 | 503, erro: string): RespostaAgendar => ({ status, corpo: { erro } });

export async function criarAgendamento(db: Db, entrada: unknown, ctx: { ip: string; siteUrl: string; agora?: Date }): Promise<RespostaAgendar> {
  if (travado()) return falha(503, "O Agendaí está em manutenção e só aceita consultas agora. Tente de novo mais tarde.");
  const p = agendarEsquema.safeParse(entrada);
  if (!p.success) return falha(400, p.error.issues[0]?.message ?? "Dados inválidos.");
  const d = p.data;
  const telefone = normalizarTelefone(d.telefone);
  if (!telefone) return falha(400, "Telefone inválido. Use DDD + número, ex.: (81) 98677-0000.");
  if (await limitar("agendar", ctx.ip, 5, 3600)) return falha(429, "Muitos agendamentos em pouco tempo. Espere um pouco e tente de novo.");

  const agora = ctx.agora ?? new Date();
  const v = await carregarVitrine(db, d.slug);
  if (!v) return falha(404, "Estabelecimento não encontrado.");
  const s = v.servicos.find((x) => x.id === d.servicoId);
  if (!s) return falha(409, "Esse serviço não está mais disponível.");
  const pedidos = d.membroId === "qualquer" ? s.profissionais : s.profissionais.filter((id) => id === d.membroId);
  if (!pedidos.length) return falha(409, "Esse profissional não faz esse serviço.");

  const inicio = new Date(d.inicio);
  const dia = hojeNoFuso(inicio, v.fuso);
  const livres = (
    await Promise.all(pedidos.map(async (m) => ((await livresDoMembro(db, v, m, s.duracaoMin, dia, agora)).some((x) => x.getTime() === inicio.getTime()) ? m : null)))
  ).filter((m): m is string => !!m);
  if (!livres.length) return falha(409, OCUPADO);

  const { count } = await db
    .from("agendamentos")
    .select("id", { count: "exact", head: true })
    .eq("estabelecimento_id", v.id)
    .eq("cliente_telefone", telefone)
    .eq("status", "confirmado")
    .gt("inicio", agora.toISOString());
  if ((count ?? 0) >= 3) return falha(429, "Você já tem 3 horários marcados aqui. Cancele um para marcar outro.");

  // "Qualquer profissional": tenta primeiro quem tem menos agendamentos no dia.
  let ordem = livres;
  if (livres.length > 1) {
    const j = janelaDoDia(dia, v.fuso);
    const contagens = await Promise.all(
      livres.map(async (m) => {
        const { count: n } = await db.from("agendamentos").select("id", { count: "exact", head: true }).eq("membro_id", m).eq("status", "confirmado").gte("inicio", j.inicio.toISOString()).lt("inicio", j.fim.toISOString());
        return [m, n ?? 0] as const;
      }),
    );
    ordem = contagens.sort((a, b) => a[1] - b[1]).map(([m]) => m);
  }

  const token = gerarToken();
  const fim = new Date(inicio.getTime() + s.duracaoMin * 60_000);
  for (const membroId of ordem) {
    const { error } = await db.from("agendamentos").insert({
      estabelecimento_id: v.id,
      membro_id: membroId,
      servico_id: s.id,
      servico_nome: s.nome,
      preco_centavos: s.precoCentavos,
      duracao_min: s.duracaoMin,
      cliente_nome: d.nome,
      cliente_telefone: telefone,
      inicio: inicio.toISOString(),
      fim: fim.toISOString(),
      token_hash: await hashToken(token),
    });
    if (error?.code === "23P01") continue; // outro cliente pegou este profissional neste segundo
    if (error) return falha(409, "Não deu para marcar agora. Tente de novo.");

    const membro = v.membros.find((m) => m.id === membroId)!;
    const numero = membro.whatsapp ?? v.whatsapp;
    const mensagem = montarMensagem({
      estabelecimento: v.nome,
      cliente: d.nome,
      telefone,
      inicio,
      fuso: v.fuso,
      profissional: membro.nome,
      servico: s.nome,
      precoCentavos: s.precoCentavos,
      aviso: v.aviso,
      linkCancelar: `${ctx.siteUrl}/c/${token}`,
    });
    return {
      status: 201,
      corpo: { token, whatsapp: v.demo || !numero ? null : linkWhatsApp(numero, mensagem), comprovante: `/c/${token}` },
      aviso: { membroId, estabelecimentoId: v.id, cliente: d.nome, servico: s.nome, inicio: inicio.toISOString() },
    };
  }
  return falha(409, OCUPADO);
}
