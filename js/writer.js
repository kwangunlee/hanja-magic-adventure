/* 한자 마법 대모험 2 — 쓰기 판
   · 획순을 확인한 글자: Hanzi Writer로 획순대로 쓰기
   · 한국 획순을 확인하지 못한 글자(data의 free:1): 획 모양과 방향만 맞으면 순서는 자유 (FreeWriter)
   두 가지 모두 quiz / cancelQuiz / animateCharacter / hideCharacter 를 똑같이 쓴다. */
(function () {
  const SVGNS = 'http://www.w3.org/2000/svg';
  // makemeahanzi 좌표(아래가 0, 위가 900)를 화면 좌표로
  const TF = 'translate(0, 900) scale(1, -1)';
  function resample(pts, n) {
    const out = [], d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = d[d.length - 1] || 1;
    for (let k = 0; k < n; k++) { const t = k / (n - 1) * L; let i = 1; while (i < d.length - 1 && d[i] < t) i++; const a = pts[i - 1], b = pts[i] || a, seg = (d[i] - d[i - 1]) || 1, f = Math.min(1, Math.max(0, (t - d[i - 1]) / seg)); out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
    return { pts: out, len: L };
  }
  class FreeWriter {
    constructor(el, ch, o) {
      this.ch = ch; this.o = o; this.data = window.HANJA_STROKES[ch]; this.done = new Set(); this.q = null;
      const pad = o.padding || 20, sz = o.width;
      const svg = document.createElementNS(SVGNS, 'svg'); svg.setAttribute('width', sz); svg.setAttribute('height', sz);
      svg.setAttribute('viewBox', `${-pad * 1024 / sz} ${-pad * 1024 / sz} ${1024 + 2 * pad * 1024 / sz} ${1024 + 2 * pad * 1024 / sz}`);
      svg.style.touchAction = 'none'; el.appendChild(svg); this.svg = svg;
      const mk = (tag, a) => { const e = document.createElementNS(SVGNS, tag); for (const k in a) e.setAttribute(k, a[k]); return e; };
      this.gOut = mk('g', { transform: TF }); this.gInk = mk('g', { transform: TF }); svg.appendChild(this.gOut); svg.appendChild(this.gInk);
      this.paths = this.data.strokes.map(d => { const p = mk('path', { d, fill: o.outlineColor || 'rgba(140,100,50,.25)' }); this.gOut.appendChild(p); return p; });
      this.ink = this.data.strokes.map(d => { const p = mk('path', { d, fill: o.strokeColor || '#1d1714', opacity: 0 }); p.style.transition = 'opacity .25s'; this.gInk.appendChild(p); return p; });
      this.gOut.style.display = o.showOutline === false ? 'none' : '';
      this.user = mk('polyline', { fill: 'none', stroke: o.drawingColor || '#2b1d16', 'stroke-width': 1024 / sz * (o.drawingWidth || 14), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); svg.appendChild(this.user);
      this.hl = mk('g', { transform: TF }); svg.appendChild(this.hl);
      const toLocal = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; };
      let cur = null;
      svg.addEventListener('pointerdown', e => { if (!this.q) return; e.preventDefault(); svg.setPointerCapture(e.pointerId); cur = [toLocal(e)]; this.user.setAttribute('points', ''); });
      svg.addEventListener('pointermove', e => { if (!cur) return; cur.push(toLocal(e)); this.user.setAttribute('points', cur.map(p => p.join(',')).join(' ')); });
      const end = () => { if (!cur) return; const pts = cur; cur = null; this.user.setAttribute('points', ''); if (pts.length > 1) this.judge(pts); };
      svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    }
    judge(pts) {
      const q = this.q; if (!q) return;
      const user = resample(pts.map(([x, y]) => [x, 900 - y]), 16);
      let best = -1, bs = 1e9;
      this.data.medians.forEach((m, i) => {
        if (this.done.has(i)) return;
        const med = resample(m, 16); let s = 0; for (let k = 0; k < 16; k++) s += Math.hypot(user.pts[k][0] - med.pts[k][0], user.pts[k][1] - med.pts[k][1]);
        s = s / 16 + Math.abs(user.len - med.len) * 0.25; if (s < bs) { bs = s; best = i; }
      });
      const lim = 150 * (q.leniency || 1);
      if (best >= 0 && bs < lim) { this.done.add(best); this.ink[best].setAttribute('opacity', 1); this.miss = 0; q.onCorrectStroke && q.onCorrectStroke({ strokeNum: this.done.size - 1 }); if (this.done.size === this.data.strokes.length) { const qq = this.q; this.q = null; qq.onComplete && qq.onComplete({ totalMistakes: this.total }); } }
      else {
        this.total++; this.miss++; q.onMistake && q.onMistake({});
        const auto = q.markStrokeCorrectAfterMisses;
        const next = this.data.strokes.findIndex((_, i) => !this.done.has(i));
        if (q.showHintAfterMisses !== false && this.miss >= (q.showHintAfterMisses || 2) && next >= 0) this.flash(next);
        if (auto && this.miss >= auto && next >= 0) { this.done.add(next); this.ink[next].setAttribute('opacity', 1); this.miss = 0; q.onCorrectStroke && q.onCorrectStroke({ strokeNum: this.done.size - 1 }); if (this.done.size === this.data.strokes.length) { const qq = this.q; this.q = null; qq.onComplete && qq.onComplete({ totalMistakes: this.total }); } }
      }
    }
    flash(i) { const p = this.paths[i].cloneNode(); p.setAttribute('fill', this.o.highlightColor || '#f2b630'); this.hl.appendChild(p); p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900 }).onfinish = () => p.remove(); }
    quiz(q) { this.cancelQuiz(); this.q = q; this.total = 0; this.miss = 0; this.done.clear(); this.ink.forEach(p => p.setAttribute('opacity', 0)); }
    cancelQuiz() { this.q = null; }
    hideCharacter() { this.ink.forEach(p => p.setAttribute('opacity', 0)); }
    showCharacter() { this.ink.forEach(p => p.setAttribute('opacity', 1)); }
    animateCharacter(o = {}) { this.cancelQuiz(); this.hideCharacter(); let i = 0; const step = () => { if (i >= this.ink.length) { o.onComplete && o.onComplete(); return; } this.ink[i].setAttribute('opacity', 1); i++; this.anim = setTimeout(step, 420); }; clearTimeout(this.anim); step(); }
    loopCharacterAnimation() { const run = () => this.animateCharacter({ onComplete: () => { this.anim = setTimeout(run, 1200); } }); run(); }
  }
  function makeWriter(el, ch, size, outline) {
    el.innerHTML = '';
    const h = window.DATA.HANJA[ch];
    const padding = Math.round(size * 0.07);
    // 쓰는 동안의 먹선만 약 2.5px 굵게. 일반 쓰기는 1024 좌표, 자유 쓰기는 패드 크기를 기준으로 그린다.
    const width = Math.max(10, Math.round(size / 20));
    const extra = h?.free ? 2.5 * (1 + 2 * padding / size) : 2.5 * 1024 / (size - 2 * padding);
    const opts = {
      width: size, height: size, padding, showCharacter: false, showOutline: outline,
      strokeColor: window.BRUSH_COL || '#1d1714', outlineColor: 'rgba(140,100,50,.25)', radicalColor: null, highlightColor: '#f2b630', drawingColor: window.BRUSH_COL || '#2b1d16', drawingWidth: width + extra,
      strokeAnimationSpeed: 1, delayBetweenStrokes: 200, strokeHighlightSpeed: 2, drawingFadeDuration: 250,
      charDataLoader: (c, ok, bad) => { const d = window.HANJA_STROKES[c]; d ? ok(d) : bad(new Error('no data')); }
    };
    if (h && h.free) return new FreeWriter(el, ch, opts);
    return HanziWriter.create(el, ch, opts);
  }
  window.WRITER = { makeWriter, FreeWriter };
})();
