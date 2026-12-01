// Monta (ou remonta) a "Barbearia Exemplo" em /demo. Usa só a API do Supabase (URL + chave secreta),
// então serve para o projeto de desenvolvimento e para o de produção.
// Uso: node --env-file=.env.local scripts/seed-demo.mjs
import { createClient } from "@supabase/supabase-js";

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const ok = (r) => {
  if (r.error) throw new Error(r.error.message);
  return r.data;
};

// Profissionais de mentira: contas de sistema num domínio que não recebe e-mail (ninguém consegue entrar).
async function usuario(email) {
  const lista = ok(await db.auth.admin.listUsers({ perPage: 1000 })).users;
  const achado = lista.find((u) => u.email === email);
  if (achado) return achado.id;
  return ok(await db.auth.admin.createUser({ email, email_confirm: true })).user.id;
}

const antigo = ok(await db.from("estabelecimentos").select("id").eq("slug", "demo").maybeSingle());
if (antigo) ok(await db.from("estabelecimentos").delete().eq("id", antigo.id));

const estab = ok(
  await db
    .from("estabelecimentos")
    .insert({
      slug: "demo",
      nome: "Barbearia Exemplo",
      demo: true,
      capa_url: "/demo/capa.webp",
      endereco: "Rua das Flores, 120 · Recife",
      aviso: "Chegue 10 minutos antes. Atrasos de mais de 10 minutos podem ser cancelados.",
    })
    .select("id")
    .single(),
).id;

const equipe = [
  { email: "demo-rafa@agendai.invalid", nome: "Rafa", foto: "/demo/profissional-1.webp", papel: "dono" },
  { email: "demo-duda@agendai.invalid", nome: "Duda", foto: "/demo/profissional-2.webp", papel: "profissional" },
  { email: "demo-antonio@agendai.invalid", nome: "Seu Antônio", foto: "/demo/profissional-3.webp", papel: "profissional" },
];
const membros = [];
for (const m of equipe) {
  const id = ok(
    await db
      .from("membros")
      .insert({ estabelecimento_id: estab, usuario_id: await usuario(m.email), papel: m.papel, atende: true, nome_exibicao: m.nome, foto_url: m.foto })
      .select("id")
      .single(),
  ).id;
  membros.push(id);
  // Segunda a sábado, 9h às 19h, almoço do meio-dia à uma.
  const jornadas = [1, 2, 3, 4, 5, 6].flatMap((d) => [
    { membro_id: id, dia_semana: d, inicio: "09:00", fim: "12:00" },
    { membro_id: id, dia_semana: d, inicio: "13:00", fim: "19:00" },
  ]);
  ok(await db.from("jornadas").insert(jornadas));
}

const servicos = [
  { nome: "Corte degradê", preco_centavos: 3000, duracao_min: 30, foto_url: "/demo/degrade.webp", quem: [0, 1] },
  { nome: "Barba", preco_centavos: 2500, duracao_min: 30, foto_url: "/demo/barba.webp", quem: [0, 1, 2] },
  { nome: "Corte social na tesoura", preco_centavos: 3500, duracao_min: 45, foto_url: "/demo/social.webp", quem: [2] },
  { nome: "Corte + barba", preco_centavos: 5000, duracao_min: 60, foto_url: "/demo/corte-barba.webp", quem: [0, 1, 2] },
];
for (const [ordem, s] of servicos.entries()) {
  const { quem, ...linha } = s;
  const id = ok(await db.from("servicos").insert({ ...linha, ordem, estabelecimento_id: estab }).select("id").single()).id;
  ok(await db.from("servico_profissional").insert(quem.map((i) => ({ servico_id: id, membro_id: membros[i] }))));
}

console.log("Barbearia Exemplo pronta em /demo");
