// 《樓客》電腦版 exe 的外殼（Electron）：開一個視窗載入 app/index.html
// 遊戲本體從 game/ 複製到 app/（python desktop/build_desktop.py），這裡不放遊戲內容
const { app, BrowserWindow, Menu, shell } = require("electron");
const path = require("path");

// 存檔（localStorage）固定放在 %APPDATA%\LouKe：單一 exe 每次都解壓到暫存資料夾，存檔不能跟著 exe 走
app.setPath("userData", path.join(app.getPath("appData"), "LouKe"));
// 音效、背景音樂不用等玩家先點一下才響
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
// 同時只開一個遊戲視窗（兩個視窗會搶同一份存檔）
if (!app.requestSingleInstanceLock()) app.quit();

let win = null;
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 720, useContentSize: true, minWidth: 960, minHeight: 540,
    backgroundColor: "#000000", title: "樓客", show: false, autoHideMenuBar: true,
    icon: path.join(__dirname, "build", "icon.ico"),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
  });
  Menu.setApplicationMenu(null);
  win.on("page-title-updated", e => e.preventDefault());   // 不要被網頁的 <title> 蓋掉
  win.once("ready-to-show", () => win.show());
  // 外部連結（例如分享）用系統瀏覽器開，不在遊戲視窗裡換頁
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("file:")) { e.preventDefault(); shell.openExternal(url); } });
  // F11 全螢幕、Esc 離開全螢幕
  win.webContents.on("before-input-event", (e, input) => {
    if (input.type !== "keyDown") return;
    if (input.key === "F11") { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (input.key === "Escape" && win.isFullScreen()) win.setFullScreen(false);
  });
  win.loadFile(path.join(__dirname, "app", "index.html"));
}

app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(createWindow);
app.on("window-all-closed", () => app.quit());
