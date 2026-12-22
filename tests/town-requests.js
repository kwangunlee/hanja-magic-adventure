const { chromium } = require('playwright');
const OUT = 'TW/'; require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 560 } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); if (m.type() === 'warning' && !/GL Driver|sigmaRadians/.test(m.text())) errs.push('warn: ' + m.text().slice(0, 200)); });
  await p.route(/cdn\.jsdelivr\.net/, r => r.abort());
  await p.goto('' + (process.env.GAME_URL || 'http://127.0.0.1:8765') + '/index.html?autotest&lowgfx'); await p.waitForTimeout(2500);
  await p.click('#bNew'); await p.fill('#nm', '하람'); await p.click('#newForm button[type=submit]');
  await p.waitForFunction(() => window.__game.S.flags.p_done && !window.__game.depth && window.ENGINE.mode === 'explore', null, { timeout: 60000 });
  await p.evaluate(() => {
    const S = window.__game.S; Object.assign(S.flags, { home_visit: 1, got_bag: 1, got_rod: 1, got_net: 1, got_camera: 1, otter_meet: 1, sneak_tip: 1 }); S.area = 'gp'; S.pos = [12, -2]; S.time = 10 * 60; S.weather = { k: 'clear', until: 1e9 }; S.saved = Date.now() + 1e6;
    const d = S.day || 1;
    S.town = { day: d, stamps: 0, reqs: [
      { id: 'a', giver: 'baker', type: 'deliver', to: 'grandma', item: '단팥빵 봉지', state: 'new', label: '단팥빵 봉지를 문방구 할머니께 갖다 드리기' },
      { id: 'b', giver: 'kid1', type: 'find', item: '열쇠 꾸러미', col: '#f2c630', place: [64, -30, '동화울 수변공원'], state: 'new', label: '수변공원에서 잃어버린 열쇠 꾸러미 찾기' },
      { id: 'c', giver: 'coach', type: 'photo', target: 'duck', state: 'new', label: '흰뺨검둥오리 사진 보여 주기' },
      { id: 'f', giver: 'scientist', type: 'trash', left: 5, state: 'new', label: '관평천 물가 쓰레기 5개 줍기' },
      { id: 'd', giver: 'baker', type: 'bug', target: 'ladybug', state: 'new', label: '칠성무당벌레 한 마리 갖다 주기' },
      { id: 'g', giver: 'ranger', type: 'write', target: '一', state: 'new', label: '오늘의 한자 一 써 보기' }] };
    localStorage.setItem('hanja-adventure-2', JSON.stringify(S));
  });
  await p.goto('' + (process.env.GAME_URL || 'http://127.0.0.1:8765') + '/index.html?nopost'); await p.waitForTimeout(2500); await p.click('#bCont'); await p.waitForTimeout(3000);
  const through = async (max = 30) => { for (let i = 0; i < max; i++) { const ov = await p.$$('#ov:not([hidden]) [data-i]'); if (ov.length) { await ov[0].click(); await p.waitForTimeout(350); continue; } if (await p.evaluate(() => !document.getElementById('dlg').hidden)) { await p.mouse.click(500, 470); await p.waitForTimeout(300); continue; } if (await p.$('#pWrite')) return 'practice'; if (!(await p.evaluate(() => window.__game.depth))) break; await p.waitForTimeout(300); } };
  const talkTo = async id => { await p.evaluate(id => { const G = window.__game, E = window.ENGINE.E, n = E.ents.find(e => e.id === id); E.hero.position.set(n.x + 1, 0, n.z + 1.2); G.interact(n); }, id); await p.waitForTimeout(500); const r = await through(); await p.waitForTimeout(300); return r; };
  const st = async tag => console.log(tag, JSON.stringify(await p.evaluate(() => ({ reqs: window.TOWN_REQ.list().map(r => r.giver + ':' + r.type + ':' + r.state + (window.TOWN_REQ.ready(r) ? '!' : '')).join(' '), stamps: window.__game.S.town.stamps, coins: window.__game.S.coins, lost: window.ENGINE.E.ents.filter(e => e.kind === 'lost').length, trash: window.ENGINE.E.ents.filter(e => e.kind === 'trash').length }))));
  await p.evaluate(() => { window.ENGINE.E.hero.position.set(12, 0, -1); }); await p.waitForTimeout(2500); await p.screenshot({ path: OUT + '1-marks.png' });
  await st('start');
  for (const id of ['baker', 'kid1', 'coach', 'scientist']) await talkTo(id);
  await st('accepted');
  await talkTo('grandma'); await st('delivered');
  await p.evaluate(() => { const G = window.__game, E = window.ENGINE.E, l = E.ents.find(e => e.kind === 'lost'); if (l) { E.hero.position.set(l.x + 0.5, 0, l.z + 0.5); G.interact(l); } }); await p.waitForTimeout(2500); await talkTo('kid1');
  await p.evaluate(() => { const S = window.__game.S; S.wild = S.wild || {}; S.wild.photos = S.wild.photos || []; S.wild.photos.push({ id: 'duck', stars: 2, img: null, day: S.day || 1 }); S.bag.push({ k: 'bug', id: 'ladybug' }); });
  await talkTo('coach');
  for (let i = 0; i < 5; i++) { await p.evaluate(() => { const G = window.__game, E = window.ENGINE.E, l = E.ents.find(e => e.kind === 'trash'); if (l) { E.hero.position.set(l.x + 0.4, 0, l.z + 0.4); G.interact(l); } }); await p.waitForTimeout(900); }
  await p.waitForTimeout(2200); await talkTo('scientist');
  await talkTo('baker'); await talkTo('baker');
  await st('four done');
  const r = await talkTo('ranger'); console.log('ranger ->', r);
  if (await p.$('#pWrite')) { await p.screenshot({ path: OUT + '2-write.png' }); await p.click('#pWrite'); await p.waitForTimeout(600); await p.click('#pX'); }
  await through(); await p.waitForTimeout(500);
  await st('all done');
  await p.evaluate(() => document.getElementById('hQuest').click()); await p.waitForTimeout(800); await p.screenshot({ path: OUT + '3-questlog.png' });
  await p.evaluate(() => { const S = window.__game.S; window.FAM.advanceTo(8 * 60); window.TOWN_REQ.make(S); });
  await st('next day');
  console.log('errors:', errs.length ? [...new Set(errs)].slice(0, 10).join('\n') : 'none');
  await b.close();
})();
