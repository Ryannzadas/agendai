import { afterEach, describe, expect, test } from "vitest";
import { ehAdmin, rotaVoltaSegura } from "@/lib/sessao-regras";

afterEach(() => {
  delete process.env.ADMIN_EMAILS;
});

describe("rotaVoltaSegura", () => {
  test.each(["//evil.com", "https://evil.com", "/\\evil.com", "painel", "javascript:alert(1)"])("recusa %s", (v) => {
    expect(rotaVoltaSegura(v)).toBe("/painel");
  });
  test("sem valor vai para o painel", () => expect(rotaVoltaSegura(null)).toBe("/painel"));
  test("aceita caminho interno", () => expect(rotaVoltaSegura("/painel/agenda?dia=2026-12-07")).toBe("/painel/agenda?dia=2026-12-07"));
});

describe("ehAdmin", () => {
  test("compara sem diferenciar maiúsculas e ignora espaços", () => {
    process.env.ADMIN_EMAILS = "a@x.com, B@y.com";
    expect(ehAdmin("b@Y.com")).toBe(true);
    expect(ehAdmin("c@z.com")).toBe(false);
  });
  test("sem lista ninguém é admin", () => {
    expect(ehAdmin("a@x.com")).toBe(false);
    expect(ehAdmin("")).toBe(false);
  });
});
