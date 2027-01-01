// CHROME_PATH=/usr/bin/chromium node tests/dungeon-paths.js [단일HTML파일]
// 서버 없이 현재 소스 또는 배포 묶음으로 글월나라 여섯 곳을 검사한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

async function start(browser, bundle, errors) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  page.on('pageerror', e => errors.push(e.message));
  const root = path.resolve(__dirname, '..');
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname !== '127.0.0.1') return route.abort();
    const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(root + path.sep)) return route.abort();
    if (bundle && url.pathname === '/index.html') {
      return route.fulfill({ path: bundle, contentType: 'text/html' });
    }
    return !bundle && fs.existsSync(file) ? route.fulfill({ path: file }) : route.abort();
  });
  // 실제 탐험 루프만 고정 프레임으로 실행한다. 화면 그리기 시간은 측정하지 않는다.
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
  await page.evaluate(() => {
    ENGINE.R.render = () => {};
    window.now = performance.now();
  });
  return page;
}

async function checkArea(id) {
  const { S, PK, interact } = __game;
  const { E, walk, cam, nearest, loadArea, placeParty, tapGround, worldToScreen } = ENGINE;
  const area = PK.areas[id], [startX, startZ] = area.spawns.start;
  const check = (ok, reason) => { if (!ok) throw Error(area.name + ' · ' + reason); };
  Object.assign(S, {
    area: id, name: '하람', party: [], learned: [...DATA.ORDER], flags: { p_done: 1, stop_learned: 1, kum_done: 1 }
  });
  loadArea(area, S, 'start');
  let arrived = null;
  const hero = E.hero.position;
  E.frozen = false;
  E.onArrive = en => { arrived = en; };
  E.onEncounter = E.onTrigger = E.onLeaf = null;
  function advance(n) {
    for (let i = 0; i < n; i++) gameLoop(window.now += 1000 / 30);
    cam.updateMatrixWorld();
  }
  function stand(x, z, angle = 0) {
    E.keys = {}; E.target = E.stick = null; E.vx = E.vz = 0;
    hero.set(x, 0, z);
    Object.assign(E.view, { x, z, yaw: angle, angle });
    placeParty(); advance(1);
  }
  function checkRoute(en) {
    const goal = { x: en.x, z: en.z, ent: en, guide: true };
    const point = { x: startX, z: startZ };
    for (let i = 0; i < 700; i++) {
      const step = walk.steer(point, goal, 1 / 30);
      if (step.arrived != null) {
        check(step.arrived, en.id + ' 경로 없음');
        stand(point.x, point.z);
        check(nearest() === en, en.id + ' 앞에서 다른 행동이 선택됨');
        return;
      }
      const d = Math.min(.23, step.len);
      walk.move(point, d * step.dx, d * step.dz);
      check(!walk.blocked(point.x, point.z), en.id + ' 이동 중 충돌');
    }
    throw Error(en.id + ' 경로가 끝나지 않음');
  }

  const barriers = E.ents.filter(en => en.kind === 'obstacle');
  const minZ = id === 'river' ? 1 : -9.7, maxZ = id === 'river' ? 11.7 : 9.7;
  // 이동 중의 파편과 마법이 끝난 뒤 합쳐진 장식 모두 유효한 좌표여야 한다.
  function checkGeometry(root, label) {
    root.updateWorldMatrix(true, true);
    const checked = new Set();
    root.traverse(obj => {
      check(obj.matrixWorld.elements.every(Number.isFinite), label + ' 변환 행렬에 NaN 또는 무한대');
      const pos = obj.geometry?.attributes.position;
      if (!pos || checked.has(pos)) return;
      checked.add(pos);
      check(pos.array.every(Number.isFinite), label + ' 정점 위치에 NaN 또는 무한대');
    });
    check(checked.size > 0, label + ' 메시 없음');
  }
  function checkPassage(en) {
    const expected = ['gap', 'gate', 'firewall', 'boulder'].includes(en.data.kind);
    const restored = E.scene.children.filter(obj => obj.name === 'passage:' + en.id);
    check(restored.length === Number(expected), en.id + ' 완료 장식 누락 또는 중복');
    if (expected) checkGeometry(restored[0], en.id + ' 마법 완료');
    const box = en.obj.userData.col;
    for (let z = minZ; z <= maxZ; z += .2) {
      check(walk.clear(box.x0 - .48, z, box.x1 + .48, z), en.id + ' 마법 후 막힌 길 ' + z);
    }
  }
  for (const en of barriers) {
    checkRoute(en);
    const box = en.obj.userData.col;
    const leaves = E.leaves.filter(leaf => leaf.x >= box.x0 && leaf.x <= box.x1 && leaf.z >= box.z0 && leaf.z <= box.z1);
    check(leaves.every(leaf => !leaf.obj.visible), en.id + ' 장애물 속에 잎이 보임');
    if (en.data.kind === 'gap') {
      for (const set of E.scene.userData.plantSets || []) {
        check(set.list.every(p => Math.abs(p.x - en.x) > 1.7), en.id + ' 골짜기 위에 장식이 떠 있음');
      }
    }
    for (let z = minZ; z <= maxZ; z += .2) {
      const point = { x: en.x - 3, z };
      if (walk.blocked(point.x, point.z)) continue;
      walk.move(point, 9, 0);
      check(point.x < box.x0 && !walk.blocked(point.x, point.z), en.id + ' 통과 또는 끼임');
      hero.set(point.x, 0, point.z);
      check(nearest() === en, en.id + ' 길가에서 마법을 못 씀 ' + z);
    }
    ENGINE.setMarker(en.x, en.z);
    // 좌우 양쪽에서 화면 끝에 보이는 장애물을 누르면 중앙으로 끌려가지 않아야 한다.
    for (const side of [-1, 1]) {
      const z = side < 0 ? maxZ : minZ;
      stand(en.x + side * 3.55, z);
      check(nearest() !== en, en.id + ' 멀리서도 행동 버튼이 활성화됨');
      check(Math.abs(E.mark[1] - z) < .05, en.id + ' 길 한가운데까지 걷도록 안내함');
      const point = worldToScreen(en.x, en.data.kind === 'gap' ? .08 : 1, z);
      check(point.x > 0 && point.x < innerWidth && point.y > 0 && point.y < innerHeight, en.id + ' 화면 밖');
      arrived = null;
      tapGround({ clientX: point.x, clientY: point.y });
      for (let i = 0; i < 90 && E.target; i++) advance(1);
      check(arrived === en && Math.abs(hero.z - z) < .15, en.id + ' 길가 터치 실패');
    }
    const z = id === 'river' ? 9 : 7.75;
    stand(en.x - 2.3, z, Math.PI / 2);
    if (en.data.kind !== 'gap') check(en.obj.userData.hid, en.id + ' 뒤에서 주인공이 가려짐');
    stand(en.x - 2.3, z);
    check(!en.obj.userData.hid, en.id + ' 시점 복귀 후 장애물이 흐림');
    E.stick = { x: 1, z: 0, power: 1 }; advance(12); E.stick = null;
    check(hero.x < box.x0 && nearest() === en, en.id + ' 조이스틱 충돌');
    check(Math.abs(ENGINE.interactionPoint(en).z - hero.z) < .05, en.id + ' 마법이 엉뚱한 자리에 표시됨');
    // 한자 쓰기만 시험 모드로 건너뛰고 실제 마법과 장애물 제거, 저장 과정을 실행한다.
    let done = false;
    const task = interact(en).then(() => { done = true; });
    for (let i = 0; i < 90 && !done; i++) {
      advance(3);
      checkGeometry(en.obj, en.id + ' 시전 중 ' + i);
      const effect = E.scene.getObjectByName('spell:' + en.id);
      if (effect?.children.length) checkGeometry(effect, en.id + ' 마법 효과 ' + i);
      await Promise.resolve();
    }
    check(done, en.id + ' 마법 종료 실패');
    await task;
    check(S.flags['ob:' + en.id] && !E.ents.includes(en) && !E.boxes.includes(box), en.id + ' 제거 실패');
    check(leaves.every(leaf => leaf.obj.visible), en.id + ' 마법 후 잎이 사라짐');
    check(!E.tall.includes(en.obj) && !E.tick.includes(en.obj), en.id + ' 제거된 장애물이 계속 움직임');
    check(!E.scene.getObjectByName('spell:' + en.id), en.id + ' 마법 효과가 계속 남아 있음');
    checkPassage(en);
    E.keys.r = 1; advance(45); E.keys = {};
    check(hero.x > box.x1, en.id + ' 방향키로 건너지 못함');
  }

  // 세로 화면에서 빠른 탈것으로 진행할 때도 주인공이 모서리에 가리지 않아야 한다.
  stand(startX, startZ);
  ENGINE.setRide('bike'); E.keys.r = 1;
  for (let i = 0; i < 50; i++) {
    advance(1);
    const p = worldToScreen(hero.x, 1, hero.z);
    check(Math.abs(p.x - innerWidth / 2) < innerWidth * .25, '달리던 주인공이 화면 가장자리로 벗어남');
  }
  ENGINE.setRide(null); E.keys = {};
  const actions = E.ents.filter(en => ['npc', 'stele', 'portal', 'spot'].includes(en.kind) && !en.hidden);
  for (const en of actions) checkRoute(en);
  if (id === 'river') S.flags.join_iseul = 1;
  const boss = E.ents.find(en => en.kind === 'trigger' && en.id.endsWith('_boss'));
  check(boss && ENGINE.reqOk(boss.data.req, S), '보스 이벤트 없음');
  const path = walk.plan(startX, startZ, boss.x, boss.z, boss.r, true);
  const end = path.at(-1);
  check(end && Math.hypot(end.x - boss.x, end.z - boss.z) < boss.r, '보스까지 갈 수 없음');
  loadArea(area, S, 'start');
  check(!E.ents.some(en => en.kind === 'obstacle'), '재방문 때 장애물이 다시 생김');
  for (const en of barriers) checkPassage(en);
  return [barriers.length, actions.length];
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--enable-unsafe-swiftshader'] });
  try {
    const errors = [];
    const page = await start(browser, process.argv[2], errors);
    let count = 0;
    for (const id of ['fire', 'river', 'forest', 'mountain', 'sky', 'castle']) {
      const [barriers, actions] = await page.evaluate(checkArea, id);
      count += barriers;
      console.log('PASS', id, '장애물', barriers, '상호작용', actions, '보스와 재방문');
    }
    assert.equal(count, 9);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
