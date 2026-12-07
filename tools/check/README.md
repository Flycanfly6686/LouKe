# 檢查工具

改版後跑一跑，確認沒壞掉。需要 Python 3、Node.js，以及 Chrome 或 Edge（用無頭模式，不會跳出視窗）。輸出都放在 `_out/`，不進 git。

| 指令 | 做什麼 |
|---|---|
| `python tools/check/sim.py [局數] [策略]` | 讓機器人整局玩很多次（預設主線、戀愛各 20 局），統計結局；列出程式錯誤、卡住、沒替換掉的 `{n}` 之類的符號。例：`sim.py 50 A,B,C` |
| `python tools/check/try.py` | 產生情境試玩頁（印出路徑，用瀏覽器打開）。右上角面板可以直接跳到某一段：渡口、最後的晚飯、後段雙人劇情、冷戰、偷聽…… |
| `python tools/check/try.py --auto` | 無頭跑完全部情境，台詞印出來，也存到 `_out/try.txt` |
| `node tools/check/dump_story.js > a.json` | 把 `story.js` 的內容照順序印成 JSON。整理 story.js（搬位置、改排版）前後各跑一次，用 `cmp` 比對，應該完全一樣 |

- 機器人：`sim_bot.js`。策略 A＝主線（經營、處置畫皮、追真相），B＝戀愛，C＝亂玩。機器人看得到誰是畫皮，所以數字比真人樂觀，適合拿來「比較改版前後」和抓錯，不代表真人的難度。
- 情境：`scenes.js`。新增一段劇情時，在 `SC` 裡加一個情境：擺好狀態，再呼叫 `__debug` 的函式。
- 改版後至少要看到：`sim.py` 的「問題」是「沒有」；`try.py --auto` 最後一行是「錯誤 0，跑完了」。
- 如果 Edge 有更新在等重開，無頭模式什麼都不會輸出。裝了 Chrome 會優先用 Chrome。
