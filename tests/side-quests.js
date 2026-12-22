// 생활 곁가지 이야기 따라가기: 수첩의 단계 위치로 가서 상호작용
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 520 } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  await p.route(/cdn\.jsdelivr\.net/, r => r.abort());
  await p.goto('' + (process.env.GAME_URL || 'http://127.0.0.1:8765') + '/index.html?autotest&lowgfx'); await p.waitForTimeout(2500);
  await p.click('#bNew'); await p.fill('#nm', '하람'); await p.click('#newForm button[type=submit]');
  await p.waitForFunction(() => window.__game.S.flags.p_done && !window.__game.depth && window.ENGINE.mode === 'explore', null, { timeout: 60000 });
  await p.evaluate(() => { window.__game.S.coins = 10; });
  const ids = ['home', 'rides', 'fishing', 'bugs', 'arcade'];
  let lastAct = '';
  for (let it = 0; it < 80; it++) {
    const r = await p.evaluate(ids => {
      const G = window.__game, EN = window.ENGINE, E = EN.E, S = G.S;
      if (G.depth || EN.mode !== 'explore' || !document.getElementById('ov').hidden) return { busy: 1 };
      const reqOk = q => !q || (Array.isArray(q) ? q : [q]).every(x => x[0] === '!' ? !S.flags[x.slice(1)] : S.flags[x]);
      for (const id of ids) { const q = G.PK.quests.find(x => x.id === id); if (!q || !reqOk(q.req)) continue; const st = q.steps.find(x => !S.flags[x.done] && reqOk(x.req)); if (!st) continue;
        const areas = Object.keys(st.at); let a = areas.find(k => k === S.area);
        if (!a) { const want = areas[0]; if (S.area !== 'gp') { const ex = E.ents.find(e => e.kind === 'spot' && e.data.to === 'gp') || E.ents.find(e => e.kind === 'portal' && e.data.to === 'gp'); if (ex) { E.hero.position.set(ex.x, 0, ex.z); G.interact(ex); return { q: id, step: st.t, act: 'exit ' + S.area }; } }
          const door = E.ents.find(e => e.kind === 'spot' && e.data.to === want); if (door) { E.hero.position.set(door.x, 0, door.z); G.interact(door); return { q: id, step: st.t, act: 'enter ' + want }; }
          return { q: id, step: st.t, act: 'no way to ' + want }; }
        const [x, z] = st.at[a];
        // 그 자리 가까이의 곤충이나 물건
        let en = E.ents.filter(e => ['spot', 'ride', 'bug', 'npc'].includes(e.kind)).filter(e => Math.hypot(e.x - x, e.z - z) < (st.done === 'caught_bug' ? 25 : 4)).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
        if (st.done === 'caught_bug') en = E.ents.find(e => e.kind === 'bug') || en;
        if (!en) return { q: id, step: st.t, act: 'nothing near ' + x + ',' + z };
        E.hero.position.set(en.x, 0, en.z + 0.3); G.interact(en); return { q: id, step: st.t, act: en.kind + ':' + en.id };
      }
      return { done: 1 };
    }, ids);
    if (r.busy) { await p.waitForTimeout(250); continue; }
    if (r.done) break;
    if (r.act !== lastAct) console.log(r.q, '|', r.step, '::', r.act); lastAct = r.act;
    await p.waitForTimeout(700);
  }
  const res = await p.evaluate(() => { const S = window.__game.S; return { flags: ['home_visit', 'got_bag', 'got_rod', 'got_net', 'ride_skate', 'ride_kick', 'ride_bike', 'caught_fish', 'tank_fish', 'caught_bug', 'show_bug', 'arcade_visit', 'won_plush', 'deco_done'].filter(f => !S.flags[f]).join(' ') || 'all done', bag: S.bag.map(i => i.id).join(','), home: S.home, coins: S.coins, area: S.area }; });
  console.log('missing flags:', res.flags); console.log('bag:', res.bag, 'coins', res.coins, 'area', res.area, 'home', JSON.stringify(res.home));
  console.log('log tail:', (await p.evaluate(() => window.__log.filter(l => /잡음|얻었다|알림/.test(l)).slice(-12).join(' / '))));
  console.log('errors:', errs.length ? errs.join('\n') : 'none');
  await b.close();
})();
