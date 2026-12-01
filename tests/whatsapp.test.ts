import { describe, expect, test } from "vitest";
import { linkWhatsApp, montarMensagem } from "@/lib/whatsapp";

const dados = {
  estabelecimento: "Barbearia Exemplo",
  cliente: "João",
  telefone: "5581986770000",
  inicio: new Date("2026-12-07T12:00:00Z"),
  fuso: "America/Sao_Paulo",
  profissional: "Rafa",
  servico: "Corte",
  precoCentavos: 3000,
  aviso: "Chegue 10 minutos antes.",
  linkCancelar: "https://agendai.vercel.app/c/abc",
};

describe("montarMensagem", () => {
  test("traz todos os dados do agendamento", () => {
    const m = montarMensagem(dados);
    for (const trecho of ["*MEU AGENDAMENTO*", "CLIENTE: *João*", "(81) 98677-0000", "07-12-2026", "09:00", "Rafa", "*Corte* - R$ 30,00", "Chegue 10 minutos antes.", "Barbearia Exemplo", "https://agendai.vercel.app/c/abc"]) {
      expect(m).toContain(trecho);
    }
  });

  test("sem aviso não mostra a seção de aviso", () => {
    expect(montarMensagem({ ...dados, aviso: null })).not.toContain("AVISO");
  });

  test("preço com milhar usa ponto", () => {
    expect(montarMensagem({ ...dados, precoCentavos: 123450 })).toContain("R$ 1.234,50");
  });
});

describe("linkWhatsApp", () => {
  test("codifica a mensagem sem perder nada", () => {
    const m = montarMensagem(dados);
    const url = new URL(linkWhatsApp("5581986770000", m));
    expect(url.origin + url.pathname).toBe("https://wa.me/5581986770000");
    expect(url.searchParams.get("text")).toBe(m);
    expect(url.search).not.toContain("*");
  });
});
