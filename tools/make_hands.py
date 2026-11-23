"""把一張「多隻手」的素材表拆成單手、去背、鏡像成雙手。

    python make_hands.py [角色資料夾名稱]      # 預設 char_zhou

輸入：測試用圖片/AI底圖/<角色>/<角色>_finger.jpg（或 .png）
      素材表上的手按「上排左→右、下排左→右」的順序對應 LABELS
輸出：測試用圖片/AI底圖/<角色>/hands/
      <角色>_hand_<編號>_<特徵>.png        單手（去背）
      <角色>_hands_<編號>_<特徵>.png       雙手（去背，1280x720）
      測試用圖片/風格測試/AI/<角色>/hands/   套濾鏡的特寫測試圖＋總覽
"""
import os, sys, json
import numpy as np
from PIL import Image, ImageOps, ImageFilter
from scipy import ndimage
from style_filter import process
from make_tests import char_dir

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "測試用圖片")

LABELS = ["多一節指節", "六根手指", "指甲發黑", "手指過長", "指縫縫線", "正常"]
CANVAS = (1280, 720)


def find_image(folder, stem):
    """依序找 .jpg / .jpeg / .png / .webp。"""
    for ext in (".jpg", ".jpeg", ".png", ".webp"):
        p = os.path.join(folder, stem + ext)
        if os.path.exists(p):
            return p
    raise FileNotFoundError(f"找不到 {stem}.jpg/.png（在 {folder}）")


def extract_hands(sheet, n=len(LABELS), white=225, open_px=9):
    a = np.asarray(sheet.convert("RGB")).astype(np.int16)
    ink = a.min(axis=2) < white                      # 非白色＝有內容
    # 開運算：去掉細筆畫（文字），只留下大塊的手
    core = ndimage.binary_opening(ink, structure=np.ones((open_px, open_px)))
    lab, num = ndimage.label(core)
    sizes = ndimage.sum(core, lab, range(1, num + 1))
    keep = np.argsort(sizes)[::-1][:n] + 1
    h = a.shape[0]
    items = []
    for k in keep:
        comp = lab == k
        # 重建：在原始筆觸範圍內往外長回輪廓線，但不會長到文字（文字與手不相連）
        grown = comp
        for _ in range(12):
            grown = ndimage.binary_dilation(grown) & ink
        grown = ndimage.binary_fill_holes(grown)
        ys, xs = np.nonzero(grown)
        cy, cx = ys.mean(), xs.mean()
        items.append((int(cy > h / 2), cx, grown))
    items.sort(key=lambda t: (t[0], t[1]))           # 上排→下排，左→右
    hands = []
    for _, _, m in items:
        alpha = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
        rgba = sheet.convert("RGBA")
        rgba.putalpha(alpha)
        hands.append(rgba.crop(alpha.getbbox()))
    return hands


def make_pair(hand, thumb="L", gap=90, scale=1.0):
    """把單手與它的鏡像組成雙手，兩手底部對齊畫面下緣。
    thumb：素材表上這隻手的拇指在哪一邊（"L" 或 "R"）。"""
    W, H = CANVAS
    if scale != 1.0:
        hand = hand.resize((int(hand.width * scale), int(hand.height * scale)), Image.LANCZOS)
    # 統一成「拇指朝內」：拇指在右的手放左邊，拇指在左的手放右邊
    if thumb == "R":
        left, right = hand, ImageOps.mirror(hand)
    else:
        left, right = ImageOps.mirror(hand), hand
    out = Image.new("RGBA", CANVAS, (0, 0, 0, 0))
    y = H - hand.height
    out.alpha_composite(left, (W // 2 - gap // 2 - left.width, max(y, 0)))
    out.alpha_composite(right, (W // 2 + gap // 2, max(y, 0)))
    return out


HAND_BG = "陰鬱青綠裂石地面.png"   # 檢查手部畫面的專用背景


def closeup_bg(char_dir):
    """特寫背景：優先用專用石板地面；沒有的話退回模糊街景。"""
    p = os.path.join(ROOT, "AI底圖", "background", HAND_BG)
    if os.path.exists(p):
        bg = ImageOps.fit(Image.open(p).convert("RGB"), CANVAS)
        bg = bg.filter(ImageFilter.GaussianBlur(1.2))       # 微糊，降低石紋對手的干擾
        return Image.eval(bg, lambda v: int(v * 0.55))     # 壓暗，讓手成為畫面最亮的主體
    bg = Image.open(os.path.join(ROOT, "AI底圖", "background", "background 2.jpg")).convert("RGB")
    bg = ImageOps.fit(bg, CANVAS, centering=(0.5, 0.7)).filter(ImageFilter.GaussianBlur(10))
    bg = ImageOps.autocontrast(bg, cutoff=1)
    return Image.eval(bg, lambda v: int(v * 0.3))


def main():
    char = sys.argv[1] if len(sys.argv) > 1 else "char_zhou"
    src_dir = char_dir(char)
    out_dir = os.path.join(src_dir, "hands")
    test_dir = os.path.join(ROOT, "風格測試", "AI", char, "hands")  # 依角色分資料夾，避免互相覆蓋
    os.makedirs(out_dir, exist_ok=True)
    os.makedirs(test_dir, exist_ok=True)

    sheet = Image.open(find_image(src_dir, f"{char}_finger"))
    # <角色>_hands.json（可省略）：
    #   thumb：每隻手的拇指方向，預設全部在左
    #   white：亮度高於這個值就當成白底（預設 225）；膚色很淺、手被切掉一半時調高，例如 245
    cfg_path = os.path.join(src_dir, f"{char}_hands.json")
    cfg = {}
    if os.path.exists(cfg_path):
        with open(cfg_path, encoding="utf-8") as f:
            cfg = json.load(f)
    hands = extract_hands(sheet, white=cfg.get("white", 225))
    thumb_sides = cfg.get("thumb", ["L"] * len(hands))
    # 所有手用同一個縮放比例，保留「手指過長」等相對大小差異
    scale = (CANVAS[1] * 0.80) / max(h.height for h in hands)  # 特寫尺寸；留邊給魚眼變形，避免指尖被切掉
    bg = closeup_bg(char)
    thumbs = []
    for i, (hand, label, side) in enumerate(zip(hands, LABELS, thumb_sides), 1):
        hand.save(os.path.join(out_dir, f"{char}_hand_{i}_{label}.png"))
        pair = make_pair(hand, thumb=side, scale=scale)
        pair.save(os.path.join(out_dir, f"{char}_hands_{i}_{label}.png"))
        scene = bg.convert("RGBA")
        scene.alpha_composite(pair)
        styled = process(scene, "青")
        styled.save(os.path.join(test_dir, f"{i}_{label}_青.png"))
        thumbs.append(styled)
        print("ok", i, label, hand.size)

    # 總覽表 3x2
    tw, th = 640, 360
    sheet_out = Image.new("RGB", (tw * 3, th * 2), (0, 0, 0))
    for i, t in enumerate(thumbs):
        sheet_out.paste(t.resize((tw, th), Image.LANCZOS), ((i % 3) * tw, (i // 3) * th))
    sheet_out.save(os.path.join(test_dir, "0_總覽.png"))


if __name__ == "__main__":
    main()
