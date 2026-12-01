import { hojeNoFuso } from "./horarios";

/** Agrupa itens com `inicio` (ISO) pelo dia no fuso do estabelecimento, em ordem de horário. */
export function agruparPorDia<T extends { inicio: string }>(itens: T[], fuso: string): Map<string, T[]> {
  const mapa = new Map<string, T[]>();
  for (const it of [...itens].sort((a, b) => a.inicio.localeCompare(b.inicio))) {
    const dia = hojeNoFuso(new Date(it.inicio), fuso);
    mapa.set(dia, [...(mapa.get(dia) ?? []), it]);
  }
  return mapa;
}

/** Os 7 dias (segunda a domingo) da semana de `dia` (YYYY-MM-DD). */
export function diasDaSemana(dia: string): string[] {
  const [a, m, d] = dia.split("-").map(Number);
  const base = new Date(Date.UTC(a, m - 1, d));
  const recuo = (base.getUTCDay() + 6) % 7; // segunda = 0
  return Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(a, m - 1, d - recuo + i)).toISOString().slice(0, 10));
}

/** Soma dias a YYYY-MM-DD. */
export function somarDias(dia: string, n: number): string {
  const [a, m, d] = dia.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
}
