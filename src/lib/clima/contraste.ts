import type { Tema } from "./tipos";

/** Contraste (WCAG) e correções de cor. Código puro: a IA nunca decide se o texto é legível. */

export const MINIMO = 4.5;
const ESCURO = "#17120f";
const CLARO = "#ffffff";

const hexRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbHex = (r: number[]) => "#" + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");

export function rgbHsl([r, g, b]: number[]): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const M = Math.max(r, g, b);
  const m = Math.min(r, g, b);
  const l = (M + m) / 2;
  if (M === m) return [0, 0, l];
  const d = M - m;
  const s = l > 0.5 ? d / (2 - M - m) : d / (M + m);
  const h = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

export function hslHex([h, s, l]: [number, number, number]): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbHex([f(0) * 255, f(8) * 255, f(4) * 255]);
}

export const hexHsl = (hex: string) => rgbHsl(hexRgb(hex));

function luminancia(hex: string): number {
  const [r, g, b] = hexRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function razaoContraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** Texto que mais contrasta com uma cor de fundo (botão, etiqueta). */
export const corSobre = (fundo: string): "#ffffff" | "#17120f" => (razaoContraste(fundo, CLARO) >= razaoContraste(fundo, ESCURO) ? CLARO : ESCURO);

/** Ajusta só a luminosidade de `texto` (mesmo matiz) até ficar legível sobre `fundo`. */
function legivel(texto: string, fundo: string): string {
  if (razaoContraste(texto, fundo) >= MINIMO) return texto;
  const [h, s, l] = hexHsl(texto);
  const escurecer = luminancia(fundo) > 0.18;
  for (let passo = 1; passo <= 100; passo++) {
    const nova = hslHex([h, s, Math.max(0, Math.min(1, l + (escurecer ? -passo : passo) / 100))]);
    if (razaoContraste(nova, fundo) >= MINIMO) return nova;
  }
  return corSobre(fundo);
}

export function corrigirTema(t: Tema): Tema {
  const texto = legivel(t.cores.texto, t.cores.fundo);
  return texto === t.cores.texto ? t : { ...t, cores: { ...t.cores, texto } };
}

/** Fundo escuro (o texto precisa ser claro). */
export const ehEscuro = (t: Tema) => luminancia(t.cores.fundo) < 0.18;

/** Versão clara de um tema escuro: fundo bem claro puxado do texto; o texto vira o fundo escuro original. */
export function clarear(t: Tema): Tema {
  const [h, s] = hexHsl(t.cores.texto);
  const fundo = hslHex([h, Math.min(s, 0.25), 0.96]);
  return corrigirTema({ ...t, cores: { ...t.cores, fundo, texto: t.cores.fundo } });
}

/** Versão escura: fundo bem escuro puxado do texto; o texto vira o fundo claro original. */
export function escurecer(t: Tema): Tema {
  const [h, s] = hexHsl(t.cores.texto);
  const fundo = hslHex([h, Math.min(s, 0.35), 0.09]);
  return corrigirTema({ ...t, cores: { ...t.cores, fundo, texto: t.cores.fundo } });
}
