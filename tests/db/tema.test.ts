import { afterAll, afterEach, beforeEach, describe, expect, test } from "vitest";
import { razaoContraste } from "@/lib/clima/contraste";
import { CLIMAS } from "@/lib/clima/lista";
import { aplicarTema, gerarTema } from "@/lib/nucleo/tema";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarCenario, criarMembro, limpar, sql } from "./helpers";

const db = criarClienteAdmin();
const u = (id: string) => ({ id, email: `${id}@teste.agendai`, emailConfirmado: true });

beforeEach(async () => {
  await limpar();
  await sql`delete from limites where chave like 'clima:%'`;
});
afterEach(() => {
  delete process.env.SOMENTE_LEITURA;
});
afterAll(async () => {
  await limpar();
  await sql.end();
});

describe("gerarTema", () => {
  test("dono gera pelo texto", async () => {
    const c = await criarCenario();
    const r = await gerarTema(db, u(c.donoId), c.estabelecimentoId, { texto: "barbearia clássica" });
    expect(r).toMatchObject({ tema: { nome: "Barbearia clássica" } });
  });

  test("profissional não gera", async () => {
    const c = await criarCenario();
    const p = await criarMembro(c.estabelecimentoId);
    expect(await gerarTema(db, u(p.usuarioId), c.estabelecimentoId, { texto: "salão" })).toEqual({ erro: "Só o dono pode fazer isso." });
  });

  test("texto vazio ou com 121 caracteres é recusado", async () => {
    const c = await criarCenario();
    expect(await gerarTema(db, u(c.donoId), c.estabelecimentoId, { texto: "  " })).toHaveProperty("erro");
    expect(await gerarTema(db, u(c.donoId), c.estabelecimentoId, { texto: "a".repeat(121) })).toHaveProperty("erro");
  });

  test("variar e escurecer devolvem temas legíveis", async () => {
    const c = await criarCenario();
    const base = CLIMAS[0].tema;
    const v = await gerarTema(db, u(c.donoId), c.estabelecimentoId, { variarDe: base, semente: 3 });
    const e = await gerarTema(db, u(c.donoId), c.estabelecimentoId, { escurecerDe: base });
    for (const r of [v, e]) {
      if (!("tema" in r)) throw new Error(r.erro);
      expect(razaoContraste(r.tema.cores.texto, r.tema.cores.fundo)).toBeGreaterThanOrEqual(4.5);
    }
  });

  test("a 31ª geração na mesma hora é barrada", async () => {
    const c = await criarCenario();
    const rs = [];
    for (let i = 0; i < 31; i++) rs.push(await gerarTema(db, u(c.donoId), c.estabelecimentoId, { variarDe: CLIMAS[0].tema, semente: i }));
    expect(rs.slice(0, 30).every((r) => "tema" in r)).toBe(true);
    expect(rs[30]).toEqual({ erro: "Muitas tentativas em pouco tempo. Espere um pouco." });
  });
});

describe("aplicarTema", () => {
  test("salva corrigido e atualiza a cor principal", async () => {
    const c = await criarCenario();
    const ruim = { ...CLIMAS[0].tema, cores: { ...CLIMAS[0].tema.cores, texto: "#eeeeee", fundo: "#ffffff" } };
    expect(await aplicarTema(db, u(c.donoId), c.estabelecimentoId, ruim)).toEqual({ ok: true });
    const [e] = await sql`select tema, cor from estabelecimentos where id = ${c.estabelecimentoId}`;
    expect(razaoContraste(e.tema.cores.texto, e.tema.cores.fundo)).toBeGreaterThanOrEqual(4.5);
    expect(e.cor).toBe(ruim.cores.principal);
  });

  test("null volta ao padrão", async () => {
    const c = await criarCenario();
    await aplicarTema(db, u(c.donoId), c.estabelecimentoId, CLIMAS[1].tema);
    expect(await aplicarTema(db, u(c.donoId), c.estabelecimentoId, null)).toEqual({ ok: true });
    const [e] = await sql`select tema, cor from estabelecimentos where id = ${c.estabelecimentoId}`;
    expect(e).toEqual({ tema: null, cor: "#ff5a1f" });
  });

  test("tema inválido é recusado", async () => {
    const c = await criarCenario();
    const r = await aplicarTema(db, u(c.donoId), c.estabelecimentoId, { ...CLIMAS[0].tema, fontes: { titulo: "Comic Sans", texto: "Nunito" } });
    expect(r).toHaveProperty("erro");
  });

  test("modo trava bloqueia", async () => {
    const c = await criarCenario();
    process.env.SOMENTE_LEITURA = "1";
    expect(await aplicarTema(db, u(c.donoId), c.estabelecimentoId, CLIMAS[0].tema)).toHaveProperty("erro");
  });
});
