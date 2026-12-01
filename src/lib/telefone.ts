/** Telefones brasileiros no formato 55 + DDD + número (12 ou 13 dígitos). */

export function normalizarTelefone(entrada: string): string | null {
  let n = entrada.replace(/\D/g, "");
  if ((n.length === 12 || n.length === 13) && n.startsWith("55")) n = n.slice(2);
  if (n.length !== 10 && n.length !== 11) return null;
  const ddd = n.slice(0, 2);
  if (!/^[1-9][1-9]$/.test(ddd)) return null;
  const numero = n.slice(2);
  if (numero.length === 9 && numero[0] !== "9") return null; // celular começa com 9
  if (numero.length === 8 && !/^[2-9]/.test(numero)) return null;
  return `55${n}`;
}

export function formatarTelefone(e164: string): string {
  const n = e164.startsWith("55") ? e164.slice(2) : e164;
  const ddd = n.slice(0, 2);
  const numero = n.slice(2);
  const corte = numero.length === 9 ? 5 : 4;
  return `(${ddd}) ${numero.slice(0, corte)}-${numero.slice(corte)}`;
}
