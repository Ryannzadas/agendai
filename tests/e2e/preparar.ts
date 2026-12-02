import { writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";

/** Monta (do zero) o estabelecimento "teste-e2e" no banco de desenvolvimento e guarda os ids em tests/e2e/.ids.json. */
export default async function preparar() {
  process.loadEnvFile(".env.local");
  const sql = postgres(process.env.SUPABASE_DB_URL_TEST!, { prepare: false, max: 1, onnotice: () => {} });
  try {
    await sql`delete from estabelecimentos where slug = 'teste-e2e'`;
    await sql`delete from auth.users where email like 'e2e%@teste.agendai'`;
    await sql`delete from limites where chave like 'agendar:%' or chave like 'horarios:%' or chave like 'cancelar:%'`;
    // Usuários pela API de admin (o login precisa de todos os campos que ela preenche).
    const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
    const usuario = async (email: string) => {
      const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true });
      if (error) throw error;
      return data.user.id;
    };
    const donoId = await usuario("e2e-dono@teste.agendai");
    const profId = await usuario("e2e-prof@teste.agendai");
    const [e] = await sql`insert into estabelecimentos (slug, nome, aviso) values ('teste-e2e', 'Barbearia E2E', 'Chegue 10 minutos antes.') returning id`;
    const [m] = await sql`insert into membros (estabelecimento_id, usuario_id, papel, atende, nome_exibicao, whatsapp) values (${e.id}, ${donoId}, 'dono', true, 'Rafa', '5581986770000') returning id`;
    const [p] = await sql`insert into membros (estabelecimento_id, usuario_id, papel, atende, nome_exibicao) values (${e.id}, ${profId}, 'profissional', true, 'Duda') returning id`;
    const [s] = await sql`insert into servicos (estabelecimento_id, nome, preco_centavos, duracao_min) values (${e.id}, 'Corte degradê', 3000, 30) returning id`;
    await sql`insert into servico_profissional (servico_id, membro_id) values (${s.id}, ${m.id})`;
    for (let d = 0; d < 7; d++) await sql`insert into jornadas (membro_id, dia_semana, inicio, fim) values (${m.id}, ${d}, '08:00', '20:00')`;

    // Um agendamento já existente para o Rafa, amanhã às 09:00 de SP.
    const [{ amanha }] = await sql`select ((now() at time zone 'America/Sao_Paulo')::date + 1)::text as amanha`;
    await sql`insert into agendamentos (estabelecimento_id, membro_id, servico_id, servico_nome, preco_centavos, duracao_min, cliente_nome, cliente_telefone, inicio, fim, token_hash)
      values (${e.id}, ${m.id}, ${s.id}, 'Corte degradê', 3000, 30, 'Maria Painel', '5581911112222',
        (${amanha}::date + time '09:00') at time zone 'America/Sao_Paulo', (${amanha}::date + time '09:30') at time zone 'America/Sao_Paulo', ${`e2e-${Date.now()}`})`;

    // Estabelecimento com clima (tema escuro de tatuagem) para o teste do tema.
    await sql`delete from estabelecimentos where slug = 'teste-e2e-tema'`;
    const tema = {
      nome: "Tatuagem",
      cores: { fundo: "#141414", texto: "#ececec", principal: "#c8102e", apoio: "#262626", destaque: "#e3b23c" },
      fontes: { titulo: "Oswald", texto: "Work Sans" },
    };
    const [et] = await sql`insert into estabelecimentos (slug, nome, tema, cor) values ('teste-e2e-tema', 'Estúdio Tema', ${sql.json(tema)}, '#c8102e') returning id`;
    const [mt] = await sql`insert into membros (estabelecimento_id, usuario_id, papel, atende, nome_exibicao) values (${et.id}, ${donoId}, 'dono', true, 'Rafa') returning id`;
    const [stm] = await sql`insert into servicos (estabelecimento_id, nome, preco_centavos, duracao_min) values (${et.id}, 'Tatuagem pequena', 20000, 60) returning id`;
    await sql`insert into servico_profissional (servico_id, membro_id) values (${stm.id}, ${mt.id})`;

    // Estabelecimento só para o teste da seção "Clima da sua página".
    await sql`delete from estabelecimentos where slug = 'teste-e2e-clima'`;
    const [ec] = await sql`insert into estabelecimentos (slug, nome) values ('teste-e2e-clima', 'Barbearia Clima') returning id`;
    await sql`insert into membros (estabelecimento_id, usuario_id, papel, atende, nome_exibicao) values (${ec.id}, ${donoId}, 'dono', true, 'Rafa')`;
    await sql`delete from limites where chave like 'clima:%'`;

    writeFileSync("tests/e2e/.ids.json", JSON.stringify({ estabId: e.id, donoId, profId, amanha, climaId: ec.id }));
  } finally {
    await sql.end();
  }
}
