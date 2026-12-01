import { afterAll, beforeEach, expect, test } from "vitest";
import { GET } from "@/app/api/cron/demo/route";
import { agendar, criarCenario, limpar, sql } from "./helpers";

beforeEach(limpar);
afterAll(async () => {
  await limpar();
  await sql.end();
});

const t = (h: string) => `2026-12-07T${h}:00-03:00`;
const pedido = (auth?: string) => new Request("http://x/api/cron/demo", { headers: auth ? { authorization: auth } : {} });

test("sem o segredo → 401", async () => {
  expect((await GET(pedido())).status).toBe(401);
  expect((await GET(pedido("Bearer errado"))).status).toBe(401);
});

test("com o segredo apaga só os agendamentos de demonstração", async () => {
  const demo = await criarCenario();
  const real = await criarCenario();
  await sql`update estabelecimentos set demo = true where id = ${demo.estabelecimentoId}`;
  await agendar(demo, t("10:00"), t("10:30"));
  await agendar(real, t("10:00"), t("10:30"));
  const r = await GET(pedido(`Bearer ${process.env.CRON_SECRET}`));
  expect(r.status).toBe(200);
  const [{ d }] = await sql`select count(*)::int as d from agendamentos where estabelecimento_id = ${demo.estabelecimentoId}`;
  const [{ n }] = await sql`select count(*)::int as n from agendamentos where estabelecimento_id = ${real.estabelecimentoId}`;
  expect([d, n]).toEqual([0, 1]);
});

test("aproveita para limpar contadores de limite vencidos", async () => {
  await sql`insert into limites (chave, contagem, expira_em) values ('teste:velho', 9, now() - interval '1 day') on conflict (chave) do update set expira_em = excluded.expira_em`;
  await GET(pedido(`Bearer ${process.env.CRON_SECRET}`));
  const r = await sql`select 1 from limites where chave = 'teste:velho'`;
  expect(r).toHaveLength(0);
});
