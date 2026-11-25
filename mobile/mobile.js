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
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
