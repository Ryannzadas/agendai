import { after } from "next/server";
import { acaoAdmin, conferirAdmin, gerarBackup, resumoAdmin } from "@/lib/admin";
import { avisarTentativaAdmin } from "@/lib/push";
import { ipDe } from "@/lib/seguranca";
import { usuarioAtual } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";

const naoAchado = (u: { id: string; email: string } | null, ip: string) => {
  after(() => avisarTentativaAdmin({ uid: u?.id ?? null, email: u?.email ?? null, ip }));
  return Response.json({ erro: "Não encontrado." }, { status: 404 });
};

/** GET: resumo; GET ?backup=1: baixa o backup em JSON. Quem não é admin recebe 404 (e a tentativa é registrada). */
export async function GET(request: Request) {
  const db = criarClienteAdmin();
  const u = await usuarioAtual();
  if (!(await conferirAdmin(db, u, ipDe(request)))) return naoAchado(u, ipDe(request));
  if (new URL(request.url).searchParams.has("backup")) {
    const b = await gerarBackup(db);
    await db.from("admin_registro").insert({ quem: u!.email, acao: "backup", detalhes: null });
    return new Response(JSON.stringify(b), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="agendai-backup-${b.geradoEm.slice(0, 10)}.json"`,
        "cache-control": "no-store",
      },
    });
  }
  return Response.json(await resumoAdmin(db), { headers: { "cache-control": "no-store" } });
}

/** POST { acao, id }: desativar ou reativar um estabelecimento. */
export async function POST(request: Request) {
  const db = criarClienteAdmin();
  const u = await usuarioAtual();
  if (!(await conferirAdmin(db, u, ipDe(request)))) return naoAchado(u, ipDe(request));
  const r = await acaoAdmin(db, u!, await request.json().catch(() => ({})));
  return Response.json(r, { status: "erro" in r ? 400 : 200 });
}
