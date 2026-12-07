// 情境試玩：tools/check/try.py 產生的頁面會載入這支。右上角面板按一下，就把狀態擺好、直接演那一段。
// 網址加 #auto 會自動跑完全部情境、把台詞印到主控台（try.py --auto 用）。新情境加在 SC 裡。
(async () => {
  const AUTO = location.hash === "#auto";
  const $ = id => document.getElementById(id), Wt = ms => new Promise(r => setTimeout(r, ms));
  const D = () => window.__debug, G = () => window.__debug && window.__debug.G, ST = window.STORY;
  const L = m => console.log("[T] " + m);
  window.onerror = (m, s, l) => console.log("[ERR] " + m + " @" + l);
  window.addEventListener("unhandledrejection", e => console.log("[ERR] " + (e.reason && e.reason.stack || e.reason)));
  if (AUTO) window.__onLine = (who, text) => L((who || "旁白") + "：" + String(text).replace(/\n/g, " / "));
  try { localStorage.setItem("louke_guide", "seen"); localStorage.setItem("louke_coach", "off"); } catch (e) {}
  const btns = () => [...document.querySelectorAll("#actions button")].filter(b => !b.disabled);
  const btn = t => [...document.querySelectorAll("#actions button")].find(b => b.textContent.startsWith(t));
  const hidden = id => !$(id) || $(id).classList.contains("hidden");

  // ---------- 開新遊戲、自動過完第一夜 ----------
  async function boot() {
    await Wt(400); $("btn-start").click(); await Wt(400); if (!hidden("confirm")) $("confirm-yes").click();
    await Wt(500); if (!hidden("panel-modal")) $("btn-panel-close").click();
    for (let i = 0; i < 4000; i++) {
      const g = G(), all = btns();
      if (g && g.phase === "day" && all.some(b => b.textContent.includes("客棧地圖"))) return true;
      if (!hidden("narration")) { $("narration").click(); await Wt(40); continue; }
      if (!hidden("confirm")) { $("confirm-yes").click(); await Wt(100); continue; }
      if (!hidden("panel-modal")) { $("btn-panel-close").click(); await Wt(100); continue; }
      if (!all.length) { $("dialog").click(); await Wt(40); continue; }
      const b = all.find(b => /^開門/.test(b.textContent)) || all.find(b => !/桃木|拒之門外|關進|硃砂/.test(b.textContent)) || all[0];
      b.click(); await Wt(80);
    }
  }

  // ---------- 擺人 ----------
  const TARGETS = ST.romance.targets;
  function reset(night) {
    const g = G();
    g.night = night; g.phase = "day"; g.out = false; g.townAt = null; g.loc = "hall"; g.ap = 6; g.sanity = 70;
    ST.scenes.forEach(o => g.done.add(o.id));            // 舊的雙人劇情都當作聽過（不然會堆一大串）
    g.lovers = []; g.pact = null; g.pactHinted = true; g.ferryDone = false; g.ferryFake = 0;
    Object.values(g.people).forEach(p => {
      if (!ST.people[p.id] || ST.people[p.id].kind === "passer") { if (p.status === "in" || p.status === "locked") p.status = "gone"; return; }
      p.status = ST.people[p.id].kind === "staff" ? "in" : "out";
      Object.assign(p, { fake: false, known: false, away: false, hurt: null, cold: false, softened: false, love: 0, affection: 2, loc: "kitchen", loveEv: {} });
    });
  }
  function bring(id, o = {}) {
    const p = G().people[id];
    Object.assign(p, { status: o.locked ? "locked" : "in", met: true, loc: o.locked ? "woodshed" : (o.loc || "hall"), away: false, hurt: null, known: false,
      fake: !!o.fake, affection: o.aff ?? 2, love: o.love ?? 0, cold: !!o.cold, softened: !!o.softened, loveEv: o.loveEv || {} });
    if (o.lover) G().lovers.push(id);
    return p;
  }
  async function go(title, fn) {
    note(title);
    L("===== " + title);
    await fn();
    await D().showLocation();
  }

  // ---------- 情境 ----------
  const SC = {
    ferry: ["A　渡口最後一班船", "老周、石頭（好感 0，勸得動）、沈姑娘（好感 -1，勸不動）、何老闆（畫皮）來說要走。隔天早上再按一次，會看到放走畫皮的後果。", async () => {
      reset(10); ["afu", "qin", "yagu", "han", "ye", "gu"].forEach(id => bring(id));
      bring("zhou", { aff: 0 }); bring("tou", { aff: 0 }); bring("shen", { aff: -1 }); bring("he", { fake: true });
      const fc = ST.ferry.fakeChance; ST.ferry.fakeChance = 1;
      await D().lastFerry();
      ST.ferry.fakeChance = fc;
    }],
    ferryNext: ["A　（隔天早上：放走畫皮的後果）", "上一個情境裡如果把何老闆（畫皮）送上船，這裡會看到後果。", async () => {
      G().night = 11; await D().lastFerry();
    }],
    supper: ["D　攻城前夜的晚飯", "蘇姑娘是戀人、沈姑娘記恨你、老周和葉姑娘是畫皮、陳小六關在柴房。", async () => {
      reset(11); ["qin", "afu", "yagu", "han", "liu", "tou", "gu", "wang", "doctor"].forEach(id => bring(id));
      bring("su", { lover: true, love: 5, aff: 5 }); bring("shen", { aff: -2 }); bring("zhou", { fake: true }); bring("ye", { fake: true }); bring("chen", { locked: true });
      await D().lastSupper();
    }],
    pact: ["召集後宮＋冷戰前戀人收尾", "蘇姑娘、葉姑娘是戀人（情意滿），沈姑娘冷戰中。按大廳的「召集」按鈕，談完會看到沈姑娘的收尾。之後點沈姑娘閒聊，台詞會回到一般的。", async () => {
      reset(9); ["afu", "qin", "yagu"].forEach(id => bring(id));
      bring("su", { lover: true, love: 5, aff: 5 }); bring("ye", { lover: true, love: 5, aff: 5 }); bring("shen", { cold: true, love: 1, aff: 2, loc: "yard" });
    }],
    cold: ["冷戰台詞", "五位都在冷戰中。點她們閒聊、談心，看新的冷戰台詞（每人 4 句，隨機）。", async () => {
      reset(9); TARGETS.forEach(id => bring(id, { cold: true, love: 1, aff: 3 }));
    }],
    forgiveNew: ["冷戰原諒：雲道長（沒拿過同心符）", "點雲道長→表白。冷戰前沒看過同心符的版本。", async () => {
      reset(9); bring("yun", { cold: true, softened: true, love: 5, aff: 4, loveEv: { 0: true } });
    }],
    forgiveOld: ["冷戰原諒：雲道長（拿過同心符）", "點雲道長→表白。拿過同心符的版本。", async () => {
      reset(9); bring("yun", { cold: true, softened: true, love: 5, aff: 4, loveEv: { 0: true, 1: true } });
    }],
    eaves: ["貼門偷聽提示", "蘇姑娘、沈姑娘在二號房（有沒聽過的劇情），韓捕快一個人在一號房。你在二樓走廊，按鈕會寫「房裡好像有人在談」，偷聽會先聽二號房。", async () => {
      reset(8); G().loc = "corridor"; bring("su", { loc: "room2" }); bring("shen", { loc: "room2" }); bring("han", { loc: "room1" });
      ST.scenes.forEach(o => { if (o.who.includes("su") || o.who.includes("shen")) G().done.add(o.id); }); G().done.delete("ss1");
    }],
    overhear: ["普通旁聽（新閒話）", "老周、何老闆在大廳，沒有劇情。多按幾次「旁聽」，閒話不會連著重複。", async () => {
      reset(8); bring("zhou"); bring("he");
      ST.scenes.forEach(o => { if (o.who.includes("zhou") || o.who.includes("he")) G().done.add(o.id); });
    }],
    mute: ["啞姑旁聽（真人）", "啞姑和阿福在大廳。多按幾次「旁聽」：真的啞姑不會開口。", async () => {
      reset(8); bring("yagu"); bring("afu", { loc: "hall" });
    }],
    muteFake: ["啞姑旁聽（旁邊是畫皮）", "啞姑和何老闆（畫皮）在大廳。多按幾次「旁聽」，看何老闆的破綻。", async () => {
      reset(8); bring("yagu"); bring("he", { fake: true });
    }],
    forgiveShen: ["冷戰原諒：沈姑娘", "點沈姑娘→表白。", async () => {
      reset(9); bring("shen", { cold: true, softened: true, love: 5, aff: 4, loveEv: { 0: true, 1: true } });
    }]
  };
  // C：每段雙人劇情三個版本（真人、甲是畫皮、乙是畫皮）
  const LATE = [["ss4", "suFree"], ["yy1"], ["dq3", "dqTruth"], ["gt2", null, "gt1"], ["hc3", "chenSpared"]];
  for (const [id, flag, need] of LATE) {
    const sc = ST.scenes.find(s => s.id === id), nm = sc.who.map(w => ST.people[w].name);
    [null, ...sc.who].forEach(f => {
      SC[id + "_" + (f || "real")] = ["C　" + nm.join("＋") + (f ? `（${ST.people[f].name}是畫皮）` : "（真人）"), "", async () => {
        reset(sc.night); sc.who.forEach(w => bring(w, { fake: w === f }));
        if (flag) G().flags[flag] = true; if (need) G().done.add(need);
        ST.scenes.forEach(o => { if (o.id !== id && o.who.some(w => sc.who.includes(w))) G().done.add(o.id); }); G().done.delete(id);   // 同一組人的其他段先當作演過
        await D().showLocation();
        await D().playScene(sc.who);
      }];
    });
  }

  // ---------- 面板 ----------
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;right:8px;top:8px;z-index:99999;width:260px;max-height:92vh;overflow:auto;background:rgba(20,16,12,.94);color:#eee;font:13px/1.5 sans-serif;border:1px solid #a08050;border-radius:8px;padding:8px";
  box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><b>試玩：後段新段落</b><button id="try-fold" style="font-size:12px">收起</button></div>
    <div id="try-body"><div id="try-note" style="margin:6px 0;color:#f0d8a8;min-height:2em">遊戲開好後按下面的按鈕。按之前請先把對話點完。</div><div id="try-list"></div></div>`;
  document.body.appendChild(box);
  const note = (t, d) => { $("try-note").textContent = t + (d ? "：" + d : ""); };
  $("try-fold").onclick = () => { const b = $("try-body"); b.style.display = b.style.display === "none" ? "" : "none"; };
  let running = false;
  Object.entries(SC).forEach(([k, [label, desc, fn]]) => {
    const b = document.createElement("button");
    b.textContent = label; b.style.cssText = "display:block;width:100%;margin:3px 0;padding:4px;text-align:left;cursor:pointer";
    b.onclick = async () => { if (running || !G()) return; running = true; try { note(label, desc); await fn(); await D().showLocation(); note(label, desc); } catch (e) { note("出錯了：" + e.message); console.log("[ERR] " + e.stack); } running = false; };
    $("try-list").appendChild(b);
  });

  await boot();
  if (!AUTO) return;

  // ---------- 自動跑（無頭測試）：對話自動點、選項輪流選 ----------
  let flip = 0;
  // 對話點完、畫面停在有按鈕可按（連續一陣子）就算結束
  const pump = async () => {
    let idle = 0;
    for (let i = 0; i < 20000; i++) {
      await Wt(30);
      if (!hidden("narration")) { $("narration").click(); idle = 0; continue; }
      if (document.querySelector("#dialog .next")) { $("dialog").click(); idle = 0; continue; }
      const b = btns(); const ch = b.filter(x => /^送|^勸/.test(x.textContent));
      if (ch.length) { const x = ch[flip++ % 2]; L("選：" + x.textContent); x.click(); idle = 0; continue; }
      if (b.length && ++idle > (running ? 60 : 20)) return;
    }
  };
  const run = async k => { running = true; const p = SC[k][2]().then(() => D().showLocation()).catch(e => L("ERR " + e.stack)).then(() => { running = false; }); await pump(); await p; };
  for (const k of Object.keys(SC)) {
    L("===== " + SC[k][0]);
    await run(k);
    if (k === "pact") {                                 // 按召集
      const b = btn(ST.romance.pact.label); L("召集按鈕 " + !!b + " label=" + ST.romance.pact.label + " acts=" + [...document.querySelectorAll("#actions button")].map(x => x.textContent).join("/") + " loc=" + G().loc + " lovers=" + G().lovers + " love=" + G().people.su.love + "," + G().people.ye.love + " st=" + G().people.su.status + G().people.ye.status); if (b) { running = true; b.click(); await pump(); running = false; }
      L("沈姑娘冷戰 " + G().people.shen.cold + " 情意 " + G().people.shen.love + " pact " + JSON.stringify(G().pact));
    }
    if (k.startsWith("forgive")) {
      const id = k === "forgiveShen" ? "shen" : "yun";
      D().selectPerson(id); await Wt(300);
      const b = btn("表白"); L("表白按鈕 " + !!b); if (b) { running = true; b.click(); await pump(); running = false; }
      L("戀人 " + JSON.stringify(G().lovers) + " 冷戰 " + G().people[id].cold);
    }
    if (k === "cold") {
      for (const id of TARGETS) { D().selectPerson(id); await Wt(250); const b = btn("閒聊"); if (b) { running = true; b.click(); await pump(); running = false; } }
    }
    if (k === "eaves") {
      const b = [...document.querySelectorAll("#actions button")].find(x => x.textContent.startsWith("貼門偷聽")); L("偷聽按鈕：" + (b && b.textContent));
      if (b) { running = true; b.click(); await pump(); running = false; }
      L("偷聽後按鈕：" + ((([...document.querySelectorAll("#actions button")].find(x => x.textContent.startsWith("貼門偷聽"))) || {}).textContent));
    }
    if (k === "overhear" || k === "mute" || k === "muteFake") {
      for (let i = 0; i < 6; i++) { G().ap = 6; const b = btn("旁聽"); if (i === 0) L("旁聽按鈕：" + (b && b.textContent)); if (b) { running = true; b.click(); await pump(); running = false; } }
    }
    if (k === "ferry") L("離開：" + Object.values(G().people).filter(p => p.leftHow === "ferry").map(p => p.id).join(",") + " ferryFake=" + G().ferryFake);
  }
  L("DONE");
})();
