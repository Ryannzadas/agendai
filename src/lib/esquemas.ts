import { z } from "zod";

export const agendarEsquema = z.object({
  slug: z.string().min(3).max(40),
  servicoId: z.uuid(),
  membroId: z.union([z.uuid(), z.literal("qualquer")]),
  inicio: z.iso.datetime(),
  nome: z.string().trim().min(2, "Digite seu nome.").max(60),
  telefone: z.string().trim().min(8, "Digite seu telefone com DDD.").max(25),
});
export type DadosAgendar = z.infer<typeof agendarEsquema>;

export const cancelarEsquema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
});
