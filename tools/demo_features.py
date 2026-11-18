"""示範：濾鏡之後再疊上「偽人特徵」特效（眼瞳顏色）。

    python demo_features.py
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from make_tests import load, cutout, street_scene, OUT
from style_filter import process, fisheye

# 原始底圖 char_zhou_real.jpg（1376x768，未翻轉）中的瞳孔座標
EYES_SRC = [(668, 197), (727, 197)]
SRC_W = 1376


def eye_positions_in_scene(raw, cut_offset, place_rect):
    """原圖座標 → 翻轉 → 去背裁切 → 縮放放置 → 場景座標。"""
    x0, y0 = cut_offset
    px, py, pw, ph, cw, ch = place_rect
    pts = []
    for x, y in EYES_SRC:
        mx = SRC_W - 1 - x
        sx = px + (mx - x0) * pw / cw
        sy = py + (y - y0) * ph / ch
        pts.append((sx, sy))
    return pts


def fisheye_point(x, y, w, h, k=0.18):
    """與 style_filter.fisheye 相同的變形，換算特效應落在哪裡。"""
    # fisheye 是「輸出點取樣自 src = p / (1 + k r²)」，反推：找 p 使 p/(1+k|p|²) = s
    sx, sy = (x - w / 2) / (w / 2), (y - h / 2) / (h / 2)
    px, py = sx, sy
    for _ in range(20):
        f = 1 + k * (px * px + py * py)
        px, py = sx * f, sy * f
    return px * (w / 2) + w / 2, py * (h / 2) + h / 2


def eye_effect(img, pts, color, radius=7, glow=26, mode="iris"):
    w, h = img.size
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    g = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d, gd = ImageDraw.Draw(layer), ImageDraw.Draw(g)
    for x, y in pts:
        gd.ellipse([x - glow, y - glow, x + glow, y + glow], fill=color + (90,))
        if mode == "iris":
            d.ellipse([x - radius, y - radius, x + radius, y + radius], fill=color + (235,))
            d.ellipse([x - 2, y - 2, x + 2, y + 2], fill=(5, 5, 5, 255))  # 瞳孔
        elif mode == "slit":  # 豎瞳
            d.ellipse([x - radius, y - radius, x + radius, y + radius], fill=color + (235,))
            d.ellipse([x - 1.5, y - radius + 1, x + 1.5, y + radius - 1], fill=(5, 5, 5, 255))
        elif mode == "blank":  # 沒有瞳孔，整顆發白
            d.ellipse([x - radius - 2, y - radius + 1, x + radius + 2, y + radius - 1], fill=color + (245,))
    g = g.filter(ImageFilter.GaussianBlur(glow / 2.5))
    out = Image.alpha_composite(img.convert("RGBA"), g)
    return Image.alpha_composite(out, layer).convert("RGB")


def main():
    W, H = 1280, 720
    bg = load("background/background 2.jpg")
    real = cutout(ImageOps.mirror(load("char_zhou/char_zhou_real.jpg")))
    x0, y0 = real.info["offset"]
    # 與 make_tests.place(height=0.92, cx=0.5, bottom=1.0) 相同的換算
    s = H * 0.92 / real.height
    pw, ph = int(real.width * s), int(real.height * s)
    px, py = int(W * 0.5 - pw / 2), int(H * 1.0 - ph)
    pts = eye_positions_in_scene(None, (x0, y0), (px, py, pw, ph, real.width, real.height))
    pts = [fisheye_point(x, y, W, H) for x, y in pts]

    base = process(street_scene(bg, real), "青")
    variants = [
        ("11_特徵_正常.png", None),
        ("12_特徵_眼瞳_赤.png", ((215, 40, 30), "iris")),
        ("13_特徵_眼瞳_金.png", ((240, 190, 60), "iris")),
        ("14_特徵_豎瞳_金.png", ((240, 190, 60), "slit")),
        ("15_特徵_無瞳_白.png", ((240, 240, 230), "blank")),
    ]
    for name, v in variants:
        img = base if v is None else eye_effect(base, pts, v[0], mode=v[1])
        img.save(os.path.join(OUT, name))
        # 臉部特寫，方便檢查
        cx = sum(p[0] for p in pts) / 2; cy = sum(p[1] for p in pts) / 2
        img.crop((int(cx - 160), int(cy - 110), int(cx + 160), int(cy + 110))).resize((640, 440), Image.LANCZOS)            .save(os.path.join(OUT, name.replace(".png", "_特寫.png")))
        print("saved", name)


if __name__ == "__main__":
    main()
