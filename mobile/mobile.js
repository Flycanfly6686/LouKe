// ============================================================
//  樓客 手機版追加程式（只在 mobile 打包時加進去，不改 game/ 的檔案）
//  ・字級：手機上放大（原本 1em = 舞台寬 / 80）
//  ・聲音：iPhone 切回前景、靜音鍵、第一次觸控時把聲音喚醒
//  ・離線：註冊 service worker
// ============================================================
(function () {
  // ---- 聲音：記下遊戲建立的 AudioContext，之後才能喚醒 ----
  const Orig = window.AudioContext || window.webkitAudioContext;
  const ctxs = [];
  if (Orig) {
    const Wrapped = function (...a) { const c = new Orig(...a); ctxs.push(c); return c; };
    Wrapped.prototype = Orig.prototype;
    window.AudioContext = Wrapped; window.webkitAudioContext = Wrapped;
  }
  const wake = () => ctxs.forEach(c => { if (c.state !== "running" && c.state !== "closed") c.resume().catch(() => {}); });

  // iPhone 的靜音鍵會把網頁音效關掉；先播一段無聲的 <audio>，讓聲音走「媒體」通道
  let unlocked = false;
  function unlock() {
    wake();
    if (unlocked) return; unlocked = true;
    try {
      const a = document.createElement("audio");
      a.setAttribute("x-webkit-airplay", "deny"); a.preload = "auto"; a.loop = true; a.volume = 0.01;
      a.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
      a.play().catch(() => {});
    } catch (e) {}
  }
  ["touchend", "click"].forEach(ev => document.addEventListener(ev, unlock, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
  window.addEventListener("pageshow", wake);

  // 兩指縮放：關掉（雙擊放大由 CSS 的 touch-action: manipulation 處理，連點對話不會被吃掉）
  document.addEventListener("gesturestart", e => e.preventDefault());

  // ---- 版面：手機的字級由 mobile.css 決定；轉向後補發一次 resize，讓新手提示重新對位 ----
  window.addEventListener("orientationchange", () => setTimeout(() => window.dispatchEvent(new Event("resize")), 300));
  // 網址列收起／露出時，看得到的高度會變：補發 resize，讓遊戲依新的大小重排
  if (window.visualViewport) { let t = 0; visualViewport.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => window.dispatchEvent(new Event("resize")), 150); }); }
  window.addEventListener("load", () => {
    // 頂端列在客人資訊後面換行（手機版的 CSS 才會用到）
    const gi = document.getElementById("guest-info");
    if (gi && !(gi.nextElementSibling && gi.nextElementSibling.classList.contains("br"))) { const br = document.createElement("span"); br.className = "br"; gi.after(br); }
    // 直拿手機的提示
    const h = document.createElement("div"); h.id = "rotate-hint";
    h.innerHTML = '<div class="phone-icon"></div><div>請把手機轉成橫向</div><small>建議加入主畫面、戴耳機遊玩</small>';
    document.body.appendChild(h);
  });

  // ---- 離線：service worker ----
  const hasSW = "serviceWorker" in navigator && location.protocol !== "file:";
  if (hasSW) navigator.serviceWorker.register("sw.js").catch(() => {});

  // ---- 下載畫面：全部圖片下載完才能玩 ----
  //  game.js 原本一次 new Image() 兩百多張（約 45 MB），手機會卡住；改成這裡用 fetch 一次抓 4 張，只下載不解碼。
  //  抓到的檔案經過 sw 存進快取，之後顯示、離線遊玩都從快取拿；第二次開啟幾乎瞬間完成。
  //  ALL 由 build_mobile.py 填入：[[路徑, 位元組], ...]
  const ALL = __ALL_FILES__;
  window.LOUKE_PRELOAD = function () {};   // game.js 的預載交給下面的下載畫面

  const gate = document.createElement("div");
  gate.id = "dl-gate";
  gate.innerHTML = '<div class="dl-title">樓　客</div><div class="dl-bar"><div class="dl-fill"></div></div>' +
    '<div class="dl-text">準備中……</div><div class="dl-note">第一次開啟需要下載遊戲圖片，下載完之後可以離線遊玩</div>' +
    '<button class="dl-retry" hidden>重新下載</button>';
  document.body.appendChild(gate);
  const fill = gate.querySelector(".dl-fill"), text = gate.querySelector(".dl-text"), retryBtn = gate.querySelector(".dl-retry");
  const TOTAL = ALL.reduce((s, f) => s + f[1], 0), MB = b => (b / 1048576).toFixed(1);
  let doneBytes = 0;
  const show = () => {
    const p = TOTAL ? doneBytes / TOTAL : 1;
    fill.style.width = (p * 100).toFixed(1) + "%";
    text.textContent = `下載中　${Math.floor(p * 100)}%　（${MB(doneBytes)} / ${MB(TOTAL)} MB）`;
  };

  // 一個檔案：圖片快取裡已經有同一個版本（路徑＋雜湊）就跳過；沒有就下載、自己存進去。失敗重試兩次。
  //（自己存，不靠 sw 攔截，所以 sw 什麼時候接手都不會漏存；sw.js 用同樣的鍵讀）
  let imgCache = null;
  const get = async ([u, , hsh]) => {
    const key = new URL(u + "?h=" + hsh, location.href).href;
    if (imgCache && await imgCache.match(key).catch(() => null)) return true;
    for (let t = 0; t < 3; t++) {
      try {
        const r = await fetch(u + "?h=" + hsh);   // 帶雜湊：舊版 sw 認不得就會直接上網抓，不會拿到舊圖
        if (r.ok) {
          if (imgCache) await imgCache.put(key, r); else await r.blob();
          return true;
        }
      } catch (e) {}
      await new Promise(ok => setTimeout(ok, 800 * (t + 1)));
    }
    return false;
  };
  async function run(list) {
    const q = list.slice(), failed = [];
    retryBtn.hidden = true; show();
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (q.length) {
        const f = q.shift();
        if (await get(f)) { doneBytes += f[1]; show(); } else failed.push(f);
      }
    }));
    if (failed.length) {
      text.textContent = `有 ${failed.length} 個檔案下載失敗，請確認網路後重試`;
      retryBtn.hidden = false;
      retryBtn.onclick = () => run(failed);
      return;
    }
    fill.style.width = "100%"; text.textContent = "下載完成";
    gate.classList.add("done");
    setTimeout(() => gate.remove(), 600);
  }
  // 打開圖片快取（瀏覽器不支援、或是 file:// 開啟時就只下載不存）
  const openCache = async () => {
    try { if (hasSW && window.caches) imgCache = await caches.open("louke-img"); } catch (e) {}
  };
  // 已經裝過舊版：先問一下有沒有新版（離線或超過 5 秒就算了）。有的話等新版接手後重新整理，
  // 這次開啟就玩到新版，下載畫面也只會抓內容變了的圖
  const checkUpdate = async () => {
    if (!hasSW || !navigator.serviceWorker.controller) return;
    text.textContent = "檢查更新中……";
    try {
      const reg = await navigator.serviceWorker.ready;
      await Promise.race([reg.update(), new Promise(ok => setTimeout(ok, 5000))]);
      if (reg.installing || reg.waiting) {
        text.textContent = "發現新版本，更新中……";
        await Promise.race([
          new Promise(ok => navigator.serviceWorker.addEventListener("controllerchange", ok, { once: true })),
          new Promise(ok => setTimeout(ok, 20000)),
        ]);
        location.reload();
        return new Promise(() => {});   // 等重新整理，不往下跑
      }
    } catch (e) {}
  };
  checkUpdate().then(openCache).then(() => run(ALL));
})();
