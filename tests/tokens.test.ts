import { expect, test } from "vitest";
import { gerarToken, hashToken } from "@/lib/tokens";

test("gerarToken tem 43 caracteres base64url", () => {
  expect(gerarToken()).toMatch(/^[A-Za-z0-9_-]{43}$/);
});

test("dois tokens são diferentes", () => {
  expect(gerarToken()).not.toBe(gerarToken());
});

test("hashToken é SHA-256 em hexadecimal", async () => {
  expect(await hashToken("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});
