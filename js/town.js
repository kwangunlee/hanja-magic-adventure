/* 한자 마법 대모험 — 동네 부탁 팩: 날마다 바뀌는 이웃의 부탁 (열린 동네 놀이)
   하루에 세 사람이 부탁한다: 물고기·곤충 갖다 주기, 생물 사진, 잃어버린 물건 찾기, 배달, 오늘의 한자 쓰기, 관평천 쓰레기 줍기.
   이야기 퀘스트가 먼저이고, 부탁은 그 사람의 평소 대사 자리에 끼어든다. 부탁을 들어주면 동전과 동네 칭찬 도장. */
(function () {
  const T = THREE, G = () => window.GAME_API;
  const AUTO = /[?&]autotest/.test(location.search);
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? a : b); };

  // 누가 어떤 부탁을 하나
  const GIVERS = {
    baker: ['deliver', 'find', 'fish'], grandma: ['find', 'write', 'deliver'], guard: ['trash', 'find', 'deliver'],
    coach: ['find', 'fish', 'bug'], scientist: ['photo', 'bug', 'photo'], kong: ['bug', 'find', 'photo'],
    kid1: ['bug', 'fish', 'find'], elder: ['write', 'write', 'photo'], ranger: ['trash', 'photo', 'fish']
  };
  const LOST = [['손수건', '#ff8fb8'], ['열쇠 꾸러미', '#f2c630'], ['털장갑', '#5ab0f0'], ['모자', '#ff5a3a'], ['축구공', '#ffffff'], ['안경', '#3a3a3a']];
  const PLACES = [[34.8, 14.5, '윗관들공원'], [62, -46, '동화울 수변공원'], [-44, 38, '놀이터'], [-40.2, 27.5, '아래관들공원'], [-66, -31, '장배기공원'], [75.2, -26.7, '어린이놀이터'], [3, 22, '주민센터 앞']];
  const GIFTS = { deliver: { baker: '단팥빵 봉지', grandma: '뜨개 목도리', guard: '택배 상자' } };

  function st() { const S = G().S; S.town = S.town || { day: 0, reqs: [], stamps: 0 }; return S.town; }
  const nameOf = id => G().nameOf(id);
  const D = () => window.LIFE_DATA || {};

  // ---------- 오늘의 부탁 만들기 ----------
  // 지금 이야기를 이끄는 대사(퀘스트 주기·깃발·전투 …)가 있는 사람은 부탁을 하지 않는다
  function critOf(n, S) { const g = G(), t = (n.talk || []).find(x => g.EN.reqOk(x.req, S)); return !!(t && (t.q || (g.PK.scripts[t.s] || []).some(op => !['say', 'narr', 'focus'].includes(op[0])))); }
  function npcList(S) { const A = G().PK.areas.gp; return (A.npcs || []).filter(n => GIVERS[n.id] && G().EN.reqOk(n.req, S) && !critOf(n, S)).map(n => n.id); }
  function allNpcs(S) { const A = G().PK.areas.gp; return (A.npcs || []).filter(n => GIVERS[n.id] && G().EN.reqOk(n.req, S)).map(n => n.id); }
  function make(S) {
    const t = st(); if (!S.flags.p_done) return; if (t.day === (S.day || 1) && t.reqs.length) return;
    // 이미 수락한 청소와 완료 보고는 자정·숙박 뒤에도 같은 의뢰인에게 이어진다.
    t.day = S.day || 1;
    t.reqs = t.reqs.filter(activeCleanup);
    refreshMarks();
    const ids = shuffle(npcList(S)), everyone = allNpcs(S), used = new Set(t.reqs.map(r => r.giver));
    for (const id of ids) {
      if (t.reqs.length >= ((window.SKY && window.SKY.weekday().ch) === '土' ? 4 : 3)) break;
      if (t.reqs.some(r => r.giver === id)) continue;
      const types = shuffle(GIVERS[id]).filter(ty => ty !== 'trash' || !t.reqs.some(r => r.type === ty));
      for (const ty of types) { const r = build(id, ty, S, everyone.filter(x => x !== id && !used.has(x))); if (r) { t.reqs.push(r); used.add(id); if (r.to) used.add(r.to); break; } }
    }
  }
  function build(id, ty, S, others) {
    const L = D(), r = { id: id + '_' + ty + '_' + (S.day || 1), giver: id, type: ty, state: 'new' };
    if (ty === 'fish') { if (!S.flags.got_rod) return null; const f = pick(Object.keys(L.FISH || {}).filter(k => (L.FISH[k].rare || 1) <= 2 && (L.FISH[k].where || []).includes('gp'))); if (!f) return null; r.target = f; r.label = `${L.FISH[f].name} 한 마리 갖다 주기`; }
    else if (ty === 'bug') { if (!S.flags.got_net) return null; const b = pick(['whitebf', 'ladybug', 'dragonfly', 'tigerbf', 'cicada', 'firefly'].filter(k => L.BUGS && L.BUGS[k])); if (!b) return null; r.target = b; r.label = `${L.BUGS[b].name} 한 마리 갖다 주기`; }
    else if (ty === 'photo') { if (!S.flags.got_camera || !window.WILD) return null; const a = pick(['duck', 'heron', 'duck', 'raccoon', 'otter']); r.target = a; r.label = `${window.WILD.WILD[a].name} 사진 보여 주기`; }
    else if (ty === 'find') { const [nm, col] = pick(LOST), pl = pick(PLACES); r.item = nm; r.col = col; r.place = pl; r.label = `${pl[2]}에서 잃어버린 ${nm} 찾기`; }
    else if (ty === 'deliver') { const to = pick(others.filter(o => o !== id)); if (!to || !GIFTS.deliver[id]) return null; r.to = to; r.item = GIFTS.deliver[id]; r.label = `${r.item}를 ${nameOf(to)}께 갖다 드리기`; }
    else if (ty === 'write') { const pool = S.learned.filter(c => { const h = window.DATA.HANJA[c]; return h && !h.readOnly; }); if (!pool.length) return null; r.target = pick(pool); r.label = `오늘의 한자 ${r.target} 써 보기`; }
    else if (ty === 'trash') { r.left = 5; r.label = '관평천 물가 쓰레기 5개 줍기'; }
    return r;
  }
  const mine = id => st().reqs.filter(r => r.giver === id && r.state !== 'done');
  const toMe = id => st().reqs.filter(r => r.to === id && r.state === 'doing' && r.type === 'deliver');

  // ---------- 다 했나? ----------
  function ready(r) {
    const S = G().S;
    if (r.type === 'fish') return (S.bag || []).some(i => i.k === 'fish' && i.id === r.target);
    if (r.type === 'bug') return (S.bag || []).some(i => i.k === 'bug' && i.id === r.target);
    if (r.type === 'photo') return ((S.wild || {}).photos || []).some(p => p.id === r.target && p.day === (S.day || 1));
    if (r.type === 'find') return !!r.got;
    if (r.type === 'deliver') return !!r.given;
    if (r.type === 'trash') return r.left <= 0;
    return false;
  }
  const ASK = {
    fish: r => [`혹시 관평천에서 ${jo(D().FISH[r.target].name, '을', '를')} 한 마리 잡아다 줄 수 있니? 오늘 꼭 보고 싶구나.`],
    bug: r => [`${jo(D().BUGS[r.target].name, '을', '를')} 한 마리 잡아다 줄래? 가까이서 관찰해 보고 싶어!`],
    photo: r => [`${window.WILD.WILD[r.target].name} 사진 좀 찍어다 줄래? 오늘 찍은 사진이면 좋겠어.`, r.target === 'otter' ? '수달은 해 질 녘이나 새벽, 밤에 나온대.' : r.target === 'raccoon' ? '너구리는 밤에 물가에 나온대.' : '관평천에 가면 만날 수 있을 거야.'],
    find: r => [`아이고, ${r.place[2]}에서 ${jo(r.item, '을', '를')} 잃어버렸지 뭐니. 좀 찾아 줄 수 있겠니?`, '반짝이는 걸 잘 찾아보렴.'],
    deliver: r => [`이 ${jo(r.item, '을', '를')} ${nameOf(r.to)}께 좀 갖다 드릴 수 있겠니?`],
    write: r => [`오늘의 한자는 ${r.target}! ${window.DATA.HANJA[r.target].hun} ${window.DATA.HANJA[r.target].eum}. 한번 멋지게 써 볼래?`],
    trash: () => ['관평천 산책로에 캔이랑 빈 병이 흩어져 있어. 수달이 다치기 전에 다섯 개만 같이 주워 줄래?']
  };
  const THANKS = ['고맙다! 정말 큰 도움이 됐어.', '와, 벌써? 대단하구나!', '역시 우리 동네 꼬마 영웅이야!', '덕분에 오늘 하루가 즐겁구나.'];

  // ---------- 말 걸기 ----------
  async function talk(en) {
    const g = G(), S = g.S; if (!S.flags.p_done || AUTO) return false; make(S);
    // 배달 받는 사람
    const dl = toMe(en.id)[0];
    if (dl) { dl.given = 1; await g.run([['focus', en.x, en.z], ['say', en.id, `어머, ${nameOf(dl.giver)}께서 보내신 ${jo(dl.item, '이', '가')}구나? 고맙다!`]]); return finish(dl, en); }
    const r = mine(en.id)[0]; if (!r) return false;
    if (r.skip) { r.skip = 0; return false; }            // 거절한 다음 한 번은 평소 이야기
    if (r.state === 'new') {
      g.AU.play('click');
      await g.run([['focus', en.x, en.z], ...ASK[r.type](r).map(l => ['say', en.id, l])]);
      const v = await g.ask(`<p class="reqcard"><b>동네 부탁</b>${esc(r.label)}</p>`, [{ t: '좋아요, 해 볼게요!', v: 1, c: 'red' }, { t: '다음에요', v: 0 }]);
      if (v !== 1) { r.skip = 1; await g.run([['say', en.id, '그래, 시간 날 때 부탁하마.'], ['focus']]); return true; }
      r.state = 'doing'; g.save();
      if (r.type === 'write') { await g.run([['focus']]); const before = !!(window.FAM && window.FAM.ensure().today.practiced); if (window.FAM) window.FAM.ensure().today.practiced = 0; await g.practice(r.target); const did = window.FAM ? window.FAM.ensure().today.practiced : 1; if (window.FAM && before) window.FAM.ensure().today.practiced = 1; if (did) { r.wrote = 1; await g.run([['say', en.id, `${r.target}! 아주 반듯하게 잘 썼구나.`]]); return finish(r, en); } await g.run([['say', en.id, '써 보기를 누르면 따라 쓸 수 있단다. 다음에 또 해 보자!']]); r.state = 'new'; return true; }
      if (r.type === 'find' || r.type === 'trash') g.refreshArea();
      const reply = r.type === 'trash' ? '관평천 둑의 노란 고리를 찾아봐. 왼쪽 위 ‘쓰레기 찾기’를 누르면 한 개씩 주우러 갈 수 있어!' :
        r.type === 'deliver' ? '고맙다! 조심해서 갖다 드리렴.' : '고맙다! 기다릴게.';
      await g.run([['say', en.id, reply], ['focus']]); g.updateQuest(); return true;
    }
    if (r.state === 'doing') {
      if (ready(r)) {
        if (r.type === 'fish' || r.type === 'bug') { const i = S.bag.findIndex(x => x.k === r.type && x.id === r.target); if (i >= 0) S.bag.splice(i, 1); }
        await g.run([['focus', en.x, en.z], ['say', en.id, r.type === 'photo' ? '우와, 정말 멋진 사진이구나!' : r.type === 'find' ? `내 ${r.item}! 찾아 줘서 정말 고맙다.` : r.type === 'trash' ? '물가가 반짝반짝해졌네. 물고기들도 좋아하겠다!' : '바로 이거야!']]);
        return finish(r, en);
      }
      if (r.type !== 'trash' && Math.random() < 0.4) return false;              // 가끔은 평소 이야기
      await g.run([['focus', en.x, en.z], ['say', en.id, r.type === 'trash' ? `관평천에 ${r.left}개 남았어. 왼쪽 위 ‘쓰레기 찾기’를 눌러 봐!` : r.type === 'deliver' ? `${nameOf(r.to)}께 갖다 드렸니?` : `${r.label}, 부탁할게!`], ['focus']]);
      return true;
    }
    return false;
  }
  async function finish(r, en) {
    const g = G(), S = g.S, t = st(); r.state = 'done';
    const coins = (r.type === 'trash' || r.type === 'photo' ? 5 : r.type === 'write' ? 3 : 4) * ((window.SKY && window.SKY.weekday().ch) === '金' ? 2 : 1); S.coins = (S.coins || 0) + coins; t.stamps = (t.stamps || 0) + 1;
    const who = r.type === 'deliver' ? en.id : r.giver;
    await g.run([['say', who, pick(THANKS)], ['focus']]);
    g.AU.play('level'); await g.banner(`동네 칭찬 도장 ${t.stamps}개째!`, `동전 ${coins}개를 받았어요`, 1700);
    if (t.stamps % 5 === 0) { S.coins += 10; S.energy = Math.min(100, (S.energy || 0) + 20); await g.banner(`도장 ${t.stamps}개 달성!`, '보너스 동전 10개 · 기운 +20', 1800); }
    if (t.stamps === 10) await g.run([['narr', '동네 사람들이 모두 너를 칭찬해요. “우리 동네 꼬마 지킴이!”']]);
    g.save(); g.updateHud(); g.updateQuest(); refreshMarks(); return true;
  }

  // ---------- 잃어버린 물건 · 쓰레기 ----------
  const activeCleanup = r => r.type === 'trash' && r.state === 'doing';
  // 마을 쪽 산책로. 같은 날 두 사람이 부탁한 이전 저장은 별도 구간을 쓴다.
  const BANKS = [
    [[83.4,-23], [83,-27.5], [79,-33], [78,-41], [87,-15]],
    [[92,-6], [94,-1], [95,7], [95,14], [94,21]]
  ];
  function placeTrash(s, E, req, i, [x,z]) {
    const obj = trashModel(i, !req);
    obj.position.set(x, 0, z);
    obj.rotation.y = i * 1.9 + .45;
    s.add(obj);
    const id = req ? 'trash_' + req.id + '_' + i : 'otrash' + i;
    E.ents.push({kind:req ? 'trash' : 'otrash', id, idx:i, req, x, z, r:1.7, obj});
  }
  function onScene(s, area, S) {
    marks.forEach(m => m.el.remove()); marks = [];
    if (area.id !== 'gp' || !S.flags.p_done) return; make(S);
    const E = window.ENGINE.E;
    st().reqs.forEach(r => {
      if (r.state !== 'doing') return;
      if (r.type === 'find' && !r.got) { const [x, z] = window.ENGINE.freeSpot(r.place[0] + rnd(-5, 5), r.place[1] + rnd(-5, 5)); const o = lostModel(r); o.position.set(x, 0, z); s.add(o); E.ents.push({ kind: 'lost', id: 'lost_' + r.id, req: r, x, z, r: 1.8, obj: o }); }
      if (r.type === 'trash' && r.left > 0) {
        // 이전 저장에는 남은 개수만 있다. 새 좌표 중 그만큼만 남기고 이후에는 위치별로 기록한다.
        if (!r.picked) r.picked = Array.from({length:5-r.left}, (_,i) => i);
        if (r.bank == null) r.bank = st().reqs.some(q => q !== r && activeCleanup(q) && q.bank === 0) ? 1 : 0;
        BANKS[r.bank].forEach((p,i) => { if (!r.picked.includes(i)) placeTrash(s, E, r, i, p); });
      }
    });
  }
  const M = window.MODELS;
  function lostModel(r) {
    const g = new T.Group(), c = r.col, it = r.item;
    if (it === '축구공') M.put(g, M.SPH(0.22, '#ffffff', { roughness: 0.5 }), [0, 0.22, 0]);
    else if (it === '모자') { M.put(g, M.CYL(0.2, 0.22, 0.16, c), [0, 0.1, 0]); M.put(g, M.CYL(0.3, 0.3, 0.03, c), [0.08, 0.02, 0]); }
    else if (it === '열쇠 꾸러미') { M.put(g, M.TOR(0.1, 0.025, c), [0, 0.03, 0], 1, [Math.PI / 2, 0, 0]); M.put(g, M.BOX(0.05, 0.03, 0.2, c, { metalness: 0.6 }), [0.1, 0.03, 0.12]); }
    else M.put(g, M.BOX(0.36, 0.05, 0.3, c), [0, 0.03, 0], 1, [0, 0.4, 0]);
    const sp = new T.Mesh(new T.OctahedronGeometry(0.12), new T.MeshBasicMaterial({ color: '#fff4a8', toneMapped: false })); sp.position.y = 0.75; g.add(sp); g.userData.spark = sp;
    return g;
  }
  function trashModel(i, upstream) {
    const g = new T.Group(), metal = {metalness:.35,roughness:.38};
    const body = M.put(g, new T.Group(), [0,.22,0], 1, [0,0,Math.PI/2]);
    const part = (mesh,y) => M.put(body,mesh,[0,y,0]);
    if (i % 3 === 0) { // 음료 캔
      part(M.CYL(.19,.19,.5,'#d52a29',metal),0);
      for (const end of [-1,1]) part(M.CYL(.18,.18,.045,'#e4e9ef',metal),end*.25);
      part(M.CYL(.193,.193,.105,'#fff4bf'),.045);
      part(M.TOR(.058,.018,'#53657a'),.28).rotation.x = Math.PI/2;
    } else if (i % 3 === 1) { // 라벨과 뚜껑이 달린 빈 병
      part(M.CYL(.165,.18,.48,'#27accb'),-.07);
      part(M.CYL(.08,.165,.14,'#85e8f4'),.24);
      part(M.CYL(.096,.096,.095,'#e44128'),.35);
      part(M.CYL(.18,.18,.17,'#f2fcff'),-.08);
    } else { // 과자 봉지
      body.position.y=.17;
      part(M.BOX(.25,.48,.43,'#ff8217'),0);
      for (const end of [-1,1]) part(M.BOX(.07,.09,.47,'#cf3226'),end*.27);
      M.put(body,M.SPH(.13,'#fff699'),[.12,0,0],[.32,1,1]);
    }
    const color = upstream ? '#53f7ff' : '#ffda32';
    const badge = shape => new T.Mesh(shape,new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide}));
    M.put(g,badge(new T.RingGeometry(.47,.56,32)),[0,.075,0],1,[-Math.PI/2,0,0]);
    const tip = M.put(g,badge(new T.ConeGeometry(.2,.27,4)),[0,1,0],1,[Math.PI,0,0]);
    g.userData.spark=tip;
    return g;
  }
  async function pickLost(en) {
    const g = G(), r = en.req; r.got = 1; g.AU.play('learn'); window.ENGINE.removeEnt(en); if (en.obj.parent) en.obj.parent.remove(en.obj);
    await g.banner(`${jo(r.item, '을', '를')} 찾았다!`, `${nameOf(r.giver)}께 갖다 드리자`, 1700); g.save(); g.updateQuest(); refreshMarks();
  }
  async function pickTrash(en) {
    const g = G(), r = en.req;
    if (!g.E.ents.includes(en) || !activeCleanup(r) || r.picked.includes(en.idx)) return;
    r.picked.push(en.idx);
    r.left = 5 - r.picked.length;
    window.ENGINE.removeEnt(en);
    g.save(); g.updateQuest(); refreshMarks(); g.AU.play('click');
    if (!r.left) return g.banner('물가가 깨끗해졌어요!', `${nameOf(r.giver)}께 알려 드리자`, 1700);
    const p = window.ENGINE.toScreen(g.E.hero, 1.1);
    g.floatText?.(p.x, p.y, `쓰레기 줍기 ${5-r.left}/5`, 'heal');
  }

  // 한 번에 한 곳만 안내한다. 도착 전에는 기존 조이스틱·멈춤으로 중단할 수 있다.
  function guide(req, baby = false) {
    const g = G(), E = g.E;
    if (E.area?.id !== 'gp' || E.frozen || g.depth || window.ENGINE.mode !== 'explore') return;
    const h = E.hero.position, dist = e => Math.hypot(e.x-h.x, e.z-h.z);
    if (baby && g.S.time >= 300 && g.S.time < 1140) {
      g.banner('아기 수달은 밤에 나와요', '저녁 7시부터 새벽 5시 전까지 이 버튼을 눌러 봐요.', 2400);
      return;
    }
    const target = E.ents.filter(e => baby ? e.kind === 'babyotter' && !e.hidden : !req ? e.kind === 'otrash' :
      req.left ? e.kind === 'trash' && e.req === req : e.kind === 'npc' && e.id === req.giver)
      .sort((a,b) => dist(a)-dist(b))[0];
    if (!target) return;
    document.getElementById('quest').open = false;
    const label = baby ? '갈대숲' : target.kind === 'npc' ? '보고' : req ? '쓰레기' : '윗물';
    E.target = {x:target.x, z:target.z, ent:target, guide:true, label};
    g.AU.play('click');
  }
  function routes() {
    const box = document.getElementById('cleanupRoutes'), S = G().S;
    box.replaceChildren();
    if (S.area !== 'gp' || S.night) return;
    const tasks = (S.town?.reqs || []).filter(activeCleanup);
    function add(req, label, baby = false) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.giver = req ? req.giver : 'otter';
      btn.textContent = label;
      btn.onclick = () => guide(req, baby);
      box.appendChild(btn);
    }
    for (const r of tasks) {
      const prefix = tasks.length > 1 ? (r.giver === 'guard' ? '경비 · ' : '지킴이 · ') : '';
      add(r, r.left ? `${prefix}쓰레기 찾기 ${5-r.left}/5` : `${nameOf(r.giver)}께 가기`);
    }
    if (S.flags.otter_m1 && !S.flags.baby_found && !S.flags.otter_m1_done)
      add(null, '아기 수달 찾기', true);
    if (S.flags.otter_m2 && !S.flags.otter_m2_clean && G().E.ents.some(e => e.kind === 'otrash'))
      add(null, `윗물 쓰레기 찾기 ${S.otter.trash.length}/6`);
  }

  // ---------- 머리 위 표시 ----------
  let marks = [];
  function refreshMarks() { marks.forEach(m => m.el.remove()); marks = []; }
  function markTick() {
    const g = G(); if (!g || !g.E.area || g.E.area.id !== 'gp' || !g.S.flags.p_done) { marks.forEach(m => m.el.hidden = true); return; }
    const t = st(); if (!t.reqs.length) return;
    if (!marks.length) {
      g.E.ents.forEach(en => {
        if (en.kind !== 'npc') return; const r = mine(en.id)[0], dl = toMe(en.id)[0]; if (!r && !dl) return;
        const el = document.createElement('div'); el.className = 'reqmark'; document.body.appendChild(el); marks.push({ en, el });
      });
    }
    const h = g.E.hero.position, busy = g.depth || g.E.frozen || g.E.camLook;
    marks.forEach(m => {
      const en = m.en, r = mine(en.id)[0], dl = toMe(en.id)[0];
      const kind = dl ? 'box' : !r ? null : r.state === 'new' ? 'new' : ready(r) ? 'ok' : 'wait';
      const far = Math.hypot(h.x - en.x, h.z - en.z) > 34;
      if (!kind || far || busy) { m.el.hidden = true; return; }
      const p = window.ENGINE.toScreen(en.obj, 1.32); m.el.hidden = false; m.el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`;
      m.el.dataset.k = kind; m.el.textContent = kind === 'new' ? '!' : kind === 'ok' ? '✓' : kind === 'box' ? '📦' : '…';
    });
    g.E.ents.forEach(en => { if ((en.kind === 'lost' || en.kind === 'trash') && en.obj.userData.spark) { const sp = en.obj.userData.spark, tt = performance.now() / 1000; sp.position.y = (en.kind === 'trash' ? 1.05 : 0.6) + Math.sin(tt * 3 + en.x) * 0.1; sp.rotation.y = tt * 2; } });
  }

  // ---------- 퀘스트 수첩에 보이기 ----------
  function questRows() {
    const S = G().S; if (!S.flags.p_done) return ''; make(S); const t = st();
    const row = r => `<div class="qrow ${r.state === 'done' ? 'done' : ''}"><b>동네 부탁 · ${esc(nameOf(r.giver))}</b><span>${r.state === 'new' ? '말을 걸면 부탁을 들려줘요' : r.state === 'done' ? '다 했어요! 고마워요' : esc(r.label) + (r.type === 'trash' ? ` (${5 - r.left}/5) · ${r.left ? '관평동 왼쪽 위 ‘쓰레기 찾기’로 이동' : '왼쪽 위 버튼으로 돌아가기'}` : '') + (ready(r) ? ' · 다 됐어요, 알려 드리자!' : '')}</span></div>`;
    return `<h3 class="qsub">오늘의 동네 부탁 <small>${S.day || 1}일째 · 칭찬 도장 ${t.stamps || 0}개</small></h3>${t.reqs.map(row).join('') || '<p class="note">오늘은 부탁이 없어요.</p>'}<p class="note">부탁은 날마다 바뀌어요. 시작한 청소는 다음 날에도 이어져요.</p>`;
  }

  window.ENT_FN = Object.assign(window.ENT_FN || {}, { lost: pickLost, trash: pickTrash });
  window.ENT_LABEL = Object.assign(window.ENT_LABEL || {}, { lost: en => `${en.req.item} 줍기`, trash: () => '쓰레기 줍기' });
  function tick() { markTick(); }
  function hook() { const E = window.ENGINE && window.ENGINE.E; if (!E || !E.ticks) return; if (!E.ticks.includes(tick)) E.ticks.push(tick); if (!E.sceneHooks.includes(onScene)) E.sceneHooks.push(onScene); }
  hook(); setInterval(hook, 1000);
  setInterval(() => { const g = G(); if (!g || !window.ENGINE || window.ENGINE.mode !== 'explore') marks.forEach(m => m.el.hidden = true); }, 400);
  // 배달은 받는 사람이 이야기 중이어도 먼저 전한다
  async function deliverTo(en) { const g = G(); if (!g.S.flags.p_done || AUTO) return false; const dl = toMe(en.id)[0]; if (!dl) return false; dl.given = 1; await g.run([['focus', en.x, en.z], ['say', en.id, `어머, ${nameOf(dl.giver)}께서 보내신 ${jo(dl.item, '이', '가')}구나? 고맙다!`]]); return finish(dl, en); }
  window.TOWN_REQ = { placeTrash, routes, deliverTo, talk, questRows, make, list: () => st().reqs, ready, refreshMarks };
})();
