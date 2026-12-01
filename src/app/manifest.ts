import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Agendaí",
    short_name: "Agendaí",
    description: "Sua agenda de atendimentos, com aviso a cada novo horário.",
    start_url: "/painel",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ff5a1f",
    lang: "pt-BR",
    icons: [
      { src: "/icones/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icones/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icones/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
