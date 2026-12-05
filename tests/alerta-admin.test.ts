import { afterEach, describe, expect, test, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { avisarTentativaAdmin } from "@/lib/push";

vi.mock("server-only", () => ({}));

/** Banco de mentira com só o que o aviso usa. */
function bancoFalso({ jaAvisou = false } = {}) {
  const tabelas: Record<string, { usuario_id?: string; membro_id?: string; id?: string; endpoint?: string; p256dh?: string; auth?: string }[]> = {
    membros: [{ id: "m-admin", usuario_id: "u-admin" }, { id: "m-outro", usuario_id: "u-outro" }],
    push_inscricoes: [{ membro_id: "m-admin", endpoint: "https://push/admin", p256dh: "p", auth: "a" }, { membro_id: "m-outro", endpoint: "https://push/outro", p256dh: "p", auth: "a" }],
  };
  return {
    rpc: async () => ({ data: jaAvisou }),
    auth: { admin: { listUsers: async () => ({ data: { users: [{ id: "u-admin", email: "dono@x.com", email_confirmed_at: "2026-01-01" }, { id: "u-outro", email: "outro@x.com", email_confirmed_at: "2026-01-01" }] } }) } },
    from: (t: string) => ({
      select: () => ({
        in: async (col: string, valores: string[]) => ({ data: tabelas[t].filter((l) => valores.includes(String(l[col as keyof typeof l]))) }),
      }),
    }),
  } as unknown as SupabaseClient;
}

describe("avisarTentativaAdmin", () => {
  afterEach(() => vi.unstubAllEnvs());

  test("avisa só nos aparelhos dos admins, com e-mail e IP de quem tentou", async () => {
    vi.stubEnv("ADMIN_EMAILS", "dono@x.com");
    const enviar = vi.fn<(i: { endpoint: string }, carga: string) => Promise<void>>(async () => {});
    await avisarTentativaAdmin({ uid: "u-intruso", email: "intruso@x.com", ip: "1.2.3.4" }, { db: bancoFalso(), enviar });
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(enviar.mock.calls[0][0]).toMatchObject({ endpoint: "https://push/admin" });
    expect(JSON.parse(enviar.mock.calls[0][1]).corpo).toBe("intruso@x.com · IP 1.2.3.4");
  });

  test("não avisa visitante sem login nem repete na mesma hora", async () => {
    vi.stubEnv("ADMIN_EMAILS", "dono@x.com");
    const enviar = vi.fn<(i: { endpoint: string }, carga: string) => Promise<void>>(async () => {});
    await avisarTentativaAdmin({ uid: null, email: null, ip: "1.2.3.4" }, { db: bancoFalso(), enviar });
    await avisarTentativaAdmin({ uid: "u-intruso", email: "intruso@x.com", ip: "1.2.3.4" }, { db: bancoFalso({ jaAvisou: true }), enviar });
    expect(enviar).not.toHaveBeenCalled();
  });
});
