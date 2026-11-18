"""還沒有正式立繪的角色：用程式畫剪影代替。

畫布、頭部位置與 AI 底圖一致（1376x768、白底、人物置中），
所以可以直接走 cutout → street_scene → 濾鏡 的同一條流程。
正式圖放進 AI底圖/<角色>/ 之後，build_game.py 會自動改用正式圖。
"""
import math
from PIL import Image, ImageDraw

W, H = 1376, 768
CX, HEAD_Y, HEAD_R = 688, 175, 52
EYES = [(CX - 21, 182), (CX + 21, 182)]   # 原圖座標，給特效定位

BODY = (34, 34, 38)
FACE = (88, 86, 84)
LINE = (70, 70, 76)


def _robe(d, shoulder=150, hem=230, top=HEAD_Y + HEAD_R + 10):
    d.polygon([(CX - shoulder, top + 40), (CX - shoulder + 30, top), (CX + shoulder - 30, top),
               (CX + shoulder, top + 40), (CX + hem, H), (CX - hem, H)], fill=BODY)
    # 衣褶與衣襟
    d.line([(CX - 40, top), (CX + 30, top + 170), (CX + 30, H)], fill=LINE, width=4)
    for k in (-1, 1):
        for i in range(3):
            x = CX + k * (60 + i * 45)
            d.line([(x, top + 120 + i * 20), (x + k * 20, H)], fill=LINE, width=2)


def _head(d):
    d.ellipse([CX - HEAD_R, HEAD_Y - HEAD_R - 8, CX + HEAD_R, HEAD_Y + HEAD_R + 10], fill=FACE)
    d.rectangle([CX - 22, HEAD_Y + HEAD_R, CX + 22, HEAD_Y + HEAD_R + 25], fill=FACE)


def _eyes(d, fake):
    for x, y in EYES:
        if fake:
            d.ellipse([x - 11, y - 8, x + 11, y + 8], fill=(250, 250, 245))
        else:
            d.ellipse([x - 8, y - 4, x + 8, y + 4], fill=(225, 222, 215))
            d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(20, 20, 20))
    if fake:
        d.arc([CX - 34, HEAD_Y + 8, CX + 34, HEAD_Y + 48], 15, 165, fill=(245, 240, 235), width=4)
    else:
        d.line([(CX - 13, HEAD_Y + 32), (CX + 13, HEAD_Y + 32)], fill=(40, 38, 36), width=3)


def _hair_bun(d, big=False):
    r = HEAD_R + 6
    d.chord([CX - r, HEAD_Y - r - 12, CX + r, HEAD_Y + r - 20], 180, 360, fill=BODY)
    b = 34 if big else 26
    d.ellipse([CX - b, HEAD_Y - r - 40, CX + b, HEAD_Y - r + 10], fill=BODY)
    for k in (-1, 1):  # 兩側垂髮
        d.polygon([(CX + k * r, HEAD_Y - 20), (CX + k * (r + 12), HEAD_Y + 70), (CX + k * (r - 14), HEAD_Y + 60)], fill=BODY)


def draw(kind, fake=False):
    img = Image.new("RGB", (W, H), (255, 255, 255))
    d = ImageDraw.Draw(img)
    if kind == "cap":            # 捕快：官帽、佩刀、燈籠
        _robe(d, 165, 240)
        d.line([(CX + 120, 420), (CX + 230, 700)], fill=(20, 20, 22), width=12)
        _head(d)
        d.rectangle([CX - 60, HEAD_Y - 92, CX + 60, HEAD_Y - 35], fill=(18, 18, 20))
        d.rectangle([CX - 85, HEAD_Y - 48, CX + 85, HEAD_Y - 34], fill=(18, 18, 20))
    elif kind == "wrap":         # 郎中：包頭巾、背藥箱
        d.rectangle([CX + 90, 260, CX + 230, 470], fill=(46, 40, 34))
        _robe(d, 150, 220)
        _head(d)
        d.chord([CX - HEAD_R - 6, HEAD_Y - HEAD_R - 22, CX + HEAD_R + 6, HEAD_Y + 20], 180, 360, fill=(52, 50, 48))
    elif kind == "pipa":         # 琵琶女：髮髻、抱琵琶
        _robe(d, 120, 200)
        d.ellipse([CX - 140, 330, CX + 20, 560], fill=(58, 46, 36))
        d.line([(CX - 60, 340), (CX + 40, 150)], fill=(58, 46, 36), width=16)
        _head(d)
        _hair_bun(d, big=True)
    elif kind == "sword":        # 女鏢師：高馬尾、背劍
        d.line([(CX - 150, 230), (CX + 140, 560)], fill=(20, 20, 22), width=14)
        _robe(d, 140, 200)
        _head(d)
        r = HEAD_R + 6
        d.chord([CX - r, HEAD_Y - r - 12, CX + r, HEAD_Y + r - 20], 180, 360, fill=BODY)
        d.polygon([(CX + 10, HEAD_Y - r - 6), (CX + 40, HEAD_Y - r - 30), (CX + 120, HEAD_Y + 90), (CX + 70, HEAD_Y + 100)], fill=BODY)
    elif kind == "dao":          # 女道士：道冠、拂塵
        _robe(d, 140, 230)
        d.line([(CX + 110, 320), (CX + 150, 520)], fill=(30, 30, 30), width=8)
        for i in range(-3, 4):
            d.line([(CX + 150, 520), (CX + 150 + i * 10, 640)], fill=(200, 200, 200), width=3)
        _head(d)
        _hair_bun(d)
        d.rectangle([CX - 14, HEAD_Y - HEAD_R - 50, CX + 14, HEAD_Y - HEAD_R - 20], fill=(70, 60, 30))
    elif kind == "boy":          # 店小二：短髮髻、肩上毛巾
        _robe(d, 120, 170)
        d.polygon([(CX + 60, 245), (CX + 110, 245), (CX + 125, 380), (CX + 95, 380)], fill=(170, 170, 165))
        _head(d)
        d.chord([CX - HEAD_R - 4, HEAD_Y - HEAD_R - 14, CX + HEAD_R + 4, HEAD_Y + 10], 180, 360, fill=BODY)
        d.ellipse([CX - 16, HEAD_Y - HEAD_R - 34, CX + 16, HEAD_Y - HEAD_R - 4], fill=BODY)
    elif kind == "stout":        # 廚娘：寬身、頭巾、圍裙
        _robe(d, 190, 260)
        d.rectangle([CX - 110, 380, CX + 110, H], fill=(64, 62, 58))
        _head(d)
        d.chord([CX - HEAD_R - 8, HEAD_Y - HEAD_R - 20, CX + HEAD_R + 8, HEAD_Y + 15], 180, 360, fill=(58, 56, 54))
    elif kind == "plain_f":      # 啞姑：鬆綁長髮、手拿紙
        _robe(d, 115, 175)
        d.rectangle([CX - 60, 400, CX + 10, 470], fill=(200, 196, 185))
        _head(d)
        _hair_bun(d)
    else:
        _robe(d)
        _head(d)
    _eyes(d, fake)
    return img
