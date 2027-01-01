/* A casca (pagina, estilos, codigo) abre do celular na hora, mesmo sem Tailscale. O servidor troca __VERSAO__ por uma marca
   dos arquivos: mudou qualquer um, o celular baixa a casca nova inteira e usa na proxima abertura. Noites e contas nunca ficam aqui. */
const CASCA = 'sl-__VERSAO__';
const ARQ = ['/', '/css/base.css', '/css/telas.css', '/js/app.js', '/js/nucleo.js', '/js/sono.js', '/js/estado.js', '/js/caras.js', '/js/jardim.js', '/js/arranjo.js', '/js/plantas.js', '/js/solo.js', '/js/dormir.js', '/js/habitos.js', '/js/calendario.js', '/js/padroes.js', '/js/lembretes.js', '/js/jarros.js', '/js/fundos.js', '/js/imagem.js', '/js/resumo.js', '/js/ajustes.js', '/icones/icone.svg', '/icones/icone-192.png', '/manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CASCA).then((c) => c.addAll(ARQ.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CASCA).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !ARQ.includes(u.pathname)) return;
  e.respondWith(caches.open(CASCA).then((c) => c.match(u.pathname)).then((r) => r || fetch(e.request)));
});
/* lembretes: o servidor manda titulo e texto; tocar neles abre o app, mesmo sem Tailscale */
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch { /* aviso vazio: usa o texto padrao */ }
  e.waitUntil(self.registration.showNotification(d.title || 'Sleeptarium', { body: d.body || '', tag: d.tag || 'sleeptarium', silent: !!d.silent, icon: '/icones/icone-192.png', badge: '/icones/selo-96.png', lang: 'pt-BR' }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => { const c = l.find((x) => 'focus' in x); return c ? c.focus() : self.clients.openWindow('/#/dormir'); }));
});
