import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Testes de banco: rodam contra o projeto Supabase de desenvolvimento (SUPABASE_DB_URL_TEST), um arquivo por vez.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // "server-only" só faz sentido no Next; nos testes vira um módulo vazio.
      "server-only": fileURLToPath(new URL("./tests/vazio.ts", import.meta.url)),
    },
  },
  test: {
    include: ["tests/db/**/*.test.ts"],
    environment: "node",
    fileParallelism: false,
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});
