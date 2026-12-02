import { expect, test } from "@playwright/test";

test("demonstração: marca um horário sem abrir o WhatsApp", async ({ page }) => {
  const abriuWhatsapp: string[] = [];
  await page.route("https://wa.me/**", (r) => (abriuWhatsapp.push(r.request().url()), r.fulfill({ status: 204 })));

  await page.goto("/demo");
  await expect(page.getByRole("heading", { name: "Barbearia Exemplo" })).toBeVisible();
  await page.getByRole("button", { name: "Seu Antônio" }).click();
  await page.getByRole("button", { name: /Corte social na tesoura/ }).click();

  // Primeiro dia com horário livre (domingo é fechado).
  const dias = page.getByRole("button", { name: /^\S{3} \d{1,2}$/ });
  for (let i = 1; i < 8; i++) {
    await dias.nth(i).click();
    await expect(page.getByText("Carregando horários…")).toHaveCount(0);
    const livres = page.getByRole("button", { name: /^\d{2}:\d{2}$/ });
    if ((await livres.count()) > 0) {
      await livres.first().click();
      break;
    }
  }
  await page.getByLabel("Nome").fill("Visitante");
  // Telefone diferente a cada rodada: o limite de 3 horários futuros por telefone vale também na demo.
  await page.getByLabel("WhatsApp").fill(`(81) 9${String(Date.now()).slice(-8)}`);
  await page.getByRole("button", { name: "Confirmar" }).click();

  await expect(page.getByText("Horário marcado!")).toBeVisible();
  await expect(page.getByText(/Isto é uma demonstração/)).toBeVisible();
  await page.waitForTimeout(1500);
  expect(abriuWhatsapp).toEqual([]);
});
