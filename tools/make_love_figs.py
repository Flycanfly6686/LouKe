# -*- coding: utf-8 -*-
"""戀人立繪的「暖色層」：從彩色立繪（fig_<id>_color.png）做出 fig_<id>_love.png。
  ・去掉外圍那圈白邊（把不透明的範圍往內收幾個像素，邊緣再柔化）
  ・在臉頰畫上淡淡的紅暈
遊戲裡疊在青綠立繪上：彩色層 fig_<id>_love.png 透明度 = 角色上限（預設五成）× 情意 / 5；
紅暈 fig_<id>_blush.png 只存臉頰那一塊，透明度 = 情意 / 5。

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
BLUSH_ALPHA = 235      # 紅暈自己一層，情意滿時整層不透明
BLUSH_BOX = {}
TRIM = 1               # 外緣往內收一點點（白底已經另外挖掉，收太多會讓下巴、臉側露出青綠色）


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
    # 彩色層和紅暈分開存：遊戲裡兩層各自調透明度（彩色看角色上限，紅暈只看情意）
    p = os.path.join(ASSETS, f"fig_{cid}_love.png")
    im.save(p, optimize=True)
    lay.crop(lay.getbbox()).save(os.path.join(ASSETS, f"fig_{cid}_blush.png"), optimize=True)
    BLUSH_BOX[cid] = lay.getbbox()
    print(cid, os.path.getsize(p) // 1024, "KB", "紅暈位置", lay.getbbox(), "圖寬高", im.size)


if __name__ == "__main__":
    for cid, (pts, r) in CHEEKS.items():
        make(cid, pts, r)
    # 紅暈圖只存臉頰那一小塊；遊戲要知道它在立繪上的位置（百分比）
    print("BLUSH_POS =", {c: [round(b[0] / W * 100, 2), round(b[1] / H * 100, 2), round((b[2] - b[0]) / W * 100, 2)]
                          for c, b in BLUSH_BOX.items() for W, H in [Image.open(os.path.join(ASSETS, f"fig_{c}.png")).size]})
