"use client";

import { useState } from "react";
import { criarClienteNavegador } from "@/lib/supabase/client";

export function Formulario({ volta }: { volta: string }) {
  const [email, setEmail] = useState("");
  const [estado, setEstado] = useState<"livre" | "enviando" | "enviado" | "erro">("livre");
  const retorno = () => `${location.origin}/auth/callback?volta=${encodeURIComponent(volta)}`;

  async function google() {
    await criarClienteNavegador().auth.signInWithOAuth({ provider: "google", options: { redirectTo: retorno() } });
  }

  async function link(e: React.FormEvent) {
    e.preventDefault();
    setEstado("enviando");
    const { error } = await criarClienteNavegador().auth.signInWithOtp({ email, options: { emailRedirectTo: retorno() } });
    setEstado(error ? "erro" : "enviado");
  }

  if (estado === "enviado")
    return (
      <p className="text-center">
        Pronto! Abra o e-mail que enviamos para <b>{email}</b> e toque no link para entrar.
      </p>
    );

  return (
    <div className="flex w-full flex-col gap-4">
      <button onClick={google} className="h-12 rounded-full border border-black/15 font-bold dark:border-white/20">
        Entrar com Google
      </button>
      <div className="text-center text-sm opacity-60">ou receba um link por e-mail</div>
      <form onSubmit={link} className="flex flex-col gap-3">
        <label htmlFor="email" className="text-sm font-bold">
          E-mail
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-12 rounded-xl border border-black/20 px-4 text-base dark:border-white/20 dark:bg-transparent"
        />
        <button disabled={estado === "enviando"} className="h-12 rounded-full bg-[#ff5a1f] font-bold text-white disabled:opacity-60">
          {estado === "enviando" ? "Enviando…" : "Enviar link de acesso"}
        </button>
        {estado === "erro" && <p className="text-sm text-red-600">Não deu para enviar agora. Confira o e-mail e tente de novo em alguns minutos.</p>}
      </form>
    </div>
  );
}
