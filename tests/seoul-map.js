// 2부 서울 지도: 도장 누르기, 다음 장소, 끌기, 확대, 南山 ↔ 火山, 휴대 전화 화면
const { chromium } = require('playwright'), OUT = 'SM/'; require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const bad = [], need = (ok, t) => { if (!ok) bad.push(t); }, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const run = async (tag, w, h) => {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.setDefaultTimeout(25000); p.on('pageerror', e => bad.push(tag + ' pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) bad.push(tag + ' ' + m.text().slice(0, 300)); });
    await p.route(/cdn\.jsdelivr\.net/, r => r.abort()); await p.goto((process.env.GAME_URL || 'http://127.0.0.1:8765') + '/seoul.html'); await p.waitForFunction(() => window.SEOUL); await p.evaluate(() => SEOUL.jump()); await p.waitForTimeout(1500);
    const at = () => p.evaluate(() => JSON.stringify(SEOUL.view())), settle = async () => { await p.evaluate(() => SEOUL.jump()); await p.waitForTimeout(500); };
    for (const id of ['station', 'gate', 'memorial', 'han', 'park']) need(await p.evaluate(id => { const e = document.querySelector('#pin-' + id), r = e.getBoundingClientRect(); return e.style.visibility === 'visible' && r.left > -2 && r.right < innerWidth + 2; }, id), `${tag} 첫 화면에서 ${id} 도장이 잘림`);
    await p.screenshot({ path: OUT + tag + '-home.png' });
    const t0 = await at(); await p.mouse.move(w / 2, h * 0.62); await p.mouse.down(); await p.mouse.move(w / 2 - 60, h * 0.62 - 30, { steps: 3 }); await p.mouse.up(); await settle(); const t1 = await at(); need(t0 !== t1, tag + ' 끌어도 안 움직임'); await p.mouse.wheel(0, -300); await settle(); need(t1 !== await at(), tag + ' 휠 확대가 안 됨');
    await p.click('#all', { force: true }); await settle(); await p.locator('#pin-gate i').click({ force: true }); await settle(); need(/正直/.test(await p.textContent('#card')), tag + ' 경복궁 카드');
    need(await p.evaluate(() => { const r = document.querySelector('#card').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth; }), tag + ' 카드가 화면 밖');
    await p.click('#next', { force: true }); need(/平安/.test(await p.textContent('#card')), tag + ' 다음 장소');
    await p.evaluate(() => SEOUL.open('namsan')); await p.click('#swap', { force: true }); need(/火山/.test(await p.textContent('#card')), tag + ' 화산으로'); await settle(); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + tag + '-fire.png' });
    await p.click('#swap', { force: true }); need(/南山/.test(await p.textContent('.word')), tag + ' 남산으로'); await p.click('#x', { force: true }); need(await p.evaluate(() => document.querySelector('#card').hidden), tag + ' 닫기'); await p.close();
  };
  await Promise.all([run('tablet', 1000, 560), run('phone', 390, 800), run('phone-wide', 740, 360)]); await b.close();
  console.log(bad.length ? 'PROBLEMS:\n' + bad.join('\n') : '모두 통과'); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('PROBLEMS:', e.message); process.exit(1); });
