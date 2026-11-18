// 《樓客》測試版主程式（M2：七夜、經濟、白天地圖、處置）
(() => {
  const S = window.STORY, A = window.ASSET_DATA, E = S.economy;
  const $ = id => document.getElementById(id);
  const stage = $("stage"), scene = $("scene"), fx = $("fx"), g2d = fx.getContext("2d"), lampEl = $("lamp");
  const sleep = ms => new Promise(r => setTimeout(r, ms));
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
  const setScene = f => { scene.src = "assets/" + f; };

  // ---------- 文字 ----------
  let typer = null, waiter = null;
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

  function setActions(list) {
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
      ap: 0, loc: "hall", tells: null, people: {}, refusedLast: [], mugwort: false, phase: "night", sel: null
    };
    Object.entries(S.people).forEach(([id, d]) => {
      if (!A.chars[id] || !A.chars[id].art) return;     // 還沒有立繪的角色先不出場
      G.people[id] = { id, status: d.kind === "staff" ? "in" : "out", fake: false, tell: null, known: false, affection: 0, loc: "hall", lamp: false, asked: new Set() };
    });
  }

  function makeFake(p) {
    p.fake = true;
    p.tell = pick(TELL_TYPES);
  }

  function updateTopbar() {
    const isDay = G.phase === "day";
    $("night-info").textContent = `${S.dates[G.night - 1]}　${isDay ? "白天" : "夜"}　（第 ${G.night} 夜／共 7 夜）`;
    $("coins").textContent = `銅錢 ${G.coins} 文`;
    $("ap").textContent = isDay ? `行動 ${G.ap}` : "";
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
    if (p.fake && p.tell === "eye") drawEyes(eyes, G.tells.eye);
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
    await say("", "你把油燈湊近門縫，火光照亮了那張臉。");
  }
  async function useSalt(p) {
    G.items.salt--; p.salted = true;
    setActions([]);
    await say("", `你從門縫遞出一碗鹽茶。`);
    await sleep(500);
    if (p.fake && Math.random() < 0.7) await say(name(p), pick(["……不渴。", "（接過碗，沒有喝，又遞了回來。）", "茶涼了。我不喝涼的。"]));
    else await say(name(p), pick(["（一口氣喝乾）呼……活過來了。", "多謝掌櫃，鹹了點，不過暖和。", "（小口小口喝完了）謝謝。"]));
    setActions(doorActions(p));
  }
  async function decide(p, open) {
    setActions([]);
    stage.classList.remove("lamp-on", "hands-view"); clearFx();
    if (open) {
      SFX.door();
      p.status = "in"; p.admittedNight = G.night;
      await say("", `你拉開門閂。\n${name(p)}跨過門檻，走進了歸雁樓。`, true);
    } else {
      p.status = "refused";
      G.refusedLast.push(p);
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
    arrivals.forEach(p => { if (Math.random() < cfg.fakeChance) makeFake(p); });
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

    const newFakes = active().filter(p => p.fake && p.admittedNight === G.night);
    const replaced = [];
    if (!G.mugwort) {
      active().filter(p => p.fake).forEach(f => {
        if (Math.random() >= E.replaceChance) return;
        const victims = active().filter(v => !v.fake);
        if (!victims.length) return;
        const v = pick(victims);
        makeFake(v); v.replacedNight = G.night;
        replaced.push(v);
      });
    }
    G.mugwort = false;

    const withArt = newFakes.find(p => A.chars[p.id].eyes);
    if (withArt) {
      setScene(`event_${withArt.id}.jpg`);
      SFX.sting();
      $("hud").classList.remove("hidden"); setGuestInfo("");
      await say("三更", S.people[withArt.id].admittedFake, true);
      $("hud").classList.add("hidden");
      G.sanity -= 10;
    } else if (replaced.length) {
      SFX.sting();
      await narrate(["三更時分，走廊上傳來拖行的聲音。\n有扇門開了，又關上。", "之後，什麼聲音也沒有了。"]);
      G.sanity -= 5;
    } else {
      await narrate(["這一夜，歸雁樓很安靜。\n只有雨聲。"]);
    }
    await morning();
  }

  // ======================================================
  //  天明：收房錢、開銷、壞結局檢查
  // ======================================================
  async function morning() {
    await fadeTo(async () => setScene("loc_kitchen.jpg"));
    const lines = ["雞鳴。\n灶房的火生起來了，天亮了。"];

    G.refusedLast.forEach(p => {
      const d = S.people[p.id];
      lines.push(`昨夜被你擋在門外的${d.name}——\n${p.fake ? d.refusedFake : d.refusedReal}`);
    });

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
  }

  async function day() {
    G.phase = "day";
    G.closing = false;
    G.ap = E.actionsPerDay;
    G.loc = "hall"; G.sel = null;
    assignLocations();
    $("hud").classList.remove("hidden");
    updateTopbar();
    await goTo("hall", true);
    if (G.warned) await say("", S.warnQuiet, true);
    await showLocation();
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
      d.innerHTML = `<img src="assets/fig_${p.id}.png" alt=""><span class="tag">${name(p)}${p.known ? "（畫皮）" : ""}${p.status === "locked" ? "（關押中）" : ""}</span>`;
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

  function dayActions() {
    const list = [
      { label: "客棧地圖", fn: openMap },
    ];
    if (G.loc === "kitchen") list.push({ label: "採買雜貨", fn: openShop });
    list.push("sep", { label: "入夜", cls: "danger", fn: endDay });
    return list;
  }

  async function showLocation(text) {
    const here = renderFigures();
    const L = S.locations[G.loc];
    setActions(dayActions());
    const who = here.length ? `這裡有：${here.map(name).join("、")}。點選人物可以互動。` : "這裡一個人也沒有。";
    const ph = A.locations[G.loc]?.placeholder ? "（此地背景為暫代圖）" : "";
    await say(L.name, text || `${L.desc}\n${who}${ph}`);
    if (G.ap <= 0) await outOfTime();
  }

  function openMap() {
    const counts = {};
    inside().forEach(p => counts[p.loc] = (counts[p.loc] || 0) + 1);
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
      { label: "觀察", disabled: noAp, fn: () => observe(p) },
      { label: "處置……", disabled: noAp, fn: () => disposeMenu(p) },
      "sep",
      { label: "返回", fn: () => { G.sel = null; showLocation(); } }
    ];
    setActions(list);
    say(d.fullName || d.name, locked ? `${name(p)}被鎖在柴房裡，隔著門板看著你。` : `你走到${name(p)}身邊。`);
  }

  async function afterAction(p) {
    if (p && (p.status === "in" || p.status === "locked") && p.loc === G.loc && G.ap > 0) selectPerson(p);
    else { G.sel = null; await showLocation(); }   // 行動點用完時，showLocation 會接著入夜
  }

  async function chat(p) {
    spend(); setActions([]);
    const d = S.people[p.id];
    let line = p.fake ? pick(d.fakeChat || S.fakeChat) : pick(d.chat);
    // 特別台詞：樓裡有某人時才會說（例如錢婆婆認出婦人），每句只說一次
    const special = Object.entries(d.chatIf || {}).find(([who]) => {
      const o = G.people[who];
      return o && (o.status === "in" || o.status === "locked") && !(p.saidIf || []).includes(who);
    });
    if (special && !p.fake) { line = special[1]; (p.saidIf = p.saidIf || []).push(special[0]); }
    if (!p.fake) p.affection++;
    await say(d.name, line, true);
    await afterAction(p);
  }

  async function observe(p) {
    spend(); setActions([]);
    const own = S.people[p.id].dayTells || [];          // 角色專屬的破綻
    const t = p.fake && Math.random() < 0.7 ? pick([...S.dayTells, ...own, ...own]) : pick(S.dayNormal);
    await say("", fill(t, p), true);
    await afterAction(p);
  }

  function disposeMenu(p) {
    const locked = p.status === "locked", isGuest = S.people[p.id].kind === "guest";
    setActions([
      locked ? { label: "放出來", fn: () => release(p) } : { label: `關進柴房（銅鎖 ${G.items.lock}）`, disabled: G.items.lock <= 0, fn: () => lockUp(p) },
      { label: "趕出去", disabled: !isGuest || locked, fn: () => expel(p) },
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
      G.coins += E.bounty; updateTopbar();
      await say("", fill(S.dispose.killFake, p, { b: E.bounty }), true);
    } else {
      G.wrongKills++; G.sanity -= 25; updateTopbar();
      SFX.sting();
      await say("", fill(S.dispose.killReal, p), true);
      if (G.wrongKills >= 2) return ending("jailed");
      await say("縣衙", S.dispose.wrongKill1, true);
      G.pendingLeave = true;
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
    if (G.items.mugwort > 0 && !G.mugwort) {
      const use = await new Promise(res => {
        setActions([
          { label: "點燃艾草再入夜", fn: () => res(true) },
          { label: "直接入夜", fn: () => res(false) },
          ...(forced ? [] : [{ label: "還沒好", fn: () => res(null) }])
        ]);
        say("", `你身上有艾草（${G.items.mugwort}）。今晚要點嗎？`);
      });
      if (use === null) { G.closing = false; return showLocation(); }
      if (use) { G.items.mugwort--; G.mugwort = true; }
    }
    G.phase = "night";
    clearFigures();
    G.night++;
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
    ending(fakes ? "burned" : "defended");
  }

  function ending(key) {
    const v = S.endings[key];
    G.phase = "end";
    clearFigures();
    stage.classList.remove("lamp-on", "hands-view", "shaken"); clearFx();
    $("hud").classList.add("hidden");
    $("result-title").textContent = v.title;
    $("result-title").className = v.bad ? "bad" : "";
    $("result-desc").textContent = v.desc;
    const st = { in: "在樓裡", locked: "關在柴房", dead: "死了", gone: "離開了", refused: "被拒於門外", out: "沒有來" };
    $("result-rows").innerHTML = `<p style="color:var(--teal-dim)">撐到第 ${G.night} 夜・銅錢 ${G.coins} 文・誤殺 ${G.wrongKills} 人</p>
      <div class="roster">${Object.values(G.people).filter(p => p.status !== "out").map(p => {
        const d = S.people[p.id];
        return `<div><span class="${p.fake ? "fake" : ""}">${d.fullName}・${p.fake ? (p.replacedNight ? `畫皮（第 ${p.replacedNight} 夜被換）` : "畫皮") : "活人"}</span><br><span class="st">${st[p.status]}</span></div>`;
      }).join("")}</div>`;
    $("result").classList.remove("hidden");
  }

  // ---------- 開始 ----------
  async function begin() {
    newGame();
    $("result").classList.add("hidden");
    setScene("loc_hall.jpg");
    await narrate(S.intro);
    await startNight();
  }

  window.__debug = { get G() { return G; }, ending };

  setScene("title.jpg");
  $("btn-start").addEventListener("click", () => { SFX.init(); $("title-screen").classList.add("hidden"); begin(); });
  $("btn-again").addEventListener("click", () => begin());
  $("btn-notice").addEventListener("click", () => G && G.tells && openDoc(noticeHtml()));
  $("btn-items").addEventListener("click", () => G && openItems());
  $("btn-mute").addEventListener("click", e => { e.target.textContent = SFX.toggleMute() ? "聲音：關" : "聲音：開"; });
})();
