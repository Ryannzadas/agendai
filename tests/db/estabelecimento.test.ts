import { afterAll, beforeEach, describe, expect, test } from "vitest";
import {
  aceitarConvite,
  arquivarServico,
  criarConvite,
  criarEstabelecimento,
  removerMembro,
  salvarEstabelecimento,
  salvarServico,
} from "@/lib/nucleo/estabelecimentos";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarUsuario, limpar, sql } from "./helpers";

const db = criarClienteAdmin();
const usuario = (id: string, emailConfirmado = true) => ({ id, email: `${id}@teste.agendai`, emailConfirmado });
const slug = () => `teste-${Math.random().toString(36).slice(2, 9)}`;

beforeEach(async () => {
  await limpar();
  await sql`delete from limites where chave like 'convite:%' or chave like 'criar-estabelecimento:%'`;
});
afterAll(async () => {
  await limpar();
  await sql.end();
});

async function novoEstabelecimento(atendo = true) {
  const dono = usuario(await criarUsuario());
  const r = await criarEstabelecimento(db, dono, { nome: "Barbearia Teste", slug: slug(), atendo });
  if (!("id" in r)) throw new Error(r.erro);
  return { dono, id: r.id };
}

describe("criarEstabelecimento", () => {
  test("cria o estabelecimento e o dono como membro", async () => {
    const { dono, id } = await novoEstabelecimento(true);
    const [m] = await sql`select papel, atende from membros where estabelecimento_id = ${id} and usuario_id = ${dono.id}`;
    expect(m).toMatchObject({ papel: "dono", atende: true });
  });

  test("exige e-mail confirmado", async () => {
    const r = await criarEstabelecimento(db, usuario(await criarUsuario(), false), { nome: "X Barbearia", slug: slug(), atendo: true });
    expect(r).toEqual({ erro: expect.stringMatching(/confirme seu e-mail/i) });
  });

  test("link repetido dá mensagem clara", async () => {
    const s = slug();
    await criarEstabelecimento(db, usuario(await criarUsuario()), { nome: "Primeira", slug: s, atendo: true });
    const r = await criarEstabelecimento(db, usuario(await criarUsuario()), { nome: "Segunda", slug: s, atendo: true });
    expect(r).toEqual({ erro: "Esse link já está em uso. Escolha outro." });
  });

  test("a mesma conta cria no máximo 5 estabelecimentos por dia", async () => {
    const dono = usuario(await criarUsuario());
    await sql`delete from limites where chave = ${`criar-estabelecimento:${dono.id}`}`;
    const r = [];
    for (let i = 0; i < 6; i++) r.push(await criarEstabelecimento(db, dono, { nome: `Loja ${i}`, slug: slug(), atendo: true }));
    expect(r.slice(0, 5).every((x) => "id" in x)).toBe(true);
    expect(r[5]).toEqual({ erro: "Você criou muitos estabelecimentos hoje. Tente de novo amanhã." });
  });

  test("link reservado é recusado", async () => {
    const r = await criarEstabelecimento(db, usuario(await criarUsuario()), { nome: "Painel", slug: "admin", atendo: true });
    expect("erro" in r && r.erro).toMatch(/reservado/);
  });
});

describe("salvarEstabelecimento", () => {
  test("dono salva cor, aviso e whatsapp normalizado", async () => {
    const { dono, id } = await novoEstabelecimento();
    const r = await salvarEstabelecimento(db, dono, id, { cor: "#1d4ed8", aviso: "Chegue cedo.", whatsapp: "(81) 98677-0000" });
    expect(r).toEqual({ ok: true });
    const [e] = await sql`select cor, aviso, whatsapp from estabelecimentos where id = ${id}`;
    expect(e).toEqual({ cor: "#1d4ed8", aviso: "Chegue cedo.", whatsapp: "5581986770000" });
  });

  test("quem não é dono não salva", async () => {
    const { id } = await novoEstabelecimento();
    const r = await salvarEstabelecimento(db, usuario(await criarUsuario()), id, { cor: "#000000" });
    expect(r).toEqual({ erro: "Só o dono pode fazer isso." });
  });

  test("cor inválida é recusada", async () => {
    const { dono, id } = await novoEstabelecimento();
    expect(await salvarEstabelecimento(db, dono, id, { cor: "vermelho" })).toHaveProperty("erro");
  });
});

describe("serviços", () => {
  test("dono cria serviço ligado a profissionais e arquiva", async () => {
    const { dono, id } = await novoEstabelecimento();
    const [m] = await sql`select id from membros where estabelecimento_id = ${id}`;
    const r = await salvarServico(db, dono, id, { nome: "Corte", precoCentavos: 3000, duracaoMin: 30, profissionais: [m.id] });
    if (!("id" in r)) throw new Error(r.erro);
    const ligacoes = await sql`select membro_id from servico_profissional where servico_id = ${r.id}`;
    expect(ligacoes.map((x) => x.membro_id)).toEqual([m.id]);
    expect(await arquivarServico(db, dono, r.id)).toEqual({ ok: true });
    const [s] = await sql`select ativo from servicos where id = ${r.id}`;
    expect(s.ativo).toBe(false);
  });

  test("duração fora de 5 a 480 minutos é recusada", async () => {
    const { dono, id } = await novoEstabelecimento();
    expect(await salvarServico(db, dono, id, { nome: "Corte", precoCentavos: 3000, duracaoMin: 2, profissionais: [] })).toHaveProperty("erro");
  });

  test("profissional de outro estabelecimento não entra no serviço", async () => {
    const a = await novoEstabelecimento();
    const b = await novoEstabelecimento();
    const [mb] = await sql`select id from membros where estabelecimento_id = ${b.id}`;
    const r = await salvarServico(db, a.dono, a.id, { nome: "Corte", precoCentavos: 3000, duracaoMin: 30, profissionais: [mb.id] });
    expect(r).toHaveProperty("erro");
  });
});

describe("convites", () => {
  test("aceitar convite cria membro profissional", async () => {
    const { dono, id } = await novoEstabelecimento();
    const c = await criarConvite(db, dono, id);
    if (!("token" in c)) throw new Error(c.erro);
    const novo = usuario(await criarUsuario());
    expect(await aceitarConvite(db, novo, c.token)).toEqual({ ok: true, estabelecimentoId: id });
    const [m] = await sql`select papel from membros where estabelecimento_id = ${id} and usuario_id = ${novo.id}`;
    expect(m.papel).toBe("profissional");
  });

  test("convite já usado é recusado", async () => {
    const { dono, id } = await novoEstabelecimento();
    const c = await criarConvite(db, dono, id);
    if (!("token" in c)) throw new Error(c.erro);
    await aceitarConvite(db, usuario(await criarUsuario()), c.token);
    expect(await aceitarConvite(db, usuario(await criarUsuario()), c.token)).toEqual({ erro: "Esse convite já foi usado. Peça outro ao dono." });
  });

  test("convite expirado é recusado", async () => {
    const { dono, id } = await novoEstabelecimento();
    const c = await criarConvite(db, dono, id);
    if (!("token" in c)) throw new Error(c.erro);
    await sql`update convites set expira_em = now() - interval '1 minute' where estabelecimento_id = ${id}`;
    expect(await aceitarConvite(db, usuario(await criarUsuario()), c.token)).toEqual({ erro: "Esse convite expirou. Peça outro ao dono." });
  });

  test("quem não é dono não cria convite", async () => {
    const { id } = await novoEstabelecimento();
    expect(await criarConvite(db, usuario(await criarUsuario()), id)).toEqual({ erro: "Só o dono pode fazer isso." });
  });
});

describe("removerMembro", () => {
  test("dono não remove a si mesmo", async () => {
    const { dono, id } = await novoEstabelecimento();
    const [m] = await sql`select id from membros where estabelecimento_id = ${id}`;
    expect(await removerMembro(db, dono, m.id)).toEqual({ erro: "Você não pode remover a si mesmo." });
  });

  test("dono remove profissional (fica inativo)", async () => {
    const { dono, id } = await novoEstabelecimento();
    const c = await criarConvite(db, dono, id);
    if (!("token" in c)) throw new Error(c.erro);
    const prof = usuario(await criarUsuario());
    await aceitarConvite(db, prof, c.token);
    const [m] = await sql`select id from membros where usuario_id = ${prof.id}`;
    expect(await removerMembro(db, dono, m.id)).toEqual({ ok: true });
    const [depois] = await sql`select ativo from membros where id = ${m.id}`;
    expect(depois.ativo).toBe(false);
  });
});
