import { afterAll, beforeEach, describe, expect, test } from "vitest";
import { apagarBloqueio, criarBloqueio, salvarJornada, salvarPerfilMembro } from "@/lib/nucleo/equipe";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { agendar, criarCenario, criarMembro, limpar, sql } from "./helpers";

const db = criarClienteAdmin();
const u = (id: string) => ({ id, email: `${id}@teste.agendai`, emailConfirmado: true });
const t = (h: string) => `2026-12-07T${h}:00-03:00`;

beforeEach(limpar);
afterAll(async () => {
  await limpar();
  await sql.end();
});

describe("salvarJornada", () => {
  test("profissional salva a própria jornada (substitui a anterior)", async () => {
    const c = await criarCenario();
    const p = await criarMembro(c.estabelecimentoId);
    await salvarJornada(db, u(p.usuarioId), p.membroId, [{ diaSemana: 1, inicio: "08:00", fim: "10:00" }]);
    const r = await salvarJornada(db, u(p.usuarioId), p.membroId, [{ diaSemana: 2, inicio: "09:00", fim: "18:00" }]);
    expect(r).toEqual({ ok: true });
    const linhas = await sql`select dia_semana from jornadas where membro_id = ${p.membroId}`;
    expect(linhas.map((l) => l.dia_semana)).toEqual([2]);
  });

  test("profissional não mexe na jornada de outro", async () => {
    const c = await criarCenario();
    const a = await criarMembro(c.estabelecimentoId);
    const b = await criarMembro(c.estabelecimentoId);
    expect(await salvarJornada(db, u(a.usuarioId), b.membroId, [])).toEqual({ erro: "Você não pode mexer nos horários de outra pessoa." });
  });

  test("dono mexe na jornada de qualquer um da equipe", async () => {
    const c = await criarCenario();
    const p = await criarMembro(c.estabelecimentoId);
    expect(await salvarJornada(db, u(c.donoId), p.membroId, [{ diaSemana: 1, inicio: "09:00", fim: "12:00" }])).toEqual({ ok: true });
  });

  test("jornada sobreposta é recusada sem apagar a anterior", async () => {
    const c = await criarCenario();
    await salvarJornada(db, u(c.donoId), c.membroId, [{ diaSemana: 1, inicio: "09:00", fim: "12:00" }]);
    const r = await salvarJornada(db, u(c.donoId), c.membroId, [
      { diaSemana: 1, inicio: "09:00", fim: "12:00" },
      { diaSemana: 1, inicio: "11:00", fim: "14:00" },
    ]);
    expect(r).toHaveProperty("erro");
    const [{ n }] = await sql`select count(*)::int as n from jornadas where membro_id = ${c.membroId}`;
    expect(n).toBe(1);
  });
});

describe("bloqueios", () => {
  test("bloqueio sobre agendamento existente é criado com aviso", async () => {
    const c = await criarCenario();
    await agendar(c, t("10:00"), t("10:30"));
    const r = await criarBloqueio(db, u(c.donoId), c.membroId, { inicio: t("09:00"), fim: t("12:00"), motivo: "Médico" });
    expect(r).toMatchObject({ ok: true, aviso: "Há 1 agendamento nesse período. Cancele ou avise o cliente." });
  });

  test("bloqueio sem agendamentos não tem aviso", async () => {
    const c = await criarCenario();
    const r = await criarBloqueio(db, u(c.donoId), c.membroId, { inicio: t("09:00"), fim: t("12:00") });
    expect(r).toMatchObject({ ok: true, aviso: null });
  });

  test("fim antes do início é recusado", async () => {
    const c = await criarCenario();
    expect(await criarBloqueio(db, u(c.donoId), c.membroId, { inicio: t("12:00"), fim: t("09:00") })).toHaveProperty("erro");
  });

  test("profissional não apaga bloqueio de outro", async () => {
    const c = await criarCenario();
    const a = await criarMembro(c.estabelecimentoId);
    const r = await criarBloqueio(db, u(c.donoId), c.membroId, { inicio: t("09:00"), fim: t("12:00") });
    if (!("id" in r)) throw new Error("sem id");
    expect(await apagarBloqueio(db, u(a.usuarioId), r.id)).toHaveProperty("erro");
  });
});

describe("salvarPerfilMembro", () => {
  test("salva nome e whatsapp normalizado", async () => {
    const c = await criarCenario();
    const p = await criarMembro(c.estabelecimentoId);
    expect(await salvarPerfilMembro(db, u(p.usuarioId), p.membroId, { nomeExibicao: "Rafa", whatsapp: "81 98677-0000" })).toEqual({ ok: true });
    const [m] = await sql`select nome_exibicao, whatsapp from membros where id = ${p.membroId}`;
    expect(m).toEqual({ nome_exibicao: "Rafa", whatsapp: "5581986770000" });
  });

  test("whatsapp inválido é recusado", async () => {
    const c = await criarCenario();
    expect(await salvarPerfilMembro(db, u(c.donoId), c.membroId, { nomeExibicao: "Zé", whatsapp: "123" })).toHaveProperty("erro");
  });
});
