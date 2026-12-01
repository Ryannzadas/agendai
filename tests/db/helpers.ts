import postgres from "postgres";

const url = process.env.SUPABASE_DB_URL_TEST;
if (!url) throw new Error("Defina SUPABASE_DB_URL_TEST no .env.local (projeto Supabase de desenvolvimento).");

// prepare: false porque o pooler em modo transação não aceita prepared statements.
export const sql = postgres(url, { prepare: false, max: 4, onnotice: () => {} });

const sufixo = () => Math.random().toString(36).slice(2, 10);

export async function criarUsuario(): Promise<string> {
  const [u] = await sql`
    insert into auth.users (id, email, aud, role, email_confirmed_at)
    values (gen_random_uuid(), ${`u-${sufixo()}@teste.agendai`}, 'authenticated', 'authenticated', now())
    returning id`;
  return u.id;
}

export async function criarCenario(): Promise<{ estabelecimentoId: string; membroId: string; servicoId: string; donoId: string }> {
  const donoId = await criarUsuario();
  const [e] = await sql`insert into estabelecimentos (slug, nome) values (${`teste-${sufixo()}`}, 'Barbearia Teste') returning id`;
  const [m] = await sql`
    insert into membros (estabelecimento_id, usuario_id, papel, atende, nome_exibicao)
    values (${e.id}, ${donoId}, 'dono', true, 'Dono') returning id`;
  const [s] = await sql`
    insert into servicos (estabelecimento_id, nome, preco_centavos, duracao_min)
    values (${e.id}, 'Corte', 3000, 30) returning id`;
  return { estabelecimentoId: e.id, membroId: m.id, servicoId: s.id, donoId };
}

export async function criarMembro(estabelecimentoId: string, papel: "dono" | "profissional" = "profissional") {
  const usuarioId = await criarUsuario();
  const [m] = await sql`
    insert into membros (estabelecimento_id, usuario_id, papel, atende, nome_exibicao)
    values (${estabelecimentoId}, ${usuarioId}, ${papel}, true, 'Profissional') returning id`;
  return { membroId: m.id as string, usuarioId };
}

export async function agendar(c: { estabelecimentoId: string; membroId: string; servicoId: string }, inicio: string, fim: string, status = "confirmado") {
  const [a] = await sql`
    insert into agendamentos (estabelecimento_id, membro_id, servico_id, servico_nome, preco_centavos, duracao_min,
      cliente_nome, cliente_telefone, inicio, fim, status, token_hash)
    values (${c.estabelecimentoId}, ${c.membroId}, ${c.servicoId}, 'Corte', 3000, 30, 'Cliente', '5581986770000',
      ${inicio}, ${fim}, ${status}, ${sufixo() + sufixo()}) returning id`;
  return a.id as string;
}

export async function limpar() {
  await sql`delete from estabelecimentos where slug like 'teste-%'`;
  await sql`delete from auth.users where email like '%@teste.agendai'`;
}

type Tx = postgres.TransactionSql;

/** Roda fn como um usuário logado (role authenticated + auth.uid()), numa transação. */
export function comoUsuario<T>(uid: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return sql.begin(async (tx) => {
    await tx`select set_config('request.jwt.claims', ${JSON.stringify({ sub: uid, role: "authenticated" })}, true)`;
    await tx`set local role authenticated`;
    return fn(tx);
  }) as Promise<T>;
}

/** Roda fn como visitante sem login (role anon). */
export function comoAnonimo<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  return sql.begin(async (tx) => {
    await tx`select set_config('request.jwt.claims', ${JSON.stringify({ role: "anon" })}, true)`;
    await tx`set local role anon`;
    return fn(tx);
  }) as Promise<T>;
}
