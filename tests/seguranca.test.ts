import { afterEach, describe, expect, test } from "vitest";
import { montarCsp } from "@/lib/csp";
import { ipDe, travado } from "@/lib/seguranca";

afterEach(() => {
  delete process.env.SOMENTE_LEITURA;
});

describe("travado", () => {
  test.each(["1", "true", "sim", "ON"])("SOMENTE_LEITURA=%s trava com 503", async (v) => {
    process.env.SOMENTE_LEITURA = v;
    const r = travado();
    expect(r?.status).toBe(503);
    expect((await r!.json()).erro).toMatch(/manutenção/);
  });

  test("sem a variável não trava", () => {
    expect(travado()).toBeNull();
  });
});

describe("ipDe", () => {
  test("pega o primeiro IP do x-forwarded-for", () => {
    expect(ipDe(new Request("http://x", { headers: { "x-forwarded-for": "1.1.1.1, 2.2.2.2" } }))).toBe("1.1.1.1");
  });
  test("sem cabeçalho devolve 'anon'", () => {
    expect(ipDe(new Request("http://x"))).toBe("anon");
  });
});

describe("montarCsp", () => {
  const csp = montarCsp({ nonce: "abc", supabaseUrl: "https://proj.supabase.co", dev: false });
  test("scripts só com nonce, sem unsafe-eval em produção", () => {
    expect(csp).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(csp).not.toContain("unsafe-eval");
  });
  test("libera só o Supabase do projeto para imagens e conexões", () => {
    expect(csp).toContain("img-src 'self' data: blob: https://proj.supabase.co");
    expect(csp).toContain("connect-src 'self' https://proj.supabase.co wss://proj.supabase.co");
  });
  test("libera o Google Fonts só para estilos e fontes", () => {
    expect(csp).toMatch(/style-src [^;]*https:\/\/fonts\.googleapis\.com/);
    expect(csp).toMatch(/font-src [^;]*https:\/\/fonts\.gstatic\.com/);
    expect(csp).not.toMatch(/script-src [^;]*googleapis/);
  });
  test("bloqueia ser aberto dentro de outro site e plugins", () => {
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
  });
  test("em desenvolvimento permite unsafe-eval", () => {
    expect(montarCsp({ nonce: "x", supabaseUrl: "https://p.supabase.co", dev: true })).toContain("'unsafe-eval'");
  });
});
