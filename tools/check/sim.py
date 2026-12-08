# -*- coding: utf-8 -*-
"""整局模擬：讓機器人（sim_bot.js）在無頭瀏覽器裡玩很多局，統計結局、抓錯誤和卡住。

    python tools/check/sim.py              # 主線、戀愛各 20 局
    python tools/check/sim.py 50 A,B,C     # 每種策略 50 局
    python tools/check/sim.py 10 A,B old   # 第 3、7 天改讀「拿掉新欄位的舊存檔」再繼續玩，測讀檔相容
    環境變數 PAR=8 可以改同時開幾個瀏覽器

改版後跑一次：[ERR]（程式錯誤）、[STUCK]（卡住）、[E]（台詞錯誤）應該是 0；[W] 是台詞可疑的地方，要逐條看。
"""
import os, sys, json, re, queue, collections
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import browser as B
sys.stdout.reconfigure(encoding="utf-8")

N = int(sys.argv[1]) if len(sys.argv) > 1 else 20
STRATS = (sys.argv[2] if len(sys.argv) > 2 else "A,B").split(",")
MODE = sys.argv[3] if len(sys.argv) > 3 else "12"
PAR = int(os.environ.get("PAR", "8"))
NAMES = {"A": "主線", "B": "戀愛", "C": "混亂"}
page = B.make_page("sim", "sim_bot.js")
prof = queue.Queue()
for i in range(PAR): prof.put(i)


def one(job):
    strat, k = job
    p = prof.get()
    try:
        lines = B.run(page, f"sim_{strat}_1_{MODE}", "sim%d" % p, 1500000)
    finally:
        prof.put(p)
    res = next((json.loads(l[6:].replace("'", '"')) for l in lines if l.startswith("[SIM] {")), None)
    last = [l for l in lines if l.startswith("[SIM] P ")]
    return strat, k, res, lines, (last[-1][8:] if last else "-")


rows, problems, unfinished, allq = [], collections.Counter(), [], []
jobs = [(s, k) for s in STRATS for k in range(N)]
with ThreadPoolExecutor(PAR) as ex:
    for strat, k, res, lines, last in ex.map(one, jobs):
        if res: rows.append(res)
        else: unfinished.append(f"{strat}{k}（停在第 {last}）")
        for l in lines:
            if l.startswith(("[ERR]", "[STUCK]", "[E]", "[W]")):
                problems[re.sub(r"\| N\d+.*?\|", "|", l)[:160]] += 1
            if l.startswith(("[ERR]", "[STUCK]", "[E]", "[W]", "[I]")): allq.append(f"{strat}{k} {l}")
        print(f"\r{len(rows) + len(unfinished)}/{len(jobs)}", end="", flush=True)
print()

BAD = {"屠樓", "失心", "查封", "焚樓", "情殺", "一拍兩散"}
for strat in STRATS:
    rs = [r for r in rows if r["strat"] == strat]
    if not rs: continue
    n = len(rs)
    ends = collections.Counter(r["end"] or "（卡住）" for r in rs).most_common()
    print(f"\n== 策略 {strat}（{NAMES.get(strat, strat)}）{n} 局")
    print(f"  撐到第 12 夜 {sum(r['night'] >= 12 for r in rs) / n:.0%}　平均活著的主要角色 {sum(r['alive'] for r in rs) / n:.1f}　平均銅錢 {sum(r['coins'] for r in rs) / n:.0f}")
    print("  真相層數 " + "  ".join(f"{k} 層 {v / n:.0%}" for k, v in sorted(collections.Counter(r['layer'] for r in rs).items())))
    if strat == "B":
        print("  戀人數 " + "  ".join(f"{k} 位 {v / n:.0%}" for k, v in sorted(collections.Counter(r['lovers'] for r in rs).items()))
              + f"　召集後宮 {sum(r['pact'] for r in rs) / n:.0%}")
    print("  結局 " + "、".join(f"{k} {v / n:.0%}" for k, v in ends))

print("\n== 問題")
if not problems and not unfinished: print("  沒有")
for k, v in problems.most_common(30): print(f"  ×{v} {k}")
if unfinished: print("  沒跑完：" + "、".join(unfinished))
open(os.path.join(B.OUT, "sim_issues.txt"), "w", encoding="utf8").write("\n".join(allq))
print(f"  （全部 {len(allq)} 筆，含 [I] 參考訊息，存在 tools/check/_out/sim_issues.txt）")
