# 樓客 LouKe

中式偽人心理恐怖遊戲。五代亂世，你是邊鎮客棧「歸雁樓」的掌櫃，夜裡有人叩門投宿，其中混著披著人皮的「畫皮」。撐過七夜。

## 怎麼玩

下載後雙擊 `START.html`，用 Chrome 或 Edge 開啟，建議開聲音。

- **夜晚**：客人一個個叩門。對照縣衙告示上的三種破綻，查路引、看雙手、問話、舉燈照臉，決定開門或拒之門外。
- **深夜**：樓裡的畫皮可能替換活人。
- **天明**：點收房錢，畫皮付的錢會變成紙錢。
- **白天**：打開客棧地圖，移動到大廳、客房、廚房等地點，與住客閒聊、觀察，或用道具處置（關柴房、貼符、桃木釘）。
- 樓裡的畫皮多過活人，就會觸發「屠樓」。

## 資料夾

| 路徑 | 內容 |
|---|---|
| `START.html` | 遊戲入口 |
| `game/` | 遊戲本體（`story.js` 是所有劇情文字與數值，可直接修改） |
| `game/assets/` | 由工具產生的遊戲素材 |
| `tools/` | 素材製作工具（Python + Pillow + NumPy + SciPy） |
| `測試用圖片/AI底圖/` | 角色、手部、背景的原始底圖 |
| `樓客_企劃書.md` | 遊戲企劃書 |
| `美術_AI提示詞.md` | AI 繪圖提示詞 |

## 新增或更新素材

```bash
# 1. 角色放進 測試用圖片/AI底圖/NPC/char_xxx/（_real、_fake、_finger、_hands.json）
python tools/make_hands.py char_xxx      # 拆手部素材
# 2. 在 tools/build_game.py 的 CHARS 加上角色與眼睛座標
python tools/build_game.py --debug       # 重新產生 game/assets/
```
