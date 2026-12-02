import type { SupabaseClient } from "@supabase/supabase-js";
import { clarear, corrigirTema, escurecer } from "../clima/contraste";
import { entenderClima } from "../clima/entender";
import { ehFonte } from "../clima/fontes";
import { variar } from "../clima/lista";
import { type Tema, temaEsquema } from "../clima/tipos";
import { limitar, travado } from "../seguranca";
import type { Resultado, Usuario } from "./estabelecimentos";
import { papelNo } from "./estabelecimentos";

/** Clima da página: só o dono gera e aplica. O tema sempre passa pelo corretor de contraste. */

type Db = SupabaseClient;
const SO_DONO = { erro: "Só o dono pode fazer isso." } as const;
const COR_PADRAO = "#ff5a1f";

export type PedidoTema = { texto: string } | { variarDe: Tema; semente: number } | { escurecerDe: Tema } | { clarearDe: Tema };

function temaValido(t: unknown): Tema | null {
  const p = temaEsquema.safeParse(t);
  if (!p.success || !ehFonte(p.data.fontes.titulo) || !ehFonte(p.data.fontes.texto)) return null;
  return corrigirTema(p.data);
}

export async function gerarTema(db: Db, u: Usuario, estabId: string, pedido: PedidoTema): Promise<{ tema: Tema; aviso?: string } | { erro: string }> {
  if ((await papelNo(db, u.id, estabId)) !== "dono") return SO_DONO;
  if ("texto" in pedido) {
    const texto = pedido.texto.trim();
    if (texto.length < 1 || texto.length > 120) return { erro: "Descreva o clima em até 120 letras." };
  }
  if (await limitar("clima", u.id, 30, 3600)) return { erro: "Muitas tentativas em pouco tempo. Espere um pouco." };

  if ("texto" in pedido) {
    const r = await entenderClima(db, pedido.texto);
    return r.aviso ? { tema: r.tema, aviso: r.aviso } : { tema: r.tema };
  }
  const base = temaValido("variarDe" in pedido ? pedido.variarDe : "escurecerDe" in pedido ? pedido.escurecerDe : pedido.clarearDe);
  if (!base) return { erro: "Clima inválido. Escolha outro." };
  if ("variarDe" in pedido) return { tema: variar(base, pedido.semente) };
  return { tema: "escurecerDe" in pedido ? escurecer(base) : clarear(base) };
}

export async function aplicarTema(db: Db, u: Usuario, estabId: string, tema: Tema | null): Promise<Resultado> {
  if (travado()) return { erro: "O Agendaí está em manutenção e só aceita consultas agora." };
  if ((await papelNo(db, u.id, estabId)) !== "dono") return SO_DONO;
  const valido = tema === null ? null : temaValido(tema);
  if (tema !== null && !valido) return { erro: "Clima inválido. Escolha outro." };
  const { error } = await db
    .from("estabelecimentos")
    .update({ tema: valido, cor: valido?.cores.principal ?? COR_PADRAO })
    .eq("id", estabId);
  return error ? { erro: "Não deu para salvar agora." } : { ok: true };
}
