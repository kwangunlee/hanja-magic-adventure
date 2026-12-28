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
  const iconOf = it => it.k === 'plush' ? TOYS.icon(it.id) : it.k === 'fish' ? PLAY.fishIcon(it.id) : G().EN.icon(modelOf(it));
  const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  const rareToy=id=>D().MACHINES.star.set.includes(id);
  function starLabel(s){
    const {passes,stars:count}=D().starPass(s);
    return passes?'★ 별빛권 '+passes+'장':'별빛권까지 인형 '+(3-count)+'개';
  }
  const rareOf = it => it.k === 'fish' ? D().FISH[it.id].rare : it.k === 'bug' ? D().BUGS[it.id].rare : 1;
  function freeze(on) { const g = G(); g.E.frozen = on || g.depth > 0; if (on) { g.E.target = null; g.E.vx = g.E.vz = 0; } }
  function addToBag(it) { const s = ensure(); if (!s.flags.got_bag) return 'nobag'; if (s.bag.length >= BAG_MAX) return 'full'; s.bag.push(it); G().notify('hBag'); return 'ok'; }
  const say = (lines) => G().run(lines);

  // ---------- 탈것 ----------
  const rideTip = {
    kick: '금방 출발하고 금방 멈춰요',
    skate: '손을 놓아도 살짝 더 굴러가요',
    bike: '천천히 출발해 가장 빨라져요'
  };
  async function getRide(en) {
    const g = G(), s = ensure(), id = en.id, E = g.E;
    if (!s.rides.includes(id)) s.rides.push(id); s.flags['ride_' + id] = 1; s.ride = id;
    [en.obj, en.ring, en.tag].forEach(o => o && E.scene.remove(o)); E.ents.splice(E.ents.indexOf(en), 1);
    g.EN.setRide(id); g.AU.play('level'); g.save(); updateRideBtn();
    await g.banner(`${g.EN.RIDE_NAME[id]}를 얻었다!`, rideTip[id], 1800);
    if (s.rides.length === 1) await say([['say', 'butdol', '우와, 신난다! 왼쪽 아래 탈것 단추를 누르면 걷기랑 바꿀 수 있어. 키보드라면 R 키야!', 'happy']]);
  }
  function cycleRide() {
    const g = G(), s = ensure(); if (!s.rides.length) return;
    if (g.PK.areas[s.area] && g.PK.areas[s.area].noRide) { g.banner('집 안에서는 탈 수 없어요', '밖에 나가서 타요', 1200); return; }
    const opts = [null, ...s.rides], i = opts.indexOf(s.ride || null), nx = opts[(i + 1) % opts.length];
    s.ride = nx; g.EN.setRide(nx); g.AU.play('click'); g.save(); updateRideBtn();
    g.banner(nx ? g.EN.RIDE_NAME[nx] : '걷기', nx ? rideTip[nx] : '계속 걸으면 달려요', 1200);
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
  function catchLetter(it){
    const s=G().S;
    const group=it.k==='fish'?'水生上':it.k==='plush'?'友心一':s.area==='grove'?'山木風':'生木日';
    const total=Object.keys(s.caught||{}).filter(k=>k.startsWith(it.k[0]+':')).length;
    return group[Math.max(0,total-1)%group.length];
  }
  function showPrize(it,tag,detail,againLabel,review=true,word=null){
    const g=G(),fish=it.k==='fish',nm=itemName(it);
    const rare=it.k==='plush'&&rareToy(it.id);
    const gift=it.id==='starotter'&&g.S.bag?.includes(it)&&BAG_ACTIONS.canGiftOtter(g.S,it);
    const m=g.modal(`<section class="prizeCard ${it.k}${rare?' starPrize':''}" role="dialog" aria-label="${nm}">
      <figure><img src="${iconOf(it)}" alt="${nm}"></figure><div>
      <small>${rare?'★ 희귀 · ':''}${tag}</small>
      <h2>${nm}${fish?' · '+it.cm+'cm':''}</h2>
      ${word?PLUSH_WORDS.summary(it.id,word):'<p>'+(fish?D().FISH[it.id].desc:it.k==='bug'?PLAY.bugNotes[it.id]:TOYS.description(it.id))+'</p>'}
      <p class="prizePlace">${detail}</p>
      <button type="button" class="btn" data-v="ok">돌아가기</button>
      ${gift?'<button type="button" class="btn gold" data-send-otter>수달이에게 선물 ♥</button>':''}
      ${againLabel?`<button type="button" class="btn red" data-again>${againLabel}</button>`:''}
      </div></section>`,'prizeOverlay');
    if(review&&!word){
      const where=m.querySelector('.prizePlace');
      SideHanja.line(where.parentElement,catchLetter(it),where);
    }
    g.FX.burst(innerWidth*.5,innerHeight*.3,fish?'#ffdc61':'#ff89bf');
    return new Promise(resolve=>{
      const ready=performance.now()+(word?400:0);
      const close=again=>{if(performance.now()<ready)return;removeEventListener('keydown',keyDown);g.closeModal(m);resolve(again)};
      const keyDown=e=>{if(e.key==='Escape')close(false)};
      addEventListener('keydown',keyDown);
      m.querySelector('[data-v]').onclick=()=>close(false);
      m.querySelector('[data-v]').focus({preventScroll:true});
      const again=m.querySelector('[data-again]');
      if(again)again.onclick=()=>close(true);
      if(gift)m.querySelector('[data-send-otter]').onclick=()=>close('sudal');
    });
  }
  async function gotCatch(it, replay = false, word = null) {
    const g = G(), s = ensure(), nm = itemName(it), key = it.k[0] + ':' + it.id, first = !s.caught[key];
    const record = it.k === 'fish' && !first && it.cm > s.caught[key];
    if (it.k === 'fish') { s.flags.caught_fish = 1; s.caught[key] = Math.max(s.caught[key] || 0, it.cm); }
    else { s.flags[it.k === 'bug' ? 'caught_bug' : 'won_plush'] = 1; s.caught[key] = (s.caught[key] || 0) + 1; }
    if(it.k==='bug'){
      if(s.area==='grove')s.flags['oak_'+it.id]=1;
      GROVE.invite(s);
    }
    const r = addToBag(it); g.AU.play(first ? 'level' : 'leaf'); g.updateQuest && g.updateQuest(); g.save();
    if (AUTO) { (window.__log || []).push(`[잡음] ${nm}${it.cm ? ' ' + it.cm + 'cm' : ''} → ${r}`); g.updateHud(); return; }
    if (replay && r === 'ok') {
      const fish=it.k==='fish', canPlay=s.bag.length<BAG_MAX && (fish || (replay.rare?D().starPass(s).passes>0:s.coins>=replay.cost));
      const guide=fish ? '집 어항에 넣어 봐요.' : word?'수집 도감의 인형 낱말장에 기록했어요.':'내 방에 장식해 봐요.';
      const tip=s.bag.length===BAG_MAX?'가방이 가득 찼어요. '+guide:
        replay.rare?'인형 3개마다 별빛권 1장 · 낱말장에 기록했어요.':
        !canPlay?'동전이 모자라요. 반짝이 잎을 모아 와요.':guide;
      g.updateHud();
      const balance=fish?'최고 '+s.caught[key]+'cm':(replay.rare?'':'동전 '+s.coins+'개 · ')+starLabel(s);
      const answer=await showPrize(it,word?'정답! 가방에 넣었어요.':first?'도감에 처음 등록했어요!':record?'내 최고 기록이에요!':fish?'잡았다!':'뽑기 성공!',`가방 ${s.bag.length}/${BAG_MAX} · ${balance}<br>${tip}`,
        canPlay ? `한 번 더${fish?'':replay.rare?' · 별빛권 1장':' · 동전 '+replay.cost+'개'}` : '',first||record,word);
      if(answer==='sudal'){await BAG_ACTIONS.offerOtter(s,it);return false}
      return answer;
    }
    const tag=it.k==='fish'?'물고기':it.k==='bug'?'곤충':'인형';
    const desc=it.k==='fish'?D().FISH[it.id].desc:it.k==='bug'?(PLAY.bugNotes[it.id]||D().BUGS[it.id].desc):'집에 가져가 내 방을 꾸며 봐요.';
    const note=r==='ok'?`가방에 넣었어요 · ${s.bag.length}/${BAG_MAX}`:s.area==='grove'?'관찰 수첩에 기록하고 놓아줬어요.':'가방이 꽉 찼어요. 도감에 기록했어요.';
    // 기록은 이 창을 띄우기 전에 저장한다. 작은 화면에서도 닫기와 계속 걷기를 고정한다.
    const m=g.modal(`<section class="mcard catch" role="dialog" aria-label="${nm}">
      <button class="catchX" type="button" aria-label="닫기">×</button>
      <figure><img class="cicon" src="${iconOf(it)}" alt="${nm}"></figure>
      <div class="catchText"><small>${tag}${first?' · 첫 발견!':''}</small>
        <h2>${nm}${it.cm?' · '+it.cm+'cm':''}</h2>
        <span class="cstar">${stars(rareOf(it))}</span><p>${desc}</p>
      </div>
      <footer><b>${note}</b><button class="btn red" type="button" data-v="ok">계속 걷기</button></footer>
    </section>`,'catchOverlay');
    if(first)SideHanja.line(m.querySelector('.catchText'),catchLetter(it));
    await new Promise(resolve=>{
      const overlay=m.parentElement,controls=new AbortController();
      const opt={signal:controls.signal};
      const close=()=>{
        if(controls.signal.aborted)return;
        controls.abort();clearTimeout(timer);
        g.closeModal(m);resolve();
      };
      let timer=setTimeout(close,first?5000:3200);
      const word=m.querySelector('.sideWord');
      word?.addEventListener('click',()=>{clearTimeout(timer);timer=setTimeout(close,5000)},opt);
      overlay.addEventListener('click',e=>{
        if(overlay.lastElementChild!==m)return;
        e.stopPropagation();close();
      },opt);
      addEventListener('keydown',e=>{
        if(overlay.lastElementChild!==m||!['Escape','Enter',' '].includes(e.key))return;
        if(e.target===word&&e.key!=='Escape')return;
        e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)close();
      },{...opt,capture:true});
      m.querySelector('[data-v]').focus({preventScroll:true});
      if(first)g.FX.burst(innerWidth/2,innerHeight*.3,'#ffd23f');
    });
    g.updateHud();
  }

  // ---------- 낚시 ----------
  function pickFish(place) {
    const L = Object.entries(D().FISH).filter(([, f]) => f.where.includes(place)), w = L.map(([, f]) => ({ 1: 10, 2: 3.5, 3: ensure().flags.clean_stream && place === 'gp' ? 1.6 : 0.5 })[f.rare]);
    let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < L.length; i++) { r -= w[i]; if (r <= 0) return L[i][0]; } return L[0][0];
  }
  function chooseFish(place){
    const id=pickFish(place), f=D().FISH[id];
    return {id,cm:Math.round(rnd(...f.cm))};
  }
  // 한 파일 수정판의 체험 링크는 보상·결제·저장 경로를 호출하지 않는다.
  async function demo(kind){
    if(!window.ADVENTURE_PREVIEW || !['fish','claw','bugs'].includes(kind) || !document.querySelector('#ov').hidden)return;
    const params=new URLSearchParams(location.search);
    const start=(keys,key)=>Math.max(0,keys.indexOf(params.get(key)));
    if(kind==='bugs'){
      for(let i=start(PLAY.beetles,'bug');;i++){
        const id=PLAY.beetles[i%PLAY.beetles.length];
        if(!await PLAY.bug(id,false,true))return;
        if(!await showPrize({k:'bug',id},'숲의 두 장수','무료 체험 · 가방에는 저장되지 않아요.','다른 곤충'))return;
      }
    }
    const fish=kind==='fish',machines=Object.keys(D().MACHINES);
    // 체험은 실제 저장과 분리한다. sample은 인형을 뽑은 직후부터 살펴보는 링크다.
    const practice={};
    let sample=params.get('sample');
    if(!Object.hasOwn(PLUSH_WORDS.stories,sample))sample=null;
    let n=start(machines,'machine');
    const kinds=Object.keys(D().FISH);
    let nextFish=start(kinds,'fish');
    const tryFish=()=>{
      const id=kinds[nextFish++%kinds.length];
      return {id,cm:Math.round(rnd(...D().FISH[id].cm))};
    };
    for(;;){
      const result=fish ? await PLAY.fish('gp',tryFish,true)
        : sample || await PLAY.claw(machines[n++%machines.length],true);
      sample=null;
      if(!result)return;
      const it=fish ? {k:'fish',...result} : {k:'plush',id:result};
      const word=fish?null:PLUSH_WORDS.pick(practice,it.id);
      if(word){
        await PLUSH_WORDS.ask(practice,it.id,word,true);
        PLUSH_WORDS.remember(practice,word);
      }
      G().AU.play('level');
      if(!await showPrize(it,fish?'잡았다!':'정답! 뽑기 성공!',
        '무료 체험이에요. 가방과 도감에는 저장되지 않아요.',fish?'한 번 더':'다음 기계',true,word))return;
    }
  }
  if(window.ADVENTURE_PREVIEW)addEventListener('load',()=>demo(new URLSearchParams(location.search).get('play')),{once:true});

  async function fishing(en) {
    const g = G(), s = ensure();
    if (!s.flags.got_rod) return say([['say', 'butdol', '물고기가 보이는데 낚싯대가 없네. 5단지 우리 집에 가서 아빠께 여쭤 보자!']]);
    if (!s.flags.got_bag) return say([['say', 'butdol', '잡은 물고기를 넣을 가방이 없어. 집에 가서 엄마께 받아 오자!']]);
    if (s.bag.length >= BAG_MAX) return say([['say', 'butdol', '가방이 꽉 찼어. 메뉴에서 가방을 열고 한 칸 비워 줘.']]);
    const place=en.data.place || s.area;
    const choose=()=>chooseFish(place);
    freeze(true);
    try {
      do {
        const fish=AUTO ? choose() : await PLAY.fish(place,choose);
        if (!fish || !(await gotCatch({k:'fish',...fish},true))) break;
      } while (s.bag.length<BAG_MAX);
    } finally { freeze(false); }
  }

  // ---------- 곤충 채집 ----------
  async function catchBug(en) {
    const g = G(), s = ensure();
    if (!s.flags.got_net) return say([['say', 'butdol', `${D().BUGS[en.id].name}다! 잠자리채가 있으면 잡을 수 있을 텐데… 집에 가서 동생에게 빌려 보자!`]]);
    if (!s.flags.got_bag) return say([['say', 'butdol', '잡은 곤충을 넣을 가방이 없어. 집에 가서 엄마께 받아 오자!']]);
    if (s.bag.length >= BAG_MAX) return say([['say', 'butdol', '가방이 꽉 찼어. 메뉴에서 가방을 열고 한 칸 비워 줘.']]);
    const E=g.E;
    if(E.frozen||!E.ents.includes(en))return;
    freeze(true);
    try{
      const ok=AUTO||await PLAY.bug(en.id,!!en.data.fly);
      const i=E.ents.indexOf(en);
      if(!ok||i<0)return;
      E.scene.remove(en.obj);E.ents.splice(i,1);
      await gotCatch({k:'bug',id:en.id});
    }finally{freeze(false)}
  }
  // ---------- 인형뽑기 ----------
  function ticket(s){
    const t=s.plushTicket;
    if(t&&D().MACHINES[t.mid]?.set?.includes(t.id)&&PLUSH_WORDS.entry(t.id,t.word))return t;
  }
  let busyClaw=false;
  async function claw(mid) {
    if(busyClaw)return;
    const g = G(), s = ensure();
    mid=ticket(s)?.mid||mid;
    const mc=D().MACHINES[mid];
    const canPay=()=>mc.rare?D().starPass(s).passes>0:s.coins>=mc.cost;
    if (!s.flags.got_bag) return say([['say', 'owner', '뽑은 인형을 넣어 갈 가방이 없구나. 집에서 가방을 챙겨 오렴!']]);
    if (s.bag.length >= BAG_MAX) return say([['say', 'owner', '가방이 꽉 찼네! 메뉴에서 가방을 열고 한 칸 비워 줘.']]);
    busyClaw=true;freeze(true);
    try {
      do {
        let t=ticket(s);
        if(!t){
          const id=AUTO ? mc.set[0] : await PLAY.claw(mid);
          if(!mc.set.includes(id)||g.S!==s||!canPay()||s.bag.length>=BAG_MAX)break;
          // 문제를 풀기 전 탭이 닫혀도 집게를 다시 움직이지 않는다.
          t=s.plushTicket={mid,id,word:PLUSH_WORDS.pick(s,id)};
          g.save();
        }
        if(!AUTO)await PLUSH_WORDS.ask(s,t.id,t.word);
        if(g.S!==s||s.plushTicket!==t||!s.flags.got_bag||!canPay()||s.bag.length>=BAG_MAX)break;
        // 정답 뒤 한 번만 차감한다. gotCatch가 가방·도감·낱말과 함께 저장한다.
        delete s.plushTicket;
        PLUSH_WORDS.remember(s,t.word);
        s.coins-=mc.cost;
        if (!(await gotCatch({k:'plush',id:t.id},mc,t.word))) break;
      } while (s.bag.length<BAG_MAX);
    } finally { busyClaw=false;freeze(false); }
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
      <div class="igrid">${Object.keys(counts).length ? Object.entries(counts).map(([id, n]) => `<div class="icell"><img src="${isF ? PLAY.fishIcon(id) : g.EN.icon('bug_'+id)}" alt=""><b>${DATA[id].name}</b><small>× ${n}</small></div>`).join('') : `<p class="note">아직 텅 비었어요.</p>`}</div>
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
    if (bagPlush.length) { bagPlush.forEach(i => s.home.plush.push(i.id)); s.bag = s.bag.filter(i => i.k !== 'plush'); g.save(); g.banner('가방 속 인형을 꺼냈어요', `${bagPlush.length}개`, 1200); }
    const L = D(), owned = {}; s.home.plush.forEach(id => owned[id] = (owned[id] || 0) + 1);
    if (AUTO) { const k = Object.keys(owned)[0]; if (k) { s.home.slots.s1 = k; s.flags.deco_done = 1; g.save(); g.refreshArea(); } return; }
    const opt = (sel) => `<option value="">— 비우기 —</option>` + Object.keys(owned).map(id => `<option value="${id}" ${sel === id ? 'selected' : ''}>${L.PLUSH[id]}</option>`).join('');
    const m = g.modal(`<div class="mcard" role="dialog" aria-label="집 꾸미기" style="width:min(660px,calc(100vw - 24px))"><button class="btn sm mclose" type="button" data-x>닫기</button><h2>우리 집 꾸미기</h2>
      <div class="field"><span>벽지</span><div class="seg">${Object.entries(L.WALLS).map(([k, [n, c]]) => `<label><input type="radio" name="dw" value="${k}" ${s.home.wall === k ? 'checked' : ''}><span><i class="sw" style="background:${c}"></i>${n}</span></label>`).join('')}</div></div>
      <div class="field"><span>바닥</span><div class="seg">${Object.entries(L.FLOORS).map(([k, [n, c]]) => `<label><input type="radio" name="df" value="${k}" ${s.home.floor === k ? 'checked' : ''}><span><i class="sw" style="background:${c}"></i>${n}</span></label>`).join('')}</div></div>
      <div class="field"><span>인형 놓기 ${Object.keys(owned).length ? '' : '<small style="color:#8a6a3a">(캐치팡팡 오락실에서 인형을 뽑아 와요)</small>'}</span><div class="toyShelf">${Object.entries(owned).map(([id,n])=>`<div><img src="${TOYS.icon(id)}" alt="${L.PLUSH[id]}"><small>${L.PLUSH[id].replace(' 인형','')} ×${n}</small></div>`).join('')}</div><div class="slots">${Object.entries(L.SLOTS).map(([k, sl]) => `<label class="slot"><b>${sl[0]}</b><select data-slot="${k}">${opt(s.home.slots[k] || '')}</select></label>`).join('')}</div></div>
      <div class="row" style="justify-content:flex-end"><button class="btn red" type="button" data-ok>꾸미기 완료</button></div></div>`);
    await new Promise(res => {
      const close = apply => { if (apply) { s.home.wall = (m.querySelector('input[name=dw]:checked') || {}).value || s.home.wall; s.home.floor = (m.querySelector('input[name=df]:checked') || {}).value || s.home.floor; const left = Object.assign({}, owned); let over = 0; m.querySelectorAll('[data-slot]').forEach(sel => { const v = sel.value; if (v && left[v] > 0) { left[v]--; s.home.slots[sel.dataset.slot] = v; } else { if (v) over++; delete s.home.slots[sel.dataset.slot]; } }); if (over) setTimeout(() => g.banner('인형이 모자라요', '같은 인형은 가진 개수만큼만 놓을 수 있어요', 1800), 300); if (Object.keys(s.home.slots).length) s.flags.deco_done = 1; g.save(); } g.AU.play(apply ? 'level' : 'click'); g.closeModal(m); res(); if (apply) g.refreshArea(); };
      m.querySelector('[data-x]').onclick = () => close(false); m.querySelector('[data-ok]').onclick = () => close(true);
    });
  }

  // ---------- 가방과 수집 도감 ----------
  function openBag(tab = 'bag') {
    const g = G(), s = ensure();
    if (!s.flags.got_bag) { window.PROFILE.open('pocket'); return; }
    const L = D();
    const cell = (it, i) => `<button class="icell" type="button" data-i="${i}"><img src="${iconOf(it)}" alt=""><b>${itemName(it)}</b><small>${it.cm ? it.cm + 'cm' : it.k === 'plush' ? rareToy(it.id)?'★ 희귀 인형':'인형' : '곤충'}</small></button>`;
    const dolls = rare=>Object.fromEntries(Object.entries(L.PLUSH).filter(([id])=>rareToy(id)===rare).map(([id,name])=>[id,{name,rare:rare?3:1}]));
    const dex = (title, obj, pre, mk) => `<h3>${title} <small>${Object.keys(obj).filter(id => s.caught[pre + id]).length}/${Object.keys(obj).length}</small></h3><div class="igrid">${Object.entries(obj).map(([id, v]) => { const got = s.caught[pre + id]; return `<div class="icell ${got ? '' : 'unk'}"><img src="${pre==='p:'?TOYS.icon(id):pre==='f:'?PLAY.fishIcon(id):g.EN.icon(mk(id))}" alt=""><b>${got ? (v.name || v) : '???'}</b><small>${got ? (pre === 'f:' ? '최고 ' + got + 'cm' : got + '번') : stars(v.rare || 1)}</small></div>`; }).join('')}</div>`;
    const m = g.modal(`<div class="mcard bag" role="dialog" aria-label="가방" style="width:min(760px,calc(100vw - 24px))"><button class="btn sm mclose" type="button" data-x>닫기</button>
      <h2>${tab === 'bag' ? '내 가방 <small>'+s.bag.length+' / '+BAG_MAX+'</small>' : '수집 도감'}</h2>
      <div class="tabs"><button class="btn sm" type="button" data-pocket>주머니</button><button class="btn sm ${tab === 'bag' ? 'gold' : ''}" type="button" data-t="bag">가방</button><button class="btn sm ${tab === 'dex' ? 'gold' : ''}" type="button" data-t="dex">수집 도감</button>${window.WILD ? `<button class="btn sm" type="button" data-album>관찰 사진첩</button>` : ''}</div>
      <p class="bstat2">동전 <b>${s.coins}</b>개 · 기운 <b>${Math.round(s.energy)}</b>/100${s.inkBoost ? ` · 먹물 가득 ${s.inkBoost}번` : ''}${s.rides.length ? ' · 탈것 ' + s.rides.map(r => g.EN.RIDE_NAME[r]).join(', ') : ''}</p>
      ${tab === 'bag' ? `<div class="igrid">${s.bag.map(cell).join('')}${Array.from({ length: BAG_MAX - s.bag.length }, () => '<div class="icell empty"></div>').join('')}</div>
        <p class="note">물고기와 곤충은 놓아줄 수 있어요. 인형을 누르면 선물하거나 버릴 수 있어요.</p>`
        : dex('물고기', L.FISH, 'f:', id => 'fish_' + id) + dex('곤충', L.BUGS, 'b:', id => 'bug_' + id) + dex('★ 별빛 희귀 인형', dolls(true), 'p:') + dex('인형', dolls(false), 'p:')}</div>`);
    const starNote=document.createElement('p');
    starNote.className='starNote';
    starNote.textContent=starLabel(s)+' · 일반 인형 3개마다 오락실 오른쪽 금빛 기계에서 희귀 인형에 도전해요.';
    m.querySelector('.bstat2').after(starNote);
    if(tab==='dex')PLUSH_WORDS.notebook(m,s);
    m.querySelector('[data-x]').onclick = () => { g.AU.play('click'); g.closeModal(m); };
    m.querySelector('[data-pocket]').onclick = () => { g.closeModal(m); window.PROFILE.open('pocket'); };
    m.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { g.AU.play('click'); g.closeModal(m); openBag(b.dataset.t); });
    const ab = m.querySelector('[data-album]'); if (ab) ab.onclick = () => { g.AU.play('click'); g.closeModal(m); window.WILD.openAlbum(); };
    m.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
      const it=s.bag[+b.dataset.i];
      if(!it||m.hidden)return;
      g.AU.play('click');
      BAG_ACTIONS.open(m,s,it,itemName(it),iconOf(it),()=>openBag('bag'));
    });
  }

  // ---------- 동생과의 이야기 ----------
  async function sibTalk() {
    const g = G(), s = ensure(), bug = s.bag.find(i => i.k === 'bug'), plush = s.bag.find(i => i.k === 'plush');
    if (bug && !s.flags.show_bug) { await say([['say', 'sib', `와! ${itemName(bug)}! 진짜 잡았네! 나도 키울래!`, 'surprised'], ['flag', 'show_bug'], ['say', 'sib', '거실 곤충 채집통에 넣어 주면 매일 들여다볼게!', 'happy']]); return; }
    if (plush && !s.flags.gift_sib) {
      const v = await g.ask(`<img class="cicon" src="${iconOf(plush)}" alt=""><p>${itemName(plush)}을 동생에게 줄까요?</p>`, [{ t: '선물할래요', v: 1, c: 'red' }, { t: '다음에', v: 0 }]);
      if (v === 1 && !s.flags.gift_sib && BAG_ACTIONS.take(s,plush,'sib')) { await say([['say', 'sib', '우와아! 진짜 나 주는 거야? 고마워! 내 방에 둘게! 이건 내 용돈 동전 세 개야!', 'happy']]); g.refreshArea(); g.updateHud(); return; }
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
  // 내 정보와 실제 전투의 수치는 GEAR.stats에서 함께 계산한다. 여기서만 효과 횟수를 차감한다.
  function battleStart() {
    const s = ensure();
    if (s.flags.otter_cheer) setTimeout(() => G().floatText(innerWidth * 0.3, innerHeight * 0.55, '수달이의 응원! 먹물 +1', 'heal'), 900);
    if (s.cond?.well > 0) s.cond.well--;
    if (s.cond?.full > 0) s.cond.full--;
    if (s.inkBoost > 0) s.inkBoost--;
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
    if(en.kind==='spot'&&en.data.machine==='star')return '별빛 뽑기 · '+starLabel(G().S);
    if (en.kind === 'ride') return `${G().EN.RIDE_NAME[en.id]} 줍기`;
    if (en.kind === 'bug') return `${D().BUGS[en.id].name} 잡기`;
    if (en.kind === 'spot' && en.data.type === 'sleep' && window.FAM)
      return FAM.isNight(G().S) ? '아침 7시까지 자기' : '낮잠 자기 · 90분';
    if (en.kind === 'spot') return en.data.label || '';
    if (window.ENT_LABEL && window.ENT_LABEL[en.kind]) return window.ENT_LABEL[en.kind](en);
    return '';
  }
  window.LIFE = { interact, label, step, battleStart, victory, openBag, cycleRide, ensure, BAG_MAX, give: gotCatch, ticket, claw };
})();
