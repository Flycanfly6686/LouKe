# -*- coding: utf-8 -*-
"""無頭瀏覽器：產生測試頁、執行、收主控台輸出。Chrome 優先，沒有就用 Edge。
（Edge 有更新在等重開時，無頭模式會直接結束、什麼都不輸出：換 Chrome 或重開 Edge 就好）"""
import os, re, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GAME = os.path.join(ROOT, "game")
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "_out")
BROWSERS = [r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"]


def browser():
    for b in BROWSERS:
        if os.path.exists(b):
            return b
    raise SystemExit("找不到 Chrome 或 Edge")


def file_url(p):
    return "file:///" + p.replace("\\", "/")


def make_page(name, script):
    """把 game/index.html 複製一份（base 指回 game/），尾端載入測試腳本"""
    os.makedirs(OUT, exist_ok=True)
    s = open(os.path.join(GAME, "index.html"), encoding="utf8").read()
    s = s.replace("<head>", '<head>\n<base href="' + file_url(GAME) + '/">', 1)
    s = s.replace("</body>", '<script src="' + file_url(os.path.join(HERE, script)) + '"></script>\n</body>', 1)
    page = os.path.join(OUT, name + ".html")          # 檔名用英文：中文檔名有些瀏覽器無頭模式讀不到
    open(page, "w", encoding="utf8").write(s)
    return page


def run(page, hash_, profile, budget_ms, timeout=3000):
    """執行頁面，回傳主控台裡 console.log 的字串（只取 "[...] ..." 開頭的）"""
    url = file_url(page) + "#" + hash_
    try:
        r = subprocess.run([browser(), "--headless", "--disable-gpu", "--enable-logging=stderr", "--v=0", "--allow-file-access-from-files",
                            "--mute-audio", "--autoplay-policy=no-user-gesture-required", "--no-first-run",
                            "--user-data-dir=" + os.path.join(OUT, "profiles", str(profile)),
                            "--virtual-time-budget=" + str(budget_ms), "--dump-dom", url], capture_output=True, timeout=timeout)
        err = r.stderr.decode("utf8", "replace")
    except subprocess.TimeoutExpired as e:
        err = (e.stderr or b"").decode("utf8", "replace") + '\n"[STUCK] 逾時"'
    return [m.replace('\\"', '"') for m in re.findall(r'"(\[[A-Z]+\] (?:[^"\\]|\\.)*)"', err)]
