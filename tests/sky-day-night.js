const { chromium } = require('playwright');
const OUT = 'SK/'; require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 560 } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); if (m.type() === 'warning' && !/GL Driver|sigmaRadians/.test(m.text())) errs.push('warn: ' + m.text().slice(0, 200)); });
  await p.route(/cdn\.jsdelivr\.net/, r => r.abort());
  await p.goto('' + (process.env.GAME_URL || 'http://127.0.0.1:8765') + '/index.html?autotest&lowgfx'); await p.waitForTimeout(2500);
  await p.click('#bNew'); await p.fill('#nm', '하람'); await p.click('#newForm button[type=submit]');
  await p.waitForFunction(() => window.__game.S.flags.p_done && !window.__game.depth && window.ENGINE.mode === 'explore', null, { timeout: 60000 });
  await p.evaluate(() => { const S = window.__game.S; S.area = 'gp'; S.pos = [70, -38]; S.time = 6 * 60; S.weather = { k: 'clear', until: 1e9 }; S.saved = Date.now() + 1e6; localStorage.setItem('hanja-adventure-2', JSON.stringify(S)); });
  await p.goto('' + (process.env.GAME_URL || 'http://127.0.0.1:8765') + '/index.html?nopost'); await p.waitForTimeout(2500); await p.click('#bCont'); await p.waitForTimeout(3000);
  const shot = async (name, time, w) => {
    await p.evaluate(([time, w]) => { const S = window.__game.S; S.time = time; if (w) window.SKY.setWeather(w, 600); }, [time, w]);
    await p.evaluate(() => { if (window.__skyFast) return; }); await p.waitForTimeout(w ? 12000 : 3500);
    const d = await p.evaluate(() => { const E = window.ENGINE.E, u = E.scene.userData; return { t: window.FAM.clockText(window.__game.S), hud: document.getElementById('hudStats').textContent, sun: +u.sun.intensity.toFixed(2), exp: +window.ENGINE.R.toneMappingExposure.toFixed(2), off: E.sunOff.map(v => +v.toFixed(1)), fog: '#' + E.scene.fog.color.getHexString(), bugs: E.ents.filter(e => e.kind === 'bug').map(e => e.id + (e.hidden ? '-' : '+')).join(' ') }; });
    console.log(name, JSON.stringify(d)); await p.screenshot({ path: OUT + name + '.png' });
  };
  await shot('1-dawn', 6 * 60 + 10); await shot('2-noon', 12 * 60); await shot('3-sunset', 18 * 60 + 20); await shot('4-night', 22 * 60);
  await shot('5-rain', 13 * 60, 'rain'); await shot('6-rainbow', 15 * 60, 'rainbow');
  console.log('errors:', errs.length ? [...new Set(errs)].slice(0, 10).join('\n') : 'none');
  await b.close();
})();
