import { describe, expect, test } from "vitest";
import { validarImagem, validarSlug } from "@/lib/nucleo/validacao";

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
