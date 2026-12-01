/** Endereço público do site: SITE_URL em produção; senão, a origem do próprio pedido. */
export function urlDoSite(request?: Request): string {
  const env = process.env.SITE_URL?.replace(/\/+$/, "");
  if (env) return env;
  return request ? new URL(request.url).origin : "http://localhost:3000";
}
