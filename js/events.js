// 叩門前的突發事件：宵禁、暴雨、渡口開船、潰兵、安靜的夜。句子和規則出自原作，街上的場面是 3D 版加的。
// TALK 是新寫的對話和選項，作者還沒看過：DRAFT 是 false 時遊戲裡不會出現，只用原作的句子
import * as THREE from 'three';
import S from './story_data.js';
import { loadActor, ACTORS } from './actor.js';
import { isIn, here, note } from './day.js';
import { makeRain, glow, Kit } from './world.js';
import { riverMat } from './town.js';
import SND from './sound.js';

const rnd = Math.random, one = a => a[rnd() * a.length | 0], V3 = (x, y, z) => new THREE.Vector3(x, y, z), LAST = 11, D = S.doorEvents, TXT = Object.fromEntries(D.list.map(e => [e.id, e.text.split('\n')]));
// 同一個模型要同時站好幾個人：各給一個代號、不同高矮和衣色
for (const [id, src, h, t] of [['bg1', 'bg', 1.02, 0], ['bg2', 'bg', .97, 0], ['bg3', 'bg', 1, 0], ['bx1', 'bx', 1, 0], ['bx2', 'bx', .96, [.8, .95, 1.0]], ['bx3', 'bx', 1.03, [1.0, .86, .8]], ['pfx', 'pf', 1.06, 0]]) ACTORS[id] = { ...ACTORS[src], src, h, ...(t ? { tint: t } : {}) };
export const DRAFT = { on: false };
const TALK = {
  bg: ['宵禁！把門關上，燈火收了！', '城外不平靜。今夜誰在街上走，一律當奸細辦。'], call: '外頭有人一路喊過來。', yu: '掌櫃的，水退了一點。明天開半天船。\n要走的，趁早。',
  bang: '門板被人從外頭砸得直響。', bx: ['掌櫃的……開開門。給口吃的就好，我們三天沒吃東西了。', '北邊沒了。守不住的，都沒了。'], thanks: '（他把餅掰成三塊，自己拿了最小的那一塊。）',
  hint: ['掌櫃的，你心好，我跟你說一件事。', '後頭還有人往你這邊來。{t}'], n: ['我看過了，都是活人。……應該是。', '有一個，踩過泥地，腳上卻一點泥都沒有。', '有好幾個，踩過泥地，腳上卻一點泥都沒有。'],
  quiet: '你把門推開一條縫，數了數，一下都沒有響。', quiet2: '門外沒有人。\n……街上那個人影，是什麼時候站在那裡的？', quiet3: '你眨了一下眼，街上什麼都沒有了。',
  hold: '你用肩膀頂住門，一聲也不敢出。', gone: '門外罵了幾句，腳步聲往南邊去了。', broke: '門外靜了一下。接著，窗子被砸破了。\n你追過去時，櫃台的抽屜已經空了一半。（少了 {c} 文）', han: '韓捕快把刀往門縫一橫：「縣衙的人在這裡。要吃的，明早到粥棚排隊。」\n外頭靜了下來，腳步聲慢慢走遠了。', hanF: '韓捕快走到門邊。門外的人才看了他一眼，就往後退。\n「他……他不是在北門就……」\n話沒說完，三個人全跑了。', hanN: '潰兵一看見他，嚇得全跑了，說他早就死在北門'
};

export function makeEvents(E) {
  const { X } = E, { st, view, tween, fade, say, acts, sleep, SFX, toast, narrate, put, tw } = X, g = () => E.G, vis = {};
  // ---------- 今夜發生什麼 ----------
  function pick(G) {
    G.evt = null; const n = G.day; if (n < 1 || n >= LAST || rnd() > D.chance) return null; const last = G.evLast, near = n + 1 >= 10, ok = { curfew: n < LAST - 1 && G.order[n].length + G.order[n + 1].length <= 4, flood: n + 1 !== 10 && n < LAST - 1, ferry: !near && cands(G).length > 0, deserters: true, quiet: true }, l = D.list.map(e => e.id).filter(k => ok[k] && k !== last); if (!l.length) return null; const k = one(l); G.evLast = k; G.evt = { d: n, k };
    if (k === 'flood') G.flood = n + 1; if (k === 'ferry') G.ferryDay = n + 1; return k;
  }
  const cands = G => here(G).filter(p => X.P[p.id].kind === 'guest' && !X.P[p.id].pass && !p.fake && !p.known && !(G.lovers || []).includes(p.id) && p.id !== G.master);

  // ---------- 街上的人 ----------
  let cast = []; const add = async (id, x, z, ry, mv, glow1 = 2.0) => { const a = await loadActor(id, X.texCap()); a.reset(); X.put(st.street.sc, a); a.group.position.set(x, 0, z); a.group.rotation.set(0, ry, 0); a.glow(glow1); a.look = null; a.play(mv, 0); a.update(0, rnd() * 2); cast.push(a); return a; };
  const go = (a, x, z, v, mv) => { const p = a.group.position, x0 = p.x, z0 = p.z, L = Math.hypot(x - x0, z - z0), ry = Math.atan2(x - x0, z - z0), r0 = a.group.rotation.y, dr = Math.atan2(Math.sin(ry - r0), Math.cos(ry - r0)); a.gait(mv, v); let s = 0; return tween(L / v, k => { a.group.position.set(x0 + (x - x0) * k, 0, z0 + (z - z0) * k); a.group.rotation.y = r0 + dr * Math.min(1, k * L / .8); if ((s += 1) % 16 === 0) SND.one('mud', p.x, 0, p.z, .5); }, k => k); };
  const turn = (a, ry, d = .5) => { const r0 = a.group.rotation.y, dr = Math.atan2(Math.sin(ry - r0), Math.cos(ry - r0)); return tween(d, k => a.group.rotation.y = r0 + dr * k); };
  // 火把：火焰和光跟著手上的火把走
  const flames = []; let flameTick = null; function flame(a) {
    const b = a.group.getObjectByName('torch'), sc = st.street.sc, s = [0, 1, 2].map(i => glow(sc, 0, 0, 0, [.62, .34, .2][i], [0xff7a28, 0xffb050, 0xfff0c0][i], [.55, .8, .9][i])), l = new THREE.PointLight(0xff9440, 9, 7, 1.7), p = V3(); sc.add(l); flames.push(() => { for (const o of [...s, l]) o.removeFromParent(); });
    const f = t => { a.group.updateMatrixWorld(true); b.localToWorld(p.set(0, .34, 0)); s.forEach((o, i) => { o.position.set(p.x + Math.sin(t * (9 + i * 3)) * .015, p.y + i * .05 + Math.sin(t * 13 + i) * .015, p.z); o.scale.setScalar([.62, .34, .2][i] * (1 + .14 * Math.sin(t * (17 + i * 5)))); }); l.position.copy(p).y += .15; l.intensity = 9 * (1 + .12 * Math.sin(t * 15) + .08 * Math.sin(t * 27)); }; (flameTick ||= new Set()).add(f);
  }
  let T = 0; const tick = dt => { T += dt; flameTick?.forEach(f => f(T)); }; tw.add(tick);
  function clear() { for (const a of cast) { X.drop(a); a.group.removeFromParent(); a.group.rotation.set(0, 0, 0); a.walk = 0; a.reset(); } cast = []; flames.splice(0).forEach(f => f()); flameTick = null; if (vis.on) { vis.on.forEach(o => o.visible = false); vis.on = null; } }
  const door = (k, d = 1.2) => { const k0 = E.gap || 0; E.gap = k; return tween(d, u => st.street.setDoor(k0 + (k - k0) * u)); }, shut = o => view([0, 1.45, 3.1], [0, 1.5, 0], 40, o), slit = (x = 0, z = -6, y = 1.3, o = {}) => view([-.02, 1.50, .62], [x, y, z], 40, { k: 1.6, par: .5, ...o }), who = (n, t) => say(n, t, true);

  // ---------- 場面：開頭畫面是黑的、結束也是黑的 ----------
  async function scene(k) {
    if (!k || !SC[k]) return; X.hold(3); clear(); E.gap = 0; st.street.setDoor(0); X.setCur(st.street); shut({ cut: 1 }); SND.place('street'); try { await SC[k](); } catch (e) { console.error(e); } X.hideDialog(); acts([]); await fade(1, .7); clear(); E.gap = 0; st.street.setDoor(0); shut({ cut: 1 });
  }
  const SC = {
    async curfew() {
      const l = await Promise.all([add('bg1', -.15, -12.5, 0, 'march'), add('bg2', .75, -13.8, 0, 'walk'), add('bg3', -.95, -14.2, 0, 'march')]); flame(l[0]); flame(l[2]); SND.one('gong', null, 0, 0, .8); await fade(0, 1); await say('', TXT.curfew[0].split('。')[0] + '。', true); X.hideDialog(); SND.one('gate', null, 0, 0, .4); await door(.34); slit(0, -7);
      const mv = [go(l[0], -.05, -2.35, 1.15, 'march'), go(l[1], .85, -3.5, 1.12, 'walk'), go(l[2], -.80, -3.7, 1.12, 'march')]; SND.one('gong', 0, 1, -6, .9); await Promise.all(mv); l[1].play('idle', .4); l[2].play('torch', .4); l[0].play('halt', .3); l[0].look = X.cp; slit(0, -2.4, 1.42); if (DRAFT.on) { await who('官兵', TALK.bg[0]); l[0].play('peer', .5); slit(0, -2.4, 1.40, { k: 2 }); await who('官兵', TALK.bg[1]); } else await say('', TXT.curfew[0].split('。').slice(1).join('。'), true); X.hideDialog(); l[0].look = null; await Promise.race([Promise.all([turn(l[0], Math.PI), turn(l[1], Math.PI), turn(l[2], Math.PI)]).then(() => Promise.all([go(l[0], -.2, -9, 1.15, 'march'), go(l[1], .8, -10, 1.15, 'walk'), go(l[2], -.9, -10, 1.15, 'march')])), sleep(2600)]);
      await door(0, .8); SFX.door(); shut(); await say('', (DRAFT.on ? TXT.curfew[0].split('。').slice(1).join('。') + '\n' : '') + TXT.curfew[1], true);
    },
    async flood() {
      const sc = st.street.sc; if (!vis.flood) { const r = makeRain(1500, -5, 5, -26, -.9), m = riverMat(), w = new THREE.Mesh(new THREE.PlaneGeometry(9, 60).rotateX(-Math.PI / 2), m); w.position.set(0, .02, -30.6); const fl = []; for (const [f, x] of [[k => k.basket(0, 0, 1.1), -1.2], [k => k.box('plank', 1.3, .06, .3, 0, .03, 0), .9], [k => k.barrel(0, 0, .8), .3], [k => k.jar(0, 0, 0, .9, 'clay', true), -.5]]) { const q = new Kit(X.mats()); f(q); const o = q.build(); o.userData.x = x; fl.push(o); sc.add(o); } const bolt = new THREE.DirectionalLight(0xcafff0, 0); bolt.position.set(-3, 12, -14); bolt.target.position.set(0, 0, -3); sc.add(r, w, bolt, bolt.target); vis.flood = { r, w, m, fl, bolt, all: [r, w, ...fl, bolt] }; }
      const F = vis.flood; vis.on = F.all; F.all.forEach(o => o.visible = true); let t = 0; const step = dt => { t += dt; F.r.material.uniforms.t.value = t * 1.5; F.m.uniforms.t.value = t * 2.2; F.w.position.y = Math.min(.17, .02 + t * .014); F.fl.forEach((o, i) => { const u = (t * .055 + i * .23) % 1; o.position.set(o.userData.x + Math.sin(t * .5 + i * 2) * .3, F.w.position.y - .10 + Math.sin(t * 1.7 + i) * .03, -20 + u * 21); o.rotation.set(.18 * Math.sin(t * 1.1 + i), t * .3 + i, .8 * (i === 2) + .16 * Math.sin(t * 1.3 + i * 2)); o.visible = o.position.z < -.9; }); F.bolt.intensity *= Math.exp(-dt * 7); }; tw.add(step);
      const bolt = async () => { F.bolt.intensity = 7; await sleep(90); F.bolt.intensity = 9; await sleep(260); SND.one('thunder', null, 0, 0, 1); X.jolt(.25); }; F.m.uniforms.fogD.value = .030; F.m.uniforms.k.value = 1.9; try { SND.one('thunder', null, 0, 0, .7); await fade(0, 1); SND.one('gate', null, 0, 0, .4); await door(.62); slit(0, -7, .9); await sleep(900); await bolt(); await sleep(500); await say('', TXT.flood[0], true); await sleep(200); bolt(); await say('', TXT.flood[1] + '\n（明天去不了渡口。）', true); } finally { tw.delete(step); } SFX.door(); await door(0, .7);
    },
    async ferry() {
      const a = await add('yu', -.5, -9, 0, 'walk'); await fade(0, 1); if (DRAFT.on) await say('', TALK.call, true); else await sleep(500); X.hideDialog(); SND.one('gate', null, 0, 0, .4); await door(.5); slit(-.1, -5); await go(a, -.02, -1.95, 1.05, 'walk'); a.play('idle', .4); a.look = X.cp; slit(0, -1.95, 1.32); if (DRAFT.on) await who('余老篙', TALK.yu); else await say('', TXT.ferry[0], true); a.play('wave', .4); await sleep(700); X.hideDialog(); a.look = null; const w = go(a, 1.6, -9, 1.05, 'walk'); await Promise.race([w, sleep(2200)]); SFX.door(); await door(0, .8); shut(); if (DRAFT.on) await say('', TXT.ferry[0], true); await say('', TXT.ferry[1], true);
    },
    async deserters() {
      const G = g(), l = await Promise.all([add('bx1', .1, -13, 0, 'run'), add('bx2', -.8, -14.5, 0, 'run'), add('bx3', .9, -15.4, 0, 'run')]), hp = E.G.ppl.han, han = isIn(hp) && !hp.known; await fade(0, 1); await say('', TXT.deserters[0], true); X.hideDialog(); SFX.setDread(true); SND.one('gate', null, 0, 0, .4); await door(.30); slit(0, -7); const m = [go(l[0], .02, -1.6, 2.2, 'run'), go(l[1], -.85, -2.7, 2.1, 'run'), go(l[2], .95, -2.9, 2.1, 'run')]; await sleep(3000); SFX.door(); door(0, .35); shut({ k: 5 }); await Promise.all(m); l[0].play('bang', .2); l[1].play('look2', .4); l[2].play('idle', .4);
      for (let i = 0; i < 2; i++) { SFX.knock(); X.jolt(.35); await sleep(520); } const run = () => Promise.race([Promise.all(l.map((a, i) => { a.look = null; return go(a, [.4, -1, 1.2][i], -12, 2.1, 'run'); })), sleep(1900)]);
      if (!DRAFT.on) { await sleep(600); SND.one('gate', null, 0, 0, .3); l[0].play('beg', .5); l[0].look = X.cp; await door(.34, .7); slit(0, -1.6, 1.34); await sleep(1600); l[0].play('look2', .4); await sleep(1300); SFX.setDread(false); await run(); SFX.door(); await door(0, .6); shut(); return say('', TXT.deserters[1], true); }
      await say('', TALK.bang, true); SND.one('gate', null, 0, 0, .3); l[0].play('beg', .5); l[0].look = X.cp; await door(.34, .7); slit(0, -1.6, 1.34); await who('潰兵', TALK.bx[0]); slit(-.75, -2.7, 1.3); await who('潰兵', TALK.bx[1]); slit(0, -1.6, 1.34);
      const c = await E.ask1('', '你要怎麼做？', [{ t: '從門縫遞些吃的出去（30 文）', c: 'yes', off: G.coins < 30, v: 'food' }, ...(han ? [{ t: '請韓捕快出面', v: 'han' }] : []), { t: '把門頂住，不出聲', e: 1, v: 'hold' }]); acts([]); SFX.setDread(false);
      if (c === 'food') { G.coins -= 30; SND.one('cloth'); await say('', TALK.thanks, true); l[0].play('bow', .4); const k = Math.min(2, (G.g || []).filter(p => p.fake).length), t = TALK.n[rnd() < .88 ? k : one([0, 1, 2].filter(i => i !== k))]; await who('潰兵', TALK.hint[0]); l[0].play('look2', .5); await who('潰兵', TALK.hint[1].replace('{t}', t)); X.hideDialog(); await Promise.race([Promise.all(l.map((a, i) => { a.look = null; return go(a, [.4, -1, 1.2][i], -9, .85, 'walk'); })), sleep(2200)]); }
      else if (c === 'han') { SND.one('sword', null, 0, 0, .8); if (hp.fake) { SFX.sting(); run(); await say('', TALK.hanF, true); note(hp, TALK.hanN); } else { run(); await say('', TALK.han, true); E.aff(hp, 1); } }
      else { SFX.door(); await door(0, .4); shut({ k: 4 }); await say('', TALK.hold, true); l[0].play('bang', .2); for (let i = 0; i < 2; i++) { SFX.knock(); X.jolt(.35); await sleep(520); } const loss = rnd() < .5 ? Math.min(G.coins, 30 + (rnd() * 4 | 0) * 10) : 0; if (loss) { G.coins -= loss; SFX.jolt(); X.jolt(.8); await say('', TALK.broke.replace('{c}', loss), true); } else await say('', TALK.gone, true); }
      X.hideDialog(); SFX.door(); await door(0, .6); shut(); await say('', TXT.deserters[1], true);
    },
    async quiet() {
      const a = await add('pfx', .25, -11.5, 0, 'idle', .9); await fade(0, 1.2); await say('', TXT.quiet[0], true); if (DRAFT.on) await say('', TALK.quiet, true); X.hideDialog(); SND.one('gate', null, 0, 0, .3); await door(.45, 1.8); slit(.1, -9, 1.25, { k: .8 }); await sleep(1200); if (DRAFT.on) await say('', TALK.quiet2, true); else await sleep(1500); X.hideDialog(); a.look = X.cp; await sleep(700); X.jolt(.6); SFX.sting(); a.group.visible = false; if (DRAFT.on) await say('', TALK.quiet3, true); else await sleep(1400); a.group.visible = true; SFX.door(); await door(0, .9); shut(); await say('', TXT.quiet[1], true);
    }
  };

  // ---------- 隔天早上：渡口開半天船，可能有人想走 ----------
  async function morning() {
    const G = g(); if (G.ferryDay !== G.day) return; G.ferryDay = 0; const l = cands(G); if (!l.length || rnd() > .6) return; l.sort((a, b) => a.aff - b.aff); const p = l[rnd() * Math.min(3, l.length) | 0], n = E.nm(p), F = E.errand.D.ferry; SND.one('bell', null, 0, 0, .4); await say('', F.ask.replace(/\{n\}/g, n), true); await E.speak(p, F.lineAny);
    if (!await E.ask1('', F.prompt, [{ t: F.send.replace('{n}', n), v: 1 }, { t: F.keep.replace('{n}', n), v: 0 }])) { acts([]); if (p.aff >= 2 || rnd() < .35) { E.aff(p, 1); return say('', F.kept.replace(/\{n\}/g, n), true); } await E.speak(p, F.refuse); }
    acts([]); await say('', D.ferryLeave.replace(/\{n\}/g, n), true); await E.errand.depart([p]); E.quest.leave(p.id); p.back = null; p.boat = 1;
  }
  return { pick, scene, morning, clear, SC, closed: () => g()?.flood === g()?.day };
}
