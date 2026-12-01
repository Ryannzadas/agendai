import { NextResponse, type NextRequest } from "next/server";
import { rotaVoltaSegura } from "@/lib/sessao-regras";
import { criarClienteServidor } from "@/lib/supabase/server";

/** Volta do Google ou do link mágico: troca o código pela sessão e segue para a rota pedida. */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const codigo = url.searchParams.get("code");
  const volta = rotaVoltaSegura(url.searchParams.get("volta"));
  if (codigo) {
    const supabase = await criarClienteServidor();
    const { error } = await supabase.auth.exchangeCodeForSession(codigo);
    if (!error) return NextResponse.redirect(new URL(volta, url.origin));
  }
  return NextResponse.redirect(new URL("/entrar?erro=1", url.origin));
}
