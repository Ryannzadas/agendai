import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/preparar.ts",
  timeout: 60_000,
  // Usa o Chrome já instalado (sem baixar navegador do Playwright).
  use: { baseURL: "http://localhost:3100", ...devices["Pixel 7"], channel: "chrome" },
  webServer: {
    command: "npm run dev -- -p 3100",
    url: "http://localhost:3100/entrar",
    reuseExistingServer: false,
    // No teste, o dono de mentira é o admin da plataforma.
    env: { ADMIN_EMAILS: "e2e-dono@teste.agendai" },
    timeout: 180_000,
  },
});
