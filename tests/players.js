const { chromium } = require('playwright');
const OUT = 'PL/'; require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 560 } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  await p.route(/cdn\.jsdelivr\.net/, r => r.abort());
  await p.goto('' + (process.env.GAME_URL || 'http://127.0.0.1:8765') + '/index.html?autotest&lowgfx'); await p.waitForTimeout(2500);
  // 1번: 민준 (남자아이)
  await p.click('#bNew'); await p.fill('#nm', '하람'); await p.click('#newForm button[type=submit]');
  await p.waitForFunction(() => window.__game.S.flags.p_done && !window.__game.depth && window.ENGINE.mode === 'explore', null, { timeout: 60000 });
  await p.evaluate(() => { window.__game.S.lv = 4; });
  // 처음 화면으로 돌아가서 새로 시작 → 빈 2번 칸에 여자아이
  await p.goto('' + (process.env.GAME_URL || 'http://127.0.0.1:8765') + '/index.html?autotest&lowgfx'); await p.waitForTimeout(2500);
  console.log('title who:', await p.textContent('#tWho'));
  await p.click('#bNew'); await p.waitForTimeout(600); await p.fill('#nm', '다온'); await p.click('label:has(#ng-girl)'); await p.screenshot({ path: OUT + '1-newform.png' });
  await p.click('#newForm button[type=submit]');
  await p.waitForFunction(() => window.__game.S.flags.p_done && !window.__game.depth && window.ENGINE.mode === 'explore', null, { timeout: 60000 });
  console.log('slot2:', await p.evaluate(() => [window.__game.S.name, window.__game.S.gender, localStorage.getItem('hanja-adventure-2:cur')]));
  await p.evaluate(() => { window.ENGINE.E.camOverride = [0, 2.6, 4.2]; }); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '2-girl.png' }); await p.evaluate(() => { window.ENGINE.E.camOverride = null; });
  // 대화 이름표: 연구원 언니
  console.log('scientist name:', await p.evaluate(() => window.GAME_API.nameOf('scientist')));
  // 플레이어 바꾸기
  await p.goto('' + (process.env.GAME_URL || 'http://127.0.0.1:8765') + '/index.html?lowgfx'); await p.waitForTimeout(2500);
  await p.click('#bPlayers'); await p.waitForTimeout(1200); await p.screenshot({ path: OUT + '3-players.png' });
  console.log('cards:', await p.evaluate(() => [...document.querySelectorAll('.pslot')].map(c => c.textContent.replace(/\s+/g, ' ').trim()).join(' || ')));
  await p.click('[data-go="1"]'); await p.waitForTimeout(3500);
  console.log('after switch:', await p.evaluate(() => [window.__game.S.name, window.__game.S.gender, window.__game.S.lv, localStorage.getItem('hanja-adventure-2:cur'), window.GAME_API.nameOf('scientist')]));
  console.log('errors:', errs.length ? errs.join('\n') : 'none');
  await b.close();
})();
