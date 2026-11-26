// 樓客 離線快取（由 build_mobile.py 產生）
//  ・程式和開場檔案：放在 louke-<版本>，版本號變了就整批重抓（很小）
//  ・圖片：放在 louke-img，鍵是「路徑?h=內容雜湊」；發佈新版時只有內容變了的圖才要重新下載
//    圖片由 mobile.js 的下載畫面抓進來，這裡負責在遊戲要用時從快取拿
const VERSION = "__VERSION__";
const FILES = __FILES__;
const IMG = __IMG__;                       // { "assets/x.jpg": "雜湊", ... }
const CACHE = "louke-" + VERSION, IMG_CACHE = "louke-img";
const SCOPE = self.registration.scope;
const imgKey = rel => new URL(rel + "?h=" + IMG[rel], SCOPE).href;

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (let i = 0; i < FILES.length; i += 6) {
      // cache: "reload"：不要拿瀏覽器 HTTP 快取裡的舊檔（GitHub Pages 會讓檔案在瀏覽器留 10 分鐘）
      await Promise.all(FILES.slice(i, i + 6).map(f => fetch(f, { cache: "reload" })
        .then(r => r.ok ? c.put(f, r) : null).catch(() => {})));
    }
    self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && k !== IMG_CACHE) await caches.delete(k);
    // 圖片快取裡已經不用的舊版本刪掉
    const ic = await caches.open(IMG_CACHE), keep = new Set(Object.keys(IMG).map(imgKey));
    for (const req of await ic.keys()) if (!keep.has(req.url)) await ic.delete(req);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  const rel = url.pathname.startsWith(new URL(SCOPE).pathname) ? decodeURIComponent(url.pathname.slice(new URL(SCOPE).pathname.length)) : "";
  // 下載畫面指定了別的版本（新版剛發佈、這個 sw 還是舊的）：不攔，直接上網
  const want = url.searchParams.get("h");
  if (IMG[rel] && want && want !== IMG[rel]) return;
  // 圖片：用「路徑＋雜湊」找；沒有就上網抓，存起來
  if (IMG[rel]) {
    e.respondWith((async () => {
      const ic = await caches.open(IMG_CACHE), key = imgKey(rel);
      const hit = await ic.match(key);
      if (hit) return hit;
      try {
        const res = await fetch(key);   // 網址帶雜湊：不會拿到瀏覽器 HTTP 快取裡的舊圖
        if (res.ok) await ic.put(key, res.clone());
        return res;
      } catch (err) {
        return new Response("", { status: 504 });
      }
    })());
    return;
  }
  // 其他：先看快取，沒有再上網抓（抓到順便存起來）
  e.respondWith((async () => {
    const hit = await caches.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(e.request);
      if (res.ok) (await caches.open(CACHE)).put(e.request, res.clone());
      return res;
    } catch (err) {
      return new Response("", { status: 504 });
    }
  })());
});
