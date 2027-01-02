/* Cinémathèque — service worker
   - fichiers du site et movies.json : on demande au réseau s'il y a du nouveau (rien n'est retéléchargé si
     le fichier n'a pas changé) ; hors ligne, ou si le réseau traîne plus de 3 s, on prend la copie locale
   - scripts, styles et polices de la version en cours : copie locale tout de suite, vérifiée en arrière-plan
   - affiches TMDB : gardées en cache pour un affichage instantané et hors ligne */
const V = 32, SHELL = 'cine-shell-v' + V, IMG = 'cine-img-v2';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'assets/style.css', 'assets/references.js', 'assets/format.js', 'assets/app.js', 'assets/bingo.js',
  'assets/wishlist.js', 'assets/collection.js', 'assets/stats.js', 'assets/seance.js', 'assets/remplir.js', 'assets/mobile.js', 'assets/fonts/inter.woff2', 'assets/fonts/bebas-neue.woff2',
  'data/movies.json', 'assets/icons/icon-192.png'];
const MAX_IMG = 1400, WAIT = 3000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => { })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cine-') && ![SHELL, IMG].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function networkFirst(e) {
  const req = e.request, c = await caches.open(SHELL);
  const key = req.url.split(/[?#]/)[0]; // une seule copie par fichier, quel que soit le « ?v= »
  const saved = () => c.match(key).then(r => r || (req.mode === 'navigate' ? c.match('index.html') : undefined));
  const net = fetch(req.mode === 'navigate' ? req : new Request(req, { cache: 'no-cache' })).then(res => { if (res.ok) e.waitUntil(c.put(key, res.clone())); return res; });
  e.waitUntil(net.catch(() => { }));
  let timer;
  const slow = new Promise(ok => { timer = setTimeout(async () => { const r = await saved(); if (r) ok(r); }, WAIT); });
  try { return await Promise.race([net, slow]); }
  catch (err) { return (await saved()) || Response.error(); }
  finally { clearTimeout(timer); }
}
/* Seulement si la page demande bien cette version (?v=) : après une mise à jour, l'ancienne copie ne sert jamais */
async function cacheFirst(e) {
  const c = await caches.open(SHELL), key = e.request.url.split(/[?#]/)[0], hit = await c.match(key);
  if (!hit) return networkFirst(e);
  // après l'affichage : la vérification ne doit pas ralentir la collection ni les affiches
  e.waitUntil(new Promise(ok => setTimeout(ok, 4000)).then(() => fetch(new Request(key, { cache: 'no-cache' }))).then(res => res.ok && c.put(key, res)).catch(() => { }));
  return hit;
}
let trimTimer = null;
async function trim() {
  const c = await caches.open(IMG), ks = await c.keys();
  for (let i = 0; i < ks.length - MAX_IMG; i++) await c.delete(ks[i]);
}
async function image(req) {
  const c = await caches.open(IMG);
  const hit = await c.match(req.url);
  if (hit) return hit;
  try {
    // requête CORS : réponse lisible, donc mise en cache sans gonfler le quota
    const res = await fetch(req.url, { mode: 'cors', credentials: 'omit' });
    if (res.ok) { c.put(req.url, res.clone()); clearTimeout(trimTimer); trimTimer = setTimeout(trim, 5000); }
    return res;
  } catch (e) {
    return fetch(req); // le serveur n'accepte pas le CORS : chargement normal, sans cache
  }
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === location.origin) { if (!/\/(api|data\/sauvegardes)\//.test(u.pathname)) e.respondWith(u.search === '?v=' + V || /\.woff2$/.test(u.pathname) ? cacheFirst(e) : networkFirst(e)); return; }
  if (/(^|\.)(themoviedb\.org|tmdb\.org)$/.test(u.hostname) && req.destination === 'image') { e.respondWith(image(req)); }
});
