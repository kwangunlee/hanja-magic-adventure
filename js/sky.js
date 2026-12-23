/* 한자 마법 대모험 — 하늘 팩: 하루의 흐름(새벽·낮·노을·밤)과 날씨(맑음·흐림·비·무지개)
   시계는 S.time(분)·S.day 하나를 쓴다 (family.js가 흘려보내고, 여기서 빠르기를 정한다).
   카메라가 땅을 내려다보므로 하늘 대신 빛의 색·그림자 방향·안개·가로등 불빛·창문 불빛으로 때를 보여 준다. */
(function () {
  const T = THREE, G = () => window.GAME_API;
  const AUTO = /[?&]autotest/.test(location.search) && !/[?&]sky\b/.test(location.search);
  const LOW = /lowgfx/.test(location.search);
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pickW = list => { const tot = list.reduce((a, q) => a + q[1], 0); let r = Math.random() * tot; for (const q of list) { r -= q[1]; if (r <= 0) return q[0]; } return list[0][0]; };

  // ---------- 시계 빠르기: 낮은 넉넉하게, 밤은 빨리 지나간다 (하루 약 12분) ----------
  const rate = t => (t >= 1260 || t < 300) ? 4 : 1.6;

  // 지역마다 하루 흐름을 얼마나 탈지. 이야기 속 어두운 하늘(먹물 비, 아직 되찾지 못한 지역)은 그대로 둔다
  const STRENGTH = { gp: S => S.flags.p_done ? 1 : 0, fire: S => S.flags.c1done ? 0.7 : 0, river: S => S.flags.c2done ? 0.8 : 0, forest: S => S.flags.c3done ? 0.8 : 0, mountain: S => S.flags.c4done ? 0.7 : 0, sky: S => S.flags.c5done ? 0.5 : 0, castle: () => 0, throne: () => 0 };
  function strength(area, S) { if (!area || area.indoor || AUTO) return 0; if (area.timeK) return area.timeK(S); const f = STRENGTH[area.id]; return f ? f(S) : 1; }
  const rainOk = area => area && area.id !== 'sky' && !area.noRain;

  // ---------- 해의 높이 ----------
  function sunState(t) {
    const a = (t - 360) / 780 * Math.PI, e = Math.sin(a);              // 6:00 해 뜸 → 19:00 해 짐
    return { a, e, day: smooth(-0.06, 0.3, e), night: 1 - smooth(-0.2, 0.02, e), warm: smooth(-0.14, 0.04, e) * (1 - smooth(0.12, 0.5, e)), eve: t > 720 };
  }
  function phaseName(t) { const h = t / 60; return h < 5 ? 'night' : h < 7 ? 'dawn' : h < 11 ? 'morning' : h < 16.5 ? 'day' : h < 19.5 ? 'evening' : 'night'; }

  // ---------- 요일: 月火水木金土日 (모두 8급 한자) · 1일째가 월요일 ----------
  const WEEK = [
    { ch: '月', tip: '달이 밝아 밤에도 환해요. 수달이 더 자주 나와요.' }, { ch: '火', tip: '몸이 따뜻해서 싸워도 기운이 덜 줄어요.' },
    { ch: '水', tip: '물고기가 잘 물어요.' }, { ch: '木', tip: '나무에 곤충이 많아서 잡기 쉬워요.' },
    { ch: '金', tip: '동전을 두 배로 받아요.' }, { ch: '土', tip: '이웃들이 부탁을 하나 더 해요.' }, { ch: '日', tip: '하루 종일 해가 쨍쨍 맑아요.' }];
  const weekOf = S => WEEK[(((S && S.day) || 1) - 1) % 7];

  // ---------- 날씨 ----------
  const W_NEXT = { clear: [['clear', 50], ['cloudy', 32], ['rain', 18]], cloudy: [['clear', 35], ['cloudy', 25], ['rain', 40]], rain: [['rainbow', 60], ['cloudy', 40]], rainbow: [['clear', 100]] };
  const W_LEN = { clear: [150, 320], cloudy: [90, 200], rain: [60, 140], rainbow: [40, 70] };
  function weatherOf(S) {
    if (!S.flags || !S.flags.p_done) return 'clear';
    if (weekOf(S).ch === '日') return 'clear';
    const now = (S.day || 1) * 1440 + (S.time || 0); let w = S.weather;
    if (!w || typeof w !== 'object' || !W_LEN[w.k]) w = S.weather = { k: 'clear', until: now + 200 };
    let guard = 0;
    while (now > w.until && guard++ < 40) { let k = pickW(W_NEXT[w.k]); const at = w.until % 1440; if (k === 'rainbow' && sunState(at).day < 0.6) k = 'cloudy'; w.k = k; w.until += rnd(W_LEN[k][0], W_LEN[k][1]); }
    return w.k;
  }
  const ICON = { clear: '☀️', cloudy: '☁️', rain: '🌧️', rainbow: '🌈' }, WNAME = { clear: '맑음', cloudy: '흐림', rain: '비', rainbow: '무지개' };

  // ---------- 장면 준비 ----------
  let st = null;   // 지금 지역의 기준값과 만든 것들
  const cur = { cloud: 0, wet: 0, bow: 0, night: 0, k: 0 };
  let glowTex = null;
  function radial() { if (glowTex) return glowTex; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); glowTex = new T.CanvasTexture(cv); return glowTex; }
  function onScene(s, area, S) {
    const u = s.userData, k = strength(area, S);
    st = { s, area, k, sunI: u.sun.intensity, sunC: u.sun.color.clone(), hemiI: u.hemi.intensity, hemiC: u.hemi.color.clone(), hemiG: u.hemi.groundColor.clone(), fog: s.fog.color.clone(), near: s.fog.near, far: s.fog.far, env: s.environment, lamps: [], glows: null, pool: [], rain: null, splash: null, poolT: 0, bugT: 0 };
    cur.wet = rainOk(area) && k > 0 && weatherOf(S) === 'rain' ? 1 : 0; cur.cloud = cur.wet || (k > 0 && weatherOf(S) === 'cloudy') ? 1 : 0; cur.bow = 0;
    if (k <= 0) return;
    const north = area.north || [0, -1]; st.east = [-north[1], north[0]]; st.south = [-north[0], -north[1]];
    try { const E = window.ENGINE; st.envNight = E.envFor({ sky: '#18224a', fog: '#141c38', ground: '#1a1824', sunCol: '#7088d8' }); st.envWarm = E.envFor({ sky: '#ff9a5c', fog: '#ffa070', ground: '#7a4a34', sunCol: '#ff9a50' }); st.envDawn = E.envFor({ sky: '#f2b8cc', fog: '#f6cad2', ground: '#665c6c', sunCol: '#ffb4a4' }); st.envGrey = E.envFor({ sky: '#8a94a2', fog: '#9aa2ae', ground: '#545a50', sunCol: '#c8ccd2' }); } catch (e) { }
    // 가로등: 전구 빛 + 바닥에 번지는 불빛 + 가까운 가로등 셋에만 진짜 빛
    s.traverse(o => { if (o.userData.streetLamp) st.lamps.push(o); });
    if (st.lamps.length) {
      const gm = new T.MeshBasicMaterial({ map: radial(), color: '#ffd28a', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
      const geo = new T.PlaneGeometry(7.5, 7.5); geo.rotateX(-Math.PI / 2);
      st.glows = gm; const v = new T.Vector3();
      st.lamps.forEach(l => { l.getWorldPosition(v); const m = new T.Mesh(geo, gm); m.position.set(v.x, 0.06, v.z); m.renderOrder = 2; s.add(m); l.userData.wp = [v.x, v.z]; });
      for (let i = 0; i < 3; i++) { const L = new T.PointLight('#ffd49a', 0, 11, 1.4); L.position.set(0, -50, 0); s.add(L); st.pool.push(L); }
    }
    // 비: 떨어지는 빗줄기와 바닥에 튀는 동그라미
    if (rainOk(area)) {
      const N = LOW ? 300 : 700, geo = new T.BoxGeometry(0.035, 0.95, 0.035);
      const L = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ color: '#eef4ff', transparent: true, opacity: 0.5, depthWrite: false, fog: false, toneMapped: false }), N); L.frustumCulled = false; L.renderOrder = 5; L.count = 0; s.add(L);
      const d = []; for (let i = 0; i < N; i++) d.push([rnd(-24, 24), rnd(0, 14), rnd(-28, 5), rnd(17, 25)]);
      st.rain = { L, d, N, m4: new T.Matrix4(), q: new T.Quaternion().setFromEuler(new T.Euler(0, 0, -0.12)), one: new T.Vector3(1, 1, 1), v: new T.Vector3() };
      const ring = new T.RingGeometry(0.07, 0.13, 12); ring.rotateX(-Math.PI / 2);
      const sp = new T.InstancedMesh(ring, new T.MeshBasicMaterial({ color: '#e8f2ff', transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }), 48); sp.frustumCulled = false; sp.renderOrder = 3;
      const m4 = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 48; i++) sp.setMatrixAt(i, m4); s.add(sp);
      st.splash = { sp, life: new Float32Array(48), xz: new Float32Array(96), i: 0, m4 };
    }
  }

  // ---------- 매 장면 ----------
  const tmpC = new T.Color(), tmpC2 = new T.Color();
  const C = {}; const col = h => C[h] || (C[h] = new T.Color(h));
  function apply(dt, t) {
    const g = G(); if (!g || !st || !g.E.scene || g.E.scene !== st.s) return; const S = g.S, E = g.E, R = window.ENGINE.R;
    const k = st.k; if (k <= 0) { ambientIndoor(S); return; }
    const sun = sunState(S.time), w = weatherOf(S), wetT = w === 'rain' && rainOk(st.area) ? 1 : 0, cloudT = w === 'cloudy' || wetT ? 1 : 0, bowT = w === 'rainbow' && sun.day > 0.5 ? 1 : 0;
    const a = Math.min(1, dt * 0.35); cur.wet += (wetT - cur.wet) * a; cur.cloud += (cloudT - cur.cloud) * a; cur.bow += (bowT - cur.bow) * Math.min(1, dt * 0.6); cur.night = sun.night * k; cur.k = k;
    const u = st.s.userData, night = sun.night * k * (weekOf(S).ch === '月' ? 0.82 : 1), warm = sun.warm * k, cloud = cur.cloud * k, wet = cur.wet * k;
    // 해(밤엔 달)의 자리: 동쪽에서 떠서 남쪽 높이 지나 서쪽으로
    const moon = night > 0.5, ang = moon ? sunState((S.time + 720) % 1440).a : sun.a, el = Math.max(0.18, Math.sin(ang));
    const ex = Math.cos(ang) * 26, sz = 12 + el * 6;
    E.sunOff[0] = st.east[0] * ex + st.south[0] * sz; E.sunOff[2] = st.east[1] * ex + st.south[1] * sz; E.sunOff[1] = 8 + el * 26;
    // 햇빛
    tmpC.copy(st.sunC).lerp(col(sun.eve ? '#ff7a36' : '#ffa890'), warm * 0.9).lerp(col('#8ea6ff'), night).lerp(col('#dfe6ee'), cloud * 0.5 * (1 - night));
    u.sun.color.copy(tmpC);
    u.sun.intensity = st.sunI * (1 - night * 0.62) * (1 + warm * 0.15) * (1 - cloud * 0.55) * (1 - wet * 0.25);
    // 하늘빛(반구광)
    u.hemi.color.copy(st.hemiC).lerp(col(sun.eve ? '#ffa878' : '#ffc4c4'), warm * 0.75).lerp(col('#5a6cae'), night).lerp(col('#c4ccd6'), cloud * 0.5 * (1 - night));
    u.hemi.groundColor.copy(st.hemiG).lerp(col('#1e1c2c'), night * 0.8);
    u.hemi.intensity = st.hemiI * (1 - night * 0.38) * (1 - wet * 0.15);
    // 안개
    tmpC2.copy(st.fog).lerp(col(sun.eve ? '#f2a682' : '#f4c8c4'), warm * 0.7).lerp(col('#1f2a4c'), night * 0.92).lerp(col(night > 0.5 ? '#20283a' : '#9aa4b0'), cloud * 0.55 + wet * 0.2);
    st.s.fog.color.copy(tmpC2); if (st.s.background && st.s.background.isColor) st.s.background.copy(tmpC2);
    st.s.fog.near = st.near * (1 - wet * 0.35 - (sun.eve ? 0 : warm * 0.25)); st.s.fog.far = st.far * (1 - wet * 0.25);
    R.toneMappingExposure = (1 - night * 0.3) * (1 - wet * 0.1) * (1 - cloud * 0.05);
    if (st.envNight) st.s.environment = night > 0.55 ? st.envNight : warm > 0.45 ? (sun.eve ? st.envWarm : st.envDawn) : cloud > 0.6 ? st.envGrey : st.env;
    // 창문과 가로등
    const lampOn = smooth(0.25, 0.6, night + warm * 0.35 + cloud * 0.15);
    (E.decorMats || []).forEach(m => { m.emissiveIntensity = lampOn * 1.15; });
    st.lamps.forEach(l => { const m = l.userData.streetLamp.material; m.emissiveIntensity = 0.6 + lampOn * 2.4; });
    if (st.glows) st.glows.opacity = lampOn * 0.55;
    if (st.pool.length && (st.poolT -= dt) < 0) {
      st.poolT = 0.4; const h = E.hero.position;
      const near = st.lamps.map(l => [l, Math.hypot(l.userData.wp[0] - h.x, l.userData.wp[1] - h.z)]).sort((p, q) => p[1] - q[1]).slice(0, st.pool.length);
      st.pool.forEach((L, i) => { const q = near[i]; if (q && q[1] < 30) { L.position.set(q[0].userData.wp[0], 3.0, q[0].userData.wp[1]); L.intensity = lampOn * 1.5; } else L.intensity = 0; });
    }
    rainTick(dt, E, wet);
    rainbow(cur.bow * k);
    grade(sun, warm, night, cloud, wet);
    bugsTick(dt, E, S, night, wet);
    window.AU && window.AU.ambient && window.AU.ambient({ rain: wet, night: night * (1 - wet), frog: wet > 0.5 || (night > 0.5 && /river|gp/.test(st.area.id)) ? 0.6 : 0, bird: sun.day > 0.4 && phaseName(S.time) !== 'day' && !wet ? 0.8 : sun.day > 0.4 && !wet ? 0.35 : 0 });
  }
  function ambientIndoor(S) {
    const g = G(); if (!g || !window.AU || !window.AU.ambient) return;
    const out = window.ENGINE && (window.GAME_API.PK.areas.gp), k = out ? strength(out, S) : 0, rain = k > 0 && weatherOf(S) === 'rain';
    window.AU.ambient({ rain: g.S.area === 'home' && rain ? 0.35 : 0, night: g.S.area === 'home' ? sunState(S.time).night * 0.3 : 0, frog: 0, bird: 0 });
  }
  function rainTick(dt, E, wet) {
    const r = st.rain; if (!r) return;
    const n = Math.floor(r.N * Math.min(1, wet * 1.1)); r.L.count = n; r.L.visible = n > 0; if (!n) return;
    const h = E.hero.position;
    for (let i = 0; i < n; i++) {
      const d = r.d[i]; d[1] -= d[3] * dt; d[0] += d[3] * dt * 0.12;
      if (d[1] < 0) { if (st.splash && Math.random() < 0.22) splashAt(h.x + d[0], h.z + d[2]); d[0] = rnd(-24, 24); d[2] = rnd(-28, 5); d[1] += 14; }
      r.v.set(h.x + d[0], d[1] + 0.47, h.z + d[2]); r.m4.compose(r.v, r.q, r.one); r.L.setMatrixAt(i, r.m4);
    }
    r.L.instanceMatrix.needsUpdate = true; r.L.material.opacity = 0.3 + wet * 0.3;
    const sp = st.splash; if (sp) { const m4 = sp.m4; let ch = false; for (let i = 0; i < 48; i++) { if (sp.life[i] <= 0) continue; sp.life[i] -= dt * 2.6; const k = Math.max(0, sp.life[i]), s = (1 - k) * 2.2 + 0.3; m4.makeScale(k > 0 ? s : 0, 1, k > 0 ? s : 0); m4.setPosition(sp.xz[i * 2], 0.07, sp.xz[i * 2 + 1]); sp.sp.setMatrixAt(i, m4); ch = true; } if (ch) sp.sp.instanceMatrix.needsUpdate = true; }
  }
  function splashAt(x, z) { const sp = st.splash, i = sp.i = (sp.i + 1) % 48; sp.life[i] = 1; sp.xz[i * 2] = x; sp.xz[i * 2 + 1] = z; }
  let gradeEl = null, warmEl = null; const gC = new T.Color(), gF = new T.Color();
  function layer(id) { const el = document.createElement('div'); el.id = id; const v = document.getElementById('vig'); if (v && v.parentNode) v.parentNode.insertBefore(el, v.nextSibling); else document.body.appendChild(el); return el; }
  function grade(sun, warm, night, cloud, wet) {
    if (!gradeEl) gradeEl = layer('grade');
    gC.set('#ffffff');
    const f = (c, a) => { gF.set('#ffffff').lerp(col(c), Math.min(1, Math.max(0, a))); gC.multiply(gF); };
    f(sun.eve ? '#ffc0a8' : '#f0d8ec', warm * 0.3); f('#6474c0', night * 0.58); f('#a4aebe', cloud * 0.32 + wet * 0.4);
    gradeEl.style.background = '#' + gC.getHexString(); gradeEl.hidden = false;
    if (!warmEl) warmEl = layer('warmth');
    warmEl.style.background = sun.eve ? '#ff7a4a' : '#ff9ac0'; warmEl.style.opacity = (warm * (sun.eve ? 0.42 : 0.3) * (1 - night * 0.6)).toFixed(3); warmEl.hidden = warm < 0.02;
  }
  // 무지개: 땅을 내려다보는 화면이라 하늘 쪽 위 가장자리에 걸리는 그림으로
  let bowEl = null;
  function rainbow(k) {
    if (!bowEl) { if (k < 0.02) return; bowEl = layer('rainbow'); }
    bowEl.style.opacity = (k * 0.85).toFixed(3); bowEl.hidden = k < 0.02;
  }
  // 곤충: 나비·잠자리는 낮에, 반딧불이는 밤에. 비가 오면 숨는다
  const BUG_WHEN = { firefly: 'night', whitebf: 'day', tigerbf: 'day', dragonfly: 'day', ladybug: 'day', cicada: 'day' };
  const BUG_RAIN = { whitebf: 1, tigerbf: 1, dragonfly: 1, ladybug: 0.5, cicada: 0.5, firefly: 1 };
  function bugsTick(dt, E, S, night, wet) {
    if ((st.bugT -= dt) > 0) return; st.bugT = 0.5;
    for (const en of E.ents) {
      if (en.kind !== 'bug') continue; const when = BUG_WHEN[en.id];
      let hide = when === 'night' ? night < 0.45 : when === 'day' ? night > 0.6 : false;
      if (wet > 0.5 && BUG_RAIN[en.id] && (en.ph / 6.28) < BUG_RAIN[en.id]) hide = true;
      en.hidden = hide;
      if (en.id === 'firefly' && en.obj && !hide) en.obj.traverse(o => { if (o.material && o.material.emissive && o.material.emissive.getHex() && o.userData.glowBase === undefined) { o.material = o.material.clone(); }; if (o.material && o.material.emissive && o.material.emissive.getHex() && o.userData.glowBase === undefined) o.userData.glowBase = o.material.emissiveIntensity; if (o.userData.glowBase !== undefined) o.material.emissiveIntensity = o.userData.glowBase * (1.5 + night * 2.5); });
    }
  }

  // 시간을 건너뛴 뒤에는 날씨가 천천히 바뀌지 않고 바로 맞춰진다
  function snap() { const g = G(); if (!g || !st) return; const w = weatherOf(g.S), ok = rainOk(st.area) && st.k > 0; cur.wet = ok && w === 'rain' ? 1 : 0; cur.cloud = st.k > 0 && (w === 'cloudy' || w === 'rain') ? 1 : 0; cur.bow = st.k > 0 && w === 'rainbow' && sunState(g.S.time).day > 0.5 ? 1 : 0; }

  // ---------- 밤에 엄마 전화 ----------
  let callBusy = false;
  async function momCall(S) {
    const g = G(); if (callBusy || AUTO || g.depth || g.E.frozen || S.area !== 'gp' || !S.flags.home_visit || !window.FAM) return;
    const s = window.FAM.ensure(), h = S.time / 60; if (s.today.called || h < 21 || h >= 23.9) return;
    s.today.called = 1; callBusy = true;
    try {
      g.AU.play('click');
      await g.run([['narr', '따르릉~ 따르릉~ 엄마에게서 전화가 왔어요.'], ['say', 'mom', '{N}아, 밤이 깊었어. 이제 집에 오렴~']]);
      const v = await g.ask('<p>어떻게 할까요?</p>', [{ t: '네, 집에 갈게요!', v: 1, c: 'red' }, { t: '조금만 더 놀래요', v: 0 }]);
      if (v === 1) { await g.run([['say', 'mom', '그래, 조심해서 오렴. 따뜻한 우유 데워 놓을게!']]); await g.enterArea('home', 'start'); }
      else await g.run([['say', 'mom', '그럼 조금만 더! 너무 늦지 말고, 길 건널 때 조심해야 해.']]);
    } finally { callBusy = false; }
  }

  // 새날 아침: 오늘의 요일 한자
  let weekBusy = false;
  async function weekBanner(g) {
    const S = g.S; if (AUTO || weekBusy || g.E.heroPose === 'lie' || !S.flags.p_done || g.depth || g.E.frozen || S.weekShown === S.day) return;
    weekBusy = true; S.weekShown = S.day; const w = weekOf(S), h = window.DATA.HANJA[w.ch];
    try { await g.banner(`오늘은 ${w.ch}요일!`, `${h.hun} ${h.eum}(${w.ch}) · ${w.tip}`, 2800); } finally { weekBusy = false; }
  }

  // ---------- 벤치에서 기다리기 ----------
  async function wait(en) {
    const g = G(), S = g.S, h = S.time / 60;
    const opts = [];
    if (h < 17) opts.push({ t: '해 질 녘까지 (저녁 6시)', v: 1080 });
    if (h < 20) opts.push({ t: '밤까지 (밤 9시)', v: 1260 });
    if (h >= 16 || h < 5) opts.push({ t: '아침까지 (아침 7시)', v: 420 });
    if (h >= 7 && h < 11) opts.push({ t: '낮까지 (낮 1시)', v: 780 });
    opts.push({ t: '그만', v: 0 });
    const v = await g.ask(`<p>벤치에 앉아 잠깐 쉬어요. 언제까지 기다릴까요?</p><p class="note">지금 ${window.FAM ? window.FAM.clockText(S) : ''} · ${WNAME[weatherOf(S)]}</p>`, opts.map(o => ({ t: o.t, v: o.v })));
    if (!v) return;
    await g.fade(true); const add = window.FAM ? window.FAM.advanceTo(v) : 0; S.energy = Math.min(100, (S.energy || 0) + Math.min(20, add / 30)); weatherOf(S); snap(); g.save(); await g.wait(400); await g.fade(false);
    const ph = phaseName(S.time); g.banner({ dawn: '새벽이 밝아 와요', morning: '좋은 아침!', day: '해가 높이 떴어요', evening: '노을이 지고 있어요', night: '밤이 되었어요' }[ph], window.FAM ? window.FAM.clockText(S) : '');
    g.updateHud();
  }
  window.SPOT_FN = window.SPOT_FN || {}; window.SPOT_FN.wait = wait;

  // ---------- 연결 ----------
  let lastS = null, callT = 0;
  function tick(dt, t) {
    const g = G(); if (!g) return;
    apply(dt, t);
    if ((callT -= dt) < 0) { callT = 1; momCall(g.S); weekBanner(g); }
  }
  function hook() { const E = window.ENGINE && window.ENGINE.E; if (!E || !E.ticks) return; if (!E.ticks.includes(tick)) E.ticks.push(tick); if (!E.sceneHooks.includes(onScene)) E.sceneHooks.push(onScene); }
  hook(); setInterval(hook, 1000);
  setInterval(() => { const ex = window.ENGINE && window.ENGINE.mode === 'explore', k = st && G() && G().E.scene === st.s ? st.k : 0; if (gradeEl && (!ex || k <= 0)) gradeEl.hidden = true; if (warmEl && (!ex || k <= 0)) warmEl.hidden = true; if (bowEl && (!ex || k <= 0)) bowEl.hidden = true; if (!ex && window.AU && window.AU.ambient) window.AU.ambient({ rain: cur.wet * cur.k * 0.4, night: 0, frog: 0, bird: 0 }); }, 300);

  const S = () => G() && G().S;
  window.SKY = {
    rate, phaseName, sunState, strength, WEEK, weekday: () => weekOf(S()),
    weather: () => { const s = S(); return s ? weatherOf(s) : 'clear'; },
    wet: () => cur.wet * cur.k, night: () => cur.night,
    phase: () => { const s = S(); return s ? phaseName(s.time) : 'day'; },
    icon: () => { const s = S(); if (!s) return ''; const w = weatherOf(s); return w === 'clear' && sunState(s.time).night > 0.5 ? '🌙' : ICON[w]; },
    label: () => { const s = S(); return s ? WNAME[weatherOf(s)] : ''; },
    setWeather: (k, mins = 120) => { const s = S(); if (!s || !W_LEN[k]) return; s.weather = { k, until: (s.day || 1) * 1440 + s.time + mins }; snap(); },   // 시험용
    snap
  };

  // 관평동: 수변공원 벤치에서 기다리기, 밤의 반딧불이
  window.GAME_PACKS = window.GAME_PACKS || [];
  window.GAME_PACKS.push({
    id: 'sky', version: 1,
    extend: {
      gp: {
        spots: S => S.flags.p_done ? [
          { id: 'wait_b1', type: 'wait', x: 63, z: -36, r: 1.8, free: false, label: '벤치에 앉아 기다리기' },
          { id: 'wait_b2', type: 'wait', x: 66, z: -55, r: 1.8, free: false, label: '벤치에 앉아 기다리기' }] : [],
        bugs: S => S.flags.p_done ? [{ x: 72, z: -40, r: 9, n: 4, set: [['firefly', 1]] }, { x: 92, z: 30, r: 6, n: 2, set: [['firefly', 1]] }] : []
      }
    }
  });
})();
