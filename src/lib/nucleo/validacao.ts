/** Validações puras usadas pelo painel e pela API. */

const RESERVADOS = new Set(["painel", "entrar", "admin", "api", "c", "convite", "auth", "demo", "privacidade", "termos", "sobre", "ajuda", "agendai", "www", "app"]);

export function validarSlug(slug: string): string | null {
  if (RESERVADOS.has(slug) || slug.startsWith("demo-")) return "Esse link é reservado. Escolha outro.";
  if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(slug)) return "Use de 3 a 40 letras minúsculas, números ou hífen, sem espaços nem acentos.";
  return null;
}

export const TIPOS_IMAGEM = ["image/jpeg", "image/png", "image/webp"] as const;
export const TAMANHO_MAX_IMAGEM = 2 * 1024 * 1024;

export function validarImagem(arquivo: { type: string; size: number }): string | null {
  if (!(TIPOS_IMAGEM as readonly string[]).includes(arquivo.type)) return "Envie uma imagem JPG, PNG ou WebP.";
  if (arquivo.size > TAMANHO_MAX_IMAGEM) return "A imagem precisa ter até 2 MB.";
  return null;
}
