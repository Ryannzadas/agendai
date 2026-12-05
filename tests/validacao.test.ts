import { describe, expect, test } from "vitest";
import { ehImagemNossa, tipoPeloConteudo, validarImagem, validarSlug } from "@/lib/nucleo/validacao";

describe("validarSlug", () => {
  test("aceita letras minúsculas, números e hífen", () => {
    expect(validarSlug("barbearia-do-ze")).toBeNull();
  });
  test("recusa espaços, maiúsculas e acentos com mensagem", () => {
    expect(validarSlug("Barbearia do Zé")).toMatch(/letras minúsculas/);
  });
  test.each(["painel", "entrar", "admin", "api", "c", "convite", "auth", "demo", "demo-2", "privacidade"])("recusa reservado %s", (s) => {
    expect(validarSlug(s)).toMatch(/reservado/);
  });
  test("recusa curto demais", () => {
    expect(validarSlug("ab")).not.toBeNull();
  });
});

describe("validarImagem", () => {
  const arquivo = (tipo: string, tamanho: number) => ({ type: tipo, size: tamanho });
  test("aceita webp de 1 MB", () => expect(validarImagem(arquivo("image/webp", 1_000_000))).toBeNull());
  test("recusa 3 MB", () => expect(validarImagem(arquivo("image/jpeg", 3_000_000))).toMatch(/2 MB/));
  test("recusa gif", () => expect(validarImagem(arquivo("image/gif", 10_000))).toMatch(/JPG, PNG ou WebP/));
});

describe("ehImagemNossa", () => {
  const supa = "https://abc.supabase.co";
  test("aceita imagem do bucket do projeto", () => {
    expect(ehImagemNossa(`${supa}/storage/v1/object/public/imagens/estab/1/logo/a.png`, supa)).toBe(true);
  });
  test("recusa link de fora, outro bucket, http e javascript:", () => {
    expect(ehImagemNossa("https://site-estranho.com/a.png", supa)).toBe(false);
    expect(ehImagemNossa(`${supa}/storage/v1/object/public/outro/a.png`, supa)).toBe(false);
    expect(ehImagemNossa(`${supa}/storage/v1/object/public/imagens/../outro/a.png`, supa)).toBe(false);
    expect(ehImagemNossa("http://abc.supabase.co/storage/v1/object/public/imagens/a.png", supa)).toBe(false);
    expect(ehImagemNossa("javascript:alert(1)", supa)).toBe(false);
    expect(ehImagemNossa("https://abc.supabase.co.site-estranho.com/storage/v1/object/public/imagens/a.png", supa)).toBe(false);
  });
});

describe("tipoPeloConteudo", () => {
  const bytes = (...n: number[]) => new Uint8Array(n);
  const txt = (s: string) => [...s].map((c) => c.charCodeAt(0));
  test("reconhece JPG, PNG e WebP", () => {
    expect(tipoPeloConteudo(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(tipoPeloConteudo(bytes(0x89, ...txt("PNG"), 0x0d, 0x0a))).toBe("image/png");
    expect(tipoPeloConteudo(bytes(...txt("RIFF"), 0, 0, 0, 0, ...txt("WEBP")))).toBe("image/webp");
  });
  test("recusa SVG, HTML e executável fingindo ser imagem", () => {
    expect(tipoPeloConteudo(bytes(...txt("<svg xmlns")))).toBeNull();
    expect(tipoPeloConteudo(bytes(...txt("<html><scr")))).toBeNull();
    expect(tipoPeloConteudo(bytes(...txt("MZ"), 0x90, 0))).toBeNull();
  });
});
