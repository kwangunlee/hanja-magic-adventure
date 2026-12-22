/* 한자 마법 대모험 — 소리 (WebAudio로 직접 만든 음악과 효과음) */
(function () {
  let ctx = null, master, mus, sfx, noiseBuf = null;
  const st = { bgm: true, sfx: true, track: null, timer: null, step: 0, next: 0 };

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
      mus = ctx.createGain(); mus.gain.value = st.bgm ? 0.32 : 0; mus.connect(master);
      sfx = ctx.createGain(); sfx.gain.value = st.sfx ? 0.7 : 0; sfx.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return true;
    } catch (e) { ctx = null; return false; }
  }
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);

  // 가야금 같은 뜯는 소리
  function pluck(n, t, dur, vol, dest) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'triangle'; o.frequency.value = hz(n);
    o2.type = 'sine'; o2.frequency.value = hz(n + 12);
    f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(700, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    // 농현(떨림)
    o.frequency.setValueAtTime(hz(n), t + 0.12); o.frequency.linearRampToValueAtTime(hz(n) * 1.012, t + 0.22); o.frequency.linearRampToValueAtTime(hz(n), t + 0.34);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(dest || mus);
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  function tone(n, t, dur, type, vol, dest, slide) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(hz(n), t);
    if (slide) o.frequency.exponentialRampToValueAtTime(hz(n + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || sfx); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(t, dur, freq, q, vol, dest, type = 'bandpass') {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || sfx); s.start(t); s.stop(t + dur + 0.05);
  }
  // 장구 소리
  function drum(t, kind, dest) {
    if (kind === 'dung') { tone(43, t, 0.35, 'sine', 0.5, dest, -7); noise(t, 0.08, 200, 1, 0.25, dest); }
    else if (kind === 'deok') noise(t, 0.07, 2600, 3, 0.18, dest);
    else noise(t, 0.05, 4200, 4, 0.09, dest);
  }

  // 곡: 음계(반음 거리), 으뜸음, 빠르기, 멜로디(음계 번호, -1은 쉼)
  const PENT = [0, 2, 4, 7, 9], MIN = [0, 3, 5, 7, 10];
  const TRACKS = {
    village: { root: 62, sc: PENT, bpm: 92, mel: [4, 3, 2, 3, 4, -1, 7, -1, 6, 5, 4, 3, 2, -1, -1, -1, 2, 3, 4, 5, 4, 3, 2, 0, 1, 2, 3, 2, 1, -1, 0, -1], drum: 0 },
    travel: { root: 67, sc: PENT, bpm: 112, mel: [0, 2, 4, 5, 4, 2, 3, -1, 2, 4, 5, 7, 6, 5, 4, -1, 5, 4, 3, 2, 3, 4, 2, -1, 1, 2, 3, 1, 0, -1, -1, -1], drum: 1 },
    danger: { root: 57, sc: MIN, bpm: 120, mel: [0, -1, 0, 1, 2, -1, 1, 0, 3, -1, 2, 1, 2, -1, -1, -1, 0, -1, 0, 1, 2, 3, 4, 3, 2, -1, 1, -1, 0, -1, -1, -1], drum: 2 },
    mystery: { root: 57, sc: MIN, bpm: 84, mel: [4, -1, 3, -1, 2, 3, 1, -1, 0, -1, -1, 1, 2, -1, -1, -1, 5, -1, 4, 3, 4, -1, 2, -1, 1, 2, 1, 0, -1, -1, -1, -1], drum: 0 },
    battle: { root: 62, sc: MIN, bpm: 138, mel: [0, 2, 3, 2, 4, 3, 2, 0, 5, 4, 3, 2, 3, -1, -1, -1, 0, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 2, 0, -1, 0, -1], drum: 2 },
    boss: { root: 57, sc: MIN, bpm: 146, mel: [0, 0, 3, 0, 4, 0, 3, 2, 0, 0, 3, 0, 5, 4, 3, 2, 7, 6, 5, 4, 5, 4, 3, 2, 3, 2, 1, 0, 1, -1, 0, -1], drum: 3 },
    final: { root: 55, sc: MIN, bpm: 152, mel: [0, 3, 4, 5, 7, 5, 4, 3, 4, 3, 2, 0, 2, -1, -1, -1, 7, 8, 7, 5, 4, 5, 7, 8, 9, 8, 7, 5, 4, -1, 3, -1], drum: 3 },
    sad: { root: 60, sc: MIN, bpm: 70, mel: [4, -1, 3, 2, 1, -1, -1, -1, 2, -1, 1, 0, 1, -1, -1, -1, 4, -1, 5, 4, 3, -1, 2, -1, 1, -1, 0, -1, -1, -1, -1, -1], drum: 0 },
    ending: { root: 62, sc: PENT, bpm: 84, mel: [0, 2, 4, 7, 6, -1, 5, 4, 5, -1, 4, 2, 4, -1, -1, -1, 5, 6, 7, 9, 8, 7, 6, 5, 4, 5, 4, 2, 0, -1, -1, -1], drum: 0 },
    title: { root: 62, sc: PENT, bpm: 100, mel: [2, 4, 5, 7, 5, 4, 2, -1, 3, 4, 2, 1, 2, -1, -1, -1, 4, 5, 7, 8, 7, 5, 4, 5, 4, 2, 1, 0, 1, -1, 0, -1], drum: 1 }
  };
  const noteOf = (tr, i) => { const o = Math.floor(i / 5), k = ((i % 5) + 5) % 5; return tr.root + o * 12 + tr.sc[k]; };

  function schedule() {
    const tr = TRACKS[st.track]; if (!tr || !ctx) return;
    const spb = 60 / tr.bpm / 2; // 8분음표
    while (st.next < ctx.currentTime + 0.25) {
      const i = st.step % tr.mel.length, t = st.next, rep = Math.floor(st.step / tr.mel.length) % 2;
      const m = tr.mel[i];
      if (m >= 0) pluck(noteOf(tr, m) + (rep && i % 4 === 0 ? 12 : 0), t, spb * 3.2, 0.16);
      if (i % 4 === 0) tone(tr.root - 12 + (i % 16 === 8 ? 7 : 0), t, spb * 4, 'sine', 0.12, mus);
      if (i % 8 === 4 && tr.drum < 2) pluck(noteOf(tr, 2) - 12, t, spb * 2, 0.06);
      if (tr.drum === 1) { if (i % 8 === 0) drum(t, 'dung', mus); if (i % 8 === 4) drum(t, 'deok', mus); }
      if (tr.drum === 2) { if (i % 4 === 0) drum(t, 'dung', mus); if (i % 4 === 2) drum(t, 'deok', mus); if (i % 2 === 1) drum(t, 'ki', mus); }
      if (tr.drum === 3) { if (i % 4 === 0 || i % 8 === 3) drum(t, 'dung', mus); if (i % 4 === 2) drum(t, 'deok', mus); drum(t, 'ki', mus); }
      st.next += spb; st.step++;
    }
  }
  function music(name) {
    if (st.track === name) return;
    st.track = name;
    if (!ctx) return;
    clearInterval(st.timer);
    st.step = 0; st.next = ctx.currentTime + 0.12;
    if (name && TRACKS[name]) st.timer = setInterval(schedule, 60);
  }

  // 효과음
  function play(name, a) {
    if (!ctx || !st.sfx) return;
    const t = ctx.currentTime + 0.01;
    switch (name) {
      case 'click': tone(84, t, 0.06, 'triangle', 0.15); break;
      case 'type': tone(88 + Math.random() * 4, t, 0.03, 'triangle', 0.04); break;
      case 'stroke': pluck(72 + PENT[(a || 0) % 5] + 12 * Math.floor((a || 0) / 5), t, 0.5, 0.35, sfx); break;
      case 'miss': tone(50, t, 0.18, 'square', 0.12, sfx, -3); break;
      case 'cast': noise(t, 0.4, 1800, 0.8, 0.3); tone(64, t, 0.4, 'sawtooth', 0.08, sfx, 24); break;
      case 'hit': noise(t, 0.16, 900, 1, 0.45); tone(45, t, 0.15, 'sine', 0.4, sfx, -10); break;
      case 'crit': noise(t, 0.25, 1400, 1, 0.5); [76, 79, 84].forEach((n, i) => tone(n, t + i * 0.05, 0.2, 'triangle', 0.15)); break;
      case 'fire': noise(t, 0.6, 600, 0.5, 0.35, sfx, 'lowpass'); break;
      case 'water': for (let i = 0; i < 5; i++) tone(80 + Math.random() * 10, t + i * 0.05, 0.08, 'sine', 0.12, sfx, -12); break;
      case 'thunder': noise(t, 0.9, 300, 0.4, 0.7, sfx, 'lowpass'); noise(t, 0.12, 3000, 1, 0.4); break;
      case 'wind': noise(t, 0.8, 800, 2, 0.3); break;
      case 'heal': [72, 76, 79, 84].forEach((n, i) => pluck(n, t + i * 0.08, 0.6, 0.2, sfx)); break;
      case 'shield': tone(60, t, 0.5, 'triangle', 0.25, sfx, 7); tone(67, t + 0.05, 0.5, 'triangle', 0.15); break;
      case 'buff': [67, 71, 74, 79].forEach((n, i) => tone(n, t + i * 0.06, 0.2, 'square', 0.06)); break;
      case 'learn': [74, 79, 83, 86, 91].forEach((n, i) => pluck(n, t + i * 0.09, 0.9, 0.22, sfx)); break;
      case 'win': [67, 71, 74, 79, 74, 79, 83].forEach((n, i) => pluck(n, t + i * 0.11, 0.7, 0.25, sfx)); break;
      case 'lose': [62, 60, 57, 55].forEach((n, i) => tone(n, t + i * 0.18, 0.3, 'triangle', 0.15)); break;
      case 'level': [72, 76, 79, 84, 88].forEach((n, i) => tone(n, t + i * 0.07, 0.25, 'square', 0.07)); break;
      case 'ink': noise(t, 0.25, 400, 1, 0.3); tone(40, t, 0.2, 'sine', 0.3, sfx, -5); break;
      case 'leaf': [79, 83, 86, 91, 95].forEach((n, i) => pluck(n, t + i * 0.12, 1.2, 0.2, sfx)); break;
    }
  }
  function setOn(kind, on) {
    st[kind] = on;
    if (!ctx) return;
    if (kind === 'bgm') mus.gain.value = on ? 0.32 : 0;
    if (kind === 'sfx') sfx.gain.value = on ? 0.7 : 0;
  }
  function start() { if (init() && st.track && !st.timer) { const tr = st.track; st.track = null; music(tr); } }

  // 주변 소리: 빗소리(이어지는 소리) · 밤 귀뚜라미 · 비 올 때 개구리 · 아침 새소리 (효과음 크기를 따른다)
  const amb = { rain: 0, night: 0, frog: 0, bird: 0, node: null, gain: null, nextChirp: 0, timer: null };
  function ambient(o) {
    Object.assign(amb, o || {});
    if (!ctx) return;
    if (!amb.node) {
      const s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
      const len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = last * 0.6 + w * 0.4; d[i] = last + (Math.random() < 0.0009 ? (Math.random() - 0.5) * 3 : 0); }
      s.buffer = b; s.loop = true; lp.type = 'lowpass'; lp.frequency.value = 2600; hp.type = 'highpass'; hp.frequency.value = 380; g.gain.value = 0;
      s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(sfx); s.start(); amb.node = s; amb.gain = g;
    }
    amb.gain.gain.setTargetAtTime(Math.min(1, amb.rain) * 0.22, ctx.currentTime, 0.8);
    if (!amb.timer) amb.timer = setInterval(() => {
      if (!ctx || !st.sfx || document.hidden) return; const t = ctx.currentTime + 0.05;
      if (amb.night > 0.3 && Math.random() < amb.night * 0.55) { const n = 100 + Math.floor(Math.random() * 3); for (let i = 0; i < 3; i++) tone(n, t + i * 0.07, 0.05, 'sine', 0.025 * amb.night, sfx); }
      if (amb.frog > 0.3 && Math.random() < 0.25) { const n = 50 + Math.floor(Math.random() * 4); tone(n, t, 0.12, 'square', 0.03, sfx, 3); tone(n, t + 0.16, 0.12, 'square', 0.025, sfx, 3); }
      if (amb.bird > 0.3 && Math.random() < amb.bird * 0.3) { const n = 88 + Math.floor(Math.random() * 6); tone(n, t, 0.09, 'sine', 0.035, sfx, 4); tone(n + 3, t + 0.12, 0.12, 'sine', 0.03, sfx, -5); }
    }, 700);
  }

  window.AU = { init, start, music, play, setOn, st, ambient };
})();
