type Props = {
  /** "completo": balão + palavra; "marca": só o balão. */
  variante?: "completo" | "marca";
  className?: string;
};

const SLOTS = [0, 1, 2].flatMap((i) => [0, 1].map((j) => ({ x: 24 + i * 19, y: 38 + j * 17, destaque: i === 2 && j === 0 })));

/** Balão-agenda: balão de conversa com argolas de calendário e um horário destacado. */
export function MarcaAgendai({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <path d="M24 20H76A14 14 0 0 1 90 34V66A14 14 0 0 1 76 80H42L24 94V80A14 14 0 0 1 10 66V34A14 14 0 0 1 24 20Z" fill="#ff5a1f" />
      <rect x="28" y="8" width="9" height="20" rx="4.5" fill="#ff5a1f" />
      <rect x="63" y="8" width="9" height="20" rx="4.5" fill="#ff5a1f" />
      {SLOTS.map((s) => (
        <rect key={`${s.x}-${s.y}`} x={s.x} y={s.y} width="13" height="11" rx="3" fill={s.destaque ? "#17120f" : "#ffffff"} fillOpacity={s.destaque ? 1 : 0.55} />
      ))}
    </svg>
  );
}

export function Logo({ variante = "completo", className }: Props) {
  if (variante === "marca") return <MarcaAgendai className={className} />;
  return (
    <span className={`inline-flex items-center gap-2 font-extrabold tracking-[-0.04em] ${className ?? ""}`} aria-label="Agendaí">
      <MarcaAgendai className="h-[1.25em] w-[1.25em] shrink-0" />
      <span aria-hidden="true">
        agenda<span className="text-[#ff5a1f]">í</span>
      </span>
    </span>
  );
}
