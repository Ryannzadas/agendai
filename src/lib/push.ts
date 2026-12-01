import "server-only";

/** Avisos no celular da equipe. Implementação real na etapa de notificações (Task 13). */
export type AvisoAgendamento = { tipo: "novo" | "cancelado"; membroId: string; estabelecimentoId: string; cliente: string; servico: string; inicio: string };

export async function avisarEquipe(aviso: AvisoAgendamento): Promise<void> {
  // Ainda sem envio: a Task 13 troca este corpo pelo Web Push.
  void aviso;
}
