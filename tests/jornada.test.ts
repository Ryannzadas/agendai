import { describe, expect, test } from "vitest";
import { validarJornadas } from "@/lib/nucleo/validacao";

describe("validarJornadas", () => {
  test("aceita manhã e tarde com almoço", () => {
    expect(
      validarJornadas([
        { diaSemana: 1, inicio: "09:00", fim: "12:00" },
        { diaSemana: 1, inicio: "13:00", fim: "18:00" },
      ]),
    ).toBeNull();
  });

  test("intervalos que se encostam são aceitos", () => {
    expect(
      validarJornadas([
        { diaSemana: 2, inicio: "09:00", fim: "12:00" },
        { diaSemana: 2, inicio: "12:00", fim: "14:00" },
      ]),
    ).toBeNull();
  });

  test("recusa intervalos sobrepostos no mesmo dia", () => {
    expect(
      validarJornadas([
        { diaSemana: 1, inicio: "09:00", fim: "12:00" },
        { diaSemana: 1, inicio: "11:00", fim: "14:00" },
      ]),
    ).toMatch(/se sobrepõem/);
  });

  test("o mesmo horário em dias diferentes é aceito", () => {
    expect(
      validarJornadas([
        { diaSemana: 1, inicio: "09:00", fim: "12:00" },
        { diaSemana: 3, inicio: "09:00", fim: "12:00" },
      ]),
    ).toBeNull();
  });

  test("recusa fim antes do início", () => {
    expect(validarJornadas([{ diaSemana: 1, inicio: "18:00", fim: "09:00" }])).toMatch(/termina antes/);
  });

  test("recusa hora em formato errado e dia inexistente", () => {
    expect(validarJornadas([{ diaSemana: 1, inicio: "9h", fim: "12:00" }])).not.toBeNull();
    expect(validarJornadas([{ diaSemana: 7, inicio: "09:00", fim: "12:00" }])).not.toBeNull();
  });
});
