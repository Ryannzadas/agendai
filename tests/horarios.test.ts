import { describe, expect, test } from "vitest";
import { hojeNoFuso, horariosLivres, type Jornada } from "@/lib/horarios";

const FUSO = "America/Sao_Paulo";
// 07/12/2026 é segunda-feira.
const jornadas: Jornada[] = [
  { diaSemana: 1, inicio: "09:00", fim: "12:00" },
  { diaSemana: 1, inicio: "13:00", fim: "18:00" },
];
const sp = (iso: string) => new Date(`${iso}-03:00`);
const base = {
  dia: "2026-12-07",
  fuso: FUSO,
  jornadas,
  ocupados: [],
  duracaoMin: 30,
  passoMin: 30,
  agora: sp("2026-12-07T08:00:00"),
  antecedenciaMin: 60,
  diasAFrente: 30,
};
const horas = (ds: Date[]) =>
  ds.map((d) => new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" }).format(d));

describe("horariosLivres", () => {
  test("gera inícios em UTC correto", () => {
    const r = horariosLivres(base);
    expect(r[0].toISOString()).toBe("2026-12-07T12:00:00.000Z");
    expect(horas(r)).toContain("17:30");
    expect(horas(r)).not.toContain("12:00");
  });

  test("serviço de 45 min não começa às 11:30", () => {
    const h = horas(horariosLivres({ ...base, duracaoMin: 45 }));
    expect(h).toContain("11:00");
    expect(h).not.toContain("11:30");
    expect(h).not.toContain("11:15");
  });

  test("pode terminar exatamente no fim do intervalo", () => {
    expect(horas(horariosLivres({ ...base, duracaoMin: 60 }))).toContain("11:00");
  });

  test("pula horário ocupado e respeita bloqueio", () => {
    const ocupados = [
      { inicio: sp("2026-12-07T14:00:00"), fim: sp("2026-12-07T14:30:00") },
      { inicio: sp("2026-12-07T16:00:00"), fim: sp("2026-12-07T17:00:00") },
    ];
    const h30 = horas(horariosLivres({ ...base, ocupados }));
    expect(h30).not.toContain("14:00");
    expect(h30).toContain("13:30");
    expect(h30).toContain("14:30");
    expect(h30).not.toContain("16:00");
    expect(h30).not.toContain("16:30");
    expect(h30).toContain("17:00");
    expect(horas(horariosLivres({ ...base, ocupados, duracaoMin: 60 }))).not.toContain("13:30");
  });

  test("respeita antecedência mínima", () => {
    const r = horariosLivres({ ...base, agora: sp("2026-12-07T09:40:00") });
    expect(horas(r)[0]).toBe("11:00");
  });

  test("não passa de diasAFrente nem volta ao passado", () => {
    expect(horariosLivres({ ...base, dia: "2027-01-07" })).toEqual([]);
    expect(horariosLivres({ ...base, dia: "2026-12-06" })).toEqual([]);
  });

  test("dia sem jornada não tem horários", () => {
    expect(horariosLivres({ ...base, dia: "2026-12-08" })).toEqual([]);
  });
});

describe("hojeNoFuso", () => {
  test("às 22h de SP ainda é o mesmo dia, mesmo já sendo amanhã em UTC", () => {
    expect(hojeNoFuso(new Date("2026-12-08T01:00:00Z"), FUSO)).toBe("2026-12-07");
  });
});
