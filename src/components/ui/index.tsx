import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

const junta = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

type Variante = "principal" | "escuro" | "contorno" | "texto";
const VARIANTES: Record<Variante, string> = {
  principal: "bg-principal text-sobre-principal",
  escuro: "bg-tinta text-fundo",
  contorno: "border border-linha bg-cartao text-tinta",
  texto: "text-suave underline underline-offset-4",
};

export function Botao({ variante = "principal", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return (
    <button
      {...p}
      className={junta(
        "inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-extrabold whitespace-nowrap transition-transform active:scale-[0.97] disabled:opacity-50 disabled:active:scale-100",
        VARIANTES[variante],
        className,
      )}
    />
  );
}

export function Campo({ rotulo, erro, dica, id, className, ...p }: InputHTMLAttributes<HTMLInputElement> & { rotulo: string; erro?: string; dica?: string; id: string }) {
  return (
    <div className={junta("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-bold">
        {rotulo}
      </label>
      <input
        id={id}
        {...p}
        aria-invalid={!!erro}
        className="h-12 rounded-xl border border-linha bg-cartao px-4 text-base outline-none focus:border-principal aria-[invalid=true]:border-perigo"
      />
      {dica && !erro && <p className="text-xs text-suave">{dica}</p>}
      {erro && <p className="text-sm text-perigo">{erro}</p>}
    </div>
  );
}

export function AreaTexto({ rotulo, id, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement> & { rotulo: string; id: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {rotulo}
      </label>
      <textarea id={id} {...p} className="min-h-24 rounded-xl border border-linha bg-cartao px-4 py-3 text-base outline-none focus:border-principal" />
    </div>
  );
}

export function Cartao({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={junta("rounded-2xl border border-linha bg-cartao p-4", className)}>{children}</div>;
}

export function Chip({ ativo, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { ativo?: boolean }) {
  return (
    <button
      {...p}
      aria-pressed={ativo}
      className={junta(
        "rounded-full border px-3.5 py-1.5 text-sm font-bold transition-colors",
        ativo ? "border-tinta bg-tinta text-fundo" : "border-linha bg-cartao text-tinta",
        className,
      )}
    />
  );
}

export function Aviso({ tipo = "info", children }: { tipo?: "info" | "erro" | "ok"; children: ReactNode }) {
  const cor = tipo === "erro" ? "border-perigo/30 text-perigo" : tipo === "ok" ? "border-sucesso/30 text-sucesso" : "border-linha text-suave";
  return <p className={junta("rounded-xl border px-4 py-3 text-sm", cor)}>{children}</p>;
}
