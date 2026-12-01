import { z } from "zod";
import { travado } from "@/lib/seguranca";
import { criarClienteServidor } from "@/lib/supabase/server";

/** POST: cadastra este aparelho para receber avisos de um estabelecimento. DELETE: tira o cadastro. A RLS garante que cada um só mexe nos seus. */

const esquema = z.object({
  estabId: z.uuid(),
  inscricao: z.object({ endpoint: z.url().startsWith("https://").max(1000), keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) }),
});

async function membroDe(estabId: string) {
  const db = await criarClienteServidor();
  const { data: u } = await db.auth.getUser();
  if (!u.user) return { db, membroId: null };
  const { data } = await db.from("membros").select("id").eq("estabelecimento_id", estabId).eq("usuario_id", u.user.id).eq("ativo", true).maybeSingle();
  return { db, membroId: data?.id ?? null };
}

export async function POST(request: Request) {
  const parado = travado();
  if (parado) return parado;
  const p = esquema.safeParse(await request.json().catch(() => null));
  if (!p.success) return Response.json({ erro: "Dados inválidos." }, { status: 400 });
  const { db, membroId } = await membroDe(p.data.estabId);
  if (!membroId) return Response.json({ erro: "Entre com sua conta." }, { status: 401 });
  const { endpoint, keys } = p.data.inscricao;
  await db.from("push_inscricoes").delete().eq("membro_id", membroId).eq("endpoint", endpoint);
  const { error } = await db.from("push_inscricoes").insert({ membro_id: membroId, endpoint, p256dh: keys.p256dh, auth: keys.auth });
  if (error) return Response.json({ erro: "Não deu para ativar os avisos." }, { status: 500 });
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  const p = z.object({ estabId: z.uuid(), endpoint: z.url() }).safeParse(await request.json().catch(() => null));
  if (!p.success) return Response.json({ erro: "Dados inválidos." }, { status: 400 });
  const { db, membroId } = await membroDe(p.data.estabId);
  if (!membroId) return Response.json({ erro: "Entre com sua conta." }, { status: 401 });
  await db.from("push_inscricoes").delete().eq("membro_id", membroId).eq("endpoint", p.data.endpoint);
  return Response.json({ ok: true });
}
