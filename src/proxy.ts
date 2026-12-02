import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { montarCsp } from "@/lib/csp";

export async function proxy(request: NextRequest) {
  // Se o Supabase devolver o código de login na página inicial (Site URL), completa o login no /auth/callback.
  const codigo = request.nextUrl.searchParams.get("code");
  if (request.nextUrl.pathname === "/" && codigo) {
    const destino = new URL("/auth/callback", request.url);
    destino.searchParams.set("code", codigo);
    destino.searchParams.set("volta", "/painel");
    return NextResponse.redirect(destino);
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = montarCsp({
    nonce,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://invalido.supabase.co",
    dev: process.env.NODE_ENV === "development",
  });
  const cabecalhos = new Headers(request.headers);
  cabecalhos.set("x-nonce", nonce);
  cabecalhos.set("Content-Security-Policy", csp);

  let resposta = NextResponse.next({ request: { headers: cabecalhos } });

  // Renova a sessão do Supabase (cookies) a cada pedido.
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista) => {
        for (const { name, value } of lista) request.cookies.set(name, value);
        resposta = NextResponse.next({ request: { headers: cabecalhos } });
        for (const { name, value, options } of lista) resposta.cookies.set(name, value, options);
      },
    },
  });
  const { data } = await supabase.auth.getClaims();

  const { pathname, search } = request.nextUrl;
  if (!data?.claims && (pathname === "/painel" || pathname.startsWith("/painel/"))) {
    const destino = new URL("/entrar", request.url);
    destino.searchParams.set("volta", pathname + search);
    resposta = NextResponse.redirect(destino);
  }

  resposta.headers.set("Content-Security-Policy", csp);
  return resposta;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|icon.svg|logo.svg|demo/|hydra-labs-selo).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
