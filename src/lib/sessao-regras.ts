/** Regras puras de sessão (sem Next nem Supabase), testadas à parte. */

/** Só aceita voltar para um caminho interno do próprio site; qualquer outra coisa vai para o painel. */
export function rotaVoltaSegura(volta: string | null | undefined): string {
  if (!volta || !volta.startsWith("/") || volta.startsWith("//") || volta.includes("\\")) return "/painel";
  return volta;
}

/** E-mails com acesso ao /admin (variável ADMIN_EMAILS, separados por vírgula). */
export function emailsAdmin(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function ehAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  return emailsAdmin().includes(email.trim().toLowerCase());
}
