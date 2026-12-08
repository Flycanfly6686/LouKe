# 《樓客》製作習慣

給 Claude 看的工作規則：每次在這個專案開對話都會自動讀進來。要改習慣，直接改這個檔案。

## 溝通
- 一律用**繁體中文**回覆。
- 使用者說「**先討論**」：只提方案、說明影響，**等決定後才動手**。
- 新的劇情、對白：先把台詞給使用者看，同意後再寫進遊戲。
- 有不確定的地方先查程式或跑測試，再下結論；沒查到原因就直說還沒找到。

## 改版流程
- **先改電腦版**（`game/`）。手機版由 `mobile/build_mobile.py` 從 `game/` 打包產生，不要直接改 `mobile/dist/`。
- 遊戲內容有改，**同步更新 `樓客_企劃書.md`** 的對應章節。
- 新增一段劇情或事件時，在 `tools/check/scenes.js` 的 `SC` 加一個試玩情境；需要從外面呼叫的函式加進 `game.js` 的 `window.__debug`。

## 上傳（只在使用者說「更新手機版上傳git」或「更新上傳git」時才做）
沒聽到這句話之前，**不要 commit、push、打包或發佈**。聽到後依序：
1. 跑檢查：`python tools/check/try.py --auto`（要「錯誤 0，跑完了」）、`python tools/check/sim.py`（「問題」要是「沒有」）。
2. **版本號 +1**：`game/game.js` 開頭的 `const VERSION = "v0.9.x"`。
3. **企劃書**：標題的版本號跟著改；「版本紀錄」表格最上面加一列，寫這版改了什麼。
4. `git add -A`、commit（訊息用中文，開頭寫版本號，例：`v0.9.9：……`）、`git push`。
5. `python mobile/deploy.py`：打包並發佈到 https://flycanfly6686.github.io/LouKe_mobile/ 。
6. 確認 `mobile/dist/game.js` 的版本號是新的，回報 commit 編號和網址。

## 電腦版 exe（使用者說要封裝 exe 時才做）
- `python desktop/build_desktop.py`：從 `game/` 打包成 `desktop/dist/樓客_v版本號.exe`（Electron 單一 exe）。存檔在玩家的 `%APPDATA%\LouKe`。
- 打包失敗訊息有「Cannot create symbolic link」：把 `%LOCALAPPDATA%\electron-builder\Cache\winCodeSign\` 裡的 .7z 用 `desktop/node_modules/7zip-bin/win/x64/7za.exe x -xr!darwin` 解到同層的 `winCodeSign-2.6.0` 資料夾再重跑。

## 程式注意事項
- `game/game.js`、`game/story.js` 是 **CRLF** 換行：用 Python 改檔時用 `newline=''` 讀寫，改完確認沒有混到 LF。
- `story.js`：所有內容寫在 `window.STORY = { … }` 主體裡，**不要在檔尾追加 `S.xxx = …` 補丁**。大幅整理前後用 `node tools/check/dump_story.js` 比對內容不變。
- 新的、會存進存檔的狀態欄位：加在 `game.js` 的 `baseState()`（人物的加在 `basePerson()`），舊存檔讀進來會自動補上。
- 台詞裡的 `{n}` 之類的符號一定要替換掉；啞姑不會說話（旁聽、偷聽也一樣）；冷戰中、記恨的人說冷淡台詞。
- 手機版效能：圖片解碼會讓手機頓住。立繪、背景已經在背景預先解碼（`keepDecoded`、`warmInn`），新加的常用大圖也要排進去。

## 測試環境
- 無頭測試用 Chrome（Edge 有更新在等重開時，無頭模式什麼都不輸出）。工具都在 `tools/check/`，用法見那裡的 README。
- 測試頁的檔名用英文。
- Bash 的 heredoc 會吃掉反斜線、中文也可能出錯：較長的 Python 腳本先寫成檔案再執行。
