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

test("o menu lateral marca a tela aberta", async ({ context, page, baseURL }) => {
  const { estabId, donoId } = ids();
  await entrarComo(context, donoId, baseURL!);
  await page.goto(`/painel/${estabId}/agenda`);
  const menu = page.getByRole("navigation", { name: "Menu do painel" });
  await expect(menu.getByRole("link", { name: "Agenda" })).toHaveAttribute("aria-current", "page");
  await menu.getByRole("link", { name: "Serviços" }).click();
  await expect(menu.getByRole("link", { name: "Serviços" })).toHaveAttribute("aria-current", "page");
  await expect(menu.getByRole("link", { name: "Agenda" })).not.toHaveAttribute("aria-current", "page");
});

test("'Ver minha página' abre na mesma aba e tem como voltar ao painel", async ({ context, page, baseURL }) => {
  const { estabId, donoId } = ids();
  await entrarComo(context, donoId, baseURL!);
  await page.goto(`/painel/${estabId}/agenda`);
  await page.getByRole("link", { name: /Ver minha página/ }).click();
  await expect(page).toHaveURL(/\/teste-e2e$/);
  await page.getByRole("link", { name: /Voltar ao painel/ }).click();
  await expect(page).toHaveURL(new RegExp(`/painel/${estabId}`));
});

test("visitante não vê o 'Voltar ao painel'", async ({ page }) => {
  await page.goto("/teste-e2e");
  await expect(page.getByRole("heading", { name: "Barbearia E2E" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Voltar ao painel/ })).toHaveCount(0);
});

test("profissional não vê o agendamento de outro", async ({ context, page, baseURL }) => {
  const { estabId, profId, amanha } = ids();
  await entrarComo(context, profId, baseURL!);
  await page.goto(`/painel/${estabId}/agenda?dia=${amanha}`);
  await expect(page.getByText("Nenhum agendamento.")).toBeVisible();
  await expect(page.getByText("Maria Painel")).toHaveCount(0);
});

test("tela de avisos registra o service worker sem erro de CSP", async ({ context, page, baseURL }) => {
  const { estabId, donoId } = ids();
  const erros: string[] = [];
  page.on("console", (m) => m.type() === "error" && erros.push(m.text()));
  await entrarComo(context, donoId, baseURL!);
  await page.goto(`/painel/${estabId}/avisos`);
  await expect(page.getByRole("heading", { name: "Avisos no celular" })).toBeVisible();
  await expect(page.getByText("Verificando este aparelho…")).toHaveCount(0);
  await expect(page.getByText("Também quero os avisos dos horários da equipe")).toBeVisible();
  await expect.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration("/sw.js")))).toBe(true);
  expect(erros.filter((e) => /Content Security Policy|Refused/.test(e))).toEqual([]);
});

test("profissional não abre as telas do dono", async ({ context, page, baseURL }) => {
  const { estabId, profId } = ids();
  await entrarComo(context, profId, baseURL!);
  // Com a tela de carregamento o código pode ser 200 (resposta em partes); o que importa é o conteúdo do dono não aparecer.
  await page.goto(`/painel/${estabId}/servicos`);
  await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();
  await expect(page.getByRole("button", { name: "+ Novo serviço" })).toHaveCount(0);
});
