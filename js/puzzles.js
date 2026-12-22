/* 한자 마법 대모험 — 천재 퍼즐 팩: 숫자 피라미드 · 네모 세기 · 한자 스도쿠
   문제는 매번 새로 만든다. 피라미드와 스도쿠는 힌트로 설명할 수 있는 방법만으로 끝까지 풀리는 문제만 내므로 답이 하나뿐이다.
   위쪽(LOGIC)은 화면 없이도 돌아가서 tests/puzzles.js가 그대로 시험한다. */
(function () {
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const range = n => Array.from({ length: n }, (_, i) => i);

  // ---------- 한자 숫자 (1~99) ----------
  const ONES = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  const toHanja = n => { const t = Math.floor(n / 10), o = n % 10; return (t ? (t > 1 ? ONES[t] : '') + '十' : '') + ONES[o]; };
  const FROM = {}; for (let n = 1; n < 100; n++) FROM[toHanja(n)] = n;
  const fromHanja = s => FROM[s] || null;

  // ---------- 숫자 피라미드: 아래 두 수를 더하면 위의 수 ----------
  // 칸 번호: 맨 위 0, 다음 줄 1 2, 그다음 줄 3 4 5 …
  const at = (r, c) => r * (r + 1) / 2 + c;
  const triples = n => { const t = []; for (let r = 0; r < n - 1; r++) for (let c = 0; c <= r; c++) t.push([at(r, c), at(r + 1, c), at(r + 1, c + 1)]); return t; };
  function pyrStep(n, v) {
    for (const [p, a, b] of triples(n)) {
      if (!v[p] && v[a] && v[b]) return { i: p, v: v[a] + v[b], add: 1, by: [a, b] };
      if (v[p] && v[a] && !v[b]) return { i: b, v: v[p] - v[a], by: [p, a] };
      if (v[p] && !v[a] && v[b]) return { i: a, v: v[p] - v[b], by: [p, b] };
    }
    return null;
  }
  function pyrSolve(n, given) { const v = given.slice(); let s; while ((s = pyrStep(n, v))) v[s.i] = s.v; return v.every(Boolean) ? v : null; }
  const PYR = [{ n: 3, max: 4, blanks: 3 }, { n: 4, max: 5, blanks: 6 }, { n: 5, max: 6, blanks: 10 }];
  function makePyramid(lv) {
    const { n, max, blanks } = PYR[lv], size = n * (n + 1) / 2, base = at(n - 1, 0);
    for (;;) {
      const sol = Array(size).fill(0);
      for (let c = 0; c < n; c++) sol[base + c] = 1 + Math.floor(Math.random() * max);
      for (let r = n - 2; r >= 0; r--) for (let c = 0; c <= r; c++) sol[at(r, c)] = sol[at(r + 1, c)] + sol[at(r + 1, c + 1)];
      const given = sol.slice(); given[0] = 0; let left = blanks - 1;
      for (const i of shuffle(range(size - 1).map(x => x + 1))) { if (!left) break; const keep = given[i]; given[i] = 0; if (pyrSolve(n, given)) left--; else given[i] = keep; }
      if (left || (lv > 0 && given.slice(base).every(Boolean))) continue;   // 보통부터는 빼기도 쓰게
      return { kind: 'pyr', lv, n, sol, given };
    }
  }

  // ---------- 네모 세기: 그어진 선만 보고 센다 ----------
  // h[y][x]: (x,y)-(x+1,y) 가로선, v[y][x]: (x,y)-(x,y+1) 세로선
  function boxesOf(g, square) {
    const out = [];
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) for (let H = 1; y + H <= g.h; H++) for (let W = 1; x + W <= g.w; W++) {
      if (square && W !== H) continue;
      if (range(W).every(i => g.H[y][x + i] && g.H[y + H][x + i]) && range(H).every(i => g.V[y + i][x] && g.V[y + i][x + W])) out.push([x, y, W, H]);
    }
    return out.sort((a, b) => a[2] * a[3] - b[2] * b[3]);
  }
  function gridOf(w, h, holes = []) {
    const cell = (x, y) => x >= 0 && y >= 0 && x < w && y < h && !holes.some(p => p[0] === x && p[1] === y);
    return { w, h, H: range(h + 1).map(y => range(w).map(x => cell(x, y) || cell(x, y - 1))), V: range(h).map(y => range(w + 1).map(x => cell(x, y) || cell(x - 1, y))) };
  }
  function dangling(g) {   // 끝이 허공에 뜬 선이 있으면 그림이 어색하다
    for (let y = 0; y <= g.h; y++) for (let x = 0; x <= g.w; x++) if ([x > 0 && g.H[y][x - 1], x < g.w && g.H[y][x], y > 0 && g.V[y - 1][x], y < g.h && g.V[y][x]].filter(Boolean).length === 1) return true;
    return false;
  }
  function eraseLines(g, n) {   // 안쪽 선 몇 개 지우기
    const inner = []; for (let y = 1; y < g.h; y++) for (let x = 0; x < g.w; x++) inner.push(['H', y, x]); for (let y = 0; y < g.h; y++) for (let x = 1; x < g.w; x++) inner.push(['V', y, x]);
    for (;;) { const r = { w: g.w, h: g.h, H: g.H.map(a => a.slice()), V: g.V.map(a => a.slice()) }; shuffle(inner).slice(0, n).forEach(([k, y, x]) => { r[k][y][x] = false; }); if (!dangling(r)) return r; }
  }
  const corner = (w, h) => pick([[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]);
  const CNT = [
    [() => [gridOf(2, 2), 1], () => [gridOf(3, 2), 1], () => [gridOf(2, 3), 1], () => [gridOf(4, 2), 1], () => [gridOf(3, 3, [corner(3, 3)]), 1], () => [gridOf(3, 2, [corner(3, 2)]), 1], () => [gridOf(3, 1), 0]],
    [() => [gridOf(3, 3), 1], () => [gridOf(4, 3), 1], () => [gridOf(4, 3, [corner(4, 3)]), 1], () => [gridOf(2, 2), 0], () => [gridOf(3, 2), 0], () => [gridOf(4, 1), 0], () => [gridOf(3, 3, [corner(3, 3)]), 0]],
    [() => [gridOf(4, 4), 1], () => [eraseLines(gridOf(4, 4), 3), 1], () => [eraseLines(gridOf(4, 4), 4), 1], () => [gridOf(3, 3), 0], () => [eraseLines(gridOf(3, 3), 2), 0], () => [eraseLines(gridOf(4, 3), 4), 0]]
  ];
  function makeCount(lv) {
    for (;;) { const [g, sq] = pick(CNT[lv])(), boxes = boxesOf(g, !!sq); if (boxes.length > 40 || boxes.length < [4, 9, 12][lv]) continue; return { kind: 'cnt', lv, g, square: !!sq, boxes, answer: boxes.length }; }
  }

  // ---------- 한자 스도쿠 ----------
  const SDK = [
    { n: 4, bw: 2, bh: 2, syms: ['東', '西', '南', '北'], blanks: 8 },
    { n: 6, bw: 3, bh: 2, syms: ONES.slice(1, 7), blanks: 20 },
    { n: 9, bw: 3, bh: 3, syms: ONES.slice(1, 10), blanks: 46 }
  ];
  const UNITS = SDK.map(({ n, bw, bh }) => [
    ...range(n).map(r => ({ t: '가로줄', c: range(n).map(c => r * n + c) })), ...range(n).map(c => ({ t: '세로줄', c: range(n).map(r => r * n + c) })),
    ...range(n).map(b => ({ t: '굵은 네모', c: range(n).map(i => (Math.floor(b / (n / bw)) * bh + Math.floor(i / bw)) * n + (b % (n / bw)) * bw + i % bw) }))
  ]);
  const PEERS = UNITS.map((us, l) => range(SDK[l].n ** 2).map(i => [...new Set(us.filter(u => u.c.includes(i)).flatMap(u => u.c))].filter(x => x !== i)));
  function sdkStep(lv, b) {   // 빈칸은 0. 쉬운 방법 두 가지로 다음 칸 찾기
    const n = SDK[lv].n, cand = b.map((v, i) => { if (v) return 0; let m = (1 << n) - 1; for (const p of PEERS[lv][i]) if (b[p]) m &= ~(1 << (b[p] - 1)); return m; });
    for (let i = 0; i < b.length; i++) if (cand[i] && !(cand[i] & (cand[i] - 1))) return { i, v: 32 - Math.clz32(cand[i]), why: 'only' };
    for (const u of UNITS[lv]) for (let v = 1; v <= n; v++) { if (u.c.some(i => b[i] === v)) continue; const s = u.c.filter(i => cand[i] & (1 << (v - 1))); if (s.length === 1) return { i: s[0], v, why: u.t, unit: u.c }; }
    return null;
  }
  function sdkSolve(lv, given) { const b = given.slice(); let s; while ((s = sdkStep(lv, b))) b[s.i] = s.v; return b.every(Boolean) ? b : null; }
  function makeSudoku(lv) {
    const { n, bw, bh, blanks } = SDK[lv];
    for (;;) {
      const band = (size, k) => shuffle(range(n / size)).flatMap(b => shuffle(range(size)).map(i => b * size + i)).slice(0, k);
      const rows = band(bh, n), cols = band(bw, n), sy = shuffle(range(n).map(x => x + 1));
      const sol = rows.flatMap(r => cols.map(c => sy[(bw * (r % bh) + Math.floor(r / bh) + c) % n]));
      const given = sol.slice(); let left = blanks;
      for (const i of shuffle(range(n * n))) { if (!left) break; given[i] = 0; if (sdkSolve(lv, given)) left--; else given[i] = sol[i]; }
      if (left) continue;
      return { kind: 'sdk', lv, sol, given };
    }
  }
  const MAKE = { pyr: makePyramid, cnt: makeCount, sdk: makeSudoku };
  const LOGIC = { toHanja, fromHanja, triples, pyrSolve, boxesOf, gridOf, dangling, SDK, UNITS, sdkSolve, MAKE };
  if (typeof document === 'undefined') { window.PUZZLE = { LOGIC }; return; }

  // ==================== 화면 ====================
  const G = () => window.GAME_API, D = () => window.DATA;
  const AUTO = /[?&]autotest/.test(location.search);
  const LV = ['쉬움', '보통', '천재'];
  const KIND = {
    pyr: { name: '숫자 피라미드', ico: '三', rule: '<b>아래 두 수를 더하면</b> 바로 위의 수가 돼요. 빈칸을 모두 채워요.' },
    cnt: { name: '네모 세기', ico: '四', rule: '' },
    sdk: { name: '한자 스도쿠', ico: '東', rule: '' }
  };
  const hasSave = S => S.learned.length > 0 || Object.keys(S.flags).length > 0;
  const stars = S => (S.puzzles = Object.assign({ pyr: [0, 0, 0], cnt: [0, 0, 0], sdk: [0, 0, 0] }, S.puzzles));
  const eum = ch => { const h = D().HANJA[ch]; return h ? h.hun + ' ' + h.eum : ''; };

  const st = document.createElement('style');
  st.textContent = `
.pz{width:min(860px,calc(100vw - 24px))}
.pz h2 small{margin-left:8px}.pz h2{padding-right:110px}.pz .mclose{position:absolute;right:14px;top:12px;margin:0;float:none}
.pzhub{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.pzc{border:3px solid var(--ink);border-radius:16px;background:#fff;padding:10px;display:flex;flex-direction:column;gap:8px;text-align:center}
.pzc>b{font-weight:400;font-size:20px;line-height:1.2}.pzc>i{font:900 44px/1.1 'Noto Serif KR',serif;color:var(--red)}
.pzc .btn{width:100%;display:flex;justify-content:space-between;align-items:center}
.pzc .btn small{font-size:14px}
.pzmain{display:flex;gap:18px;align-items:center;justify-content:center;margin-top:6px}
.pzboard{flex:0 0 auto}.pzside{flex:0 1 330px;display:flex;flex-direction:column;gap:8px}
.pzside p{margin:0}.pzmsg{min-height:3em;background:#fff3d0;border:2px dashed var(--ink);border-radius:12px;padding:6px 10px;font-size:16px;line-height:1.4}
.pzkeys{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.pzkeys.k5{grid-template-columns:repeat(5,minmax(0,1fr))}
.pzk{min-height:46px;border:3px solid var(--ink);border-radius:12px;background:#fff;box-shadow:0 3px 0 var(--ink);cursor:pointer;font:900 24px/1 'Noto Serif KR',serif;padding:2px}
.pzk small{font:12px/1 Jua,sans-serif;color:#6a5a40;margin-left:3px}.pzk.del{font:15px/1.1 Jua,sans-serif;background:var(--paper2)}
.pzk:active{transform:translateY(2px);box-shadow:0 1px 0 var(--ink)}
.pzrow{display:flex;gap:8px;flex-wrap:wrap}.pzrow .btn{flex:1 1 auto}
.pzcell{font-family:'Noto Serif KR',serif;font-weight:900;border:2px solid var(--ink);background:#fff;padding:0;display:grid;place-items:center;position:relative;cursor:pointer;line-height:1}
.pzcell.fix{background:#efe0bd;cursor:default}.pzcell:not(.fix){color:#1f5fa8}
.pzcell.same{background:#fdf3d2}.pzcell.fix.same{background:#e8d29a}
.pzcell.tip,.pzcell.fix.tip{background:#a9dc8c}.pzcell.sel{background:#ffe27a;box-shadow:inset 0 0 0 3px var(--red)}
.pzcell.bad{background:#ffd0cc}.pzcell.bad::after{content:'✕';position:absolute;right:2px;top:1px;font:12px/1 Jua,sans-serif;color:var(--red)}
.pzpyr{display:flex;flex-direction:column;align-items:center;gap:5px}.pzpyr div{display:flex;gap:5px}
.pzpyr .pzcell{width:var(--w);height:var(--h);border-width:3px;border-radius:10px;font-size:calc(var(--h)*.46);white-space:nowrap}
.pzsdk{display:grid;border:4px solid var(--ink);background:var(--ink)}
.pzsdk .pzcell{border:1px solid #8a7a5a;width:var(--c);height:var(--c);font-size:calc(var(--c)*.6)}
.pzsdk .rb{border-right:3px solid var(--ink)}.pzsdk .bb{border-bottom:3px solid var(--ink)}
.pzans{border:3px solid var(--ink);border-radius:12px;background:#fff;min-height:52px;display:flex;align-items:center;justify-content:center;gap:10px;font:900 30px/1 'Noto Serif KR',serif}
.pzans small{font:16px/1 Jua,sans-serif;color:#6a5a40}
.pzkeys button:focus-visible,.pzcell:focus-visible{outline:3px solid #2a7ae0;outline-offset:1px}
@media(max-width:640px){.pzmain{flex-direction:column}.pzside{flex-basis:auto;width:100%}.pzhub{grid-template-columns:1fr}.pzc>i{display:none}}
@media(max-height:460px){.pz{padding:6px 14px 8px}.pz h2{font-size:20px;margin-bottom:2px}.pz .mclose{top:4px}.pzmain{margin-top:16px}.pzside{gap:5px}.pzside p{font-size:14px;line-height:1.35}.pzkeys{grid-template-columns:repeat(6,minmax(0,1fr))}.pzk{min-height:40px;font-size:20px}.pzk small{font-size:10px;margin-left:1px}.pzmsg{min-height:2.7em;padding:4px 8px}.pzans{min-height:30px;font-size:20px}.pzside .note{font-size:13px;line-height:1.2}.pz .btn.sm{min-height:40px;padding:3px 10px}.pzc{padding:6px 10px;gap:5px}.pzc>i{display:none}}`;
  document.head.appendChild(st);

  // 자판: 한자와 작은 숫자(또는 소리)
  const key = (ch, sub) => `<button class="pzk" type="button" data-k="${ch}" aria-label="${ch} ${eum(ch)}">${ch}<small>${sub}</small></button>`;
  const numKeys = () => `<div class="pzkeys">${range(9).map(i => key(ONES[i + 1], i + 1)).join('')}${key('十', 10)}<button class="pzk del" type="button" data-k="del" style="grid-column:span 2">지우기</button></div>`;
  const typed = (cur, k) => k === 'del' ? cur.slice(0, -1) : (cur + k).length > 3 ? cur : cur + k;
  const boardPx = () => Math.max(200, Math.min(430, innerHeight - (innerHeight <= 460 ? 106 : 150), innerWidth - 80));

  function frame(p, board, side) {
    const g = G(), k = KIND[p.kind];
    const m = g.modal(`<div class="mcard pz" role="dialog" aria-label="${k.name}"><button class="btn sm mclose" type="button" data-x>그만하기</button><h2>${k.name}<small>${LV[p.lv]}</small></h2><div class="pzmain"><div class="pzboard">${board}</div><div class="pzside">${side}<p class="pzmsg" role="status" aria-live="polite">천천히 생각해 봐요. 막히면 힌트를 눌러요!</p><div class="pzrow"><button class="btn sm" type="button" data-hint>힌트</button><button class="btn sm red" type="button" data-ok>확인</button></div></div></div></div>`);
    return { m, msg: t => { m.querySelector('.pzmsg').textContent = t; } };
  }
  // 푼 다음 답을 획순대로 쓴다. 나중에 쓰겠다고 하면 false
  async function writeAnswer(m, text, prompt) {
    m.hidden = true;   // 퍼즐 창이 쓰기 판 위로 비치거나 눌리지 않게
    for (const ch of [...new Set(text)]) { const r = await G().writePad(ch, { title: '답을 써요!', prompt, cancelText: '문제로 돌아가기' }); if (r && r.cancel) { m.hidden = false; return false; } }
    return true;
  }
  // 채우는 퍼즐(피라미드·스도쿠)이 함께 쓰는 진행
  function fillGame(p, o) {
    return new Promise(res => {
      const g = G(), { m, msg } = frame(p, o.board, o.side), cells = [...m.querySelectorAll('.pzcell')];
      const val = p.given.map(v => v ? o.show(v) : ''); let sel = -1, last = -1, tip = -1, busy = false;
      const draw = () => cells.forEach((c, i) => { c.firstChild.textContent = val[i]; c.classList.toggle('sel', i === sel); c.classList.toggle('same', sel >= 0 && i !== sel && o.near(sel, i)); c.setAttribute('aria-label', `${o.name(i)} ${val[i] || '빈칸'}`); });
      const clear = () => { tip = -1; cells.forEach(c => c.classList.remove('bad', 'tip')); };
      const nums = () => val.map(s => s ? (o.read(s) || -1) : 0);
      const select = i => { if (p.given[i]) return; sel = i; draw(); };
      const wrong = () => nums().map((v, i) => v && v !== p.sol[i] ? i : -1).filter(i => i >= 0);
      const markWrong = w => w.forEach(i => cells[i].classList.add('bad'));
      cells.forEach((c, i) => { c.onclick = () => { if (p.given[i]) return; g.AU.play('click'); clear(); select(i); }; });
      const press = k => { if (busy) return; if (sel < 0) { msg('먼저 채울 빈칸을 눌러요.'); return; } clear(); val[sel] = o.type(val[sel], k); last = sel; g.AU.play('click'); draw(); if (nums().every((v, i) => v === p.sol[i])) msg('다 채웠어요! 확인을 눌러 볼까요?'); };
      m.querySelectorAll('[data-k]').forEach(b => b.onclick = () => press(b.dataset.k));
      m.querySelector('[data-x]').onclick = () => { if (busy) return; g.AU.play('click'); g.closeModal(m); res(false); };
      m.querySelector('[data-hint]').onclick = () => {
        if (busy) return; g.AU.play('click'); const w = wrong();
        if (w.length) { clear(); markWrong(w.slice(0, 1)); select(w[0]); msg('여기 ✕ 표시한 칸부터 다시 생각해 봐요.'); return; }
        const s = o.step(nums()); if (!s) { msg('다 채웠어요! 확인을 눌러요.'); return; }
        if (tip === s.i) { clear(); val[s.i] = o.show(s.v); last = s.i; draw(); msg(`${o.show(s.v)}! 이렇게 하나씩 찾으면 돼요.`); return; }   // 같은 힌트를 한 번 더 누르면 채워 준다
        clear(); tip = s.i; select(s.i); s.by.forEach(i => { if (i !== s.i) cells[i].classList.add('tip'); }); msg(s.text + ' (한 번 더 누르면 채워 줘요)');
      };
      m.querySelector('[data-ok]').onclick = async () => {
        if (busy) return; const v = nums(), w = wrong(), empty = v.filter(x => !x).length; clear();
        if (w.length) { g.AU.play('miss'); markWrong(w); msg(`✕ 표시한 ${w.length}칸을 다시 생각해 봐요. 괜찮아요!`); return; }
        if (empty) { g.AU.play('click'); msg(`지금까지 다 맞았어요! 빈칸이 ${empty}개 남았어요.`); return; }
        busy = true; g.AU.play('learn'); const ok = await writeAnswer(m, o.final(last), o.finalPrompt); busy = false;
        if (!ok) { msg('다 풀었어요! 확인을 누르고 답을 쓰면 별을 받아요.'); return; }
        g.closeModal(m); res(true);
      };
      select(p.given.indexOf(0)); draw();
    });
  }
  function playPyramid(p) {
    const n = p.n, h = Math.min(64, Math.floor(boardPx() / n) - 6), w = Math.min(h * 1.7, Math.floor((Math.min(innerWidth - 80, 480)) / n) - 6);
    const board = `<div class="pzpyr" style="--w:${Math.floor(w)}px;--h:${h}px">${range(n).map(r => `<div>${range(r + 1).map(c => `<button type="button" class="pzcell ${p.given[at(r, c)] ? 'fix' : ''}"><span></span></button>`).join('')}</div>`).join('')}</div>`;
    const T = triples(n);
    return fillGame(p, {
      board, side: `<p>${KIND.pyr.rule}</p>${numKeys()}`, show: toHanja, read: fromHanja, type: typed, near: (a, b) => T.some(t => t.includes(a) && t.includes(b)),
      name: i => { let r = 0; while (at(r + 1, 0) <= i) r++; return `위에서 ${r + 1}번째 줄 ${i - at(r, 0) + 1}번째 칸`; },
      step: v => { const s = pyrStep(n, v); return s && Object.assign(s, { text: s.add ? '초록색 두 수를 더하면 이 칸이 나와요.' : '위의 초록색 수에서 옆의 초록색 수를 빼면 이 칸이 나와요.' }); },
      final: () => toHanja(p.sol[0]), finalPrompt: `맨 꼭대기의 수는 ${toHanja(p.sol[0])}! 획순대로 써요`
    });
  }
  function playSudoku(p) {
    const { n, bw, bh, syms } = SDK[p.lv], c = Math.floor(Math.min(boardPx(), n * 72) / n);
    const board = `<div class="pzsdk" style="--c:${c}px;grid-template-columns:repeat(${n},${c}px)">${range(n * n).map(i => { const x = i % n, y = Math.floor(i / n); return `<button type="button" class="pzcell ${p.given[i] ? 'fix' : ''} ${x % bw === bw - 1 && x < n - 1 ? 'rb' : ''} ${y % bh === bh - 1 && y < n - 1 ? 'bb' : ''}"><span></span></button>`; }).join('')}</div>`;
    const near = PEERS[p.lv], sub = (s, i) => n === 4 ? D().HANJA[s].eum : i + 1;
    return fillGame(p, {
      board, side: `<p><b>가로줄, 세로줄, 굵은 네모</b> 안에 <b>${n === 4 ? '東 西 南 北' : '一부터 ' + syms[n - 1] + '까지'}</b>가 한 번씩만 들어가요.</p><div class="pzkeys ${n > 4 ? 'k5' : ''}">${syms.map((s, i) => key(s, sub(s, i))).join('')}<button class="pzk del" type="button" data-k="del" ${n === 4 ? 'style="grid-column:span 4"' : ''}>지우기</button></div>`,
      show: v => syms[v - 1], read: s => syms.indexOf(s) + 1, type: (cur, k) => k === 'del' ? '' : k, near: (a, b) => near[a].includes(b), name: i => `${Math.floor(i / n) + 1}째 줄 ${i % n + 1}째 칸`,
      step: b => { const s = sdkStep(p.lv, b); return s && Object.assign(s, s.why === 'only' ? { by: near[s.i].filter(i => b[i]), text: '초록색 글자를 모두 빼고 나면 이 칸에 들어갈 글자는 하나뿐이에요.' } : { by: s.unit, text: `초록색 ${s.why}에서 아직 없는 글자 가운데, 이 칸에만 들어갈 수 있는 글자가 있어요.` }); },
      final: last => syms[p.sol[last >= 0 ? last : p.given.indexOf(0)] - 1], finalPrompt: '마지막에 채운 글자를 획순대로 써요'
    });
  }
  function playCount(p) {
    return new Promise(res => {
      const g = G(), gr = p.g, u = Math.floor(Math.min(boardPx() / gr.h, Math.min(400, innerWidth - 80) / gr.w, 100)), P = 6, W = gr.w * u + P * 2, H = gr.h * u + P * 2;
      const ln = []; gr.H.forEach((a, y) => a.forEach((on, x) => on && ln.push(`M${P + x * u} ${P + y * u}h${u}`))); gr.V.forEach((a, y) => a.forEach((on, x) => on && ln.push(`M${P + x * u} ${P + y * u}v${u}`)));
      const what = p.square ? '정사각형' : '네모';
      const { m, msg } = frame(p, `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="선으로 그린 네모 그림"><path d="${ln.join('')}" stroke="#1d1714" stroke-width="5" stroke-linecap="square" fill="none"/><rect data-hl rx="3" fill="rgba(242,182,48,.45)" stroke="#d6302f" stroke-width="6" visibility="hidden"/></svg>`,
        `<p>그림에서 크고 작은 <b>${what}</b>${p.square ? '은' : '는'} 모두 몇 개일까요?</p><p class="note">${p.square ? '가로와 세로의 길이가 같은 네모만 세요.' : '정사각형과 길쭉한 직사각형을 모두 세요.'}</p><div class="pzans" aria-live="polite"><span></span><small></small></div>${numKeys()}`);
      let cur = '', hint = 0, timer = 0, busy = false; const hl = m.querySelector('[data-hl]');
      const sizes = [...new Set(p.boxes.map(b => b[2] * b[3]))].map(s => p.boxes.filter(b => b[2] * b[3] === s));
      const draw = () => { const n = fromHanja(cur); m.querySelector('.pzans span').textContent = cur || '?'; m.querySelector('.pzans small').textContent = cur ? (n ? n + '개' : '이런 수는 없어요') : '몇 개?'; };
      const stop = () => { clearInterval(timer); hl.setAttribute('visibility', 'hidden'); };
      const end = r => { stop(); g.closeModal(m); res(r); };
      m.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { if (busy) return; g.AU.play('click'); cur = typed(cur, b.dataset.k); draw(); });
      m.querySelector('[data-x]').onclick = () => { if (busy) return; g.AU.play('click'); end(false); };
      m.querySelector('[data-hint]').onclick = () => {
        if (busy) return; g.AU.play('click'); stop();
        if (!hint) { hint = 1; msg(`가장 작은 ${what}부터 크기별로 나누어 세고, 마지막에 모두 더해요. 한 번 더 누르면 하나씩 보여 줘요.`); return; }
        const set = sizes[(hint - 1) % sizes.length], size = set[0][2] * set[0][3]; hint++; let i = 0;
        const next = () => { if (i >= set.length) { stop(); msg(`작은 칸 ${size}개 크기의 ${what}: 모두 ${set.length}개! 다른 크기도 세어 볼까요?`); return; } const [x, y, w, h] = set[i++]; Object.entries({ x: P + x * u, y: P + y * u, width: w * u, height: h * u, visibility: 'visible' }).forEach(([k, v]) => hl.setAttribute(k, v)); msg(`작은 칸 ${size}개 크기의 ${what}: ${i}개째`); };
        next(); timer = setInterval(next, 750);
      };
      m.querySelector('[data-ok]').onclick = async () => {
        if (busy) return; const n = fromHanja(cur); stop();
        if (!n) { g.AU.play('click'); msg('숫자 한자를 눌러 답을 넣어요. 열둘은 十, 二를 차례로 눌러요.'); return; }
        if (n !== p.answer) { g.AU.play('miss'); msg(n < p.answer ? '아직 숨어 있는 네모가 있어요! 큰 네모도 찾아봐요.' : '두 번 센 네모가 있나 봐요. 크기별로 나누어 다시 세어 봐요.'); return; }
        busy = true; g.AU.play('learn'); const ok = await writeAnswer(m, cur, `정답은 ${cur}! 획순대로 써요`); busy = false;
        if (!ok) { msg('정답이에요! 확인을 누르고 답을 쓰면 별을 받아요.'); return; }
        end(true);
      };
      draw();
    });
  }
  const PLAY = { pyr: playPyramid, cnt: playCount, sdk: playSudoku };

  // ---------- 고르기 화면 ----------
  function hub() {
    return new Promise(res => {
      const g = G(), s = stars(g.S);
      const m = g.modal(`<div class="mcard pz" role="dialog" aria-label="천재 퍼즐"><button class="btn sm mclose" type="button" data-x>닫기</button><h2>천재 퍼즐</h2><div class="pzhub">${Object.entries(KIND).map(([k, v]) => `<div class="pzc"><i aria-hidden="true">${v.ico}</i><b>${v.name}</b>${LV.map((l, i) => `<button class="btn sm ${['', 'gold', 'red'][i]}" type="button" data-p="${k}" data-l="${i}"><span>${l}</span><small>★ ${s[k][i]}</small></button>`).join('')}</div>`).join('')}</div><p class="note">할 때마다 새 문제가 나와요. 문제를 풀고 답을 한자로 쓰면 별을 받아요.${hasSave(g.S) ? '' : ' 모험을 시작하면 별이 저장돼요.'}</p></div>`);
      m.querySelector('[data-x]').onclick = () => { g.AU.play('click'); g.closeModal(m); res(null); };
      m.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { g.AU.play('click'); g.closeModal(m); res([b.dataset.p, +b.dataset.l]); });
    });
  }
  async function play(kind, lv, made) {
    const g = G(), p = made || MAKE[kind](lv); window.PUZZLE.cur = p;   // cur: 시험용
    if (!(await PLAY[kind](p))) return false;
    stars(g.S)[kind][lv]++; const coins = lv + 1, inGame = hasSave(g.S);
    if (inGame) { g.S.coins = (g.S.coins || 0) + coins; g.save(); g.updateHud(); }
    g.AU.play('level'); return inGame ? coins : 0;
  }
  async function open() {
    for (let c = await hub(); c; c = await hub()) for (let again = 1; again === 1;) {
      const r = await play(c[0], c[1]); if (r === false) break;
      const next = c[1] < 2 ? [{ t: LV[c[1] + 1] + '에 도전!', v: 2, c: 'red' }] : [];
      again = AUTO ? 0 : await G().ask(`<h2>정답이에요!</h2><p>${KIND[c[0]].name} ${LV[c[1]]} 별 하나를 받았어요.${r ? ` 동전도 ${r}개!` : ''}</p>`, [{ t: '한 문제 더', v: 1, c: 'gold' }, ...next, { t: '다른 퍼즐', v: 0 }]);
      if (again === 2) { c[1]++; again = 1; }
    }
  }

  window.PUZZLE = { LOGIC, open, play };
  // 처음 화면 단추
  const tm = document.querySelector('#title .tmenu');
  if (tm) { const b = document.createElement('button'); b.className = 'btn'; b.id = 'bPuzzle'; b.type = 'button'; b.textContent = '천재 퍼즐'; b.onclick = () => { G().AU.start(); G().AU.play('click'); open(); }; tm.appendChild(b); }
  // 우리 집 퍼즐 책상
  window.SPOT_FN = window.SPOT_FN || {}; window.SPOT_FN.puzzle = () => AUTO ? Promise.resolve() : open();
  if (window.TIPS) window.TIPS.list.push({ id: 'puzzle', when: (S, E) => E.area.id === 'home', text: '현관 옆 퍼즐 책상에서 피라미드, 네모 세기, 스도쿠를 풀 수 있어!' });
  window.GAME_PACKS = window.GAME_PACKS || [];
  window.GAME_PACKS.push({
    id: 'puzzles', version: 1,
    extend: { home: { props: () => [['puzzledesk', 4.6, 8.3, 0]], spots: [{ id: 'puzzle', type: 'puzzle', x: 4.6, z: 6.9, r: 1.6, free: false, label: '천재 퍼즐 풀기' }] } },
    props: {
      puzzledesk: () => {
        const M = window.MODELS, g = new window.THREE.Group();
        M.put(g, M.BOX(2.2, 0.12, 1.2, '#b98650'), [0, 0.8, 0]);
        [[-0.95, -0.45], [0.95, -0.45], [-0.95, 0.45], [0.95, 0.45]].forEach(([x, z]) => M.put(g, M.BOX(0.12, 0.76, 0.12, '#8a5a34'), [x, 0.38, z]));
        range(9).forEach(i => M.put(g, M.BOX(0.2, 0.05, 0.2, ['#ff7a6a', '#ffd23f', '#6cc35a', '#4fb3ff'][(i * 3 + Math.floor(i / 3)) % 4]), [-0.75 + (i % 3) * 0.23, 0.9, -0.23 + Math.floor(i / 3) * 0.23]));
        [[0, 0], [1, 0], [2, 0], [0.5, 1], [1.5, 1], [1, 2]].forEach(([x, y]) => M.put(g, M.BOX(0.24, 0.24, 0.24, ['#f2b630', '#e8552b', '#2f8fdc'][y]), [0.3 + x * 0.26, 0.99 + y * 0.25, 0]));
        g.userData.box = [2.2, 1.2]; return g;
      }
    }
  });
})();
