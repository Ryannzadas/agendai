import { expect, test } from "@playwright/test";

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;

test("página com clima usa as cores e as fontes do tema, sem erro de CSP", async ({ page }) => {
  const erros: string[] = [];
  page.on("console", (m) => m.type() === "error" && erros.push(m.text()));
  const pedidosFonte: string[] = [];
  page.on("request", (r) => r.url().includes("fonts.googleapis.com") && pedidosFonte.push(r.url()));

  await page.goto("/teste-e2e-tema");
  await expect(page.getByRole("heading", { name: "Estúdio Tema" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  // O rodapé usa a cor de fundo do tema.
  await expect(page.locator("footer")).toHaveCSS("background-color", rgb("#141414"));
  // O título usa a fonte de título do tema.
  await expect(page.getByRole("heading", { name: "Estúdio Tema" })).toHaveCSS("font-family", /Oswald/);
  expect(pedidosFonte.some((u) => u.includes("Oswald") && u.includes("Work+Sans"))).toBe(true);
  expect(erros.filter((e) => /Content Security Policy|Refused/.test(e))).toEqual([]);
});

test("página sem clima continua no visual padrão", async ({ page }) => {
  await page.goto("/teste-e2e");
  await expect(page.locator("footer")).toHaveCSS("background-color", "rgb(255, 255, 255)");
});
