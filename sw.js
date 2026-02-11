/* Kavico Service Worker (v254)
   Goals:
   - Prevent stale JS/CSS/HTML during development.
   - Keep light caching for images/fonts in production.
   - Safe update + easy reset via ?reset=1 (handled in app.min.js).
*/
const HOST = (self.location && self.location.hostname) ? self.location.hostname : '';
const IS_LOCAL_DEV =
  (HOST === 'localhost' || HOST === '127.0.0.1' || HOST === '0.0.0.0' ||
   HOST.endsWith('.local') || /^192\.168\./.test(HOST) || /^10\./.test(HOST) ||
   /^172\.(1[6-9]|2\d|3[0-1])\./.test(HOST));

const SEARCH = (self.location && self.location.search) ? self.location.search : '';
const DEV_MODE = IS_LOCAL_DEV || /\bdev=255\b/.test(SEARCH);

const VERSION = 'kavico-v255';
const RUNTIME = 'runtime-' + VERSION;
const IMG_CACHE = 'img-' + VERSION;
const FONT_CACHE = 'font-' + VERSION;

const SCOPE = (self.registration && self.registration.scope) ? self.registration.scope : self.location.href;
const OFFLINE_URL = new URL('offline/index.html', SCOPE).toString();

self.addEventListener('message', (event) => {
  try{
    if(event && event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
    if(event && event.data && event.data.type === 'CLEAR_CACHES'){
      event.waitUntil((async()=>{
        const keys = await caches.keys();
        await Promise.all(keys.map(k=>caches.delete(k)));
      })());
    }
  }catch(e){}
});

self.addEventListener('install', (event) => {
  // Keep dev iteration snappy: do NOT precache app HTML/CSS/JS.
  // We only precache the offline fallback so document navigation has a reliable last resort.
  event.waitUntil((async()=>{
    try{
      const cache = await caches.open(RUNTIME);
      await cache.add(OFFLINE_URL);
    }catch(e){}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async()=>{
    // Cleanup old caches
    const keys = await caches.keys();
    await Promise.all(keys.map((k)=>{
      if(![RUNTIME, IMG_CACHE, FONT_CACHE].includes(k)) return caches.delete(k);
    }));
    await self.clients.claim();
  })());
});

function isCacheableImage(req){
  return req.destination === 'image' || /\.(png|jpg|jpeg|webp|gif|svg)$/i.test(req.url);
}
function isCacheableFont(req){
  return req.destination === 'font' || /\.(woff2?|ttf|otf)$/i.test(req.url);
}
function isDoc(req){ return req.mode === 'navigate' || req.destination === 'document'; }
function isScriptOrStyle(req){ return req.destination === 'script' || req.destination === 'style'; }

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Only handle same-origin
  if(url.origin !== self.location.origin) return;

  // Dev mode: never cache HTML/CSS/JS; always go to network
  if(DEV_MODE && (isDoc(req) || isScriptOrStyle(req))){
    event.respondWith(fetch(req, {cache:'no-store'}).catch(()=>fetch(req)));
    return;
  }

  // Documents: network-first with fallback (no long-term cache)
  if(isDoc(req)){
    event.respondWith((async()=>{
      try{
        const fresh = await fetch(req, {cache:'no-store'});
        return fresh;
      }catch(e){
        // Try a cached copy only if available
        const cached = await caches.match(req);
        if(cached) return cached;
        // Last resort: offline page if exists
        const off = await caches.match(OFFLINE_URL);
        return off || Response.error();
      }
    })());
    return;
  }

  // Scripts/styles: network-first + short runtime cache in prod
  if(isScriptOrStyle(req)){
    event.respondWith((async()=>{
      try{
        const fresh = await fetch(req, {cache:'no-store'});
        // Optionally cache in prod (not in dev)
        if(!DEV_MODE){
          const cache = await caches.open(RUNTIME);
          cache.put(req, fresh.clone());
        }
        return fresh;
      }catch(e){
        const cached = await caches.match(req);
        return cached || Response.error();
      }
    })());
    return;
  }

  // Images: cache-first
  if(isCacheableImage(req)){
    event.respondWith((async()=>{
      const cache = await caches.open(IMG_CACHE);
      const hit = await cache.match(req);
      if(hit) return hit;
      const res = await fetch(req);
      if(res && res.ok) cache.put(req, res.clone());
      return res;
    })());
    return;
  }

  // Fonts: cache-first
  if(isCacheableFont(req)){
    event.respondWith((async()=>{
      const cache = await caches.open(FONT_CACHE);
      const hit = await cache.match(req);
      if(hit) return hit;
      const res = await fetch(req);
      if(res && res.ok) cache.put(req, res.clone());
      return res;
    })());
    return;
  }

  // Default: network
  event.respondWith(fetch(req));
});
