import { afterAll, beforeEach, expect, test } from "vitest";
import { limitar } from "@/lib/seguranca";
import { sql } from "./helpers";

beforeEach(async () => {
  await sql`delete from limites where chave like 'teste:%'`;
});
afterAll(async () => {
  await sql`delete from limites where chave like 'teste:%'`;
  await sql.end();
});

test("bater_limite deixa passar até o máximo e barra depois", async () => {
  const r: boolean[] = [];
  for (let i = 0; i < 4; i++) r.push((await sql`select bater_limite('teste:a', 3, 60) as passou`)[0].passou);
  expect(r).toEqual([false, false, false, true]);
});

test("bater_limite recomeça a contagem quando a janela expira", async () => {
  for (let i = 0; i < 4; i++) await sql`select bater_limite('teste:b', 3, 60)`;
  await sql`update limites set expira_em = now() - interval '1 second' where chave = 'teste:b'`;
  expect((await sql`select bater_limite('teste:b', 3, 60) as passou`)[0].passou).toBe(false);
});

test("usuário logado não chama bater_limite nem lê limites", async () => {
  await expect(sql.begin(async (tx) => {
    await tx`set local role authenticated`;
    await tx`select bater_limite('teste:c', 3, 60)`;
  })).rejects.toMatchObject({ code: "42501" });
});

test("limitar devolve 429 depois do máximo", async () => {
  const respostas = [];
  for (let i = 0; i < 3; i++) respostas.push(await limitar("teste", "d", 2, 60));
  expect(respostas[0]).toBeNull();
  expect(respostas[1]).toBeNull();
  expect(respostas[2]?.status).toBe(429);
});
