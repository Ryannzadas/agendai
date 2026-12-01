import { expect, test } from "vitest";
import { agendarEsquema, cancelarEsquema } from "@/lib/esquemas";

const valido = {
  slug: "barbearia-exemplo",
  servicoId: "7b3c1c2e-0f5e-4c1a-9d1e-0a9b8c7d6e5f",
  membroId: "qualquer",
  inicio: "2026-12-07T12:00:00.000Z",
  nome: "João",
  telefone: "(81) 98677-0000",
};

test("agendarEsquema aceita dados válidos", () => {
  expect(agendarEsquema.safeParse(valido).success).toBe(true);
});

test("agendarEsquema recusa nome de 1 letra e membro que não é uuid", () => {
  expect(agendarEsquema.safeParse({ ...valido, nome: "J" }).success).toBe(false);
  expect(agendarEsquema.safeParse({ ...valido, membroId: "fulano" }).success).toBe(false);
});

test("cancelarEsquema exige token de 43 caracteres", () => {
  expect(cancelarEsquema.safeParse({ token: "a".repeat(43) }).success).toBe(true);
  expect(cancelarEsquema.safeParse({ token: "curto" }).success).toBe(false);
});
