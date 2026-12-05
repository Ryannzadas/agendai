/** Validações puras usadas pelo painel e pela API. */

const RESERVADOS = new Set(["painel", "entrar", "admin", "api", "c", "convite", "auth", "demo", "privacidade", "termos", "sobre", "ajuda", "agendai", "www", "app"]);

export function validarSlug(slug: string): string | null {
  if (RESERVADOS.has(slug) || slug.startsWith("demo-")) return "Esse link é reservado. Escolha outro.";
  if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(slug)) return "Use de 3 a 40 letras minúsculas, números ou hífen, sem espaços nem acentos.";
  return null;
}

export type JornadaEntrada = { diaSemana: number; inicio: string; fim: string };
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/** Jornada da semana: horas HH:MM, fim depois do início e nada sobreposto no mesmo dia. */
export function validarJornadas(jornadas: JornadaEntrada[]): string | null {
  if (jornadas.length > 42) return "Horários demais. Use no máximo 6 intervalos por dia.";
  for (const j of jornadas) {
    if (!Number.isInteger(j.diaSemana) || j.diaSemana < 0 || j.diaSemana > 6) return "Dia da semana inválido.";
    if (!HORA.test(j.inicio) || !HORA.test(j.fim)) return "Use horas no formato 09:00.";
    if (j.fim <= j.inicio) return `Na ${DIAS[j.diaSemana]}, um intervalo termina antes de começar (${j.inicio} às ${j.fim}).`;
  }
  for (let d = 0; d < 7; d++) {
    const doDia = jornadas.filter((j) => j.diaSemana === d).sort((a, b) => a.inicio.localeCompare(b.inicio));
    for (let i = 1; i < doDia.length; i++) {
      if (doDia[i].inicio < doDia[i - 1].fim) return `Na ${DIAS[d]}, os intervalos ${doDia[i - 1].inicio}–${doDia[i - 1].fim} e ${doDia[i].inicio}–${doDia[i].fim} se sobrepõem.`;
    }
  }
  return null;
}

export const TIPOS_IMAGEM = ["image/jpeg", "image/png", "image/webp"] as const;
export const TAMANHO_MAX_IMAGEM = 2 * 1024 * 1024;

export function validarImagem(arquivo: { type: string; size: number }): string | null {
  if (!(TIPOS_IMAGEM as readonly string[]).includes(arquivo.type)) return "Envie uma imagem JPG, PNG ou WebP.";
  if (arquivo.size > TAMANHO_MAX_IMAGEM) return "A imagem precisa ter até 2 MB.";
  return null;
}

/** Só aceita imagens do próprio bucket "imagens" do Supabase do projeto (nada de link de fora). */
export function ehImagemNossa(url: string, supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""): boolean {
  try {
    const base = `${new URL(supabaseUrl).origin}/storage/v1/object/public/imagens/`;
    const u = new URL(url);
    return u.protocol === "https:" && u.href.startsWith(base);
  } catch {
    return false;
  }
}

/** Tipo real da imagem pelos primeiros bytes (o tipo que o navegador informa pode ser falso). */
export function tipoPeloConteudo(b: Uint8Array): (typeof TIPOS_IMAGEM)[number] | null {
  const txt = (de: number, ate: number) => String.fromCharCode(...b.slice(de, ate));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && txt(1, 4) === "PNG") return "image/png";
  if (txt(0, 4) === "RIFF" && txt(8, 12) === "WEBP") return "image/webp";
  return null;
}
