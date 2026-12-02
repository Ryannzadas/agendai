/** Content-Security-Policy do Agendaí: só o próprio site e o Supabase do projeto. */
export function montarCsp({ nonce, supabaseUrl, dev }: { nonce: string; supabaseUrl: string; dev: boolean }): string {
  const supa = new URL(supabaseUrl).origin;
  const ws = supa.replace(/^https:/, "wss:");
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    // 'unsafe-inline' em estilos: animações (Motion) e o Next escrevem style="..." no HTML; scripts continuam travados.
    // Google Fonts: só para as fontes do "clima da página" de cada estabelecimento.
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    `img-src 'self' data: blob: ${supa}`,
    "font-src 'self' https://fonts.gstatic.com",
    `connect-src 'self' ${supa} ${ws}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    `form-action 'self' ${supa} https://accounts.google.com`,
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}
