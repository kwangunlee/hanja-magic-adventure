// 빠른 전체 진행 시험: node auto.js OUTDIR
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 800, height: 450 } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await p.route(/cdn\.jsdelivr\.net|fonts\.g/, r => r.abort());
  await p.goto('' + (process.env.GAME_URL || 'http://127.0.0.1:8765') + '/index.html?lowgfx&autotest');
  await p.waitForTimeout(2500);
  await p.click('#bNew'); await p.fill('#nm', '하람'); await p.click('#newForm button[type=submit]');
  await p.waitForTimeout(1500);
  const t0 = Date.now(); let lastStep = '', stuck = 0, phase = 'main', shots = 0;
  const snap = async n => { shots++; await p.screenshot({ path: `${OUT}/${String(shots).padStart(2, '0')}-${n}.png` }); };
  for (let it = 0; it < 4000; it++) {
    const r = await p.evaluate((phase) => {
      const G = window.__game, EN = window.ENGINE, E = EN.E, S = G.S;
      if (G.depth || EN.mode !== 'explore' || !document.querySelector('#ov').hidden) return { busy: 1 };
      const tp = (x, z) => { E.hero.position.set(x, 0, z); E.target = null; };
      const go = (x, z) => { tp(x, z); const n = EN.nearest(); if (n) { G.interact(n); return n.kind + ':' + n.id; } return 'moved'; };
      if (phase === 'main') {
        const s = G.mainStep(); if (!s || s.done === 'never') return { done: 1 };
        let at = s.at && s.at[S.area];
        if (at === 'dir') { const d = G.PK.areas.gp.dirs.find(x => !S.flags['dir:' + x.ch]); const foe = E.ents.find(e => e.kind === 'foe' && d && Math.hypot(e.x - d.x, e.z - d.z) < 9); if (foe) { tp(foe.x + 0.5, foe.z); return { step: s.t, act: 'foe ' + foe.id }; } at = d ? [d.x, d.z] : null; }
        if (!at && S.area !== 'gp') { const h = E.ents.find(e => e.kind === 'portal' && e.data.to === 'gp'); if (h) at = [h.x, h.z]; }
        if (!at) return { step: s.t, act: 'no target in ' + S.area };
        if (S.area !== 'gp') { const ob = E.ents.filter(e => e.kind === 'obstacle' && e.x < at[0] - 1).sort((a, b) => a.x - b.x)[0]; if (ob) return { step: s.t, act: go(ob.x - 2.4, ob.z) }; }
        return { step: s.t, act: go(at[0] + 0.6, at[1] + 0.6) };
      }
      // 곁가지: 주민 부탁과 글자 비석, 장애물을 모두 확인
      if (S.area !== 'gp') { const h = E.ents.find(e => e.kind === 'portal' && e.data.to === 'gp'); if (h) return { act: go(h.x, h.z) }; }
      const todo = [];
      const talk = (id, flag) => { const n = E.ents.find(e => e.kind === 'npc' && e.id === id); if (n && !S.flags[flag]) todo.push(['npc ' + id, n.x + 1.2, n.z + 1.2]); };
      E.ents.filter(e => e.kind === 'foe' && e.data.once).forEach(f => todo.push(['foe ' + f.id, f.x + 0.4, f.z]));
      talk('elder', 'teach_kyo'); talk('kong', 'q_kong'); talk('grandma', 'q_gm2'); talk('guard', 'q_guard'); talk('coach', 'q_coach');
      E.ents.filter(e => e.kind === 'obstacle' && !(e.data.kind === 'hole' && window.__usedHole)).forEach(o => { if (o.data.kind === 'hole') window.__usedHole = 1; todo.push(['ob ' + o.id, o.x + 1.5, o.z]); });
      E.ents.filter(e => e.kind === 'stele' && !e.found).forEach(st => todo.push(['stele ' + st.data.ch, st.x + 0.5, st.z + 1.4]));
      if (!todo.length) { // 글월나라 비석도 확인
        const regions = ['fire', 'river', 'forest', 'mountain', 'sky', 'castle'];
        const left = regions.find(id => (G.PK.areas[id].steles || []).some(st => !S.learned.includes(st.ch)));
        if (left) { G.enterArea(left, 'start'); return { act: 'enter ' + left }; }
        return { done: 1 };
      }
      const [lbl, x, z] = todo[0];
      if (lbl.startsWith('foe')) { tp(x, z); return { act: lbl }; }
      return { act: lbl + ' -> ' + go(x, z) };
    }, phase);
    if (r.busy) { await p.waitForTimeout(200); continue; }
    if (r.done) {
      if (phase === 'main') { await snap('main-done'); phase = 'side'; console.log('MAIN DONE in', Math.round((Date.now() - t0) / 1000), 's'); continue; }
      break;
    }
    // 지역 안 비석: 다른 지역이면 그 지역 비석 찾기
    if (phase === 'side' && r.act && r.act.startsWith('enter')) {
      await p.waitForTimeout(1500);
      for (let k = 0; k < 8; k++) {
        const a = await p.evaluate(() => { const G = window.__game, EN = window.ENGINE, E = EN.E; if (G.depth || EN.mode !== 'explore') return 'busy'; const st = E.ents.find(e => e.kind === 'stele' && !e.found); if (!st) { const h = E.ents.find(e => e.kind === 'portal' && e.data.to === 'gp'); E.hero.position.set(h.x, 0, h.z); G.interact(EN.nearest()); return 'home'; } E.hero.position.set(st.x + 0.5, 0, st.z + 1.4); const n = EN.nearest(); if (n) G.interact(n); return 'stele ' + st.data.ch; });
        await p.waitForTimeout(1200); if (a === 'home') break;
      }
      continue;
    }
    const key = (r.step || '') + '|' + r.act;
    if (key === lastStep) stuck++; else { stuck = 0; lastStep = key; console.log(Math.round((Date.now() - t0) / 1000) + 's', phase, r.step || '', '::', r.act); if (/area|enter|portal/.test(r.act)) await snap(phase + '-' + shots); }
    if (stuck > 25) { await snap('stuck'); console.log('STUCK', key); break; }
    await p.waitForTimeout(500);
  }
  await snap('end');
  const res = await p.evaluate(() => ({ S: window.__game.S, log: window.__log, missing: DATA.ORDER.filter(c => !__game.S.learned.includes(c)) }));
  fs.writeFileSync(OUT + '/transcript.txt', res.log.join('\n'));
  console.log('AREA', res.S.area, 'LV', res.S.lv, 'LEARNED', res.S.learned.length, res.S.learned.join(''), 'PARTY', res.S.party.join(','));
  console.log('FLAGS', Object.keys(res.S.flags).filter(f => /^c\ddone|done$|_done$/.test(f)).join(' '));
  console.log('ERRORS', errs.length ? [...new Set(errs)].slice(0, 15).join('\n') : 'none');
  await b.close();
  if (errs.length || !res.S.flags.done || res.missing.length) throw new Error('미완료 · 남은 글자 ' + res.missing.join(''));
})();
