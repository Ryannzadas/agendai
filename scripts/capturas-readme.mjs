// Capturas reais para o README (banco de DESENVOLVIMENTO + servidor local em http://localhost:3100).
// Uso: npm run dev -- -p 3100   e, em outro terminal:   node --env-file=.env.local scripts/capturas-readme.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";
import sharp from "sharp";

const BASE = "http://localhost:3100";
const SAIDA = ".github/readme";
mkdirSync(SAIDA, { recursive: true });
const sql = postgres(process.env.SUPABASE_DB_URL_TEST, { prepare: false, max: 1, onnotice: () => {} });

// 1. Horários de exemplo amanhã na Barbearia Exemplo.
const [e] = await sql`select id from estabelecimentos where slug = 'demo'`;
const ms = await sql`select id, usuario_id from membros where estabelecimento_id = ${e.id} order by criado_em`;
const ss = await sql`select id, nome, preco_centavos, duracao_min from servicos where estabelecimento_id = ${e.id} order by ordem`;
const [{ amanha }] = await sql`select ((now() at time zone 'America/Sao_Paulo')::date + 1)::text as amanha`;
await sql`delete from agendamentos where estabelecimento_id = ${e.id}`;
const lista = [
  ["09:00", 0, 0, "Lucas Melo"],
  ["09:30", 1, 1, "Marcos Lima"],
  ["10:00", 2, 2, "João Pedro"],
  ["11:00", 0, 3, "Caio Andrade"],
  ["14:00", 1, 0, "Rafael Souza"],
  ["15:30", 0, 1, "Pedro Alves"],
  ["16:00", 2, 3, "Thiago Rocha"],
];
for (const [i, [h, mi, si, cli]] of lista.entries()) {
  const s = ss[si];
  await sql`insert into agendamentos (estabelecimento_id, membro_id, servico_id, servico_nome, preco_centavos, duracao_min, cliente_nome, cliente_telefone, inicio, fim, token_hash)
    values (${e.id}, ${ms[mi].id}, ${s.id}, ${s.nome}, ${s.preco_centavos}, ${s.duracao_min}, ${cli}, ${`55819${String(86770000 + i * 1111).slice(0, 8)}`},
      (${amanha}::date + ${h}::time) at time zone 'America/Sao_Paulo', (${amanha}::date + ${h}::time + make_interval(mins => ${s.duracao_min})) at time zone 'America/Sao_Paulo', ${`readme-${i}-${Date.now()}`})`;
}
await sql`delete from limites where chave like 'agendar:%' or chave like 'horarios:%'`;

// 2. Sessão do dono da demo (senha aleatória só no banco de desenvolvimento).
async function cookiesDoDono() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const senha = `t-${crypto.randomUUID()}`;
  const { data: u } = await admin.auth.admin.updateUserById(ms[0].usuario_id, { password: senha });
  const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data } = await anon.auth.signInWithPassword({ email: u.user.email, password: senha });
  const nome = `sb-${new URL(url).hostname.split(".")[0]}-auth-token`;
  const valor = `base64-${Buffer.from(JSON.stringify(data.session)).toString("base64url")}`;
  const T = 3180;
  const partes = valor.length <= T ? [[nome, valor]] : Array.from({ length: Math.ceil(valor.length / T) }, (_, i) => [`${nome}.${i}`, valor.slice(i * T, (i + 1) * T)]);
  return partes.map(([name, value]) => ({ name, value, url: BASE, sameSite: "Lax" }));
}

const navegador = await chromium.launch({ channel: "chrome" });
const salvar = async (pagina, nome, opcoes = {}) => {
  const png = await pagina.screenshot(opcoes);
  await sharp(png).webp({ quality: 82 }).toFile(`${SAIDA}/${nome}.webp`);
  console.log("ok", nome);
};
const esperar = (p, ms = 700) => p.waitForTimeout(ms);

// 3. Computador: página inicial.
{
  const ctx = await navegador.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme: "light" });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/`);
  await esperar(p, 1200);
  await salvar(p, "inicio-computador");
  await ctx.close();
}

// 4. Celular: o cliente marca um horário, passo a passo.
{
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: "light" });
  const p = await ctx.newPage();
  await p.route("https://wa.me/**", (r) => r.fulfill({ status: 204 }));
  await p.goto(`${BASE}/demo`);
  await esperar(p, 1200);
  await salvar(p, "passo-1-pagina");
  await p.getByRole("button", { name: "Rafa" }).click();
  await esperar(p);
  await salvar(p, "passo-2-servico");
  await p.getByRole("button", { name: /Corte degradê/ }).click();
  await p.getByRole("button", { name: /^\S{3} \d{1,2}$/ }).nth(1).click();
  await p.getByText("Carregando horários…").waitFor({ state: "detached" }).catch(() => {});
  await esperar(p);
  await p.getByRole("button", { name: "10:30" }).click();
  await esperar(p);
  await p.getByTestId("faixa-dias").evaluate((el) => el.scrollIntoView({ block: "start" }));
  await p.evaluate(() => window.scrollBy(0, -70));
  await esperar(p, 300);
  await salvar(p, "passo-3-horario");
  await p.getByLabel("Nome").fill("Ana Souza");
  await p.getByLabel("WhatsApp").fill("(81) 98677-0000");
  await p.getByLabel("WhatsApp").blur();
  await esperar(p, 300);
  await salvar(p, "passo-4-dados");
  await p.getByRole("button", { name: "Confirmar" }).click();
  await p.getByText("Horário marcado!").waitFor();
  await esperar(p, 1200);
  await salvar(p, "passo-5-comprovante");
  await ctx.close();
}

// 5. Painel do dono (computador e celular).
{
  const cookies = await cookiesDoDono();
  const ctx = await navegador.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme: "light" });
  await ctx.addCookies(cookies);
  const p = await ctx.newPage();
  await p.goto(`${BASE}/painel/${e.id}/agenda?dia=${amanha}`);
  await p.getByText("Lucas Melo").waitFor();
  await esperar(p);
  await salvar(p, "painel-agenda-computador");
  await p.goto(`${BASE}/painel/${e.id}/meus-horarios`);
  await esperar(p, 1200);
  await salvar(p, "painel-horarios-computador");
  await p.goto(`${BASE}/painel/${e.id}/servicos`);
  await esperar(p, 1200);
  await salvar(p, "painel-servicos-computador");
  await ctx.close();

  const cel = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: "dark" });
  await cel.addCookies(cookies);
  const q = await cel.newPage();
  await q.goto(`${BASE}/painel/${e.id}/agenda?dia=${amanha}`);
  await q.getByText("Lucas Melo").waitFor();
  await q.getByRole("heading").first().scrollIntoViewIfNeeded();
  await esperar(q);
  await salvar(q, "painel-agenda-celular");
  await cel.close();
}

await navegador.close();
await sql.end();
