import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { normalizarTelefone } from "../telefone";
import type { Resultado, Usuario } from "./estabelecimentos";
import { papelNo } from "./estabelecimentos";
import { ehImagemNossa, type JornadaEntrada, validarJornadas } from "./validacao";

/** Regras do profissional: perfil, jornada e folgas. O próprio membro ou o dono do estabelecimento podem mexer. */

type Db = SupabaseClient;
const NAO_PODE = { erro: "Você não pode mexer nos horários de outra pessoa." } as const;

async function podeMexer(db: Db, u: Usuario, membroId: string): Promise<{ estabelecimento_id: string } | null> {
  const { data: m } = await db.from("membros").select("estabelecimento_id, usuario_id, ativo").eq("id", membroId).maybeSingle();
  if (!m || !m.ativo) return null;
  if (m.usuario_id === u.id) return m;
  return (await papelNo(db, u.id, m.estabelecimento_id)) === "dono" ? m : null;
}

export async function salvarPerfilMembro(db: Db, u: Usuario, membroId: string, d: { nomeExibicao: string; fotoUrl?: string | null; whatsapp?: string }): Promise<Resultado> {
  if (!(await podeMexer(db, u, membroId))) return NAO_PODE;
  const nome = d.nomeExibicao.trim();
  if (nome.length < 1 || nome.length > 60) return { erro: "O nome precisa ter de 1 a 60 letras." };
  const linha: Record<string, unknown> = { nome_exibicao: nome };
  if (d.fotoUrl !== undefined) {
    if (d.fotoUrl !== null && !ehImagemNossa(d.fotoUrl)) return { erro: "Foto inválida." };
    linha.foto_url = d.fotoUrl;
  }
  if (d.whatsapp !== undefined) {
    if (!d.whatsapp.trim()) linha.whatsapp = null;
    else {
      const n = normalizarTelefone(d.whatsapp);
      if (!n) return { erro: "WhatsApp inválido. Use DDD + número, ex.: (81) 98677-0000." };
      linha.whatsapp = n;
    }
  }
  const { error } = await db.from("membros").update(linha).eq("id", membroId);
  return error ? { erro: "Não deu para salvar agora." } : { ok: true };
}

export async function salvarJornada(db: Db, u: Usuario, membroId: string, jornadas: JornadaEntrada[]): Promise<Resultado> {
  if (!(await podeMexer(db, u, membroId))) return NAO_PODE;
  const invalida = validarJornadas(jornadas);
  if (invalida) return { erro: invalida };
  const { error: e1 } = await db.from("jornadas").delete().eq("membro_id", membroId);
  if (e1) return { erro: "Não deu para salvar agora." };
  if (jornadas.length) {
    const { error } = await db.from("jornadas").insert(jornadas.map((j) => ({ membro_id: membroId, dia_semana: j.diaSemana, inicio: j.inicio, fim: j.fim })));
    if (error) return { erro: "Não deu para salvar agora." };
  }
  return { ok: true };
}

const bloqueioEsquema = z.object({
  inicio: z.iso.datetime({ offset: true }),
  fim: z.iso.datetime({ offset: true }),
  motivo: z.string().trim().max(120).optional(),
});

export async function criarBloqueio(
  db: Db,
  u: Usuario,
  membroId: string,
  d: z.input<typeof bloqueioEsquema>,
): Promise<{ ok: true; id: string; aviso: string | null } | { erro: string }> {
  if (!(await podeMexer(db, u, membroId))) return NAO_PODE;
  const p = bloqueioEsquema.safeParse(d);
  if (!p.success) return { erro: "Datas inválidas." };
  const inicio = new Date(p.data.inicio);
  const fim = new Date(p.data.fim);
  if (fim <= inicio) return { erro: "A folga termina antes de começar." };
  if (fim.getTime() - inicio.getTime() > 366 * 86_400_000) return { erro: "Uma folga pode ter no máximo 1 ano." };

  const { data, error } = await db
    .from("bloqueios")
    .insert({ membro_id: membroId, inicio: inicio.toISOString(), fim: fim.toISOString(), motivo: p.data.motivo || null })
    .select("id")
    .single();
  if (error) return { erro: "Não deu para salvar a folga." };

  const { count } = await db
    .from("agendamentos")
    .select("id", { count: "exact", head: true })
    .eq("membro_id", membroId)
    .eq("status", "confirmado")
    .lt("inicio", fim.toISOString())
    .gt("fim", inicio.toISOString());
  const n = count ?? 0;
  const aviso = n ? `Há ${n} agendamento${n > 1 ? "s" : ""} nesse período. Cancele ou avise o cliente.` : null;
  return { ok: true, id: data.id, aviso };
}

export async function apagarBloqueio(db: Db, u: Usuario, bloqueioId: string): Promise<Resultado> {
  const { data: b } = await db.from("bloqueios").select("membro_id").eq("id", bloqueioId).maybeSingle();
  if (!b || !(await podeMexer(db, u, b.membro_id))) return NAO_PODE;
  const { error } = await db.from("bloqueios").delete().eq("id", bloqueioId);
  return error ? { erro: "Não deu para apagar agora." } : { ok: true };
}
