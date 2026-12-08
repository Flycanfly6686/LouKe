// 整局模擬機器人：由 tools/check/sim.py 載入（網址 #sim_<策略>_<局數>_12）
// 策略 A＝主線（經營、處置畫皮、追真相）、B＝戀愛（輪流追所有可戀愛的人、能召集就召集）、C＝混亂
// 機器人看得到誰是畫皮（A、B 會處置），所以數字偏樂觀；適合比較改版前後的差異、抓錯誤和卡住。
// 結尾輸出一行 [SIM] {…}（單引號 JSON）給 sim.py 統計；[E]/[W] 是台詞檢查，[STUCK] 是卡住。
(async () => {
  const sc = location.hash.slice(1);
  if (!sc.startsWith("sim_")) return;
  const [, STRAT, NG, MODE] = sc.split("_");
  const GAMES = +NG || 1;
  const $ = id => document.getElementById(id);
  const S = ms => new Promise(r => setTimeout(r, ms));
  const vis = id => $(id) && !$(id).classList.contains("hidden");
  const btns = () => [...document.querySelectorAll("#actions button")].filter(b => !b.disabled);
  const btn = l => btns().find(b => b.textContent.startsWith(l));
  const R = a => a[Math.floor(Math.random() * a.length)];
  const rnd = () => Math.random();
  const D = () => window.__debug && window.__debug.G;
  const ST = window.STORY;
  // 小遊戲：機器人不會玩，直接給隨機結果
  window.Cups.play = async () => Math.random() < 0.33;
  window.Fishing.play = async o => ({ catches: Array.from({ length: o.casts }, () => Math.random() < 0.6 ? ["crucian", "carp", "sandal"][Math.floor(Math.random() * 3)] : null).filter(Boolean), hand: false, used: o.casts });

  const out = m => console.log(m);
  window.onerror = (m, s, l, c, e) => out("[ERR] " + m + " @" + l + " " + (e && e.stack));
  window.addEventListener("unhandledrejection", e => out("[ERR] reject " + (e.reason && e.reason.stack || e.reason)));
  localStorage.setItem("louke_guide", "seen");
  localStorage.setItem("louke_coach", "off");
  await S(300);

  // ---------- 記錄＋檢查每一句 ----------
  const tag = () => { const G = D(); if (!G) return "標題"; return `N${G.night} ${G.phase}${G.out ? " 鎮上:" + (G.townAt || "地圖") : " " + G.loc}`; };
  const nameOf = id => (ST.people[id] || {}).name;
  const pastRe = /釘|塌|臉皮|燒|火光|不在了的|死|屍|埋|墳|殺|走了|不在了|那天|以前|記得|當年|魂|亡|葬|祭|靈|牌位|遺|生前|那時|從前|回來|叩門|門外|沒能撐過去|再也沒有醒來|拖回房裡|發現了|辦不成了|已經不在|包袱裡/;
  const seen = new Set(), issues = new Set();
  let nightKey = "";
  const issue = (lv, rule, who, text, extra = "") => {
    const k = rule + "|" + extra + "|" + String(text).slice(0, 40);
    if (issues.has(k)) return; issues.add(k);
    out(`[${lv}] ${rule}${extra ? "（" + extra + "）" : ""} | ${tag()} | ${who || "旁白"}：${String(text).replace(/\n/g, " / ")}`);
  };
  let prevWho = "";
  window.__onLine = (who, text) => {
    const G = D();
    const afterLetter = prevWho === "遺物"; prevWho = who;       // 遺物裡沒寄出的信：死者的名字唸信，不算說話
    if (!text || (!String(text).trim() && text !== " ")) issue("E", "空白台詞", who, text);   // 單一空白：鎮上做完事回到選單，刻意不重播地點描述
    if (/\{[a-zA-Z][\w:,]*\}|【|】|undefined|NaN|\[object|null/.test(text)) issue("E", "沒替換掉的符號", who, text);
    if (!G || G.phase === "end") return;
    const people = Object.values(G.people);
    const sp = people.find(p => ST.people[p.id] && (ST.people[p.id].name === who || ST.people[p.id].fullName === who));
    if (sp && ["dead", "murdered"].includes(sp.status) && !sp.ghost && !afterLetter) issue("W", "死掉的人在說話", who, text, nameOf(sp.id));
    if (sp && sp.status === "locked" && G.phase === "day" && !/柴房|門縫|門板|隔著/.test(text)) issue("W", "關在柴房的人在說話", who, text, nameOf(sp.id));
    for (const p of people) {
      const d = ST.people[p.id]; if (!d || d.kind === "passer") continue;
      const n = d.name; if (!n || n.length < 2 || n === who || !String(text).includes(n)) continue;
      if (["dead", "murdered"].includes(p.status) && !pastRe.test(text)) issue("W", "提到已經死的人", who, text, n + "：" + p.status);
      else if (p.status === "out" && !p.met && !p.knockNight && !p.ghost) issue("W", "提到還沒來過的人", who, text, n);
      else if (["gone", "refused"].includes(p.status) && !pastRe.test(text) && G.phase === "day") issue("I", "提到已經離開的人", who, text, n + "：" + p.status);
    }
    const nk = G.night + G.phase; if (nk !== nightKey) { nightKey = nk; seen.clear(); }
    const k = (who || "") + "|" + text;
    if (String(text).length > 10 && seen.has(k)) issue("I", "同一段時間重複出現", who, text);
    seen.add(k);
  };

  // ---------- 點擊（記錄下來，讀紀錄的人才知道玩家做了什麼） ----------
  const recent = [];      // 最近按過的按鈕（跑滿步數時印出來找鬼打牆）
  const click = (b, why = "") => { if (!b) return false; recent.push(b.textContent.slice(0, 12)); if (recent.length > 30) recent.shift(); b.click(); return true; };
  const pump = () => {
    if (vis("confirm")) { out(`[C] ${tag()} ▶ 確認：${$("confirm-text").textContent.replace(/\n/g, " / ")} → ${$("confirm-yes").textContent}`); $("confirm-yes").click(); return true; }
    if (vis("doc-modal")) { out(`[DOC] ${tag()} | ${$("doc-modal").textContent.replace(/\s+/g, " ").slice(0, 300)}`); $("btn-doc-close").click(); return true; }
    if (vis("panel-modal")) { $("btn-panel-close").click(); return true; }
    if (vis("narration")) { $("narration").click(); return true; }
    if (document.querySelector("#dialog .next")) { $("dialog").click(); return true; }
    if (document.querySelector("#stage.hands-view") && $("btn-hands-back")) { $("btn-hands-back").click(); return true; }
    return false;
  };
  const wait = async (n = 8) => { for (let i = 0; i < n; i++) { await S(40); if (pump()) i = 0; } };
  const figOf = id => document.querySelector(`#figures .fig[data-id="${id}"]`);
  const hereIds = () => [...document.querySelectorAll("#figures .fig[data-id]")].map(f => f.dataset.id);

  // ---------- 作弊（A、B：保證撐得到後面，才測得到後段劇情） ----------
  let cheatNight = 0;
  const cheat = G => {
    if (cheatNight === G.night) return;
    if (STRAT === "C") { cheatNight = G.night; G.items.peach = Math.max(G.items.peach, 1); return; }   // C：只給桃木釘，才會錯殺
    cheatNight = G.night; return;
    // A：每天多給一條關於自己的疑點，才走得到主線後段
    if (STRAT === "A" && G.truth) { const left = Object.keys(ST.truth.clues).filter(k => !G.truth.pts.includes(k)); if (left.length) G.truth.pts.push(R(left)); }
    G.coins = Math.max(G.coins, 350); G.food = Math.max(G.food || 0, 40);
    const it = G.items; it.talisman = Math.max(it.talisman, 2); it.peach = Math.max(it.peach, 2); it.oil = Math.max(it.oil, 3); it.salt = Math.max(it.salt, 2); it.lock = Math.max(it.lock, 1);
  };

  // ---------- 叩門 ----------
  async function door(G) {
    const p = Object.values(G.people).find(x => x._resolve);
    if (p && rnd() < 0.5) { click(btn("查看路引")); await wait(); }
    if (p && rnd() < 0.3 && btn("舉燈照臉")) { click(btn("舉燈照臉")); await wait(); }
    const fake = p && p.fake;
    const admit = STRAT === "C" ? rnd() < 0.85 : fake ? rnd() < (STRAT === "A" ? 0.15 : 0.08) : true;
    0 && out(`[D] ${tag()} 叩門：${p ? nameOf(p.id) + (fake ? "（畫皮）" : "（真人）") : "?"} → ${admit ? "開門" : "拒之門外"}`);
    click(btn(admit ? "開門" : "拒之門外"));
    await wait();
  }

  // ---------- 白天 ----------
  async function moveTo(loc) {
    if (!click(btn("客棧地圖"))) return;
    await S(250);
    const cells = [...document.querySelectorAll("#panel-body button[data-loc]")];
    const c = cells.find(x => x.dataset.loc === loc) || R(cells);
    if (c) { out(`[C] ${tag()} ▶ 走到 ${c.dataset.loc}`); c.click(); }
    await wait();
  }
  async function person(id, prefer) {
    const f = figOf(id); if (!f) return;
    f.click(); await S(200);
    let b = btns();
    let pick = b.find(x => x.classList.contains("quest"));
    if (!pick) for (const re of prefer || []) { pick = b.find(x => re.test(x.textContent) || (re.source === "LOVE" && x.classList.contains("love"))); if (pick) break; }
    if (!pick) {
      const pool = b.filter(x => !/返回|處置|桃木|跟蹤/.test(x.textContent));
      pick = pool.length && rnd() < 0.85 ? R(pool) : btn("返回");
    }
    click(pick, nameOf(id));
    await wait();
    if (btn("返回") && rnd() < 0.6) { click(btn("返回")); await wait(); }
  }
  async function dispose(id) {
    const G = D(), p = G.people[id];
    const f = figOf(id); if (!f) return;
    f.click(); await S(200);
    if (!click(btn("處置"), "處置 " + nameOf(id))) return;
    await S(200);
    let opts;
    if (!p.known && btn("貼硃砂符")) opts = ["貼硃砂符"];
    else opts = STRAT === "C" ? ["桃木釘", "桃木釘", "桃木釘", "趕出去", "關進柴房"] : ["桃木釘", "桃木釘", "喊韓捕快", "趕出去", "關進柴房"];
    const b = opts.map(btn).filter(Boolean);
    click(b.length ? R(b) : btn("算了"));
    await S(250);
    if (btn("動手")) click(btn("動手"));
    await wait();
  }
  let lover = null, wantPlace = null, pactTried = 0, oldAt = 0;
  const OLD_DROP = ["truth", "food", "foodHints", "foodNotes", "lovers", "nightUsed", "outSpecial", "outRest", "giftDay", "flirtDay", "talkDay", "blocked",
    "ownReact", "heard", "paySeen", "townTalk", "townMet", "townChat", "dossier", "deck", "glimpses", "glimpseTraits", "unseenBodies", "staffWant",
    "ledger", "disposals", "deferred", "dreamt", "paper", "heBuys", "secretKills", "cupPaper", "complacent", "afuCourt", "ferryFake", "fish", "lex", "rosterSnap"];
  async function dayIdle(G) {
    cheat(G);
    if (G.ap <= 0) { click(btn("入夜")); await wait(); return; }
    const acts = btns();
    const quest = acts.find(x => x.classList.contains("quest"));
    if (quest && rnd() < (STRAT === "C" ? 0.3 : 0.8)) { click(quest, "託付／主線"); await wait(); return; }
    const here = hereIds().map(id => G.people[id]).filter(Boolean);
    const fakeHere = here.filter(p => p.fake);
    // A、B：處置畫皮（看得到答案的玩家）
    if (STRAT !== "C" && fakeHere.length && rnd() < 0.8) { await dispose(R(fakeHere).id); return; }
    // C：偶爾亂釘人
    if (STRAT === "C" && here.length && rnd() < 0.12) { await dispose(R(here).id); return; }
    // A：照著主線走（看墳、問秦嬸、遺物、找韓九、翻帳本）
    if (STRAT === "A" && G.truth && rnd() < 0.55) {
      const tr = G.truth, T0 = ST.truth, ready = k => tr.pts.length >= T0.need[k] && G.night >= T0.minNight[k];
      const at = id => { const p = G.people[id]; return p && p.status === "in" && !p.fake ? p : null; };
      const meet = async id => { const p = at(id); if (!p || p.away) return false; if (p.loc !== G.loc) await moveTo(p.loc); else await person(id); return true; };
      if (tr.layer === 2 && ready(2) && !tr.grave && G.ap <= 3 && G.ap >= 2) { wantPlace = "亂葬崗"; await townGo(); return; }
      if (tr.layer === 2 && tr.grave && await meet("qin")) return;
      if (tr.layer === 3) {
        if (!tr.relics.cart && G.ap >= 1) { if (G.loc !== "woodshed") await moveTo("woodshed"); else { const q = btns().find(x => x.classList.contains("quest")); if (q) { click(q, "遺物"); await wait(); } else await moveTo(null); } return; }
        if (!tr.relics.tag && G.ap <= 3 && G.ap >= 2) { wantPlace = "亂葬崗"; await townGo(); return; }
        if (!tr.saw && ready(3) && await meet("han")) return;
        if (tr.saw && G.loc !== "counter") { await moveTo("counter"); return; }
      }
    }
    // B：追一位戀人
    if (STRAT === "B") {
      const T = ST.romance.targets;
      const pb = btn(ST.romance.pact.label);
      if (pb && pactTried !== G.night) { pactTried = G.night; click(pb); await wait(); return; }
      const lsIn = (G.lovers || []).map(id => G.people[id]).filter(p => p && p.status === "in" && !p.known);
      if (!G.pact && G.night >= ST.romance.pact.fromNight && lsIn.length >= 2 && lsIn.every(p => (p.love || 0) >= 5) && pactTried !== G.night && G.loc !== "hall" && rnd() < 0.7) { await moveTo("hall"); return; }
      const ok = id => G.people[id] && G.people[id].status === "in" && !G.people[id].fake && G.people[id].met && !(id === "yagu" && G.flags.afuYagu);
      const lv = id => G.people[id].love || 0;
      const done = id => (G.lovers || []).includes(id) && lv(id) >= 5;
      if (!lover || !ok(lover) || done(lover)) { const c = T.filter(ok).filter(id => !done(id)).sort((a, b) => lv(b) - lv(a)); lover = c[0] || null; }
      if (lover && rnd() < 0.6) {
        const lp = G.people[lover];
        if (!here.includes(lp)) { if (!lp.away) await moveTo(lp.loc); else await townGo(); return; }
        await person(lover, [/^表白/, /^曖昧（/, /收下禮物/, /^談心（/, /^奉茶/, /^閒聊/]); return;
      }
    }
    const r = rnd();
    if (r < (STRAT === "A" ? 0.14 : 0.08) && btn("出門（")) { await townGo(); return; }
    if (r < 0.38) { await moveTo(null); return; }
    if (r < 0.8 && here.length) { await person(R(here).id); return; }
    const pool = acts.filter(x => !/入夜|客棧地圖|出門|桃木/.test(x.textContent));
    if (pool.length) { click(R(pool)); await wait(); } else await moveTo(null);
  }
  async function townGo() {
    if (!click(btn("出門（"))) return;
    for (let i = 0; i < 60; i++) { await S(50); const b = [...document.querySelectorAll("#actions button")].find(x => x.textContent === "出門"); if (b) { click(b); break; } }
    await wait();
  }
  async function townIdle(G) {
    cheat(G);
    const acts = btns();
    const quest = acts.find(x => x.classList.contains("quest"));
    if (quest && rnd() < 0.85) { click(quest, "鎮上的託付／主線"); await wait(); return; }
    const spots = [...document.querySelectorAll(".town-spot")].filter(b => !b.disabled);
    const want = wantPlace && spots.find(x => x.textContent.includes(wantPlace));
    if (want) { wantPlace = null; out(`[C] ${tag()} ▶ 去 ${want.textContent}（主線）`); want.click(); await wait(); return; }
    if (spots.length && G.ap > 1 && rnd() < 0.5) { out(`[C] ${tag()} ▶ 鎮上：${spots[0] && ""}`); const s = R(spots); out(`[C] ${tag()} ▶ 去 ${s.textContent}`); s.click(); await wait(); return; }
    const back = btn("回客棧") || btn("離開");
    if (back && (G.ap <= 1 || rnd() < 0.3)) { click(back); await wait(); return; }
    const pool = acts.filter(x => !/回客棧/.test(x.textContent));
    if (pool.length) { click(R(pool)); await wait(); } else if (back) { click(back); await wait(); }
  }

  // ---------- 一局 ----------
  for (let g = 0; g < GAMES; g++) {
    if (g === 0) { $("btn-start").click(); await S(300); if (vis("confirm")) $("confirm-yes").click(); }
    else { if (vis("result")) $("btn-again").click(); await S(500); if (vis("confirm")) $("confirm-yes").click(); }
    lover = null; cheatNight = 0;
    out(`[GAME] ${g} 策略 ${STRAT} 開始`);
    let stuck = 0, lastDay = 0;
    for (let i = 0; i < 400000; i++) {
      if (vis("result")) break;
      if (pump()) { stuck = 0; await S(15); continue; }
      const G = D(), b = btns();
      if (G && G.night !== lastDay && G.phase === "day") {
        lastDay = G.night;
        const roster = Object.values(G.people).filter(p => ST.people[p.id] && ["in", "locked"].includes(p.status))
          .map(p => nameOf(p.id) + (p.fake ? (p.known ? "[畫皮・識破]" : "[畫皮]") : "") + (p.status === "locked" ? "[柴房]" : "") + (p.hurt ? "[傷]" : ""));
        out(`[SIM] P ${G.night} ${G.phase}`); 0 && out(`[DAY] 第 ${G.night} 天 | 銅錢 ${G.coins} 糧食 ${G.food} 心神 ${G.sanity} 主線第 ${G.truth ? G.truth.layer : "?"} 層 | 樓裡：${roster.join("、")}`);
      }
      if (G && G.out && !G.townAt && document.querySelector(".town-spot")) {
        const sp = [...document.querySelectorAll(".town-spot")], inn = sp.find(x => x.textContent === ST.town.inn.name), pl = sp.filter(x => x !== inn);
        const want = wantPlace && pl.find(x => x.textContent.includes(wantPlace));
        if (want) wantPlace = null;
        (want || (G.ap > 1 && rnd() < 0.55 ? R(pl) : inn)).click(); await wait(); continue;
      }
      if (!b.length) {
        if (++stuck > 900) { out(`[STUCK] ${tag()} 沒有按鈕可以按 | dialog=${$("text").textContent.slice(0, 80)} | fade=${!!document.querySelector("#fade.on")}`); break; }
        await S(25); continue;
      }
      stuck = 0;
      if (btn("開門") && btn("拒之門外")) { await door(G); continue; }
      if (MODE === "old" && G && G.phase === "day" && !G.out && btn("客棧地圖") && [3, 7].includes(G.night) && oldAt !== G.night) {
        // 舊存檔測試：存一份拿掉新欄位的存檔，讀回來繼續玩（讀檔要把缺的欄位補好、不能出錯）
        oldAt = G.night;
        const c = { ...G, done: [...G.done], refusedLast: [], people: {} };
        Object.entries(G.people).forEach(([id, p]) => { const q = { ...p, asked: [...p.asked] }; delete q._resolve; delete q.met; delete q.secretTold; delete q.lamp; c.people[id] = q; });
        OLD_DROP.forEach(k => delete c[k]);
        localStorage.setItem("louke_save_m9", JSON.stringify({ v: 4, kind: "day", savedAt: Date.now(), night: G.night, coins: G.coins, G: c, log: [] }));
        out(`[SIM] 讀舊存檔 第 ${G.night} 天`);
        await window.__debug.loadGame("9"); await S(300); continue;
      }
      if (G && G.phase === "day" && !G.out && btn("客棧地圖")) { await dayIdle(G); continue; }
      if (G && G.out && (btn("回客棧") || btn("離開"))) { await townIdle(G); continue; }
      // 其他：選擇題、人物選單、處置選單……
      const pool = b.filter(x => !(STRAT !== "C" && /桃木|拒之門外/.test(x.textContent)));
      const back = b.find(x => /^返回|^算了/.test(x.textContent));
      click(back && rnd() < 0.3 ? back : R(pool.length ? pool : b), "選擇");
      await wait(4);
    }
    if (!vis("result")) out(`[STUCK] ${tag()} 跑滿步數上限還沒結束 | 按鈕：${btns().map(x => x.textContent).join("、").slice(0, 200)} | ${$("text").textContent.slice(0, 80)} | 最近按的：${recent.join(" → ").slice(-300)}`);
    const G = D();
    out(`[END] ${g} 策略 ${STRAT} | ${$("result-title").textContent} | 第 ${G && G.night} 夜 | 戀人 ${G && G.lover ? nameOf(G.lover) : "無"} | 主線第 ${G && G.truth ? G.truth.layer : "?"} 層 | 誤殺 ${G && G.wrongKills} | ${$("result-desc").textContent.replace(/\n/g, " / ")}`);
    { const T = ST.romance.targets, ls = (G.lovers || []);
      out("[SIM] " + JSON.stringify({ mode: MODE, strat: STRAT, end: $("result-title").textContent.replace(/\s/g, ""), night: G.night,
        layer: G.truth ? G.truth.layer : 0, lovers: ls.length, love: T.map(id => G.people[id] ? (G.people[id].love || 0) : -1),
        pact: !!G.pact, alive: Object.values(G.people).filter(p => ST.people[p.id] && ST.people[p.id].kind !== "passer" && ["in", "locked"].includes(p.status) && !p.fake).length,
        coins: G.coins, wrong: G.wrongKills || 0 }).replace(/"/g, "'")); }
    0 && out(`[EPI] ${($("result-rows").querySelector(".epilogue") || { textContent: "" }).textContent}`);
    await S(26000);   // 戀人 CG 開場播完
  }
  out("[DONE]");
})();
