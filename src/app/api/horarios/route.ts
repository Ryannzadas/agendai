import { horariosDoDia } from "@/lib/agenda";
import { ipDe, limitar } from "@/lib/seguranca";
import { criarClienteAdmin } from "@/lib/supabase/admin";

/** GET /api/horarios?slug&servico&membro(uuid|qualquer)&dia=YYYY-MM-DD → { horarios: ISO[] } */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const parado = await limitar("horarios", ipDe(request), 120, 60);
  if (parado) return parado;
  const horarios = await horariosDoDia(criarClienteAdmin(), {
    slug: q.get("slug") ?? "",
    servicoId: q.get("servico") ?? "",
    membroId: q.get("membro") ?? "qualquer",
    dia: q.get("dia") ?? "",
  });
  return Response.json({ horarios }, { headers: { "cache-control": "no-store" } });
}
