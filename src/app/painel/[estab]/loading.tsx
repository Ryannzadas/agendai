/** Aparece na hora ao trocar de tela no painel, enquanto os dados chegam. */
export default function Carregando() {
  return (
    <div className="flex max-w-2xl animate-pulse flex-col gap-5" aria-busy="true" aria-label="Carregando">
      <div className="h-9 w-64 rounded-xl bg-linha" />
      <div className="h-5 w-96 max-w-full rounded-lg bg-linha/70" />
      <div className="flex flex-col gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-16 rounded-2xl border border-linha bg-cartao" />
        ))}
      </div>
    </div>
  );
}
