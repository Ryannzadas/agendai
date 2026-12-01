import { after } from "next/server";
import { criarAgendamento } from "@/lib/agenda";
import { avisarEquipe } from "@/lib/push";
import { ipDe } from "@/lib/seguranca";
import { urlDoSite } from "@/lib/site";
import { criarClienteAdmin } from "@/lib/supabase/admin";

/** POST /api/agendar → 201 { token, whatsapp, comprovante } | 4xx/503 { erro } */
export async function POST(request: Request) {
  const texto = await request.text();
  if (texto.length > 5000) return Response.json({ erro: "Dados grandes demais." }, { status: 413 });
  let corpo: unknown;
  try {
    corpo = JSON.parse(texto);
  } catch {
    return Response.json({ erro: "Dados inválidos." }, { status: 400 });
  }
  const r = await criarAgendamento(criarClienteAdmin(), corpo, { ip: ipDe(request), siteUrl: urlDoSite(request) });
  if (r.status === 201) {
    const aviso = r.aviso;
    after(() => avisarEquipe({ tipo: "novo", ...aviso }));
  }
  return Response.json(r.corpo, { status: r.status, headers: { "cache-control": "no-store" } });
}
