/* G-Harmonium service worker
 *
 * Caches
 *   harmonium-shell-<VERSION>  app shell (html, manifest, icons). Replaced on every release.
 *   harmonium-runtime-v1       samples + web fonts. Survives releases so nobody re-downloads audio.
 *
 * Strategies
 *   page navigations / shell files  network-first (revalidated, never served stale from the HTTP cache),
 *                                   falling back to the cached copy when offline
 *   Freesound samples, font files   cache-first
 *   Google Fonts CSS                stale-while-revalidate
 *
 * RELEASING: bump VERSION below whenever any shell file changes (index.html, manifest.json, icons).
 */
const VERSION = 'v6';

const SHELL_CACHE   = `harmonium-shell-${VERSION}`;
const RUNTIME_CACHE = 'harmonium-runtime-v1';
const KEEP          = [SHELL_CACHE, RUNTIME_CACHE];

const scope = self.registration.scope;                 // e.g. https://user.github.io/Gyro-Harmonium/
const INDEX = new URL('./index.html', scope).href;
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
].map(p => new URL(p, scope).href);

const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;600&family=IM+Fell+English:ital@0;1&display=swap';

/* ── install: precache the shell (bypassing the HTTP cache), fonts best-effort ── */
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL_CACHE);
    await shell.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })));

    // Fonts must never block the install (offline / blocked Google), so they are best-effort.
    try {
      const runtime = await caches.open(RUNTIME_CACHE);
      const res = await fetch(FONT_CSS);
      if (res.ok) {
        const css = await res.clone().text();
        await runtime.put(FONT_CSS, res);
        const files = [...css.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
        await Promise.allSettled(files.map(async u => {
          if (await runtime.match(u)) return;
          const r = await fetch(u);
          if (r.ok) await runtime.put(u, r);
        }));
      }
    } catch (_) { /* fonts fall back to the system serif */ }

    await self.skipWaiting();
  })());
});

/* ── activate: drop old shell caches, take control of open pages ── */
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(
      names.filter(n => n.startsWith('harmonium-') && !KEEP.includes(n)).map(n => caches.delete(n))
    );
    await self.clients.claim();
  })());
});

/* ── page → worker messages ── */
self.addEventListener('message', event => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
  if (data.type === 'CACHE_URLS' && Array.isArray(data.urls)) {
    event.waitUntil((async () => {
      const runtime = await caches.open(RUNTIME_CACHE);
      await Promise.allSettled(data.urls.map(async u => {
        if (await runtime.match(u)) return;
        const r = await fetch(u);
        if (r.ok) await runtime.put(u, r);
      }));
    })());
  }
});

/* ── fetch ── */
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Page navigations: always map to the cached index.html when offline
  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req.url, INDEX));
    return;
  }

  // Same-origin shell files
  if (url.origin === location.origin) {
    event.respondWith(networkFirst(req.url, req.url));
    return;
  }

  // Freesound samples + font files: immutable, cache-first
  if (url.hostname.endsWith('freesound.org') || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(cacheFirst(req));
    return;
  }

  // Font stylesheet: serve instantly, refresh in the background
  if (url.hostname === 'fonts.googleapis.com') {
    event.respondWith(staleWhileRevalidate(req));
    return;
  }
  // anything else: leave to the browser
});

async function networkFirst(fetchUrl, cacheKey) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    // no-cache = revalidate with the server, so GitHub Pages' 10-minute max-age can't serve a stale build
    const res = await fetch(fetchUrl, { cache: 'no-cache' });
    if (res.ok) cache.put(cacheKey, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(cacheKey, { ignoreSearch: true });
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(RUNTIME_CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(RUNTIME_CACHE);
  const hit = await cache.match(req);
  const refresh = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; });
  if (hit) { refresh.catch(() => {}); return hit; }
  return refresh;
}
