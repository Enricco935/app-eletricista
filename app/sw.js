// Guarda os arquivos do app para funcionar sem internet.
const VERSAO = 'v7';
const ARQUIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/base.css',
  './css/componentes.css',
  './css/folha.css',
  './css/formularios.css',
  './css/listas.css',
  './css/navegacao.css',
  './css/relatorio.css',
  './js/backup.js',
  './js/calc.js',
  './js/componentes.js',
  './js/db.js',
  './js/fmt.js',
  './js/folha.js',
  './js/icones.js',
  './js/main.js',
  './js/migracao.js',
  './js/navegacao.js',
  './js/resumos.js',
  './js/seletores.js',
  './js/ui.js',
  './js/telas/ajustes.js',
  './js/telas/contratantes.js',
  './js/telas/detalhe.js',
  './js/telas/formulario.js',
  './js/telas/gasto.js',
  './js/telas/gastos.js',
  './js/telas/inicio.js',
  './js/telas/itens.js',
  './js/telas/relatorio.js',
  './js/telas/servicos.js',
  './vendor/dexie.mjs',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Tenta a internet primeiro (sempre a versão mais nova); sem internet, usa o que está guardado.
  e.respondWith(caches.open(VERSAO).then(async c => {
    try {
      const resposta = await fetch(e.request, {cache: 'no-cache'});
      if (resposta.ok) c.put(e.request, resposta.clone());
      return resposta;
    } catch {
      return (await c.match(e.request)) || Response.error();
    }
  }));
});
