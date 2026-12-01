import { expect, test } from "vitest";
import { agruparPorDia, diasDaSemana } from "@/lib/agrupar";

const FUSO = "America/Sao_Paulo";

test("agendamento às 23:30 de SP (02:30Z do dia seguinte) fica no dia certo de SP", () => {
  const g = agruparPorDia([{ id: "a", inicio: "2026-12-08T02:30:00Z" }], FUSO);
  expect([...g.keys()]).toEqual(["2026-12-07"]);
});

test("mantém a ordem por horário dentro do dia", () => {
  const g = agruparPorDia(
    [
      { id: "b", inicio: "2026-12-07T15:00:00Z" },
      { id: "a", inicio: "2026-12-07T12:00:00Z" },
    ],
    FUSO,
  );
  expect(g.get("2026-12-07")!.map((x) => x.id)).toEqual(["a", "b"]);
});

test("diasDaSemana começa na segunda e tem 7 dias", () => {
  expect(diasDaSemana("2026-12-09")).toEqual(["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"]);
});

test("diasDaSemana de um domingo volta para a segunda anterior", () => {
  expect(diasDaSemana("2026-12-13")[0]).toBe("2026-12-07");
});
