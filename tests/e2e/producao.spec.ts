import { expect, test } from "@playwright/test";

// Conferência do site publicado: roda só com E2E_URL (npx playwright test producao).
test.skip(!process.env.E2E_URL, "só contra o site publicado");

test("páginas abrem sem erro de CSP no console", async ({ page }) => {
  const erros: string[] = [];
  page.on("console", (m) => m.type() === "error" && erros.push(m.text()));
  page.on("pageerror", (e) => erros.push(e.message));
  for (const p of ["/", "/demo", "/entrar", "/privacidade"]) {
    await page.goto(p);
    await page.waitForLoadState("networkidle");
  }
  expect(erros).toEqual([]);
});
