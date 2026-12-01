/** Selo "Desenvolvido por Hydra Labs" (rodapé). Troca entre a versão clara e a escura conforme o tema. */
export function SeloHydra({ className }: { className?: string }) {
  return (
    <a href="https://hydra-labs-studio.vercel.app" target="_blank" rel="noopener" className={`inline-block opacity-80 transition-opacity hover:opacity-100 ${className ?? ""}`}>
      <picture>
        <source srcSet="/hydra-labs-selo-escuro.svg" media="(prefers-color-scheme: dark)" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/hydra-labs-selo-claro.svg" alt="Desenvolvido por Hydra Labs" width={196} height={28} />
      </picture>
    </a>
  );
}
