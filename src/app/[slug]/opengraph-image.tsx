import { ImageResponse } from "next/og";
import { carregarVitrine } from "@/lib/agenda";
import { corSobre } from "@/lib/clima/contraste";
import { criarClienteAdmin } from "@/lib/supabase/admin";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Agende seu horário pelo Agendaí";

/** Plus Jakarta Sans 800 (TTF) do Google Fonts; se falhar, a imagem sai com a fonte padrão. */
async function fonte(): Promise<ArrayBuffer | null> {
  try {
    const css = await (await fetch("https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@800&display=swap", { cache: "force-cache" })).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:truetype|opentype)'\)/)?.[1];
    return url ? await (await fetch(url, { cache: "force-cache" })).arrayBuffer() : null;
  } catch {
    return null;
  }
}

const BALAO = "M24 20H76A14 14 0 0 1 90 34V66A14 14 0 0 1 76 80H42L24 94V80A14 14 0 0 1 10 66V34A14 14 0 0 1 24 20Z";

/** Prévia do link (WhatsApp, Instagram): uma folha de folhinha com o nome do estabelecimento na cor dele. */
export default async function Imagem({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const v = await carregarVitrine(criarClienteAdmin(), slug);
  const nome = v?.nome ?? "Agendaí";
  const cor = v?.tema?.cores.principal ?? v?.cor ?? "#ff5a1f";
  const fundo = v?.tema?.cores.fundo ?? "#f7f4f2";
  const tinta = v?.tema?.cores.texto ?? "#17120f";
  const jakarta = await fonte();

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: fundo, padding: 56, gap: 48, alignItems: "center", fontFamily: jakarta ? "Jakarta" : "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 380, height: 470, background: "#ffffff", borderRadius: 24, boxShadow: "0 20px 40px -20px #17120f80", overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "center", background: cor, color: corSobre(cor), fontSize: 30, fontWeight: 800, letterSpacing: 3, padding: "22px 0 14px" }}>AGENDA</div>
          <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center" }}>
            <svg width="190" height="190" viewBox="0 0 100 100">
              <path d="M18 52 L42 74 L84 28" fill="none" stroke="#17120f" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div style={{ display: "flex", justifyContent: "center", paddingBottom: 30, fontSize: 28, fontWeight: 800, color: cor, letterSpacing: 3 }}>HORÁRIO MARCADO</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 24 }}>
          <div style={{ fontSize: nome.length > 24 ? 64 : 80, fontWeight: 800, color: tinta, lineHeight: 1.05, letterSpacing: -2 }}>{nome}</div>
          <div style={{ fontSize: 40, color: "#6b625d" }}>Agende seu horário em poucos toques</div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 24 }}>
            <svg width="56" height="56" viewBox="0 0 100 100">
              <path d={BALAO} fill="#ff5a1f" />
              <rect x="28" y="8" width="9" height="20" rx="4.5" fill="#ff5a1f" />
              <rect x="63" y="8" width="9" height="20" rx="4.5" fill="#ff5a1f" />
              <rect x="62" y="38" width="13" height="11" rx="3" fill="#17120f" />
            </svg>
            <div style={{ display: "flex", fontSize: 44, fontWeight: 800, color: "#17120f", letterSpacing: -1.5 }}>
              agenda<span style={{ color: "#ff5a1f" }}>í</span>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: jakarta ? [{ name: "Jakarta", data: jakarta, weight: 800, style: "normal" }] : undefined },
  );
}
