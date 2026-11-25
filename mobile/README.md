# 樓客 手機版（網頁加到主畫面）

`game/` 的檔案都不改，手機版只在打包時另外加上這個資料夾裡的檔案。

## 打包

```
python mobile/build_mobile.py
```

輸出到 `mobile/dist/`（不進 git），整個資料夾放上網站就能玩。

打包時做的事：
- 複製 `game/`，不含 `assets/_debug`。
- 圖片重新壓縮，檔名不變：jpg 存成品質 80，png 轉成 256 色。約 66MB → 46MB。
- 在 `index.html` 加上：
  - 手機用的 meta 設定
  - App 圖示（從標題圖裁出老周的臉）
  - `manifest.webmanifest`
  - `mobile.css` 和 `mobile.js`
- 產生 `sw.js`，用來離線快取：
  - 第一次開啟時會在背景下載全部檔案，之後沒有網路也能玩。
  - 重新打包後版本號會變，玩家下次開啟就會更新。

## 發佈（測試用的公開 repo）

```
python mobile/deploy.py
```

這個腳本會：
1. 先打包。
2. 把 `mobile/dist/` 強制推到 https://github.com/Flycanfly6686/LouKe_mobile 的 `main` 分支。那個 repo 只放打包結果，不保留歷史。

GitHub Pages 的網址是 https://flycanfly6686.github.io/LouKe_mobile/ 。

更新遊戲後重新執行一次就好：Pages 約一兩分鐘後換新，玩家下次開啟時離線快取也會跟著更新。

## 檔案

| 檔案 | 用途 |
|---|---|
| `mobile.css` | 手機版排版。舞台寬度小於約 1000px 時生效：<br>・字級改成舞台寬的 1/58（電腦版是 1/80）<br>・頂端列分兩行<br>・按鈕放大<br>・面板的「關閉」固定在底部<br>・直拿時提示轉成橫向<br>・觸控裝置關掉 hover 效果 |
| `mobile.js` | 聲音處理：<br>・iPhone 切回 App 時喚醒聲音<br>・第一次觸控時，用一段無聲音訊讓聲音不受靜音鍵影響<br>其他：擋掉兩指縮放、在頂端列插入換行點、註冊 service worker |
| `sw.template.js` | 離線快取的範本。打包時填入檔案清單和版本號 |
| `build_mobile.py` | 打包腳本 |

## 給朋友的安裝說明（iPhone）

1. 用 **Safari** 打開網址。
2. 點下方的「分享」按鈕，選「**加入主畫面**」。
3. 從主畫面的「樓客」圖示打開，就是全螢幕。
4. 把手機轉成橫向，建議戴耳機。

如果只在 Safari 分頁裡玩，很久沒開時存檔可能被系統清掉；加入主畫面後比較穩。
