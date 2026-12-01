import { expect, test } from "@playwright/test";

test("cliente marca um horário pelo celular e recebe o comprovante", async ({ page }) => {
  // O WhatsApp abriria sozinho; aqui a navegação para o wa.me é barrada (204) para a página continuar na tela.
  const abriuWhatsapp: string[] = [];
  await page.route("https://wa.me/**", (r) => {
    abriuWhatsapp.push(r.request().url());
    return r.fulfill({ status: 204 });
  });
  const erros: string[] = [];
  page.on("console", (m) => m.type() === "error" && erros.push(m.text()));

  await page.goto("/teste-e2e");
  await expect(page.getByRole("heading", { name: "Barbearia E2E" })).toBeVisible();

  // A Duda não faz nenhum serviço: não aparece na página.
  await expect(page.getByRole("button", { name: "Duda" })).toHaveCount(0);
  await page.getByRole("button", { name: "Rafa" }).click();
  await page.getByRole("button", { name: /Corte degradê/ }).click();
  await page.getByRole("button", { name: /^\S{3} \d{1,2}$/ }).nth(1).click(); // amanhã
  const primeiro = page.getByRole("button", { name: /^\d{2}:\d{2}$/ }).first();
  await expect(primeiro).toBeVisible();
  await primeiro.click();

  await page.getByLabel("Nome").fill("Cliente E2E");
  await page.getByLabel("WhatsApp").fill("(81) 98677-0000");
  await page.getByRole("button", { name: "Confirmar" }).click();

  await expect(page.getByText("Horário marcado!")).toBeVisible();
  await expect(page.getByRole("link", { name: "Enviar comprovante no WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/5581986770000\?text=/);
  await expect(page.getByRole("link", { name: "Ver comprovante ou cancelar" })).toHaveAttribute("href", /^\/c\/[A-Za-z0-9_-]{43}$/);
  await expect.poll(() => abriuWhatsapp.length).toBeGreaterThan(0);
  expect(erros.filter((e) => /Content Security Policy|Refused/.test(e))).toEqual([]);

  // Abrir o comprovante não cancela; só o botão.
  const comprovante = await page.getByRole("link", { name: "Ver comprovante ou cancelar" }).getAttribute("href");
  await page.goto(comprovante!);
  await page.reload();
  await expect(page.getByText("Cliente E2E, seu horário está marcado")).toBeVisible();
  await page.getByRole("button", { name: "Cancelar agendamento" }).click();
  await page.getByRole("button", { name: "Sim, cancelar" }).click();
  await expect(page.getByText("Agendamento cancelado")).toBeVisible();
  await expect(page.getByRole("link", { name: "Marcar outro horário" })).toBeVisible();
});
