import { z } from "zod";

/** Tema da página pública: 5 cores com papel e 2 fontes da lista fechada. */

const cor = z.string().regex(/^#[0-9a-f]{6}$/i, "Cor no formato #rrggbb.").transform((c) => c.toLowerCase());

export const coresEsquema = z.object({ fundo: cor, texto: cor, principal: cor, apoio: cor, destaque: cor }).strict();
export const fontesEsquema = z.object({ titulo: z.string().min(2).max(40), texto: z.string().min(2).max(40) }).strict();

export const temaEsquema = z
  .object({
    nome: z.string().trim().min(1).max(40).refine((n) => !/[<>]/.test(n), "Nome inválido."),
    cores: coresEsquema,
    fontes: fontesEsquema,
  })
  .strict();

export type Tema = z.infer<typeof temaEsquema>;
export type Cores = Tema["cores"];
