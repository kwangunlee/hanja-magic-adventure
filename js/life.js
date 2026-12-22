/* 한자 마법 대모험 — 생활 놀이: 가방, 수집 도감, 낚시, 곤충 채집, 인형뽑기, 집 꾸미기, 쉬기, 탈것
   game.js 가 window.GAME_API 를 열어 주면, 이 파일은 그것을 불러 쓴다. (game.js 보다 먼저 읽힌다) */
(function () {
  const G = () => window.GAME_API, D = () => window.LIFE_DATA;
  const BAG_MAX = 12, rnd = (a, b) => a + Math.random() * (b - a), AUTO = /autotest/.test(location.search);   // 자동 시험: 놀이는 바로 성공
  let snackToday = false;
  function ensure() {
    const s = G().S;
    s.bag = s.bag || []; s.caught = s.caught || {}; s.rides = s.rides || [];
    s.home = Object.assign({ fish: [], bugs: [], plush: [], slots: {}, wall: 'cream', floor: 'oak' }, s.home || {});
    if (typeof s.energy !== 'number') s.energy = 100; s.coins = s.coins || 0; s.inkBoost = s.inkBoost || 0;
    return s;
  }
  const itemName = it => it.k === 'fish' ? D().FISH[it.id].name : it.k === 'bug' ? D().BUGS[it.id].name : D().PLUSH[it.id];
  const modelOf = it => it.k === 'fish' ? 'fish_' + it.id : it.k === 'bug' ? 'bug_' + it.id : it.id;
  const iconOf = it => G().EN.icon(modelOf(it));
  const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  const rareOf = it => it.k === 'fish' ? D().FISH[it.id].rare : it.k === 'bug' ? D().BUGS[it.id].rare : 1;
  function freeze(on) { const g = G(); g.E.frozen = on || g.depth > 0; if (on) { g.E.target = null; g.E.vx = g.E.vz = 0; } }
  function addToBag(it) { const s = ensure(); if (!s.flags.got_bag) return 'nobag'; if (s.bag.length >= BAG_MAX) return 'full'; s.bag.push(it); G().notify('hBag'); G().save(); return 'ok'; }
  const say = (lines) => G().run(lines);

  // ---------- 탈것 ----------
  async function getRide(en) {
    const g = G(), s = ensure(), id = en.id, E = g.E;
    if (!s.rides.includes(id)) s.rides.push(id); s.flags['ride_' + id] = 1; s.ride = id;
    [en.obj, en.ring, en.tag].forEach(o => o && E.scene.remove(o)); E.ents.splice(E.ents.indexOf(en), 1);
    g.EN.setRide(id); g.AU.play('level'); g.save(); updateRideBtn();
    await g.banner(`${g.EN.RIDE_NAME[id]}를 얻었다!`, '훨씬 빨리 달릴 수 있어요', 1800);
    if (s.rides.length === 1) await say([['say', 'butdol', '우와, 신난다! 왼쪽 아래 탈것 단추를 누르면 걷기랑 바꿀 수 있어. 키보드라면 R 키야!', 'happy']]);
  }
  function cycleRide() {
    const g = G(), s = ensure(); if (!s.rides.length) return;
    if (g.PK.areas[s.area] && g.PK.areas[s.area].noRide) { g.banner('집 안에서는 탈 수 없어요', '밖에 나가서 타요', 1200); return; }
    const opts = [null, ...s.rides], i = opts.indexOf(s.ride || null), nx = opts[(i + 1) % opts.length];
    s.ride = nx; g.EN.setRide(nx); g.AU.play('click'); g.save(); updateRideBtn();
    g.banner(nx ? g.EN.RIDE_NAME[nx] : '걷기', nx ? '씽씽!' : '천천히 걸어요', 900);
  }
  const RIDE_ICON = {
    walk: '<path d="M9 4a2 2 0 1 0 0 .1M8 21l2-6 3 2v4M10 15l1-5 3 2 3 1M11 10l-3 2-1 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    bike: '<circle cx="6" cy="16" r="3.6" fill="#fff" stroke="currentColor" stroke-width="2"/><circle cx="18" cy="16" r="3.6" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M6 16l4-7h5l3 7M10 9l3 7M14 6h3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    kick: '<circle cx="5" cy="18" r="2.4" fill="#fff" stroke="currentColor" stroke-width="2"/><circle cx="19" cy="18" r="2.4" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M5 18h11l3-13M16 5h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    skate: '<path d="M3 13c1 2 2 2 3 2h12c1 0 2 0 3-2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="7.5" cy="18" r="2" fill="#fff" stroke="currentColor" stroke-width="2"/><circle cx="16.5" cy="18" r="2" fill="#fff" stroke="currentColor" stroke-width="2"/>'
  };
  function updateRideBtn() {
    const g = G(); if (!g) return; const b = document.getElementById('hRide'); if (!b) return;
    const s = g.S, A = g.PK.areas[s.area], show = g.EN.mode === 'explore' && (s.rides || []).length > 0 && !(A && A.noRide) && !document.getElementById('hud').hidden;
    b.hidden = !show; if (!show) return;
    const k = s.ride || 'walk'; if (b.dataset.k !== k) { b.dataset.k = k; b.querySelector('svg').innerHTML = RIDE_ICON[k]; b.querySelector('span').textContent = s.ride ? g.EN.RIDE_NAME[s.ride].replace('스케이트보드', '보드') : '걷기'; }
  }
  setInterval(() => { try { updateRideBtn(); } catch (e) { } }, 400);
  addEventListener('keydown', e => { const g = G(); if (!g || e.code !== 'KeyR' || g.EN.mode !== 'explore' || g.depth || e.target.closest?.('input,textarea') || !document.getElementById('ov').hidden) return; cycleRide(); });

  // ---------- 잡은 것 ----------
  async function gotCatch(it, where) {
    const g = G(), s = ensure(), nm = itemName(it), key = it.k[0] + ':' + it.id, first = !s.caught[key];
    if (it.k === 'fish') { s.flags.caught_fish = 1; s.caught[key] = Math.max(s.caught[key] || 0, it.cm); }
    else { s.flags[it.k === 'bug' ? 'caught_bug' : 'won_plush'] = 1; s.caught[key] = (s.caught[key] || 0) + 1; }
    const r = addToBag(it); g.AU.play(first ? 'level' : 'leaf'); g.updateQuest && g.updateQuest(); g.save();
    if (AUTO) { (window.__log || []).push(`[잡음] ${nm}${it.cm ? ' ' + it.cm + 'cm' : ''} → ${r}`); g.updateHud(); return; }
    const m = g.modal(`<div class="mcard catch" role="dialog" aria-label="${nm}"><div class="ctag">${it.k === 'fish' ? '물고기' : it.k === 'bug' ? '곤충' : '인형'}${first ? ' · 처음 만났어요!' : ''}</div>
      <img class="cicon" src="${iconOf(it)}" alt=""><h2>${nm}${it.cm ? ` <small>${it.cm}cm</small>` : ''}</h2><p class="cstar">${stars(rareOf(it))}</p>
      <p>${it.k === 'fish' ? D().FISH[it.id].desc : it.k === 'bug' ? D().BUGS[it.id].desc : '푹신푹신한 인형이에요. 집에 가져가 꾸며 봐요.'}</p>
      <p class="note">${r === 'ok' ? `가방에 넣었어요 (${s.bag.length}/${BAG_MAX})` : '가방이 꽉 찼어요! 집에 들러 정리하고 와요.'}</p>
      <div class="row" style="justify-content:center">${r === 'ok' ? '<button class="btn red" type="button" data-v="ok">좋아!</button>' : '<button class="btn" type="button" data-v="ok">놓아주기</button>'}</div></div>`);
    if (first) g.FX.burst(innerWidth / 2, innerHeight * 0.3, '#ffd23f');
    await new Promise(res => m.querySelector('[data-v]').onclick = () => { g.AU.play('click'); g.closeModal(m); res(); });
    g.updateHud();
  }

  // ---------- 낚시 ----------
  function pickFish(place) {
    const L = Object.entries(D().FISH).filter(([, f]) => f.where.includes(place)), w = L.map(([, f]) => ({ 1: 10, 2: 3.5, 3: ensure().flags.clean_stream && place === 'gp' ? 1.6 : 0.5 })[f.rare]);
    let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < L.length; i++) { r -= w[i]; if (r <= 0) return L[i][0]; } return L[0][0];
  }
  async function fishing(en) {
    const g = G(), s = ensure();
    if (!s.flags.got_rod) return say([['say', 'butdol', '물고기가 보이는데 낚싯대가 없네. 5단지 우리 집에 가서 아빠께 여쭤 보자!']]);
    if (!s.flags.got_bag) return say([['say', 'butdol', '잡은 물고기를 넣을 가방이 없어. 집에 가서 엄마께 받아 오자!']]);
    if (s.bag.length >= BAG_MAX) return say([['say', 'butdol', '가방이 꽉 찼어. 집에 가서 어항에 넣고 오자!']]);
    freeze(true); const res = await fishGame(en.data.place || s.area); freeze(false);
    if (res) await gotCatch({ k: 'fish', id: res.id, cm: res.cm });
  }
  function fishGame(place) {
    const g = G(); if (AUTO) { const id = pickFish(place), f = D().FISH[id]; return Promise.resolve({ id, cm: Math.round(rnd(f.cm[0], f.cm[1])) }); }
    return new Promise(done => {
      const m = g.modal(`<div class="mcard mini" role="dialog" aria-label="낚시"><button class="btn sm mclose" type="button" data-x>그만하기</button><h2>낚시</h2>
        <canvas class="mcv" width="560" height="300"></canvas><p class="mmsg" aria-live="polite">물가에 낚싯대를 드리워요.</p>
        <div class="row" style="justify-content:center"><button class="btn red big" type="button" data-b>던지기!</button></div></div>`);
      const cv = m.querySelector('canvas'), c = cv.getContext('2d'), msg = m.querySelector('.mmsg'), btn = m.querySelector('[data-b]');
      let st = 'idle', t0 = performance.now(), waitT = 0, biteT = 0, prog = 0, fish = null, bx = 360, by = 180, raf = 0, nib = 0, ended = false;
      const setBtn = (txt, cls = 'red') => { btn.textContent = txt; btn.className = 'btn big ' + cls; };
      const finish = r => { if (ended) return; ended = true; cancelAnimationFrame(raf); removeEventListener('keydown', onK, true); g.closeModal(m); done(r); };
      function press(ts) {
        const now = ts || performance.now();
        if (st === 'idle') { st = 'cast'; t0 = now; bx = rnd(300, 470); by = rnd(150, 215); g.AU.play('stroke', 2); msg.textContent = '찌가 쏙 들어갈 때까지 기다려요…'; setBtn('기다려요…', ''); }
        else if (st === 'wait') { st = 'idle'; g.AU.play('miss'); msg.textContent = '앗, 너무 일찍 당겼어요! 물고기가 놀라 달아났어요. 다시 던져 봐요.'; setBtn('다시 던지기!'); }
        else if (st === 'bite') { if (now - biteT < (ensure().flags.gold_float ? 1900 : 1250)) { st = 'reel'; prog = 0.3; t0 = now; fish = pickFish(place); g.AU.play('crit'); msg.textContent = '걸렸다! 단추를 마구 눌러서 감아요!'; setBtn('감아요! 마구마구!'); } }
        else if (st === 'reel') { prog = Math.min(1.05, prog + 0.12); g.AU.play('stroke', Math.floor(prog * 6)); }
      }
      const onK = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(e.timeStamp); } };
      addEventListener('keydown', onK, true);
      btn.addEventListener('pointerdown', e => { e.preventDefault(); press(e.timeStamp); });
      m.querySelector('[data-x]').onclick = () => finish(null);
      let last = performance.now();
      function frame(now) {
        const dt = Math.min(0.1, (now - last) / 1000); last = now; const W = cv.width, H = cv.height, tt = now / 1000;
        const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#9fd8ff'); gr.addColorStop(0.35, '#5ab8e8'); gr.addColorStop(1, '#2a7ab8'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
        c.fillStyle = '#7cc25e'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H * 0.62); c.quadraticCurveTo(110, H * 0.55, 170, H); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; for (let i = 0; i < 7; i++) { const y = 70 + i * 34, o = (tt * 30 + i * 60) % 120; c.beginPath(); c.moveTo(180 + o, y); c.quadraticCurveTo(220 + o, y - 6, 260 + o, y); c.stroke(); }
        // 물고기 그림자
        if (st === 'wait' || st === 'bite' || st === 'reel') { c.fillStyle = 'rgba(20,40,70,.35)'; const fx = bx + Math.sin(tt * (st === 'reel' ? 6 : 1.2)) * (st === 'reel' ? 30 : 60), fy = by + 30; c.beginPath(); c.ellipse(fx, fy, 34, 12, 0, 0, 7); c.fill(); }
        if (st === 'cast') { const k = Math.min(1, (now - t0) / 550); if (k >= 1) { st = 'wait'; waitT = now + rnd(1500, 3800) * (window.SKY && window.SKY.wet() > 0.5 ? 0.6 : 1) * ((window.SKY && window.SKY.weekday().ch) === '水' ? 0.7 : 1); nib = now + rnd(500, 1200); } }
        if (st === 'wait' && now > waitT) { st = 'bite'; biteT = now; g.AU.play('crit'); msg.textContent = '지금이야! 눌러요!'; setBtn('당겨요!!', 'gold'); }
        if (st === 'bite' && now - biteT > (ensure().flags.gold_float ? 1900 : 1250)) { st = 'idle'; g.AU.play('miss'); msg.textContent = '물고기가 미끼만 먹고 달아났어요. 다시 해 봐요!'; setBtn('다시 던지기!'); }
        if (st === 'reel') { prog -= dt * 0.24; if (prog >= 1) { const f = D().FISH[fish], cm = Math.round(rnd(f.cm[0], f.cm[1])); g.AU.play('win'); finish({ id: fish, cm }); return; } if (prog <= 0 || now - t0 > 8000) { st = 'idle'; g.AU.play('miss'); msg.textContent = '줄이 느슨해져서 놓쳤어요. 더 빨리 눌러 봐요!'; setBtn('다시 던지기!'); } }
        // 낚싯줄과 찌
        const tipX = 60, tipY = 40; let cx = bx, cy = by;
        if (st === 'idle') { cx = 160; cy = 110; }
        if (st === 'cast') { const k = Math.min(1, (now - t0) / 550); cx = 160 + (bx - 160) * k; cy = 110 + (by - 110) * k - Math.sin(k * Math.PI) * 90; }
        if (st === 'wait') cy = by + (now > nib && now < nib + 260 ? 4 : 0) + Math.sin(tt * 3) * 1.5;
        if (st === 'wait' && now > nib + 600) nib = now + rnd(600, 1400);
        if (st === 'bite') cy = by + 14;
        if (st === 'reel') { cx = bx + Math.sin(tt * 9) * 8; cy = by + 8; }
        c.strokeStyle = '#5a3a26'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(-10, 120); c.lineTo(tipX, tipY); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(tipX, tipY); c.quadraticCurveTo((tipX + cx) / 2, Math.max(tipY, cy) - (st === 'reel' ? 0 : 20), cx, cy); c.stroke();
        if (st !== 'idle' && st !== 'cast') { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; const rr = 10 + ((tt * 40) % 26); c.beginPath(); c.ellipse(cx, by + 6, rr, rr * 0.35, 0, 0, 7); c.stroke(); }
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(cx, cy, 8, Math.PI, 0); c.fill(); c.fillStyle = '#e8302a'; c.beginPath(); c.arc(cx, cy, 8, 0, Math.PI); c.fill(); c.strokeStyle = '#1d1714'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 8, 0, 7); c.stroke();
        if (st === 'bite') { c.fillStyle = '#ffd23f'; c.strokeStyle = '#1d1714'; c.lineWidth = 6; c.font = '64px Jua, sans-serif'; c.textAlign = 'center'; c.strokeText('!', cx, cy - 26); c.fillText('!', cx, cy - 26); }
        cv._st = st;
        if (st === 'reel') { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(W - 46, 30, 22, H - 60); c.fillStyle = prog > 0.7 ? '#7cc25e' : prog > 0.35 ? '#ffd23f' : '#ff7a6a'; const hgt = (H - 64) * Math.max(0, Math.min(1, prog)); c.fillRect(W - 44, H - 32 - hgt, 18, hgt); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(W - 46, 30, 22, H - 60); }
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
    });
  }

  // ---------- 곤충 채집 ----------
  async function catchBug(en) {
    const g = G(), s = ensure();
    if (!s.flags.got_net) return say([['say', 'butdol', `${D().BUGS[en.id].name}다! 잠자리채가 있으면 잡을 수 있을 텐데… 집에 가서 동생에게 빌려 보자!`]]);
    if (!s.flags.got_bag) return say([['say', 'butdol', '잡은 곤충을 넣을 가방이 없어. 집에 가서 엄마께 받아 오자!']]);
    if (s.bag.length >= BAG_MAX) return say([['say', 'butdol', '가방이 꽉 찼어. 집에 가서 곤충 채집통에 넣고 오자!']]);
    freeze(true); const ok = await bugGame(en.id, !!en.data.fly); freeze(false);
    if (ok) { const E = g.E; E.scene.remove(en.obj); const i = E.ents.indexOf(en); if (i >= 0) E.ents.splice(i, 1); await gotCatch({ k: 'bug', id: en.id }); }
  }
  function bugGame(id, fly) {
    const g = G(); if (AUTO) return Promise.resolve(true);
    return new Promise(done => {
      const m = g.modal(`<div class="mcard mini" role="dialog" aria-label="곤충 채집"><button class="btn sm mclose" type="button" data-x>그만하기</button><h2>${D().BUGS[id].name} 잡기</h2>
        <canvas class="mcv" width="520" height="300"></canvas><p class="mmsg" aria-live="polite">곤충이 가운데 동그라미에 들어올 때 눌러요!</p>
        <div class="row" style="justify-content:center"><button class="btn red big" type="button" data-b>잡아라!</button></div></div>`);
      const cv = m.querySelector('canvas'), c = cv.getContext('2d'), msg = m.querySelector('.mmsg'), img = new Image(); img.src = g.EN.icon('bug_' + id);
      let tries = 3, speed = fly ? 0.75 : 0.45, raf = 0, ended = false, bxy = [0, 0], swing = 0, phase = Math.random() * 6;
      const finish = r => { if (ended) return; ended = true; cancelAnimationFrame(raf); removeEventListener('keydown', onK, true); setTimeout(() => { g.closeModal(m); done(r); }, r ? 500 : 0); };
      const cx = 260, cy = 160, R = (window.SKY && window.SKY.weekday().ch) === '木' ? 75 : 60;
      function press() {
        if (ended) return; swing = performance.now();
        const d = Math.hypot(bxy[0] - cx, bxy[1] - cy);
        if (d < R) { g.AU.play('crit'); msg.textContent = '잡았다!'; finish(true); return; }
        tries--; g.AU.play('miss'); speed *= 1.15;
        if (tries <= 0) { msg.textContent = '휘익… 도망가 버렸어요. 다음에 다시 만나요!'; setTimeout(() => finish(false), 900); ended = true; cancelAnimationFrame(raf); removeEventListener('keydown', onK, true); setTimeout(() => { g.closeModal(m); done(false); }, 1100); return; }
        msg.textContent = `아깝다! 기회가 ${tries}번 남았어요.`;
      }
      const onK = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(); } };
      addEventListener('keydown', onK, true);
      m.querySelector('[data-b]').addEventListener('pointerdown', e => { e.preventDefault(); press(); });
      cv.addEventListener('pointerdown', e => { e.preventDefault(); press(); });
      m.querySelector('[data-x]').onclick = () => finish(false);
      function frame(now) {
        const W = cv.width, H = cv.height, tt = now / 1000 * speed + phase;
        const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#d8f4ff'); gr.addColorStop(0.55, '#c8eab0'); gr.addColorStop(1, '#7cc25e'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
        for (let i = 0; i < 18; i++) { const x = (i * 71) % W, y = H - 30 - (i % 4) * 18; c.fillStyle = ['#ff9ec7', '#ffe066', '#ffffff', '#c7a6ff'][i % 4]; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); c.strokeStyle = '#4c9a3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + 6); c.lineTo(x, H); c.stroke(); }
        const x = cx + Math.sin(tt * 1.3) * 190 + Math.sin(tt * 3.1) * 30, y = cy + Math.sin(tt * 1.9 + 1) * (fly ? 95 : 40) + Math.cos(tt * 4.2) * 12; bxy = [x, y]; cv._bxy = bxy;
        const inside = Math.hypot(x - cx, y - cy) < R; if (inside) { c.fillStyle = 'rgba(255,230,120,.35)'; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill(); }
        c.strokeStyle = inside ? '#ffd23f' : 'rgba(255,255,255,.95)'; c.lineWidth = inside ? 8 : 6; c.setLineDash([10, 8]); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke(); c.setLineDash([]);
        c.strokeStyle = '#1d1714'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R + 4, 0, 7); c.stroke();
        if (img.complete) { const s2 = 96 + Math.sin(tt * 20) * (fly ? 6 : 1); c.drawImage(img, x - s2 / 2, y - s2 / 2, s2, s2); }
        const k = Math.max(0, 1 - (now - swing) / 300); if (k > 0) { c.strokeStyle = 'rgba(255,255,255,' + k + ')'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, R * (1.4 - k * 0.4), 0, 7); c.stroke(); }
        c.fillStyle = '#e8302a'; c.font = '26px Jua, sans-serif'; c.textAlign = 'left'; c.fillText('♥'.repeat(tries), 14, 34);
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
    });
  }

  // ---------- 인형뽑기 ----------
  async function claw(mid) {
    const g = G(), s = ensure(), mc = D().MACHINES[mid];
    if (!s.flags.got_bag) return say([['say', 'owner', '뽑은 인형을 넣어 갈 가방이 없구나. 집에서 가방을 챙겨 오렴!']]);
    if (s.bag.length >= BAG_MAX) return say([['say', 'owner', '가방이 꽉 찼네! 집에 인형을 두고 다시 오렴.']]);
    freeze(true); const won = await clawGame(mc); freeze(false);
    for (const id of won) await gotCatch({ k: 'plush', id });
  }
  function clawGame(mc) {
    const g = G(), s = ensure(); if (AUTO) { if (s.coins < mc.cost) return Promise.resolve([]); s.coins -= mc.cost; return Promise.resolve([mc.set[0]]); }
    return new Promise(done => {
      const m = g.modal(`<div class="mcard mini claw" role="dialog" aria-label="인형뽑기"><button class="btn sm mclose" type="button" data-x>그만하기</button><h2>${mc.name} <small class="coins">동전 <b>${s.coins}</b>개 · 한 판 ${mc.cost}개</small></h2>
        <div class="clawwrap"><canvas class="mcv" width="420" height="420"></canvas><div class="clawctl"><p class="mmsg" aria-live="polite">◀ ▶ 로 집게를 옮기고 '내려!'를 눌러요.</p>
        <div class="row" style="justify-content:center"><button class="btn big" type="button" data-l aria-label="왼쪽">◀</button><button class="btn big" type="button" data-r aria-label="오른쪽">▶</button></div><button class="btn red big" type="button" data-d>내려!</button></div></div></div>`);
      const cv = m.querySelector('canvas'), c = cv.getContext('2d'), msg = m.querySelector('.mmsg'), coinsEl = m.querySelector('.coins b');
      const prizes = [], imgs = {}; mc.set.forEach(id => { if (!imgs[id]) { imgs[id] = new Image(); imgs[id].src = g.EN.icon(id); } });
      for (let i = 0; i < 7; i++) { const id = mc.set[i % mc.set.length]; prizes.push({ id, x: 130 + i * 38 + rnd(-8, 8), y: 338 - (i % 2) * 22, rot: rnd(-0.4, 0.4) }); }
      let x = 300, y = 50, dir = 0, st = 'move', t0 = 0, held = null, raf = 0, ended = false, slipAt = 0; const won = [];
      const finish = () => { if (ended) return; ended = true; cancelAnimationFrame(raf); removeEventListener('keydown', onK, true); removeEventListener('keyup', onKU, true); g.closeModal(m); done(won); };
      function drop() {
        if (st !== 'move') return;
        if (s.coins < mc.cost) { g.AU.play('miss'); msg.textContent = '동전이 모자라요. 반짝이 잎을 모으거나 먹물 괴물을 물리치면 동전이 생겨요!'; return; }
        s.coins -= mc.cost; coinsEl.textContent = s.coins; g.save(); g.AU.play('click'); st = 'down'; t0 = performance.now(); msg.textContent = '두근두근…';
      }
      const onK = e => { if (e.key === 'ArrowLeft') { dir = -1; e.preventDefault(); } else if (e.key === 'ArrowRight') { dir = 1; e.preventDefault(); } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); drop(); } };
      const onKU = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') dir = 0; };
      addEventListener('keydown', onK, true); addEventListener('keyup', onKU, true);
      const hold = (el, d) => { el.addEventListener('pointerdown', e => { e.preventDefault(); dir = d; }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => el.addEventListener(ev, () => { if (dir === d) dir = 0; })); };
      hold(m.querySelector('[data-l]'), -1); hold(m.querySelector('[data-r]'), 1);
      m.querySelector('[data-d]').addEventListener('pointerdown', e => { e.preventDefault(); drop(); });
      m.querySelector('[data-x]').onclick = finish;
      let last = performance.now();
      function frame(now) {
        const dt = Math.min(0.1, (now - last) / 1000); last = now; const W = cv.width, H = cv.height;
        if (st === 'move') x = Math.max(95, Math.min(W - 40, x + dir * 170 * dt));
        if (st === 'down') { y += 240 * dt; if (y >= 300) { y = 300; st = 'grab'; t0 = now; } }
        if (st === 'grab' && now - t0 > 350) {
          let best = null, bd = 1e9; prizes.forEach(p => { const d = Math.abs(p.x - x); if (d < bd) { bd = d; best = p; } });
          const ch = bd < 10 ? 0.8 : bd < 20 ? 0.5 : bd < 30 ? 0.25 : 0;
          if (best && Math.random() < ch) { held = best; prizes.splice(prizes.indexOf(best), 1); slipAt = Math.random() < 0.13 ? rnd(0.3, 0.8) : 2; g.AU.play('buff'); } else { held = null; g.AU.play('miss'); }
          st = 'up';
        }
        if (st === 'up') { y -= 200 * dt; if (y <= 50) { y = 50; st = held ? 'carry' : 'move'; if (!held) msg.textContent = '아깝다! 인형 한가운데에 집게를 맞춰 봐요.'; } }
        if (st === 'carry') { const x0 = x; x -= 150 * dt; const k = 1 - (x - 55) / Math.max(1, (x0 - 55) + 150 * dt); void k; if (held && slipAt < 1 && x < 95 + (W - 135) * (1 - slipAt)) { held.y = 338; held.x = x; prizes.push(held); held = null; g.AU.play('miss'); msg.textContent = '앗! 인형이 미끄러졌어요… 다시 도전!'; st = 'back'; }
          if (x <= 55) { x = 55; st = 'drop'; t0 = now; } }
        if (st === 'back') { x += 150 * dt; if (x >= 200) st = 'move'; }
        if (st === 'drop' && now - t0 > 300) { won.push(held.id); g.AU.play('win'); msg.textContent = `뽑았다! ${D().PLUSH[held.id]}!`; g.FX.burst(innerWidth / 2, innerHeight * 0.4, '#ff7ab8'); held = null; st = 'back';
          if (s.bag.length + won.length >= BAG_MAX) { msg.textContent += ' 가방이 꽉 찼어요.'; setTimeout(finish, 900); } }
        // 그리기
        const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#ffe6f2'); gr.addColorStop(1, '#ffc8e0'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
        c.fillStyle = '#e8d0ff'; c.fillRect(0, H - 50, W, 50); c.fillStyle = '#5a3a6a'; c.fillRect(10, H - 120, 80, 110); c.fillStyle = '#2a1a3a'; c.fillRect(18, H - 112, 64, 96); c.fillStyle = '#ffd23f'; c.font = '18px Jua, sans-serif'; c.textAlign = 'center'; c.fillText('나오는 곳', 50, H - 128);
        prizes.slice().sort((a, b) => a.y - b.y).forEach(p => { const im = imgs[p.id]; if (im.complete) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.drawImage(im, -40, -40, 80, 80); c.restore(); } });
        c.strokeStyle = '#8a8a9a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y); c.stroke();
        c.fillStyle = '#c8ccd6'; c.fillRect(x - 30, 0, 60, 14);
        const open = st === 'down' || st === 'move' || st === 'back' ? 1 : st === 'grab' ? Math.max(0, 1 - (now - t0) / 300) : 0;
        if (held && imgs[held.id].complete) c.drawImage(imgs[held.id], x - 36, y + 6, 72, 72);
        c.strokeStyle = '#6a6a7a'; c.lineWidth = 6; c.lineCap = 'round'; [-1, 1].forEach(sd => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + sd * (14 + 18 * open), y + 26); c.lineTo(x + sd * (6 + 14 * open), y + 46); c.stroke(); }); c.fillStyle = '#9a9aaa'; c.beginPath(); c.arc(x, y, 10, 0, 7); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 8; c.beginPath(); c.moveTo(W - 30, 20); c.lineTo(W - 60, H - 60); c.stroke();
        cv._dbg = { prizes, x, st };
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
    });
  }

  // ---------- 집: 쉬기, 어항·채집통, 꾸미기 ----------
  async function rest() {
    const g = G(), s = ensure(); freeze(true);
    await g.fade(true); g.AU.play('heal'); s.energy = 100; s.inkBoost = 3; g.save(); await g.wait(900); await g.fade(false); freeze(false); g.updateHud();
    await g.banner('기운 가득!', '다음 전투 3번은 먹물을 가득 채우고 시작해요', 2000);
  }
  function homeOnly() { const g = G(); if (g.S.area !== 'home') { g.banner('집에서만 할 수 있어요', '5단지 우리 집에 가요', 1400); return false; } return true; }
  async function tankMenu(kind) {
    const g = G(), s = ensure(); if (!homeOnly()) return;
    const isF = kind === 'fish', store = isF ? s.home.fish : s.home.bugs, inBag = s.bag.filter(i => i.k === kind), DATA = isF ? D().FISH : D().BUGS;
    if (AUTO) { if (inBag.length) { s.bag = s.bag.filter(i => { if (i.k !== kind) return true; store.push(i.id); return false; }); s.flags[isF ? 'tank_fish' : 'box_bug'] = 1; g.save(); g.refreshArea(); } return; }
    const counts = {}; store.forEach(id => counts[id] = (counts[id] || 0) + 1);
    const m = g.modal(`<div class="mcard" role="dialog" aria-label="${isF ? '어항' : '곤충 채집통'}" style="width:min(620px,calc(100vw - 24px))"><button class="btn sm mclose" type="button" data-x>닫기</button><h2>${isF ? '거실 어항' : '곤충 채집통'} <small>${store.length}마리</small></h2>
      <div class="igrid">${Object.keys(counts).length ? Object.entries(counts).map(([id, n]) => `<div class="icell"><img src="${g.EN.icon((isF ? 'fish_' : 'bug_') + id)}" alt=""><b>${DATA[id].name}</b><small>× ${n}</small></div>`).join('') : `<p class="note">아직 텅 비었어요.</p>`}</div>
      <p class="note">가방 속 ${isF ? '물고기' : '곤충'}: ${inBag.length}마리</p>
      <div class="row" style="justify-content:center">${inBag.length ? `<button class="btn red" type="button" data-put>가방에서 모두 넣기</button>` : ''}</div></div>`);
    await new Promise(res => {
      m.querySelector('[data-x]').onclick = () => { g.AU.play('click'); g.closeModal(m); res(); };
      const p = m.querySelector('[data-put]'); if (p) p.onclick = () => { s.bag = s.bag.filter(i => { if (i.k !== kind) return true; store.push(i.id); return false; }); s.flags[isF ? 'tank_fish' : 'box_bug'] = 1; g.AU.play('level'); g.save(); g.closeModal(m); res(); g.refreshArea(); g.banner(isF ? '어항에 넣었어요!' : '채집통에 넣었어요!', isF ? '물고기들이 신나게 헤엄쳐요' : '곤충들이 꼬물꼬물', 1500); };
    });
  }
  async function decoMenu() {
    const g = G(), s = ensure(); if (!homeOnly()) return;
    const bagPlush = s.bag.filter(i => i.k === 'plush');
    if (bagPlush.length) { bagPlush.forEach(i => s.home.plush.push(i.id)); s.bag = s.bag.filter(i => i.k !== 'plush'); g.banner('가방 속 인형을 꺼냈어요', `${bagPlush.length}개`, 1200); }
    const L = D(), owned = {}; s.home.plush.forEach(id => owned[id] = (owned[id] || 0) + 1);
    if (AUTO) { const k = Object.keys(owned)[0]; if (k) { s.home.slots.s1 = k; s.flags.deco_done = 1; g.save(); g.refreshArea(); } return; }
    const opt = (sel) => `<option value="">— 비우기 —</option>` + Object.keys(owned).map(id => `<option value="${id}" ${sel === id ? 'selected' : ''}>${L.PLUSH[id]}</option>`).join('');
    const m = g.modal(`<div class="mcard" role="dialog" aria-label="집 꾸미기" style="width:min(660px,calc(100vw - 24px))"><button class="btn sm mclose" type="button" data-x>닫기</button><h2>우리 집 꾸미기</h2>
      <div class="field"><span>벽지</span><div class="seg">${Object.entries(L.WALLS).map(([k, [n, c]]) => `<label><input type="radio" name="dw" value="${k}" ${s.home.wall === k ? 'checked' : ''}><span><i class="sw" style="background:${c}"></i>${n}</span></label>`).join('')}</div></div>
      <div class="field"><span>바닥</span><div class="seg">${Object.entries(L.FLOORS).map(([k, [n, c]]) => `<label><input type="radio" name="df" value="${k}" ${s.home.floor === k ? 'checked' : ''}><span><i class="sw" style="background:${c}"></i>${n}</span></label>`).join('')}</div></div>
      <div class="field"><span>인형 놓기 ${Object.keys(owned).length ? '' : '<small style="color:#8a6a3a">(캐치팡팡 오락실에서 인형을 뽑아 와요)</small>'}</span><div class="slots">${Object.entries(L.SLOTS).map(([k, sl]) => `<label class="slot"><b>${sl[0]}</b><select data-slot="${k}">${opt(s.home.slots[k] || '')}</select></label>`).join('')}</div></div>
      <div class="row" style="justify-content:flex-end"><button class="btn red" type="button" data-ok>꾸미기 완료</button></div></div>`);
    await new Promise(res => {
      const close = apply => { if (apply) { s.home.wall = (m.querySelector('input[name=dw]:checked') || {}).value || s.home.wall; s.home.floor = (m.querySelector('input[name=df]:checked') || {}).value || s.home.floor; const left = Object.assign({}, owned); let over = 0; m.querySelectorAll('[data-slot]').forEach(sel => { const v = sel.value; if (v && left[v] > 0) { left[v]--; s.home.slots[sel.dataset.slot] = v; } else { if (v) over++; delete s.home.slots[sel.dataset.slot]; } }); if (over) setTimeout(() => g.banner('인형이 모자라요', '같은 인형은 가진 개수만큼만 놓을 수 있어요', 1800), 300); if (Object.keys(s.home.slots).length) s.flags.deco_done = 1; g.save(); } g.AU.play(apply ? 'level' : 'click'); g.closeModal(m); res(); if (apply) g.refreshArea(); };
      m.querySelector('[data-x]').onclick = () => close(false); m.querySelector('[data-ok]').onclick = () => close(true);
    });
  }

  // ---------- 가방과 수집 도감 ----------
  function openBag(tab = 'bag') {
    const g = G(), s = ensure();
    if (!s.flags.got_bag) { g.banner('아직 가방이 없어요', '5단지 우리 집에서 엄마께 받아요', 1800); return; }
    const L = D(), atHome = s.area === 'home';
    const cell = (it, i) => `<button class="icell" type="button" data-i="${i}"><img src="${iconOf(it)}" alt=""><b>${itemName(it)}</b><small>${it.cm ? it.cm + 'cm' : it.k === 'plush' ? '인형' : '곤충'}</small></button>`;
    const dex = (title, obj, pre, mk) => `<h3>${title} <small>${Object.keys(obj).filter(id => s.caught[pre + id]).length}/${Object.keys(obj).length}</small></h3><div class="igrid">${Object.entries(obj).map(([id, v]) => { const got = s.caught[pre + id]; return `<div class="icell ${got ? '' : 'unk'}"><img src="${g.EN.icon(mk(id))}" alt=""><b>${got ? (v.name || v) : '???'}</b><small>${got ? (pre === 'f:' ? '최고 ' + got + 'cm' : got + '번') : stars(v.rare || 1)}</small></div>`; }).join('')}</div>`;
    const m = g.modal(`<div class="mcard bag" role="dialog" aria-label="가방" style="width:min(760px,calc(100vw - 24px))"><button class="btn sm mclose" type="button" data-x>닫기</button>
      <h2>${tab === 'bag' ? '내 가방' : '수집 도감'}</h2>
      <div class="tabs"><button class="btn sm ${tab === 'bag' ? 'gold' : ''}" type="button" data-t="bag">가방</button><button class="btn sm ${tab === 'dex' ? 'gold' : ''}" type="button" data-t="dex">수집 도감</button>${window.WILD ? `<button class="btn sm" type="button" data-album>관찰 사진첩</button>` : ''}</div>
      <p class="bstat2">동전 <b>${s.coins}</b>개 · 기운 <b>${s.energy}</b>/100${s.inkBoost ? ` · 먹물 가득 ${s.inkBoost}번` : ''}${s.rides.length ? ' · 탈것 ' + s.rides.map(r => g.EN.RIDE_NAME[r]).join(', ') : ''}</p>
      ${tab === 'bag' ? `<div class="igrid">${s.bag.map(cell).join('')}${Array.from({ length: BAG_MAX - s.bag.length }, () => '<div class="icell empty"></div>').join('')}</div>
        <p class="note">${atHome ? '집에서는 어항·채집통·내 방 꾸미기에서 꺼내 둘 수 있어요.' : '가방이 차면 5단지 우리 집에 두고 와요. 물건을 누르면 놓아줄 수 있어요.'}</p>`
        : dex('물고기', L.FISH, 'f:', id => 'fish_' + id) + dex('곤충', L.BUGS, 'b:', id => 'bug_' + id) + dex('인형', Object.fromEntries(Object.entries(L.PLUSH).map(([k, v]) => [k, { name: v }])), 'p:', id => id)}</div>`);
    m.querySelector('[data-x]').onclick = () => { g.AU.play('click'); g.closeModal(m); };
    m.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { g.AU.play('click'); g.closeModal(m); openBag(b.dataset.t); });
    const ab = m.querySelector('[data-album]'); if (ab) ab.onclick = () => { g.AU.play('click'); g.closeModal(m); window.WILD.openAlbum(); };
    m.querySelectorAll('[data-i]').forEach(b => b.onclick = async () => {
      const it = s.bag[+b.dataset.i]; if (!it) return; g.AU.play('click');
      const v = await g.ask(`<img class="cicon" src="${iconOf(it)}" alt=""><h2>${itemName(it)}</h2><p>${it.k === 'plush' ? '집에 가져가 내 방을 꾸며 봐요.' : '집에 가져가 키울 수도 있고, 여기서 놓아줄 수도 있어요.'}</p>`, [{ t: '그대로 두기', v: 0 }, ...(it.k !== 'plush' ? [{ t: '놓아주기', v: 1, c: 'red' }] : [])]);
      if (v === 1) { s.bag.splice(+b.dataset.i, 1); g.save(); g.banner('훨훨, 잘 가!', itemName(it), 1100); }
      g.closeModal(m); openBag('bag');
    });
  }

  // ---------- 동생과의 이야기 ----------
  async function sibTalk() {
    const g = G(), s = ensure(), bug = s.bag.find(i => i.k === 'bug'), plush = s.bag.find(i => i.k === 'plush');
    if (bug && !s.flags.show_bug) { await say([['say', 'sib', `와! ${itemName(bug)}! 진짜 잡았네! 나도 키울래!`, 'surprised'], ['flag', 'show_bug'], ['say', 'sib', '거실 곤충 채집통에 넣어 주면 매일 들여다볼게!', 'happy']]); return; }
    if (plush && !s.flags.gift_sib) {
      const v = await g.ask(`<img class="cicon" src="${iconOf(plush)}" alt=""><p>${itemName(plush)}을 동생에게 줄까요?</p>`, [{ t: '선물할래요', v: 1, c: 'red' }, { t: '다음에', v: 0 }]);
      if (v === 1) { s.bag.splice(s.bag.indexOf(plush), 1); s.home.plush.push(plush.id); s.home.slots.s6 = plush.id; s.flags.gift_sib = 1; s.coins += 3; g.save(); await say([['say', 'sib', '우와아! 진짜 나 주는 거야? 고마워! 내 방에 둘게! 이건 내 용돈 동전 세 개야!', 'happy']]); g.refreshArea(); g.updateHud(); return; }
    }
    const nb = Object.keys(s.caught).filter(k => k[0] === 'b').length;
    await say([['say', 'sib', !s.flags.caught_bug ? '공원 꽃밭에 나비가 많대! 곤충 가까이 가서 잡아 봐!' : nb < 4 ? `곤충을 ${nb}종류나 잡았어? 도깨비숲에는 밤에 빛나는 반딧불이도 있대!` : `벌써 ${nb}종류! 우리 곤충 박사 해도 되겠다!`, 'happy']]);
  }

  // ---------- 대본 단계 ['life', 이름, 값] ----------
  async function step(a, b) {
    const g = G(), s = ensure();
    if (a === 'gotItem') { g.AU.play('level'); g.notify('hBag'); await g.banner(b + ' 얻었다!', '', 1500); }
    else if (a === 'snack') { if (s.energy < 100 && !snackToday) { snackToday = true; s.energy = Math.min(100, s.energy + 30); g.save(); g.updateHud(); await say([['say', 'mom', '배고프지? 엄마표 주먹밥 먹고 가렴. 기운이 날 거야!', 'happy']]); g.banner('기운 +30', '', 1100); } }
    else if (a === 'sibTalk') await sibTalk();
    else if (a === 'coins') { s.coins = (s.coins || 0) + (+b || 0); g.save(); g.updateHud(); g.AU.play('leaf'); await g.banner(`동전 ${b}개를 받았다!`, '', 1300); }
    else if (a === 'talk') { if (window.FAM) await window.FAM.talk(b); }
  }

  // ---------- 전투와 이어지기 ----------
  function battleStart(B) {
    const s = ensure(), k = 0.7 + 0.3 * Math.max(0, Math.min(100, s.energy)) / 100;
    s.cond = s.cond || {};
    if (s.flags.otter_cheer) { B.ink = Math.min(10, B.ink + 1); setTimeout(() => G().floatText && G().floatText(innerWidth * 0.3, innerHeight * 0.55, '수달이의 응원! 먹물 +1', 'heal'), 900); }
    if (s.cond.well > 0) { B.max = Math.round(B.max * 1.15); s.cond.well--; B.well = true; }
    if (s.cond.full > 0) { B.max = Math.round(B.max * 1.1); s.cond.full--; }
    B.hp = Math.max(1, Math.round(B.max * k)); B.tired = k < 0.95;
    if (s.inkBoost > 0) { B.ink = 10; s.inkBoost--; B.rested = true; } else if (B.well) B.ink = Math.min(10, B.ink + 2);
  }
  function victory() {
    const g = G(), s = ensure(), wd = (window.SKY && window.SKY.weekday().ch); s.coins += wd === '金' ? 4 : 2; s.energy = Math.max(0, s.energy - (wd === '火' ? 4 : 8)); g.save();
    if (s.energy < 30 && !victory.warned) { victory.warned = true; setTimeout(() => g.banner('기운이 떨어졌어요', '5단지 우리 집 소파에서 쉬면 기운이 가득 차요', 2400), 2500); }
    if (s.energy >= 30) victory.warned = false;
  }
  function interact(en) {
    if (en.kind === 'ride') return getRide(en);
    if (en.kind === 'bug') return catchBug(en);
    if (window.ENT_FN && window.ENT_FN[en.kind]) return window.ENT_FN[en.kind](en);
    if (en.kind !== 'spot') return null;
    const d = en.data, g = G();
    if (d.type === 'enter' || d.type === 'exit') { snackToday = false; return g.enterArea(d.to, d.spawn || 'start'); }
    if (d.type === 'fish') return fishing(en);
    if (d.type === 'rest') return window.FAM ? window.FAM.sit() : rest();
    if (d.type === 'sleep') return window.FAM ? window.FAM.lie() : rest();
    if (d.type === 'meal') return window.FAM ? window.FAM.eat(en) : null;
    if (d.type === 'tank') return tankMenu('fish');
    if (d.type === 'bugbox') return tankMenu('bug');
    if (d.type === 'deco') return decoMenu();
    if (window.SPOT_FN && window.SPOT_FN[d.type]) return window.SPOT_FN[d.type](en);
    if (d.type === 'claw') return claw(d.machine);
    if (d.type === 'desk') { g.openBook(); return Promise.resolve(); }
    return null;
  }
  function label(en) {
    if (en.kind === 'ride') return `${G().EN.RIDE_NAME[en.id]} 줍기`;
    if (en.kind === 'bug') return `${D().BUGS[en.id].name} 잡기`;
    if (en.kind === 'spot') return en.data.label || '';
    if (window.ENT_LABEL && window.ENT_LABEL[en.kind]) return window.ENT_LABEL[en.kind](en);
    return '';
  }
  window.LIFE = { interact, label, step, battleStart, victory, openBag, cycleRide, ensure, BAG_MAX, give: gotCatch };
})();
