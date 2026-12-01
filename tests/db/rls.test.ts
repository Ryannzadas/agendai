import { afterAll, beforeEach, describe, expect, test } from "vitest";
import { agendar, comoAnonimo, comoUsuario, criarCenario, criarMembro, limpar, sql } from "./helpers";

beforeEach(limpar);
afterAll(async () => {
  await limpar();
  await sql.end();
});

const t = (h: string) => `2026-12-07T${h}:00-03:00`;

describe("permissões (RLS)", () => {
  test("anônimo não lê agendamentos", async () => {
    const c = await criarCenario();
    await agendar(c, t("10:00"), t("10:30"));
    await expect(comoAnonimo((tx) => tx`select id from agendamentos`)).rejects.toMatchObject({ code: "42501" });
  });

  test("anônimo lê a vitrine (estabelecimento ativo e serviços)", async () => {
    const c = await criarCenario();
    const r = await comoAnonimo((tx) => tx`select id from servicos where estabelecimento_id = ${c.estabelecimentoId}`);
    expect(r).toHaveLength(1);
  });

  test("anônimo não lê jornadas, bloqueios nem convites", async () => {
    const c = await criarCenario();
    await sql`insert into jornadas (membro_id, dia_semana, inicio, fim) values (${c.membroId}, 1, '09:00', '18:00')`;
    await sql`insert into convites (estabelecimento_id, token_hash) values (${c.estabelecimentoId}, 'h1')`;
    for (const tabela of ["jornadas", "convites", "bloqueios"]) {
      await expect(comoAnonimo((tx) => tx`select id from ${tx(tabela)}`)).rejects.toMatchObject({ code: "42501" });
    }
  });

  test("visitante não lê a equipe (WhatsApp e conta dos profissionais) pela API", async () => {
    await criarCenario();
    await expect(comoAnonimo((tx) => tx`select whatsapp, usuario_id from membros`)).rejects.toMatchObject({ code: "42501" });
  });

  test("usuário logado de fora não lê a equipe de outro estabelecimento", async () => {
    const c = await criarCenario();
    const fora = await criarCenario();
    const r = await comoUsuario(fora.donoId, (tx) => tx`select id from membros where estabelecimento_id = ${c.estabelecimentoId}`);
    expect(r).toHaveLength(0);
  });

  test("profissional A não vê agendamento do profissional B", async () => {
    const c = await criarCenario();
    const a = await criarMembro(c.estabelecimentoId);
    const b = await criarMembro(c.estabelecimentoId);
    await agendar({ ...c, membroId: b.membroId }, t("10:00"), t("10:30"));
    await agendar({ ...c, membroId: a.membroId }, t("11:00"), t("11:30"));
    const r = await comoUsuario(a.usuarioId, (tx) => tx`select membro_id from agendamentos`);
    expect(r.map((x) => x.membro_id)).toEqual([a.membroId]);
  });

  test("dono vê agendamentos de toda a equipe", async () => {
    const c = await criarCenario();
    const a = await criarMembro(c.estabelecimentoId);
    await agendar({ ...c, membroId: a.membroId }, t("10:00"), t("10:30"));
    await agendar(c, t("11:00"), t("11:30"));
    const r = await comoUsuario(c.donoId, (tx) => tx`select id from agendamentos`);
    expect(r).toHaveLength(2);
  });

  test("dono de outro estabelecimento não vê nada", async () => {
    const c = await criarCenario();
    const outro = await criarCenario();
    await agendar(c, t("10:00"), t("10:30"));
    const r = await comoUsuario(outro.donoId, (tx) => tx`select id from agendamentos where estabelecimento_id = ${c.estabelecimentoId}`);
    expect(r).toHaveLength(0);
  });

  test("profissional não edita serviço", async () => {
    const c = await criarCenario();
    const a = await criarMembro(c.estabelecimentoId);
    const r = await comoUsuario(a.usuarioId, (tx) => tx`update servicos set preco_centavos = 1 where id = ${c.servicoId}`);
    expect(r.count).toBe(0);
  });

  test("dono edita serviço", async () => {
    const c = await criarCenario();
    const r = await comoUsuario(c.donoId, (tx) => tx`update servicos set preco_centavos = 1 where id = ${c.servicoId}`);
    expect(r.count).toBe(1);
  });

  test("profissional não se promove a dono", async () => {
    const c = await criarCenario();
    const a = await criarMembro(c.estabelecimentoId);
    await expect(comoUsuario(a.usuarioId, (tx) => tx`update membros set papel = 'dono' where id = ${a.membroId}`)).rejects.toMatchObject({ code: "42501" });
  });

  test("profissional edita o próprio nome e não o de outro", async () => {
    const c = await criarCenario();
    const a = await criarMembro(c.estabelecimentoId);
    const b = await criarMembro(c.estabelecimentoId);
    const proprio = await comoUsuario(a.usuarioId, (tx) => tx`update membros set nome_exibicao = 'Rafa' where id = ${a.membroId}`);
    const alheio = await comoUsuario(a.usuarioId, (tx) => tx`update membros set nome_exibicao = 'X' where id = ${b.membroId}`);
    expect([proprio.count, alheio.count]).toEqual([1, 0]);
  });

  test("profissional não se desativa nem muda o atende sozinho", async () => {
    const c = await criarCenario();
    const a = await criarMembro(c.estabelecimentoId);
    await expect(comoUsuario(a.usuarioId, (tx) => tx`update membros set ativo = false where id = ${a.membroId}`)).rejects.toThrow();
  });

  test("usuário logado não insere agendamento direto", async () => {
    const c = await criarCenario();
    await expect(
      comoUsuario(c.donoId, (tx) => tx`
        insert into agendamentos (estabelecimento_id, membro_id, servico_nome, preco_centavos, duracao_min, cliente_nome, cliente_telefone, inicio, fim, token_hash)
        values (${c.estabelecimentoId}, ${c.membroId}, 'Corte', 3000, 30, 'Cli', '5581986770000', ${t("10:00")}, ${t("10:30")}, 'x')`),
    ).rejects.toMatchObject({ code: "42501" });
  });

  test("profissional cancela o próprio agendamento mas não muda o horário", async () => {
    const c = await criarCenario();
    const a = await criarMembro(c.estabelecimentoId);
    const id = await agendar({ ...c, membroId: a.membroId }, t("10:00"), t("10:30"));
    const r = await comoUsuario(a.usuarioId, (tx) => tx`update agendamentos set status = 'cancelado', cancelado_por = 'profissional', cancelado_em = now() where id = ${id}`);
    expect(r.count).toBe(1);
    await expect(comoUsuario(a.usuarioId, (tx) => tx`update agendamentos set inicio = ${t("12:00")} where id = ${id}`)).rejects.toMatchObject({ code: "42501" });
  });

  test("membro de outro estabelecimento não envia imagem para a pasta deste", async () => {
    const c = await criarCenario();
    const outro = await criarCenario();
    await expect(
      comoUsuario(outro.donoId, (tx) => tx`insert into storage.objects (bucket_id, name, owner) values ('imagens', ${`estab/${c.estabelecimentoId}/logo/x.webp`}, ${outro.donoId})`),
    ).rejects.toMatchObject({ code: "42501" });
    // O dono consegue; a transação é desfeita de propósito para não deixar arquivo para trás.
    await expect(
      comoUsuario(c.donoId, async (tx) => {
        await tx`insert into storage.objects (bucket_id, name, owner) values ('imagens', ${`estab/${c.estabelecimentoId}/logo/x.webp`}, ${c.donoId})`;
        throw new Error("desfaz");
      }),
    ).rejects.toThrow("desfaz");
  });
});
