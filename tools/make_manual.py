# -*- coding: utf-8 -*-
"""遊戲教學（掌櫃手冊）的截圖：用無頭 Edge 把遊戲跑到指定畫面，截圖存到 game/assets/manual/，
同時量出要標註的按鈕位置（佔畫面的百分比），寫到 tools/manual_marks.json，再貼進 story.js 的 S.manual。

  python tools/make_manual.py            全部重截
  python tools/make_manual.py door day   只截其中幾張
"""
import os, sys, re, json, subprocess, base64
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = os.path.join(ROOT, "game")
OUT = os.path.join(GAME, "assets", "manual")
TMP = os.path.join(ROOT, "tools", "_manual_tmp")
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
W, H = 1280, 720

# 共用：關掉提示、開新遊戲、把第一夜一路玩到天亮（叩門一律讓進來）
BASE = r'''
window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 16); window.cancelAnimationFrame = clearTimeout;
const $ = id => document.getElementById(id), Wt = ms => new Promise(r => setTimeout(r, ms)), L = m => console.log("[T] " + m);
window.onerror = (m, s, l) => console.log("[ERR] " + m + " @" + l);
window.addEventListener("unhandledrejection", e => console.log("[ERR] " + (e.reason && e.reason.stack || e.reason)));
const btns = () => [...document.querySelectorAll("#actions button")].filter(b => !b.disabled);
const btn = t => [...document.querySelectorAll("#actions button")].find(b => b.textContent.startsWith(t));
const hidden = id => !$(id) || $(id).classList.contains("hidden");
// 量位置：回傳佔畫面的百分比（中心點）
// 先記下要標的東西，最後畫面穩定了（截圖前）才一起量
const MARKS = [];
function mark(n, el) { MARKS.push([n, el]); }
async function flushMarks() {
  await Wt(2500);
  const sr = $("stage").getBoundingClientRect(); L("viewport " + innerWidth + "x" + innerHeight + " stage " + [sr.left, sr.top, sr.width, sr.height].map(Math.round).join(",") + " dpr " + devicePixelRatio);
  MARKS.forEach(([n, el]) => measure(n, el));
}
function measure(n, el) {
  if (typeof el === "string") el = el.startsWith("btn:") ? btn(el.slice(4)) : el.startsWith("spot:") ? [...document.querySelectorAll(".town-spot")].find(b => b.title === el.slice(5)) : document.querySelector(el);
  if (!el) { L("!! 找不到標註目標 " + n); return; }
  const r = el.getBoundingClientRect(), S0 = $("stage").getBoundingClientRect();     // 以遊戲畫面（16:9）為準，不是整個視窗
  console.log("[M] " + [n, (r.left - S0.left) / S0.width * 100, (r.top - S0.top) / S0.height * 100, r.width / S0.width * 100, r.height / S0.height * 100].map((v, i) => i ? v.toFixed(1) : v).join(","));
}
// canvas 在無頭截圖裡是空的：換成同樣大小的圖片
function freezeCanvas() {
  document.querySelectorAll("canvas").forEach(c => { const im = new Image(); im.src = c.toDataURL(); im.style.cssText = getComputedStyle(c).cssText; Object.assign(im.style, { position: "absolute", inset: 0, width: "100%", height: "100%" }); c.replaceWith(im); });
}
// 截圖前把遊戲停住（不然截圖時遊戲還在跑，畫面會換掉）
function haltGame() { const no = () => 0; window.setTimeout = no; window.setInterval = no; window.requestAnimationFrame = no; }
async function start() {
  localStorage.clear();
  localStorage.setItem("louke_guide", "seen"); localStorage.setItem("louke_coach", "off"); localStorage.setItem("louke_maphint", "on");
  await Wt(400); $("btn-start").click(); await Wt(400); if (!hidden("confirm")) $("confirm-yes").click();
  await Wt(400); if (!hidden("panel-modal")) $("btn-panel-close").click();   // 開新遊戲都會先跳遊戲介紹
  await Wt(1500);
}
async function toDay(stopAt) {
  const G = window.__debug.G;
  for (let i = 0; i < 4000; i++) {
    if (stopAt && stopAt()) return true;
    const all = btns();
    if (G.phase === "day" && all.some(b => b.textContent.includes("客棧地圖"))) return true;
    if (!hidden("narration")) { $("narration").click(); await Wt(60); continue; }
    if (!hidden("confirm")) { $("confirm-yes").click(); await Wt(150); continue; }
    const dm = $("doc-modal"); if (dm && !dm.classList.contains("hidden")) { (dm.querySelector("button") || dm).click(); await Wt(150); continue; }
    if (!all.length) { $("dialog").click(); await Wt(60); continue; }
    const b = all.find(b => /^開門/.test(b.textContent)) || all.find(b => !/桃木|拒之門外|關進|硃砂/.test(b.textContent)) || all[0];
    b.click(); await Wt(120);
  }
  return false;
}
// 對話一路點掉，直到出現某個按鈕（或沒有對話）
async function clickThrough(want, max = 200) {
  for (let i = 0; i < max; i++) {
    if (want && btn(want)) return true;
    if (!hidden("narration")) { $("narration").click(); await Wt(80); continue; }
    if (!hidden("confirm")) { $("confirm-yes").click(); await Wt(150); continue; }
    if (!want && btns().length) return true;
    $("dialog").click(); await Wt(150);
  }
  return false;
}
// 早上的白天畫面：固定一組常見客人在大廳
async function cleanDay() {
  const G = window.__debug.G;
  G.ap = 8; G.coins = 240; G.food = 14; G.sanity = 80; G.loc = "hall"; G.out = false; G.townAt = null;
  await window.__debug.showLocation(); await Wt(800);
}
'''

SCENES = {
    # 叩門：第一位客人站在門口、盤查按鈕都在
    "door": r'''
  await start();
  const G = window.__debug.G;
  await toDay(() => G.phase === "night" && btn("查看路引") && hidden("narration") && hidden("doc-modal"));
  await Wt(1500);
  mark(1, "#btn-notice"); mark(2, "btn:查看路引"); mark(3, "btn:查看雙手"); mark(4, "btn:問話"); mark(5, "btn:舉燈照臉"); mark(6, "btn:開門");
''',
    # 早上的收稅提醒
    "tax": r'''
  await start();
  await toDay(() => $("narration").classList.contains("tip"));
  await Wt(2500);
  mark(1, "#narration-text");
''',
    # 白天的大廳
    "day": r'''
  await start(); await toDay(); await cleanDay();
  mark(1, "#ap"); mark(2, "#mind"); mark(3, "#food"); mark(4, "#btn-items"); mark(5, "btn:客棧地圖"); mark(6, "btn:出門"); mark(7, "btn:入夜");
''',
    # 點了一位客人
    "person": r'''
  await start(); await toDay(); await cleanDay();
  const D = window.__debug, G = D.G;
  const p = Object.values(G.people).find(p => p.status === "in" && !p.fake && STORY.people[p.id].kind === "guest") || Object.values(G.people).find(p => p.status === "in");
  p.loc = "hall"; p.affection = Math.max(p.affection || 0, 2);
  await D.showLocation(); await Wt(500); D.selectPerson(p.id); await Wt(1500);
  L("person " + p.id);
  mark(1, "btn:閒聊"); mark(2, "btn:奉茶"); mark(3, "btn:觀察"); mark(4, "btn:【"); mark(5, "#btn-journal");
''',
    # 情意：蘇姑娘好感、情意都滿，談心／曖昧／表白都出現
    "love": r'''
  await start(); await toDay(); await cleanDay();
  const D = window.__debug, G = D.G;
  const p = G.people.su;
  Object.assign(p, { status: "in", fake: false, known: false, met: true, loc: "hall", affection: 4, love: 5, away: false, hiding: false });
  G.lovers = [];
  await D.showLocation(); await Wt(500); D.selectPerson("su"); await Wt(1500);
  L("love 按鈕：" + [...document.querySelectorAll("#actions button")].map(b => b.textContent).join("｜") + " 名牌：" + $("speaker").textContent);
  const sp = $("speaker"); sp.innerHTML = sp.textContent.replace(/([♥♡]+)/, '<span id="mk-h">$1</span>').replace(/([❀·]+)/, '<span id="mk-f">$1</span>');
  mark(1, "#mk-h"); mark(2, "#mk-f"); mark(3, "btn:談心"); mark(4, "btn:曖昧"); mark(5, "btn:表白");
''',
    # 鎮上地圖
    "town": r'''
  await start(); await toDay(); await cleanDay();
  btn("出門").click(); await Wt(400); await clickThrough("");
  const go = [...document.querySelectorAll("#actions button")].find(b => b.textContent === "出門"); if (go) go.click();
  for (let i = 0; i < 200 && !document.querySelector(".town-spot"); i++) { if (!hidden("narration")) $("narration").click(); else $("dialog").click(); await Wt(200); }
  await Wt(2500);
  mark(1, "spot:市集"); mark(2, "spot:縣衙"); mark(3, "spot:城隍廟"); mark(4, "spot:亂葬崗"); mark(5, "spot:渡口"); mark(6, "spot:歸雁樓");
''',
    # 渡口釣魚：收線中
    "fish": r'''
  await start(); await toDay(); await cleanDay();
  const D = window.__debug, G = D.G;
  G.night = 4; G.out = true; G.fish = { bait: 5, rounds: 0, shoe: 0, hand: 0, seen: true };
  D.enterPlace("ferry"); await Wt(1500); await clickThrough("釣魚");
  btn("釣魚").click();
  const ev = (el, t) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1 }));
  let hold = false;
  for (let i = 0; i < 4000; i++) {
    const f = window.__fish && __fish(), a = document.querySelector("#fish .fish-act");
    if (!f || !a) { if (!hidden("narration")) $("narration").click(); else if (!btns().length) $("dialog").click(); await Wt(40); continue; }
    if (f.st === "ready") { ev(a, "pointerdown"); await Wt(40); ev(a, "pointerup"); await Wt(100); continue; }
    if (f.st === "wait") { if (f.biteAt && performance.now() - f.biteAt > 400) { ev(a, "pointerdown"); await Wt(40); ev(a, "pointerup"); } }
    if (f.st === "reel") { const want = f.struggle <= 0; if (want !== hold) { ev(a, want ? "pointerdown" : "pointerup"); hold = want; } if (f.prog > .45) break; }
    await Wt(16);
  }
  freezeCanvas();
  mark(1, "#fish .fish-info"); mark(2, "#fish .bars"); mark(3, "#fish .fish-act");
''',
    # 夜市猜碗：等你選碗
    "cups": r'''
  await start(); await toDay(); await cleanDay();
  const D = window.__debug, G = D.G;
  G.ap = 3; G.out = true; G.coins = 240;
  D.enterPlace("market"); await Wt(1500); await clickThrough("夜市的賭攤");
  btn("夜市的賭攤").click(); await Wt(400); await clickThrough("押 10");
  btn("押 10").click();
  for (let i = 0; i < 2000; i++) { const c = window.__cups && __cups(); if (c && c.picking) break; if (!c && !hidden("narration")) $("narration").click(); await Wt(30); }
  await Wt(300);
  freezeCanvas();
''',
    # 處置一個識破的畫皮
    "dispose": r'''
  await start(); await toDay(); await cleanDay();
  const D = window.__debug, G = D.G;
  G.night = 3;
  const p = Object.values(G.people).find(p => p.status === "in" && D.G.people[p.id] && !["han", "qin", "afu", "yagu"].includes(p.id));
  p.fake = true; p.known = true; p.loc = "hall"; G.items.lock = 1; G.items.talisman = 1; G.items.peach = 1;
  await D.showLocation(); await Wt(500); D.selectPerson(p.id); await Wt(1200);
  btn("處置").click(); await Wt(1500);
  L("dispose " + p.id + " 按鈕：" + [...document.querySelectorAll("#actions button")].map(b => b.textContent).join("｜"));
  mark(1, "btn:關進柴房"); mark(2, "btn:貼硃砂符"); mark(3, "btn:桃木釘");
''',
    # 大廳召集議事的按鈕
    "assembly": r'''
  await start(); await toDay(); await cleanDay();
  const D = window.__debug, G = D.G;
  G.night = 2; G.assemblyDay = 0;
  await D.showLocation(); await Wt(1000);
  mark(1, "btn:召集議事");
''',
}

def run(name, body):
    s = open(os.path.join(GAME, "index.html"), encoding="utf8").read()
    s = s.replace("<head>", '<head>\n<base href="file:///' + GAME.replace("\\", "/") + '/">', 1)
    js = "<script>\n" + BASE + "\n(async () => { try {\n" + body + "\n  await flushMarks(); haltGame(); L('DONE'); } catch (e) { console.log('[ERR] ' + e.stack); } })();\n</script>"
    s = s.replace("</body>", js + "\n</body>", 1)
    tp = os.path.join(GAME, f"_manual_{name}.html"); open(tp, "w", encoding="utf8").write(s)
    png = os.path.join(TMP, f"{name}.png")
    try:
        r = subprocess.run([EDGE, "--headless", "--hide-scrollbars", "--enable-logging=stderr", "--v=0", "--allow-file-access-from-files",
                            "--autoplay-policy=no-user-gesture-required", "--mute-audio", "--user-data-dir=" + os.path.join(TMP, "edge_" + name),
                            "--virtual-time-budget=900000", f"--window-size={W},{H}", "--screenshot=" + png, tp], capture_output=True, timeout=590)
    finally:
        os.remove(tp)
    err = r.stderr.decode("utf8", "replace")
    logs = re.findall(r'"\[(T|ERR|M)\] ([^"]*)"', err)
    marks = [dict(zip(["n", "x", "y", "w", "h"], map(float, m.split(",")))) for k, m in logs if k == "M"]
    for m in marks: m["n"] = int(m["n"])
    for k, m in logs:
        if k != "M": print(f"  [{name}] {k} {m[:160]}")
    if os.path.exists(png):
        Image.open(png).convert("RGB").save(os.path.join(TMP, f"{name}.jpg"), quality=82, optimize=True)
    return marks

# 兩張並排成一頁：左圖、右圖、右圖額外的框（右圖自己的百分比）
PAIRS = {"money": ("fish", "cups", [[24, 44, 53, 20]]),       # 猜碗：三只碗
         "judge": ("dispose", "assembly", [])}
SINGLE = ["door", "tax", "day", "person", "love", "town"]

def box(m):
    return [round(m["x"], 1), round(m["y"], 1), round(m["w"], 1), round(m["h"], 1)]

def finish(allm):
    """拼圖、把框寫進 story.js 的 S.manual"""
    pages = {}
    for n in SINGLE:
        src = os.path.join(TMP, n + ".jpg")
        if os.path.exists(src):
            Image.open(src).save(os.path.join(OUT, n + ".jpg"), quality=82, optimize=True)
        if allm.get(n):
            pages[n] = [box(m) for m in allm[n]]
    for name, (a, b, extra) in PAIRS.items():
        fa, fb = os.path.join(TMP, a + ".jpg"), os.path.join(TMP, b + ".jpg")
        if os.path.exists(fa) and os.path.exists(fb):
            c = Image.new("RGB", (1280, 360))
            c.paste(Image.open(fa).resize((640, 360)), (0, 0)); c.paste(Image.open(fb).resize((640, 360)), (640, 0))
            c.save(os.path.join(OUT, name + ".jpg"), quality=82, optimize=True)
        half = lambda bx, off: [round(off + bx[0] / 2, 1), bx[1], round(bx[2] / 2, 1), bx[3]]
        pages[name] = [half(box(m), 0) for m in allm.get(a, [])] + [half(box(m), 50) for m in allm.get(b, [])] + [half(x, 50) for x in extra]
    sp = os.path.join(GAME, "story.js"); st = open(sp, encoding="utf8").read()
    for name, marks in pages.items():
        pat = r'(img: "%s\.jpg",\s*marks: )\[\[.*?\]\]' % name
        st, k = re.subn(pat, lambda mo: mo.group(1) + json.dumps(marks).replace("],[", "], ["), st, flags=re.S)
        print("  story.js", name, "更新" if k else "（找不到這一頁）", marks)
    open(sp, "w", encoding="utf8").write(st)

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
    want = sys.argv[1:] or list(SCENES)
    mp = os.path.join(ROOT, "tools", "manual_marks.json")
    allm = json.load(open(mp, encoding="utf8")) if os.path.exists(mp) else {}
    for n in want:
        print("截圖", n)
        allm[n] = run(n, SCENES[n])
        print("  標註", allm[n])
    json.dump(allm, open(mp, "w", encoding="utf8"), ensure_ascii=False, indent=1)
    finish(allm)
