// 把 window.STORY 整個輸出成文字（含順序、函式原始碼），用來確認「整理 story.js 前後內容完全一樣」
//   node tools/check/dump_story.js > before.json
const path = require("path");
global.window = {};
require(path.join(__dirname, "..", "..", "game", "story.js"));
process.stdout.write(JSON.stringify(window.STORY, (k, v) => typeof v === "function" ? "FN:" + v.toString() : v, 1));
