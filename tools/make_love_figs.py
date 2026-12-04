# -*- coding: utf-8 -*-
"""戀人立繪的「暖色層」：從彩色立繪（fig_<id>_color.png）做出 fig_<id>_love.png。
  ・去掉外圍那圈白邊（把不透明的範圍往內收幾個像素，邊緣再柔化）
  ・在臉頰畫上淡淡的紅暈
遊戲裡把這張疊在青綠立繪上，透明度 = 0.7 × 情意 / 5（情意滿＝七成彩色）。

  python tools/make_love_figs.py
"""
import os
import numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw, ImageFilter, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "game", "assets")

# 臉頰中心（原圖像素座標）、紅暈半徑
CHEEKS = {
    "su":   ([(110, 113), (158, 113)], 8),
    "shen": ([(147, 130), (186, 130)], 8),
    "yun":  ([(141, 118), (186, 118)], 8),
    "ye":   ([(148, 140), (198, 140)], 9),
    "yagu": ([(121, 112), (170, 112)], 8),
}
BLUSH = (255, 105, 125)
BLUSH_ALPHA = 190      # 疊上去時整張再乘 0.7，實際約 130
TRIM = 5               # 白邊：往內收幾個像素


def white_bg(im):
    """去背留下的白底：純白（≥246）、又連成一小塊（≥30 像素）的地方——外圈白邊、頭和琵琶之間的夾縫、
    道長耳朵下面那種。頭髮、矇眼布、拂塵這些白色有紋理，不會被算進來。旁邊淡淡的過渡也一起拿掉。"""
    arr = np.array(im)
    rgb, a = arr[..., :3].astype(int), arr[..., 3]
    w = (rgb.min(-1) >= 246) & (a >= 20)
    lab, n = ndimage.label(w)
    sizes = ndimage.sum(w, lab, range(1, n + 1))
    keep = np.isin(lab, np.where(sizes >= 30)[0] + 1)
    return ndimage.binary_dilation(keep, iterations=2) & (rgb.min(-1) >= 200)


def drop(im, mask):
    arr = np.array(im)
    arr[..., 3] = np.where(mask, 0, arr[..., 3])
    return Image.fromarray(arr)


def clean_base(cid, bg):
    """青綠立繪（fig_<id>.png）裡同一塊白底也挖掉（兩張圖位置完全一樣）。
    （立繪請用 tools/refig.py 重新產生，它會先挖掉夾縫；它最後也要再跑一次這支。）"""
    p = os.path.join(ASSETS, f"fig_{cid}.png")
    drop(Image.open(p).convert("RGBA"), bg).save(p, optimize=True)
    return int(bg.sum())


def make(cid, pts, r):
    im = Image.open(os.path.join(ASSETS, f"fig_{cid}_color.png")).convert("RGBA")
    bg = white_bg(im)
    print(cid, "青綠立繪挖掉", clean_base(cid, bg), "像素")
    im = drop(im, bg)
    a = im.split()[3]
    inner = a.filter(ImageFilter.MinFilter(TRIM * 2 + 1)).filter(ImageFilter.GaussianBlur(1.5))
    im.putalpha(ImageChops.multiply(a, inner))
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for x, y in pts:
        d.ellipse((x - r * 1.2, y - r * 0.75, x + r * 1.2, y + r * 0.75), fill=BLUSH + (BLUSH_ALPHA,))
    lay = lay.filter(ImageFilter.GaussianBlur(r * 0.6))
    lay.putalpha(ImageChops.multiply(lay.split()[3], im.split()[3]))
    out = Image.alpha_composite(im, lay)
    p = os.path.join(ASSETS, f"fig_{cid}_love.png")
    out.save(p, optimize=True)
    print(cid, os.path.getsize(p) // 1024, "KB")


if __name__ == "__main__":
    for cid, (pts, r) in CHEEKS.items():
        make(cid, pts, r)
