// 자개 지도: 도장 누르기, 다음 장소, 끌기, 확대, 南山 ↔ 火山, 기차·자동차로 도착, 휴대 전화 화면
// 쓰는 법: node tests/city-map.js gyeongju (또는 seoul)
const { chromium } = require('playwright'), CT = process.argv[2] === 'seoul' ? { page: 'seoul', pins: ['station', 'gate', 'memorial', 'han', 'park'], second: 'gate', w2: /正直/, w3: /平安/ } : { page: 'gyeongju', pins: ['star', 'tomb', 'pond', 'temple', 'sea'], second: 'tomb', w2: /姓名/, w3: /活動/, first: /時間/ }, OUT = 'CM/' + CT.page + '/'; require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const bad = [], need = (ok, t) => { if (!ok) bad.push(t); }, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const run = async (tag, w, h) => {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.setDefaultTimeout(25000); p.on('pageerror', e => bad.push(tag + ' pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) bad.push(tag + ' ' + m.text().slice(0, 300)); });
    await p.route(/cdn\.jsdelivr\.net/, r => r.abort()); await p.goto((process.env.GAME_URL || 'http://127.0.0.1:8765') + '/' + CT.page + '.html'); await p.waitForFunction(() => window.JAGAE); 
    if (CT.first) {   // 대전에서 출발: 기차, 자동차
      for (const [i, legs] of [[0, 2], [1, 1]]) { if (i) await p.evaluate(() => JAGAE.open('ktx')); await p.click(`[data-way="${i}"]`, { force: true }); need(await p.evaluate(() => JAGAE.riding()), tag + ' 출발이 안 됨'); await p.waitForTimeout(3500); await p.evaluate(() => JAGAE.jump()); await p.waitForTimeout(300); await p.screenshot({ path: OUT + tag + '-ride' + i + '.png' }); if (tag === 'tablet') await p.waitForFunction(() => !JAGAE.riding(), null, { timeout: 60000 }); else await p.click('#ride button', { force: true }); need(CT.first.test(await p.textContent('#card')), tag + ' 도착하면 첫 장소가 열려야 함'); }
    }
    await p.evaluate(() => { JAGAE.close(); JAGAE.jump(); }); await p.waitForTimeout(1500);
    const at = () => p.evaluate(() => JSON.stringify(JAGAE.view())), settle = async () => { await p.evaluate(() => JAGAE.jump()); await p.waitForTimeout(500); };
    for (const id of CT.pins) need(await p.evaluate(id => { const e = document.querySelector('#pin-' + id), r = e.getBoundingClientRect(); return e.style.visibility === 'visible' && r.left > -2 && r.right < innerWidth + 2; }, id), `${tag} 첫 화면에서 ${id} 도장이 잘림`);
    await p.screenshot({ path: OUT + tag + '-home.png' });
    const t0 = await at(); await p.mouse.move(w / 2, h * 0.62); await p.mouse.down(); await p.mouse.move(w / 2 - 60, h * 0.62 - 30, { steps: 3 }); await p.mouse.up(); await settle(); const t1 = await at(); need(t0 !== t1, tag + ' 끌어도 안 움직임'); await p.mouse.wheel(0, -300); await settle(); need(t1 !== await at(), tag + ' 휠 확대가 안 됨');
    await p.click('#all', { force: true }); await settle(); await p.locator('#pin-' + CT.second + ' i').click({ force: true }); await settle(); need(CT.w2.test(await p.textContent('#card')), tag + ' 두 번째 장소 카드');
    need(await p.evaluate(() => { const r = document.querySelector('#card').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth; }), tag + ' 카드가 화면 밖');
    await p.click('#next', { force: true }); need(CT.w3.test(await p.textContent('#card')), tag + ' 다음 장소');
    await p.evaluate(() => JAGAE.open('namsan')); await p.click('#swap', { force: true }); need(/火山/.test(await p.textContent('#card')), tag + ' 화산으로'); await settle(); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + tag + '-fire.png' });
    await p.click('#swap', { force: true }); need(/南山/.test(await p.textContent('.word')), tag + ' 남산으로'); await p.click('#x', { force: true }); need(await p.evaluate(() => document.querySelector('#card').hidden), tag + ' 닫기'); await p.close();
  };
  await Promise.all([run('tablet', 1000, 560), run('phone', 390, 800), run('phone-wide', 740, 360)]); await b.close();
  console.log(bad.length ? 'PROBLEMS:\n' + bad.join('\n') : '모두 통과'); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('PROBLEMS:', e.message); process.exit(1); });
