// 小遊戲共用：開場（快速領取／玩小遊戲）、計時、結算
// 獎勵規則集中在這裡，之後搬進遊戲時改成 story.js 的 economy 設定
window.MG = (() => {
  const BASE = 40;          // 快速領取：1 倍
  const MAX_MULT = 1.5;     // 小遊戲最好的表現：1.5 倍
  const FLOOR = true;       // 小遊戲最差也給 1 倍（玩輸不會比直接領少）

  const $ = s => document.querySelector(s);
  const box = () => $("#game");

  // 依表現（0～1）換算獎勵
  function reward(score) {
    const s = Math.max(0, Math.min(1, score));
    const mult = FLOOR ? 1 + (MAX_MULT - 1) * s : MAX_MULT * s;
    return { coins: Math.round(BASE * mult), mult: Math.round(mult * 100) / 100 };
  }

  // 開場畫面
  function intro({ title, place, desc, rules, start }) {
    document.title = title;
    box().innerHTML = `
      <h1>${title}</h1>
      <p class="sub">${place}<br>${desc}</p>
      <div class="paper"><span class="label">玩法</span><br>${rules}</div>
      <div class="row">
        <button class="btn" id="mg-quick">快速領取 ${BASE} 文</button>
        <button class="btn main gold" id="mg-play">玩小遊戲（最多 ${Math.round(BASE * MAX_MULT)} 文）</button>
      </div>`;
    $("#mg-quick").onclick = () => done(null);
    $("#mg-play").onclick = () => { box().innerHTML = ""; start(); };
  }

  // 結算；score 為 null 表示快速領取
  function done(score, detail = "") {
    const r = score === null ? { coins: BASE, mult: 1 } : reward(score);
    box().innerHTML = `
      <div class="result">
        <h1>${score === null ? "快速領取" : "工錢"}</h1>
        ${detail ? `<p class="sub">${detail}</p>` : ""}
        <div class="coins">${r.coins} 文</div>
        <div class="mult">${score === null ? "1 倍" : `表現 ${Math.round(score * 100)}%　→　${r.mult} 倍`}</div>
        <div class="row">
          <button class="btn" onclick="location.reload()">再玩一次</button>
          <button class="btn" onclick="location.href='index.html'">回到列表</button>
        </div>
      </div>`;
    // 測試紀錄（看平均分數用）
    try {
      const k = "mg_log_" + location.pathname.split("/").pop();
      const log = JSON.parse(localStorage.getItem(k) || "[]");
      log.push({ t: Date.now(), score, coins: r.coins });
      localStorage.setItem(k, JSON.stringify(log.slice(-50)));
    } catch (e) {}
  }

  // 倒數計時；回傳 { el, stop(), add(秒) }（add 負數＝扣時間）
  function timer(seconds, onEnd, onTick) {
    const bar = document.createElement("div");
    bar.className = "timer"; bar.innerHTML = "<i></i>";
    let t0 = performance.now(), alive = true;
    const tick = () => {
      if (!alive) return;
      const left = Math.max(0, Math.min(seconds, seconds - (performance.now() - t0) / 1000));
      bar.firstChild.style.width = (left / seconds * 100) + "%";
      bar.classList.toggle("low", left < seconds * 0.25);
      onTick && onTick(left);
      if (left <= 0) { alive = false; onEnd(); } else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return { el: bar, stop: () => { alive = false; }, add: sec => { t0 += sec * 1000; } };
  }

  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const flash = (el, ok) => { el.classList.remove("flash-ok", "flash-bad"); void el.offsetWidth; el.classList.add(ok ? "flash-ok" : "flash-bad"); };

  return { BASE, MAX_MULT, reward, intro, done, timer, pick, shuffle, flash, $ };
})();
