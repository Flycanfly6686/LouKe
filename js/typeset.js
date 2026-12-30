// 排版：句尾四個字黏在一起（插入看不見的 U+2060），最後一行就不會只剩一兩個字
const J = '\u2060', N = 4, MIN = 12;
export const glue = t => t.length > MIN ? t.slice(0, -N) + [...t.slice(-N)].join(J) : t;
const at = (l, m) => l.length > MIN && m > l.length - N ? l.length - N + (m - l.length + N) * 2 - 1 : m;   // 顯示到第 m 個字，在黏好的字串裡是第幾個
// 逐字顯現：整段先排好版，還沒輪到的字先藏著，字才不會一邊出現一邊換行。一行一個 .ln。回傳 show(n)
export function lay(el, t) {
  const L = t.split('\n').map(l => { const d = document.createElement('span'), a = document.createElement('span'), b = document.createElement('span'), g = glue(l); d.className = 'ln'; b.className = 'hid'; b.textContent = g || '\u00a0'; d.append(a, b); return [d, a, b, l, g]; }); el.replaceChildren(...L.map(x => x[0])); let k = 0, off = 0;
  return n => { while (k < L.length) { const [, a, b, l, g] = L[k], m = n - off; if (m < l.length) { const i = at(l, Math.max(0, m)); a.textContent = g.slice(0, i); b.textContent = g.slice(i); return; } a.textContent = g || '\u00a0'; b.textContent = ''; off += l.length + 1; k++; } };
}
// 面板裡已經排好的 HTML：每一段（或 <br> 前）的句尾也黏起來
export function tidy(root) { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) l.push(w.currentNode); for (const n of l) if ((!n.nextSibling || n.nextSibling.nodeName === 'BR') && n.data.length > MIN && !n.data.includes(J) && /[\u4e00-\u9fff]/.test(n.data.slice(-N))) n.data = glue(n.data.trimEnd()); }
