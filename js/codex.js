// 圖鑑：人物、結局、稱號、名錄。跨局累積，存在瀏覽器裡（louke3d_codex）。文字出自原作，資料在 codex_data.js
import C from './codex_data.js';
import T from './story_data.js';
import S from './day_data.js';
import { tidy } from './typeset.js';

const KEY = 'louke3d_codex', KINDS = ['met', 'secrets', 'endings', 'titles', 'lex', 'unmasked'], TABS = [['people', '人物'], ['endings', '結局'], ['titles', '稱號'], ['lex', '名錄']], LOVER = { name: '有情人', desc: '戀人的後日談' };
const ORDER = ['zhou', 'liu', 'mother', 'su', 'doctor', 'shen', 'han', 'yun', 'qian', 'tou', 'he', 'chen', 'ye', 'gu', 'wang', 'afu', 'qin', 'yagu'];
const TITLES = [...Object.values(T.titles), ...S.epilogues.filter(e => e.title).map(e => ({ name: e.title, desc: '後日談' })), LOVER].filter((t, i, a) => a.findIndex(x => x.name === t.name) === i);

export function makeCodex({ P, $, store, esc, toast, panel, game }) {
  let c = null, tab = 'people', back = null; const plain = t => { let o; do { o = t; t = t.replace(/【[^？【】]*？([^｜【】]*)(?:｜[^【】]*)?】/g, '$1'); } while (o !== t); return t; }, br = t => esc(plain(t)).replace(/\n/g, '<br>');   // 【id？在的說法｜不在的說法】：圖鑑一律用前一種
  const get = () => { if (c) return c; try { c = JSON.parse(store(KEY) || '{}') || {}; } catch { c = {}; } for (const k of KINDS) c[k] ||= {}; return c; }, save = () => store(KEY, JSON.stringify(c));
  function mark(kind, id, v = 1) { const o = get()[kind]; if ((o[id] || 0) >= v) return false; o[id] = v; save(); return true; }
  // 從進行中的局面補登：遇過誰、聽過誰的秘密、識破過誰的畫皮
  function sync(G) {
    if (!G?.ppl) return; for (const p of Object.values(G.ppl)) { if (!C.profiles[p.id]) continue; if (p.night || P[p.id]?.kind === 'staff') mark('met', p.id); if (p.secret && !p.fake) mark('secrets', p.id); if (p.fake && (p.known || p.st === 'dead')) mark('unmasked', p.id); }
    if (!G.lex) { G.lex = {}; for (const e of C.lex) if (!e.stages[0].key) { G.lex[e.id] = 1; mark('lex', e.id); } }
  }
  // 名錄：畫面上出現某個字詞時，解開對應詞條的下一段
  // 有面板（告示、路引）開著就等它關掉再說，免得蓋住字
  let news = [], newsT = 0; const tell = () => { if (!news.length) return; if ($('panel').classList.contains('on')) { newsT = setTimeout(tell, 400); return; } toast(`名錄多了一條：${news.join('、')}`); news = []; };
  function scan(G, t) {
    if (!G?.lex || !t) return; const fresh = []; for (const e of C.lex) { let n = G.lex[e.id] || 0; const n0 = n; while (e.stages[n]?.key && t.includes(e.stages[n].key)) n++; if (n === n0) continue; G.lex[e.id] = n; const first = !get().lex[e.id]; if (mark('lex', e.id, n) && first) fresh.push(e.title); }
    if (fresh.length) { news.push(...fresh); clearTimeout(newsT); newsT = setTimeout(tell, 80); }
  }

  // ---------- 四個分頁 ----------
  const card = id => { const ok = get().met[id]; return `<button class="card${ok ? '' : ' no'}" ${ok ? `data-id="${id}"` : 'disabled'}><img src="art/cards/${id}.webp" alt="" loading="lazy" draggable="false"><b>${ok ? esc(P[id].name) : '？？？'}</b><i>${ok ? esc(C.profiles[id].role) : '尚未遇見'}</i></button>`; };
  const people = () => `<p class="lb">遇過的人：${ORDER.filter(i => get().met[i]).length}／${ORDER.length}</p><div class="cards">${ORDER.map(card).join('')}</div>`;
  const leaf = n => { const e = T.endings[n.k], s = get().endings[n.k]; return `<li class="leaf${s ? ' seen' : ''}"><b class="${s ? e.bad ? 'bad' : 'good' : ''}">${s ? esc(e.title.replace(/\s/g, '')) : '？？？'}</b><span>${esc(n.cond)}</span>${s ? `<p>${esc(e.desc.replace(/\{[lk]\}/g, '她').replace(/\n/g, ''))}</p>` : ''}</li>`; }, node = n => n.k ? leaf(n) : `<li><h4>${esc(n.label)}</h4><ul>${n.children.map(node).join('')}</ul></li>`;
  const endings = () => { const k = Object.keys(T.endings); return `<p class="lb">看過的結局：${k.filter(i => get().endings[i]).length}／${k.length}</p><ul class="etree">${C.tree.map(node).join('')}</ul>`; };
  const titles = () => `<p class="lb">拿過的稱號：${TITLES.filter(t => get().titles[t.name]).length}／${TITLES.length}</p><div class="tts">${TITLES.map(t => get().titles[t.name] ? `<div class="on"><b>${esc(t.name)}</b><span>${esc(t.desc)}</span></div>` : '<div><b>？？？</b><span>尚未取得</span></div>').join('')}</div>`;
  const lexHtml = m => `<p class="lb">解鎖的詞條：${C.lex.filter(e => m[e.id]).length}／${C.lex.length}。詞條會隨著你聽到、看到的事，慢慢補上新的內容。</p>` + [...new Set(C.lex.map(e => e.cat))].map(k => `<h3>${esc(k)}</h3><div class="lex">${C.lex.filter(e => e.cat === k).map(e => { const n = m[e.id] || 0, r = e.stages.length - n; return n ? `<div class="on"><b>${esc(e.title)}</b>${e.stages.slice(0, n).map(s => `<p>${br(s.text)}</p>`).join('')}${r ? `<i>（還有 ${r} 段未解開）</i>` : ''}</div>` : '<div><b>？？？</b></div>'; }).join('')}</div>`).join('');
  const body = () => tab === 'people' ? people() : tab === 'endings' ? endings() : tab === 'titles' ? titles() : lexHtml(get().lex);
  const html = () => `<div class="cx-top"><h2>圖鑑</h2><button class="cx-x" data-x aria-label="關閉">✕</button><nav>${TABS.map(([k, t]) => `<button data-tab="${k}" class="${k === tab ? 'sel' : ''}">${t}</button>`).join('')}</nav></div><div class="cx-body">${body()}</div>`;
  const draw = () => { $('panel-in').innerHTML = html(); tidy($('panel-in')); $('panel-in').scrollTop = 0; };
  // 打開圖鑑；點了人物卡就交給 detail
  let detail = null; function open(t) { if (t) tab = t; return panel(html(), 'codex'); }
  // 住客簿裡看名錄：換掉內容，按返回再換回來
  function peek(G) { sync(G); const e = $('panel-in'); back = [e.innerHTML, e.className, e.scrollTop]; e.innerHTML = `<h2>名錄</h2>${lexHtml(G?.lex || {})}<div class="row"><button data-cxback>返回</button></div>`; tidy(e); e.className = 'wide'; e.scrollTop = 0; }
  $('panel-in').addEventListener('click', ev => { const q = s => ev.target.closest(s); let e; if (e = q('[data-tab]')) { tab = e.dataset.tab; draw(); } else if (e = q('.card[data-id]')) detail?.(e.dataset.id); else if (q('[data-lexicon]')) peek(game()); else if (q('[data-cxback]') && back) { const [h, k, y] = back, i = $('panel-in'); back = null; i.innerHTML = h; i.className = k; i.scrollTop = y; } });
  const info = id => { const s = S.people[id]?.secret; return `<p class="role">${esc(C.profiles[id].role)}</p><p>${br(C.profiles[id].bio)}</p>${get().secrets[id] && s ? `<h3>秘密</h3><p class="q">${br(s)}</p>` : `<p class="lb">（還沒聽過${esc(P[id].name)}的秘密）</p>`}`; };
  return { get, mark, sync, scan, open, peek, info, ORDER, has: (k, id) => !!get()[k][id], met: () => ORDER.filter(i => get().met[i]), lover: () => mark('titles', LOVER.name), set detail(f) { detail = f; }, reset() { c = null; } };
}
