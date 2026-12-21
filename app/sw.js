// Guarda os arquivos do app para funcionar sem internet.
const VERSAO = 'v4';
const ARQUIVOS = [
  './', './index.html', './manifest.webmanifest',
  './css/base.css', './css/componentes.css', './css/navegacao.css', './css/relatorio.css',
  './js/main.js', './js/db.js', './js/calc.js', './js/fmt.js', './js/ui.js',
  './js/telas/inicio.js', './js/telas/servicos.js', './js/telas/formulario.js', './js/telas/detalhe.js',
  './js/telas/contratantes.js', './js/telas/ajustes.js', './js/telas/relatorio.js',
  './vendor/dexie.mjs', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Responde com o que está guardado (rápido, funciona offline) e atualiza o guardado em segundo plano.
  e.respondWith(caches.open(VERSAO).then(async c => {
    const guardado = await c.match(e.request);
    const rede = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => guardado);
    return guardado || rede;
  }));
});
