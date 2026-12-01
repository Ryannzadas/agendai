import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { entrarComo } from "./sessao";

process.loadEnvFile(".env.local");
const ids = () => JSON.parse(readFileSync("tests/e2e/.ids.json", "utf8")) as { estabId: string; donoId: string; profId: string; amanha: string };

test("dono vê o agendamento da equipe na agenda do dia", async ({ context, page, baseURL }) => {
  const { estabId, donoId, amanha } = ids();
  await entrarComo(context, donoId, baseURL!);
  await page.goto(`/painel/${estabId}/agenda?dia=${amanha}`);
  await expect(page.getByText("Maria Painel")).toBeVisible();
  await expect(page.getByText("09:00").first()).toBeVisible();
});

test("profissional não vê o agendamento de outro", async ({ context, page, baseURL }) => {
  const { estabId, profId, amanha } = ids();
  await entrarComo(context, profId, baseURL!);
  await page.goto(`/painel/${estabId}/agenda?dia=${amanha}`);
  await expect(page.getByText("Nenhum agendamento.")).toBeVisible();
  await expect(page.getByText("Maria Painel")).toHaveCount(0);
});

test("profissional não abre as telas do dono", async ({ context, page, baseURL }) => {
  const { estabId, profId } = ids();
  await entrarComo(context, profId, baseURL!);
  const r = await page.goto(`/painel/${estabId}/servicos`);
  expect(r?.status()).toBe(404);
});
