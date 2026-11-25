"""
樓客 手機版發佈：打包後推到測試用的公開 repo（GitHub Pages）。

  python mobile/deploy.py

・先跑 build_mobile.py 產生 mobile/dist/
・dist/ 裡放一個 .nojekyll（GitHub Pages 原樣提供檔案，不做轉換）
・用一個臨時的 git 倉庫，強制推到 PAGES_REPO 的 main（只放打包結果，不留歷史）
原本的私人 repo 不受影響。
"""
import os, subprocess, sys, datetime

PAGES_REPO = "https://github.com/Flycanfly6686/LouKe_mobile.git"
HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(HERE, "dist")

def run(*a, **k):
    print("$", " ".join(a))
    subprocess.run(a, check=True, **k)

run(sys.executable, os.path.join(HERE, "build_mobile.py"))
open(os.path.join(DIST, ".nojekyll"), "w").close()

g = lambda *a: run("git", *a, cwd=DIST)
g("init", "-q", "-b", "main")
g("add", "-A")
stamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
g("-c", "user.name=LouKe deploy", "-c", "user.email=deploy@localhost", "commit", "-q", "-m", f"手機版 {stamp}")
g("push", "-f", PAGES_REPO, "main")
print("\n完成。開啟 GitHub Pages 後的網址：https://flycanfly6686.github.io/LouKe_mobile/")
