import { afterAll, afterEach, beforeEach, describe, expect, test } from "vitest";
import { criarAgendamento, horariosDoDia } from "@/lib/agenda";
import { buscarComprovante, cancelarPeloPainel, cancelarPorToken } from "@/lib/comprovante";
import { hojeNoFuso, localParaUtc } from "@/lib/horarios";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarMembro, criarUsuario, limpar, sql } from "./helpers";

const db = criarClienteAdmin();
const FUSO = "America/Sao_Paulo";
const amanha = () => {
  const [a, m, d] = hojeNoFuso(new Date(), FUSO).split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d + 1)).toISOString().slice(0, 10);
};
const as = (h: string) => localParaUtc(amanha(), h, FUSO).toISOString();
const ip = () => `10.1.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
const u = (id: string) => ({ id, email: `${id}@teste.agendai`, emailConfirmado: true });

async function marcado() {
  const slug = `teste-${Math.random().toString(36).slice(2, 9)}`;
  const [e] = await sql`insert into estabelecimentos (slug, nome) values (${slug}, 'Barbearia Teste') returning id`;
  const donoId = await criarUsuario();
  const [m] = await sql`insert into membros (estabelecimento_id, usuario_id, papel, atende, nome_exibicao, whatsapp) values (${e.id}, ${donoId}, 'dono', true, 'Rafa', '5581986770000') returning id`;
  const [s] = await sql`insert into servicos (estabelecimento_id, nome, preco_centavos, duracao_min) values (${e.id}, 'Corte', 3000, 30) returning id`;
  await sql`insert into servico_profissional (servico_id, membro_id) values (${s.id}, ${m.id})`;
  for (let d = 0; d < 7; d++) await sql`insert into jornadas (membro_id, dia_semana, inicio, fim) values (${m.id}, ${d}, '09:00', '18:00')`;
  const r = await criarAgendamento(db, { slug, servicoId: s.id, membroId: m.id, inicio: as("10:00"), nome: "João", telefone: "81986770000" }, { ip: ip(), siteUrl: "https://x.test" });
  if (r.status !== 201) throw new Error(JSON.stringify(r.corpo));
  return { slug, estabId: e.id, membroId: m.id, servicoId: s.id, donoId, token: r.corpo.token };
}

beforeEach(async () => {
  await limpar();
  await sql`delete from limites where chave like 'agendar:%' or chave like 'cancelar:%'`;
});
afterEach(() => {
  delete process.env.SOMENTE_LEITURA;
});
afterAll(async () => {
  await limpar();
  await sql.end();
});

describe("comprovante", () => {
  test("abrir o comprovante (como faz a prévia do WhatsApp) não altera o status", async () => {
    const c = await marcado();
    await buscarComprovante(db, c.token, "https://x.test");
    await buscarComprovante(db, c.token, "https://x.test");
    const [a] = await sql`select status from agendamentos where estabelecimento_id = ${c.estabId}`;
    expect(a.status).toBe("confirmado");
  });

  test("traz os dados e o link do WhatsApp para reenviar", async () => {
    const c = await marcado();
    const r = await buscarComprovante(db, c.token, "https://x.test");
    expect(r).toMatchObject({ estabelecimento: "Barbearia Teste", profissional: "Rafa", servico: "Corte", precoCentavos: 3000, status: "confirmado" });
    expect(r?.whatsapp).toMatch(/^https:\/\/wa\.me\/5581986770000/);
  });

  test("token inexistente devolve null", async () => {
    expect(await buscarComprovante(db, "a".repeat(43), "https://x.test")).toBeNull();
  });
});

describe("cancelarPorToken", () => {
  test("cancela e libera o horário", async () => {
    const c = await marcado();
    const r = await cancelarPorToken(db, c.token, { ip: ip() });
    expect(r).toMatchObject({ status: 200, corpo: { ok: true } });
    const h = await horariosDoDia(db, { slug: c.slug, servicoId: c.servicoId, membroId: c.membroId, dia: amanha() });
    expect(h).toContain(as("10:00"));
    const [a] = await sql`select cancelado_por from agendamentos where estabelecimento_id = ${c.estabId}`;
    expect(a.cancelado_por).toBe("cliente");
  });

  test("cancelar duas vezes é idempotente", async () => {
    const c = await marcado();
    await cancelarPorToken(db, c.token, { ip: ip() });
    expect(await cancelarPorToken(db, c.token, { ip: ip() })).toMatchObject({ status: 200, corpo: { ok: true } });
  });

  test("depois do início → 409", async () => {
    const c = await marcado();
    const depois = new Date(new Date(as("10:00")).getTime() + 60_000);
    const r = await cancelarPorToken(db, c.token, { ip: ip(), agora: depois });
    expect(r).toEqual({ status: 409, corpo: { erro: "Esse horário já começou e não pode mais ser cancelado por aqui." } });
  });

  test("token inexistente → 404", async () => {
    expect((await cancelarPorToken(db, "b".repeat(43), { ip: ip() })).status).toBe(404);
  });

  test("token malformado → 400", async () => {
    expect((await cancelarPorToken(db, "curto", { ip: ip() })).status).toBe(400);
  });

  test("modo trava → 503", async () => {
    const c = await marcado();
    process.env.SOMENTE_LEITURA = "sim";
    expect((await cancelarPorToken(db, c.token, { ip: ip() })).status).toBe(503);
  });
});

describe("cancelarPeloPainel", () => {
  test("profissional cancela o próprio agendamento", async () => {
    const c = await marcado();
    const [a] = await sql`select id from agendamentos where estabelecimento_id = ${c.estabId}`;
    expect(await cancelarPeloPainel(db, u(c.donoId), a.id)).toMatchObject({ ok: true });
    const [d] = await sql`select status, cancelado_por from agendamentos where id = ${a.id}`;
    expect(d).toEqual({ status: "cancelado", cancelado_por: "dono" });
  });

  test("outro profissional não cancela", async () => {
    const c = await marcado();
    const outro = await criarMembro(c.estabId);
    const [a] = await sql`select id from agendamentos where estabelecimento_id = ${c.estabId}`;
    expect(await cancelarPeloPainel(db, u(outro.usuarioId), a.id)).toHaveProperty("erro");
  });
});
