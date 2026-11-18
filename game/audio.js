// 程式合成的佔位音效：雨聲、敲門、燈火、開門、驚嚇。之後可換成正式音檔。
window.SFX = (() => {
  let ctx = null, master = null, rainGain = null, muted = false;

  function init() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    startRain();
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
    rainGain = ctx.createGain(); rainGain.gain.value = 0.07;
    src.connect(bp).connect(lp).connect(rainGain).connect(master);
    src.start();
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
    init,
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
    toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.9; return muted; }
  };
})();
