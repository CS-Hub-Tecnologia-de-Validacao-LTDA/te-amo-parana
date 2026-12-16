// Service Worker minimalista (zero dependências) para resiliência em 3G/4G rural.
// Estratégia conservadora: rede-primeiro para HTML/JSON (sempre reflete o último deploy quando online)
// e cache-primeiro apenas para ativos imutáveis com hash (/assets/*, /fontes/*) e fotos visitadas.
const CACHE_NOME = 'te-amo-pr-v1';
const BASE = '/te-amo-parana';
const MAX_FOTOS_CACHE = 120;

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NOME).then((c) => c.addAll([`${BASE}/`, `${BASE}/busca.json`]).catch(() => {})),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((chaves) => Promise.all(chaves.filter((k) => k !== CACHE_NOME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function podarCacheFotos(cache) {
  const keys = await cache.keys();
  const fotos = keys.filter((req) => new URL(req.url).pathname.startsWith(`${BASE}/fotos/`));
  if (fotos.length <= MAX_FOTOS_CACHE) return;
  const excesso = fotos.slice(0, fotos.length - MAX_FOTOS_CACHE);
  await Promise.all(excesso.map((k) => cache.delete(k)));
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(`${BASE}/`)) return;
  if (url.pathname.startsWith('/uso-externo/')) return;

  const ehImutavel =
    url.pathname.startsWith(`${BASE}/assets/`) ||
    url.pathname.startsWith(`${BASE}/fontes/`) ||
    url.pathname.startsWith(`${BASE}/fotos/`);

  if (ehImutavel) {
    event.respondWith(
      caches.open(CACHE_NOME).then(async (cache) => {
        const hit = await cache.match(request);
        if (hit) return hit;
        const resp = await fetch(request);
        if (resp.ok && resp.type === 'basic') {
          void cache.put(request, resp.clone()).then(() => {
            if (url.pathname.startsWith(`${BASE}/fotos/`)) return podarCacheFotos(cache);
          });
        }
        return resp;
      }),
    );
    return;
  }

  const ehHtmlOuDados =
    request.mode === 'navigate' ||
    url.pathname.startsWith(`${BASE}/dados/`) ||
    url.pathname.startsWith(`${BASE}/geo/`) ||
    url.pathname === `${BASE}/busca.json` ||
    url.pathname === `${BASE}/busca-trabalhos.json`;

  if (ehHtmlOuDados) {
    event.respondWith(
      fetch(request)
        .then((resp) => {
          if (resp.ok && resp.type === 'basic') {
            const copia = resp.clone();
            void caches.open(CACHE_NOME).then((c) => c.put(request, copia));
          }
          return resp;
        })
        .catch(() => caches.match(request)),
    );
  }
});
