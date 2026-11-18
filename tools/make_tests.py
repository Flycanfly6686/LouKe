"""用 AI 底圖產生風格測試圖。

    python make_tests.py

輸入：測試用圖片/AI底圖/
輸出：測試用圖片/風格測試/AI/
"""
import os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from style_filter import process

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "測試用圖片", "AI底圖")
OUT = os.path.join(HERE, "..", "測試用圖片", "風格測試", "AI")
os.makedirs(OUT, exist_ok=True)
random.seed(3)


def char_dir(name):
    """角色資料夾：優先找 AI底圖/NPC/<name>，沒有再找 AI底圖/<name>。"""
    p = os.path.join(SRC, "NPC", name)
    return p if os.path.isdir(p) else os.path.join(SRC, name)


def load(name):
    p = os.path.join(SRC, name)
    if not os.path.exists(p):
        p = os.path.join(SRC, "NPC", name)
    return Image.open(p).convert("RGB")


def cutout(img, thresh=235):
    """去除白底：從邊緣 flood fill 近白色區域，避免挖掉人物內部的亮部（眼白、牙齒）。"""
    a = np.asarray(img).astype(np.int16)
    white = (a.min(axis=2) >= thresh)
    h, w = white.shape
    bg = np.zeros_like(white)
    stack = [(0, x) for x in range(w)] + [(h - 1, x) for x in range(w)] + \
            [(y, 0) for y in range(h)] + [(y, w - 1) for y in range(h)]
    while stack:
        y, x = stack.pop()
        if bg[y, x] or not white[y, x]:
            continue
        bg[y, x] = True
        if y > 0: stack.append((y - 1, x))
        if y < h - 1: stack.append((y + 1, x))
        if x > 0: stack.append((y, x - 1))
        if x < w - 1: stack.append((y, x + 1))
    alpha = Image.fromarray(((~bg) * 255).astype(np.uint8))
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1))
    out = img.convert("RGBA")
    out.putalpha(alpha)
    bbox = out.getbbox()
    out = out.crop(bbox)
    out.info["offset"] = bbox[:2]  # 裁切偏移，供特效定位用
    return out


def rain(img, n=1400, length=55):
    w, h = img.size
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for _ in range(n):
        x, y = random.randrange(w), random.randrange(h)
        d.line([x, y, x - length * 0.12, y + length], fill=(220, 225, 230, random.randint(25, 90)), width=1)
    return Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")


def light(img, cx, cy, r, power=0.55):
    """模擬客棧內透出的燭光打在人物臉上。"""
    w, h = img.size
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / r
    m = np.clip(1 - d, 0, 1) ** 1.6 * power
    a = np.asarray(img, dtype=np.float32)
    a = a * (0.55 + m[..., None]) + np.array([60, 35, 10]) * m[..., None]
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def window_frame(size, win, bars=3):
    """門上的木格窗框（不透明木頭 + 窗格），回傳 RGBA 疊圖。"""
    w, h = size
    frame = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(frame)
    wood = (34, 22, 14, 255)
    # 門板：窗外全部塗木頭
    d.rectangle([0, 0, w, h], fill=wood)
    d.rectangle(win, fill=(0, 0, 0, 0))
    x0, y0, x1, y1 = win
    for i in range(1, bars):
        x = x0 + (x1 - x0) * i // bars
        d.rectangle([x - 7, y0, x + 7, y1], fill=wood)
    ym = (y0 + y1) // 2
    d.rectangle([x0, ym - 7, x1, ym + 7], fill=wood)
    d.rectangle(win, outline=(14, 9, 6, 255), width=16)
    # 木紋
    for _ in range(260):
        x, y = random.randrange(w), random.randrange(h)
        if x0 < x < x1 and y0 < y < y1:
            continue
        d.line([x, y, x + random.randint(-4, 4), y + random.randint(30, 90)], fill=(24, 15, 9, 255), width=1)
    # 門上的符紙
    d.rectangle([90, 120, 170, 330], fill=(200, 180, 120, 255))
    for i in range(6):
        d.line([105, 140 + i * 30, 155, 146 + i * 30], fill=(170, 40, 30, 255), width=4)
    return frame


def place(bg, char, height_ratio, cx_ratio, bottom_ratio):
    """把去背人物按比例放到背景上。"""
    W, H = bg.size
    s = H * height_ratio / char.height
    c = char.resize((int(char.width * s), int(char.height * s)), Image.LANCZOS)
    out = bg.convert("RGBA")
    x = int(W * cx_ratio - c.width / 2)
    y = int(H * bottom_ratio - c.height)
    out.alpha_composite(c, (x, max(y, -c.height), ))
    return out.convert("RGB"), (x, y, c.width, c.height)


def door_scene(bg, char, flip_face=False):
    """門窗盤查視角：窗外是街景＋人物＋雨，窗框在最前面。"""
    W, H = 1280, 720
    street = ImageOps.fit(bg, (W, H)).filter(ImageFilter.GaussianBlur(2.5))  # 景深：背景微糊
    street = ImageOps.autocontrast(street, cutoff=1)
    scene, (x, y, cw, ch) = place(street, char, 1.25, 0.5, 1.28)
    scene = light(scene, x + cw * 0.5, y + ch * 0.22, 420)
    scene = rain(scene)
    win = (330, 70, 950, 600)
    frame = window_frame((W, H), win)
    scene = scene.convert("RGBA")
    scene.alpha_composite(frame)
    return scene.convert("RGB")


def street_scene(bg, char, height=0.92, cx=0.5, rain_on=True):
    """盤查主畫面：人物站在街景正中央，背景微糊做出景深。"""
    W, H = 1280, 720
    street = ImageOps.fit(bg, (W, H)).filter(ImageFilter.GaussianBlur(1.5))
    street = ImageOps.autocontrast(street, cutoff=1)
    scene, (x, y, cw, ch) = place(street, char, height, cx, 1.0)
    scene = light(scene, x + cw * 0.5, y + ch * 0.25, 460, 0.6)
    return rain(scene, 900) if rain_on else scene


def side_by_side(a, b, gap=24):
    w, h = a.size
    out = Image.new("RGB", (w * 2 + gap, h), (0, 0, 0))
    out.paste(a, (0, 0))
    out.paste(b, (w + gap, 0))
    return out


def save(img, name):
    p = os.path.join(OUT, name)
    img.save(p)
    print("saved", name)


def main():
    bg_day = load("background/background 1.jpg")
    bg_night = load("background/background 2.jpg")
    # 水平翻轉：讓真人版的痣在左頰（對應路引「左頰有痣」）
    real = cutout(ImageOps.mirror(load("char_zhou/char_zhou_real.jpg")))
    fake = cutout(ImageOps.mirror(load("char_zhou/char_zhou_fake.jpg")))
    real.save(os.path.join(OUT, "cut_zhou_real.png"))
    fake.save(os.path.join(OUT, "cut_zhou_fake.png"))

    # 1. 盤查主畫面：人物站在街景中央
    s_real = street_scene(bg_night, real)
    s_fake = street_scene(bg_night, fake)
    save(s_real, "01_盤查_老周_原圖.png")
    r = process(s_real, "青"); f = process(s_fake, "青")
    save(r, "02_盤查_老周_真_青.png")
    save(f, "03_盤查_老周_偽_青.png")
    save(side_by_side(r, f), "04_盤查_找不同_真左偽右.png")
    save(process(street_scene(bg_day, real, rain_on=False), "青"), "05_盤查_老周_真_清晨_青.png")

    # 2. 嚇人事件：深夜門窗外出現偽人
    save(process(door_scene(bg_night, fake), "青"), "06_事件_門窗_偽_青.png")
    save(process(door_scene(bg_night, fake), "血"), "07_事件_門窗_偽_血.png")

    # 3. 標題畫面候選
    title_bg, _ = place(ImageOps.fit(bg_night, (1280, 720)), fake, 1.1, 0.27, 1.1)
    title_bg = light(title_bg, 1280 * 0.27, 200, 380, 0.7)
    save(process(title_bg, "青", title="樓客", title_pos=(900, 90), title_size=240), "08_標題_青.png")

    # 4. 背景單獨測試
    save(process(bg_night, "青"), "09_街景夜_青.png")
    save(process(bg_night, "燭"), "10_街景夜_燭.png")


if __name__ == "__main__":
    main()
