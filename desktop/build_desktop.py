# -*- coding: utf-8 -*-
"""《樓客》電腦版：把 game/ 打包成 Windows 單一 exe（Electron portable）。

    python desktop/build_desktop.py

步驟：
  1. 從 game/game.js 讀版本號（v0.9.10 → 0.9.10）
  2. 產生圖示 desktop/build/icon.ico（跟手機版一樣用 素材/icon.jpg 的啞姑）
  3. 把 game/ 複製到 desktop/app/（不含 assets/_debug）
  4. 第一次執行時 npm install（Electron、electron-builder，要連網）
  5. electron-builder 打包，輸出 desktop/dist/樓客_v0.9.10.exe

存檔在玩家電腦的 %APPDATA%\\LouKe（換新版 exe 存檔還在）。
"""
import os, re, sys, json, shutil, subprocess
from PIL import Image
sys.stdout.reconfigure(encoding="utf-8")

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
GAME = os.path.join(ROOT, "game")
APP = os.path.join(HERE, "app")
BUILD = os.path.join(HERE, "build")

ver = re.search(r'const VERSION = "v([\d.]+)"', open(os.path.join(GAME, "game.js"), encoding="utf8").read()).group(1)
print(f"版本 v{ver}")

# ---- 圖示 ----
os.makedirs(BUILD, exist_ok=True)
face = Image.open(os.path.join(ROOT, "素材", "icon.jpg")).convert("RGB")
w, h = face.size
face = face.crop((round(w * .146), round(h * .107), round(w * .967), round(h * .928))).resize((256, 256), Image.LANCZOS)
face.save(os.path.join(BUILD, "icon.ico"), sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])

# ---- 遊戲檔案 ----
if os.path.exists(APP): shutil.rmtree(APP)
shutil.copytree(GAME, APP, ignore=lambda d, names: ["_debug"] if os.path.basename(d) == "assets" else [])
print("已複製 game/ → desktop/app/")

# ---- package.json ----
pkg = {
    "name": "louke", "productName": "樓客", "version": ver, "description": "樓客",
    "author": "FLY", "main": "main.js", "private": True,
    "devDependencies": {"electron": "^33.0.0", "electron-builder": "^25.1.8"},
    "build": {
        "appId": "com.fly.louke", "productName": "樓客", "copyright": "© FLY",
        "directories": {"output": "dist", "buildResources": "build"},
        "files": ["main.js", "app/**/*", "build/icon.ico"],
        "asar": True, "compression": "maximum",
        "win": {"target": [{"target": "portable", "arch": ["x64"]}], "icon": "build/icon.ico"},
        "portable": {"artifactName": "樓客_v${version}.exe"}
    }
}
old = json.load(open(os.path.join(HERE, "package.json"), encoding="utf8")) if os.path.exists(os.path.join(HERE, "package.json")) else None
json.dump(pkg, open(os.path.join(HERE, "package.json"), "w", encoding="utf8"), ensure_ascii=False, indent=2)

def run(cmd):
    print("$ " + cmd)
    r = subprocess.run(cmd, cwd=HERE, shell=True)
    if r.returncode: sys.exit(r.returncode)

if not os.path.exists(os.path.join(HERE, "node_modules", "electron-builder")) or (old and old.get("devDependencies") != pkg["devDependencies"]):
    run("npm install --no-audit --no-fund")
out = os.path.join(HERE, "dist", f"樓客_v{ver}.exe")
if os.path.exists(out): os.remove(out)
run("npx electron-builder --win portable --x64 --publish never")
print(f"\n完成：{out}（{os.path.getsize(out) / 1048576:.0f} MB）")
