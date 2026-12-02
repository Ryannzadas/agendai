import { describe, expect, test } from "vitest";
import { clarear, corrigirTema, corSobre, ehEscuro, escurecer, razaoContraste } from "@/lib/clima/contraste";
import { type Tema, temaEsquema } from "@/lib/clima/tipos";

const base: Tema = {
  nome: "Teste",
  cores: { fundo: "#ffffff", texto: "#cccccc", principal: "#ff5a1f", apoio: "#d9b99b", destaque: "#ffd166" },
  fontes: { titulo: "Fraunces", texto: "Nunito" },
};

const matiz = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m;
  if (!d) return 0;
  const h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
};

describe("contraste", () => {
  test("preto no branco é 21:1", () => {
    expect(razaoContraste("#000000", "#ffffff")).toBeCloseTo(21, 0);
  });

  test("corSobre escolhe o texto que mais contrasta", () => {
    expect(corSobre("#ffd166")).toBe("#17120f");
    expect(corSobre("#1d2b6b")).toBe("#ffffff");
  });

  test("corrigirTema deixa o texto legível sem mudar o matiz", () => {
    const t = corrigirTema({ ...base, cores: { ...base.cores, texto: "#e8b0a0" } });
    expect(razaoContraste(t.cores.texto, t.cores.fundo)).toBeGreaterThanOrEqual(4.5);
    expect(Math.abs(matiz(t.cores.texto) - matiz("#e8b0a0"))).toBeLessThanOrEqual(2);
  });

  test("tema já legível não muda", () => {
    const t = { ...base, cores: { ...base.cores, texto: "#17120f" } };
    expect(corrigirTema(t)).toEqual(t);
  });

  test("escurecer gera fundo escuro e continua legível", () => {
    const e = escurecer({ ...base, cores: { ...base.cores, texto: "#2b1d14", fundo: "#f6efe6" } });
    expect(razaoContraste(e.cores.fundo, "#000000")).toBeLessThan(1.6);
    expect(razaoContraste(e.cores.texto, e.cores.fundo)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("clarear e ehEscuro", () => {
  const escuro: Tema = { ...base, cores: { ...base.cores, fundo: "#141414", texto: "#ececec" } };
  test("clarear gera fundo claro e continua legível", () => {
    const c = clarear(escuro);
    expect(ehEscuro(c)).toBe(false);
    expect(razaoContraste(c.cores.texto, c.cores.fundo)).toBeGreaterThanOrEqual(4.5);
  });
  test("ehEscuro reconhece fundo escuro", () => {
    expect(ehEscuro(escuro)).toBe(true);
    expect(ehEscuro(base)).toBe(false);
  });
});

describe("temaEsquema", () => {
  test("aceita um tema válido", () => {
    expect(temaEsquema.safeParse(base).success).toBe(true);
  });
  test("recusa hex curto e cor que não é hex", () => {
    expect(temaEsquema.safeParse({ ...base, cores: { ...base.cores, fundo: "#abc" } }).success).toBe(false);
    expect(temaEsquema.safeParse({ ...base, cores: { ...base.cores, fundo: "red" } }).success).toBe(false);
  });
  test("recusa nome com HTML ou maior que 40", () => {
    expect(temaEsquema.safeParse({ ...base, nome: "<b>oi</b>" }).success).toBe(false);
    expect(temaEsquema.safeParse({ ...base, nome: "x".repeat(41) }).success).toBe(false);
  });
});
