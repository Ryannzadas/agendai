import { afterAll, afterEach, beforeEach, describe, expect, test } from "vitest";
import { acaoAdmin, conferirAdmin, gerarBackup, resumoAdmin } from "@/lib/admin";
import { carregarVitrine } from "@/lib/agenda";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { agendar, criarCenario, limpar, sql } from "./helpers";

const db = criarClienteAdmin();
const admin = { id: "00000000-0000-0000-0000-0000000000a1", email: "chefe@teste.agendai", emailConfirmado: true };
const intruso = { id: "00000000-0000-0000-0000-0000000000b2", email: "intruso@teste.agendai", emailConfirmado: true };

beforeEach(async () => {
  await limpar();
  await sql`delete from admin_tentativas where email like '%@teste.agendai'`;
  await sql`delete from admin_registro where quem like '%@teste.agendai'`;
  process.env.ADMIN_EMAILS = "chefe@teste.agendai";
});
afterEach(() => {
  delete process.env.ADMIN_EMAILS;
});
afterAll(async () => {
  await limpar();
  await sql`delete from admin_tentativas where email like '%@teste.agendai'`;
  await sql`delete from admin_registro where quem like '%@teste.agendai'`;
  await sql.end();
});

describe("conferirAdmin", () => {
  test("quem não é admin é barrado e a tentativa fica registrada", async () => {
    expect(await conferirAdmin(db, intruso, "1.2.3.4")).toBe(false);
    const linhas = await sql`select email, ip from admin_tentativas where email = 'intruso@teste.agendai'`;
    expect(linhas).toEqual([{ email: "intruso@teste.agendai", ip: "1.2.3.4" }]);
  });

  test("sem login também é barrado e registrado", async () => {
    expect(await conferirAdmin(db, null, "5.6.7.8")).toBe(false);
    const [l] = await sql`select uid from admin_tentativas where ip = '5.6.7.8' order by id desc limit 1`;
    expect(l.uid).toBeNull();
    await sql`delete from admin_tentativas where ip = '5.6.7.8'`;
  });

  test("admin passa", async () => {
    expect(await conferirAdmin(db, admin, "1.1.1.1")).toBe(true);
  });
});

describe("gerarBackup", () => {
  test("traz agendamentos e não traz os contadores de limite", async () => {
    const c = await criarCenario();
    await agendar(c, "2026-12-07T10:00:00-03:00", "2026-12-07T10:30:00-03:00");
    const b = await gerarBackup(db);
    expect(b.tabelas.agendamentos.some((a) => (a as { estabelecimento_id: string }).estabelecimento_id === c.estabelecimentoId)).toBe(true);
    expect(b.tabelas).not.toHaveProperty("limites");
    expect(b.geradoEm).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});

describe("acaoAdmin", () => {
  test("desativar tira da vitrine e grava no registro", async () => {
    const c = await criarCenario();
    const [{ slug }] = await sql`select slug from estabelecimentos where id = ${c.estabelecimentoId}`;
    expect(await acaoAdmin(db, admin, { acao: "desativar-estabelecimento", id: c.estabelecimentoId })).toEqual({ ok: true });
    expect(await carregarVitrine(db, slug)).toBeNull();
    const [r] = await sql`select acao, detalhes from admin_registro where quem = 'chefe@teste.agendai' order by id desc limit 1`;
    expect(r).toEqual({ acao: "desativar-estabelecimento", detalhes: { id: c.estabelecimentoId } });
  });

  test("ação desconhecida é recusada", async () => {
    expect(await acaoAdmin(db, admin, { acao: "apagar-tudo", id: "x" } as never)).toHaveProperty("erro");
  });
});

describe("resumoAdmin", () => {
  test("traz números, tentativas, registro e o estado da trava", async () => {
    await conferirAdmin(db, intruso, "9.9.9.9");
    const r = await resumoAdmin(db);
    expect(r.tentativas.some((t) => t.email === "intruso@teste.agendai")).toBe(true);
    expect(typeof r.numeros.estabelecimentos).toBe("number");
    expect(r.travado).toBe(false);
  });
});
