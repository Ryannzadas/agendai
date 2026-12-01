/** Cálculo dos horários livres. Puro: sem rede, sem banco. Datas em UTC; dia e horas no fuso do estabelecimento. */

export type Jornada = { diaSemana: number; inicio: string; fim: string };
export type Intervalo = { inicio: Date; fim: Date };

const MIN = 60_000;
const DIA = 86_400_000;

function partesNoFuso(d: Date, fuso: string) {
  const p = new Intl.DateTimeFormat("en-US", {
    timeZone: fuso,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(d);
  const v = (t: string) => Number(p.find((x) => x.type === t)!.value);
  return { ano: v("year"), mes: v("month"), dia: v("day"), hora: v("hour"), minuto: v("minute"), segundo: v("second") };
}

/** Diferença (ms) entre a hora local do fuso e UTC naquele instante. */
function deslocamento(d: Date, fuso: string): number {
  const p = partesNoFuso(d, fuso);
  return Date.UTC(p.ano, p.mes - 1, p.dia, p.hora, p.minuto, p.segundo) - Math.floor(d.getTime() / 1000) * 1000;
}

/** "YYYY-MM-DD" + "HH:MM" no fuso → instante UTC. */
export function localParaUtc(dia: string, hora: string, fuso: string): Date {
  const [a, m, d] = dia.split("-").map(Number);
  const [h, mi] = hora.split(":").map(Number);
  const ingenuo = Date.UTC(a, m - 1, d, h, mi);
  let utc = ingenuo - deslocamento(new Date(ingenuo), fuso);
  utc = ingenuo - deslocamento(new Date(utc), fuso); // corrige perto de troca de horário de verão
  return new Date(utc);
}

export function hojeNoFuso(agora: Date, fuso: string): string {
  const p = partesNoFuso(agora, fuso);
  return `${p.ano}-${String(p.mes).padStart(2, "0")}-${String(p.dia).padStart(2, "0")}`;
}

const diaUtc = (dia: string) => {
  const [a, m, d] = dia.split("-").map(Number);
  return Date.UTC(a, m - 1, d);
};

export function horariosLivres(p: {
  dia: string;
  fuso: string;
  jornadas: Jornada[];
  ocupados: Intervalo[];
  duracaoMin: number;
  passoMin: number;
  agora: Date;
  antecedenciaMin: number;
  diasAFrente: number;
}): Date[] {
  const distancia = (diaUtc(p.dia) - diaUtc(hojeNoFuso(p.agora, p.fuso))) / DIA;
  if (distancia < 0 || distancia > p.diasAFrente) return [];

  const diaSemana = new Date(diaUtc(p.dia)).getUTCDay();
  const minimo = p.agora.getTime() + p.antecedenciaMin * MIN;
  const duracao = p.duracaoMin * MIN;
  const passo = p.passoMin * MIN;
  const livres: Date[] = [];

  for (const j of p.jornadas.filter((j) => j.diaSemana === diaSemana)) {
    const fimJornada = localParaUtc(p.dia, j.fim, p.fuso).getTime();
    for (let t = localParaUtc(p.dia, j.inicio, p.fuso).getTime(); t + duracao <= fimJornada; t += passo) {
      if (t < minimo) continue;
      const fim = t + duracao;
      const conflita = p.ocupados.some((o) => t < o.fim.getTime() && o.inicio.getTime() < fim);
      if (!conflita) livres.push(new Date(t));
    }
  }
  return livres.sort((a, b) => a.getTime() - b.getTime());
}
