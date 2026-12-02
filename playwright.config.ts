import { defineConfig, devices } from "@playwright/test";

// E2E_URL=https://... roda os testes contra um site já publicado (sem subir servidor local).
const remoto = process.env.E2E_URL;

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: remoto ? undefined : "./tests/e2e/preparar.ts",
  timeout: 60_000,
  // Usa o Chrome já instalado (sem baixar navegador do Playwright).
  use: { baseURL: remoto ?? "http://localhost:3100", ...devices["Pixel 7"], channel: "chrome" },
  webServer: remoto
    ? undefined
    : {
        command: "npm run dev -- -p 3100",
        url: "http://localhost:3100/entrar",
        reuseExistingServer: false,
        timeout: 180_000,
        // No teste, o dono de mentira é o admin da plataforma.
        env: { ADMIN_EMAILS: "e2e-dono@teste.agendai" },
      },
});
