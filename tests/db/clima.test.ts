import { afterAll, afterEach, beforeEach, describe, expect, test } from "vitest";
import { razaoContraste } from "@/lib/clima/contraste";
import { entenderClima } from "@/lib/clima/entender";
import type { Tema } from "@/lib/clima/tipos";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { sql } from "./helpers";

const db = criarClienteAdmin();
const temaIA = (nome: string): Tema => ({
  nome,
  cores: { fundo: "#ffffff", texto: "#eeeeee", principal: "#aa3300", apoio: "#eeeeee", destaque: "#ffcc00" },
  fontes: { titulo: "Fraunces", texto: "Nunito" },
});

function iaFalsa(devolve: "tema" | "nada" = "tema") {
  const chamadas: string[] = [];
  const ia = async (texto: string) => {
    chamadas.push(texto);
    return devolve === "tema" ? { ...temaIA(texto), cores: { ...temaIA(texto).cores, texto: "#111111" } } : null;
  };
  return { ia, chamadas };
}

beforeEach(async () => {
  await sql`delete from clima_cache where chave like 'teste %'`;
  await sql`delete from limites where chave = 'clima-ia:global'`;
});
afterEach(() => {
  delete process.env.SOMENTE_LEITURA;
});
afterAll(async () => {
  await sql`delete from clima_cache where chave like 'teste %'`;
  await sql.end();
});

describe("entenderClima", () => {
  test("palavra da lista não chama a IA", async () => {
    const f = iaFalsa();
    const r = await entenderClima(db, "barbearia clássica", { ia: f.ia });
    expect(r.origem).toBe("lista");
    expect(f.chamadas).toHaveLength(0);
  });

  test("fora da lista chama a IA uma vez; a segunda vem do cache", async () => {
    const f = iaFalsa();
    const a = await entenderClima(db, "teste castelo medieval encantado", { ia: f.ia });
    const b = await entenderClima(db, "TESTE Castelo Medieval Encantado", { ia: f.ia });
    expect([a.origem, b.origem]).toEqual(["ia", "cache"]);
    expect(f.chamadas).toHaveLength(1);
  });

  test("IA fora do ar cai no padrão com aviso", async () => {
    const r = await entenderClima(db, "teste xyzzy", { ia: iaFalsa("nada").ia });
    expect(r.origem).toBe("padrao");
    expect(r.aviso).toBe("Não entendi esse clima agora. Tente uma das sugestões.");
    expect(razaoContraste(r.tema.cores.texto, r.tema.cores.fundo)).toBeGreaterThanOrEqual(4.5);
  });

  test("modo trava não chama a IA", async () => {
    process.env.SOMENTE_LEITURA = "1";
    const f = iaFalsa();
    const r = await entenderClima(db, "teste algo inédito", { ia: f.ia });
    expect(f.chamadas).toHaveLength(0);
    expect(r.origem).toBe("padrao");
  });

  test("teto diário atingido não chama a IA", async () => {
    await sql`insert into limites (chave, contagem, expira_em) values ('clima-ia:global', 500, now() + interval '1 hour')`;
    const f = iaFalsa();
    const r = await entenderClima(db, "teste outro inédito", { ia: f.ia });
    expect(f.chamadas).toHaveLength(0);
    expect(r.origem).toBe("padrao");
  });
});
