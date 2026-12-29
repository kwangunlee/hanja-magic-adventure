/* 한자 마법 대모험 — 수달이 친구 팩: 친밀도(♥ 다섯 칸), 인사·물고기 주기, 히든 미션과 수달이의 부탁, 따라오기, 우리 집에서 하룻밤
   수달은 천연기념물인 야생동물이다. 그래서 게임 속 약속을 둔다:
   - 수달이는 하천 지킴이 선생님이 다쳤을 때 돌봐 준 아이라, 관평천에서 잡은 물고기만 하루 두 마리까지 줄 수 있다 (사람 음식은 절대 안 됨).
   - 집에는 하룻밤 놀러 올 뿐이고, 아침이면 꼭 관평천으로 돌아간다.
   - 수달이와 말이 통하는 것은 물 수(水) 자를 정성껏 써 준 덕분이다 (글월나라의 글자 마법). */
(function () {
  const T = THREE, M = window.MODELS, G = () => window.GAME_API, W = () => window.WILD;
  const { SPH, CYL, CONE, BOX, put } = M;
  const AUTO = /[?&]autotest/.test(location.search);
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LV = [0, 10, 25, 45, 65, 85];
  const LV_MSG = ['', '수달이가 전보다 덜 놀라요', '하천 지킴이 선생님께 가 보세요', '수달이가 낮에도 가끔 놀러 와요', '지킴이 선생님이 비밀을 알려 주신대요', '수달이가 너를 가족처럼 여겨요'];

  function st() { const S = G().S; S.otter = S.otter || { heart: 0, lv: 0, day: {}, dd: 0, follow: false, home: false, trash: [] }; const o = S.otter; o.trash = o.trash || []; o.day = o.day || {};
    // 이전 저장에서 놀라서 이미 얻은 하트의 기준점 아래로 내려간 경우만 복원한다.
    if (o.heart < LV[o.lv]) o.heart = LV[o.lv];
    return o;
  }
  function today() { const o = st(), d = G().S.day || 1; if (o.dd !== d) { o.dd = d; o.day = {}; } return o.day; }
  const lvOf = h => LV.reduce((l, v, i) => h >= v ? i : l, 0);
  const hearts = () => { const g = G(); if (!g || !(g.S.flags.otter_photo||g.S.flags.otter_plush)) return ''; const l = st().lv; return '♥'.repeat(l) + '♡'.repeat(5 - l); };
  // 인형 한 개와 호감도는 가방에서 같이 저장한다. 사진·水 쓰기·부탁의 완료 기록은 별개다.
  function receivePlush(){
    const o=st(),f=G().S.flags;
    o.heart=100;o.lv=lvOf(o.heart);f.otter_plush=1;
    for(let level=1;level<=o.lv;level++)f['fr'+level]=1;
    lvQueue.length=0;
  }
  const name = () => G().S.flags.otter_talk ? '수달이' : '수달';
  const otterEn = () => (W() ? W().list() : []).find(a => a.id === 'otter');
  const hour = () => (G().S.time || 0) / 60, night = () => { const h = hour(); return h >= 19 || h < 5; };

  function float(text) { const g = G(), en = otterEn(), E = window.ENGINE; if (!g.floatText) return; let p = null; if (en && en.obj.visible && g.E.area && g.E.area.id === 'gp') p = E.toScreen(en.obj, 1.5); else if (homeOt) p = E.toScreen(homeOt, 1.5); if (!p) p = { x: innerWidth / 2, y: innerHeight * 0.4 }; g.floatText(p.x, p.y, text, 'heal'); }
  let lvQueue = [];
  function gain(n) {
    const g = G(), S = g.S, o = st(); if (!S.flags.otter_photo || AUTO) return;
    const earned = Math.min(100 - o.heart, Math.max(0, n));
    o.heart += earned; const nl = Math.max(o.lv, lvOf(o.heart));
    if (earned > 0) float('♥ +' + earned);
    for (let l = o.lv + 1; l <= nl; l++) { S.flags['fr' + l] = 1; lvQueue.push(l); }
    o.lv = nl; g.save();
  }
  async function showLevels() { const g = G(); while (lvQueue.length) { const l = lvQueue.shift(); g.AU.play('level'); await g.banner(`수달이와 더 친해졌어요! ${'♥'.repeat(l)}${'♡'.repeat(5 - l)}`, LV_MSG[l], 2200); } }

  // ---------- 수달이 모델 (집에 놀러 올 때 · 아기 · 인형 · 얼굴 그림) ----------
  if (M.B) {
    M.B.sudal = () => { const m = W().otterModel(); m.userData.h = 0.55; m.userData.paws.forEach(p => p.visible = true); return m; };
    M.B.otter = () => { const m = W().otterModel(); m.userData.h = 0.5; m.userData.b.rotation.x = -0.9; m.userData.paws.forEach(p => p.visible = true); return m; };
  }
  if (window.LIFE_DATA && window.LIFE_DATA.PLUSH) window.LIFE_DATA.PLUSH.otter = '수달이 인형';

  // ---------- 관평천에서: 따라오기 ----------
  let trail = [];
  function walkPose(en, dt, t, moving) {
    const u = en.obj.userData, w = en.w; u.fish.visible = false; u.paws.forEach((p, i) => { p.visible = true; if (p.userData.z0 === undefined) p.userData.z0 = p.position.z; p.position.z = p.userData.z0 + (moving ? Math.sin(t * 13 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.08 : 0); });
    u.b.rotation.set(moving ? 0 : -0.55, 0, 0); u.head.rotation.set(moving ? -0.15 : -0.25, moving ? 0 : Math.sin(t * 0.9) * 0.4, 0); u.tail.rotation.y = Math.sin(t * (moving ? 9 : 2)) * 0.25;
    if (u.tip) M.otterArt.animate(u, moving ? 'walk' : 'sit', dt, t);
    w.y = 0.1 + (moving ? Math.abs(Math.sin(t * 13)) * 0.04 : 0);
  }
  function chase(en, dt, t, h, tr, gap = 6) {
    if (!tr.length || Math.hypot(tr[tr.length - 1][0] - h.x, tr[tr.length - 1][1] - h.z) > 0.35) { tr.push([h.x, h.z]); if (tr.length > 50) tr.shift(); }
    const tg = tr[Math.max(0, tr.length - gap)], dx = tg[0] - en.x, dz = tg[1] - en.z, L = Math.hypot(dx, dz);
    if (L > 16) { en.x = tg[0]; en.z = tg[1]; return false; }
    const moving = L > 0.3; if (moving) { const sp = Math.min(L, (L > 3 ? 7.5 : 4.4) * dt); en.x += dx / L * sp; en.z += dz / L * sp; const want = Math.atan2(dx, dz); en.obj.rotation.y += Math.atan2(Math.sin(want - en.obj.rotation.y), Math.cos(want - en.obj.rotation.y)) * Math.min(1, dt * 6); }
    return moving;
  }
  function drive(en, dt, t, h) {
    if (AUTO) return 0; const o = st(), S = G().S;
    if (o.home) return 'away';
    if (o.follow) { const mv = chase(en, dt, t, h, trail); walkPose(en, dt, t, mv); return 1; }
    return 0;
  }
  function present(S) {
    if (AUTO || !S.flags.otter_photo) return null; const o = st();
    if (o.home) return false;
    if (S.flags.baby_found && !S.flags.otter_m1_done) return true;     // 아기를 데려오는 중이면 엄마가 기다린다
    if (o.lv >= 5 || hour() >= 17 || hour() < 7.5) return true;
    if (o.lv >= 3) { const x = Math.sin(((S.day || 1) * 13 + Math.floor(hour() / 3)) * 91.7) * 43758.5; if (x - Math.floor(x) < 0.5) return true; }
    return null;
  }
  const calm = () => { const o = st(); return o.follow ? 0 : [1, 0.75, 0.6, 0.45, 0.3, 0.2][o.lv] || 1; };
  function onPhoto(p) { const td = today(); td.photo = (td.photo || 0) + 1; if (td.photo === 1) gain(6); else if (td.photo <= 3) gain(2); }

  // ---------- 수달 메뉴 ----------
  function nextHint() {
    const S = G().S, o = st(), f = S.flags;
    if (!f.got_camera && !f.otter_done) return '멀리서 살짝 인사해요. 하천 지킴이 선생님께 관찰 카메라를 빌려요.';
    if (!f.otter_photo) return '사진을 찍은 뒤부터 인사하면 하트 점수를 받아요.';
    if (!f.otter_done) return '찍은 사진을 하천 지킴이 선생님께 보여 드려요.';
    if (o.lv < 2) return '사진을 찍어도 친해져요. 놀라도 하트는 그대로예요.';
    if (!f.fr2_told) return '하천 지킴이 선생님께 가 보세요. 수달이에 대해 알려 주실 거예요.';
    if (o.lv < 4) return '관평천 물고기를 하루 두 마리까지 줄 수 있어요. 사람 음식은 절대 안 돼요!';
    if (!f.fr4_told) return '하천 지킴이 선생님이 비밀을 알려 주신대요.';
    if (!f.otter_talk) return '물 수(水) 자를 정성껏 써 주면 마음이 통한대요.';
    if (o.lv < 5) return '수달이의 부탁을 들어주면 더 친해져요.';
    return '수달이와 같이 다닐 수 있어요. 집에 하룻밤 놀러 가도 돼요!';
  }
  const greeting = { t: '인사하기', v: 'greet', c: 'red' };
  // 인사는 언제나 가능하다. 게임 속 하루에 한 번만 친밀도 점수를 준다.
  function greetingHint() {
    const o = st();
    if (!G().S.flags.otter_photo || o.heart >= 100) return '';
    return today().greet ? '오늘 인사 보상은 받았어요. 또 인사해도 좋아요!' :
      '오늘 첫 인사로 친밀도 +' + Math.min(5, 100 - o.heart) + '점';
  }
  async function choose(hint, opts) {
    const g = G(), E = g.E, wasFrozen = E.frozen;
    E.frozen = true;
    E.target = E.stick = null;
    E.vx = E.vz = 0;
    const bonus = greetingHint();
    try {
      return await g.ask(`<h2>수달이 <span>${hearts()}</span></h2>
        <p class="note">${esc(hint)}</p>${bonus ? '<p class="greetBonus">' + bonus + '</p>' : ''}`,
        [greeting, ...opts, { t: '그만', v: 0 }], 'otterMeet');
    } finally { E.frozen = wasFrozen || g.depth > 0; }
  }
  async function menu(en) {
    const g = G(), S = g.S, o = st(), f = S.flags;
    if (AUTO) return W().photo(en);
    const opts = [];
    if (f.got_camera || f.otter_done) opts.push({ t: '사진 찍기', v: 'photo' });
    else opts.push({ t: '살펴보기', v: 'observe' });
    const doll = f.otter_done && S.bag?.find(it => BAG_ACTIONS.canGiftOtter(S,it));
    if (doll) opts.push({t:'수달이 인형 선물하기 ♥',v:'plush',c:'gold'});
    if (f.otter_done) {
      if (o.lv >= 2 && f.fr2_told) opts.push({ t: '물고기 주기', v: 'feed' });
      if (o.lv >= 4 && f.fr4_told && !f.otter_talk) opts.push({ t: '水 물 수 자 써 주기', v: 'word', c: 'gold' });
      if (f.otter_talk) opts.push({ t: '이야기하기', v: 'talk', c: 'gold' });
      if (f.otter_talk && o.lv >= 5) opts.push(o.follow ? { t: '여기서 기다려', v: 'stay' } : { t: '같이 가자', v: 'come', c: 'red' });
    }
    const progress = f.otter_photo && o.lv < 5 ? '다음 하트까지 ' + (LV[o.lv+1] - o.heart) + '점 · ' : '';
    const v = await choose(progress + nextHint(), opts);
    if (v === 'photo') { await W().photo(en); }
    else if (v === 'observe') await g.run([['focus', en.x, en.z], ['narr', W().WILD.otter.desc], ['focus']]);
    else if(v==='plush')await BAG_ACTIONS.offerOtter(S,doll);
    else if (v === 'greet') await greet(en);
    else if (v === 'feed') await feed(en);
    else if (v === 'word') await word(en);
    else if (v === 'talk') await otterTalk(en);
    else if (v === 'come') { o.follow = true; trail = [[en.x, en.z]]; await g.run([['say', 'sudal', '좋아! 너랑 같이 갈래!'], ['narr', '수달이가 졸졸 따라와요. 5단지 우리 집에 들어가면 수달이도 같이 들어가요.']]); g.updateQuest(); }
    else if (v === 'stay') { stay(en); await g.run([['say', 'sudal', '알았어, 관평천에서 기다릴게!']]); }
    await showLevels();
  }
  function stay(en) { const o = st(); o.follow = false; if (!en) return; const w = en.w, wl = W(), sv = wl.sOf(en.x, en.z); w.s = wl.surfaceS(sv); w.lat=0;w.rock=null;w.forceEat=false; const p = wl.at(w.s, 0); en.x = p.x; en.z = p.z; w.st = 'look'; w.t = 2; w.look = 2; w.under = false; w.y = -0.07; wl.spawnWake(en.x, en.z, 1.4); }
  async function greet(en) {
    const g = G(), td = today(), w = en.w;
    if (w && (w.st === 'swim' || w.st === 'look')) { w.st = 'look'; w.t = 2.4; w.look = 2.4; }
    window.FAM && window.FAM.barkAt(en, pick(['끼익!', '꾸르륵~', '킁킁!', '끽끽!']));
    en.obj.userData.greeting=2.2;
    if (w) W().spawnWake(en.x,en.z,1.2);
    g.AU.play('leaf');
    if (g.S.flags.otter_photo && !td.greet) {
      td.greet = 1;
      gain(5);
    }
  }
  async function feed(en) {
    const g = G(), S = g.S, td = today(), L = window.LIFE_DATA;
    if ((td.fed || 0) >= 2) { await g.run([['narr', `${name()}는 오늘 배가 불러요. 내일 또 주자!`]]); return; }
    const fish = (S.bag || []).map((it, i) => [it, i]).filter(([it]) => it.k === 'fish' && it.id !== 'goldcarp');
    if (!fish.length) { await g.run([['narr', (S.bag || []).some(it => it.id === 'goldcarp') ? '황금 잉어는 소중한 물고기라 보여 주기만 해요. 다른 물고기를 낚아 와요!' : '가방에 물고기가 없어요. 관평천에서 낚아 와요!']]); return; }
    const v = await g.ask(`<p>어떤 물고기를 줄까요?</p><p class="note">관평천에서 잡은 물고기만 하루 두 마리까지. 사람 음식은 수달 몸에 나빠요.</p>`, [...fish.slice(0, 6).map(([it, i]) => ({ t: `${L.FISH[it.id].name} ${it.cm ? it.cm + 'cm' : ''}`, v: i + 1 })), { t: '그만', v: 0 }]);
    if (!v) return;
    const it = S.bag[v - 1]; S.bag.splice(v - 1, 1); td.fed = (td.fed || 0) + 1;
    const w = en.w, rocks = W().rocks(), rk = rocks.slice().sort((a, b) => Math.hypot(a.x - en.x, a.z - en.z) - Math.hypot(b.x - en.x, b.z - en.z))[0];
    if (rk && !st().follow) { w.st = 'torock'; w.rock = rk; w.forceEat = true; w.under = false; }
    await g.run([['narr', `${L.FISH[it.id].name}를 살며시 물가에 놓아 주었어요.`], ['narr', `${name()}가 냉큼 물고 바위로 가서 냠냠 먹어요!`]]);
    gain((L.FISH[it.id].rare || 1) >= 2 ? 10 : 7); g.save(); g.updateHud();
  }
  async function word(en) {
    const g = G(), S = g.S;
    if (!S.learned.includes('水')) { await g.run([['narr', '아직 물 수(水) 자를 몰라요. 맑은내에서 배울 수 있어요!']]); return; }
    await g.run([['narr', '물 수(水) 자를 정성껏 써서 마음을 전해 봐요.'], ['write', '水', '물 수(水) 자를 써서 수달이에게 마음을 전해요'], ['narr', '글자가 물빛으로 반짝이더니 수달 주위로 퍼져 나갔어요!'],
      ['say', 'sudal', '…들려? 내 말이 들려?!', 'happy'], ['say', 'sudal', '나는 수달이야! 늘 살금살금 와 줘서 고마웠어.'], ['say', 'sudal', '네가 쓴 물 수 자 덕분에 이렇게 이야기할 수 있게 됐어. 물 수 자는 내 이름의 ‘수’ 자이기도 해!'], ['flag', 'otter_talk']]);
    gain(5); await showLevels(); await otterTalk(en);
  }
  const CHAT = ['물속에서는 귀랑 콧구멍을 꼭 닫을 수 있어. 신기하지?', '나는 수염으로 물고기가 움직이는 걸 느껴. 흙탕물에서도 찾을 수 있다고!', '헤엄치면 배가 금방 고파져서 많이 먹어야 해.', '비 오는 날엔 물고기가 많아서 신나!', '밤에 너구리 아저씨 만났어? 엄청 부지런해.', '{N}아, 오늘도 한자 공부 했어?', '관평천 물이 맑아서 너무 좋아. 쓰레기는 꼭 쓰레기통에!', '왜가리 아줌마는 가만히 서 있는 대장이야.'];
  async function otterTalk(en) {
    const g = G(), S = g.S, f = S.flags, o = st();
    if (!f.otter_m1) {
      await g.run([['say', 'sudal', '저기… 부탁이 하나 있어.', 'sad'], ['say', 'sudal', '우리 아기가 어젯밤부터 안 보여. 아직 헤엄을 잘 못 치는데…'], ['say', 'sudal', '밤이 되면 물가 갈대숲 어딘가에서 부스럭 소리가 날 거야. 찾아 줄 수 있니?']]);
      const v = await g.ask('<p class="reqcard"><b>수달이의 부탁</b>밤에 갈대숲에서 아기 수달 찾기</p>', [{ t: '내가 찾아 줄게!', v: 1, c: 'red' }, { t: '조금 이따가', v: 0 }]);
      if (v) { S.flags.otter_m1 = 1; o.baby = Math.floor(Math.random() * 3); g.save(); await g.run([['say', 'sudal', '고마워! 저녁 7시가 되면 왼쪽 위에 있는 ‘아기 수달 찾기’를 눌러 봐.']]); g.refreshArea(); }
      return;
    }
    if (!f.otter_m1_done) { await g.run([['say', 'sudal', f.baby_found ? '아가야! 이리 와!' : '관평천 갈대숲에 숨어 있어. 저녁 7시부터 새벽 5시 전까지 ‘아기 수달 찾기’를 눌러 봐!']]); return; }
    if (!f.otter_m2) {
      await g.run([['say', 'sudal', '아기를 찾아 줘서 다시 한번 고마워!', 'happy'], ['say', 'sudal', '그런데 요즘 윗물에 쓰레기가 자꾸 떠내려와. 물이 더러워지면 물고기들이 떠나 버려.'], ['say', 'sudal', '관평천 윗물의 쓰레기 여섯 개를 같이 주워 줄래? 왼쪽 위 ‘윗물 쓰레기 찾기’를 누르고 하늘색 고리를 찾아봐!']]);
      const v = await g.ask('<p class="reqcard"><b>수달이의 부탁</b>관평천 윗물 쓰레기 6개 줍기</p>', [{ t: '좋아, 깨끗하게!', v: 1, c: 'red' }, { t: '조금 이따가', v: 0 }]);
      if (v) { S.flags.otter_m2 = 1; g.save(); g.refreshArea(); }
      return;
    }
    if (!f.otter_m2_done) {
      if (!f.otter_m2_clean) { await g.run([['say', 'sudal', `윗물 쓰레기가 아직 ${6 - o.trash.length}개 남았어. 왼쪽 위 ‘윗물 쓰레기 찾기’를 눌러 봐!`]]); return; }
      await g.run([['say', 'sudal', '와! 물이 반짝반짝해졌어!', 'happy'], ['say', 'sudal', '이제 물고기들이 돌아올 거야. 황금 잉어도 더 자주 올걸?'], ['say', 'sudal', '이건 내가 모아 둔 물빛 조약돌이야. 집에 예쁘게 놓아 줘!'], ['flag', 'otter_m2_done'], ['flag', 'clean_stream'], ['life', 'coins', 10], ['life', 'gotItem', '물빛 조약돌을']]);
      gain(10); return;
    }
    if (!f.otter_m3) {
      await g.run([['say', 'sudal', '있잖아, 나는 황금 잉어를 한 번도 가까이서 본 적이 없어.'], ['say', 'sudal', '황금 잉어를 낚으면 나한테 보여 줄래? 먹지 않을게, 보기만 할 거야!']]);
      S.flags.otter_m3 = 1; g.save(); return;
    }
    if (!f.otter_m3_done) {
      if (!(S.bag || []).some(it => it.k === 'fish' && it.id === 'goldcarp')) { await g.run([['say', 'sudal', '황금 잉어는 관평천에서 아주 가끔 낚인대. 물이 맑아졌으니 꼭 올 거야!']]); return; }
      await g.run([['narr', '가방에서 황금 잉어를 꺼내 보여 주었어요. 햇빛에 비늘이 금빛으로 반짝여요!'], ['say', 'sudal', '우와아… 정말 금빛이야! 고마워, 평생 못 잊을 거야!', 'happy'], ['say', 'sudal', '이제 네가 싸울 때마다 내가 물가에서 힘껏 응원할게. 먹물이 하나 더 차오를 거야!'], ['flag', 'otter_m3_done'], ['flag', 'otter_cheer'], ['life', 'coins', 10]]);
      await g.banner('수달이의 응원!', '전투를 시작할 때마다 먹물 +1', 2000); gain(10); return;
    }
    await g.run([['say', 'sudal', o.lv >= 5 && !f.otter_visit ? '나 너희 집에 한번 놀러 가 보고 싶어! “같이 가자”라고 말해 줘.' : pick(CHAT)]]);
    if (!today().chat) { today().chat = 1; gain(2); }
  }

  // ---------- 장면 준비: 선물 · 아기 수달 · 윗물 쓰레기 · 집에 놀러 온 수달이 ----------
  let homeOt = null, homeTub = null, baby = null, babyTrail = [], family = null;
  function onScene(s, area, S) {
    homeOt = null; homeTub = null; baby = null; family = null; if (AUTO) return;
    const o = st(), f = S.flags, E = window.ENGINE.E;
    if (area.id === 'home') {
      if (o.follow) { o.home = true; if (!f.otter_visit) { f.otter_visit = 1; G().save(); } }
      if (o.home) buildHome(s, E);
      return;
    }
    if (area.id !== 'gp') { if (o.follow) { o.follow = false; setTimeout(() => G().banner('수달이는 관평천에서 기다릴게요', '', 1800), 600); } return; }
    if (o.home) o.home = false;
    if (!f.otter_photo || !W()) return;
    const wl = W(), [s0, s1] = wl.range(), en = otterEn();
    if (o.follow && en) { const h = E.hero.position; en.x = h.x + 1.2; en.z = h.z + 0.8; trail = [[en.x, en.z]]; en.obj.visible = true; }
    // 히든 미션: 수달이의 선물 (♥3)
    if (f.fr3 && !f.otter_gift) { const rk = wl.rocks()[0]; if (rk) { const p = wl.at(rk.s, wl.WEST * 3.4), [x, z] = window.ENGINE.freeSpot(p.x, p.z); const g0 = shellModel(); g0.position.set(x, 0, z); s.add(g0); E.ents.push({ kind: 'ottergift', id: 'ottergift', x, z, r: 1.8, obj: g0 }); } }
    // 아기 수달 (부탁 1)
    if (f.otter_m1 && !f.otter_m1_done) {
      const babyObj = wl.otterModel(); babyObj.scale.setScalar(0.55); babyObj.userData.h = 0.35; s.add(babyObj);
      if (f.baby_found) { const h = E.hero.position; baby = { obj: babyObj, x: h.x - 1, z: h.z + 1, follow: true }; babyTrail = [[baby.x, baby.z]]; }
      else { const k = [0.22, 0.55, 0.86][o.baby || 0], p = wl.at(s0 + (s1 - s0) * k, wl.WEST * 3.3), [x, z] = window.ENGINE.freeSpot(p.x, p.z); const reeds = reedModel(); reeds.position.set(x, 0, z); s.add(reeds); babyObj.position.set(x, 0.05, z); babyObj.userData.b.rotation.x = -0.9; babyObj.userData.paws.forEach(q => q.visible = true);
        baby = { obj: babyObj, x, z, follow: false, reeds }; E.ents.push({ kind: 'babyotter', id: 'babyotter', x, z, r: 2.2, obj: reeds, hidden: true }); }
      babyObj.position.set(baby.x, 0.05, baby.z);
    }
    // 아기를 찾은 뒤에는 엄마 곁에서 헤엄친다
    if (f.otter_m1_done && en) { const b = wl.otterModel(); b.scale.setScalar(0.55); s.add(b); family = { obj: b, x: en.x, z: en.z }; }
    // 윗물 쓰레기 (부탁 2)
    if (f.otter_m2 && !f.otter_m2_clean) {
      // 예전 수집 번호를 유지하고 양쪽 둑을 건너지 않아도 되는 산책로에 놓는다.
      const spots = [[72,67],[75,60],[79,53],[82,46],[84,41],[89,33]];
      spots.forEach((p,i) => { if (!o.trash.includes(i)) window.TOWN_REQ.placeTrash(s, E, null, i, p); });
    }
  }
  function sparkle(g, y = 0.7, col = '#fff4a8') { const sp = new T.Mesh(new T.OctahedronGeometry(0.11), new T.MeshBasicMaterial({ color: col, toneMapped: false })); sp.position.y = y; g.add(sp); g.userData.spark = sp; return sp; }
  function shellModel() { const g = new T.Group(); [-1, 1].forEach(sd => put(g, SPH(0.17, '#f4e4d0', { roughness: 0.35 }), [sd * 0.08, 0.05, 0], [1, 0.35, 0.85], [0, 0, sd * 0.5])); put(g, SPH(0.05, '#ffe0f0', { roughness: 0.2 }), [0, 0.09, 0.02]); sparkle(g); return g; }
  function reedModel() { const g = new T.Group(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, r = 0.35 + (i % 3) * 0.12; put(g, CONE(0.05, 0.9 + (i % 4) * 0.2, '#7a9a4a', null, 5), [Math.cos(a) * r, 0.45, Math.sin(a) * r], 1, [Math.sin(a) * 0.15, 0, Math.cos(a) * 0.15]); } sparkle(g, 1.3, '#d8f0ff'); return g; }

  function buildHome(s, E) {
    homeTub = new T.Group(); put(homeTub, CYL(0.85, 0.75, 0.42, '#6ab0e0', { roughness: 0.4 }), [0, 0.21, 0]); put(homeTub, CYL(0.76, 0.76, 0.02, '#bfe8ff', { roughness: 0.1, transparent: true, opacity: 0.85 }), [0, 0.4, 0]); homeTub.position.set(-4.6, 0, 7.6); s.add(homeTub);
    homeOt = W().otterModel(); homeOt.position.set(-4.6, 0.32, 7.6); homeOt.userData.h = 0.55; s.add(homeOt);
    E.ents.push({ kind: 'otterhome', id: 'otterhome', x: -4.6, z: 7.6, r: 2.0, obj: homeTub });
    setTimeout(() => { const g = G(); if (!g || g.E.area.id !== 'home' || !window.FAM) return; const by = id => g.E.ents.find(e => e.id === id);
      [['mom', '어머나, 수달이 손님이 왔네!'], ['sib', '우와! 수달이다!! 나랑 놀자!'], ['dad', '수달은 귀한 손님이란다. 아침엔 꼭 관평천에 데려다주렴.'], ['baby', '다아! 다아!']].forEach(([id, line], i) => setTimeout(() => { const en = by(id); if (en) window.FAM.barkAt(en, line); }, i * 1400)); }, 1200);
  }
  async function pickGift(en) {
    const g = G(), S = g.S; S.flags.otter_gift = 1; window.ENGINE.removeEnt(en); g.AU.play('learn');
    await g.run([['narr', '바위 옆 물가에 반짝이는 조개껍데기가 놓여 있어요.'], ['narr', `${name()}가 두고 간 선물인가 봐요!`]]);
    await g.banner('히든 미션 완료! 수달이의 선물', '조개껍데기는 우리 집 거실 탁자에 놓였어요', 2200); gain(5); await showLevels(); g.updateQuest();
  }
  async function findBaby(en) {
    const g = G(), S = g.S; if (!night()) return;
    S.flags.baby_found = 1; window.ENGINE.removeEnt(en); g.AU.play('learn');
    if (baby) { baby.follow = true; babyTrail = [[baby.x, baby.z]]; baby.obj.userData.b.rotation.x = 0; }
    await g.run([['narr', '갈대를 살짝 헤치자… 아기 수달이 웅크리고 떨고 있어요!'], ['narr', '“끼잉…” 아기 수달이 졸졸 따라와요. 수달이에게 데려다주자!']]); g.save(); g.updateQuest();
  }
  async function pickTrash(en) {
    const g = G(), o = st();
    if (!g.E.ents.includes(en) || o.trash.includes(en.idx)) return;
    o.trash.push(en.idx); window.ENGINE.removeEnt(en);
    if (o.trash.length >= 6) g.S.flags.otter_m2_clean = 1;
    g.save(); g.updateQuest(); g.AU.play('click');
    if (g.S.flags.otter_m2_clean) return g.banner('윗물이 깨끗해졌어요!', '수달이에게 알려 주자', 1800);
    const p = window.ENGINE.toScreen(g.E.hero, 1.1);
    g.floatText?.(p.x, p.y, `윗물 쓰레기 ${o.trash.length}/6`, 'heal');
  }
  async function reunion() {
    const g = G(), S = g.S; if (g.depth || g.E.frozen) return; S.flags.otter_m1_done = 1;
    await g.run([['narr', '아기 수달이 엄마를 보자마자 쪼르르 물속으로 뛰어들었어요!'], ['say', 'sudal', '아가! 얼마나 걱정했다고!', 'happy'], ['say', 'sudal', '{N}아, 정말정말 고마워. 이건 내 마음이야!'], ['life', 'coins', 10]]);
    const had = S.flags.won_plush;
    if ((S.bag || []).length >= ((window.LIFE && window.LIFE.BAG_MAX) || 12)) { S.home = S.home || {}; S.home.plush = S.home.plush || []; S.home.plush.push('otter'); S.caught = S.caught || {}; S.caught['p:otter'] = (S.caught['p:otter'] || 0) + 1; await g.run([['narr', '수달이 인형을 받았어요! 가방이 꽉 차서 우리 집으로 보냈어요.']]); }
    else if (window.LIFE && window.LIFE.give) await window.LIFE.give({ k: 'plush', id: 'otter' });
    if (!had) delete S.flags.won_plush;
    gain(12); await showLevels(); g.save(); g.refreshArea();
  }
  async function homeMenu() {
    const g = G(), td = today();
    const v = await choose('수달이가 대야에서 첨벙첨벙 놀고 있어요. 밤에 침대에서 자면 옆에서 자요.', [{ t: '같이 놀기', v: 1, c: 'gold' }]);
    if (v === 'greet') { await greet({obj:homeOt}); await showLevels(); return; }
    if (v !== 1) return;
    homeRoll = 3.5; window.FAM && window.FAM.barkAt({ obj: homeOt }, '첨벙첨벙!');
    await g.run([['narr', pick(['수달이가 대야에서 데굴데굴 구르며 물을 튀겨요!', '수달이가 조약돌을 가지고 저글링을 해요. 수달은 돌멩이 놀이를 좋아한대요!', '동생이 “나도! 나도!” 하며 박수를 쳐요.'])]]);
    if (!td.play) { td.play = 1; gain(2); }
  }
  async function morning() {
    const g = G(), S = g.S, o = st(); o.home = false; o.follow = false;
    const first = !S.flags.otter_night; S.flags.otter_night = 1;
    await g.run([['narr', '밤새 수달이가 침대 옆에서 몸을 동그랗게 말고 쌔근쌔근 잤어요.'], ['narr', '아침이 되자 수달이는 “고마워, 또 놀러 올게!” 하고 관평천으로 돌아갔어요.']]);
    if (first) { S.energy = 100; S.inkBoost = Math.max(S.inkBoost || 0, 5); await g.banner('히든 미션 완료! 수달이와 하룻밤', '‘수달이와 함께’ 액자를 받았어요 · 기운 가득', 2200); }
    gain(5); await showLevels(); g.save(); g.refreshArea();
  }

  // ---------- 매 장면 ----------
  let lastDay = 0, homeRoll = 0, pendingMorning = false;
  function tick(dt, t) {
    const g = G(); if (!g || AUTO || !g.E.hero) return; const S = g.S, o = st(), E = g.E, h = E.hero.position;
    if (lastDay && S.day !== lastDay && S.area === 'home' && o.home) pendingMorning = true;
    lastDay = S.day;
    if (pendingMorning && !g.depth && !E.frozen) { pendingMorning = false; morning(); }
    E.ents.forEach(en => { const sp = en.obj && en.obj.userData && en.obj.userData.spark; if (sp && /ottergift|babyotter|otrash/.test(en.kind)) { sp.position.y = (en.kind === 'babyotter' ? 1.3 : en.kind === 'otrash' ? 1.05 : 0.65) + Math.sin(t * 3 + en.x) * 0.1; sp.rotation.y = t * 2; } });
    if (homeOt) { const u = homeOt.userData; u.paws.forEach(p => p.visible = homeRoll > 0); if (homeRoll > 0) { homeRoll -= dt; u.b.rotation.z = Math.sin(t * 3) * 1.4; } else { u.b.rotation.z = 0; u.b.rotation.x = -0.2 + Math.sin(t * 1.3) * 0.1; homeOt.rotation.y += dt * 0.4; } homeOt.position.y = 0.3 + Math.sin(t * 2) * 0.03; u.tail.rotation.y = Math.sin(t * 4) * 0.3;
      if (u.tip) M.otterArt.animate(u, homeRoll > 0 ? 'roll' : 'tub', dt, t);
    }
    if (g.E.area.id !== 'gp') return;
    const en = otterEn();
    // 아기 수달: 밤에만 부스럭 / 찾은 뒤에는 따라온다
    if (baby) {
      const be = E.ents.find(e => e.kind === 'babyotter'); if (be) { be.hidden = !night(); baby.obj.visible = night(); if (baby.reeds) baby.reeds.userData.spark.visible = night(); }
      if (baby.follow) { const fake = { x: baby.x, z: baby.z, obj: baby.obj, w: { y: 0 } }; const mv = chase(fake, dt, t, h, babyTrail, 9); baby.x = fake.x; baby.z = fake.z; walkPose(fake, dt, t, mv); baby.obj.position.set(baby.x, fake.w.y * 0.6, baby.z); baby.obj.visible = true;
        if (en && !en.hidden && Math.hypot(en.x - h.x, en.z - h.z) < 7 && !S.flags.otter_m1_done) reunion(); }
    }
    if (family && en) { const b = family, dx = en.x - Math.sin(en.obj.rotation.y) * 1.1 - b.x, dz = en.z - Math.cos(en.obj.rotation.y) * 1.1 - b.z; b.x += dx * Math.min(1, dt * 2); b.z += dz * Math.min(1, dt * 2); b.obj.position.set(b.x, en.obj.position.y, b.z); b.obj.rotation.y = en.obj.rotation.y; b.obj.visible = en.obj.visible && !o.follow;
      const u = b.obj.userData;
      if (b.obj.visible && u.tip) {
        u.b.rotation.x = -0.14; u.head.rotation.x = -0.22;
        M.otterArt.animate(u, 'swim', dt, t);
      }
    }
    // 조용히 다가오면 하루 한 번 친밀도
    if (en && !en.hidden && S.flags.otter_photo && Math.hypot(en.x - h.x, en.z - h.z) <= en.r && !today().visit && !g.depth) { today().visit = 1; gain(2); }
  }

  // ---------- 지킴이 선생님의 이야기 ----------
  const SC = {
    ranger_fr2: [['say', 'ranger', '수달이가 너를 많이 좋아하는구나!', 'happy'], ['say', 'ranger', '원래 야생동물에게는 먹이를 주면 안 된단다. 사람 음식에 길들면 병이 나고, 스스로 사냥하는 법을 잊어버리거든.'], ['say', 'ranger', '그런데 그 수달은 작년에 다쳤을 때 내가 돌봐 준 아이야. 관평천에서 잡은 물고기를 하루에 한두 마리 주는 건 괜찮아.'], ['say', 'ranger', '과자나 사람 음식은 절대 안 돼! 약속하자.'], ['flag', 'fr2_told']],
    ranger_fr4: [['say', 'ranger', '수달이가 네 뒤를 졸졸 따라다니는 걸 봤어. 정말 친해졌구나.'], ['say', 'ranger', '옛이야기에 이런 말이 있단다. 물 수(水) 자를 정성껏 써 주면 물의 친구와 마음이 통한다고.'], ['say', 'ranger', '수달이 앞에서 한번 써 보렴. 아직 물 수 자를 모르면 맑은내에서 배울 수 있을 거야.'], ['flag', 'fr4_told']],
    ranger_fr5: [['say', 'ranger', '수달이가 너를 가족처럼 여기나 봐!', 'happy'], ['say', 'ranger', '같이 다녀도 좋아. 하지만 수달이의 집은 관평천이란다. 하룻밤 놀러 가더라도 아침엔 꼭 돌아오게 해 주렴.'], ['flag', 'fr5_told']]
  };
  const extra = [{ req: ['fr2', '!fr2_told'], s: 'ranger_fr2' }, { req: ['fr4', '!fr4_told'], s: 'ranger_fr4' }, { req: ['fr5', '!fr5_told'], s: 'ranger_fr5' }];
  const P = {};
  P.ottershell = () => { const g = shellModel(); g.remove(g.userData.spark); g.children.forEach(c => c.position.y += 0.46); g.userData.walk = true; return g; };
  P.otterpebble = () => { const g = new T.Group(); put(g, CYL(0.2, 0.15, 0.05, '#ffffff', { roughness: 0.3 }), [0, 0.49, 0]); [['#9fd8e8', 0.05, 0], ['#c8e8b0', -0.06, 0.04], ['#e8d8f8', 0.01, -0.07], ['#bfe6ff', -0.02, 0.01]].forEach(([c, x, z]) => put(g, SPH(0.06, c, { roughness: 0.15 }), [x, 0.54, z], [1, 0.7, 1])); g.userData.walk = true; return g; };
  const bestImg = S => W().bestPhoto(S.wild?.photos,'otter',true)?.img;
  const quests = [
    { id: 'h_gift', title: '히든 미션 · 수달이의 선물', giver: '수달', req: 'fr3', steps: [{ t: '수달이가 자주 오르는 바위 근처 물가를 살펴보자', done: 'otter_gift', at: { gp: [98.6, -1.5] } }] },
    { id: 'h_word', title: '히든 미션 · 물의 말', giver: '하천 지킴이', req: 'fr4_told', steps: [{ t: '수달이 앞에서 물 수(水) 자를 써 주자', done: 'otter_talk' }] },
    { id: 'o_baby', title: '수달이의 부탁 · 아기 수달', giver: '수달이', req: 'otter_m1', steps: [{ t: '저녁 7시~새벽 5시 · ‘아기 수달 찾기’를 누르자', done: 'baby_found' }, { t: '아기 수달을 수달이에게 데려다주자', done: 'otter_m1_done' }] },
    { id: 'o_clean', title: '수달이의 부탁 · 맑은 윗물', giver: '수달이', req: 'otter_m2', steps: [{ t: '관평천 윗물의 하늘색 고리에서 쓰레기 6개를 줍자', done: 'otter_m2_clean', at: { gp: [80, 62] } }, { t: '수달이에게 알려 주자', done: 'otter_m2_done' }] },
    { id: 'o_gold', title: '수달이의 부탁 · 황금 잉어', giver: '수달이', req: 'otter_m3', steps: [{ t: '황금 잉어를 낚아 수달이에게 보여 주자', done: 'otter_m3_done' }] },
    { id: 'h_home', title: '히든 미션 · 수달이와 하룻밤', giver: '수달이', req: 'fr5_told', steps: [{ t: '수달이에게 “같이 가자” 하고 우리 집에 가자', done: 'otter_visit', at: { gp: [36.5, 18.6] } }, { t: '수달이와 함께 밤에 잠을 자자', done: 'otter_night', at: { home: [-11.9, -6.4] } }] }
  ];

  window.ENT_FN = Object.assign(window.ENT_FN || {}, { ottergift: pickGift, babyotter: findBaby, otrash: pickTrash, otterhome: homeMenu });
  window.ENT_LABEL = Object.assign(window.ENT_LABEL || {}, { ottergift: () => '반짝이는 것 살펴보기', babyotter: () => '부스럭 소리 살펴보기', otrash: () => '쓰레기 줍기', otterhome: () => '수달이와 놀기' });
  function hook() { const E = window.ENGINE && window.ENGINE.E; if (!E || !E.ticks) return; if (!E.ticks.includes(tick)) E.ticks.push(tick); if (!E.sceneHooks.includes(onScene)) E.sceneHooks.push(onScene); }
  hook(); setInterval(hook, 1000);
  window.OTTER = { drive, present, calm, onPhoto, menu, hearts, gain, state: st, stay, receivePlush };

  window.GAME_PACKS = window.GAME_PACKS || [];
  window.GAME_PACKS.push({
    id: 'otter', version: 1, scripts: SC, quests, props: P, names: { sudal: ['수달이'] },
    extend: {
      gp: { $npcs: list => (list || []).map(n => n.id === 'ranger' ? Object.assign({}, n, { talk: [...n.talk.slice(0, -1), ...extra, n.talk[n.talk.length - 1]] }) : n) },
      home: { props: S => { const L = []; if (S.flags.otter_gift) L.push(['ottershell', -11.15, 3.3, 0.6]); if (S.flags.otter_m2_done) L.push(['otterpebble', -11.7, 3.75, 0]); if (S.flags.otter_night) L.push(['photoframe', -13.6, -10.0, 0, { src: bestImg(S) }]); return L; } }
    }
  });
})();
