# -*- coding: utf-8 -*-
"""情境試玩頁：開新遊戲後，右上角面板可以直接跳到某一段（渡口、最後的晚飯、後段雙人劇情、冷戰、偷聽……）。

    python tools/check/try.py          # 產生頁面，印出路徑，用瀏覽器打開
    python tools/check/try.py --auto   # 無頭自動跑完全部情境，台詞印出來（也存到 _out/try.txt）

新的情境加在 tools/check/scenes.js 的 SC 裡。
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import browser as B
sys.stdout.reconfigure(encoding="utf-8")

page = B.make_page("try", "scenes.js")
if "--auto" not in sys.argv:
    print(page)
    sys.exit()
lines = B.run(page, "auto", "try", 900000, timeout=600)
txt = [l[4:] if l.startswith("[T] ") else l for l in lines if l.startswith(("[T]", "[ERR]"))]
open(os.path.join(B.OUT, "try.txt"), "w", encoding="utf8").write("\n".join(txt))
print("\n".join(txt))
errs = [l for l in txt if l.startswith("[ERR]") or l.startswith("ERR")]
print(f"\n共 {len(txt)} 行，錯誤 {len(errs)}，" + ("跑完了" if any(l == "DONE" for l in txt) else "沒跑完！"))
