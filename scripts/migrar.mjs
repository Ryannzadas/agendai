// Aplica as migrações de supabase/migrations em ordem, uma vez cada.
// Uso: node --env-file=.env.local scripts/migrar.mjs [VARIAVEL_DA_URL]   (padrão: SUPABASE_DB_URL_TEST)
import { readdir, readFile } from "node:fs/promises";
import postgres from "postgres";

const variavel = process.argv[2] ?? "SUPABASE_DB_URL_TEST";
const url = process.env[variavel];
if (!url) throw new Error(`Defina ${variavel}.`);
const sql = postgres(url, { prepare: false, max: 1, onnotice: () => {} });

await sql`create schema if not exists interno`;
await sql`create table if not exists interno.migracoes (nome text primary key, aplicada_em timestamptz not null default now())`;
const feitas = new Set((await sql`select nome from interno.migracoes`).map((r) => r.nome));
const dir = new URL("../supabase/migrations/", import.meta.url);
for (const nome of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
  if (feitas.has(nome)) continue;
  const texto = await readFile(new URL(nome, dir), "utf8");
  await sql.begin(async (tx) => {
    await tx.unsafe(texto);
    await tx`insert into interno.migracoes (nome) values (${nome})`;
  });
  console.log("aplicada:", nome);
}
await sql.end();
