import { formatarTelefone } from "./telefone";

export type DadosComprovante = {
  estabelecimento: string;
  cliente: string;
  telefone: string;
  inicio: Date;
  fuso: string;
  profissional: string;
  servico: string;
  precoCentavos: number;
  aviso: string | null;
  linkCancelar: string;
};

export function formatarPreco(centavos: number): string {
  const [inteiro, frac] = (centavos / 100).toFixed(2).split(".");
  return `R$ ${inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${frac}`;
}

function diaEHora(d: Date, fuso: string) {
  const p = new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const v = (t: string) => p.find((x) => x.type === t)!.value;
  return { dia: `${v("day")}-${v("month")}-${v("year")}`, hora: `${v("hour")}:${v("minute")}` };
}

const LINHA = "━━━━━━━━━━━━━━";

/** Texto do comprovante enviado ao profissional pelo WhatsApp (negrito com *...*). */
export function montarMensagem(d: DadosComprovante): string {
  const { dia, hora } = diaEHora(d.inicio, d.fuso);
  const partes = [
    "📆 *MEU AGENDAMENTO*",
    `👤 CLIENTE: *${d.cliente}*`,
    `📞 TELEFONE: ${formatarTelefone(d.telefone)}`,
    LINHA,
    `📌 *DIA* ${dia}`,
    `⌚ *HORÁRIO* ${hora}`,
    "",
    "💈 *PROFISSIONAL*",
    d.profissional,
    "",
    "✂️ *SERVIÇO*",
    `*${d.servico}* - ${formatarPreco(d.precoCentavos)}`,
    "",
  ];
  if (d.aviso?.trim()) partes.push("⚠️ *AVISO*", d.aviso.trim(), "");
  partes.push(d.estabelecimento, LINHA, "Para cancelar:", d.linkCancelar);
  return partes.join("\n");
}

export function linkWhatsApp(numeroE164: string, mensagem: string): string {
  // encodeURIComponent deixa * ( ) ' ! sem codificar; codificamos também para nenhum app quebrar o negrito.
  const texto = encodeURIComponent(mensagem).replace(/[*()'!]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `https://wa.me/${numeroE164}?text=${texto}`;
}
