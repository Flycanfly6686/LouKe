"""
樓客 手機版打包：把 game/ 複製一份到 mobile/dist/，再加上手機版的追加檔案。
game/ 裡的檔案一個都不改。

  python mobile/build_mobile.py

做的事：
  1. 複製 game/（不含 assets/_debug）
  2. 圖片重新壓縮（jpg 品質 80；png 轉 256 色），檔名不變，下載量比較小
  3. index.html 加上：手機 meta、App 圖示、manifest、mobile.css、mobile.js
  4. 產生 manifest.webmanifest、App 圖示、sw.js（離線快取）
輸出的 mobile/dist/ 整個放上網站（例如 GitHub Pages）就能玩。
"""
import hashlib, json, os, shutil
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
GAME = os.path.join(ROOT, "game")
DIST = os.path.join(HERE, "dist")

# ---- 1. 複製 ----
if os.path.exists(DIST):
    shutil.rmtree(DIST, onerror=lambda f, x, e: (os.chmod(x, 0o666), f(x)))   # .git 物件檔是唯讀
shutil.copytree(GAME, DIST, ignore=shutil.ignore_patterns("_debug"))

# ---- 2. 圖片重新壓縮（變大就保留原檔）----
before = after = 0
for dp, _, fs in os.walk(DIST):
    for f in fs:
        p = os.path.join(dp, f)
        ext = f.lower().rsplit(".", 1)[-1]
        if ext not in ("jpg", "jpeg", "png"):
            continue
        size0 = os.path.getsize(p); before += size0
        tmp = p + ".tmp"
        try:
            im = Image.open(p)
            if ext in ("jpg", "jpeg"):
                im.convert("RGB").save(tmp, "JPEG", quality=80, optimize=True, progressive=True)
            else:
                rgba = im.convert("RGBA")
                rgba.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(tmp, "PNG", optimize=True)
            if os.path.getsize(tmp) < size0:
                os.replace(tmp, p)
            else:
                os.remove(tmp)
        except Exception as e:
            print("略過", f, e)
            if os.path.exists(tmp):
                os.remove(tmp)
        after += os.path.getsize(p)
print(f"圖片：{before/1048576:.1f} MB → {after/1048576:.1f} MB")

# ---- 3. App 圖示（啞姑看板娘，素材/icon.jpg 四周各裁掉約 12%）----
face = Image.open(os.path.join(ROOT, "素材", "icon.jpg")).convert("RGB")
w, h = face.size
face = face.crop((round(w * .146), round(h * .107), round(w * .967), round(h * .928)))
for name, size in (("icon-512.png", 512), ("icon-192.png", 192), ("apple-touch-icon.png", 180)):
    face.resize((size, size), Image.LANCZOS).save(os.path.join(DIST, name), "PNG", optimize=True)

# ---- 3b. 分享預覽圖（LINE／FB 貼連結時顯示）：左「樓客」毛筆字、右啞姑 ----
from PIL import ImageFilter, ImageDraw
OG_W, OG_H = 1200, 630
og = face.resize((OG_W, OG_W), Image.LANCZOS).crop((0, 300, OG_W, 300 + OG_H)).filter(ImageFilter.GaussianBlur(28))
og = Image.blend(Image.new("RGB", og.size, (20, 30, 42)), og, .2)
girl = face.resize((OG_H, OG_H), Image.LANCZOS)
fade = Image.new("L", girl.size, 255); fd = ImageDraw.Draw(fade)
for x in range(180):
    fd.line((x, 0, x, OG_H), fill=int(255 * x / 180))
og.paste(girl, (OG_W - OG_H, 0), fade)
title_img = Image.open(os.path.join(GAME, "assets", "title.jpg")).convert("L")
ink = title_img.crop((895, 95, 1145, 575)).point(lambda v: 255 if v > 150 else int((v - 60) * 2.8) if v > 60 else 0)
ink = ink.resize((int(ink.width * 500 / ink.height), 500), Image.LANCZOS)
og.paste(Image.new("RGB", ink.size, (240, 238, 226)), (190, 65), ink)
og.save(os.path.join(DIST, "og.jpg"), "JPEG", quality=86, optimize=True, progressive=True)

# ---- 4. 追加檔案 ----
shutil.copy(os.path.join(HERE, "mobile.css"), os.path.join(DIST, "mobile.css"))
# mobile.js 的下載畫面要知道全部圖片和大小（已經壓縮過的大小）
all_imgs = []
for dp, _, fs in os.walk(os.path.join(DIST, "assets")):
    for f in sorted(fs):
        if f.lower().endswith((".jpg", ".jpeg", ".png", ".mp3")):
            p = os.path.join(dp, f)
            data = open(p, "rb").read()
            # [路徑, 位元組, 內容雜湊]：雜湊沒變的圖，發佈新版時玩家不用重新下載
            all_imgs.append([os.path.relpath(p, DIST).replace("\\", "/"), len(data), hashlib.sha1(data).hexdigest()[:10]])
mjs = open(os.path.join(HERE, "mobile.js"), encoding="utf8").read()
assert mjs.count("__ALL_FILES__") == 1, "mobile.js 找不到 __ALL_FILES__"
open(os.path.join(DIST, "mobile.js"), "w", encoding="utf8").write(mjs.replace("__ALL_FILES__", json.dumps(all_imgs, ensure_ascii=False)))

manifest = {
    "name": "樓客", "short_name": "樓客", "lang": "zh-Hant",
    "start_url": "./index.html", "scope": "./", "display": "fullscreen", "orientation": "landscape",
    "background_color": "#000000", "theme_color": "#000000",
    "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
              {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"}],
}
with open(os.path.join(DIST, "manifest.webmanifest"), "w", encoding="utf8") as fp:
    json.dump(manifest, fp, ensure_ascii=False, indent=2)

# ---- 5. index.html ----
SITE = "https://flycanfly6686.github.io/LouKe_mobile/"
OG_DESC = "五代亂世，邊鎮渡口的歸雁樓。夜裡來叩門的客人，有些已經不是人了。中式心理恐怖 × 客棧經營，十二夜，多結局。"
ip = os.path.join(DIST, "index.html")
html = open(ip, encoding="utf8").read()
def rep(a, b):
    global html
    assert html.count(a) == 1, "index.html 找不到：" + a
    html = html.replace(a, b, 1)
rep('<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">\n'
    '<meta name="apple-mobile-web-app-capable" content="yes">\n'
    '<meta name="mobile-web-app-capable" content="yes">\n'
    '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n'
    '<meta name="apple-mobile-web-app-title" content="樓客">\n'
    '<meta name="theme-color" content="#000000">\n'
    '<link rel="apple-touch-icon" href="apple-touch-icon.png">\n'
    '<link rel="manifest" href="manifest.webmanifest">\n'
    # 分享預覽：沒設的話 LINE 會自己抓頁面上的圖和按鈕文字
    f'<meta name="description" content="{OG_DESC}">\n'
    '<meta property="og:type" content="website">\n'
    '<meta property="og:title" content="樓客">\n'
    f'<meta property="og:description" content="{OG_DESC}">\n'
    f'<meta property="og:url" content="{SITE}">\n'
    f'<meta property="og:image" content="{SITE}og.jpg">\n'
    f'<meta property="og:image:width" content="{OG_W}">\n'
    f'<meta property="og:image:height" content="{OG_H}">\n'
    '<meta name="twitter:card" content="summary_large_image">')
rep('<title>樓客 測試版</title>', '<title>樓客</title>')
rep('<link rel="stylesheet" href="style.css">', '<link rel="stylesheet" href="style.css">\n<link rel="stylesheet" href="mobile.css">')
rep('<script src="assets/data.js"></script>', '<script src="mobile.js"></script>\n<script src="assets/data.js"></script>')
open(ip, "w", encoding="utf8").write(html)

# ---- 5b. game.js：預載交給 mobile.js（手機一次抓兩百多張圖會卡住）----
gp = os.path.join(DIST, "game.js")
js = open(gp, encoding="utf8").read()
PRELOAD = 'preload.forEach(f => { const im = new Image(); im.src = "assets/" + f; });'
assert js.count(PRELOAD) == 1, "game.js 找不到預載那一行：" + PRELOAD
js = js.replace(PRELOAD, "window.LOUKE_PRELOAD(preload);   // 手機版：分批慢慢抓（mobile.js）", 1)
open(gp, "w", encoding="utf8").write(js)

# ---- 6. sw.js：列出全部檔案，版本號＝內容雜湊 ----
files, h = [], hashlib.sha1()
for dp, _, fs in os.walk(DIST):
    for f in sorted(fs):
        rel = os.path.relpath(os.path.join(dp, f), DIST).replace("\\", "/")
        if rel == "sw.js":
            continue
        files.append(rel)
        h.update(rel.encode()); h.update(open(os.path.join(dp, f), "rb").read())
files.sort(key=lambda r: (r != "index.html", not r.endswith((".js", ".css")), r))   # 程式先抓，圖片後抓
files.insert(0, "./")
# sw 安裝時只抓程式和 App 圖示；assets 的圖片由 mobile.js 的下載畫面抓進圖片快取（louke-img）
img_map = {p: hsh for p, _, hsh in all_imgs}
core = [r for r in files if r not in img_map]
sw = open(os.path.join(HERE, "sw.template.js"), encoding="utf8").read()
sw = (sw.replace("__VERSION__", h.hexdigest()[:10]).replace("__FILES__", json.dumps(core, ensure_ascii=False))
        .replace("__IMG__", json.dumps(img_map, ensure_ascii=False)))
open(os.path.join(DIST, "sw.js"), "w", encoding="utf8").write(sw)

total = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(DIST) for f in fs)
print(f"完成：{DIST}（{len(files)} 個檔案，{total/1048576:.1f} MB，版本 {h.hexdigest()[:10]}）")
