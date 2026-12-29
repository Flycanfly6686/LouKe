// 香灰：白天撒在二樓走廊，隔天早上看沒有腳跟的腳印停在誰的門口。規則和句子出自原作（S.ash），TXT 是 3D 版新寫的
// G.ash 還剩幾份、G.ashD 哪一天撒的、G.ashR { d 哪天早上, to 停在哪, seen }、G.ashN 有沒有撒過
import * as THREE from 'three';
import T from './story_data.js';
import { Kit, UPY, STAIR, sign } from './world.js';
import { fakesIn } from './day.js';
import SND from './sound.js';

const S = T.ash, rnd = Math.random, V = (x, y, z) => new THREE.Vector3(x, y, z), Y = UPY + .012, HP = Math.PI / 2, OWN = -7.5, RX = 4.5;   // OWN：你自己的房門（左邊走廊），RX 右邊走廊的中線
const TXT = { kitchen: '二樓走廊的香灰上，有一行腳印。\n腳印只有前半個腳掌，沒有腳跟。它下了樓梯，往灶房去了。', dawn: '你昨天在二樓撒了香灰。該上去看看了。', clue: r => `二樓香灰上的腳印，停在${r}門口`, clueK: '二樓香灰上的腳印，下了樓梯，往灶房去了' };
export const ASHMAX = 2;

export function makeAsh(E) {
  const { X } = E, { view, say, tween, SFX } = X, g = () => E.G; let ash = null, prints = null, key = null, busy = 0;

  // ---------- 灰、腳印、你自己的房門 ----------
  function build() {
    const c = document.createElement('canvas'), W = 704, H = 960; c.width = W; c.height = H; const q = c.getContext('2d'), d = q.createImageData(W, H), n = []; for (let k = 0; k < 4; k++) { const m = 9 * 3 ** k | 0; n.push([m, Float32Array.from({ length: (m + 2) * (m + 2) }, () => rnd())]); }
    const no = (u, v) => { let s = 0, a = .5; for (const [m, t] of n) { const x = u * m, y = v * m, i = x | 0, j = y | 0, f = x - i, h = y - j, w = m + 2; s += a * ((t[j * w + i] * (1 - f) + t[j * w + i + 1] * f) * (1 - h) + (t[(j + 1) * w + i] * (1 - f) + t[(j + 1) * w + i + 1] * f) * h); a *= .55; } return s; };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = i / W * 11 - 5.5, z = -(H - 1 - j) / H * 15, e = Math.min(5.36 - Math.abs(x), -.2 - z, z + 14.85, Math.max(Math.abs(x) - 3.76, -12.25 - z)), v = no(i / W, j / H), a = Math.min(1, Math.max(0, e / .22 + (v - .45) * 1.2)) * (.42 + .75 * Math.max(0, v - .22)), o = (j * W + i) * 4, k = 205 + 50 * v; d.data[o] = k; d.data[o + 1] = k; d.data[o + 2] = k * .97; d.data[o + 3] = Math.min(1, a) * 235; } q.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, color: 0xaab5ac, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, emissive: 0x26302c, emissiveIntensity: .35 }); ash = new THREE.Mesh(new THREE.PlaneGeometry(11, 15).rotateX(-HP), m); ash.position.set(0, Y, -7.5); ash.receiveShadow = true; ash.renderOrder = 1;
    // 半個腳掌：五個腳趾和前掌，後面就斷了。灰被踩開，露出底下的木板，邊緣推起一圈
    const p = document.createElement('canvas'); p.width = p.height = 160; const w = p.getContext('2d'), foot = r => { w.beginPath(); w.ellipse(80, 88, 34 + r, 30 + r, .10, 0, 7); w.fill(); for (let i = 0; i < 5; i++) { w.beginPath(); w.ellipse(50 + i * 15.5, 40 + Math.abs(i - 1.1) * 5.5, (i ? 7 : 10.5) + r, (i ? 9 : 13) + r, 0, 0, 7); w.fill(); } }; w.fillStyle = 'rgba(226,234,226,.55)'; foot(5); w.globalCompositeOperation = 'destination-out'; w.fillStyle = '#000'; foot(0); w.globalCompositeOperation = 'source-over'; w.fillStyle = 'rgba(7,20,18,.86)'; foot(-.5); w.globalCompositeOperation = 'destination-out'; const gr = w.createLinearGradient(0, 100, 0, 124); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); w.fillStyle = gr; w.fillRect(0, 100, 160, 60);
    const pt = new THREE.CanvasTexture(p); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = 8; prints = new THREE.Group(); prints.userData.m = new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, side: THREE.DoubleSide }); prints.userData.g = new THREE.PlaneGeometry(.235, .235).rotateX(-HP);
    // 掌櫃房的門：蓋住左邊走廊的一扇窗
    const K = new Kit(X.mats()); K.push(-5.36, UPY, OWN, HP); K.box('plaster', 1.75, 2.45, .10, 0, 1.22, -.02).push(0, 0, .06).door(1.12, 2.12).pop(); for (const s of [-1, 1]) K.box('beam', .13, 2.3, .2, s * .64, 1.15, .06); K.box('beam', 1.56, .15, .24, 0, 2.27, .06).box('dark', 1.3, .05, .24, 0, .02, .06).add('iron', new THREE.TorusGeometry(.05, .010, 6, 18), .40, 1.05, .13).pop(); const o = new THREE.Group(); o.add(K.build()); sign(o, '掌櫃房', .26, .72, [-5.26, UPY + 1.55, OWN - .95], HP, true, .22);
    const b = X.st.hall.body; b.add(o, ash, prints);
  }
  // 腳印走的路線：走廊另一頭 → 門口；灶房是走到樓梯口；own 從你的房門走出來，繞過後面
  const ROUTE = { room1: [[RX, -2.2], [RX - .05, -13.2], [5.05, -14.15]], room2: [[RX - .1, -13.3], [RX, -8.4], [5.05, -7.6]], room3: [[RX, -12.6], [RX + .05, -1.9], [5.05, -1.05]], room4: [[RX, -2.2], [RX, -12.4], [3.7, -13.4], [2.3, -13.7], [1.9, -14.6]], room5: [[RX, -2.2], [RX, -12.4], [3.7, -13.4], [-1.3, -13.5], [-2.1, -14.6]], kitchen: [[RX + .1, -1.8], [RX, -9.5], [4.05, STAIR.z]], own: [[-5.0, OWN], [-4.5, OWN - .5], [-4.45, -13.0], [-3.9, -13.55], [3.8, -13.5], [4.45, -12.9], [4.5, -6.6]] }, STEP = .34;
  function lay(to) {
    prints.clear(); const r = ROUTE[to]; if (!r) return; const c = new THREE.CatmullRomCurve3(r.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), n = Math.round(c.getLength() / STEP), { m, g: ge } = prints.userData;
    for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), d = c.getTangentAt(i / n), s = i % 2 ? 1 : -1, o = new THREE.Mesh(ge, m); o.position.set(p.x + d.z * s * .085, Y + .004, p.z - d.x * s * .085); o.rotation.y = Math.atan2(d.x, d.z) + Math.PI + s * -.10 + Math.sin(i * 2.7) * .06; o.scale.x = s; o.renderOrder = 2; prints.add(o); }
  }
  const fresh = G => G.ashD === G.day, res = G => !fresh(G) && G.ashR?.d === G.day ? G.ashR : null;
  function tick() { const G = g(); if (!G || !X.st.hall?.body) return; if (!ash) build(); if (busy) return; const r = res(G), k = fresh(G) ? 'f' : r ? 'r' + r.to : ''; if (k === key) return; key = k; ash.visible = !!k; ash.material.opacity = 1; prints.visible = !!r?.to; if (r?.to) lay(r.to); }

  // ---------- 撒、看 ----------
  const at = { room1: [4.75, -13.5], room2: [4.75, -8.2], room3: [4.75, -1.7], room4: [2.0, -14.3], room5: [-2.0, -14.3], kitchen: [4.35, STAIR.z + .35], own: [-4.7, OWN - .3] };
  function spots() {
    if (E.whereN() !== 'up') return []; const G = g(), r = res(G), add = (x, z, n, v, act) => [{ id: 'ash', n, v, pos: V(x, UPY + .1, z), r: .6, at: Math.abs(x) < 3 ? { x: x + .9, z: -13.6 } : { x: Math.sign(x) * 4.45, z: z + .7 }, lv: 'up', act }];
    if (r && !r.seen) return r.to ? add(...at[r.to], '香灰上的腳印', '看看', look) : add(RX, -5.2, '走廊的香灰', '看看', look);
    if (fresh(G)) return add(RX, -5.2, '走廊', S.done, () => X.toast(S.done)); return G.ash > 0 ? add(RX, -5.2, '走廊', S.label.replace('{c}', G.ash), spread) : [];
  }
  const end = (x, z) => E.end1({ pos: V(x, UPY + .1, z), n: '' });
  async function spread() {
    const G = g(); E.begin(); G.ash--; G.ashD = G.day; G.ashN = 1; busy = 1; prints.visible = false; ash.visible = true; ash.material.opacity = 0; view([4.35, UPY + 1.62, -1.1], [4.5, UPY + .1, -6.4], 50, { k: 2.4, par: .5 }); SND.one('cloth'); setTimeout(() => SND.one('cloth'), 700); await tween(1.9, k => ash.material.opacity = k); busy = 0; key = 'f'; E.hud(); await say('', S.used, true); return end(RX, -5.2);
  }
  async function look() {
    const G = g(), r = res(G); E.begin(); r.seen = 1; if (!r.to) { view([4.35, UPY + 1.55, -1.3], [4.5, UPY + .1, -6], 48, { k: 2.4, par: .5 }); await say('', S.none, true); return end(RX, -5.2); }
    const [x, z] = at[r.to], own = r.to === 'own', c = { room1: [[4.35, -11.6], [4.95, -14.0]], room2: [[4.35, -10.3], [4.95, -7.7]], room3: [[4.35, -3.6], [4.95, -1.1]], room4: [[4.1, -13.2], [1.9, -14.7]], room5: [[.4, -13.2], [-2.1, -14.7]], kitchen: [[4.65, -8.0], [4.15, STAIR.z]], own: [[-4.35, -9.9], [-4.9, OWN]] }[r.to]; view([c[0][0], UPY + 1.45, c[0][1]], [c[1][0], UPY + .12, c[1][1]], 46, { k: 2.2, par: .5, sway: .5 }); if (own) SFX.sting();
    await say('', own ? E.truth.T.ashLine : r.to === 'kitchen' ? TXT.kitchen : S.hit.replace('{b}', E.PN[r.to]), true); if (own) E.truth.clue('ash'); else E.clue(r.to === 'kitchen' ? TXT.clueK : TXT.clue(E.PN[r.to])); return end(x, z);
  }
  // 清晨：昨天撒過才有結果。自己撒的，第三天起有四分之一會看到自己的腳印
  function dawn(G) {
    if (G.ashD !== G.day - 1) return []; const F = fakesIn(G).filter(p => p.night && p.night <= G.day), p = F[rnd() * F.length | 0]; G.ashR = { d: G.day, to: G.day >= 3 && !E.truth.has('ash') && rnd() < .25 ? 'own' : p && rnd() < S.hitChance ? E.roomOf(p.id) : '' }; return [TXT.dawn];
  }
  return { tick, spots, dawn, spread, look, get key() { return key; } };
}
