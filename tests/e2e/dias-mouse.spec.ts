import { expect, test } from "@playwright/test";

// No computador, a faixa de dias precisa rolar com o mouse (arrastando) e pelas setas.
test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });

async function abrirDias(page: import("@playwright/test").Page) {
  await page.goto("/demo");
  await page.getByRole("button", { name: "Rafa" }).click();
  await page.getByRole("button", { name: /Corte degradê/ }).click();
  const faixa = page.getByTestId("faixa-dias");
  await expect(faixa).toBeVisible();
  // Espera os horários carregarem e o cartão terminar de crescer (Card resize) antes de medir a posição da faixa.
  await expect(page.getByText("Carregando horários…")).toHaveCount(0);
  await page.waitForTimeout(600);
  await faixa.scrollIntoViewIfNeeded();
  return faixa;
}

test("arrastar com o mouse rola a faixa de dias sem escolher um dia", async ({ page }) => {
  const faixa = await abrirDias(page);
  const caixa = (await faixa.boundingBox())!;
  const dia1 = page.getByRole("button", { name: /^\S{3} \d{1,2}$/ }).first();
  await expect(dia1).toHaveAttribute("aria-pressed", "true");
  await page.mouse.move(caixa.x + caixa.width - 40, caixa.y + caixa.height / 2);
  await page.mouse.down();
  await page.mouse.move(caixa.x + 40, caixa.y + caixa.height / 2, { steps: 10 });
  await page.mouse.up();
  await expect.poll(() => faixa.evaluate((el) => el.scrollLeft)).toBeGreaterThan(100);
  // Soltar o mouse em cima de outro dia não pode escolher esse dia.
  await expect(dia1).toHaveAttribute("aria-pressed", "true");
});

test("as setas rolam a faixa de dias", async ({ page }) => {
  const faixa = await abrirDias(page);
  await page.getByRole("button", { name: "Próximos dias" }).click();
  await expect.poll(() => faixa.evaluate((el) => el.scrollLeft)).toBeGreaterThan(100);
  await page.getByRole("button", { name: "Dias anteriores" }).click();
  await expect.poll(() => faixa.evaluate((el) => el.scrollLeft)).toBeLessThan(10);
});
