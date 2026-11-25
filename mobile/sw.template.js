// 樓客 離線快取（由 build_mobile.py 產生；版本號變了就會重新下載）
const VERSION = "__VERSION__";
const FILES = __FILES__;
const CACHE = "louke-" + VERSION;

self.addEventListener("install", e => {
  // 一次一批慢慢抓，手機網路不穩時比較不會整個失敗
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (let i = 0; i < FILES.length; i += 12) {
      await Promise.all(FILES.slice(i, i + 12).map(f => c.add(f).catch(() => {})));
    }
    self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

// 先看快取，沒有再上網抓（抓到順便存起來）
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith((async () => {
    const hit = await caches.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(e.request);
      if (res.ok && new URL(e.request.url).origin === location.origin) (await caches.open(CACHE)).put(e.request, res.clone());
      return res;
    } catch (err) {
      return new Response("", { status: 504 });
    }
  })());
});
