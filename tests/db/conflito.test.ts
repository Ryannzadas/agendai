import { afterAll, beforeEach, describe, expect, test } from "vitest";
import { agendar, criarCenario, criarMembro, limpar, sql } from "./helpers";

beforeEach(limpar);
afterAll(async () => {
  await limpar();
  await sql.end();
});

const D = "2026-12-07";
const t = (h: string) => `${D}T${h}:00-03:00`;

describe("regra contra conflito de horário", () => {
  test("recusa agendamento sobreposto do mesmo profissional", async () => {
    const c = await criarCenario();
    await agendar(c, t("10:00"), t("10:30"));
    await expect(agendar(c, t("10:15"), t("10:45"))).rejects.toMatchObject({ code: "23P01" });
  });

  test("aceita agendamento que começa quando o outro termina", async () => {
    const c = await criarCenario();
    await agendar(c, t("10:00"), t("10:30"));
    await expect(agendar(c, t("10:30"), t("11:00"))).resolves.toBeTypeOf("string");
  });

  test("aceita sobreposição se o primeiro foi cancelado", async () => {
    const c = await criarCenario();
    await agendar(c, t("10:00"), t("10:30"), "cancelado");
    await expect(agendar(c, t("10:00"), t("10:30"))).resolves.toBeTypeOf("string");
  });

  test("aceita o mesmo horário para profissionais diferentes", async () => {
    const c = await criarCenario();
    const outro = await criarMembro(c.estabelecimentoId);
    await agendar(c, t("10:00"), t("10:30"));
    await expect(agendar({ ...c, membroId: outro.membroId }, t("10:00"), t("10:30"))).resolves.toBeTypeOf("string");
  });

  test("recusa fim antes do início", async () => {
    const c = await criarCenario();
    await expect(agendar(c, t("10:30"), t("10:00"))).rejects.toMatchObject({ code: "23514" });
  });
});
