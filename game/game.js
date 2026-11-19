// 《樓客》測試版主程式（M2：七夜、經濟、白天地圖、處置）
(() => {
  const S = window.STORY, A = window.ASSET_DATA, E = S.economy;
  const $ = id => document.getElementById(id);
  const stage = $("stage"), scene = $("scene"), fx = $("fx"), g2d = fx.getContext("2d"), lampEl = $("lamp");
  // session：回到主畫面或讀檔時加一，舊流程裡還在等待的計時器就不會再繼續執行
  let session = 0;
  const sleep = ms => { const s = session; return new Promise(r => setTimeout(() => { if (s === session) r(); }, ms)); };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
  const fill = (t, p, extra = {}) => t.replace(/\{n\}/g, p ? S.people[p.id].name : "").replace(/\{b\}/g, extra.b ?? "");
  const TELL_TYPES = ["eye", "hand", "doc"];

  // ---------- 版面：1em = 舞台寬 / 80 ----------
  const fit = () => { stage.style.fontSize = stage.clientWidth / 80 + "px"; };
  window.addEventListener("resize", fit); fit();

  // ---------- 預載 ----------
  const preload = ["title.jpg", "street_empty.jpg", "paper.jpg"];
  Object.keys(A.locations).forEach(l => preload.push(`loc_${l}.jpg`));
  Object.entries(A.chars).forEach(([id, c]) => {
    preload.push(`fig_${id}.png`);
    if (c.eyes) preload.push(`street_${id}_real.jpg`, `street_${id}_fake.jpg`, `event_${id}.jpg`);
  });
  [...new Set(Object.values(A.chars).map(c => c.hands).filter(Boolean))].forEach(h => { for (let k = 1; k <= 6; k++) preload.push(`hands_${h}_${k}.jpg`); });
  preload.forEach(f => { const im = new Image(); im.src = "assets/" + f; });
  // 換場景時順便換背景聲：街上、後院、柴房有雨聲；其他室內白天放戲曲；深夜、噩夢只剩底噪
  const OUTDOOR = /^(street_|hands_|title|loc_yard|loc_woodshed)/;
  const setScene = f => {
    scene.src = "assets/" + f;
    const m = OUTDOOR.test(f) ? "outdoor" : (G && G.phase === "day" && f.startsWith("loc_")) ? "indoor" : "quiet";
    SFX.setAmbience(m);
  };

  // ---------- 文字 ----------
  let typer = null, waiter = null, idle = false;
  function type(el, text, speed = 30) {
    return new Promise(res => {
      const chars = [...text];
      let i = 0;
      if (typer) typer.finish();       // 被新文字打斷時，讓上一段的等待也結束，避免流程卡住
      el.textContent = "";
      const me = { t: 0, finish() { clearTimeout(me.t); el.textContent = text; typer = null; res(); } };
      typer = me;
      const tick = () => {
        if (typer !== me) return;
        if (i >= chars.length) { typer = null; res(); return; }
        const c = chars[i++];
        el.textContent += c;
        me.t = setTimeout(tick, "，。？！…\n」".includes(c) ? speed * 6 : speed);
      };
      tick();
    });
  }
  function waitClick(host) {
    if (waiter) waiter();              // 還有舊的等待沒結束：先讓它結束，避免兩段流程互相卡死
    const mark = document.createElement("span");
    mark.className = "next"; mark.textContent = "▼";
    host.appendChild(mark);
    return new Promise(res => { waiter = () => { waiter = null; mark.remove(); res(); }; });
  }
  function advance() { if (typer) typer.finish(); else if (waiter) waiter(); }
  $("dialog").addEventListener("click", advance);
  $("narration").addEventListener("click", advance);

  async function say(speaker, text, wait = false) {
    if (wait) setActions([]);
    $("speaker").textContent = speaker || "";
    await type($("text"), text);
    if (wait) await waitClick($("dialog"));
  }
  async function narrate(lines) {
    $("narration").classList.remove("hidden");
    for (const line of lines) {
      await type($("narration-text"), line, 50);
      await waitClick($("narration"));
    }
    $("narration").classList.add("hidden");
  }
  async function fadeTo(fn) {
    $("fade").classList.add("on");
    await sleep(700);
    await fn();
    $("fade").classList.remove("on");
    await sleep(400);
  }

  function setActions(list, isIdle = false) {
    idle = isIdle;                     // 只有地圖畫面和人物選單算「閒著」，可以手動存檔
    const box = $("actions");
    box.innerHTML = "";
    list.forEach(a => {
      if (a === "sep") { const s = document.createElement("span"); s.className = "sep"; box.appendChild(s); return; }
      const b = document.createElement("button");
      b.textContent = a.label;
      if (a.cls) b.className = a.cls;
      b.disabled = !!a.disabled;
      b.addEventListener("click", e => { e.stopPropagation(); if (!b.disabled) a.fn(); });
      box.appendChild(b);
    });
  }

  // ---------- 文件與面板 ----------
  let docClose = null;
  function openDoc(html) {
    $("doc").innerHTML = html;
    $("doc-modal").classList.remove("hidden");
    return new Promise(res => { docClose = res; });
  }
  $("btn-doc-close").addEventListener("click", () => {
    $("doc-modal").classList.add("hidden");
    if (docClose) { const f = docClose; docClose = null; f(); }
  });
  function openPanel(title, html, bind) {
    $("panel-title").textContent = title;
    $("panel-body").innerHTML = html;
    $("panel-modal").classList.remove("hidden");
    if (bind) bind($("panel-body"));
  }
  const closePanel = () => $("panel-modal").classList.add("hidden");
  $("btn-panel-close").addEventListener("click", closePanel);

  const seal = (text, bad) => `<div class="seal${bad ? " bad" : ""}">${text.replace("\n", "<br>")}</div>`;
  function noticeHtml() {
    const t = G.tells;
    return `<h2>霜渡縣衙　告示</h2>
      <p>近日畫皮作祟，混跡行旅之中，夜叩店門，假作投宿。</p>
      <p>經仵作驗得，今夜畫皮者有破綻三端：</p>
      <p class="rule">其一，${t.eye.notice}</p>
      <p class="rule">其二，${t.hand.notice}</p>
      <p class="rule">其三，${t.doc.notice}</p>
      <p>畫皮未必盡顯其形，凡見一端，即可斷之。</p>
      <p>殺畫皮者，賞錢${E.bounty}文。誤殺良民者，以殺人論。</p>
      <p class="note">${S.era}${S.dates[G.night - 1]}</p>
      ${seal("霜渡\n縣印", false)}`;
  }
  function docHtml(p) {
    const d = S.people[p.id].doc, bad = p.fake && p.tell === "doc" ? G.tells.doc.id : null;
    const row = (label, val) => `<p><span class="label">${label}　</span>${val}</p>`;
    return `<h2>路　引</h2>
      ${row("姓名", d.name)}${row("籍貫", d.from)}${row("年歲", d.age)}
      ${row("面貌", bad === "face" ? d.faceBad : d.face)}
      ${row("事由", d.purpose)}
      ${row("簽發", S.era + (bad === "date" ? d.dateBad : d.date))}
      <p class="note">右給沿途關津，驗明放行。</p>
      ${seal(d.seal, bad === "seal")}`;
  }

  // ---------- 狀態 ----------
  let G = null;
  const P = id => G.people[id];
  const name = p => S.people[p.id].name;
  const inside = () => Object.values(G.people).filter(p => p.status === "in" || p.status === "locked");
  const active = () => Object.values(G.people).filter(p => p.status === "in");

  function newGame() {
    G = {
      night: 1, coins: E.startCoins, items: { ...E.startItems }, sanity: 100, wrongKills: 0, pendingLeave: false,
      ap: 0, loc: "hall", tells: null, people: {}, refusedLast: [], mugwort: false, phase: "night", sel: null,
      done: new Set(), flags: {}, griefQueue: [], guard: false, phantom: null, plot: null, murdered: null,
      stats: { refused: 0, killedFakes: 0, paper: 0, events: 0, quests: 0 },
      quests: {}, clues: [], clueTypes: [], memory: 0, lover: null, master: null, masterExposed: false,
      sand: 0, carve: null, assemblyDay: 0, accuseDay: 0, crowdAngry: false
    };
    Object.entries(S.people).forEach(([id, d]) => {
      if (!A.chars[id] || !A.chars[id].art) return;     // 還沒有立繪的角色先不出場
      G.people[id] = { id, status: d.kind === "staff" ? "in" : "out", fake: false, tell: null, known: false, affection: 0, loc: "hall", lamp: false, asked: new Set(),
                       chatIdx: 0, room: d.room || null, secretTold: false };
    });
    // 門主：從第一到第五夜會來的客人裡隨機挑一位，他一進門就是畫皮
    const cands = [];
    S.nights.forEach((n, i) => { if (i < 5) n.arrivals.forEach(id => { if (G.people[id]) cands.push(id); }); });
    G.master = cands.length ? pick(cands) : null;
  }
  const arrivalNight = id => S.nights.findIndex(n => n.arrivals.includes(id)) + 1;
  const isIn = p => p && (p.status === "in" || p.status === "locked");

  // 讓玩家從幾個選項中選一個，回傳選到的值
  function choose(prompt, options, speaker = "") {
    return new Promise(res => {
      setActions(options.map(o => ({ label: o.label, cls: o.cls, disabled: o.disabled, fn: () => { setActions([]); res(o.value); } })));
      say(speaker, prompt);
    });
  }
  // 播一段劇本：[[說話者 id 或 "", 文字], ...]
  async function playLines(lines, vars = {}) {
    for (const [who, text] of lines) {
      const t = text.replace(/\{(\w)\}/g, (m, k) => vars[k] ?? m);
      await say(who ? (S.people[who] ? S.people[who].name : who) : "", t, true);
    }
  }
  const nm = id => S.people[id].name;

  function makeFake(p) {
    p.fake = true;
    p.tell = pick(S.people[p.id].noEyes ? ["hand", "doc"] : TELL_TYPES);   // 蒙著眼的人，照不出眼睛的破綻
  }

  function updateTopbar() {
    const isDay = G.phase === "day";
    $("night-info").textContent = `${S.dates[G.night - 1]}　${isDay ? "白天" : "夜"}　（第 ${G.night} 夜／共 7 夜）`;
    $("coins").textContent = `銅錢 ${G.coins} 文`;
    $("ap").textContent = isDay ? `行動 ${"●".repeat(Math.max(0, G.ap))}${"○".repeat(Math.max(0, E.actionsPerDay - G.ap))}` : "";
    stage.classList.toggle("shaken", G.sanity < 50);
  }
  function setGuestInfo(t) { $("guest-info").textContent = t || ""; }

  // ---------- 燈火與眼睛 ----------
  function clearFx() { g2d.clearRect(0, 0, fx.width, fx.height); }
  function drawEyes(eyes, tell) {
    clearFx();
    const [r, g, b] = tell.color, rgba = a => `rgba(${r},${g},${b},${a})`;
    eyes.forEach(([x, y]) => {
      const glow = g2d.createRadialGradient(x, y, 0, x, y, 26);
      glow.addColorStop(0, rgba(0.55)); glow.addColorStop(1, rgba(0));
      g2d.fillStyle = glow; g2d.beginPath(); g2d.arc(x, y, 26, 0, Math.PI * 2); g2d.fill();
      g2d.fillStyle = rgba(0.95);
      g2d.beginPath();
      if (tell.mode === "blank") g2d.ellipse(x, y, 9, 6, 0, 0, Math.PI * 2); else g2d.arc(x, y, 7, 0, Math.PI * 2);
      g2d.fill();
      g2d.fillStyle = "#050505";
      if (tell.mode === "iris") { g2d.beginPath(); g2d.arc(x, y, 2, 0, Math.PI * 2); g2d.fill(); }
      if (tell.mode === "slit") { g2d.beginPath(); g2d.ellipse(x, y, 1.5, 6, 0, 0, Math.PI * 2); g2d.fill(); }
    });
  }
  function applyLamp(p) {
    if (!p.lamp) { stage.classList.remove("lamp-on"); clearFx(); return; }
    const eyes = A.chars[p.id].eyes;
    const cx = (eyes[0][0] + eyes[1][0]) / 2, cy = (eyes[0][1] + eyes[1][1]) / 2 + 20;
    lampEl.style.background = `radial-gradient(circle at ${cx / 12.8}% ${cy / 7.2}%, rgba(255,170,80,.42) 0%, rgba(255,140,50,.16) 16%, rgba(0,0,0,0) 40%)`;
    stage.classList.add("lamp-on");
    if (S.people[p.id].noEyes) clearFx();
    else if (p.fake && p.tell === "eye") drawEyes(eyes, G.tells.eye);
    else if (G.sanity < 50 && Math.random() < 0.35) {      // 心神不寧：活人的眼睛也閃一下
      drawEyes(eyes, pick(S.tells.eye));
      setTimeout(clearFx, 350);
    } else clearFx();
  }

  // ======================================================
  //  夜：叩門盤查
  // ======================================================
  function doorActions(p) {
    return [
      { label: "查看路引", fn: () => openDoc(docHtml(p)) },
      { label: "查看雙手", fn: () => showHands(p) },
      { label: "問話", fn: () => showQuestions(p) },
      { label: `舉燈照臉（燈油 ${G.items.oil}）`, disabled: p.lamp || G.items.oil <= 0, fn: () => useLamp(p) },
      { label: `奉鹽茶（鹽 ${G.items.salt}）`, disabled: p.salted || G.items.salt <= 0, fn: () => useSalt(p) },
      "sep",
      { label: "開門", cls: "decide", fn: () => decide(p, true) },
      { label: "拒之門外", cls: "danger", fn: () => decide(p, false) }
    ];
  }
  async function backToDoor(p, line) {
    stage.classList.remove("hands-view");
    setScene(`street_${p.id}_real.jpg`);
    applyLamp(p);
    setActions(doorActions(p));
    await say("", line || `${name(p)}站在雨裡，等著你開口。`);
  }
  async function showHands(p) {
    const k = p.fake && p.tell === "hand" ? G.tells.hand.id : 6;
    stage.classList.remove("lamp-on"); clearFx();
    stage.classList.add("hands-view");
    setScene(`hands_${A.chars[p.id].hands}_${k}.jpg`);
    setActions([{ label: "收回目光", fn: () => backToDoor(p) }]);
    await say("", `${name(p)}把雙手伸到門前，攤在雨裡給你看。`);
  }
  function showQuestions(p) {
    const qs = S.people[p.id].questions;
    setActions([
      ...qs.map((q, i) => ({
        label: q.q, disabled: p.asked.has(i),
        fn: async () => {
          p.asked.add(i);
          setActions([]);
          await say("你", q.q);
          await sleep(400);
          await say(name(p), p.fake ? q.fake : q.real);
          showQuestions(p);
        }
      })),
      "sep",
      { label: "不問了", fn: () => backToDoor(p) }
    ]);
  }
  async function useLamp(p) {
    G.items.oil--; p.lamp = true;
    SFX.lamp();
    applyLamp(p);
    setActions(doorActions(p));
    await say("", S.people[p.id].noEyes ? "你把油燈湊近門縫。白紗遮著她的眼睛，什麼也照不出來。" : "你把油燈湊近門縫，火光照亮了那張臉。");
  }
  async function useSalt(p) {
    G.items.salt--; p.salted = true;
    setActions([]);
    await say("", `你從門縫遞出一碗鹽茶。`);
    await sleep(500);
    if (G.sand > 0) {                                   // 跟畫皮何老闆買的「鹽」，其實是沙
      G.sand--;
      await say("", S.special.salt.sandUsed, true);
    } else if (p.fake && Math.random() < 0.7) await say(name(p), pick(["……不渴。", "（接過碗，沒有喝，又遞了回來。）", "茶涼了。我不喝涼的。"]));
    else await say(name(p), pick(["（一口氣喝乾）呼……活過來了。", "多謝掌櫃，鹹了點，不過暖和。", "（小口小口喝完了）謝謝。"]));
    setActions(doorActions(p));
  }
  async function decide(p, open) {
    // 開門、拒之門外都要再確認一次，避免誤觸
    const ok = await confirmBox(open ? `讓${name(p)}進門？\n開了門，就不能反悔了。` : `把${name(p)}擋在門外？\n雨很大。`, open ? "開門" : "拒之門外", !open);
    if (!ok) return;
    setActions([]);
    stage.classList.remove("lamp-on", "hands-view"); clearFx();
    if (open) {
      SFX.door();
      p.status = "in"; p.admittedNight = G.night;
      await say("", `你拉開門閂。\n${name(p)}跨過門檻，走進了歸雁樓。`, true);
    } else {
      p.status = "refused";
      G.refusedLast.push(p);
      G.stats.refused++;
      await say("", "你沒有開門。\n門外靜了很久，腳步聲才慢慢遠去。", true);
    }
    const r = p._resolve; p._resolve = null;   // 接回 knock() 的等待
    if (r) r();
  }

  async function knock(p, idx, total) {
    await fadeTo(async () => {
      setScene("street_empty.jpg"); setGuestInfo(`第 ${idx + 1} 位客人／共 ${total} 位`);
      setActions([]); $("speaker").textContent = ""; $("text").textContent = "";
    });
    await sleep(400);
    SFX.knock();
    await say("", "叩、叩、叩。", true);
    const decided = new Promise(res => { p._resolve = res; });   // 先掛好，玩家可能在說話途中就做決定
    setScene(`street_${p.id}_real.jpg`);
    setActions(doorActions(p));
    say(name(p), S.people[p.id].knock);
    await decided;
  }

  async function startNight() {
    G.phase = "night";
    G.refusedLast = [];
    clearFigures();
    const cfg = S.nights[G.night - 1];
    G.tells = { eye: pick(S.tells.eye), hand: pick(S.tells.hand), doc: pick(S.tells.doc) };

    // 今晚來的客人，誰是畫皮
    const arrivals = cfg.arrivals.map(P).filter(p => p && p.status === "out");
    arrivals.forEach(p => { if (p.id === G.master || Math.random() < cfg.fakeChance) makeFake(p); });
    if (cfg.minFakes && arrivals.filter(p => p.fake).length < cfg.minFakes) makeFake(pick(arrivals));

    setScene("loc_hall.jpg");
    $("hud").classList.remove("hidden");
    updateTopbar(); setGuestInfo("");
    if (cfg.note) await narrate([cfg.note]);
    $("speaker").textContent = ""; $("text").textContent = "櫃台上壓著縣衙今早送來的告示。";
    setActions([]);
    await openDoc(noticeHtml());

    for (let i = 0; i < arrivals.length; i++) await knock(arrivals[i], i, arrivals.length);
    setGuestInfo("");
    if (cfg.final) return finalNight();
    await deepNight();
  }

  // ======================================================
  //  深夜：畫皮行動
  // ======================================================
  function massacreCheck() {
    const total = inside().length + 1;                 // +1 = 掌櫃
    return active().filter(p => p.fake).length * 2 > total;
  }

  async function deepNight() {
    $("hud").classList.add("hidden");
    await fadeTo(async () => setScene("loc_hall.jpg"));
    await narrate([G.mugwort ? "夜深了。\n艾草的煙在樓裡慢慢散開。" : "夜深了。\n你吹熄了大堂的燈。"]);
    if (massacreCheck()) return ending("massacre");
    await resolvePlot();

    const replaced = [];
    // 戀人還是活人、還在樓裡，就會替你守夜
    const lover = G.lover && P(G.lover);
    const loverGuard = lover && lover.status === "in" && !lover.fake;
    if (loverGuard) G.guard = true;
    let chance = G.guard ? E.replaceChance / 2 : E.replaceChance;
    if (G.masterExposed) chance /= 2;
    if (!G.mugwort) {
      active().filter(p => p.fake).forEach(f => {
        if (Math.random() >= chance) return;
        const victims = active().filter(v => !v.fake);
        if (!victims.length) return;
        // 畫皮會利用感情：優先找被換掉的人最親近的人下手
        const near = S.bonds.flatMap(b => b.a === f.id ? [b.b] : b.b === f.id ? [b.a] : [])
          .map(P).filter(v => v && v.status === "in" && !v.fake);
        const v = near.length && Math.random() < 0.5 ? pick(near) : pick(victims);
        makeFake(v); v.replacedNight = G.night;
        replaced.push(v);
      });
    }
    G.mugwort = false;
    // 樓裡的畫皮越多，掌櫃越睡不安穩（不直接告訴玩家）
    G.sanity -= 3 * active().filter(p => p.fake).length;

    // 夜裡的動靜：真人、畫皮都可能有，所以看不出誰是畫皮
    const lines = [];
    if (loverGuard) lines.push(S.lover.guard.replace("{l}", name(lover)));
    else if (G.guard) lines.push(S.guardNight);
    if (replaced.length) {
      SFX.sting();
      lines.push("三更時分，走廊上傳來拖行的聲音。\n有扇門開了，又關上。", "之後，什麼聲音也沒有了。");
      G.sanity -= 5;
    } else if (active().length && Math.random() < 0.7) {
      lines.push(pick(S.nightEvents).replace(/\{n\}/g, name(pick(active()))));
    } else {
      lines.push("這一夜，歸雁樓很安靜。\n只有雨聲。");
    }
    G.guard = false;
    await narrate(lines);

    // 噩夢：理智越低越常做。夢到誰都有可能，畫皮只是稍微常見一點
    const pool = active().filter(p => A.chars[p.id].eyes).flatMap(p => p.fake ? [p, p] : [p]);
    const dreamChance = Math.min(0.6, 0.15 + (100 - G.sanity) / 200);
    if (pool.length && Math.random() < dreamChance) {
      const d = pick(pool);
      await narrate(["你睡著了。\n你做了一個夢。"]);
      setScene(`event_${d.id}.jpg`);
      SFX.sting();
      $("hud").classList.remove("hidden"); setGuestInfo("");
      await say("噩夢", S.people[d.id].admittedFake, true);
      $("hud").classList.add("hidden");
      await fadeTo(async () => setScene("loc_hall.jpg"));
      await narrate(["你猛地驚醒，渾身是汗。\n窗外只有雨聲。……只是夢吧？"]);
      G.sanity -= 5;
      if (G.night >= 3 && Math.random() < 0.4) await remember();   // 噩夢裡，偶爾想起從前的事
    }
    await morning();
  }

  // ======================================================
  //  天明：收房錢、開銷、壞結局檢查
  // ======================================================
  async function morning() {
    await fadeTo(async () => setScene("loc_kitchen.jpg"));
    const lines = ["雞鳴。\n灶房的火生起來了，天亮了。"];
    if (G.murdered) { lines.push(S.plot.murderMorning.replace(/\{v\}/g, nm(G.murdered))); G.murdered = null; G.crowdAngry = true; }
    // 顧老的木像
    if (G.carve) {
      const g = P("gu"), t = P(G.carve);
      if (g && isIn(g) && t) lines.push((g.fake || t.fake ? S.special.carve.fake : S.special.carve.real).replace(/\{v\}/g, name(t)));
      G.carve = null;
    }
    if (G.plot && P(G.plot.victim).fake) G.plot = null;     // 目標夜裡被換掉了，預告作廢

    G.refusedLast.forEach(p => {
      const d = S.people[p.id];
      lines.push(`昨夜被你擋在門外的${d.name}——\n${p.fake ? d.refusedFake : d.refusedReal}`);
    });

    G.griefQueue.forEach(({ id, text }) => {
      const o = P(id);
      if (o && o.status === "in") { o.status = "gone"; lines.push(text); }
    });
    G.griefQueue = [];

    if (G.pendingLeave) {
      const leaver = active().filter(p => S.people[p.id].kind === "guest");
      if (leaver.length) {
        const l = pick(leaver); l.status = "gone";
        lines.push(`${name(l)}一大早就結了帳，冒雨走了。昨天的事，嚇壞了他們。`);
      }
      G.pendingLeave = false;
    }

    const payers = active().filter(p => S.people[p.id].kind === "guest");
    const paper = payers.filter(p => p.fake).length;
    const real = payers.length - paper;
    const gain = real * E.roomRate;
    let ledger = `你在櫃台點收昨夜的房錢：${payers.length} 位客人，共 ${payers.length * E.roomRate} 文。`;
    if (paper) ledger += `\n可是有 ${paper * E.roomRate} 文……摸起來是紙做的。\n樓裡有人付的是冥錢。`;
    else if (payers.length) ledger += "\n每一枚都是真銅錢。";
    lines.push(ledger);
    G.stats.paper += paper * E.roomRate;
    (G.ledger = G.ledger || []).push({ date: S.dates[G.night - 1], total: payers.length * E.roomRate, paper: paper * E.roomRate });

    G.coins += gain - E.upkeep;
    let money = `扣掉伙食燈油 ${E.upkeep} 文`;
    if (E.taxNights.includes(G.night)) { G.coins -= E.tax; money += `，再繳縣衙稅銀 ${E.tax} 文`; }
    lines.push(`${money}，\n你手上還剩 ${G.coins} 文。`);

    await narrate(lines);
    if (G.coins < 0) return ending("seized");

    const total = inside().length + 1, fakes = active().filter(p => p.fake).length;
    G.warned = fakes * 2 >= total - 1 && fakes > 0;
    await day();
  }

  // ======================================================
  //  白天：客棧地圖
  // ======================================================
  function assignLocations() {
    const count = {};
    Object.keys(S.locations).forEach(l => count[l] = 0);
    shuffle(inside()).forEach(p => {
      if (p.status === "locked") { p.loc = "woodshed"; count.woodshed++; return; }
      const prefs = p.fake && Math.random() < 0.6 ? S.fakePrefs : S.people[p.id].prefs;
      const want = [pick(prefs), ...prefs, "hall"].find(l => count[l] < S.locations[l].cap);
      p.loc = want || "hall"; count[p.loc]++;
    });
    // 有劇情要發生的兩人，白天常會湊到同一個地方
    const sc = S.scenes.find(s => ready(s) && s.who.every(w => P(w) && P(w).status === "in"));
    if (sc && Math.random() < 0.8) {
      const first = P(sc.who[0]);
      const others = sc.who.slice(1).map(P).filter(p => p.loc !== first.loc);
      const n = inside().filter(p => p.loc === first.loc).length;
      const loc = n + others.length <= S.locations[first.loc].cap ? first.loc : "hall";
      sc.who.map(P).forEach(p => { p.loc = loc; });
    }
  }
  const sceneHere = here => S.scenes.some(s => ready(s) && s.who.every(w => here.some(p => p.id === w)));

  async function day() {
    G.phase = "day";
    G.closing = false;
    G.ap = E.actionsPerDay;
    G.loc = "hall"; G.sel = null;
    assignLocations();
    makePhantom();
    SFX.setUnease(active().filter(p => p.fake).length / (inside().length + 1) * 2);
    $("hud").classList.remove("hidden");
    updateTopbar();
    await goTo("hall", true);
    if (G.warned) await say("", S.warnQuiet, true);
    await startPlot();
    if (G.crowdAngry) { G.crowdAngry = false; await assembly(true); }   // 出了人命，大家自己聚到大廳
    await dayEvent();
    autoSave("day");
    await showLocation();
  }

  // ---------- 小驚嚇：地圖上多一個人 ----------
  function makePhantom() {
    G.phantom = null;
    if (Math.random() > S.phantom.chance) return;
    const empty = Object.keys(S.spots).filter(l => l !== "woodshed" && !inside().some(p => p.loc === l));
    if (empty.length) G.phantom = { loc: pick(empty), done: false };
  }
  const phantomHere = () => G.phantom && !G.phantom.done && G.phantom.loc === G.loc;

  function jumpOverlay(src, silhouette) {
    const d = document.createElement("div");
    d.className = "jump" + (silhouette ? " shadow" : "");
    d.innerHTML = `<img src="assets/${src}" alt="">`;
    stage.appendChild(d);
    setTimeout(() => d.remove(), silhouette ? 380 : 1400);
  }

  async function checkPhantom() {
    const ph = G.phantom; ph.done = true;
    setActions([]);
    const s = S.spots[G.loc], ppl = active().filter(p => p.loc !== "woodshed");
    const r = Math.random();
    if (r < 0.5 && ppl.length) {
      const p = pick(ppl);
      SFX.jolt(); jumpOverlay(`fig_${p.id}.png`);
      p.loc = G.loc;                                          // 那個人真的在這裡
      G.sanity -= 3;
      await sleep(500);
      await say("", fill(pick(p.fake ? S.phantom.personFake : S.phantom.personReal), p).replace(/\{s\}/g, s), true);
    } else if (r < 0.8) {
      const p = pick(ppl.length ? ppl : Object.values(G.people).filter(q => q.status !== "out"));
      SFX.jolt(); if (p) jumpOverlay(`fig_${p.id}.png`, true);
      G.sanity -= 5;
      await sleep(450);
      await say("", pick(S.phantom.nothing).replace(/\{s\}/g, s), true);
    } else {
      SFX.lamp();
      await say("", pick(S.phantom.critter).replace(/\{s\}/g, s), true);
    }
    await showLocation();
  }

  // ---------- 殺人預告 ----------
  const fillPlot = (t, extra = {}) => t.replace(/\{v\}/g, G.plot ? nm(G.plot.victim) : "").replace(/\{n\}/g, extra.n ?? (G.plot ? nm(G.plot.culprit) : "")).replace(/\{b\}/g, extra.b ?? "");
  function plotRemind() {
    if (!G.plot) return setGuestInfo("");
    const w = G.plot.killNight === G.night + 1 ? "今晚" : "明晚";
    setGuestInfo(fillPlot(S.plot.remind).replace("{w}", w));
  }
  async function startPlot() {
    if (G.plot) { plotRemind(); return; }
    if (G.night > 4 || Math.random() > S.plot.chance) return;     // 第七夜是攻城夜，最晚第六夜動手
    const fakes = active().filter(p => p.fake), reals = active().filter(p => !p.fake);
    if (!fakes.length || !reals.length) return;
    G.plot = { culprit: pick(fakes).id, victim: pick(reals).id, killNight: G.night + 2, victimTold: false };
    SFX.sting();
    await say("殺人預告", fillPlot(pick(S.plot.notice)), true);
    plotRemind();
  }
  // 找到證據：在人物頭上標記
  async function gotEvidence(text, extra) {
    const c = P(G.plot.culprit);
    c.evidence = true;
    await say("證據", fillPlot(text, extra), true);
    renderFigures();
  }
  const isCulprit = p => G.plot && G.plot.culprit === p.id && p.status === "in";

  // 深夜：預告的那一晚
  async function resolvePlot() {
    const pl = G.plot;
    if (!pl || pl.killNight !== G.night) return;
    const c = P(pl.culprit), v = P(pl.victim);
    if (!v || v.status !== "in" || v.fake) { G.plot = null; return; }   // 目標已經不在、或已經被換掉
    if (c.status === "locked") { G.plot = null; G.sanity = Math.min(100, G.sanity + 5); return narrate([fillPlot(S.plot.foiledLocked)]); }
    if (c.status !== "in") { G.plot = null; return narrate([fillPlot(S.plot.foiledGone)]); }
    if (G.mugwort) { pl.killNight++; return narrate([fillPlot(S.plot.foiledMugwort)]); }
    SFX.sting();
    await narrate([fillPlot(S.plot.murder)]);
    v.status = "murdered"; G.murdered = v.id; G.sanity -= 10;
    G.plot = null;
  }

  // ---------- 劇情：旁聽的對話與白天事件 ----------
  const ready = x => G.night >= (x.night || 1) && !G.done.has(x.id) && (!x.need || G.done.has(x.need));

  // 從在場的人裡找一段還沒演過的劇情；有畫皮在場就演畫皮版
  async function playScene(present) {
    const ids = present.map(p => p.id);
    const sc = S.scenes.find(s => ready(s) && s.who.every(w => ids.includes(w)));
    if (!sc) return false;
    G.done.add(sc.id);
    const fake = sc.who.map(P).find(p => p.fake);
    if (fake) {
      const alt = sc.fake && sc.fake[fake.id];
      await playLines(alt || [sc.lines[0], ["", S.fakeTwist]], { f: name(fake) });
    } else {
      await playLines(sc.lines);
      if (sc.sanity) G.sanity = Math.min(100, G.sanity + sc.sanity);
      if (sc.effect === "guard") G.guard = true;
    }
    return true;
  }

  async function dayEvent() {
    const ev = S.events.find(e => ready(e) && e.who.every(w => P(w) && P(w).status === "in"));
    if (!ev || Math.random() > 0.75) return;
    G.done.add(ev.id);
    const fake = ev.who.map(P).find(p => p.fake);
    if (fake) {                                      // 畫皮混在裡面：事情演到一半就不對勁了
      await playLines([ev.lines[0], ev.lines[1] || ev.lines[0], ["", S.fakeTwist]].slice(0, 3), { f: name(fake) });
      return;
    }
    await playLines(ev.lines);
    const opts = ev.choices.map((c, i) => ({ label: c.label + (c.coins ? `（${-c.coins} 文）` : ""), value: i, disabled: c.coins && G.coins + c.coins < 0 }));
    const c = ev.choices[await choose("你要怎麼做？", opts)];
    G.stats.events++;
    if (c.coins) { G.coins += c.coins; updateTopbar(); }
    if (c.flag) G.flags[c.flag] = true;
    Object.entries(c.aff || {}).forEach(([id, n]) => { if (P(id)) P(id).affection += n; });
    Object.entries(c.item || {}).forEach(([k, n]) => { G.items[k] += n; });
    if (c.lock && P(c.lock)) { P(c.lock).status = "locked"; P(c.lock).loc = "woodshed"; }
    await playLines(c.lines);
    (c.leave || []).forEach(id => { if (P(id)) P(id).status = "gone"; });
    renderFigures();
  }

  function clearFigures() { $("figures").innerHTML = ""; }
  function renderFigures() {
    const here = inside().filter(p => p.loc === G.loc);
    const box = $("figures");
    box.innerHTML = "";
    const n = here.length;
    const h = n <= 3 ? 74 : n <= 5 ? 62 : 52;
    here.forEach((p, i) => {
      const d = document.createElement("div");
      d.className = "fig" + (G.sel === p.id ? " sel" : "") + (p.known ? " known" : "");
      d.style.height = h + "%";
      d.style.left = ((i + 1) / (n + 1)) * 100 + "%";
      const ev = p.evidence && !p.known && p.status === "in" ? `（${S.plot.evidenceTag}）` : "";
      d.innerHTML = `<img src="assets/fig_${p.id}.png" alt=""><span class="tag">${name(p)}${p.known ? "（畫皮）" : ""}${ev}${p.status === "locked" ? "（關押中）" : ""}</span>`;
      d.addEventListener("click", e => { e.stopPropagation(); selectPerson(p); });
      box.appendChild(d);
    });
    return here;
  }

  async function goTo(loc, silent) {
    G.loc = loc; G.sel = null;
    closePanel();
    setActions([]); clearFigures();          // 移動途中不能再點按鈕或人物
    await fadeTo(async () => { setScene(`loc_${loc}.jpg`); renderFigures(); });
    if (!silent) await showLocation();
  }

  // ======================================================
  //  v0.5：掌櫃的過去、門主線索、大廳議事、個人支線、角色特殊玩法
  // ======================================================
  async function remember() {
    if (G.memory >= S.past.length) return;
    const hudOn = !$("hud").classList.contains("hidden");
    await narrate([`${S.pastTitle}\n\n${S.past[G.memory]}`]);
    G.memory++;
    if (hudOn) $("hud").classList.remove("hidden");
  }

  // 門主線索：每次揭露門主的一項特徵
  function clueText(type) {
    const m = G.master, t = S.traits[m] || {}, C = S.master.clue;
    if (type === "sex") return C.sex.replace("{v}", t.sex);
    if (type === "age") return C.age[t.age];
    if (type === "local") return C.local[String(!!t.local)];
    if (type === "night") return C.night.replace("{v}", arrivalNight(m));
    const r = S.people[m].room;
    return C.room.replace("{v}", r ? S.locations[r].name : "大廳的通鋪");
  }
  function nextClue() {
    if (!G.master || G.masterExposed) return null;
    const left = ["sex", "age", "local", "night", "room"].filter(t => !G.clueTypes.includes(t));
    if (!left.length) return null;
    const type = pick(left);
    G.clueTypes.push(type);
    const text = clueText(type);
    G.clues.push(text);
    return text;
  }
  async function addClue() {
    const c = nextClue();
    if (c) await say("線索", `${c}\n${S.master.clueIntro}`, true);
  }

  // ---------- 大廳議事 ----------
  async function assembly(auto) {
    if (!auto) spend();
    G.assemblyDay = G.night;
    setActions([]);
    if (G.loc !== "hall") await goTo("hall", true);
    const A_ = S.assembly;
    await say("議事", auto ? A_.afterMurder : A_.open, true);
    const npcs = active();
    if (npcs.length < 3) { await say("", A_.nobody, true); return showLocation(); }
    const votes = new Map(), accusers = new Map();
    const fakesOf = except => npcs.filter(p => p.fake && p !== except);
    for (const a of shuffle(npcs).slice(0, 3)) {
      let b = null, line = "";
      const others = npcs.filter(p => p !== a);
      if (a.fake) {
        const reals = others.filter(p => !p.fake);
        if (!reals.length) continue;
        b = pick(reals);
        line = pick(A_.accuseFake).replace(/\{b\}/g, name(b));
        if (Math.random() < 0.35) line += "\n" + pick(A_.fakeTell).replace(/\{a\}/g, name(a));
      } else {
        const culprit = G.plot && P(G.plot.culprit);
        const known = others.find(p => p.known);
        const grudge = (S.grudges[a.id] || []).map(P).filter(p => p && p.status === "in");
        if (culprit && culprit.evidence && culprit.status === "in" && culprit !== a) b = culprit;
        else if (known) b = known;
        else if (fakesOf(a).length && Math.random() < 0.5) b = pick(fakesOf(a));
        else if (grudge.length && Math.random() < 0.6) b = pick(grudge);
        else if (Math.random() < 0.6) b = pick(others);
        if (!b) continue;
        if (grudge.includes(b) && !b.fake && Math.random() < 0.7) line = pick(A_.grudge).replace(/\{b\}/g, name(b));
        else {
          const own = S.people[b.id].dayTells || [];
          const reason = b.fake && Math.random() < 0.6 ? fill(pick([...S.dayTells, ...own]), b) : pick(A_.reasons).replace(/\{b\}/g, name(b));
          line = pick(A_.accuseReal).replace(/\{b\}/g, name(b)).replace("{r}", reason);
        }
      }
      votes.set(b, (votes.get(b) || 0) + 1);
      accusers.set(b, [...(accusers.get(b) || []), a]);
      await say(name(a), line, true);
    }
    if (!votes.size) { await say("", A_.nobody, true); return showLocation(); }
    const top = [...votes.entries()].sort((x, y) => y[1] - x[1] || Math.random() - 0.5)[0][0];
    const nb = name(top), C = A_.choices;
    await say("", A_.verdict.replace(/\{b\}/g, nb), true);
    const c = await choose(`要怎麼處理${nb}？`, [
      { label: C.lock.replace("{b}", nb), value: "lock", cls: "danger" },
      { label: C.defend.replace("{b}", nb), value: "defend" },
      { label: C.dismiss, value: "dismiss" }
    ]);
    if (c === "lock") { top.status = "locked"; top.loc = "woodshed"; if (!top.fake) top.affection -= 3; await say("", A_.lockText.replace(/\{b\}/g, nb), true); }
    else if (c === "defend") { top.affection += 2; (accusers.get(top) || []).forEach(a => { if (!a.fake) a.affection--; }); await say("", A_.defendText.replace(/\{b\}/g, nb), true); }
    else await say("", A_.dismissText.replace(/\{b\}/g, nb), true);
    if (!auto) await showLocation();
  }

  // ---------- 個人支線 ----------
  const qs = id => (G.quests[id] = G.quests[id] || { step: 0, done: false, broken: false });
  const alive = p => p && ["in", "locked"].includes(p.status);
  // 找出可以在「target」（人物 id 或 "loc:地點"）推進的支線
  function questsAt(target) {
    return S.quests.filter(q => {
      const st = qs(q.id), owner = P(q.owner), step = q.steps[st.step];
      if (st.done || st.broken || !step || !alive(owner)) return false;
      if (!step.at.includes(target)) return false;
      if (st.step === 0) return owner.status === "in" && !owner.fake && owner.affection >= (step.minAff || 0);
      return true;
    });
  }
  function questButtons(target) {
    return questsAt(target).map(q => {
      const step = q.steps[qs(q.id).step], cost = step.cost && step.cost.coins;
      return { label: `【${q.title}】${step.label}${cost ? `（${cost} 文）` : ""}`, cls: "quest",
               disabled: G.ap <= 0 || (cost && G.coins < cost), fn: () => runQuest(q, target) };
    });
  }
  async function runQuest(q, target) {
    const st = qs(q.id), step = q.steps[st.step], owner = P(q.owner);
    const who = target.startsWith("loc:") ? null : P(target);
    spend(); setActions([]);
    // 支線的主人已經被換掉：牠不記得你們之間的事
    if (who && who === owner && owner.fake) {
      st.broken = true;
      await say("", S.questForget.replace(/\{t\}/g, q.title).replace(/\{n\}/g, name(owner)), true);
      return afterAction(who);
    }
    if (who && who !== owner && who.fake) {
      await say("", S.questTargetFake.replace(/\{n\}/g, name(who)), true);
      return afterAction(who);
    }
    if (step.cost && step.cost.coins) { G.coins -= step.cost.coins; updateTopbar(); }
    await playLines(step.lines, { n: who ? name(who) : "" });
    if (step.memory) await remember();
    if (step.choices) {
      const opts = step.choices.filter(c => !c.lover || !G.lover).map((c, i) => ({ label: c.label, value: c }));
      const c = await choose("你要怎麼回答？", opts);
      if (c.lover && !G.lover) G.lover = q.owner;
      if (c.flag) G.flags[c.flag] = true;
      if (c.sanity) G.sanity = Math.min(100, G.sanity + c.sanity);
      Object.entries(c.aff || {}).forEach(([id, n]) => { if (P(id)) P(id).affection += n; });
      Object.entries(c.item || {}).forEach(([k, n]) => { G.items[k] += n; });
      await playLines(c.lines);
    }
    if (step.after) await playLines(step.after);
    if (step.clue) await addClue();
    st.step++;
    if (st.step >= q.steps.length) { st.done = true; G.stats.quests++; }
    await afterAction(who);
  }

  // ---------- 角色的特殊玩法 ----------
  function specialButtons(p) {
    if (p.status !== "in") return [];
    const X = S.special, noAp = G.ap <= 0, list = [];
    if (p.id === "gu") list.push({ label: `請顧老雕像（${X.carve.price} 文）`, disabled: noAp || !!G.carve || G.coins < X.carve.price, fn: () => carve(p) });
    if (p.id === "he") list.push({ label: `買鹽（${X.salt.qty} 包 ${X.salt.price * X.salt.qty} 文）`, disabled: G.coins < X.salt.price * X.salt.qty, fn: () => buySalt(p) });
    if (p.id === "tou") list.push({ label: `請石頭打聽（${X.errand.price} 文）`, disabled: noAp || G.coins < X.errand.price, fn: () => errand(p) });
    return list;
  }
  async function carve(p) {
    const others = inside().filter(o => o !== p);
    const t = await choose(S.special.carve.ask, [...others.map(o => ({ label: name(o), value: o })), { label: "算了", value: null }]);
    if (!t) return selectPerson(p);
    spend(); G.coins -= S.special.carve.price; updateTopbar();
    G.carve = t.id;
    await say(name(p), `好，${name(t)}。老頭子記下了。明早給你。`, true);
    await afterAction(p);
  }
  async function buySalt(p) {
    const X = S.special.salt;
    setActions([]);
    G.coins -= X.price * X.qty; G.items.salt += X.qty; updateTopbar();
    if (p.fake) G.sand += X.qty;
    await say(name(p), p.fake ? X.buyFake : X.buy, true);
    await afterAction(p);
  }
  async function errand(p) {
    const X = S.special.errand;
    spend(); G.coins -= X.price; updateTopbar(); setActions([]);
    const others = active().filter(o => o !== p);
    const reals = others.filter(o => !o.fake), fakes = others.filter(o => o.fake && !o.known);
    let t;
    if (p.fake && reals.length) t = X.lie.replace(/\{r\}/g, name(pick(reals)));
    else if (fakes.length && Math.random() < 0.6) t = X.seeFake.replace(/\{f\}/g, name(pick(fakes)));
    else t = X.seeReal.replace(/\{r\}/g, reals.length ? name(pick(reals)) : "沒有人");
    await say(name(p), t, true);
    await afterAction(p);
  }

  // ---------- 線索簿 ----------
  function openJournal() {
    if (!G) return;
    const qrows = S.quests.filter(q => G.quests[q.id] && (G.quests[q.id].step > 0 || G.quests[q.id].broken)).map(q => {
      const st = G.quests[q.id], step = q.steps[st.step];
      const state = st.broken ? "（託付你的人，已經不記得這件事了）" : st.done ? "（已完成）" : step && step.hint ? step.hint : "";
      return `<div class="item"><span class="nm">${q.title}</span><span class="ds">${S.people[q.owner].name}・${state}</span></div>`;
    }).join("");
    const clues = G.clues.map(c => `<p>・${c}</p>`).join("");
    const past = S.past.slice(0, G.memory).map(c => `<p>${c.replace(/\n/g, "<br>")}</p>`).join("");
    const lover = G.lover ? `<p>你和${S.people[G.lover].name}，心意相通。</p>` : "";
    openPanel("線索簿", `<h3 class="sub">託付</h3><div class="shop">${qrows || "<p>還沒有人託付你什麼。和客人多聊聊、奉杯茶吧。</p>"}</div>
      <h3 class="sub">門　主</h3><div class="journal">${clues || "<p>無面門的頭領，藏在某個人的皮裡。完成客人的託付、或釘死畫皮時，會得到線索。</p>"}${G.clues.length >= 2 && !G.masterExposed ? "<p class='hint'>有把握的話，可以在「處置」裡指認門主。</p>" : ""}${G.masterExposed ? "<p>門主已經現形。</p>" : ""}</div>
      <h3 class="sub">從　前</h3><div class="journal">${past || "<p>……你不太願意去想以前的事。</p>"}</div>${lover}`);
  }

  function dayActions() {
    const list = [
      { label: "客棧地圖", fn: openMap },
    ];
    const noAp = G.ap <= 0;
    const here = active().filter(p => p.loc === G.loc);
    if (phantomHere()) list.push({ label: `查看${S.spots[G.loc]}`, fn: checkPhantom });
    if (G.loc === "hall" && G.night >= 2 && G.assemblyDay !== G.night && active().length >= 3)
      list.push({ label: "召集議事（1 行動）", disabled: noAp, fn: () => assembly(false) });
    list.push(...questButtons("loc:" + G.loc));
    if (G.loc === "kitchen") list.push({ label: "採買雜貨", fn: openShop });
    if (G.loc === "counter") list.push({ label: "翻看帳本", fn: openLedger });
    if (here.length >= 2) list.push({ label: sceneHere(here) ? "旁聽・似乎在談什麼（1 行動）" : "旁聽（1 行動）", disabled: noAp, fn: () => overhear(here) });
    if (G.loc === "corridor") list.push({ label: "貼門偷聽（1 行動）", disabled: noAp, fn: eavesdrop });
    if (G.loc.startsWith("room")) list.push({ label: "搜房（1 行動）", disabled: noAp, fn: searchRoom });
    list.push("sep", { label: "入夜", cls: "danger", fn: () => endDay(false) });
    return list;
  }

  // 旁聽：同一個地點兩人以上
  async function overhear(here) {
    spend(); setActions([]);
    if (!(await playScene(here))) {
      const f = here.find(p => p.fake), o = here.find(p => p !== f);
      const t = f && Math.random() < 0.6
        ? fill(pick(S.overhearFake), null).replace(/\{f\}/g, name(f)).replace(/\{o\}/g, name(o))
        : (() => { const [a, b] = shuffle(here); return pick(S.overhearReal).replace(/\{a\}/g, name(a)).replace(/\{b\}/g, name(b)); })();
      await say("旁聽", t, true);
    }
    await showLocation();
  }

  // 走廊偷聽：聽有人在的客房
  async function eavesdrop() {
    spend(); setActions([]);
    const rooms = ["room1", "room2", "room3"].map(r => active().filter(p => p.loc === r)).filter(a => a.length);
    if (!rooms.length) { await say("偷聽", "你把耳朵貼在每一扇門上。房裡都沒有人。", true); return showLocation(); }
    const ppl = pick(rooms);
    const roomName = S.locations[ppl[0].loc].name;
    await say("偷聽", `你把耳朵貼在${roomName}的門上。`, true);
    if (ppl.length >= 2 && await playScene(ppl)) return showLocation();
    const f = ppl.find(p => p.fake);
    const who = f && Math.random() < 0.7 ? f : pick(ppl);
    const t = who.fake && who === f ? pick(S.eavesFake) : pick(S.eavesReal);
    await say("偷聽", fill(t, who), true);
    await showLocation();
  }

  // 搜房：翻看不在房裡的住客的行李
  async function searchRoom() {
    const owners = inside().filter(p => p.room === G.loc && p.loc !== G.loc);
    if (!owners.length) { await say("", "這間房的住客都在房裡，或者這間房沒有人住。不好下手。", false); return; }
    const pickP = await choose("要翻誰的行李？", [...owners.map(p => ({ label: name(p), value: p })), { label: "算了", value: null }]);
    if (!pickP) return showLocation();
    spend();
    if (isCulprit(pickP)) await gotEvidence(pick(S.plot.evidenceSearch));
    else {
      const t = pickP.fake && Math.random() < 0.7 ? fill(pick(S.searchFake), pickP) : S.people[pickP.id].belongings;
      await say("搜房", t, true);
    }
    await showLocation();
  }

  function openLedger() {
    const rows = inside().filter(p => S.people[p.id].kind === "guest").map(p =>
      `<div class="item"><span class="nm">${S.people[p.id].fullName}</span><span class="ds">第 ${p.admittedNight} 夜入住・${p.room ? S.locations[p.room].name : "—"}${p.status === "locked" ? "・關在柴房" : ""}</span></div>`).join("");
    const money = (G.ledger || []).map(l => `<div class="item"><span class="nm">${l.date}</span><span class="ds">收房錢 ${l.total} 文${l.paper ? `，其中紙錢 ${l.paper} 文` : ""}</span></div>`).join("");
    openPanel("歸雁樓帳本", `<div class="shop">${rows || "<p>樓裡沒有住客。</p>"}</div><h3 class="sub">房錢</h3><div class="shop">${money || "<p>還沒有收過房錢。</p>"}</div>`);
  }

  async function showLocation(text) {
    const here = renderFigures();
    const L = S.locations[G.loc];
    setActions(dayActions(), true);
    plotRemind();
    const who = phantomHere() && !here.length ? S.phantom.arrive.replace(/\{s\}/g, S.spots[G.loc])
      : here.length ? `這裡有：${here.map(name).join("、")}。點選人物可以互動。` : "這裡一個人也沒有。";
    const ph = A.locations[G.loc]?.placeholder ? "（此地背景為暫代圖）" : "";
    await say(L.name, text || `${L.desc}\n${who}${ph}`);
    if (G.ap <= 0) await outOfTime();
  }

  function openMap() {
    const counts = {};
    inside().forEach(p => counts[p.loc] = (counts[p.loc] || 0) + 1);
    if (G.phantom && !G.phantom.done) counts[G.phantom.loc] = (counts[G.phantom.loc] || 0) + 1;   // 地圖上多出來的那一個
    const cell = (loc, cls = "") => {
      const L = S.locations[loc];
      return `<button data-loc="${loc}" class="${cls}${G.loc === loc ? " here" : ""}">${L.name}<small>${counts[loc] || 0} 人${L.cap < 99 ? `／上限 ${L.cap}` : ""}${G.loc === loc ? "・你在這裡" : ""}</small></button>`;
    };
    openPanel("歸雁樓", `<div class="map">
        <div class="floor">二　樓</div>${cell("room1")}${cell("room2")}${cell("room3")}${cell("corridor", "corridor")}
        <div class="floor">一　樓</div>${cell("counter")}${cell("hall", "hall")}${cell("kitchen")}
        <div class="floor">後　頭</div>${cell("woodshed")}${cell("yard")}<div></div>
      </div><p style="color:var(--teal-dim);font-size:.85em;margin-top:.8em">移動不花行動點。</p>`,
      body => body.querySelectorAll("button[data-loc]").forEach(b => b.addEventListener("click", () => goTo(b.dataset.loc))));
  }

  function shopHtml() {
    return `<div class="money">銅錢 ${G.coins} 文</div><div class="shop">${Object.entries(S.items).map(([k, it]) =>
      `<div class="item"><span class="nm">${it.name}</span><span class="ds">${it.desc}</span><span class="qty">有 ${G.items[k]}</span>
       <button data-buy="${k}" ${G.coins < it.price ? "disabled" : ""}>${it.price} 文</button></div>`).join("")}</div>`;
  }
  function openShop() {
    openPanel("灶房雜貨", shopHtml(), function bind(body) {
      body.querySelectorAll("button[data-buy]").forEach(b => b.addEventListener("click", () => {
        const k = b.dataset.buy, it = S.items[k];
        if (G.coins < it.price) return;
        G.coins -= it.price; G.items[k]++;
        updateTopbar();
        body.innerHTML = shopHtml(); bind(body);
      }));
    });
  }
  function openItems() {
    const rows = Object.entries(S.items).map(([k, it]) =>
      `<div class="item"><span class="nm">${it.name}</span><span class="ds">${it.desc}</span><span class="qty">有 ${G.items[k]}</span></div>`).join("");
    openPanel("身上的道具", `<div class="money">銅錢 ${G.coins} 文</div><div class="shop">${rows}</div>`);
  }

  // ---------- 與人物互動 ----------
  function spend() { G.ap--; updateTopbar(); }

  function selectPerson(p) {
    if (G.phase !== "day") return;
    G.sel = p.id;
    renderFigures();
    const d = S.people[p.id], noAp = G.ap <= 0;
    const locked = p.status === "locked";
    const list = [
      { label: "閒聊", disabled: noAp || locked, fn: () => chat(p) },
      { label: "問起他人", disabled: noAp || locked, fn: () => askAbout(p) },
      { label: `奉茶（${E.teaPrice} 文）`, disabled: noAp || locked || G.coins < E.teaPrice, fn: () => tea(p) },
      { label: "觀察", disabled: noAp, fn: () => observe(p) },
      { label: "跟蹤（2 行動）", disabled: G.ap < 2 || locked, fn: () => follow(p) },
      ...(locked ? [] : questButtons(p.id)),
      ...specialButtons(p),
      { label: "處置……", disabled: noAp, fn: () => disposeMenu(p) },
      "sep",
      { label: "返回", fn: () => { G.sel = null; showLocation(); } }
    ];
    setActions(list, true);
    say(d.fullName || d.name, locked ? `${name(p)}被鎖在柴房裡，隔著門板看著你。` : `你走到${name(p)}身邊。`);
  }

  async function afterAction(p) {
    if (p && (p.status === "in" || p.status === "locked") && p.loc === G.loc && G.ap > 0) selectPerson(p);
    else { G.sel = null; await showLocation(); }   // 行動點用完時，showLocation 會接著入夜
  }

  async function chat(p) {
    spend(); setActions([]);
    const d = S.people[p.id];
    // 真人照順序說新的話，說完了才重複；畫皮說的話混著專屬和共用台詞
    let line = p.fake ? pick([...(d.fakeChat || []), ...S.fakeChat])
      : p.chatIdx < d.chat.length ? d.chat[p.chatIdx++] : pick(d.chat);
    // 特別台詞：樓裡有某人時才會說（例如錢婆婆認出婦人），每句只說一次
    const special = Object.entries(d.chatIf || {}).find(([who]) => {
      const o = G.people[who];
      return o && (o.status === "in" || o.status === "locked") && !(p.saidIf || []).includes(who);
    });
    if (special && !p.fake) { line = special[1]; (p.saidIf = p.saidIf || []).push(special[0]); }
    if (G.plot && G.plot.victim === p.id && !G.plot.victimTold && !p.fake) { line = S.plot.victimChat; G.plot.victimTold = true; }
    // 戀人：活人說情話；被換掉的戀人會說些讓人發毛的話
    if (G.lover === p.id && Math.random() < 0.6) line = p.fake ? pick(S.lover.fakeChat) : pick(S.lover.chat[p.id] || d.chat);
    // 啞姑：偶爾畫出樓裡「沒有臉」的人
    if (p.id === "yagu" && Math.random() < S.special.sketch.chance) {
      const X = S.special.sketch, others = active().filter(o => o !== p && !o.known);
      const target = p.fake ? pick(others.filter(o => !o.fake).concat([null])) : pick(others.filter(o => o.fake).concat([null]));
      line = target ? X.hit.replace("{s}", S.people[target.id].sketch || name(target)) : X.none;
    }
    if (!p.fake) p.affection++;
    await say(d.name, line, true);
    await afterAction(p);
  }

  async function askAbout(p) {
    const others = inside().filter(o => o !== p);
    if (!others.length) return say("", "樓裡沒有別人可以問。");
    const o = await choose(`要向${name(p)}打聽誰？`, [...others.map(o => ({ label: name(o), value: o })), { label: "算了", value: null }]);
    if (!o) return selectPerson(p);
    spend();
    const d = S.people[p.id];
    let t;
    if (!p.fake && isCulprit(o) && G.plot.victim !== p.id && Math.random() < 0.5) {
      await gotEvidence(S.plot.evidenceAsk, { b: name(o) });
      return afterAction(p);
    }
    if (p.id === "ye") {                               // 葉姑娘聽心跳：約兩成會聽錯；她是畫皮的話，反著說
      const H = S.special.heart;
      const right = p.fake ? Math.random() < 0.3 : Math.random() < H.accuracy;
      t = (o.fake === right ? H.none : H.some);
    }
    else if (p.fake) t = pick(S.askFake);
    else if (o.fake && Math.random() < 0.6) t = pick(S.askAboutFake);
    else t = (d.opinions && d.opinions[o.id]) || pick(S.opinionsDefault);
    await say(d.name, fill(t, p, { b: name(o) }), true);
    await afterAction(p);
  }

  async function tea(p) {
    spend(); setActions([]);
    G.coins -= E.teaPrice; updateTopbar();
    const d = S.people[p.id];
    const drinks = !p.fake || Math.random() < 0.25;       // 畫皮偶爾也會勉強喝一口
    await say("", fill(pick(drinks ? S.teaReal : S.teaFake), p), true);
    if (!p.fake) {
      p.affection += 2;
      if (p.affection >= 3 && d.secret && !p.secretTold) {
        p.secretTold = true; G.flags["secret_" + p.id] = true;
        await say(d.name, d.secret, true);
        if (["qin", "han", "liu", "doctor"].includes(p.id)) await remember();   // 這幾個人的秘密，會勾起掌櫃的回憶
      }
    }
    await afterAction(p);
  }

  async function follow(p) {
    G.ap -= 2; updateTopbar(); setActions([]);
    const t = p.fake && Math.random() < 0.7 ? pick(S.followFake) : S.people[p.id].follow || pick(S.dayNormal);
    await fadeTo(async () => {});
    if (isCulprit(p)) await gotEvidence(S.plot.evidenceFollow);
    else await say("跟蹤", fill(t, p), true);
    await afterAction(p);
  }

  async function observe(p) {
    spend(); setActions([]);
    const own = S.people[p.id].dayTells || [];          // 角色專屬的破綻
    const rate = G.flags.liuSpared ? 0.85 : 0.7;         // 柳先生教過看破綻的訣竅
    const t = p.fake && Math.random() < rate ? pick([...S.dayTells, ...own, ...own]) : pick(S.dayNormal);
    if (isCulprit(p) && Math.random() < 0.5) await gotEvidence(S.plot.evidenceObserve);
    else await say("", fill(t, p), true);
    await afterAction(p);
  }

  function disposeMenu(p) {
    const locked = p.status === "locked", isGuest = S.people[p.id].kind === "guest";
    setActions([
      locked ? { label: "放出來", fn: () => release(p) } : { label: `關進柴房（銅鎖 ${G.items.lock}）`, disabled: G.items.lock <= 0, fn: () => lockUp(p) },
      { label: "趕出去", disabled: !isGuest || locked, fn: () => expel(p) },
      ...(p.evidence && !p.known ? [{ label: "拿出證據對質", cls: "decide", fn: () => confront(p) }] : []),
      ...(G.master && !G.masterExposed && G.clues.length >= 2 && p.status !== "dead"
        ? [{ label: G.accuseDay === G.night ? "（今天已經指認過了）" : S.master.accuseLabel, cls: "danger", disabled: G.accuseDay === G.night, fn: () => accuseMaster(p) }] : []),
      { label: `貼硃砂符（${G.items.talisman}）`, disabled: G.items.talisman <= 0 || p.known, fn: () => talisman(p) },
      { label: `桃木釘（${G.items.peach}）`, cls: "danger", disabled: G.items.peach <= 0, fn: () => confirmKill(p) },
      "sep",
      { label: "算了", fn: () => selectPerson(p) }
    ]);
    say("", `要怎麼處置${name(p)}？`);
  }

  async function lockUp(p) {
    spend(); G.items.lock--; setActions([]);
    p.status = "locked"; p.loc = "woodshed";
    await say("", fill(S.dispose.lockText, p), true);
    await afterAction(null);
  }
  async function release(p) {
    spend(); setActions([]);
    p.status = "in"; p.loc = "hall";
    await say("", fill(S.dispose.releaseText, p), true);
    await afterAction(null);
  }
  async function expel(p) {
    spend(); setActions([]);
    p.status = "gone";
    await say("", fill(S.dispose.expelText, p), true);
    await afterAction(null);
  }
  // 指認門主：對了，門主現形；錯了，心神大降、對方記恨
  async function accuseMaster(p) {
    spend(); setActions([]);
    G.accuseDay = G.night;
    if (p.id === G.master) {
      SFX.sting();
      await playLines(S.master.accuseRight, { n: name(p) });
      await exposeMaster(p);
    } else {
      await playLines(S.master.accuseWrong, { n: name(p) });
      G.sanity -= 10; p.affection -= 3;
    }
    await afterAction(p);
  }
  async function exposeMaster(p) {
    G.masterExposed = true; p.known = true;
    if (p.status === "in" || p.status === "locked") { /* 現形但還在 */ }
    await say("", S.master.exposedEffect, true);
    if (G.memory < S.past.length) await remember();
  }

  // 有行兇證據：當面拆穿，效果同硃砂符，但不花道具
  async function confront(p) {
    spend(); setActions([]);
    p.known = true; SFX.sting();
    await say("", fill(S.plot.confront, p), true);
    await afterAction(p);
  }

  async function talisman(p) {
    spend(); G.items.talisman--; setActions([]);
    if (p.fake) { p.known = true; SFX.sting(); await say("", fill(S.dispose.talismanFake, p), true); }
    else { p.affection -= 2; await say("", fill(S.dispose.talismanReal, p), true); }
    await afterAction(p);
  }
  function confirmKill(p) {
    setActions([
      { label: "動手", cls: "danger", fn: () => kill(p) },
      { label: "再想想", fn: () => disposeMenu(p) }
    ]);
    say("", `你握緊了桃木釘。\n${p.known ? "符紙已經證明牠不是人。" : "一旦釘下去，就沒有回頭路了。"}`);
  }
  async function kill(p) {
    spend(); G.items.peach--; setActions([]);
    p.status = "dead";
    if (p.fake) {
      G.stats.killedFakes++;
      G.coins += E.bounty; updateTopbar();
      await say("", fill(S.dispose.killFake, p, { b: E.bounty }), true);
      if (p.id === G.master && !G.masterExposed) await exposeMaster(p);
      else { const c = nextClue(); if (c) await say("", S.master.dying.replace("{c}", c), true); }
    } else {
      G.wrongKills++; G.sanity -= 25; updateTopbar();
      SFX.sting();
      await say("", fill(S.dispose.killReal, p), true);
      if (G.wrongKills >= 2) return ending("jailed");
      await say("縣衙", S.dispose.wrongKill1, true);
      G.pendingLeave = true;
      // 死者親近的人，明早會離開
      S.bonds.forEach(b => {
        const other = b.a === p.id ? b.b : b.b === p.id ? b.a : null;
        if (other && P(other) && P(other).status === "in" && !P(other).fake) G.griefQueue.push({ id: other, text: b.grief[other] });
      });
    }
    await afterAction(null);
  }

  async function outOfTime() {
    if (G.closing) return;             // 已經在入夜流程中
    setActions([]);
    await say("", "天色暗了下來。該準備開門了。", true);
    await endDay(true);
  }

  async function endDay(forced) {
    if (G.phase !== "day" || G.closing) return;
    G.closing = true;
    // 主動按「入夜」時一定先確認，避免誤觸；有艾草就順便問要不要點
    const hasMug = G.items.mugwort > 0 && !G.mugwort;
    if (!forced || hasMug) {
      const opts = [];
      if (hasMug) opts.push({ label: `點燃艾草再入夜（剩 ${G.items.mugwort}）`, value: "mug" });
      opts.push({ label: "入夜", cls: "danger", value: "go" });
      if (!forced) opts.push({ label: "再等等", value: null });
      const prompt = forced ? "天黑了。今晚要點艾草嗎？"
        : G.ap > 0 ? `還有 ${G.ap} 次行動沒用。確定要入夜嗎？` : "確定要入夜嗎？";
      const use = await choose(prompt, opts);
      if (use === null) { G.closing = false; return showLocation(); }
      if (use === "mug") { G.items.mugwort--; G.mugwort = true; }
    }
    G.phase = "night";
    clearFigures();
    G.night++;
    autoSave("night");
    await startNight();
  }

  // ======================================================
  //  第七夜與結局
  // ======================================================
  async function finalNight() {
    $("hud").classList.add("hidden");
    await fadeTo(async () => setScene("loc_hall.jpg"));
    if (massacreCheck()) return ending("massacre");
    const fakes = active().filter(p => p.fake).length;
    await narrate(["戰鼓響了一整夜。\n你守在大門後，一夜沒有闔眼。"]);
    if (fakes) return ending("burned");
    const lover = G.lover && P(G.lover);
    if (G.masterExposed && G.memory >= S.past.length) return ending("faceless");
    if (lover && !lover.fake && isIn(lover)) return ending("returning");
    ending("defended");
  }

  function ending(key) {
    const v = S.endings[key];
    G.phase = "end";
    clearFigures();
    stage.classList.remove("lamp-on", "hands-view", "shaken"); clearFx();
    $("hud").classList.add("hidden");
    $("result-title").textContent = v.title;
    $("result-title").className = v.bad ? "bad" : "";
    $("result-desc").textContent = v.desc.replace(/\{l\}/g, G.lover ? S.people[G.lover].name : "");
    const st = { in: "在樓裡", locked: "關在柴房", dead: "死了", gone: "離開了", refused: "被拒於門外", out: "沒有來", murdered: "被畫皮殺害" };

    // 後日談：相關的人都活著、是真人，而且做過對應的選擇
    const alive = id => { const p = P(id); return p && !p.fake && ["in", "locked", "gone"].includes(p.status); };
    const epis = key === "massacre" ? [] : S.epilogues.filter(e => G.flags[e.flag] && e.need.every(alive));
    if (key !== "massacre" && G.lover && alive(G.lover) && S.loverEpilogue[G.lover]) epis.unshift({ text: S.loverEpilogue[G.lover], title: "有情人" });

    // 稱號
    const T = S.titles, got = [];
    if (["defended", "returning", "faceless"].includes(key) && G.wrongKills === 0) got.push(T.sharp);
    if (G.masterExposed) got.push(T.master);
    if (G.memory >= S.past.length) got.push(T.past);
    if (G.stats.quests >= 3) got.push(T.helper);
    if (G.stats.killedFakes >= 2) got.push(T.hunter);
    if (G.stats.refused >= 4) got.push(T.cold);
    if (G.stats.refused === 0 && G.night >= 7) got.push(T.open);
    if (G.stats.paper > 100) got.push(T.paper);
    if (G.stats.events >= 3) got.push(T.busy);
    if (G.wrongKills > 0) got.push(T.killer);
    epis.forEach(e => e.title && got.push({ name: e.title, desc: "後日談" }));

    // 真相簿：每個住過的人翻開，畫皮的那張是紅色的模樣
    const cards = Object.values(G.people).filter(p => p.status !== "out").map(p => {
      const d = S.people[p.id], hasEv = A.chars[p.id].eyes;
      const img = p.fake && hasEv ? `event_${p.id}.jpg` : `fig_${p.id}.png`;
      const what = p.fake ? (p.replacedNight ? `畫皮・第 ${p.replacedNight} 夜被換` : `畫皮・第 ${p.admittedNight || "?"} 夜叩門`) : "活人";
      return `<div class="card${p.fake ? " fake" : ""}"><div class="pic" style="background-image:url(assets/${img})"></div>
        <div class="nm">${d.fullName}</div><div class="what">${what}</div><div class="st">${st[p.status]}</div></div>`;
    }).join("");

    $("result-rows").innerHTML = `<p style="color:var(--teal-dim)">撐到第 ${G.night} 夜・銅錢 ${G.coins} 文・誤殺 ${G.wrongKills} 人</p>
      ${got.length ? `<div class="titles">${got.map(t => `<span title="${t.desc}">【${t.name}】</span>`).join("")}</div>` : ""}
      ${epis.length ? `<div class="epilogue">${epis.map(e => `<p>${e.text}</p>`).join("")}</div>` : ""}
      <h3 class="sub">真　相　簿</h3>
      <div class="truth">${cards}</div>`;
    $("result").classList.remove("hidden");
  }

  // ======================================================
  //  確認視窗
  // ======================================================
  let confirmResolve = null;
  function confirmBox(text, yes = "確定", danger = false, no = "取消") {
    $("confirm-text").textContent = text;
    $("confirm-yes").textContent = yes;
    $("confirm-yes").classList.toggle("danger", danger);
    $("confirm-no").textContent = no;
    $("confirm").classList.remove("hidden");
    return new Promise(res => { confirmResolve = res; });
  }
  function closeConfirm(v) {
    $("confirm").classList.add("hidden");
    if (confirmResolve) { const r = confirmResolve; confirmResolve = null; r(v); }
  }
  $("confirm-yes").addEventListener("click", e => { e.stopPropagation(); closeConfirm(true); });
  $("confirm-no").addEventListener("click", e => { e.stopPropagation(); closeConfirm(false); });

  // ======================================================
  //  存檔：自動存檔（每天開店後、每晚入夜前）＋白天手動存檔
  // ======================================================
  const SAVE_KEYS = { auto: "louke_save_auto", manual: "louke_save_manual" };
  function serialize(kind) {
    const copy = { ...G, done: [...G.done], refusedLast: [], people: {} };
    Object.entries(G.people).forEach(([id, p]) => { const q = { ...p, asked: [...p.asked] }; delete q._resolve; copy.people[id] = q; });
    return { v: 5, kind, savedAt: Date.now(), night: G.night, coins: G.coins, G: copy };
  }
  function writeSave(slot, kind) {
    try { localStorage.setItem(SAVE_KEYS[slot], JSON.stringify(serialize(kind))); return true; }
    catch (e) { return false; }
  }
  function readSave(slot) {
    try { const t = localStorage.getItem(SAVE_KEYS[slot]); return t ? JSON.parse(t) : null; }
    catch (e) { return null; }
  }
  function autoSave(kind) { writeSave("auto", kind); }
  const saveLabel = d => {
    const t = new Date(d.savedAt), pad = n => String(n).padStart(2, "0");
    return `${S.dates[d.night - 1]}・第 ${d.night} 夜・${d.kind === "night" ? "入夜前" : "白天"}・銅錢 ${d.coins} 文<small>${t.getFullYear()}/${pad(t.getMonth() + 1)}/${pad(t.getDate())} ${pad(t.getHours())}:${pad(t.getMinutes())}</small>`;
  };

  // 只有白天、沒有在跑劇情的時候可以手動存檔
  async function manualSave() {
    if (!G || G.phase !== "day" || G.closing || !idle) {
      await confirmBox("現在不能存檔。\n白天在地圖上、沒有對話進行時才能存檔。", "知道了", false, "關閉");
      return;
    }
    const old = readSave("manual");
    if (old && !(await confirmBox(`要覆蓋舊的存檔嗎？\n${saveLabel(old).replace(/<small>.*<\/small>/, "")}`, "覆蓋"))) return;
    const ok = writeSave("manual", "day");
    await confirmBox(ok ? "存檔完成。" : "存檔失敗：瀏覽器不允許儲存資料。", "好", false, "關閉");
  }

  // 停掉目前所有流程、清空畫面
  function resetFlow() {
    session++;
    if (typer) clearTimeout(typer.t);
    typer = null; waiter = null; docClose = null; idle = false;
    if (confirmResolve) { confirmResolve = null; }
    ["narration", "doc-modal", "panel-modal", "confirm", "result", "hud"].forEach(id => $(id).classList.add("hidden"));
    $("fade").classList.remove("on");
    stage.classList.remove("lamp-on", "hands-view", "shaken"); clearFx();
    clearFigures(); setActions([]);
    $("speaker").textContent = ""; $("text").textContent = ""; setGuestInfo("");
    document.querySelectorAll(".jump").forEach(j => j.remove());
  }

  function showTitle() {
    resetFlow();
    G = null;
    setScene("title.jpg");
    $("title-screen").classList.remove("hidden");
    $("btn-load").disabled = !readSave("auto") && !readSave("manual");
  }

  function openLoadPanel() {
    const rows = ["auto", "manual"].map(slot => {
      const d = readSave(slot), title = slot === "auto" ? "自動存檔" : "手動存檔";
      return `<button data-slot="${slot}" ${d ? "" : "disabled"}>${title}　${d ? saveLabel(d) : "<small>（沒有存檔）</small>"}</button>`;
    }).join("");
    openPanel("讀取存檔", `<div class="saves">${rows}</div>`, body =>
      body.querySelectorAll("button[data-slot]").forEach(b => b.addEventListener("click", () => loadGame(b.dataset.slot))));
  }

  async function loadGame(slot) {
    const d = readSave(slot);
    if (!d) return;
    SFX.init();
    resetFlow();
    $("title-screen").classList.add("hidden");
    G = d.G;
    G.done = new Set(G.done || []);
    G.refusedLast = [];
    Object.values(G.people).forEach(p => { p.asked = new Set(p.asked || []); });
    if (d.kind === "night") return startNight();
    // 白天：回到存檔時所在的地點
    G.phase = "day"; G.closing = false; G.sel = null;
    $("hud").classList.remove("hidden");
    updateTopbar();
    await goTo(G.loc || "hall", true);
    await showLocation();
  }

  // ---------- 開始 ----------
  async function begin() {
    resetFlow();
    newGame();
    setScene("loc_hall.jpg");
    await narrate(S.intro);
    await startNight();
  }

  window.__debug = { get G() { return G; }, ending, loadGame, showTitle };

  setScene("title.jpg");
  $("btn-load").disabled = !readSave("auto") && !readSave("manual");
  $("btn-start").addEventListener("click", async () => {
    if ((readSave("auto") || readSave("manual")) && !(await confirmBox("開始新的遊戲？\n存檔不會被刪除，但自動存檔會被新進度覆蓋。", "開始"))) return;
    SFX.init(); $("title-screen").classList.add("hidden"); begin();
  });
  $("btn-load").addEventListener("click", openLoadPanel);
  $("btn-save").addEventListener("click", manualSave);
  $("btn-title").addEventListener("click", async () => {
    if (await confirmBox("回到主畫面？\n沒有存檔的進度會遺失。", "回主畫面", true)) showTitle();
  });
  $("btn-again").addEventListener("click", () => begin());
  $("btn-again").insertAdjacentHTML("afterend", ' <button id="btn-result-title" class="big">回到主畫面</button>');
  $("btn-result-title").addEventListener("click", showTitle);
  $("btn-notice").addEventListener("click", () => G && G.tells && openDoc(noticeHtml()));
  $("btn-items").addEventListener("click", () => G && openItems());
  $("btn-journal").addEventListener("click", () => openJournal());
  $("btn-mute").addEventListener("click", e => { e.target.textContent = SFX.toggleMute() ? "聲音：關" : "聲音：開"; });
})();
