import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { entrarComo } from "./sessao";

process.loadEnvFile(".env.local");
const ids = () => JSON.parse(readFileSync("tests/e2e/.ids.json", "utf8")) as { estabId: string; donoId: string; profId: string };

test("quem não é admin recebe 404 no /admin", async ({ context, page, baseURL }) => {
  await entrarComo(context, ids().profId, baseURL!);
  const r = await page.goto("/admin");
  expect(r?.status()).toBe(404);
  const api = await page.request.get("/api/admin");
  expect(api.status()).toBe(404);
});

test("sem login o /admin também dá 404", async ({ page }) => {
  expect((await page.goto("/admin"))?.status()).toBe(404);
});

test("admin vê o painel, a tentativa de invasão e baixa o backup", async ({ context, page, baseURL }) => {
  await entrarComo(context, ids().donoId, baseURL!);
  await page.goto("/admin");
  await expect(page.getByRole("link", { name: "Baixar backup" })).toBeVisible();
  await expect(page.getByText("e2e-prof@teste.agendai").first()).toBeVisible();
  const backup = await page.request.get("/api/admin?backup=1");
  expect(backup.headers()["content-disposition"]).toMatch(/agendai-backup-\d{4}-\d{2}-\d{2}\.json/);
  const j = await backup.json();
  expect(j.tabelas).toHaveProperty("agendamentos");
  expect(j.tabelas).not.toHaveProperty("limites");
});
