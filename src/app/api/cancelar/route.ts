import { after } from "next/server";
import { cancelarPorToken } from "@/lib/comprovante";
import { avisarEquipe } from "@/lib/push";
import { ipDe } from "@/lib/seguranca";
import { criarClienteAdmin } from "@/lib/supabase/admin";

/** POST /api/cancelar { token } — o único jeito de o cliente cancelar (abrir o link não cancela). */
export async function POST(request: Request) {
  const texto = await request.text();
  if (texto.length > 500) return Response.json({ erro: "Dados grandes demais." }, { status: 413 });
  let token = "";
  try {
    token = String((JSON.parse(texto) as { token?: unknown }).token ?? "");
  } catch {
    return Response.json({ erro: "Dados inválidos." }, { status: 400 });
  }
  const r = await cancelarPorToken(criarClienteAdmin(), token, { ip: ipDe(request) });
  if (r.status === 200 && r.aviso) {
    const aviso = r.aviso;
    after(() => avisarEquipe({ tipo: "cancelado", ...aviso }));
  }
  return Response.json(r.corpo, { status: r.status, headers: { "cache-control": "no-store" } });
}
