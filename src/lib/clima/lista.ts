import { corrigirTema, hexHsl, hslHex } from "./contraste";
import { type Fonte, PARES } from "./fontes";
import type { Tema } from "./tipos";

/** Climas prontos, escritos à mão. Respondem na hora, sem IA. */

type Pronto = { chave: string; palavras: string[]; tema: Tema };

// [nome, palavras-chave, fundo, texto, principal, apoio, destaque, fonte do título, fonte do texto]
type Linha = [string, string, string, string, string, string, string, Fonte, Fonte];

const LINHAS: Linha[] = [
  ["Barbearia clássica", "barbearia classica tradicional barbeiro navalha classico", "#f3ebdd", "#1e1b18", "#9e2a2b", "#2d4b57", "#d4a24c", "Alfa Slab One", "Work Sans"],
  ["Barbearia moderna", "barbearia moderna barber shop degrade urbana", "#121212", "#f2efe9", "#d4a24c", "#2a2a2a", "#e85d3f", "Bebas Neue", "Archivo"],
  ["Barbearia vintage", "vintage retro retro anos 50 antigo bigode", "#efe3cc", "#2a1f17", "#7a2e1f", "#3e5c58", "#c99a3e", "Abril Fatface", "Lato"],
  ["Salão de beleza", "salao beleza cabelo cabeleireiro escova", "#fff6f7", "#3b1f2b", "#c2477a", "#f4d4de", "#d9a441", "Playfair Display", "Lato"],
  ["Manicure", "manicure unha unhas nail esmalteria pedicure", "#fff8f6", "#3a2228", "#e0607e", "#fbdde3", "#a88bdb", "DM Serif Display", "DM Sans"],
  ["Estética", "estetica clinica estetica pele skincare limpeza facial", "#f7f5f2", "#2f2b28", "#b08968", "#e6dccf", "#7d9d8c", "Cormorant Garamond", "Karla"],
  ["Sobrancelha", "sobrancelha design sobrancelhas cilios lash micropigmentacao", "#fbf7f4", "#33241f", "#8c5a46", "#ecd9cc", "#c98b6b", "DM Serif Display", "DM Sans"],
  ["Maquiagem", "maquiagem make maquiadora makeup noiva", "#fff5f2", "#2e1f24", "#d0576b", "#f6d6cf", "#e2a14b", "Playfair Display", "Lato"],
  ["Tatuagem", "tatuagem tattoo tatuador estudio tattoo", "#141414", "#ececec", "#c8102e", "#262626", "#e3b23c", "Oswald", "Work Sans"],
  ["Piercing", "piercing body piercing furo", "#0f1115", "#e9edf2", "#7c5cff", "#1d212a", "#2de0b1", "Righteous", "Rubik"],
  ["Personal trainer", "personal trainer treino musculacao funcional", "#0e1116", "#f1f4f8", "#ff6b1a", "#1c222c", "#2ee59d", "Bebas Neue", "Archivo"],
  ["Academia", "academia gym fitness crossfit", "#f4f5f7", "#14171c", "#e63946", "#d7dbe2", "#ffb703", "Oswald", "Work Sans"],
  ["Pilates", "pilates alongamento postura", "#f6f7f3", "#28332c", "#5f8a6b", "#dce6dd", "#d4a373", "Josefin Sans", "Raleway"],
  ["Yoga", "yoga meditacao zen mindfulness", "#f7f4ee", "#2f332c", "#7a8b5c", "#e4e2d3", "#c97b63", "Cormorant Garamond", "Karla"],
  ["Spa", "spa relaxamento calma bem estar", "#f4f6f1", "#2f3a32", "#6b8f71", "#d8e2dc", "#b5838d", "Cormorant Garamond", "Karla"],
  ["Massagem", "massagem massoterapia quiropraxia drenagem", "#f5f1ea", "#30261f", "#8a6a4f", "#e5d9c7", "#6f8f72", "Lora", "Montserrat"],
  ["Pet shop", "pet shop petshop banho tosa cachorro gato veterinario", "#fffaf0", "#1f2d3d", "#ff8a3d", "#bfe3e0", "#3d7dd8", "Baloo 2", "Nunito"],
  ["Clínica", "clinica medica medico consultorio saude", "#f6f9fb", "#16263a", "#2b7bb9", "#d9e8f3", "#2fa58a", "Plus Jakarta Sans", "Inter"],
  ["Odontologia", "dentista odontologia odonto sorriso", "#f5fbfc", "#13303a", "#1ba3b8", "#d6eef2", "#f2b134", "Poppins", "Quicksand"],
  ["Psicologia", "psicologia psicologo terapia terapeuta", "#f8f6f2", "#2d2f36", "#6c7aa8", "#e3e4ee", "#c99a6b", "Libre Baskerville", "Manrope"],
  ["Nutrição", "nutricao nutricionista dieta alimentacao saudavel", "#f7faf2", "#1f2e1f", "#4f9a4b", "#dcebd2", "#f29e4c", "Poppins", "Quicksand"],
  ["Fotografia", "fotografia fotografo ensaio estudio fotografico", "#111111", "#f0ede8", "#e0e0e0", "#262626", "#d9a441", "Playfair Display", "Lato"],
  ["Estúdio de música", "musica estudio musical banda aula de musica gravacao", "#120f1a", "#efeaf7", "#9b5de5", "#231d33", "#f15bb5", "Righteous", "Rubik"],
  ["Aulas particulares", "aulas particulares reforco professor escola curso", "#fbfaf5", "#1e2a3b", "#3a6ea5", "#e3ecf5", "#f4a259", "Josefin Sans", "Raleway"],
  ["Café aconchegante", "cafe cafeteria aconchegante coffee padaria", "#f6efe6", "#2b1d14", "#8b4a2b", "#d9b99b", "#c8553d", "Fraunces", "Nunito"],
  ["Confeitaria", "confeitaria doces bolo docinhos doceria", "#fff7f8", "#3a2428", "#e56b8a", "#fde2e7", "#8fc9b9", "Baloo 2", "Nunito"],
  ["Restaurante", "restaurante comida cozinha bistro", "#faf6f0", "#2a211c", "#b23a2e", "#e9dfd1", "#4f7c5a", "DM Serif Display", "DM Sans"],
  ["Pizzaria", "pizzaria pizza italiana cantina", "#fdf8f1", "#2a1d16", "#c8302f", "#f1e2c8", "#3f8f4f", "Abril Fatface", "Lato"],
  ["Hamburgueria", "hamburgueria hamburguer burger lanche", "#191512", "#f7efe4", "#f2a93b", "#2b241f", "#e2543f", "Bebas Neue", "Archivo"],
  ["Moderno", "moderno clean contemporaneo atual", "#ffffff", "#111418", "#2f6bff", "#eef1f6", "#ff7a59", "Plus Jakarta Sans", "Inter"],
  ["Minimalista", "minimalista minimal simples neutro", "#fafafa", "#1a1a1a", "#3a3a3a", "#ececec", "#c2a878", "Manrope", "Inter"],
  ["Luxo", "luxo luxuoso sofisticado premium elegante", "#0f0e0c", "#f3ede2", "#c9a24b", "#1f1d19", "#8c6d3a", "Cormorant Garamond", "Karla"],
  ["Preto e dourado", "preto e dourado dourado black gold", "#111111", "#f5efe2", "#d4af37", "#222222", "#b8860b", "Playfair Display", "Lato"],
  ["Rústico", "rustico madeira campo fazenda roca", "#f2ebe0", "#2e241c", "#8b5a2b", "#dccbb2", "#5f7f4f", "Lora", "Montserrat"],
  ["Praia", "praia verao tropical mar surf litoral", "#fffaf0", "#0f3d3e", "#ff7a59", "#bfeae6", "#ffd166", "Baloo 2", "Nunito"],
  ["Natureza", "natureza verde plantas sustentavel organico", "#f5f8f2", "#1e2b20", "#3f7d4e", "#d9e7d3", "#d9a441", "Lora", "Montserrat"],
  ["Neon", "neon noturno balada festa cyber", "#0b0b14", "#f2f2ff", "#ff2e97", "#1b1b2e", "#21f3d6", "Righteous", "Rubik"],
  ["Infantil", "infantil criancas kids crianca brinquedo", "#fffbf0", "#26304a", "#ff6f61", "#cfe8ff", "#ffc93c", "Baloo 2", "Nunito"],
  ["Rosa", "rosa feminino delicado romantico", "#fff5f8", "#3b2230", "#e0559b", "#fcdce9", "#9a7fd1", "DM Serif Display", "DM Sans"],
  ["Startup futurista", "startup futurista tecnologia tech digital app software", "#0b0f1a", "#e8ecff", "#6c5cff", "#1c2340", "#22e1c5", "Space Grotesk", "Inter"],
  ["Loja de roupas", "loja roupas moda boutique brecho", "#faf8f5", "#1d1b19", "#1d1b19", "#eae4dc", "#c75c3a", "Josefin Sans", "Raleway"],
  ["Skate urbano", "skate urbano rua grafite streetwear hip hop", "#f2f2f2", "#111111", "#ff2e63", "#d9f7f6", "#faff00", "Bebas Neue", "Archivo"],
  ["Advocacia", "advocacia advogado escritorio juridico contabilidade", "#f8f7f4", "#1b2233", "#24365c", "#e4e6ec", "#b08d4a", "Libre Baskerville", "Manrope"],
  ["Imobiliária", "imobiliaria imoveis corretor casa apartamento", "#f7f9fb", "#172433", "#1f6f8b", "#dfeaf0", "#f0a04b", "Montserrat", "Lora"],
];

export const normalizar = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const CLIMAS: Pronto[] = LINHAS.map(([nome, palavras, fundo, texto, principal, apoio, destaque, titulo, corpo]) => ({
  chave: normalizar(nome).replace(/ /g, "-"),
  palavras: normalizar(palavras).split(" "),
  tema: corrigirTema({ nome, cores: { fundo, texto, principal, apoio, destaque }, fontes: { titulo, texto: corpo } }),
}));

export const SUGESTOES = ["Barbearia clássica", "Barbearia moderna", "Salão de beleza", "Manicure", "Estética", "Tatuagem"];

/** Clima da lista com mais palavras em comum com o texto (empate: o primeiro da lista). */
export function buscarNaLista(texto: string): Tema | null {
  const palavras = new Set(normalizar(texto).split(" ").filter((p) => p.length > 1));
  if (!palavras.size) return null;
  let melhor: Pronto | null = null;
  let pontos = 0;
  for (const c of CLIMAS) {
    const n = c.palavras.filter((p) => palavras.has(p)).length + (palavras.has(c.chave.replace(/-/g, " ")) ? 1 : 0);
    if (n > pontos) {
      melhor = c;
      pontos = n;
    }
  }
  return melhor?.tema ?? null;
}

/** Variação determinística pela semente: gira o matiz das cores de destaque e troca o par de fontes. */
export function variar(t: Tema, semente: number): Tema {
  let s = (Math.abs(Math.floor(semente)) * 2654435761 + 1) % 2147483647;
  const aleatorio = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const girar = (hex: string) => {
    const [h, sat, l] = hexHsl(hex);
    return hslHex([(h + (aleatorio() * 70 - 35) + 360) % 360, sat, l]);
  };
  const [titulo, texto] = PARES[Math.floor(aleatorio() * PARES.length)];
  return corrigirTema({
    ...t,
    cores: { ...t.cores, principal: girar(t.cores.principal), apoio: girar(t.cores.apoio), destaque: girar(t.cores.destaque) },
    fontes: { titulo, texto },
  });
}
