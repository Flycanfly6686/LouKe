// 程式合成的音效與背景聲。之後可換成正式音檔。
// 背景聲依場景切換：outdoor（雨聲）／indoor（遠處的老戲曲）／quiet（只剩極輕的底噪）
// 若放了 assets/audio/opera.mp3，室內會改播那個檔案（找不到就用合成的）。
window.SFX = (() => {
  // master＝音效（敲門、驚嚇…）；musicMaster＝背景聲（雨、戲曲、主畫面配樂）
  let ctx = null, master = null, musicMaster = null, rainGain = null, musicGain = null, musicBus = null, muted = false;
  const vol = { music: 0.8, sfx: 0.9 };
  try { const v = JSON.parse(localStorage.getItem("louke_volume") || "null"); if (v) Object.assign(vol, v); } catch (e) {}
  let mode = "outdoor", unease = 0, timer = null, nextNote = 0, phrase = [], prevFreq = 0, fileMusic = null;

  function init() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = vol.sfx;
    master.connect(ctx.destination);
    musicMaster = ctx.createGain();
    musicMaster.gain.value = vol.music;
    musicMaster.connect(ctx.destination);
    startRain();
    startMusicBus();
    startTitleBus();
    setAmbience(mode);
  }

  function noiseBuffer(sec, brown = false) {
    const len = ctx.sampleRate * sec, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return buf;
  }

  function startRain() {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(3);
    src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1400; bp.Q.value = 0.4;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 5000;
    rainGain = ctx.createGain(); rainGain.gain.value = 0;
    src.connect(bp).connect(lp).connect(rainGain).connect(musicMaster);
    src.start();
  }

  // ---------- 遠處的老戲曲（合成） ----------
  // 隔著牆、像老唱片：整體低通、帶一點回音和唱片的劈啪聲
  function startMusicBus() {
    musicGain = ctx.createGain(); musicGain.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1900;
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 160;
    const delay = ctx.createDelay(1); delay.delayTime.value = 0.19;
    const fb = ctx.createGain(); fb.gain.value = 0.32;
    musicBus = ctx.createGain(); musicBus.gain.value = 1;
    musicBus.connect(hp).connect(lp).connect(musicGain).connect(musicMaster);
    lp.connect(delay).connect(fb).connect(delay); delay.connect(musicGain);
    // 唱片劈啪聲
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() < 0.0006 ? (Math.random() - 0.5) * 1.6 : 0) + (Math.random() - 0.5) * 0.02;
    const crackle = ctx.createBufferSource(); crackle.buffer = buf; crackle.loop = true;
    const cg = ctx.createGain(); cg.gain.value = 0.5;
    crackle.connect(cg).connect(musicGain); crackle.start();
  }

  // 五聲音階（宮商角徵羽），以 D 為宮
  const SCALE = [0, 2, 4, 7, 9];
  const freqOf = deg => 293.66 * Math.pow(2, (Math.floor(deg / 5) * 12 + SCALE[((deg % 5) + 5) % 5]) / 12);
  const BEAT = 0.78;

  function makePhrase() {
    // 隨機走動的旋律，句尾拉長音；以級進為主，偶爾跳進
    let deg = 2 + Math.floor(Math.random() * 4);
    const notes = [], n = 5 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const step = Math.random() < 0.75 ? (Math.random() < 0.5 ? -1 : 1) : (Math.random() < 0.5 ? -2 : 2);
      deg = Math.max(-2, Math.min(8, deg + step));
      notes.push({ deg, beats: i === n - 1 ? 3 + Math.floor(Math.random() * 2) : [0.5, 1, 1, 1.5, 2][Math.floor(Math.random() * 5)] });
    }
    notes.push({ rest: true, beats: 1.5 + Math.random() * 2 });
    return notes;
  }

  // 像人聲的「啊——」：鋸齒波經過兩個共振峰，有顫音和滑音，聽不出歌詞
  function voice(t, f, dur) {
    const o = ctx.createOscillator(); o.type = "sawtooth";
    const from = prevFreq || f;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.18, dur * 0.3));
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + dur * 0.8);
    lfo.connect(lg).connect(o.frequency);
    const f1 = ctx.createBiquadFilter(); f1.type = "bandpass"; f1.frequency.value = 650 + Math.random() * 150; f1.Q.value = 6;
    const f2 = ctx.createBiquadFilter(); f2.type = "bandpass"; f2.frequency.value = 1080 + Math.random() * 200; f2.Q.value = 8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.08);
    g.gain.setValueAtTime(0.5, t + dur * 0.7); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(f1).connect(g); o.connect(f2).connect(g); g.connect(musicBus);
    o.start(t); o.stop(t + dur + 0.05); lfo.start(t); lfo.stop(t + dur + 0.05);
    prevFreq = f;
  }
  // 胡琴：低八度跟著旋律，比人聲小聲
  function huqin(t, f, dur) {
    const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = f / 2;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 1.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.12); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(bp).connect(g).connect(musicBus); o.start(t); o.stop(t + dur + 0.05);
  }
  // 梆子／板：短促的木頭聲
  function clapper(t, vol = 0.4) {
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(0.04);
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2300; bp.Q.value = 3;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    n.connect(bp).connect(g).connect(musicBus); n.start(t);
  }
  // 小鑼：句首敲一下
  function gong(t) {
    const o = ctx.createOscillator(); o.type = "triangle";
    o.frequency.setValueAtTime(700, t); o.frequency.linearRampToValueAtTime(860, t + 0.3);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    o.connect(g).connect(musicBus); o.start(t); o.stop(t + 1);
  }

  function schedule() {
    if (!ctx || mode !== "indoor" || fileMusic) return;
    while (nextNote < ctx.currentTime + 1.2) {
      if (!phrase.length) { phrase = makePhrase(); gong(nextNote); }
      const n = phrase.shift(), dur = n.beats * BEAT;
      if (!n.rest) {
        // 樓裡不對勁時，偶爾唱走音
        const f = freqOf(n.deg) * (Math.random() < unease * 0.25 ? 0.94 : 1);
        voice(nextNote, f, dur); huqin(nextNote, f, dur);
      } else prevFreq = 0;
      for (let b = 0; b < n.beats; b += 1) clapper(nextNote + b * BEAT, b === 0 ? 0.45 : 0.2);
      nextNote += dur;
    }
  }

  // ---------- 主畫面：詭異的懸疑配樂（合成） ----------
  // 低沉的持續音＋走音的音樂盒＋玻璃般的高音泛音＋偶爾一聲像心跳的悶響
  let titleGain = null, titleBus = null, titleTimer = null, nextBox = 0, nextBeat = 0;
  function startTitleBus() {
    titleGain = ctx.createGain(); titleGain.gain.value = 0;
    titleBus = ctx.createGain(); titleBus.gain.value = 1;
    const delay = ctx.createDelay(2); delay.delayTime.value = 0.43;
    const fb = ctx.createGain(); fb.gain.value = 0.45;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2600;
    titleBus.connect(titleGain); titleBus.connect(delay).connect(lp).connect(fb).connect(delay); lp.connect(titleGain);
    titleGain.connect(musicMaster);
    // 持續低音：兩個略為走調的 D，再疊一個降 E（小二度，不和諧）
    [[36.7, 0.16], [36.95, 0.16], [73.4, 0.06], [77.8, 0.035]].forEach(([f, v]) => {
      const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = v;
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07 + Math.random() * 0.08; lg.gain.value = v * 0.6;
      lfo.connect(lg).connect(g.gain); lfo.start();
      o.connect(g).connect(titleGain); o.start();
    });
    // 風聲般的低噪
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(4, true); n.loop = true;
    const nf = ctx.createBiquadFilter(); nf.type = "bandpass"; nf.frequency.value = 380; nf.Q.value = 0.7;
    const ng = ctx.createGain(); ng.gain.value = 0.05;
    n.connect(nf).connect(ng).connect(titleGain); n.start();
  }
  // 音樂盒：D 小調加降二級，偶爾故意走音
  const BOX = [587.3, 622.3, 698.5, 880, 932.3, 1174.7, 1244.5];
  function boxNote(t, f) {
    const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f * (Math.random() < 0.2 ? 0.97 : 1);
    const o2 = ctx.createOscillator(); o2.type = "sine"; o2.frequency.value = f * 3.01;
    const g = ctx.createGain(), g2 = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, t + 2.6);
    g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(0.025, t + 0.005); g2.gain.exponentialRampToValueAtTime(0.0005, t + 0.8);
    o.connect(g).connect(titleBus); o2.connect(g2).connect(titleBus);
    o.start(t); o.stop(t + 2.7); o2.start(t); o2.stop(t + 0.9);
  }
  // 玻璃般的高音：慢慢浮起又消失
  function glass(t) {
    const f = [1396.9, 1479.98, 1760][Math.floor(Math.random() * 3)];
    const o = ctx.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 0.985, t + 6);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.018, t + 2.5); g.gain.linearRampToValueAtTime(0, t + 6);
    o.connect(g).connect(titleBus); o.start(t); o.stop(t + 6.1);
  }
  function scheduleTitle() {
    if (!ctx || mode !== "title") return;
    const now = ctx.currentTime;
    while (nextBox < now + 1.5) {
      // 一小句音樂盒（3–6 個音），然後停很久
      const n = 3 + Math.floor(Math.random() * 4);
      let t = nextBox, i = Math.floor(Math.random() * 4);
      for (let k = 0; k < n; k++) {
        boxNote(t, BOX[i]);
        i = Math.max(0, Math.min(BOX.length - 1, i + (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.7 ? 1 : 2)));
        t += [0.45, 0.6, 0.9][Math.floor(Math.random() * 3)] * (k === n - 2 ? 1.6 : 1);   // 句尾放慢，像發條快轉完
      }
      if (Math.random() < 0.5) glass(t + 1);
      nextBox = t + 3 + Math.random() * 4;
    }
    while (nextBeat < now + 1.5) {
      // 偶爾兩聲低沉的心跳
      thumpTo(nextBeat, 48, 0.55, titleBus); thumpTo(nextBeat + 0.28, 44, 0.4, titleBus);
      nextBeat += 7 + Math.random() * 6;
    }
  }
  function thumpTo(t, freq, vol, dest) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(freq * 1.5, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.08);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    o.connect(g).connect(dest); o.start(t); o.stop(t + 0.4);
  }

  function tryFileMusic() {
    if (fileMusic !== null) return;
    const a = new Audio("assets/audio/opera.mp3");
    a.loop = true; a.volume = 0;
    a.addEventListener("canplay", () => { fileMusic = a; setAmbience(mode); }, { once: true });
    a.addEventListener("error", () => { fileMusic = false; }, { once: true });
    fileMusic = undefined;
  }

  function setAmbience(m) {
    mode = m;
    if (!ctx) return;
    const t = ctx.currentTime;
    rainGain.gain.setTargetAtTime(m === "outdoor" ? 0.07 : m === "title" ? 0.025 : m === "quiet" ? 0.012 : 0, t, 0.5);
    titleGain.gain.setTargetAtTime(m === "title" ? 0.9 : 0, t, m === "title" ? 1.2 : 0.4);
    if (m === "title") {
      if (nextBox < t) { nextBox = t + 1.2; nextBeat = t + 4; }
      if (!titleTimer) titleTimer = setInterval(scheduleTitle, 300);
      scheduleTitle();
    }
    const level = 0.55 * (1 - unease * 0.8);           // 畫皮越多，曲聲越小
    musicGain.gain.setTargetAtTime(m === "indoor" && !fileMusic ? level : 0, t, 0.8);
    if (fileMusic) {
      fileMusic.volume = m === "indoor" ? 0.35 * vol.music * (1 - unease * 0.8) : 0;
      if (m === "indoor") fileMusic.play().catch(() => {}); else fileMusic.pause();
    }
    if (m === "indoor") {
      if (nextNote < ctx.currentTime) { nextNote = ctx.currentTime + 0.3; phrase = []; }
      if (!timer) timer = setInterval(schedule, 250);
      schedule();
    }
  }

  function thump(t, freq = 85, vol = 0.9) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(freq * 1.6, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.06);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g).connect(master); o.start(t); o.stop(t + 0.25);
    const n = ctx.createBufferSource(), ng = ctx.createGain(), f = ctx.createBiquadFilter();
    n.buffer = noiseBuffer(0.05); f.type = "lowpass"; f.frequency.value = 900;
    ng.gain.setValueAtTime(vol * 0.5, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    n.connect(f).connect(ng).connect(master); n.start(t);
  }

  return {
    init() { init(); tryFileMusic(); },
    setAmbience,
    // 0～1：樓裡畫皮的比例，越高曲聲越小、越常走音
    setUnease(v) { unease = Math.max(0, Math.min(1, v)); if (ctx) setAmbience(mode); },
    knock() { if (!ctx) return; const t = ctx.currentTime + 0.05; [0, 0.32, 0.64].forEach(d => thump(t + d)); },
    door() { if (!ctx) return; thump(ctx.currentTime + 0.02, 55, 1); },
    lamp() {
      if (!ctx) return;
      const n = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(), t = ctx.currentTime;
      n.buffer = noiseBuffer(0.6); f.type = "bandpass"; f.frequency.value = 700;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35, t + 0.08); g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      n.connect(f).connect(g).connect(master); n.start(t);
    },
    sting() {
      if (!ctx) return;
      const t = ctx.currentTime;
      [55, 58.3, 82.4, 116.5].forEach((fq, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = i < 2 ? "sawtooth" : "triangle"; o.frequency.value = fq;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13, t + 0.04); g.gain.exponentialRampToValueAtTime(0.001, t + 4);
        const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900;
        o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + 4.1);
      });
      thump(t, 45, 1.2);
    },
    // 小嚇：短促的尖銳刮擦聲＋重擊
    jolt() {
      if (!ctx) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sawtooth"; o.frequency.setValueAtTime(1800, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.35);
      g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      o.connect(g).connect(master); o.start(t); o.stop(t + 0.45);
      thump(t, 60, 1.3);
    },
    // 音量：0～1，會記在瀏覽器裡
    getVolume() { return { ...vol }; },
    setVolume(kind, v) {
      vol[kind] = Math.max(0, Math.min(1, v));
      try { localStorage.setItem("louke_volume", JSON.stringify(vol)); } catch (e) {}
      if (!ctx) return;
      (kind === "music" ? musicMaster : master).gain.setTargetAtTime(vol[kind], ctx.currentTime, 0.05);
      if (fileMusic) setAmbience(mode);
    }
  };
})();
