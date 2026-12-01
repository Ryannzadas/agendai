import { afterAll, afterEach, beforeEach, describe, expect, test } from "vitest";
import { carregarVitrine, criarAgendamento, horariosDoDia } from "@/lib/agenda";
import { hojeNoFuso, localParaUtc } from "@/lib/horarios";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarMembro, criarUsuario, limpar, sql } from "./helpers";

const db = criarClienteAdmin();
const FUSO = "America/Sao_Paulo";
const SITE = "https://agendai.test";

// Amanhã (no fuso de SP): sempre dentro dos 30 dias e depois da antecedência mínima.
const amanha = () => {
  const [a, m, d] = hojeNoFuso(new Date(), FUSO).split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d + 1)).toISOString().slice(0, 10);
};
const as = (hora: string) => localParaUtc(amanha(), hora, FUSO).toISOString();
const ip = () => `10.0.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;

type Cenario = { slug: string; estabId: string; servicoId: string; rafa: string; duda: string };

async function cenario(): Promise<Cenario> {
  const slug = `teste-${Math.random().toString(36).slice(2, 9)}`;
  const [e] = await sql`insert into estabelecimentos (slug, nome, aviso) values (${slug}, 'Barbearia Teste', 'Chegue 10 minutos antes.') returning id`;
  const donoId = await criarUsuario();
  const [rafa] = await sql`insert into membros (estabelecimento_id, usuario_id, papel, atende, nome_exibicao, whatsapp) values (${e.id}, ${donoId}, 'dono', true, 'Rafa', '5581986770000') returning id`;
  const duda = await criarMembro(e.id);
  await sql`update membros set nome_exibicao = 'Duda' where id = ${duda.membroId}`;
  const [s] = await sql`insert into servicos (estabelecimento_id, nome, preco_centavos, duracao_min) values (${e.id}, 'Corte', 3000, 30) returning id`;
  for (const m of [rafa.id, duda.membroId]) {
    await sql`insert into servico_profissional (servico_id, membro_id) values (${s.id}, ${m})`;
    for (let d = 0; d < 7; d++) await sql`insert into jornadas (membro_id, dia_semana, inicio, fim) values (${m}, ${d}, '09:00', '18:00')`;
  }
  return { slug, estabId: e.id, servicoId: s.id, rafa: rafa.id, duda: duda.membroId };
}

const pedido = (c: Cenario, extra: Record<string, unknown> = {}) => ({
  slug: c.slug,
  servicoId: c.servicoId,
  membroId: c.rafa,
  inicio: as("10:00"),
  nome: "João",
  telefone: "(81) 98677-0000",
  ...extra,
});

beforeEach(async () => {
  await limpar();
  await sql`delete from limites where chave like 'agendar:%'`;
});
afterEach(() => {
  delete process.env.SOMENTE_LEITURA;
});
afterAll(async () => {
  await limpar();
  await sql.end();
});

describe("carregarVitrine", () => {
  test("traz o estabelecimento, quem atende e os serviços com quem faz", async () => {
    const c = await cenario();
    const v = await carregarVitrine(db, c.slug);
    expect(v?.nome).toBe("Barbearia Teste");
    expect(v?.membros.map((m) => m.nome).sort()).toEqual(["Duda", "Rafa"]);
    expect(v?.servicos[0]).toMatchObject({ nome: "Corte", precoCentavos: 3000, duracaoMin: 30 });
    expect(v?.servicos[0].profissionais.sort()).toEqual([c.duda, c.rafa].sort());
  });

  test("estabelecimento inativo não aparece", async () => {
    const c = await cenario();
    await sql`update estabelecimentos set ativo = false where id = ${c.estabId}`;
    expect(await carregarVitrine(db, c.slug)).toBeNull();
  });
});

describe("horariosDoDia", () => {
  test("tira o horário já marcado", async () => {
    const c = await cenario();
    await criarAgendamento(db, pedido(c), { ip: ip(), siteUrl: SITE });
    const h = await horariosDoDia(db, { slug: c.slug, servicoId: c.servicoId, membroId: c.rafa, dia: amanha() });
    expect(h).not.toContain(as("10:00"));
    expect(h).toContain(as("10:30"));
  });

  test("com qualquer profissional, o horário continua livre se outro estiver livre", async () => {
    const c = await cenario();
    await criarAgendamento(db, pedido(c), { ip: ip(), siteUrl: SITE });
    const h = await horariosDoDia(db, { slug: c.slug, servicoId: c.servicoId, membroId: "qualquer", dia: amanha() });
    expect(h).toContain(as("10:00"));
  });
});

describe("criarAgendamento", () => {
  test("cria agendamento e devolve link do WhatsApp do profissional", async () => {
    const c = await cenario();
    const r = await criarAgendamento(db, pedido(c), { ip: ip(), siteUrl: SITE });
    expect(r.status).toBe(201);
    if (r.status !== 201) return;
    expect(r.corpo.whatsapp).toMatch(/^https:\/\/wa\.me\/5581986770000\?text=/);
    expect(decodeURIComponent(r.corpo.whatsapp!)).toContain(`${SITE}/c/${r.corpo.token}`);
    expect(r.corpo.comprovante).toBe(`/c/${r.corpo.token}`);
    const [a] = await sql`select servico_nome, preco_centavos, cliente_telefone from agendamentos where estabelecimento_id = ${c.estabId}`;
    expect(a).toEqual({ servico_nome: "Corte", preco_centavos: 3000, cliente_telefone: "5581986770000" });
  });

  test("dois pedidos simultâneos no mesmo horário: um 201 e um 409", async () => {
    const c = await cenario();
    const rs = await Promise.all([
      criarAgendamento(db, pedido(c), { ip: ip(), siteUrl: SITE }),
      criarAgendamento(db, pedido(c, { telefone: "81999990000" }), { ip: ip(), siteUrl: SITE }),
    ]);
    expect(rs.map((r) => r.status).sort()).toEqual([201, 409]);
    const conflito = rs.find((r) => r.status === 409)!;
    expect(conflito.corpo).toEqual({ erro: "Esse horário acabou de ser ocupado. Escolha outro." });
  });

  test("horário fora da jornada → 409", async () => {
    const c = await cenario();
    expect((await criarAgendamento(db, pedido(c, { inicio: as("20:00") }), { ip: ip(), siteUrl: SITE })).status).toBe(409);
  });

  test("horário no passado → 409", async () => {
    const c = await cenario();
    const ontem = new Date(Date.now() - 86_400_000).toISOString();
    expect((await criarAgendamento(db, pedido(c, { inicio: ontem }), { ip: ip(), siteUrl: SITE })).status).toBe(409);
  });

  test("quarto agendamento futuro do mesmo telefone → 429", async () => {
    const c = await cenario();
    for (const h of ["10:00", "11:00", "12:00"]) expect((await criarAgendamento(db, pedido(c, { inicio: as(h) }), { ip: ip(), siteUrl: SITE })).status).toBe(201);
    const r = await criarAgendamento(db, pedido(c, { inicio: as("13:00") }), { ip: ip(), siteUrl: SITE });
    expect(r.status).toBe(429);
  });

  test("sexto agendamento do mesmo IP na hora → 429", async () => {
    const c = await cenario();
    const mesmo = ip();
    const tels = ["81911110001", "81911110002", "81911110003", "81911110004", "81911110005", "81911110006"];
    const st = [];
    for (let i = 0; i < 6; i++) st.push((await criarAgendamento(db, pedido(c, { inicio: as(`1${i}:00`), telefone: tels[i] }), { ip: mesmo, siteUrl: SITE })).status);
    expect(st).toEqual([201, 201, 201, 201, 201, 429]);
  });

  test("qualquer profissional escolhe quem tem menos agendamentos no dia", async () => {
    const c = await cenario();
    await criarAgendamento(db, pedido(c, { membroId: c.rafa, inicio: as("09:00") }), { ip: ip(), siteUrl: SITE });
    const r = await criarAgendamento(db, pedido(c, { membroId: "qualquer", inicio: as("15:00"), telefone: "81922220000" }), { ip: ip(), siteUrl: SITE });
    expect(r.status).toBe(201);
    const [a] = await sql`select membro_id from agendamentos where cliente_telefone = '5581922220000'`;
    expect(a.membro_id).toBe(c.duda);
  });

  test("SOMENTE_LEITURA=1 → 503", async () => {
    const c = await cenario();
    process.env.SOMENTE_LEITURA = "1";
    expect((await criarAgendamento(db, pedido(c), { ip: ip(), siteUrl: SITE })).status).toBe(503);
  });

  test("telefone inválido → 400 com mensagem", async () => {
    const c = await cenario();
    const r = await criarAgendamento(db, pedido(c, { telefone: "12345678" }), { ip: ip(), siteUrl: SITE });
    expect(r).toMatchObject({ status: 400, corpo: { erro: expect.stringMatching(/telefone/i) } });
  });

  test("profissional que não faz o serviço → 409", async () => {
    const c = await cenario();
    await sql`delete from servico_profissional where membro_id = ${c.duda}`;
    expect((await criarAgendamento(db, pedido(c, { membroId: c.duda }), { ip: ip(), siteUrl: SITE })).status).toBe(409);
  });

  test("estabelecimento de demonstração não abre WhatsApp", async () => {
    const c = await cenario();
    await sql`update estabelecimentos set demo = true where id = ${c.estabId}`;
    const r = await criarAgendamento(db, pedido(c), { ip: ip(), siteUrl: SITE });
    expect(r).toMatchObject({ status: 201, corpo: { whatsapp: null } });
  });
});
