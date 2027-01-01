/* A casca (pagina, estilos, codigo) abre do celular na hora, mesmo sem Tailscale. O servidor troca __VERSAO__ por uma marca
   dos arquivos: mudou qualquer um, o celular baixa a casca nova inteira e usa na proxima abertura. Noites e contas nunca ficam aqui. */
const CASCA = 'sl-__VERSAO__';
const ARQ = ['/', '/css/base.css', '/css/telas.css', '/js/app.js', '/js/nucleo.js', '/js/sono.js', '/js/estado.js', '/js/caras.js', '/js/jardim.js', '/js/dormir.js', '/js/calendario.js', '/js/padroes.js', '/js/ajustes.js', '/icones/icone.svg', '/icones/icone-192.png', '/manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CASCA).then((c) => c.addAll(ARQ.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CASCA).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !ARQ.includes(u.pathname)) return;
  e.respondWith(caches.open(CASCA).then((c) => c.match(u.pathname)).then((r) => r || fetch(e.request)));
});
