import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { entrarComo } from "./sessao";

process.loadEnvFile(".env.local");
const ids = () => JSON.parse(readFileSync("tests/e2e/.ids.json", "utf8")) as { donoId: string; climaId: string };
const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;

test("o dono escolhe um clima, aplica e a página muda; voltar ao padrão desfaz", async ({ context, page, baseURL }) => {
  const { donoId, climaId } = ids();
  await entrarComo(context, donoId, baseURL!);
  await page.goto(`/painel/${climaId}/configuracoes`);

  const secao = page.getByRole("region", { name: "Clima da sua página" });
  await expect(secao).toBeVisible();
  const miniatura = secao.getByTestId("miniatura");

  await secao.getByRole("button", { name: "Barbearia clássica" }).click();
  await expect(miniatura).toHaveCSS("background-color", rgb("#f3ebdd"));
  // Nada de código de cor ou nome de fonte para o leigo.
  expect(await secao.innerText()).not.toMatch(/#[0-9a-f]{6}|Alfa Slab|Work Sans/i);

  await secao.getByRole("button", { name: "Aplicar" }).click();
  await expect(secao.getByText("Clima aplicado na sua página!")).toBeVisible();

  await page.goto("/teste-e2e-clima");
  await expect(page.locator("footer")).toHaveCSS("background-color", rgb("#f3ebdd"));

  await page.goto(`/painel/${climaId}/configuracoes`);
  await page.getByRole("region", { name: "Clima da sua página" }).getByRole("button", { name: "Voltar ao padrão" }).click();
  await expect(page.getByText("Sua página voltou ao visual padrão.")).toBeVisible();
  await page.goto("/teste-e2e-clima");
  await expect(page.locator("footer")).toHaveCSS("background-color", "rgb(255, 255, 255)");
});

test("outra opção e mais escuro mudam a miniatura", async ({ context, page, baseURL }) => {
  const { donoId, climaId } = ids();
  await entrarComo(context, donoId, baseURL!);
  await page.goto(`/painel/${climaId}/configuracoes`);
  const secao = page.getByRole("region", { name: "Clima da sua página" });
  await secao.getByRole("button", { name: "Tatuagem" }).click();
  const miniatura = secao.getByTestId("miniatura");
  await expect(miniatura).toHaveCSS("background-color", rgb("#141414"));
  await secao.getByRole("button", { name: "Mais claro" }).click();
  await expect(miniatura).not.toHaveCSS("background-color", rgb("#141414"));
});
