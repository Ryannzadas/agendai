import { expect, test } from "vitest";
import config from "../next.config";

test("o Tailwind continua ligado ao Turbopack (sem isso nenhuma classe do site é gerada)", () => {
  expect(config.turbopack?.rules?.["*.css"]).toMatchObject({ loaders: ["@tailwindcss/turbopack"], as: "*.css" });
});

test("cabeçalhos de segurança continuam configurados", async () => {
  const regras = await config.headers!();
  const chaves = regras.flatMap((r) => r.headers.map((h) => h.key));
  expect(chaves).toEqual(expect.arrayContaining(["X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy", "Permissions-Policy"]));
});
