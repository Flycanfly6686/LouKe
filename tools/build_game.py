"""產生網頁測試版需要的所有素材到 game/assets/，並輸出 data.js。

    python build_game.py            # 全部重建
    python build_game.py --debug    # 另存標出眼睛位置的檢查圖到 game/assets/_debug/
    python build_game.py --only=passer_m,passer_f   # 只重建指定角色（其他圖片不動，合併進 data.js）

有正式立繪的角色：
    素材/<資料夾>/<資料夾>_real、_fake（.jpg/.png）
    素材/<資料夾>/hands/<資料夾>_hands_<1-6>_*.png（先跑 make_hands.py）
    並在下方 CHARS 填上眼睛座標
還沒有立繪的角色：自動用 placeholders.py 畫的剪影代替。
"""
import os, sys, json, glob, random
from PIL import ImageEnhance, Image, ImageOps, ImageDraw, ImageFilter
from make_tests import load, cutout, street_scene, door_scene, place, light, SRC, char_dir
from make_hands import find_image, closeup_bg, CANVAS
from style_filter import process, duotone, PALETTES, grain, scanlines, fisheye, vignette
from demo_features import fisheye_point
import placeholders

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.join(HERE, "..", "game")
OUT = os.path.join(GAME, "assets")
BG_DIR = os.path.join(SRC, "background")

# id → 資料夾、是否水平翻轉、眼睛座標（原圖、翻轉前）、剪影樣式、手部借用哪個角色、會不會來叩門
CHARS = {
    "zhou":   {"dir": "char_zhou",   "flip": True,  "eyes": [(668, 197), (727, 197)], "ph": "cap",     "hands": "zhou"},
    "liu":    {"dir": "char_liu",    "flip": False, "eyes": [(655, 146), (713, 146)], "ph": "wrap",    "hands": "liu"},
    "mother": {"dir": "char_mother", "flip": False, "eyes": [(644, 150), (712, 151)], "ph": "plain_f", "hands": "generic_a"},
    "su":     {"dir": "char_su",     "flip": False, "eyes": [(655, 171), (714, 171)], "ph": "pipa",  "hands": "generic_a"},
    "doctor": {"dir": "char_doctor", "flip": False, "eyes": [(655, 150), (713, 150)], "ph": "wrap",  "hands": "doctor"},
    "shen":   {"dir": "char_shen",   "flip": False, "eyes": [(655, 183), (716, 183)], "ph": "sword", "hands": "shen"},
    "han":    {"dir": "char_han",    "flip": False, "eyes": [(352, 213), (440, 213)], "ph": "cap",   "hands": "han"},
    "yun":    {"dir": "char_yun",    "flip": False, "eyes": [(669, 168), (712, 168)], "ph": "dao",   "hands": "yun"},
    "qian":   {"dir": "char_qian",   "flip": False, "eyes": [(667, 188), (710, 188)], "ph": "plain_f", "hands": "qian"},
    "gu":     {"dir": "char_gu",     "flip": False, "eyes": [(688, 214), (750, 220)], "ph": "wrap",    "hands": "gu"},
    "chen":   {"dir": "char_chen",   "flip": False, "eyes": [(658, 169), (718, 169)], "ph": "plain",   "hands": "chen"},
    "he":     {"dir": "char_he",     "flip": False, "eyes": [(641, 169), (726, 169)], "ph": "stout",   "hands": "he"},
    "ye":     {"dir": "char_ye",     "flip": False, "eyes": [(653, 175), (728, 175)], "ph": "plain_f", "hands": "generic_a"},
    "tou":    {"dir": "char_tou",    "flip": False, "eyes": [(650, 205), (730, 205)], "ph": "boy",     "hands": "tou"},
    # 夥計：不叩門，一開始就在樓裡（也做眼睛和手，噩夢與真相簿會用到）
    "afu":    {"dir": "char_afu",    "flip": False, "eyes": [(653, 180), (723, 180)], "ph": "boy",     "hands": "afu"},
    "qin":    {"dir": "char_qin",    "flip": False, "eyes": [(668, 173), (733, 173)], "ph": "stout",   "hands": "qin"},
    "yagu":   {"dir": "char_yagu",   "flip": False, "eyes": [(653, 180), (720, 180)], "ph": "plain_f", "hands": "generic_a"},
    # v0.8.5 王嫂（梁長生的女兒）：手部還沒切好時先借秀娘的手
    # collar：另外產生一張「水平翻轉的真人版」叩門圖（衣襟變成左衽＝壽衣），給畫皮王嫂用
    "wang":   {"dir": "char_wang",   "flip": False, "eyes": [(658, 175), (717, 175)], "ph": "plain_f", "hands": "generic_a", "hands_fallback": "mother", "collar": True},
    # v0.8.4 過客：路人臉，男女各一套，名字由遊戲隨機產生、重複使用
    # 還沒有立繪時用剪影；手部還沒切好時，先借用 hands_fallback 的手
    "passer_m": {"dir": "char_passer_m", "flip": False, "eyes": [(663, 184), (717, 184)], "ph": "plain",   "hands": "passer_m", "hands_fallback": "chen"},
    "passer_f": {"dir": "char_passer_f", "flip": False, "eyes": [(664, 176), (716, 176)], "ph": "plain_f", "hands": "generic_a", "hands_fallback": "mother"},
    "passer_fy": {"dir": "char_passer_fy", "flip": False, "eyes": [(659, 182), (720, 182)], "ph": "plain_f", "hands": "generic_a", "hands_fallback": "mother"},   # 年輕的女過客
}

# 白天地圖的地點背景：檔名 → 來源（素材/background/ 的檔名；或從現有圖裁切的暫代）
# 不屬於任何角色的通用手部套組（素材/NPC/<資料夾>/<資料夾>_finger.jpg，先跑 make_hands.py <資料夾>）
HAND_SETS = {
    "generic_a": "char_generic_a",   # 纖細的手：秀娘、葉姑娘、啞姑、王嫂、女過客、年輕女過客、蘇姑娘
}
HAND1_KEEP = {"chen"}   # story.js handTalk.marks 裡 img: 1 的角色（陳小六天生的歪指節）
def hand_dir(set_id):
    return CHARS[set_id]["dir"] if set_id in CHARS else HAND_SETS[set_id]

LOCATIONS = {
    "hall":     {"src": "客棧_大廳.png"},
    "kitchen":  {"src": "客棧_廚房.png"},
    "counter":  {"src": "櫃台.jpg",  "fallback": ("客棧_大廳.png", (1040, 300, 1672, 655))},
    "corridor": {"src": "二樓走廊.jpg", "fallback": ("客棧_大廳.png", (560, 150, 1110, 460))},
    "yard":     {"src": "後院.jpg",  "fallback": ("background 1.jpg", None)},
    "woodshed": {"src": "柴房.jpg",  "fallback": ("客棧_廚房.png", (0, 430, 640, 790))},
    "room1":    {"src": "客房_1.png"},
    "room2":    {"src": "客房_2.png"},
    "room3":    {"src": "客房_3.png"},
}

PLACE_H, PLACE_CX, PLACE_BOTTOM = 0.92, 0.5, 1.0


def eyes_in_scene(src_w, eyes_src, flip, cut_offset, cut_size):
    """原圖座標 → 翻轉 → 去背裁切 → 縮放擺放 → 魚眼後的畫面座標。"""
    W, H = CANVAS
    cw, ch = cut_size
    s = H * PLACE_H / ch
    pw, ph = int(cw * s), int(ch * s)
    px, py = int(W * PLACE_CX - pw / 2), int(H * PLACE_BOTTOM - ph)
    out = []
    for x, y in eyes_src:
        if flip:
            x = src_w - 1 - x
        sx = px + (x - cut_offset[0]) * pw / cw
        sy = py + (y - cut_offset[1]) * ph / ch
        fx, fy = fisheye_point(sx, sy, W, H)
        out.append([round(fx, 1), round(fy, 1)])
    return out


def save_jpg(img, name, q=84):
    img.convert("RGB").save(os.path.join(OUT, name), quality=q, optimize=True)


def interior_fx(im):
    return vignette(fisheye(scanlines(grain(im, 14))))


def figure_png(cut, cid, height=520, palette="青"):
    """白天地圖用的立繪：雙色調＋顆粒，保留透明背景。偽人版用血色。"""
    s = height / cut.height
    im = cut.resize((max(1, int(cut.width * s)), height), Image.LANCZOS)
    alpha = im.split()[3]
    rgb = Image.new("RGB", im.size, (255, 255, 255))
    rgb.paste(im, mask=alpha)
    toned = grain(duotone(rgb, PALETTES[palette]), 16).convert("RGBA")
    toned.putalpha(alpha)
    toned.save(os.path.join(OUT, f"fig_{cid}.png"), optimize=True)


def figure_color_png(cut, cid, height=520):
    """圖鑑用的彩色立繪（秘密解鎖後才顯示）：保留原圖顏色，只稍微壓低彩度、加一點顆粒，跟暗色介面搭得起來。"""
    s = height / cut.height
    im = cut.resize((max(1, int(cut.width * s)), height), Image.LANCZOS)
    alpha = im.split()[3]
    rgb = Image.new("RGB", im.size, (255, 255, 255))
    rgb.paste(im, mask=alpha)
    rgb = ImageEnhance.Color(rgb).enhance(0.85)
    out = grain(rgb, 8).convert("RGBA")
    out.putalpha(alpha)
    out.save(os.path.join(OUT, f"fig_{cid}_color.png"), optimize=True)


def build_color_figures(ids=None):
    """只產生圖鑑的彩色立繪（不動其他圖）：python tools/build_game.py --color-figs[=zhou,liu]"""
    for cid, cfg in CHARS.items():
        if cid.startswith("passer_") or (ids and cid not in ids):
            continue
        raw_real, raw_fake, has_art, eyes_src = load_char(cid, cfg)
        if not has_art:
            continue
        prep = (lambda im: ImageOps.mirror(im)) if cfg["flip"] else (lambda im: im)
        figure_color_png(cutout(prep(raw_real)), cid)
        print("ok 彩色立繪", cid)


def paper_texture():
    w, h = 900, 1200
    random.seed(11)
    img = Image.new("RGB", (w, h), (214, 199, 162))
    px = img.load()
    for _ in range(w * h // 5):
        x, y = random.randrange(w), random.randrange(h)
        d = random.randint(-16, 16)
        r, g, b = px[x, y]
        px[x, y] = (r + d, g + d, b + d)
    img = img.filter(ImageFilter.GaussianBlur(1.1))
    stain = Image.new("L", (w, h), 0)
    sd = ImageDraw.Draw(stain)
    for _ in range(14):
        x, y, r = random.randrange(w), random.randrange(h), random.randint(60, 220)
        sd.ellipse([x - r, y - r, x + r, y + r], fill=random.randint(20, 55))
    stain = stain.filter(ImageFilter.GaussianBlur(50))
    img = Image.composite(Image.new("RGB", (w, h), (150, 118, 76)), img, stain)
    save_jpg(img, "paper.jpg", 82)


def load_char(cid, cfg):
    """回傳 (原圖real, 原圖fake, 是否有正式立繪, 眼睛原圖座標)。"""
    d = char_dir(cfg["dir"])
    try:
        real = Image.open(find_image(d, f"{cfg['dir']}_real")).convert("RGB")
        fake = Image.open(find_image(d, f"{cfg['dir']}_fake")).convert("RGB")
        if not cfg["eyes"]:
            print(f"⚠ {cid} 有正式立繪但還沒設定眼睛座標，眼睛特效會對不準。請在 build_game.py 的 CHARS 補上 eyes。")
            eyes = [(real.width // 2 - 30, int(real.height * 0.2)), (real.width // 2 + 30, int(real.height * 0.2))]
        else:
            eyes = cfg["eyes"]
        return real, fake, True, eyes
    except FileNotFoundError:
        return placeholders.draw(cfg["ph"]), placeholders.draw(cfg["ph"], fake=True), False, placeholders.EYES


def build_hands(set_id):
    hd = hand_dir(set_id)
    d = char_dir(hd)
    files = sorted(glob.glob(os.path.join(d, "hands", f"{hd}_hands_*.png")))
    if len(files) != 6:
        raise SystemExit(f"{hd} 的雙手素材不是 6 張，請先跑 make_hands.py {hd}")
    bg = closeup_bg(d)
    for k, hf in enumerate(files, 1):
        scene = bg.convert("RGBA")
        scene.alpha_composite(Image.open(hf).convert("RGBA"))
        if k == 1 and set_id not in HAND1_KEEP:
            continue   # 「多一節指節」破綻已拿掉，只有天生痕跡用到 1 號圖的角色才產生
        save_jpg(process(scene, "青"), f"hands_{set_id}_{k}.jpg")


def build_locations():
    for loc, cfg in LOCATIONS.items():
        p = os.path.join(BG_DIR, cfg["src"])
        placeholder = False
        if os.path.exists(p):
            im = Image.open(p).convert("RGB")
        else:
            src, box = cfg["fallback"]
            im = Image.open(os.path.join(BG_DIR, src)).convert("RGB")
            if box:
                im = im.crop(box)
            else:
                im = duotone(im, PALETTES["青"])
            im = Image.eval(im, lambda v: int(v * 0.8))
            placeholder = True
        save_jpg(interior_fx(ImageOps.fit(im, CANVAS)), f"loc_{loc}.jpg")
        yield loc, placeholder


def hands_ready(set_id):
    hd = hand_dir(set_id)
    return len(glob.glob(os.path.join(char_dir(hd), "hands", f"{hd}_hands_*.png"))) == 6


def build_only(ids):
    """只重建指定角色，合併進現有的 data.js（避免整批圖片被重新壓縮）。"""
    path = os.path.join(OUT, "data.js")
    txt = open(path, encoding="utf-8").read()
    data = json.loads(txt[txt.index("{"):txt.rindex("}") + 1])
    bg_night = load("background/background 2.jpg")
    for cid in ids:
        cfg = CHARS[cid]
        raw_real, raw_fake, has_art, eyes_src = load_char(cid, cfg)
        prep = (lambda im: ImageOps.mirror(im)) if (cfg["flip"] and has_art) else (lambda im: im)
        real, fake = cutout(prep(raw_real)), cutout(prep(raw_fake))
        figure_png(real, cid)
        figure_png(fake, f"{cid}_fake", palette="血")
        if has_art:
            figure_color_png(real, cid)
        eyes = eyes_in_scene(raw_real.width, eyes_src, cfg["flip"] and has_art, real.info["offset"], real.size)
        save_jpg(process(street_scene(bg_night, real), "青"), f"street_{cid}_real.jpg")
        # 畫皮版門口圖不再產生：遊戲在門口不分真假都顯示真人圖
        save_jpg(process(door_scene(bg_night, fake), "血"), f"event_{cid}.jpg")
        if cfg.get("collar") and has_art:
            save_jpg(process(street_scene(bg_night, cutout(ImageOps.mirror(raw_real))), "青"), f"street_{cid}_collar.jpg")
        hands = cfg["hands"]
        if hands_ready(hands):
            build_hands(hands)
        else:
            hands = cfg.get("hands_fallback", hands)
        data["chars"][cid] = {"art": has_art, "eyes": eyes, "hands": hands}
        print("ok", cid, "正式立繪" if has_art else "剪影暫代", "手：" + hands)
    with open(path, "w", encoding="utf-8") as f:
        f.write("// 由 tools/build_game.py 自動產生，請勿手動修改\n")
        f.write("window.ASSET_DATA = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n")
    print("done（只重建：" + "、".join(ids) + "）")


def main(debug=False):
    os.makedirs(OUT, exist_ok=True)
    if debug:
        os.makedirs(os.path.join(OUT, "_debug"), exist_ok=True)
    random.seed(5)
    bg_night = load("background/background 2.jpg")
    data = {"chars": {}, "locations": {}}

    hand_sets = set()
    for cid, cfg in CHARS.items():
        raw_real, raw_fake, has_art, eyes_src = load_char(cid, cfg)
        if cid.startswith("passer_"):
            continue                                  # 過客用 --only 另外建
        if not has_art and "--placeholders" not in sys.argv:
            print("略過（還沒有立繪）", cid)      # 沒有立繪的角色先不放進遊戲
            continue
        prep = (lambda im: ImageOps.mirror(im)) if (cfg["flip"] and has_art) else (lambda im: im)
        real, fake = cutout(prep(raw_real)), cutout(prep(raw_fake))
        figure_png(real, cid)
        figure_png(fake, f"{cid}_fake", palette="血")        # 人物一覽、真相簿：現形的畫皮
        if has_art:
            figure_color_png(real, cid)                   # 圖鑑：秘密解鎖後的彩色立繪
        entry = {"art": has_art}
        if not cfg.get("staff"):
            flip = cfg["flip"] and has_art
            eyes = eyes_in_scene(raw_real.width, eyes_src, flip, real.info["offset"], real.size)
            street_real = process(street_scene(bg_night, real), "青")
            save_jpg(street_real, f"street_{cid}_real.jpg")
            # 畫皮版門口圖不再產生：遊戲在門口不分真假都顯示真人圖
            save_jpg(process(door_scene(bg_night, fake), "血"), f"event_{cid}.jpg")
            if cfg.get("collar") and has_art:
                save_jpg(process(street_scene(bg_night, cutout(ImageOps.mirror(raw_real))), "青"), f"street_{cid}_collar.jpg")
            hands = cfg["hands"] if hands_ready(cfg["hands"]) else cfg.get("hands_fallback", cfg["hands"])
            entry.update(eyes=eyes, hands=hands)
            hand_sets.add(hands)
            if debug:
                dbg = street_real.copy()
                dr = ImageDraw.Draw(dbg)
                for x, y in eyes:
                    dr.ellipse([x - 6, y - 6, x + 6, y + 6], outline=(255, 0, 0), width=2)
                dbg.save(os.path.join(OUT, "_debug", f"eyes_{cid}.jpg"))
        data["chars"][cid] = entry
        print("ok", cid, "正式立繪" if has_art else "剪影暫代")

    for s in sorted(hand_sets):
        build_hands(s)
        print("ok hands", s)

    for loc, ph in build_locations():
        data["locations"][loc] = {"placeholder": ph}
        print("ok loc", loc, "暫代" if ph else "")

    # 舊流程沿用的背景名稱
    for loc, name in (("hall", "hall.jpg"), ("kitchen", "kitchen.jpg")):
        Image.open(os.path.join(OUT, f"loc_{loc}.jpg")).save(os.path.join(OUT, name), quality=84)

    zhou_cfg = CHARS["zhou"]
    fz = load_char("zhou", zhou_cfg)[1]
    fake_zhou = cutout(ImageOps.mirror(fz))
    tb, _ = place(ImageOps.fit(bg_night, CANVAS), fake_zhou, 1.1, 0.27, 1.1)
    tb = light(tb, 1280 * 0.27, 200, 380, 0.7)
    save_jpg(process(tb, "青", title="樓客", title_pos=(900, 90), title_size=240), "title.jpg")
    save_jpg(process(street_scene(bg_night, Image.new("RGBA", (1, 1), (0, 0, 0, 0))), "青"), "street_empty.jpg")
    paper_texture()

    with open(os.path.join(OUT, "data.js"), "w", encoding="utf-8") as f:
        f.write("// 由 tools/build_game.py 自動產生，請勿手動修改\n")
        f.write("window.ASSET_DATA = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n")
    print("done")


if __name__ == "__main__":
    only = [a.split("=", 1)[1] for a in sys.argv if a.startswith("--only=")]
    color = [a for a in sys.argv if a.startswith("--color-figs")]
    if color:
        build_color_figures([x for x in color[0].split("=", 1)[1].split(",") if x] if "=" in color[0] else None)
    elif only:
        build_only([x for x in only[0].split(",") if x])
    else:
        main(debug="--debug" in sys.argv)
