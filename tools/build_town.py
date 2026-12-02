"""v0.8 外出系統的素材：鎮上地圖、鎮上地點（早上／黃昏）、鎮上的人、黑子。

    python build_town.py

只產生 town_*.jpg、fig_<鎮上的人>.png、fig_heizi*.png 和 assets/town.js，
不會重建其他素材（避免整批圖片被重新壓縮）。
立繪放在 素材/NPC/鎮上NPC/char_<id>.jpg（黑子是 char_heizi.jpg）；還沒有立繪時自動用剪影暫代。
"""
import os, json
from PIL import Image, ImageOps, ImageDraw, ImageEnhance, ImageFilter, ImageFont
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
    "ferry":  {"day": "渡口_早上.png", "night": "渡口_晚上.png"},
}
# 地圖上原本沒畫地名牌的地點：複製「市集」的牌子、換字，貼在指定位置（霜渡鎮map.png 的原圖座標＝牌子中心）
# 遊戲裡的點擊位置在 story.js 的 town.places.<id>.x / y（百分比），兩邊要對得上
MAP_PLAQUES = {
    "渡口": (1290, 800),       # 右下角碼頭左邊（地圖畫面不放對話框，下緣不會被蓋住；左下角留給小提示）
}
# 鎮上的人：id → 資料夾、剪影樣式
NPCS = {
    "zou":    {"dir": "char_zou",    "ph": "cap"},
    "xiaoqi": {"dir": "char_xiaoqi", "ph": "plain"},
    "wen":    {"dir": "char_wen",    "ph": "stout"},
    "meng":   {"dir": "char_meng",   "ph": "plain_f"},
    "yu":     {"dir": "char_yu",     "ph": "plain"},      # 渡口漁夫 余老篙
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


def map_plaque(im, text, center):
    """在地圖上補一塊直式地名牌：拿「市集」那塊牌子的邊框，用它沒有字的紙面重建牌面，再寫上新的字。"""
    pl = im.crop((781, 298, 829, 409))                   # 霜渡鎮map.png 上「市集」牌子的範圍
    w, h = pl.size
    inner = (8, 9, w - 8, h - 10)                        # 牌面（不含邊框和上下捲軸）
    a = np.asarray(pl.crop(inner)).astype(np.float32)
    bright = a.mean(axis=2) > 175                        # 只取沒有字的紙面
    col = np.array([np.median(a[bright[:, x], x], axis=0) if bright[:, x].sum() > 3 else np.median(a[bright], axis=0)
                    for x in range(a.shape[1])])
    lum = a.mean(axis=2)
    row = np.array([np.median(lum[y, bright[y]]) if bright[y].sum() > 3 else np.nan for y in range(a.shape[0])])
    row = np.where(np.isnan(row), np.nanmedian(row), row) / np.nanmedian(row)
    paper = col[None] * row[:, None, None] + np.random.default_rng(3).normal(0, 4, a.shape)
    pl.paste(Image.fromarray(np.clip(paper, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.4)), inner[:2])
    d = ImageDraw.Draw(pl)
    font = ImageFont.truetype(os.path.join(os.environ.get("WINDIR", "C:/Windows"), "Fonts", "kaiu.ttf"), 28)   # 標楷體
    step = (inner[3] - inner[1]) / len(text)
    for i, ch in enumerate(text):
        d.text((w / 2, inner[1] + step * (i + 0.5)), ch, font=font, fill=(22, 18, 16), anchor="mm", stroke_width=1, stroke_fill=(22, 18, 16))
    mask = Image.new("L", pl.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((1, 0, w - 2, h - 1), radius=5, fill=255)
    im.paste(pl, (center[0] - w // 2, center[1] - h // 2), mask.filter(ImageFilter.GaussianBlur(0.6)))


# 地名牌在 霜渡鎮map.png 原圖上的範圍（渡口是貼上去的，見 MAP_PLAQUES）
TITLE_SRC = (53, 30, 146, 285)          # 「霜渡鎮」招牌
TITLE_DOWN = 48                         # 招牌往下移幾 px（原圖座標）：不要擋到畫面左上角的日期
PLAQUE_SRC = {
    "客棧": (344, 135, 387, 241), "市集": (782, 301, 825, 409), "城隍廟": (1101, 55, 1145, 189),
    "亂葬崗": (287, 510, 330, 636), "縣衙": (1398, 301, 1441, 408), "渡口": (1267, 746, 1312, 856),
}
PLAQUE_LEVEL = 0.75                     # 地名牌往「霜渡鎮」招牌的亮度靠近幾成（1＝一樣亮；只調亮、不調暗）


def move_title(im):
    """把「霜渡鎮」招牌往下移；空出來的上緣用招牌上方的背景往下拉長補上。"""
    x0, y0, x1, y1 = TITLE_SRC
    m = 4
    plaque = im.crop((x0 - m, y0 - m, x1 + m, y1 + m))
    sky = im.crop((x0 - m, 0, x1 + m, y0 - m)).resize((x1 - x0 + 2 * m, y0 + TITLE_DOWN + m), Image.LANCZOS)
    im.paste(sky, (x0 - m, 0))
    mask = Image.new("L", plaque.size, 0)
    ImageDraw.Draw(mask).rectangle((2, 2, plaque.width - 3, plaque.height - 3), fill=255)
    im.paste(plaque, (x0 - m, y0 - m + TITLE_DOWN), mask.filter(ImageFilter.GaussianBlur(1.5)))


def level_plaques(im, title_box, boxes):
    """地名牌往「霜渡鎮」招牌的亮度靠近 PLAQUE_LEVEL（看最亮那一成的像素，不受黑字影響）。"""
    a = np.asarray(im.convert("L"), dtype=np.float32)
    p90 = lambda b: np.percentile(a[b[1]:b[3], b[0]:b[2]], 90)
    title = p90(title_box)
    out = im.copy()
    for name, b in boxes.items():
        cur = p90(b)
        k = max(1.0, (cur + (title - cur) * PLAQUE_LEVEL) / max(1.0, cur))
        pad = 6
        box = (b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad)
        reg = ImageEnhance.Brightness(im.crop(box)).enhance(k)
        mask = Image.new("L", reg.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle((pad - 2, pad - 2, reg.width - pad + 1, reg.height - pad + 1), radius=4, fill=255)
        out.paste(reg, box[:2], mask.filter(ImageFilter.GaussianBlur(2.5)))
        print(f"  地名牌 {name}：亮度 ×{k:.2f}")
    return out



def build_map():
    im = Image.open(os.path.join(BG_DIR, "霜渡鎮map.png")).convert("RGB")
    for text, center in MAP_PLAQUES.items():
        map_plaque(im, text, center)
    move_title(im)
    sx, sy = CANVAS[0] / im.width, CANVAS[1] / im.height
    scale = lambda b, dy=0: (round(b[0] * sx), round((b[1] + dy) * sy), round(b[2] * sx), round((b[3] + dy) * sy))
    im = ImageOps.fit(im, CANVAS)
    im = ImageEnhance.Brightness(im).enhance(0.92)
    im = grain(im, 10)
    # 四角壓暗會把左上角的「霜渡鎮」招牌壓黑：招牌那一塊保留原本的亮度（邊緣羽化）
    tb = scale(TITLE_SRC, TITLE_DOWN)
    keep = Image.new("L", im.size, 0)
    ImageDraw.Draw(keep).rounded_rectangle((tb[0] - 2, tb[1] - 2, tb[2] + 2, tb[3] + 2), radius=4, fill=255)   # 只有招牌本身不壓暗
    keep = keep.filter(ImageFilter.GaussianBlur(2.5))
    im = Image.composite(im, vignette(im), keep)
    im = level_plaques(im, tb, {k: scale(b) for k, b in PLAQUE_SRC.items()})
    save_jpg(im, "town_map.jpg")     # 地圖不做魚眼，地名的位置才對得準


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
