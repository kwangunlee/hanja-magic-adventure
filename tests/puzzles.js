// 천재 퍼즐: ① 문제를 많이 만들어 답이 하나뿐인지 따로 확인 ② 브라우저에서 세 가지 퍼즐을 눌러서 풀기 (화면 사진은 PZ/에)
// 한 부분만: node tests/puzzles.js logic | play | write | home  (서로 상관없으니 동시에 돌려도 된다)
const PART = process.argv[2] || 'all', on = k => PART === 'all' || PART === k;
const path = require('path'), fs = require('fs'), problems = [];
const need = (ok, t) => { if (!ok && !problems.includes(t)) problems.push(t); };
global.window = {}; require(path.join(__dirname, '../js/puzzles.js'));
const L = window.PUZZLE.LOGIC;

for (let n = 1; n < 100; n++) need(L.fromHanja(L.toHanja(n)) === n, '숫자 바꾸기 ' + n);
need(L.toHanja(12) === '十二' && L.toHanja(20) === '二十' && L.fromHanja('十十') === null, '숫자 쓰기');
// 피라미드: 아랫줄에 올 수 있는 수를 모두 넣어 보며 답의 개수를 센다
function pyrCount(p) {
  const n = p.n, base = n * (n - 1) / 2, top = Math.max(...p.sol); let cnt = 0; const row = Array(n);
  const go = c => { if (cnt > 1) return; if (c === n) { let r = row, ok = true; for (let k = n - 1; k >= 0 && ok; k--) { ok = r.every((v, i) => !p.given[k * (k + 1) / 2 + i] || p.given[k * (k + 1) / 2 + i] === v); r = r.slice(1).map((v, i) => v + r[i]); } if (ok) cnt++; return; }
    const g = p.given[base + c]; for (let v = g || 1; v <= (g || Math.min(top, n > 4 ? 14 : 40)); v++) { row[c] = v; const up = p.given[base - (n - 1) + c - 1]; if (c && up && row[c - 1] + v !== up) continue; go(c + 1); } };
  go(0); return cnt;
}
for (let lv = 0; lv < 3; lv++) for (let k = 0; k < [300, 60, 12][lv]; k++) { const p = L.MAKE.pyr(lv); need(pyrCount(p) === 1, '피라미드 답이 하나가 아님 lv' + lv); need(L.triples(p.n).every(([a, b, c]) => p.sol[a] === p.sol[b] + p.sol[c]), '피라미드 덧셈'); need(p.sol[0] < 100 && !p.given[0], '피라미드 꼭대기'); }
// 네모 세기: 널리 알려진 답
const cnt = (w, h, sq) => L.boxesOf(L.gridOf(w, h), sq).length;
need(cnt(2, 2, true) === 5 && cnt(3, 3, true) === 14 && cnt(4, 4, true) === 30, '정사각형 공식'); need(cnt(2, 2, false) === 9 && cnt(3, 3, false) === 36, '직사각형 공식');
need(L.boxesOf(L.gridOf(3, 3, [[0, 0]]), true).length === 11, '모서리 뺀 3×3');
for (let lv = 0; lv < 3; lv++) for (let k = 0; k < 300; k++) { const p = L.MAKE.cnt(lv); need(!L.dangling(p.g), '끝이 뜬 선'); need(p.answer >= 4 && p.answer <= 40, '네모 개수'); }
// 스도쿠: 하나씩 넣어 보는 다른 방법으로 답의 개수를 센다
function sdkCount(lv, b) {
  const n = L.SDK[lv].n; b = b.slice(); let c = 0;
  const opts = i => { const s = new Set(L.UNITS[lv].filter(u => u.c.includes(i)).flatMap(u => u.c.map(x => b[x]))), o = []; for (let v = 1; v <= n; v++) if (!s.has(v)) o.push(v); return o; };
  const go = () => { let bi = -1, bo = null; for (let i = 0; i < b.length; i++) if (!b[i]) { const o = opts(i); if (!bo || o.length < bo.length) { bi = i; bo = o; } } if (bi < 0) { c++; return; } for (const v of bo) { b[bi] = v; go(); if (c > 1) return; } b[bi] = 0; };
  go(); return c;
}
let slow = 0;
for (let lv = 0; lv < 3; lv++) for (let k = 0; k < [300, 100, 30][lv]; k++) { const t = Date.now(), p = L.MAKE.sdk(lv); slow = Math.max(slow, Date.now() - t); need(L.UNITS[lv].every(u => new Set(u.c.map(i => p.sol[i])).size === L.SDK[lv].n), '스도쿠 답이 규칙에 어긋남 lv' + lv); need(sdkCount(lv, p.given) === 1, '스도쿠 답이 하나가 아님 lv' + lv); need(p.given.every((v, i) => !v || v === p.sol[i]), '스도쿠 주어진 글자'); }
console.log('만들기 시험:', problems.length ? problems.join(', ') : '문제 없음', '· 스도쿠 만드는 데 가장 오래 걸린 시간', slow + 'ms');
if (PART === 'logic') process.exit(problems.length ? 1 : 0);

const { chromium } = require('playwright'), OUT = 'PZ/'; fs.mkdirSync(OUT, { recursive: true });
const URL = (process.env.GAME_URL || 'http://127.0.0.1:8765') + '/index.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 560 } });
  p.on('pageerror', e => need(false, 'pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) need(false, 'console: ' + m.text().slice(0, 200)); });
  await p.route(/cdn\.jsdelivr\.net/, r => r.abort());
  p.setDefaultTimeout(15000);
  const tap = s => p.evaluate(s => { const e = document.querySelector('#ov .modal:last-child ' + s); if (!e) throw new Error('단추 없음 ' + s); e.click(); }, s);   // 빠르게 많이 누를 때
  const click = s => p.click('#ov .modal:last-child ' + s);
  const solve = async kind => {   // 화면의 단추만 눌러서 푼다
    if (kind === 'cnt') { for (const ch of await p.evaluate(() => [...window.PUZZLE.LOGIC.toHanja(window.PUZZLE.cur.answer)])) await tap(`[data-k="${ch}"]`); return; }
    const todo = await p.evaluate(() => { const q = window.PUZZLE.cur, L = window.PUZZLE.LOGIC; return q.given.map((v, i) => v ? null : [i, q.kind === 'pyr' ? [...L.toHanja(q.sol[i])] : [L.SDK[q.lv].syms[q.sol[i] - 1]]]).filter(Boolean); });
    for (const [i, chs] of todo) { await p.evaluate(i => document.querySelectorAll('#ov .pzcell')[i].click(), i); for (const ch of chs) await tap(`[data-k="${ch}"]`); }
  };
  const fits = async w => need(await p.evaluate(() => { const c = document.querySelector('.pz'); return c.scrollWidth <= c.clientWidth + 1 && c.scrollHeight <= c.clientHeight + 1; }), '화면에 다 안 들어감 ' + w);
  // 쓰기를 건너뛰는 시험 모드로 아홉 가지 모두
  if (on('play')) {
  await p.goto(URL + '?autotest&lowgfx'); await p.waitForSelector('#bPuzzle', { state: 'visible' }); await p.waitForTimeout(1500); await p.click('#bPuzzle'); await p.screenshot({ path: OUT + 'hub.png' });
  for (const kind of ['pyr', 'cnt', 'sdk']) for (const lv of [0, 1, 2]) {
    await tap(`[data-p="${kind}"][data-l="${lv}"]`); await p.waitForSelector('.pzmain');
    await tap('[data-hint]'); await p.screenshot({ path: `${OUT}${kind}-${lv}.png` });
    if (kind !== 'cnt') { need(await p.evaluate(() => { const t = [...document.querySelectorAll('.pzcell.tip')]; return t.length > 0 && t.every(c => getComputedStyle(c).backgroundColor === 'rgb(169, 220, 140)'); }), '힌트 칸이 초록색이 아님'); await tap('[data-hint]'); need(await p.evaluate(() => [...document.querySelectorAll('.pzcell:not(.fix)')].some(c => c.textContent)), '힌트가 채워 주지 않음'); for (let i = 0; i < 3; i++) await tap('[data-k="del"]'); }
    await fits(kind + '-' + lv);
    await solve(kind); await tap('[data-ok]'); await p.waitForSelector('.pzhub', { timeout: 5000 });
  }
  need(await p.evaluate(() => JSON.stringify(window.GAME_API.S.puzzles)) === '{"pyr":[1,1,1],"cnt":[1,1,1],"sdk":[1,1,1]}', '별 세기');
  need(await p.evaluate(() => !localStorage.getItem('hanja-adventure-2')), '모험 전에 저장이 생김');
  await tap('[data-x]');
  }
  // 진짜 쓰기: 네모 하나짜리 문제를 틀렸다가 맞히고 一을 긋는다
  if (on('write') || on('home')) { await p.goto(URL + '?lowgfx'); await p.waitForSelector('#bPuzzle', { state: 'visible' }); await p.waitForTimeout(1500); }
  if (on('write')) {
  await p.evaluate(() => { const L = window.PUZZLE.LOGIC, g = L.gridOf(1, 1); window.done = null; window.PUZZLE.play('cnt', 0, { kind: 'cnt', lv: 0, g, square: true, boxes: L.boxesOf(g, true), answer: 1 }).then(r => { window.done = r; }); });
  await click('[data-k="二"]'); await click('[data-ok]'); need(/두 번 센/.test(await p.textContent('.pzmsg')), '틀린 답 안내'); await click('[data-k="del"]'); await click('[data-k="一"]'); await click('[data-ok]');
  await p.waitForSelector('#wCancel'); await click('#wCancel'); need(await p.evaluate(() => window.done === null && !!document.querySelector('.pzmain')), '쓰기 그만두면 문제로 돌아오기');
  await click('[data-ok]'); await p.waitForSelector('#pad svg'); await p.waitForTimeout(900); const r = await p.locator('#pad').boundingBox(); await p.screenshot({ path: OUT + 'write.png' });
  await p.mouse.move(r.x + r.width * 0.12, r.y + r.height * 0.5); await p.mouse.down(); await p.mouse.move(r.x + r.width * 0.9, r.y + r.height * 0.47, { steps: 14 }); await p.mouse.up();
  await p.waitForFunction(() => window.done !== null, null, { timeout: 6000 }).catch(() => need(false, '一을 썼는데 끝나지 않음'));
  // 작은 휴대 전화 화면
  await p.setViewportSize({ width: 740, height: 360 });
  for (const k of ['pyr', 'cnt', 'sdk']) { await p.evaluate(k => { window.PUZZLE.play(k, 2); }, k); await p.waitForTimeout(200); await fits('휴대 전화 ' + k); await p.screenshot({ path: `${OUT}phone-${k}.png` }); await click('[data-x]'); }
  await p.setViewportSize({ width: 1000, height: 560 });
  }
  // 우리 집 퍼즐 책상에서 열기
  if (on('home')) {
  await p.evaluate(() => { const S = window.__game.S; Object.assign(S.flags, { p_done: 1, home_visit: 1, got_bag: 1, 'en:home_first': 1 }); S.learned.push('一'); return window.__game.enterArea('home', 'start'); }); await p.waitForTimeout(3500);
  await p.evaluate(() => { const E = window.ENGINE.E, n = E.ents.find(e => e.id === 'puzzle'); E.hero.position.set(n.x, 0, n.z); }); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + 'desk.png' });
  await p.evaluate(() => { window.__game.interact(window.ENGINE.E.ents.find(e => e.id === 'puzzle')); }); await p.waitForSelector('.pzhub', { timeout: 4000 }).catch(() => need(false, '퍼즐 책상이 안 열림'));
  }
  console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : '모두 통과'); await b.close(); process.exit(problems.length ? 1 : 0);
})().catch(e => { console.log('PROBLEMS:', problems.join('\n'), '\n', e.message); process.exit(1); });
