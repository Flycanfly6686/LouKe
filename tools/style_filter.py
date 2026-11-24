"""樓客 風格濾鏡：把任意底圖轉成「雙色調、顆粒、魚眼、暗角」的詭異風格。

用法：
    python style_filter.py 輸入圖 輸出圖 [--palette 青|燭|血] [--pixel 3] [--title 文字]

範例：
    python style_filter.py ../素材/_舊測試圖/bg_door_window.png out.png --palette 青
    python style_filter.py ../素材/_舊測試圖/title.png out.png --title 樓客
"""
import argparse, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps

KAI = "C:/Windows/Fonts/kaiu.ttf"

# 暗部 → 中間調 → 亮部
PALETTES = {
    "青": [(4, 12, 12), (20, 120, 110), (150, 240, 215)],   # 夜視青綠
    "燭": [(10, 6, 3), (130, 70, 20), (245, 210, 150)],     # 燭火昏黃
    "血": [(8, 3, 3), (120, 20, 18), (235, 190, 170)],      # 硃砂血色
}


def duotone(img, pal, levels=6):
    g = ImageOps.grayscale(img)
    g = ImageOps.autocontrast(g, cutoff=1)
    g = ImageOps.posterize(g.convert("RGB"), 3).convert("L")  # 色階壓縮
    a = np.asarray(g, dtype=np.float32) / 255.0
    a = np.round(a * (levels - 1)) / (levels - 1)
    lo, mid, hi = (np.array(c, dtype=np.float32) for c in pal)
    t = a[..., None]
    out = np.where(t < 0.5, lo + (mid - lo) * (t / 0.5), mid + (hi - mid) * ((t - 0.5) / 0.5))
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))


def pixelate(img, factor):
    if factor <= 1:
        return img
    w, h = img.size
    small = img.resize((w // factor, h // factor), Image.BILINEAR)
    return small.resize((w, h), Image.NEAREST)


def grain(img, amount=22):
    a = np.asarray(img, dtype=np.int16)
    n = np.random.randint(-amount, amount + 1, a.shape[:2], dtype=np.int16)[..., None]
    return Image.fromarray(np.clip(a + n, 0, 255).astype(np.uint8))


def fisheye(img, k=0.18):
    a = np.asarray(img)
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    nx, ny = (xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2)
    r2 = nx * nx + ny * ny
    f = 1 + k * r2
    sx = (nx / f * (w / 2) + w / 2).clip(0, w - 1).astype(np.int32)
    sy = (ny / f * (h / 2) + h / 2).clip(0, h - 1).astype(np.int32)
    return Image.fromarray(a[sy, sx])


def vignette(img, strength=0.9):
    w, h = img.size
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    m = np.clip(1 - strength * np.clip(d - 0.55, 0, None) * 1.6, 0, 1)
    a = np.asarray(img, dtype=np.float32) * m[..., None]
    return Image.fromarray(a.astype(np.uint8))


def scanlines(img, alpha=0.12):
    a = np.asarray(img, dtype=np.float32)
    a[::3] *= 1 - alpha
    return Image.fromarray(a.astype(np.uint8))


def brush_text(size, text, font_size, color=(240, 240, 235), vertical=False):
    """乾筆刷字：字形 × 斜向刷痕紋理 + 飛白 + 抖動。"""
    w, h = size
    mask = Image.new("L", size, 0)
    d = ImageDraw.Draw(mask)
    f = ImageFont.truetype(KAI, font_size)
    if vertical:
        for i, ch in enumerate(text):
            d.text((0, i * font_size * 1.05), ch, font=f, fill=255)
    else:
        d.text((0, 0), text, font=f, fill=255)
    # 刷痕紋理：大量細長斜線
    tex = Image.new("L", size, 0)
    td = ImageDraw.Draw(tex)
    for _ in range(int(w * h / 35)):
        x, y = random.randrange(w), random.randrange(h)
        L = random.randint(25, 90)
        ang = random.uniform(-0.5, -0.2)
        td.line([x, y, x + L * np.cos(ang) * 0.3, y + L], fill=255, width=random.choice([1, 1, 2, 3]))
    m = np.minimum(np.asarray(mask), np.asarray(tex))
    # 外溢筆鋒：字形放大後再乘稀疏刷痕
    halo = np.asarray(mask.filter(ImageFilter.MaxFilter(9)))
    sparse = (np.random.rand(h, w) < 0.08) * 255
    m = np.maximum(m, np.minimum(halo, np.asarray(tex)) * (sparse > 0))
    m = Image.fromarray(m.astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
    out = Image.new("RGBA", size, color + (0,))
    out.putalpha(m)
    return out


def process(src, palette="青", pixel=2, title=None, title_pos=None, title_size=200):
    img = src if isinstance(src, Image.Image) else Image.open(src)
    img = img.convert("RGB")
    img = img.filter(ImageFilter.UnsharpMask(radius=3, percent=180))
    img = pixelate(img, pixel)
    img = duotone(img, PALETTES[palette])
    img = grain(img)
    img = scanlines(img)
    img = fisheye(img)
    img = vignette(img)
    if title:  # 標題最後疊上，不受魚眼與暗角影響
        w, h = img.size
        t = brush_text((w, h), title, title_size, vertical=len(title) <= 4)
        x, y = title_pos or (int(w * 0.62), int(h * 0.12))
        img.paste(t, (x, y), t)
    return img


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("src")
    p.add_argument("dst")
    p.add_argument("--palette", default="青", choices=list(PALETTES))
    p.add_argument("--pixel", type=int, default=2)
    p.add_argument("--title")
    p.add_argument("--title-x", type=int)
    p.add_argument("--title-y", type=int)
    p.add_argument("--title-size", type=int, default=200)
    a = p.parse_args()
    pos = (a.title_x, a.title_y) if a.title_x is not None else None
    process(a.src, a.palette, a.pixel, a.title, pos, a.title_size).save(a.dst)
    print("saved", a.dst)
