const { chromium } = require('playwright');
const OUT = 'OT/'; require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 560 } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); if (m.type() === 'warning' && !/GL Driver|sigmaRadians/.test(m.text())) errs.push('warn: ' + m.text().slice(0, 200)); });
  await p.route(/cdn\.jsdelivr\.net/, r => r.abort());
  await p.goto('' + (process.env.GAME_URL || 'http://127.0.0.1:8765') + '/index.html?autotest&lowgfx'); await p.waitForTimeout(2500);
  await p.click('#bNew'); await p.fill('#nm', '하람'); await p.click('#newForm button[type=submit]');
  await p.waitForFunction(() => window.__game.S.flags.p_done && !window.__game.depth && window.ENGINE.mode === 'explore', null, { timeout: 60000 });
  await p.evaluate(() => { const S = window.__game.S; Object.assign(S.flags, { home_visit: 1, got_bag: 1 }); S.area = 'gp'; S.pos = [79, -22]; S.time = 10 * 60; S.weather = { k: 'clear', until: 1e9 }; S.saved = Date.now() + 1e6; localStorage.setItem(window.ADVENTURE_PREVIEW ? 'hanja-preview-95' : 'hanja-adventure-2', JSON.stringify(S)); });
  await p.goto('' + (process.env.GAME_URL || 'http://127.0.0.1:8765') + '/index.html?nopost'); await p.waitForTimeout(2500); await p.click('#bCont'); await p.waitForTimeout(3000);
  const through = async (max = 40) => { for (let i = 0; i < max; i++) { const ov = await p.$('#ov:not([hidden]) [data-i]'); if (ov) { await ov.click(); await p.waitForTimeout(350); continue; } if (await p.evaluate(() => !document.getElementById('dlg').hidden)) { await p.mouse.click(500, 470); await p.waitForTimeout(300); continue; } if (!(await p.evaluate(() => window.__game.depth))) break; await p.waitForTimeout(300); } };
  const info = async tag => console.log(tag, JSON.stringify(await p.evaluate(() => { const E = window.ENGINE.E, S = window.__game.S; const r = E.ents.find(e => e.id === 'ranger'); return { flags: ['otter_meet', 'got_camera', 'otter_tracks', 'otter_photo', 'otter_done'].filter(f => S.flags[f]), tracks: E.ents.filter(e => e.kind === 'track').length, ranger: r && [r.x, r.z], rangerBlocked: r ? E.boxes.some(b => r.x > b.x0 && r.x < b.x1 && r.z > b.z0 && r.z < b.z1) : null, animals: window.WILD.list().map(a => a.id + ':' + (a.hidden ? 'hid' : a.w.st) + '@' + a.x.toFixed(0) + ',' + a.z.toFixed(0)).join(' '), quest: document.getElementById('qText') ? document.getElementById('qText').textContent : '' }; })));
  await info('start'); await p.screenshot({ path: OUT + '1-day.png' });
  // 지킴이 만나기
  await p.evaluate(() => { const G = window.__game, E = window.ENGINE.E, r = E.ents.find(e => e.id === 'ranger'); E.hero.position.set(r.x - 1.2, 0, r.z + 1); G.interact(r); });
  await p.waitForTimeout(800); await p.screenshot({ path: OUT + '2-ranger.png' }); await through(); await p.waitForTimeout(1500);
  await info('after meet');
  // 발자국 셋
  for (let k = 0; k < 3; k++) { await p.evaluate(() => { const G = window.__game, E = window.ENGINE.E, t = E.ents.find(e => e.kind === 'track'); if (t) { E.hero.position.set(t.x + 0.5, 0, t.z + 0.5); if (!window.__tshot) { window.__tshot = 1; } G.interact(t); } }); if (k === 0) { await p.waitForTimeout(600); await p.screenshot({ path: OUT + '3-track.png' }); } await through(); await p.waitForTimeout(500); }
  await info('after tracks');
  // 해 질 녘: 수달이 나온다
  await p.evaluate(() => { window.__game.S.time = 17 * 60 + 40; }); await p.waitForTimeout(2500);
  await info('dusk');
  await p.evaluate(() => { const E = window.ENGINE.E, o = window.WILD.list().find(a => a.id === 'otter'); E.hero.position.set(o.x - 4.5, 0, o.z + 1.5); }); await p.waitForTimeout(2500);
  await p.screenshot({ path: OUT + '4-otter.png' });
  await p.evaluate(() => { window.ENGINE.E.camOverride = [2.2, 3.2, 4.4]; }); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '4b-otter-close.png' }); await p.evaluate(() => { window.ENGINE.E.camOverride = null; });
  // 뛰어가면 놀란다
  await p.evaluate(() => { const o = window.WILD.list().find(a => a.id === 'otter'); window.WILD.startle(o, 5); }); await p.waitForTimeout(1200); await info('startled');
  await p.waitForFunction(() => window.WILD.list().find(a => a.id === 'otter').w.under, null, {timeout: 20000});
  await p.waitForFunction(() => {
    const o = window.WILD.list().find(a => a.id === 'otter');
    return !o.hidden && o.obj.visible && !o.w.under && o.w.st === 'look';
  }, null, {timeout: 60000});
  await info('resurfaced');
  // 사진 찍기
  await p.evaluate(() => { const G = window.__game, E = window.ENGINE.E, o = window.WILD.list().find(a => a.id === 'otter'); o.w.t = 12; E.hero.position.set(o.x - 4, 0, o.z + 1); G.interact(o); });
  await p.getByRole('button',{name:'사진 찍기',exact:true}).click();
  await p.waitForSelector('.vfind', { timeout: 8000 }); await p.waitForTimeout(2500); await p.screenshot({ path: OUT + '5-viewfinder.png' });
  for (let i = 0; i < 3; i++) { if (!(await p.$('#vfS'))) break; await p.click('#vfS'); await p.waitForTimeout(1300); }
  await p.waitForTimeout(800); await p.screenshot({ path: OUT + '6-polaroid.png' }); await through(); await p.waitForTimeout(500);
  await info('after photo');
  await p.evaluate(() => { const G = window.__game, E = window.ENGINE.E, r = E.ents.find(e => e.id === 'ranger'); E.hero.position.set(r.x - 1.2, 0, r.z + 1); G.interact(r); }); await p.waitForTimeout(600); await through(); await p.waitForTimeout(800);
  await info('after report');
  await p.evaluate(() => window.WILD.openAlbum()); await p.waitForTimeout(800); await p.screenshot({ path: OUT + '7-album.png' });
  console.log('photo size', await p.evaluate(() => (window.__game.S.wild.photos[0] || {}).img ? window.__game.S.wild.photos[0].img.length : 0));
  console.log('errors:', errs.length ? [...new Set(errs)].slice(0, 10).join('\n') : 'none');
  const ok = await p.evaluate(() => {
    const S = window.__game.S;
    return !!(S.flags.otter_done && S.wild.photos.some(ph => ph.id === 'otter' && ph.img?.startsWith('data:image/jpeg')));
  });
  await b.close();
  if (!ok || errs.some(e => e.startsWith('pageerror'))) throw new Error('수달 사진 또는 보고 확인 실패');
})();
