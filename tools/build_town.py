"""v0.8 外出系統的素材：鎮上地圖、鎮上地點（早上／黃昏）、鎮上的人、黑子。

    python build_town.py

只產生 town_*.jpg、fig_<鎮上的人>.png、fig_heizi*.png 和 assets/town.js，
不會重建其他素材（避免整批圖片被重新壓縮）。
立繪放在 素材/NPC/鎮上NPC/char_<id>.jpg（黑子是 char_heizi.jpg）；還沒有立繪時自動用剪影暫代。
"""
import os, json
from PIL import Image, ImageOps, ImageDraw, ImageEnhance, ImageFilter
from build_game import OUT, BG_DIR, CANVAS, save_jpg, interior_fx, figure_png
from make_tests import SRC
from make_tests import cutout, char_dir
from make_hands import find_image
from style_filter import grain, vignette
import placeholders
import numpy as np
from scipy import ndimage

# 鎮上地點：早上、黃昏各一張（只有一張的，早上版自動調亮）
PLACES = {
    "market": {"day": "市集早上.png", "night": "市集晚上.png"},
    "temple": {"day": "城隍廟早上.png", "night": "城隍廟晚上.png"},
    "grave":  {"day": "亂葬崗早上.png", "night": "亂葬崗晚上.png"},
    "yamen":  {"day": None, "night": "青綠幽影古代縣衙大堂.png"},
}
# 鎮上的人：id → 資料夾、剪影樣式
NPCS = {
    "zou":    {"dir": "char_zou",    "ph": "cap"},
    "xiaoqi": {"dir": "char_xiaoqi", "ph": "plain"},
    "wen":    {"dir": "char_wen",    "ph": "stout"},
    "meng":   {"dir": "char_meng",   "ph": "plain_f"},
}


def dog_silhouette(dead=False):
    """黑子還沒有立繪時的剪影：坐著的土狗（死去版是側躺）。白底，交給 cutout 去背。"""
    im = Image.new("RGB", (600, 600), (255, 255, 255))
    d = ImageDraw.Draw(im)
    c = (28, 30, 30)
    if dead:
        d.ellipse([120, 380, 470, 500], fill=c)                     # 身體
        d.ellipse([430, 380, 540, 470], fill=c)                     # 頭
        d.polygon([(470, 390), (500, 340), (515, 395)], fill=c)     # 耳朵
        d.line([(130, 440), (60, 470)], fill=c, width=22)           # 尾巴
        for x in (200, 260, 360, 410):
            d.line([(x, 480), (x + 30, 540)], fill=c, width=24)     # 腿
    else:
        d.ellipse([170, 260, 420, 540], fill=c)                     # 身體（坐姿）
        d.ellipse([230, 110, 380, 250], fill=c)                     # 頭
        d.polygon([(240, 150), (225, 60), (290, 125)], fill=c)      # 左耳
        d.polygon([(320, 125), (370, 55), (375, 150)], fill=c)      # 右耳（缺角）
        d.ellipse([280, 200, 410, 270], fill=c)                     # 嘴
        d.rectangle([210, 430, 250, 560], fill=c)                   # 前腳
        d.rectangle([330, 430, 370, 560], fill=c)
        d.line([(410, 500), (500, 540)], fill=c, width=26)          # 尾巴
        d.ellipse([280, 300, 320, 340], fill=(235, 235, 235))       # 胸口白毛
    return im


def build_map():
    im = Image.open(os.path.join(BG_DIR, "霜渡鎮map.png")).convert("RGB")
    im = ImageOps.fit(im, CANVAS)
    im = ImageEnhance.Brightness(im).enhance(0.92)
    save_jpg(vignette(grain(im, 10)), "town_map.jpg")     # 地圖不做魚眼，地名的位置才對得準


def build_places():
    for pid, cfg in PLACES.items():
        night = Image.open(os.path.join(BG_DIR, cfg["night"])).convert("RGB")
        if cfg["day"]:
            day = Image.open(os.path.join(BG_DIR, cfg["day"])).convert("RGB")
        else:
            day = ImageEnhance.Contrast(ImageEnhance.Brightness(night).enhance(1.45)).enhance(1.05)
        save_jpg(interior_fx(ImageOps.fit(day, CANVAS)), f"town_{pid}_day.jpg")
        save_jpg(interior_fx(ImageOps.fit(night, CANVAS)), f"town_{pid}_night.jpg")
        print("ok place", pid, "" if cfg["day"] else "（早上版由夜景調亮）")


def town_cutout(img, thresh=235, min_hole=4000):
    """去白底，並挖掉被人物圍起來的大片白色（例如扁擔和貨箱中間的空隙）。眼白這類小亮點不動。"""
    a = np.asarray(img).astype(np.int16)
    white = a.min(axis=2) >= thresh
    lab, n = ndimage.label(white)
    sizes = ndimage.sum(white, lab, range(1, n + 1))
    holes = np.isin(lab, [i + 1 for i, sz in enumerate(sizes) if sz >= min_hole])
    b = np.asarray(img).copy()
    b[holes] = 255
    out = cutout(Image.fromarray(b), thresh)
    # 圍起來的白洞也設成透明
    hole_img = Image.fromarray((~holes * 255).astype(np.uint8))
    x0, y0 = out.info["offset"]
    hole_crop = hole_img.crop((x0, y0, x0 + out.width, y0 + out.height)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1))
    alpha = Image.fromarray(np.minimum(np.asarray(out.split()[3]), np.asarray(hole_crop)))
    out.putalpha(alpha)
    out.info["offset"] = (x0, y0)
    return out


TOWN_NPC_DIR = os.path.join(SRC, "NPC", "鎮上NPC")


def load_npc(stem):
    """先找 NPC/鎮上NPC/<stem>，再找 NPC/<stem>/<stem>_real。找不到回傳 None。"""
    for folder, name in ((TOWN_NPC_DIR, stem), (char_dir(stem), f"{stem}_real")):
        try:
            return Image.open(find_image(folder, name)).convert("RGB")
        except (FileNotFoundError, OSError):
            pass
    return None


def build_npcs():
    art = {}
    for nid, cfg in NPCS.items():
        raw = load_npc(cfg["dir"])
        art[nid] = raw is not None
        figure_png(town_cutout(raw) if raw is not None else cutout(placeholders.draw(cfg["ph"])), nid)
        print("ok npc", nid, "正式立繪" if art[nid] else "剪影暫代")
    raw = load_npc("char_heizi")
    art["heizi"] = raw is not None
    figure_png(town_cutout(raw) if raw is not None else cutout(dog_silhouette()), "heizi", height=300)
    print("ok dog heizi", "正式立繪" if art["heizi"] else "剪影暫代")
    return art


# 結局插圖：素材/story/end_<圖>.jpg/.png（選做）；一張圖可以給好幾個結局共用
ENDING_ART = {
    "taken":  ["massacre", "seized", "massacreStay"],          # 樓被佔了（攻城夜不放火的屠樓也用這張）
    "mind":   ["mindless"],                                    # 失心
    "burned": ["burned"],                                      # 焚樓
    "jail":   ["jailed"],                                      # 冤獄：地牢
    "dawn":   ["defended", "returning", "human"],              # 天亮了
    "harem":  ["shuraAll"],                                    # 修羅場・全都留下（後宮）
    "shura":  ["shuraNone"],                                   # 修羅場・全走了
    # 情殺：黑底；修羅場・留下一位：用她的戀人 CG
    "mask":   ["peel", "faceless"],                            # 面具
    "result": ["result"],                                      # 成果
    "give":   ["give"],                                        # 還皮
    # 戀人好結局 CG：歸雁、修羅場（只留下一位）時，依戀人換圖
    "lover_su": ["lover_su"], "lover_shen": ["lover_shen"], "lover_yun": ["lover_yun"],
    "lover_yagu": ["lover_yagu"], "lover_ye": ["lover_ye"],
}


def build_endings():
    got = {}                         # 結局 key -> 圖檔名
    d = os.path.join(SRC, "story")
    for img, keys in ENDING_ART.items():
        try:
            im = Image.open(find_image(d, f"end_{img}")).convert("RGB")
        except (FileNotFoundError, OSError):
            continue
        save_jpg(vignette(grain(ImageOps.fit(im, CANVAS), 12)), f"end_{img}.jpg")
        for k in keys:
            got[k] = f"end_{img}.jpg"
        print("ok ending", img, "→", "、".join(keys))
    return got


def main():
    os.makedirs(OUT, exist_ok=True)
    build_map()
    print("ok map")
    build_places()
    art = build_npcs()
    endings = build_endings()
    with open(os.path.join(OUT, "town.js"), "w", encoding="utf-8") as f:
        f.write("// 由 tools/build_town.py 自動產生，請勿手動修改\n")
        f.write("window.TOWN_DATA = " + json.dumps({"art": art, "endings": endings}, ensure_ascii=False) + ";\n")
    print("done")


if __name__ == "__main__":
    main()
