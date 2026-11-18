"""單一角色的盤查測試圖：去背、街景合成、真偽對照、門窗事件。

    python make_char.py char_mother        # 處理單一角色
    python make_char.py                    # 處理 AI底圖/ 下所有 char_* 資料夾

輸入：測試用圖片/AI底圖/<角色>/<角色>_real、<角色>_fake（.jpg 或 .png）
輸出：測試用圖片/AI底圖/<角色>/cut/       去背立繪（遊戲素材）
      測試用圖片/風格測試/AI/<角色>/       套濾鏡測試圖
"""
import os, sys
from PIL import ImageOps
from PIL import Image
from make_tests import load, cutout, street_scene, door_scene, side_by_side, SRC, char_dir
from make_hands import find_image
from style_filter import process

HERE = os.path.dirname(os.path.abspath(__file__))
TEST_ROOT = os.path.join(HERE, "..", "測試用圖片", "風格測試", "AI")

# 需要水平翻轉的角色（例如老周：讓痣落在左頰，對應路引）
FLIP = {"char_zhou"}


def run(char):
    src_dir = char_dir(char)
    cut_dir = os.path.join(src_dir, "cut")
    out_dir = os.path.join(TEST_ROOT, char)
    os.makedirs(cut_dir, exist_ok=True)
    os.makedirs(out_dir, exist_ok=True)

    def get(kind):
        img = Image.open(find_image(src_dir, f"{char}_{kind}")).convert("RGB")
        return cutout(ImageOps.mirror(img) if char in FLIP else img)

    real, fake = get("real"), get("fake")
    real.save(os.path.join(cut_dir, f"{char}_real.png"))
    fake.save(os.path.join(cut_dir, f"{char}_fake.png"))

    bg_night = load("background/background 2.jpg")
    r = process(street_scene(bg_night, real), "青")
    f = process(street_scene(bg_night, fake), "青")
    r.save(os.path.join(out_dir, "1_盤查_真_青.png"))
    f.save(os.path.join(out_dir, "2_盤查_偽_青.png"))
    side_by_side(r, f).save(os.path.join(out_dir, "3_找不同_真左偽右.png"))
    process(door_scene(bg_night, fake), "血").save(os.path.join(out_dir, "4_事件_門窗_偽_血.png"))
    print("ok", char)


if __name__ == "__main__":
    roots = [SRC, os.path.join(SRC, "NPC")]
    chars = sys.argv[1:] or sorted({
        d for r in roots if os.path.isdir(r) for d in os.listdir(r)
        if d.startswith("char_") and any(os.path.exists(os.path.join(char_dir(d), f"{d}_real{e}")) for e in (".jpg", ".jpeg", ".png", ".webp"))
    })
    for c in chars:
        run(c)
