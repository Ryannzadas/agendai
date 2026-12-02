import { expect, test } from "@playwright/test";

test("código de login que cai na página inicial vai para /auth/callback", async ({ page }) => {
  const r = await page.request.get("/?code=codigo-invalido", { maxRedirects: 0 });
  expect(r.status()).toBe(307);
  expect(r.headers().location).toMatch(/\/auth\/callback\?code=codigo-invalido&volta=%2Fpainel$/);
});

test("páginas abrem sem erro de CSP no console", async ({ page }) => {
  // Conferência do site publicado: roda só com E2E_URL.
  test.skip(!process.env.E2E_URL, "só contra o site publicado");
  const erros: string[] = [];
  page.on("console", (m) => m.type() === "error" && erros.push(m.text()));
  page.on("pageerror", (e) => erros.push(e.message));
  for (const p of ["/", "/demo", "/entrar", "/privacidade"]) {
    await page.goto(p);
    await page.waitForLoadState("networkidle");
  }
  expect(erros).toEqual([]);
});
