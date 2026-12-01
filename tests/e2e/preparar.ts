import postgres from "postgres";

/** Monta (do zero) o estabelecimento "teste-e2e" no banco de desenvolvimento. */
export default async function preparar() {
  process.loadEnvFile(".env.local");
  const sql = postgres(process.env.SUPABASE_DB_URL_TEST!, { prepare: false, max: 1, onnotice: () => {} });
  try {
    await sql`delete from estabelecimentos where slug = 'teste-e2e'`;
    await sql`delete from auth.users where email = 'e2e@teste.agendai'`;
    await sql`delete from limites where chave like 'agendar:%' or chave like 'horarios:%'`;
    const [u] = await sql`insert into auth.users (id, email, aud, role, email_confirmed_at) values (gen_random_uuid(), 'e2e@teste.agendai', 'authenticated', 'authenticated', now()) returning id`;
    const [e] = await sql`insert into estabelecimentos (slug, nome, aviso) values ('teste-e2e', 'Barbearia E2E', 'Chegue 10 minutos antes.') returning id`;
    const [m] = await sql`insert into membros (estabelecimento_id, usuario_id, papel, atende, nome_exibicao, whatsapp) values (${e.id}, ${u.id}, 'dono', true, 'Rafa', '5581986770000') returning id`;
    const [s] = await sql`insert into servicos (estabelecimento_id, nome, preco_centavos, duracao_min) values (${e.id}, 'Corte degradê', 3000, 30) returning id`;
    await sql`insert into servico_profissional (servico_id, membro_id) values (${s.id}, ${m.id})`;
    for (let d = 0; d < 7; d++) await sql`insert into jornadas (membro_id, dia_semana, inicio, fim) values (${m.id}, ${d}, '08:00', '20:00')`;
  } finally {
    await sql.end();
  }
}
