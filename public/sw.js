// Agendaí: service worker só para os avisos no celular do painel.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (evento) => {
  let dados = { titulo: "Agendaí", corpo: "", url: "/painel" };
  try {
    dados = { ...dados, ...evento.data.json() };
  } catch {}
  evento.waitUntil(
    self.registration.showNotification(dados.titulo, {
      body: dados.corpo,
      icon: "/icones/icon-192.png",
      badge: "/icones/badge-96.png",
      data: { url: dados.url },
      tag: dados.url,
    }),
  );
});

self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  const url = new URL(evento.notification.data?.url || "/painel", self.location.origin).href;
  evento.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((abas) => {
      for (const aba of abas) {
        if (aba.url.startsWith(self.location.origin) && "focus" in aba) {
          aba.navigate(url);
          return aba.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
