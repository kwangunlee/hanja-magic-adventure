const { chromium } = require('playwright');
const OUT = 'PO/'; require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 560 } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); if (m.type() === 'warning' && !/GL Driver|sigmaRadians/.test(m.text())) errs.push('warn: ' + m.text().slice(0, 200)); });
  await p.route(/cdn\.jsdelivr\.net/, r => r.abort());
  await p.goto('' + (process.env.GAME_URL || 'http://127.0.0.1:8765') + '/index.html?autotest&lowgfx'); await p.waitForTimeout(2500);
  await p.click('#bNew'); await p.fill('#nm', '하람'); await p.click('#newForm button[type=submit]');
  await p.waitForFunction(() => window.__game.S.flags.p_done && !window.__game.depth && window.ENGINE.mode === 'explore', null, { timeout: 60000 });
  // 예전 저장처럼: 새로 생긴 칸을 모두 지운다
  await p.evaluate(() => {
    const S = window.__game.S; ['time', 'day', 'fam', 'cond', 'today', 'aiChat', 'weather', 'otter', 'town', 'wild', 'tips', 'weekShown', 'exams', 'examBest', 'gender', 'certImg', 'certScore'].forEach(k => delete S[k]);
    Object.assign(S.flags, { home_visit: 1, got_bag: 1, 'en:home_first': 1 });
    const D = window.DATA; Object.keys(D.GRADE).filter(c => D.GRADE[c] === '8급').forEach(c => { if (!S.learned.includes(c)) S.learned.push(c); });
    S.area = 'gp'; S.pos = [12, -2]; S.saved = Date.now() + 1e6; localStorage.setItem('hanja-adventure-2', JSON.stringify(S));
  });
  await p.goto('' + (process.env.GAME_URL || 'http://127.0.0.1:8765') + '/index.html?nopost'); await p.waitForTimeout(2500); await p.click('#bCont'); await p.waitForTimeout(4000);
  console.log('old save loaded:', JSON.stringify(await p.evaluate(() => { const S = window.__game.S; return { time: S.time, day: S.day, hud: document.getElementById('hudStats').textContent, week: window.SKY.weekday().ch, area: S.area }; })));
  await p.screenshot({ path: OUT + '1-oldsave.png' });
  const through = async (max = 40) => { for (let i = 0; i < max; i++) { const ov = await p.$$('#ov:not([hidden]) [data-i]'); if (ov.length) { await ov[0].click(); await p.waitForTimeout(350); continue; } if (await p.evaluate(() => !document.getElementById('dlg').hidden)) { await p.mouse.click(500, 470); await p.waitForTimeout(300); continue; } if (!(await p.evaluate(() => window.__game.depth))) break; await p.waitForTimeout(300); } };
  await through();
  // 집에 들어가 엄마와 이야기, 가방, 퀘스트 수첩
  await p.evaluate(() => window.__game.enterArea('home', 'start')); await p.waitForTimeout(4000); await through();
  await p.evaluate(() => { const G = window.__game, E = window.ENGINE.E, n = E.ents.find(e => e.id === 'mom'); E.hero.position.set(n.x + 1, 0, n.z + 1); G.interact(n); }); await p.waitForTimeout(800); await through();
  await p.evaluate(() => document.getElementById('hBag').click()); await p.waitForTimeout(800); await p.keyboard.press('Escape'); await p.evaluate(() => { const x = document.querySelector('#ov [data-x]'); if (x) x.click(); });
  await p.evaluate(() => document.getElementById('hQuest').click()); await p.waitForTimeout(800); await p.evaluate(() => { const x = document.querySelector('#ov #qX'); if (x) x.click(); });
  await p.evaluate(() => window.__game.enterArea('gp', 'home')); await p.waitForTimeout(4000); await through();
  // 실전 모의고사: 도감 → 시작 → 50문항 (화면에서 고르기)
  await p.evaluate(() => document.getElementById('hBook').click()); await p.waitForTimeout(900); await p.screenshot({ path: OUT + '2-book.png' });
  await p.click('#bkExam'); await p.waitForTimeout(700); await p.screenshot({ path: OUT + '3-intro.png' });
  await p.click('#ov [data-i="0"]'); await p.waitForTimeout(700);
  let n = 0;
  for (let i = 0; i < 60; i++) {
    const has = await p.$('.exam [data-j]'); if (!has) break;
    if (i === 0) await p.screenshot({ path: OUT + '4-q-reading.png' });
    if (i === 30) await p.screenshot({ path: OUT + '5-q-hun.png' });
    if (i === 48) await p.screenshot({ path: OUT + '6-q-stroke.png' });
    // 정답을 고르되 몇 개는 일부러 틀린다
    await p.evaluate(i => { const btns = [...document.querySelectorAll('.exam [data-j]')], a = window.EXAM.cur.a; const right = btns.find(b => b.textContent === a), wrong = btns.find(b => b.textContent !== a); (i % 7 === 3 ? wrong : right).click(); }, i);
    n++; await p.waitForTimeout(120);
  }
  await p.waitForTimeout(900); await p.screenshot({ path: OUT + '7-result.png' });
  console.log('answered', n, JSON.stringify(await p.evaluate(() => ({ exams: window.__game.S.exams, best: window.__game.S.examBest, pass: !!window.__game.S.flags.exam_pass }))));
  const certBtn = await p.$('[data-cert]'); if (certBtn) { await certBtn.click(); await p.waitForTimeout(800); await p.screenshot({ path: OUT + '8-cert.png' }); }
  // 다음 날: 요일 알림과 꿀팁
  await p.evaluate(() => { const x = document.querySelector('#ov [data-x]'); if (x) x.click(); window.FAM.advanceTo(7 * 60); }); await p.waitForTimeout(3000); await p.screenshot({ path: OUT + '9-weekday.png' });
  await p.waitForTimeout(6000); await p.screenshot({ path: OUT + '10-tip.png' });
  console.log('day/week', await p.evaluate(() => [window.__game.S.day, window.SKY.weekday().ch, JSON.stringify(window.__game.S.tips), document.querySelector('.tiptoast.on p') && document.querySelector('.tiptoast.on p').textContent]));
  console.log('errors:', errs.length ? [...new Set(errs)].slice(0, 12).join('\n') : 'none');
  await b.close();
})();
