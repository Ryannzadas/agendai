import { describe, expect, test } from "vitest";
import { razaoContraste } from "@/lib/clima/contraste";
import { FONTES, PARES } from "@/lib/clima/fontes";
import { buscarNaLista, CLIMAS, normalizar, SUGESTOES, variar } from "@/lib/clima/lista";
import { temaEsquema } from "@/lib/clima/tipos";

describe("normalizar e buscar", () => {
  test("acentos e maiúsculas não importam", () => {
    expect(normalizar("  BARBEARIA   Clássica ")).toBe("barbearia classica");
    expect(buscarNaLista("BARBEARIA Clássica")).toEqual(buscarNaLista("barbearia classica"));
    expect(buscarNaLista("barbearia classica")?.nome).toBe("Barbearia clássica");
  });

  test("acha o salão", () => {
    expect(buscarNaLista("salão")?.nome).toBe("Salão de beleza");
  });

  test("texto sem nenhuma palavra conhecida devolve null", () => {
    expect(buscarNaLista("xyzzy")).toBeNull();
  });

  test("todas as sugestões acham um clima", () => {
    for (const s of SUGESTOES) expect(buscarNaLista(s)).not.toBeNull();
    expect(SUGESTOES).toHaveLength(6);
  });
});

describe("climas prontos", () => {
  test("são pelo menos 40", () => {
    expect(CLIMAS.length).toBeGreaterThanOrEqual(40);
  });

  test.each(CLIMAS.map((c) => [c.tema.nome, c] as const))("%s é válido, legível e usa fontes da lista", (_, c) => {
    expect(temaEsquema.safeParse(c.tema).success).toBe(true);
    expect(FONTES).toContain(c.tema.fontes.titulo);
    expect(FONTES).toContain(c.tema.fontes.texto);
    expect(razaoContraste(c.tema.cores.texto, c.tema.cores.fundo)).toBeGreaterThanOrEqual(4.5);
  });

  test("os pares de fontes só usam fontes da lista", () => {
    for (const [t, x] of PARES) {
      expect(FONTES).toContain(t);
      expect(FONTES).toContain(x);
    }
  });
});

describe("variar", () => {
  const t = CLIMAS[0].tema;
  test("muda o tema e é repetível pela semente", () => {
    expect(variar(t, 1)).not.toEqual(t);
    expect(variar(t, 1)).toEqual(variar(t, 1));
    expect(variar(t, 2)).not.toEqual(variar(t, 1));
  });
  test("a variação continua legível e com fontes da lista", () => {
    for (let s = 1; s <= 20; s++) {
      const v = variar(t, s);
      expect(razaoContraste(v.cores.texto, v.cores.fundo)).toBeGreaterThanOrEqual(4.5);
      expect(FONTES).toContain(v.fontes.titulo);
    }
  });
});
