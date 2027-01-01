// CHROME_PATH=/usr/bin/chromium node tests/travel-speed.js [소스폴더|단일HTML] [quick|classic]
// 각 프레임에 같은 시간이 흘렀을 때의 이동 거리다. 기기 렌더링 성능은 측정하지 않는다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

async function start(browser, src, pace, errors) {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  const bundle = fs.statSync(src).isFile();
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname !== '127.0.0.1') return route.abort();
    if (bundle) return url.pathname === '/index.html' ? route.fulfill({ path: src, contentType: 'text/html' }) : route.abort();
    const file = path.resolve(src, '.' + decodeURIComponent(url.pathname));
    return file.startsWith(src + path.sep) && fs.existsSync(file) ? route.fulfill({ path: file }) : route.abort();
  });
  await page.addInitScript(() => {
    const raf = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = fn => {
      if (fn.name !== 'loop' || !fn.toString().includes('updateExplore')) return raf(fn);
      window.gameLoop = fn;
      return 0;
    };
  });
  await page.goto('http://127.0.0.1/index.html?autotest&lowgfx');
  await page.waitForFunction(() => window.__game && window.gameLoop && document.querySelector('#loading').hidden);
  await page.evaluate(pace => {
    const { S, PK } = __game, { E } = ENGINE;
    ENGINE.R.render = () => {};
    Object.assign(S, { area: 'fire', name: '다온', party: [], flags: { p_done: 1, c1done: 1 } });
    if (pace) S.travelPace = pace;
    document.querySelector('#title').hidden = true;
    document.querySelector('#hud').hidden = false;
    ENGINE.loadArea(PK.areas.fire, S, 'start');
    E.frozen = false;
    E.onTrigger = E.onEncounter = E.onLeaf = null;
    let time = performance.now();
    window.advance = seconds => gameLoop(time += seconds * 1000);
    window.stand = (x, bike) => {
      ENGINE.setRide(bike ? 'bike' : null);
      E.target = null;
      E.hero.position.set(x, 0, 0);
      ENGINE.placeParty();
      for (let i = 0; i < 12; i++) advance(1 / 30);
      ENGINE.cam.updateMatrixWorld();
    };
    // 불꽃골 중앙의 바위와 동쪽 길을 그대로 쓴다.
    stand(4, false);
  }, pace);
  return page;
}

async function measure(page, finger, type, hz) {
  // 조이스틱에는 실제 손가락 터치, 키보드에는 방향키, 길에는 화면 탭을 보낸다.
  await page.evaluate(type => stand(type === 'wall' ? -6 : 4, type === 'bike' || type === 'wall'), type);
  const radius = { gentle: .5, medium: .75, full: 1 }[type];
  if (radius) {
    const pad = await page.locator('#stick').boundingBox();
    const x = pad.x + pad.width / 2, y = pad.y + pad.height / 2;
    await finger('touchStart', [{ x, y }]);
    await finger('touchMove', [{ x: x + pad.width * .34 * radius, y }]);
    await page.waitForFunction(() => ENGINE.E.stick?.power > .1);
  } else if (type === 'tap') {
    const p = await page.evaluate(() => ENGINE.worldToScreen(10.5, 0, 0));
    await page.touchscreen.tap(p.x, p.y);
    assert.ok(await page.evaluate(() => {
      const goal = ENGINE.E.target;
      return goal && !goal.ent && Math.abs(goal.x - 10.5) < .06;
    }), '바닥 탭이 다른 행동을 선택함');
  } else await page.keyboard.down('ArrowRight');

  const result = await page.evaluate(({ type, hz }) => {
    const { E, walk } = ENGINE, pos = E.hero.position, start = pos.x, target = E.target;
    const wall = E.ents.find(en => en.id === 'f_boulder').obj.userData.col;
    const out = { type, hz, ten: null };
    let previous = start;
    for (let i = 1; i <= hz * 3; i++) {
      advance(1 / hz);
      if (!Number.isFinite(pos.x) || pos.x < previous - .001 || Math.abs(pos.z) > .05)
        throw Error(type + ' 직선 이탈');
      if (type === 'wall' && (pos.x >= wall.x0 || walk.blocked(pos.x, pos.z))) throw Error('바위를 통과하거나 끼임');
      if (type === 'tap' && pos.x > target.x + .01) throw Error('누른 위치를 지나침');
      if (i === hz / 5) out.first = pos.x - start;
      if (i === hz) out.one = pos.x - start;
      if (pos.x - start >= 10 && !out.ten) out.ten = (i - 1 + (start + 10 - previous) / (pos.x - previous)) / hz;
      previous = pos.x;
    }
    out.three = pos.x - start;
    out.speed = E.vx;
    if (type === 'tap' && (E.target || Math.abs(target.x - pos.x) > .15 || E.vx)) throw Error('탭 도착 실패');
    if (type === 'wall' && wall.x0 - pos.x > 1) throw Error('바위 앞까지 못 감');
    return out;
  }, { type, hz });

  if (radius) await finger('touchEnd', []);
  else if (type !== 'tap') await page.keyboard.up('ArrowRight');
  await page.evaluate(hz => {
    const { E } = ENGINE, start = E.hero.position.x;
    for (let i = 0; i < hz; i++) advance(1 / hz);
    const drift = E.hero.position.x - start;
    if (E.stick || E.running || E.vx || E.vz || drift < -.001 || drift > (E.ride ? .82 : .4))
      throw Error('입력을 놓았지만 멈추지 않음 ' + drift);
  }, hz);
  return result;
}

(async () => {
  const src = path.resolve(process.argv[2] || path.join(__dirname, '..')), pace = process.argv[3];
  assert.ok(!pace || ['classic', 'quick'].includes(pace));
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--enable-unsafe-swiftshader'] });
  try {
    const errors = [];
    const page = await start(browser, src, pace, errors);
    const input = await page.context().newCDPSession(page);
    const finger = (type, touchPoints) => input.send('Input.dispatchTouchEvent', { type, touchPoints });
    for (const type of ['full', 'medium', 'gentle', 'key', 'tap', 'bike', 'wall']) {
      const rows = [];
      for (const hz of [30, 60, 120]) rows.push(await measure(page, finger, type, hz));
      const span = k => Math.max(...rows.map(r => r[k])) - Math.min(...rows.map(r => r[k]));
      const { first, one, three, speed, ten } = rows[1];
      console.log(type, JSON.stringify({ first, one, three, speed, ten, spread: span('three') },
        (_, v) => typeof v === 'number' ? +v.toFixed(3) : v));
      assert.ok(first > 0 && one > first && three >= one, type + ' 출발 실패');
      assert.ok(span('one') < .18 && span('three') < .2, type + ' 주사율별 거리 차이');
      if (['full', 'key', 'bike'].includes(type)) assert.ok(ten && span('ten') < .05, type + ' 10칸 이동 시간 차이');
    }
    await page.evaluate(() => stand(4, true));
    await page.keyboard.down('ArrowRight');
    const jump = await page.evaluate(() => {
      for (let i = 0; i < 60; i++) advance(1 / 60);
      const x = ENGINE.E.hero.position.x;
      advance(3);
      return ENGINE.E.hero.position.x - x;
    });
    await page.keyboard.up('ArrowRight');
    assert.ok(jump >= 0 && jump < .65, '3초 중단 후 위치가 튐 ' + jump);
    assert.deepEqual(errors, []);
    console.log('PASS 30·60·120Hz 이동, 정지, 탭, 충돌, 복귀');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
