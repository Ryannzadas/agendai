import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { limitar } from "../seguranca";
import { normalizarTelefone } from "../telefone";
import { gerarToken, hashToken } from "../tokens";
import { ehImagemNossa, validarSlug } from "./validacao";

/** Foto, logo e capa: só imagens enviadas pelo próprio Agendaí. */
const urlImagem = z.url().refine((u) => ehImagemNossa(u), "Use uma imagem enviada pelo Agendaí.");

/**
 * Regras do painel do dono. Recebem o cliente admin (ignora a RLS), então cada função confere
 * a permissão de quem pediu antes de gravar. As server actions só chamam estas funções.
 */

export type Usuario = { id: string; email: string; emailConfirmado: boolean };
export type Resultado<T = object> = ({ ok: true } & T) | { erro: string };
type Db = SupabaseClient;

const SO_DONO = { erro: "Só o dono pode fazer isso." } as const;

export async function papelNo(db: Db, usuarioId: string, estabelecimentoId: string): Promise<"dono" | "profissional" | null> {
  const { data } = await db
    .from("membros")
    .select("papel")
    .eq("estabelecimento_id", estabelecimentoId)
    .eq("usuario_id", usuarioId)
    .eq("ativo", true)
    .maybeSingle();
  return (data?.papel as "dono" | "profissional" | undefined) ?? null;
}

const nomePadrao = (u: Usuario) => (u.email.split("@")[0] || "Profissional").slice(0, 60);

export async function criarEstabelecimento(
  db: Db,
  u: Usuario,
  d: { nome: string; slug: string; atendo: boolean },
): Promise<{ id: string } | { erro: string }> {
  if (!u.emailConfirmado) return { erro: "Confirme seu e-mail antes de criar o estabelecimento." };
  const nome = d.nome.trim();
  if (nome.length < 2 || nome.length > 80) return { erro: "O nome precisa ter de 2 a 80 letras." };
  const slug = d.slug.trim().toLowerCase();
  const erroSlug = validarSlug(slug);
  if (erroSlug) return { erro: erroSlug };
  if (await limitar("criar-estabelecimento", u.id, 5, 86_400)) return { erro: "Você criou muitos estabelecimentos hoje. Tente de novo amanhã." };

  const { data: e, error } = await db.from("estabelecimentos").insert({ nome, slug }).select("id").single();
  if (error) return { erro: error.code === "23505" ? "Esse link já está em uso. Escolha outro." : "Não deu para criar agora. Tente de novo." };

  const { error: erroMembro } = await db
    .from("membros")
    .insert({ estabelecimento_id: e.id, usuario_id: u.id, papel: "dono", atende: d.atendo, nome_exibicao: nomePadrao(u) });
  if (erroMembro) {
    await db.from("estabelecimentos").delete().eq("id", e.id);
    return { erro: "Não deu para criar agora. Tente de novo." };
  }
  return { id: e.id };
}

const camposEstabelecimento = z
  .object({
    nome: z.string().trim().min(2).max(80),
    cor: z.string().regex(/^#[0-9a-f]{6}$/),
    endereco: z.string().trim().max(200),
    whatsapp: z.string().trim().max(25),
    aviso: z.string().trim().max(500),
    logoUrl: urlImagem.nullable(),
    capaUrl: urlImagem.nullable(),
    passoMin: z.union([z.literal(15), z.literal(30), z.literal(60)]),
    antecedenciaMin: z.number().int().min(0).max(10080),
    diasAFrente: z.number().int().min(1).max(180),
  })
  .partial();

export async function salvarEstabelecimento(db: Db, u: Usuario, id: string, campos: z.input<typeof camposEstabelecimento>): Promise<Resultado> {
  if ((await papelNo(db, u.id, id)) !== "dono") return SO_DONO;
  const p = camposEstabelecimento.safeParse(campos);
  if (!p.success) return { erro: "Confira os campos: algum valor não está no formato certo." };
  const c = p.data;
  const linha: Record<string, unknown> = {};
  if (c.nome !== undefined) linha.nome = c.nome;
  if (c.cor !== undefined) linha.cor = c.cor;
  if (c.endereco !== undefined) linha.endereco = c.endereco || null;
  if (c.aviso !== undefined) linha.aviso = c.aviso || null;
  if (c.logoUrl !== undefined) linha.logo_url = c.logoUrl;
  if (c.capaUrl !== undefined) linha.capa_url = c.capaUrl;
  if (c.passoMin !== undefined) linha.passo_min = c.passoMin;
  if (c.antecedenciaMin !== undefined) linha.antecedencia_min = c.antecedenciaMin;
  if (c.diasAFrente !== undefined) linha.dias_a_frente = c.diasAFrente;
  if (c.whatsapp !== undefined) {
    if (!c.whatsapp) linha.whatsapp = null;
    else {
      const n = normalizarTelefone(c.whatsapp);
      if (!n) return { erro: "WhatsApp inválido. Use DDD + número, ex.: (81) 98677-0000." };
      linha.whatsapp = n;
    }
  }
  const { error } = await db.from("estabelecimentos").update(linha).eq("id", id);
  return error ? { erro: "Não deu para salvar agora. Tente de novo." } : { ok: true };
}

const servicoEsquema = z.object({
  id: z.uuid().optional(),
  nome: z.string().trim().min(2, "O nome do serviço precisa ter pelo menos 2 letras.").max(60),
  precoCentavos: z.number().int().min(0).max(10_000_000),
  duracaoMin: z.number().int().min(5, "A duração precisa ser de 5 a 480 minutos.").max(480, "A duração precisa ser de 5 a 480 minutos."),
  fotoUrl: urlImagem.nullable().optional(),
  profissionais: z.array(z.uuid()).max(50),
});

export async function salvarServico(db: Db, u: Usuario, estabelecimentoId: string, dados: z.input<typeof servicoEsquema>): Promise<{ id: string } | { erro: string }> {
  if ((await papelNo(db, u.id, estabelecimentoId)) !== "dono") return SO_DONO;
  const p = servicoEsquema.safeParse(dados);
  if (!p.success) return { erro: p.error.issues[0]?.message ?? "Confira os campos do serviço." };
  const s = p.data;

  if (s.profissionais.length) {
    const { data: validos } = await db.from("membros").select("id").eq("estabelecimento_id", estabelecimentoId).in("id", s.profissionais);
    if ((validos?.length ?? 0) !== new Set(s.profissionais).size) return { erro: "Algum profissional escolhido não é desta equipe." };
  }

  const linha = { estabelecimento_id: estabelecimentoId, nome: s.nome, preco_centavos: s.precoCentavos, duracao_min: s.duracaoMin, foto_url: s.fotoUrl ?? null };
  let id = s.id;
  if (id) {
    const { data, error } = await db.from("servicos").update(linha).eq("id", id).eq("estabelecimento_id", estabelecimentoId).select("id");
    if (error || !data?.length) return { erro: "Serviço não encontrado." };
  } else {
    const { data, error } = await db.from("servicos").insert(linha).select("id").single();
    if (error) return { erro: "Não deu para salvar o serviço. Tente de novo." };
    id = data.id as string;
  }
  await db.from("servico_profissional").delete().eq("servico_id", id);
  if (s.profissionais.length) {
    const { error } = await db.from("servico_profissional").insert([...new Set(s.profissionais)].map((membro_id) => ({ servico_id: id, membro_id })));
    if (error) return { erro: "O serviço foi salvo, mas não deu para ligar os profissionais. Tente de novo." };
  }
  return { id: id! };
}

export async function arquivarServico(db: Db, u: Usuario, servicoId: string): Promise<Resultado> {
  const { data: s } = await db.from("servicos").select("estabelecimento_id").eq("id", servicoId).maybeSingle();
  if (!s || (await papelNo(db, u.id, s.estabelecimento_id)) !== "dono") return SO_DONO;
  const { error } = await db.from("servicos").update({ ativo: false }).eq("id", servicoId);
  return error ? { erro: "Não deu para arquivar agora." } : { ok: true };
}

export async function criarConvite(db: Db, u: Usuario, estabelecimentoId: string): Promise<{ token: string } | { erro: string }> {
  if ((await papelNo(db, u.id, estabelecimentoId)) !== "dono") return SO_DONO;
  const parado = await limitar("convite", estabelecimentoId, 20, 86_400);
  if (parado) return { erro: "Muitos convites hoje. Tente de novo amanhã." };
  const token = gerarToken();
  const { error } = await db.from("convites").insert({ estabelecimento_id: estabelecimentoId, token_hash: await hashToken(token) });
  return error ? { erro: "Não deu para criar o convite. Tente de novo." } : { token };
}

export async function aceitarConvite(db: Db, u: Usuario, token: string): Promise<({ ok: true; estabelecimentoId: string }) | { erro: string }> {
  const { data: c } = await db.from("convites").select("id, estabelecimento_id, expira_em, usado_em").eq("token_hash", await hashToken(token)).maybeSingle();
  if (!c) return { erro: "Convite não encontrado. Confira o link com o dono." };
  if (c.usado_em) return { erro: "Esse convite já foi usado. Peça outro ao dono." };
  if (new Date(c.expira_em).getTime() < Date.now()) return { erro: "Esse convite expirou. Peça outro ao dono." };

  // Marca como usado de forma atômica: se dois aceitarem ao mesmo tempo, só um passa.
  const { data: marcado } = await db.from("convites").update({ usado_em: new Date().toISOString() }).eq("id", c.id).is("usado_em", null).select("id");
  if (!marcado?.length) return { erro: "Esse convite já foi usado. Peça outro ao dono." };

  const { data: existente } = await db.from("membros").select("id").eq("estabelecimento_id", c.estabelecimento_id).eq("usuario_id", u.id).maybeSingle();
  const { error } = existente
    ? await db.from("membros").update({ ativo: true }).eq("id", existente.id)
    : await db.from("membros").insert({ estabelecimento_id: c.estabelecimento_id, usuario_id: u.id, papel: "profissional", atende: true, nome_exibicao: nomePadrao(u) });
  if (error) return { erro: "Não deu para entrar na equipe agora. Tente de novo." };
  return { ok: true, estabelecimentoId: c.estabelecimento_id };
}

export async function removerMembro(db: Db, u: Usuario, membroId: string): Promise<Resultado> {
  const { data: m } = await db.from("membros").select("estabelecimento_id, usuario_id").eq("id", membroId).maybeSingle();
  if (!m || (await papelNo(db, u.id, m.estabelecimento_id)) !== "dono") return SO_DONO;
  if (m.usuario_id === u.id) return { erro: "Você não pode remover a si mesmo." };
  const { error } = await db.from("membros").update({ ativo: false }).eq("id", membroId);
  return error ? { erro: "Não deu para remover agora." } : { ok: true };
}
