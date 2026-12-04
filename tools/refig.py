# -*- coding: utf-8 -*-
"""重新產生所有立繪（fig_*.png），去背時順便挖掉「被人物圍起來的白底」。

原本的 cutout 只從圖片邊緣往內挖白底，被頭髮、琵琶、手臂圍住的夾縫挖不到，
在遊戲裡會變成一塊淡青色（例如蘇姑娘頭和琵琶之間、雲道長耳朵下面）。
這裡先找出這些夾縫：
  ・接近純白（≥250）、連成 120 像素以上、沒碰到圖片邊緣的區塊（矇眼布、白髮這些有明暗，不會被算進來）
  ・或是一般白（≥235）但很大（≥4000 像素）的洞（原本 build_town 的做法）
再照原本的流程做成立繪。只動 fig_*.png（真人、畫皮、彩色、過客、鎮上的人、黑子），門口街景等其他圖不變。
最後重跑 make_love_figs.py（戀人的暖色層）。

  python tools/refig.py            立繪
  python tools/refig.py --street   門口街景和畫皮事件圖
"""
import os, sys
import numpy as np
from scipy import ndimage
from PIL import Image, ImageOps, ImageFilter

ARGS = sys.argv[1:]
sys.argv = sys.argv[:1]          # build_game 會看 sys.argv，先清掉
import build_game as B
from make_tests import cutout


def pockets(img, pure=250, min_pure=120, white=235, min_big=4000):
    a = np.asarray(img).astype(np.int16).min(axis=2)
    mask = np.zeros(a.shape, bool)
    for th, mn in ((pure, min_pure), (white, min_big)):
        w = a >= th
        lab, n = ndimage.label(w)
        if not n:
            continue
        sizes = ndimage.sum(w, lab, range(1, n + 1))
        edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])).tolist())
        ids = [i + 1 for i, s in enumerate(sizes) if s >= mn and (i + 1) not in edge]
        mask |= np.isin(lab, ids)
    return mask


def cutout_clean(img):
    holes = pockets(img)
    b = np.asarray(img).copy()
    b[holes] = 255
    out = cutout(Image.fromarray(b))
    if holes.any():
        x0, y0 = out.info["offset"]
        hole = Image.fromarray((~holes * 255).astype(np.uint8)).crop((x0, y0, x0 + out.width, y0 + out.height))
        hole = hole.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1))
        out.putalpha(Image.fromarray(np.minimum(np.asarray(out.split()[3]), np.asarray(hole))))
        out.info["offset"] = (x0, y0)
    return out, int(holes.sum())


def main():
    have = lambda name: os.path.exists(os.path.join(B.OUT, f"fig_{name}.png"))
    for cid, cfg in B.CHARS.items():
        if not have(cid):
            continue
        raw_real, raw_fake, has_art, _ = B.load_char(cid, cfg)
        if not has_art:
            continue
        prep = (lambda im: ImageOps.mirror(im)) if cfg["flip"] else (lambda im: im)
        real, nr = cutout_clean(prep(raw_real))
        fake, nf = cutout_clean(prep(raw_fake))
        B.figure_png(real, cid)
        if have(f"{cid}_fake"):
            B.figure_png(fake, f"{cid}_fake", palette="血")
        if have(f"{cid}_color"):
            B.figure_color_png(real, cid)
        print("ok", cid, "夾縫", nr, nf)
    import build_town as T
    for nid, cfg in T.NPCS.items():
        raw = T.load_npc(cfg["dir"])
        if raw is None:
            continue
        fig, n = cutout_clean(raw)
        B.figure_png(fig, nid)
        print("ok npc", nid, "夾縫", n)
    raw = T.load_npc("char_heizi")
    if raw is not None:
        fig, n = cutout_clean(raw)
        B.figure_png(fig, "heizi", height=300)
        print("ok heizi 夾縫", n)


def streets():
    """門口的街景（street_<id>_real.jpg、翻領版 street_<id>_collar.jpg）和畫皮事件圖（event_<id>.jpg）。
    只重做已經存在的檔案；人物位置跟原本一樣（眼睛座標不用改），雨絲會重新隨機。"""
    exists = lambda f: os.path.exists(os.path.join(B.OUT, f))
    bg_night = B.load("background/background 2.jpg")
    for cid, cfg in B.CHARS.items():
        raw_real, raw_fake, has_art, _ = B.load_char(cid, cfg)
        if not has_art or not exists(f"street_{cid}_real.jpg"):
            continue
        prep = (lambda im: ImageOps.mirror(im)) if cfg["flip"] else (lambda im: im)
        real, _ = cutout_clean(prep(raw_real))
        B.save_jpg(B.process(B.street_scene(bg_night, real), "青"), f"street_{cid}_real.jpg")
        if exists(f"event_{cid}.jpg"):
            fake, _ = cutout_clean(prep(raw_fake))
            B.save_jpg(B.process(B.door_scene(bg_night, fake), "血"), f"event_{cid}.jpg")
        if cfg.get("collar") and exists(f"street_{cid}_collar.jpg"):
            col, _ = cutout_clean(ImageOps.mirror(raw_real))
            B.save_jpg(B.process(B.street_scene(bg_night, col), "青"), f"street_{cid}_collar.jpg")
        print("ok 門口", cid)


if __name__ == "__main__":
    if "--street" in ARGS:
        streets()
    else:
        main()
