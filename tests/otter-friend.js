const { chromium } = require('playwright');
const OUT = 'FR/'; require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 560 } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); if (m.type() === 'warning' && !/GL Driver|sigmaRadians/.test(m.text())) errs.push('warn: ' + m.text().slice(0, 200)); });
  await p.route(/cdn\.jsdelivr\.net/, r => r.abort());
  await p.goto('' + (process.env.GAME_URL || 'http://127.0.0.1:8765') + '/index.html?autotest&lowgfx'); await p.waitForTimeout(2500);
  await p.click('#bNew'); await p.fill('#nm', '하람'); await p.click('#newForm button[type=submit]');
  await p.waitForFunction(() => window.__game.S.flags.p_done && !window.__game.depth && window.ENGINE.mode === 'explore', null, { timeout: 60000 });
  await p.evaluate(() => {
    const S = window.__game.S; Object.assign(S.flags, { home_visit: 1, got_bag: 1, got_rod: 1, got_net: 1, got_camera: 1, otter_meet: 1, otter_tracks: 1, otter_photo: 1, otter_done: 1, sneak_tip: 1, 'en:home_first': 1 });
    if (!S.learned.includes('水')) S.learned.push('水');
    S.area = 'gp'; S.pos = [93, -8]; S.time = 18 * 60; S.weather = { k: 'clear', until: 1e9 }; S.saved = Date.now() + 1e6;
    S.otter = { heart: 22, lv: 1, day: {}, dd: 0, follow: false, home: false, trash: [] }; S.flags.fr1 = 1;
    S.bag.push({ k: 'fish', id: 'pirami', cm: 12 }, { k: 'fish', id: 'bungeo', cm: 20 });
    localStorage.setItem(window.ADVENTURE_PREVIEW ? 'hanja-preview-95' : 'hanja-adventure-2', JSON.stringify(S));
  });
  await p.goto('' + (process.env.GAME_URL || 'http://127.0.0.1:8765') + '/index.html?nopost'); await p.waitForTimeout(2500); await p.click('#bCont'); await p.waitForTimeout(3000);
  const through = async (max = 40, choose) => { for (let i = 0; i < max; i++) { const ov = await p.$$('#ov:not([hidden]) [data-i]'); if (ov.length) { let k = 0; if (choose) { const txt = await Promise.all(ov.map(o => o.textContent())); const j = txt.findIndex(t => t.includes(choose)); if (j >= 0) { k = j; choose = null; } } await ov[k].click(); await p.waitForTimeout(400); continue; } if (await p.evaluate(() => !document.getElementById('dlg').hidden)) { await p.mouse.click(500, 470); await p.waitForTimeout(300); continue; } if (!(await p.evaluate(() => window.__game.depth))) break; await p.waitForTimeout(300); } };
  const otter = async (choose, shot) => { await p.evaluate(() => { const G = window.__game, E = window.ENGINE.E, o = window.WILD.list().find(a => a.id === 'otter'); if (!window.OTTER.state().follow) { o.w.alarm = 0; o.w.under = false; if (o.w.st === 'dive') o.w.st = 'swim'; } E.hero.position.set(o.x - 3.5, 0, o.z + 1); G.interact(o); }); await p.waitForSelector('#ov:not([hidden]) [data-i]', { timeout: 8000 }).catch(() => { }); await p.waitForTimeout(400); if (shot) await p.screenshot({ path: OUT + shot + '.png' }); await through(40, choose); await p.waitForTimeout(400); };
  const talkTo = async id => { await p.evaluate(id => { const G = window.__game, E = window.ENGINE.E, n = E.ents.find(e => e.id === id); E.hero.position.set(n.x + 1, 0, n.z + 1.2); G.interact(n); }, id); await p.waitForTimeout(500); await through(); await p.waitForTimeout(400); };
  const st = async tag => console.log(tag, JSON.stringify(await p.evaluate(() => { const S = window.__game.S, o = S.otter; return { heart: o.heart, lv: o.lv, follow: o.follow, home: o.home, fr: ['fr1', 'fr2', 'fr2_told', 'fr3', 'fr4', 'fr4_told', 'fr5', 'fr5_told', 'otter_gift', 'otter_talk', 'otter_m1', 'baby_found', 'otter_m1_done', 'otter_m2', 'otter_m2_clean', 'otter_m2_done', 'clean_stream', 'otter_m3', 'otter_m3_done', 'otter_cheer', 'otter_visit', 'otter_night', 'won_plush'].filter(f => S.flags[f]).join(','), bag: S.bag.map(i => i.id).join(','), ents: window.ENGINE.E.ents.filter(e => /otter|otrash/.test(e.kind) && e.kind !== 'animal').map(e => e.kind + (e.hidden ? '-' : '')).join(','), area: S.area, energy: S.energy }; })));
  await otter('인사하기', '1-menu'); await st('greet');
  await p.evaluate(() => window.OTTER.gain(4)); await p.waitForTimeout(500); await st('lv2');
  await talkTo('ranger'); await st('ranger fr2');
  await otter('물고기 주기'); await p.waitForTimeout(3500); await p.screenshot({ path: OUT + '2-feed.png' }); await st('fed');
  await p.evaluate(() => window.OTTER.gain(40)); await p.waitForTimeout(500); await p.evaluate(() => window.__game.refreshArea()); await p.waitForTimeout(2500); await st('lv4');
  await p.evaluate(() => { const G = window.__game, E = window.ENGINE.E, g = E.ents.find(e => e.kind === 'ottergift'); if (g) { E.hero.position.set(g.x + 0.5, 0, g.z + 0.5); G.interact(g); } }); await p.waitForTimeout(800); await p.screenshot({ path: OUT + '3-gift.png' }); await through(); await st('gift');
  await talkTo('ranger'); await st('ranger fr4');
  await p.evaluate(() => { window.__game.S.flags.otter_talk = 1; });
  await otter('이야기하기', '4-menu-lv4'); await st('m1 offered');
  await p.evaluate(() => { window.FAM.ensure().today.called = 1; window.__game.S.time = 21 * 60; window.__game.refreshArea(); }); await p.waitForTimeout(3000);
  await p.evaluate(() => { const G = window.__game, E = window.ENGINE.E, g = E.ents.find(e => e.kind === 'babyotter'); if (g) { E.hero.position.set(g.x + 1.5, 0, g.z + 1.5); E.camOverride = [1.5, 3, 4]; } }); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '5-reeds.png' });
  await p.evaluate(() => { const G = window.__game, E = window.ENGINE.E, g = E.ents.find(e => e.kind === 'babyotter'); E.camOverride = null; if (g) G.interact(g); }); await p.waitForTimeout(600); await through(); await st('baby found');
  await p.evaluate(() => { const E = window.ENGINE.E, o = window.WILD.list().find(a => a.id === 'otter'); E.hero.position.set(o.x - 9, 0, o.z + 3); }); await p.waitForTimeout(1500);
  await p.evaluate(() => { const E = window.ENGINE.E, o = window.WILD.list().find(a => a.id === 'otter'); E.hero.position.set(o.x - 4, 0, o.z + 1.5); }); await p.waitForTimeout(3000); await through(); await p.waitForTimeout(1500); await through(); await st('reunion');
  await otter('이야기하기'); await st('m2 offered');
  for (let i = 0; i < 6; i++) { await p.evaluate(() => { const G = window.__game, E = window.ENGINE.E, l = E.ents.find(e => e.kind === 'otrash'); if (l) { E.hero.position.set(l.x + 0.4, 0, l.z + 0.4); G.interact(l); } }); await p.waitForTimeout(900); }
  await p.waitForTimeout(2200); await st('trash');
  await otter('이야기하기'); await st('m2 done');
  await otter('이야기하기'); await p.evaluate(() => window.__game.S.bag.push({ k: 'fish', id: 'goldcarp', cm: 50 })); await otter('이야기하기'); await st('m3 done');
  await p.evaluate(() => window.OTTER.gain(30)); await p.waitForTimeout(800); await talkTo('ranger'); await st('lv5');
  await otter('같이 가자', '6-menu-lv5'); await st('follow');
  for (let k = 0; k < 6; k++) { await p.evaluate(k => { const E = window.ENGINE.E; E.hero.position.x -= 1.2; E.vx = -3; }, k); await p.waitForTimeout(400); }
  await p.evaluate(() => { window.ENGINE.E.vx = 0; window.__game.S.time = 17 * 60; }); await p.waitForTimeout(2000); await p.screenshot({ path: OUT + '7-follow.png' });
  await p.evaluate(() => window.__game.enterArea('home', 'start')); await p.waitForTimeout(5000); await p.screenshot({ path: OUT + '8-home.png' }); await st('home');
  await p.evaluate(() => { const E = window.ENGINE.E; E.hero.position.set(-4.6, 0, 9.2); E.camOverride = [0.5, 2.6, 3.4]; }); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '9-tub.png' }); await p.evaluate(() => { window.ENGINE.E.camOverride = null; });
  await p.evaluate(() => { window.__game.S.time = 22 * 60 + 30; const G = window.__game, E = window.ENGINE.E, sp = E.ents.find(e => e.id === 'bed'); E.hero.position.set(sp.x, 0, sp.z); G.interact(window.ENGINE.nearest()); });
  for (let i = 0; i < 60; i++) { await p.waitForTimeout(500); if (await p.evaluate(() => window.__game.S.flags.otter_night)) break; const ov = await p.$$('#ov:not([hidden]) [data-i]'); if (ov.length) await ov[0].click(); else if (await p.evaluate(() => !document.getElementById('dlg').hidden)) await p.mouse.click(500, 470); }
  await through(); await p.waitForTimeout(3000); await st('morning');
  await p.evaluate(() => { const E = window.ENGINE.E; E.hero.position.set(-13.4, 0, -8.2); E.camOverride = [0.4, 2.2, 3.0]; }); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '10-frame.png' });
  await p.evaluate(() => { const E = window.ENGINE.E; E.hero.position.set(-11.3, 0, 5.0); E.camOverride = [0.2, 2.2, 2.4]; }); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '11-table.png' });
  console.log('errors:', errs.length ? [...new Set(errs)].slice(0, 12).join('\n') : 'none');
  await b.close();
})();
