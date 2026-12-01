import { afterAll, expect, test } from "vitest";
import { sql } from "./helpers";

afterAll(() => sql.end());

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const id = "00000000-0000-0000-0000-000000000000";
test.each([
  ["eh_dono", { estab: id }],
  ["eh_membro", { estab: id }],
  ["eh_o_membro", { membro: id }],
  ["dono_do_membro", { membro: id }],
  ["estab_ativo", { estab: id }],
  ["pasta_do_membro", { nome: "estab/x" }],
  ["bater_limite", { p_chave: "x", p_max: 1, p_janela_seg: 1 }],
] as const)(
  "a função %s não é chamável pela API pública",
  async (fn, args) => {
    const r = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: anon, "content-type": "application/json" }, body: JSON.stringify(args) });
    expect(r.status).not.toBe(200);
    expect([401, 403, 404]).toContain(r.status);
  },
);

test("btree_gist fora do schema public", async () => {
  const [e] = await sql`select n.nspname from pg_extension x join pg_namespace n on n.oid = x.extnamespace where x.extname = 'btree_gist'`;
  expect(e.nspname).not.toBe("public");
});
