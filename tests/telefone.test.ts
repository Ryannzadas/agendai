import { describe, expect, test } from "vitest";
import { formatarTelefone, normalizarTelefone } from "@/lib/telefone";

describe("normalizarTelefone", () => {
  test.each(["(81) 98677-0000", "+55 81 98677-0000", "81986770000", " 81 9 8677 0000 "])("aceita %s", (entrada) => {
    expect(normalizarTelefone(entrada)).toBe("5581986770000");
  });

  test("aceita fixo de 8 dígitos", () => {
    expect(normalizarTelefone("8132221111")).toBe("558132221111");
  });

  test("aceita DDD 55 sem confundir com o código do país", () => {
    expect(normalizarTelefone("55991234567")).toBe("5555991234567");
  });

  test.each(["123", "00986770000", "", "81 8677-000", "11 89999-0000"])("recusa %s", (entrada) => {
    expect(normalizarTelefone(entrada)).toBeNull();
  });
});

describe("formatarTelefone", () => {
  test("celular", () => expect(formatarTelefone("5581986770000")).toBe("(81) 98677-0000"));
  test("fixo", () => expect(formatarTelefone("558132221111")).toBe("(81) 3222-1111"));
});
