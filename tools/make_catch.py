"""釣魚小遊戲：把釣獲素材表切成單張去背 PNG。

    python tools/make_catch.py

輸入：素材/小遊戲素材/
      fish_sheet.*  2×4 素材表，順序：鯉魚、鯰魚、鱔魚、鯽魚／破草鞋、銅錢、紙錢、繡鞋
      fish_hand.*   單獨的手（左上角有字也沒關係，只取最大的那一塊）
      （檔名找不到時，會改用資料夾裡的 Gemini 原檔：有 8 個物件的是素材表，另一張是手）
輸出：game/assets/catch_<id>.png（小遊戲/img 也複製一份）；印出手的鉤眼位置
"""
import os, glob, json
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
SRC = os.path.join(ROOT, "素材", "小遊戲素材")
OUT = os.path.join(ROOT, "game", "assets")            # 遊戲用
OUT2 = os.path.join(ROOT, "小遊戲", "img")           # 小遊戲測試區也放一份
ORDER = ["carp", "catfish", "eel", "crucian", "sandal", "coins", "paper", "shoe"]
MAX_SIDE = 420          # 輸出最長邊（畫面上最多畫到 1/3 寬，夠用）


def find(stem):
    for ext in (".png", ".jpg", ".jpeg", ".webp"):
        p = os.path.join(SRC, stem + ext)
        if os.path.exists(p):
            return p
    return None


def mask_of(im, white=232, open_px=7):
    a = np.asarray(im.convert("RGB")).astype(np.int16)
    ink = a.min(axis=2) < white
    core = ndimage.binary_opening(ink, structure=np.ones((open_px, open_px)))   # 去掉細字
    return ink, core


def grow(comp, ink, steps=14):
    """從粗的主體往外長回細線（銅錢的繩子、鯰魚鬍鬚），但長不到分開的文字。"""
    g = comp
    for _ in range(steps):
        g = ndimage.binary_dilation(g) & ink
    # 補洞只補小洞（魚眼、鱗片間的白點）；大洞是鏤空（草鞋中間），保持透明
    holes = ndimage.binary_fill_holes(g) & ~g
    lab, n = ndimage.label(holes)
    if n:
        sizes = ndimage.sum(holes, lab, range(1, n + 1))
        small = np.isin(lab, np.nonzero(sizes < 400)[0] + 1)
        g = g | small
    return g


def cut(im, m):
    alpha = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7))
    rgba = im.convert("RGBA"); rgba.putalpha(alpha)
    box = alpha.getbbox()
    out = rgba.crop(box)
    k = MAX_SIDE / max(out.size)
    if k < 1:
        out = out.resize((round(out.width * k), round(out.height * k)), Image.LANCZOS)
    return out, box, k


def sheet(path):
    im = Image.open(path)
    ink, core = mask_of(im)
    lab, n = ndimage.label(core)
    sizes = ndimage.sum(core, lab, range(1, n + 1))
    keep = np.argsort(sizes)[::-1][:8] + 1
    h = im.height
    items = []
    for k in keep:
        comp = lab == k
        ys, xs = np.nonzero(comp)
        items.append((int(ys.mean() > h / 2), xs.mean(), grow(comp, ink)))
    items.sort(key=lambda t: (t[0], t[1]))
    for name, (_, _, m) in zip(ORDER, items):
        out, _, _ = cut(im, m)
        out.save(os.path.join(OUT, f"catch_{name}.png"))
        print("ok", name, out.size)


def hand(path):
    im = Image.open(path)
    ink, core = mask_of(im)
    lab, n = ndimage.label(core)
    sizes = ndimage.sum(core, lab, range(1, n + 1))
    big = np.argsort(sizes)[::-1]
    # 手和魚鉤可能是兩塊：取最大的，再把跟它很近、夠大的那塊（魚鉤）一起收進來
    main = lab == big[0] + 1
    near = ndimage.binary_dilation(main, iterations=25)
    m = main.copy()
    for k in big[1:4]:
        c = lab == k + 1
        if (c & near).any() and sizes[k] > sizes[big[0]] * .01:
            m |= c
    m = grow(m, ink)
    out, box, k = cut(im, m)
    out.save(os.path.join(OUT, "catch_hand.png"))
    # 釣線掛的位置：魚鉤的鉤眼＝最上面 40 列裡、最靠左的那一小群像素
    ys, xs = np.nonzero(m)
    top = ys.min(); band = ys < top + 40
    left = xs[band].min(); eye = band & (xs < left + 30)
    anchor = {"x": round((float(xs[eye].mean()) - box[0]) / (box[2] - box[0]), 3),
              "y": round((float(ys[eye].mean()) - box[1]) / (box[3] - box[1]), 3)}
    print("ok hand", out.size, "anchor", anchor)
    return anchor


def main():
    os.makedirs(OUT, exist_ok=True)
    s, h = find("fish_sheet"), find("fish_hand")
    if not (s and h):                      # 還沒改名：用 Gemini 原檔，物件多的是素材表
        files = sorted(glob.glob(os.path.join(SRC, "*.jpg")) + glob.glob(os.path.join(SRC, "*.png")))
        def count(p):
            _, core = mask_of(Image.open(p))
            lab, n = ndimage.label(core)
            sizes = ndimage.sum(core, lab, range(1, n + 1))
            return int((sizes > sizes.max() * .15).sum())
        files.sort(key=count, reverse=True)
        s, h = s or files[0], h or files[1]
    print("sheet:", os.path.basename(s)); print("hand:", os.path.basename(h))
    sheet(s)
    anchors = {"hand": hand(h)}
    print("手的鉤眼位置（貼到 game/fishing.js 的 HANG.hand）：", anchors["hand"])
    import shutil
    os.makedirs(OUT2, exist_ok=True)
    for f in glob.glob(os.path.join(OUT, "catch_*.png")):
        shutil.copy(f, OUT2)


if __name__ == "__main__":
    main()
