# -*- coding: utf-8 -*-
"""台詞文字檢查：掃 game/story.js、game/game.js 裡含中文的字串，列出機械性的問題。

    python tools/check/text_lint.py

檢查：簡體字（常見字對照表）、半形標點夾在中文裡、重複或相衝的標點、引號括號不成對、
中文之間的空白、刪節號寫法、{x} 佔位符的種類。結果印出來，也存到 _out/text_lint.txt。
"""
import os, re, sys, collections
sys.stdout.reconfigure(encoding="utf-8")
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))

# 常見的「只有簡體才會出現」的字（不含繁簡同形、或繁體也常用的字）
SIMP = set("这说们个来时后会对为过还没让边见点头门问间听东车马鸟鱼钱银铁话认识记讲语请谁该现发开关长张当实样几两应学体气无么与从处难声买卖灯烧热爱乐亲双战杀尸画医药归楼盖错误饭馆汤鸡猪兴奋忆梦惊吓脸颜罗刘陈韩苏顾叶云钟齐纪绝统织纸线红绿蓝细终经给结绳网罚贵贴贼赏赌赢输轻较辆辈运进远连这适选递遗邻郑闪闭闹阁阴阵陆隐雾静顶顺须领颈风飞饿馒骂骗鬓鲜鸭黄龙龟")
CJK = r"[㐀-鿿]"

def strings(path):
    """回傳 (行號, 字串內容)：簡單掃描 JS 的 "…"、'…'、`…` 字串，略過註解"""
    s = open(path, encoding="utf8").read()
    i, n, line, out = 0, len(s), 1, []
    while i < n:
        c = s[i]
        if c == "\n": line += 1; i += 1; continue
        if s.startswith("//", i):
            while i < n and s[i] != "\n": i += 1
            continue
        if s.startswith("/*", i):
            j = s.index("*/", i) + 2; line += s.count("\n", i, j); i = j; continue
        if c in "\"'`":
            q, j, buf, start = c, i + 1, [], line
            while j < n and s[j] != q:
                if s[j] == "\\" and j + 1 < n:
                    buf.append({"n": "\n", "t": "\t"}.get(s[j + 1], s[j + 1])); j += 2; continue
                if s[j] == "\n": line += 1
                buf.append(s[j]); j += 1
            t = "".join(buf)
            if re.search(CJK, t): out.append((start, t))
            i = j + 1; continue
        i += 1
    return out

rules = [
    ("半形標點夾在中文裡", re.compile(CJK + r"[,;:?!]|(?<![a-zA-Z])[,;:?!]" + CJK)),
    ("重複或相衝的標點", re.compile(r"[。，、；：！？]{2,}(?<![！？]{2})|。」。|、」")),
    ("中文之間有空白", re.compile(CJK + r" +" + CJK)),
    ("刪節號寫法（應為……）", re.compile(r"(?<!…)…(?!…)|\.{3}|。。。")),
    ("全形空白以外的怪字元", re.compile(r"[​﻿ ]")),
]
PAIRS = [("「", "」"), ("『", "』"), ("（", "）"), ("《", "》"), ("【", "】")]

found = collections.defaultdict(list)
holders = collections.Counter()
for rel in ["game/story.js", "game/game.js"]:
    for ln, t in strings(os.path.join(ROOT, rel)):
        where = f"{rel}:{ln}"
        sm = sorted(set(ch for ch in t if ch in SIMP))
        if sm: found["簡體字 " + "".join(sm)].append((where, t))
        for name, rx in rules:
            if rx.search(t): found[name].append((where, t))
        for a, b in PAIRS:
            if t.count(a) != t.count(b) and not (a == "【" and "【" in t and re.search(r"【\w+：", t)):
                found[f"{a}{b} 不成對"].append((where, t))
        for h in re.findall(r"\{[a-zA-Z]\w*\}", t): holders[h] += 1

out = []
for k in sorted(found, key=lambda k: -len(found[k])):
    out.append(f"\n== {k}（{len(found[k])} 處）")
    for where, t in found[k][:60]:
        out.append(f"  {where}  {t.replace(chr(10), ' / ')[:110]}")
out.append("\n== 佔位符種類：" + "  ".join(f"{h}×{v}" for h, v in holders.most_common()))
txt = "\n".join(out) if found else "沒有發現問題" + out[-1]
os.makedirs(os.path.join(HERE, "_out"), exist_ok=True)
open(os.path.join(HERE, "_out", "text_lint.txt"), "w", encoding="utf8").write(txt)
print(txt)
