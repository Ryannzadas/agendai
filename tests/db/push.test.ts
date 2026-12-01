import { afterAll, beforeEach, describe, expect, test } from "vitest";
import { avisarEquipe, type Enviar } from "@/lib/push";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarCenario, criarMembro, limpar, sql } from "./helpers";

const db = criarClienteAdmin();

async function inscrever(membroId: string, endpoint: string) {
  await sql`insert into push_inscricoes (membro_id, endpoint, p256dh, auth) values (${membroId}, ${endpoint}, 'chave', 'segredo')`;
}

function falso(respostas: Record<string, number | "erro"> = {}) {
  const enviados: { endpoint: string; corpo: { titulo: string; corpo: string; url: string } }[] = [];
  const enviar: Enviar = async (inscricao, carga) => {
    const r = respostas[inscricao.endpoint];
    if (r === "erro") throw new Error("rede caiu");
    if (r) throw Object.assign(new Error("push recusado"), { statusCode: r });
    enviados.push({ endpoint: inscricao.endpoint, corpo: JSON.parse(carga) });
  };
  return { enviar, enviados };
}

const aviso = (c: { estabelecimentoId: string }, membroId: string) => ({
  tipo: "novo" as const,
  membroId,
  estabelecimentoId: c.estabelecimentoId,
  cliente: "João",
  servico: "Corte",
  inicio: "2026-12-07T13:00:00.000Z",
});

beforeEach(limpar);
afterAll(async () => {
  await limpar();
  await sql.end();
});

describe("avisarEquipe", () => {
  test("avisa o profissional e o dono, com texto e link para o dia", async () => {
    const c = await criarCenario();
    const p = await criarMembro(c.estabelecimentoId);
    await inscrever(p.membroId, "https://push.test/prof");
    await inscrever(c.membroId, "https://push.test/dono");
    const f = falso();
    await avisarEquipe(aviso(c, p.membroId), { db, enviar: f.enviar });
    expect(f.enviados.map((e) => e.endpoint).sort()).toEqual(["https://push.test/dono", "https://push.test/prof"]);
    expect(f.enviados[0].corpo).toEqual({
      titulo: "Novo agendamento",
      corpo: "João · Corte · 07/12 às 10:00",
      url: `/painel/${c.estabelecimentoId}/agenda?dia=2026-12-07`,
    });
  });

  test("dono com avisos da equipe desligados não recebe os dos outros", async () => {
    const c = await criarCenario();
    const p = await criarMembro(c.estabelecimentoId);
    await sql`update membros set avisos_equipe = false where id = ${c.membroId}`;
    await inscrever(p.membroId, "https://push.test/prof");
    await inscrever(c.membroId, "https://push.test/dono");
    const f = falso();
    await avisarEquipe(aviso(c, p.membroId), { db, enviar: f.enviar });
    expect(f.enviados.map((e) => e.endpoint)).toEqual(["https://push.test/prof"]);
  });

  test("o dono recebe os próprios agendamentos mesmo com avisos da equipe desligados", async () => {
    const c = await criarCenario();
    await sql`update membros set avisos_equipe = false where id = ${c.membroId}`;
    await inscrever(c.membroId, "https://push.test/dono");
    const f = falso();
    await avisarEquipe(aviso(c, c.membroId), { db, enviar: f.enviar });
    expect(f.enviados).toHaveLength(1);
  });

  test("inscrição que responde 410 é apagada", async () => {
    const c = await criarCenario();
    await inscrever(c.membroId, "https://push.test/velha");
    await avisarEquipe(aviso(c, c.membroId), { db, enviar: falso({ "https://push.test/velha": 410 }).enviar });
    const [{ n }] = await sql`select count(*)::int as n from push_inscricoes where endpoint = 'https://push.test/velha'`;
    expect(n).toBe(0);
  });

  test("erro de rede não derruba quem chamou", async () => {
    const c = await criarCenario();
    await inscrever(c.membroId, "https://push.test/x");
    await expect(avisarEquipe(aviso(c, c.membroId), { db, enviar: falso({ "https://push.test/x": "erro" }).enviar })).resolves.toBeUndefined();
  });

  test("cancelamento usa o título certo", async () => {
    const c = await criarCenario();
    await inscrever(c.membroId, "https://push.test/d");
    const f = falso();
    await avisarEquipe({ ...aviso(c, c.membroId), tipo: "cancelado" }, { db, enviar: f.enviar });
    expect(f.enviados[0].corpo.titulo).toBe("Agendamento cancelado");
  });
});
