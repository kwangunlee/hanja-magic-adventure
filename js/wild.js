/* 한자 마법 대모험 — 관평천 생물 팩: 수달(희귀)·흰뺨검둥오리·왜가리·너구리
   살금살금 다가가(두리번거릴 땐 멈추기) 관찰 카메라로 사진을 찍고, 관찰 사진첩에 모은다.
   수달은 천연기념물이라 잡지 않는다. 하천 지킴이 선생님의 곁가지 이야기와 집에 거는 사진 액자. */
(function () {
  const T = THREE, M = window.MODELS, G = () => window.GAME_API;
  const { mat, SPH, CAP, CYL, CONE, BOX, put, GLOW } = M;
  const AUTO = /[?&]autotest/.test(location.search);
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- 생물 자료 ----------
  const WILD = {
    otter: { name: '수달', rare: 3, when: '새벽 · 해 질 녘 · 밤', desc: '헤엄을 아주 잘하는 물가의 동물이에요. 천연기념물이자 멸종위기 야생생물 Ⅰ급이라 잡지 않고 지켜 줘야 해요. 이름의 ‘수’는 물 수(水) 자예요.' },
    duck: { name: '흰뺨검둥오리', rare: 1, when: '낮', desc: '우리나라 냇가에서 아주 흔히 볼 수 있는 오리예요. 부리 끝이 노랗고 뺨이 하얘요.' },
    heron: { name: '왜가리', rare: 1, when: '낮', desc: '긴 다리로 얕은 물에 가만히 서 있다가 물고기를 콕! 잡아먹어요.' },
    raccoon: { name: '너구리', rare: 2, when: '밤', desc: '밤에 물가를 돌아다니며 먹이를 찾아요. 눈가가 까매서 가면을 쓴 것 같아요.' }
  };
  const PHOTO_MAX = 16;
  function ensure() { const S = G().S; S.wild = S.wild || {}; const w = S.wild; w.photos = w.photos || []; w.seen = w.seen || {}; w.tracks = w.tracks || []; return w; }

  // ---------- 관평천 물길 ----------
  const PTS = (window.GP_MAP && window.GP_MAP.water && window.GP_MAP.water[0] && window.GP_MAP.water[0].pts) || [];
  const CUM = [0]; for (let i = 1; i < PTS.length; i++) CUM.push(CUM[i - 1] + Math.hypot(PTS[i][0] - PTS[i - 1][0], PTS[i][1] - PTS[i - 1][1]));
  const TOT = CUM[CUM.length - 1] || 1;
  function at(s, lat = 0) {
    s = Math.max(0, Math.min(TOT - 0.001, s)); let i = 1; while (i < CUM.length - 1 && CUM[i] < s) i++;
    const a = PTS[i - 1], b = PTS[i], L = CUM[i] - CUM[i - 1] || 1, k = (s - CUM[i - 1]) / L, tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
    return { x: a[0] + (b[0] - a[0]) * k - tz * lat, z: a[1] + (b[1] - a[1]) * k + tx * lat, tx, tz };
  }
  function sOf(x, z) { let best = 0, bd = 1e9; for (let s = 0; s < TOT; s += 0.5) { const p = at(s), d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = s; } } return best; }
  // 수달이 사는 구간: 다리 사이 (북쪽 다리 아래 ~ 수변공원 남쪽)
  const S0 = PTS.length ? sOf(101.2, 18) : 0, S1 = PTS.length ? sOf(84.5, -47) : 0;
  // 공원 쪽(서쪽)이 몇 번째 옆인지
  const WEST = PTS.length ? (at((S0 + S1) / 2, 1).x < at((S0 + S1) / 2, 0).x ? 1 : -1) : 1;

  // ---------- 모델 ----------
  const shiny = { roughness: 0.15 };
  function otterModel(original = new URLSearchParams(location.search).has('original')) {
    if (!original && M.otterArt) return M.otterArt.build();
    const g = new T.Group(), b = new T.Group(); g.add(b); const fur = '#6b4a2e', pale = '#b8946a';
    put(b, SPH(0.3, fur), [0, 0.12, 0], [0.82, 0.7, 1.8]);
    put(b, SPH(0.3, pale), [0, 0.06, 0.18], [0.62, 0.48, 1.0]);
    const head = new T.Group(); head.position.set(0, 0.2, 0.52); b.add(head);
    put(head, SPH(0.17, fur), [0, 0, 0], [1.1, 0.9, 1.05]);
    put(head, SPH(0.11, pale), [0, -0.04, 0.12], [1.2, 0.8, 0.9]);
    put(head, SPH(0.035, '#1d1714', shiny), [0, -0.0, 0.22]);
    [-1, 1].forEach(sd => { put(head, SPH(0.028, '#140e0c', shiny), [sd * 0.08, 0.06, 0.13]).userData.eye = 1; put(head, SPH(0.04, fur), [sd * 0.13, 0.12, -0.02]); [0, 1].forEach(j => put(head, CAP(0.004, 0.16, '#f4f0e8'), [sd * 0.09, -0.04 - j * 0.02, 0.18], 1, [0, 0, sd * (1.35 + j * 0.15)])); });
    const tail = new T.Group(); tail.position.set(0, 0.1, -0.5); b.add(tail);
    put(tail, SPH(0.12, fur), [0, 0, -0.2], [0.95, 0.75, 2.0]); put(tail, SPH(0.07, fur), [0, -0.01, -0.46], [0.9, 0.7, 1.9]);
    const paws = [[-0.14, 0.32], [0.14, 0.32], [-0.14, -0.3], [0.14, -0.3]].map(([x, z]) => put(b, SPH(0.06, '#4a3220'), [x, -0.05, z], [1, 0.7, 1.3]));
    const fish = new T.Group(); put(fish, SPH(0.1, '#c8d2da', { roughness: 0.3, metalness: 0.3 }), [0, 0, 0], [0.4, 0.5, 1.4]); put(fish, CONE(0.07, 0.12, '#9aa8b4'), [0, 0, -0.17], 1, [-Math.PI / 2, 0, 0]); fish.position.set(0, -0.08, 0.2); fish.rotation.y = Math.PI / 2; fish.visible = false; head.add(fish);
    g.userData = { b, head, tail, paws, fish };
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }
  // 고정된 깃과 털은 관절별로 묶어 그린다. 눈 반사광만 각막과 함께 깜빡인다.
  const part=(p,x=0,y=0,z=0)=>put(p,new T.Group(),[x,y,z]);
  const oval=(p,c,x,y,z,a,b,d,rx=0,rz=0)=>{
    const shape=M.geo('river-oval',()=>new T.SphereGeometry(1,14,10));
    return put(p,new T.Mesh(shape,mat(c)),[x,y,z],[a,b,d],[rx,0,rz]);
  };
  function wildEye(head,x,y,z,r,tilt) {
    const eye=part(head,x,y,z);
    eye.rotation.y=tilt;
    M.batchDollParts(eye,'wild-eye',p=>{
      oval(p,'#20121b',0,0,0,.94,1,.67);
      oval(p,'#98542b',0,-.46,.52,.59,.29,.15);
      oval(p,'#fffbed',-.24,.31,.61,.29,.29,.11);
      oval(p,'#ffe1be',.39,-.17,.61,.118,.118,.093);
    });
    eye.scale.setScalar(r);
    eye.userData.radius=r;
    return eye;
  }
  function duckModel() {
    const g=new T.Group(),b=part(g),head=part(b,0,.382,.216);
    const eyes=[],feet=[],buff='#e9cd97',dark='#332331';
    M.batchDollParts(b,'spotbill-body',p=>{
      oval(p,'#75513b',0,.118,0,.209,.176,.355);
      oval(p,'#ae7950',0,.126,.168,.185,.162,.207);
      oval(p,'#c59c73',0,.244,.192,.123,.154,.119,-.24);
      oval(p,dark,0,.189,-.308,.127,.058,.169,.24);
      for(const side of [-1,1]){
        oval(p,'#50332c',side*.145,.151,-.063,.077,.12,.303,.15);
        // 접힌 날개에 흰 테두리와 짙은 청록색 거울깃이 보인다.
        oval(p,'#ffefc9',side*.197,.149,-.127,.026,.062,.144,.17);
        oval(p,'#16505e',side*.206,.151,-.127,.026,.046,.143,.17);
        oval(p,'#278f8b',side*.22,.158,-.095,.014,.021,.093,.13);
        for(let j=0;j<4;j++){
          const z=.081-j*.055;
          oval(p,'#d8a976',side*(.183+j*.005),.204,z,.027,.054,.085,.47);
          oval(p,'#714832',side*(.188+j*.005),.214,z,.026,.051,.08,.47);
        }
        for(let j=0;j<3;j++)oval(p,'#72432b',side*(.095+.027*j),.168-j*.033,.337-.022*j,.015,.02,.011,0,side*.43);
      }
    });
    M.batchDollParts(head,'spotbill-face',p=>{
      oval(p,'#765036',0,0,0,.138,.136,.151);
      oval(p,'#ffe6bc',0,-.037,.029,.14,.093,.135);
      oval(p,'#45312b',0,.088,-.014,.115,.069,.132);
      for(const s of [-1,1]){
        oval(p,buff,.104*s,.057,.019,.035,.031,.119,-.085);
        oval(p,'#392426',.113*s,.014,.022,.035,.024,.134,-.085);
        oval(p,'#956341',.13*s,-.038,.031,.009,.011,.085,.03);
      }
      oval(p,'#31262a',0,-.034,.19,.068,.027,.115);
      oval(p,'#1f1821',0,-.014,.19,.071,.027,.111,-.03);
      oval(p,'#ffc632',0,-.025,.267,.066,.026,.053);
      for(const s of [-1,1])oval(p,'#0d1017',.036*s,.008,.195,.008,.005,.013);
    });
    for(const s of [-1,1]){
      eyes.push(wildEye(head,.138*s,.023,.068,.029,s*1.17));
      const foot=part(b,s*.081,.06,-.112);
      oval(foot,'#e88627',0,-.056,-.059,.043,.016,.084,.54);
      feet.push(foot);
    }
    g.userData={b,head,eyes,feet};
    return g;
  }
  function raccoonModel() {
    const g=new T.Group(),b=part(g),head=part(b,0,.436,.352),tail=part(b,0,.361,-.315);
    const fur='#996846',dark='#392431',tan='#edc48e',eyes=[],legs=[],ears=[];
    M.batchDollParts(b,'tanuki-body',p=>{
      oval(p,fur,0,.34,0,.252,.231,.399);
      oval(p,'#72503a',0,.411,-.106,.23,.179,.32);
      oval(p,tan,0,.28,.21,.177,.174,.182);
      for(const s of [-1,1])for(let j=0;j<3;j++){
        oval(p,'#b98956',s*(.208-j*.026),.397+j*.036,.126-j*.158,.041,.086,.111,-.64);
      }
    });
    M.batchDollParts(head,'tanuki-face',p=>{
      oval(p,fur,0,0,0,.224,.208,.2);
      for(const s of [-1,1]){
        oval(p,tan,.128*s,-.041,.053,.115,.105,.102,0,.32*s);
        oval(p,dark,.118*s,.005,.126,.117,.08,.063,0,.24*s);
        oval(p,'#ffd996',s*.093,.088,.155,.047,.019,.028,0,.2*s);
        oval(p,'#fff0cc',.042*s,-.063,.181,.073,.054,.066);
      }
      oval(p,'#3c2224',0,-.041,.24,.047,.032,.029);
      oval(p,'#cba486',-.014,-.031,.263,.012,.007,.006);
    });
    for(const s of [-1,1]){
      const ear=part(head,.15*s,.138,0);
      M.batchDollParts(ear,'tanuki-ear',p=>{
        oval(p,dark,0,.039,0,.072,.093,.052);
        oval(p,'#b96755',0,.042,.031,.043,.057,.026);
      });
      ears.push(ear);
      eyes.push(wildEye(head,.103*s,.014,.174,.034,s*.29));
    }
    for(const z of [.192,-.198])for(const s of [-1,1]){
      const leg=part(b,s*.128,.25,z);
      M.batchDollParts(leg,'tanuki-leg',p=>{
        oval(p,'#52352d',0,-.078,0,.067,.127,.082);
        oval(p,dark,0,-.192,.016,.064,.054,.091);
        for(const x of [-.025,0,.025])oval(p,'#946249',x,-.207,.086,.012,.016,.018);
      });
      legs.push(leg);
    }
    M.batchDollParts(tail,'tanuki-tail',p=>{
      oval(p,'#855538',0,-.044,-.152,.103,.105,.207,-.2);
      oval(p,'#49312c',0,-.092,-.307,.083,.081,.124,-.28);
    });
    g.userData={b,head,eyes,legs,tail,ears};
    return g;
  }
  function blob(r) { const m = new T.Mesh(new T.CircleGeometry(r, 18), new T.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.22, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.045; return m; }
  // 하천 지킴이 선생님
  if (M.B && M.person) M.B.ranger = () => M.person({ top: '#6a9a4a', bottom: '#6a5a40', hat: 'cap', capCol: '#4a7a3a', glasses: '#3a3a3a', shoe: '#4a3a26' });

  // ---------- 언제 나오나 ----------
  const hourOf = S => (S.time || 0) / 60;
  const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  function present(id, S) {
    if (!S.flags.p_done) return false;
    if (id === 'otter' && window.OTTER) { const v = window.OTTER.present(S); if (v !== null && v !== undefined) return v; } const h = hourOf(S), w = window.SKY ? window.SKY.weather() : 'clear';
    if (id === 'otter') {
      const per = h >= 5 && h < 7.5 ? 1 : h >= 17 && h < 20.5 ? 2 : (h >= 20.5 || h < 5) ? 3 : w === 'rain' ? 4 : 0;
      if (!per) return false;
      const q = S.flags.otter_tracks && !S.flags.otter_photo;                 // 이야기 중이면 꼭 나온다
      return q || hash((S.day || 1) * 7 + per) < [0, 0.75, 0.8, 0.6, 0.5][per] + ((window.SKY && window.SKY.weekday().ch) === '月' ? 0.15 : 0);
    }
    if (id === 'duck') return h >= 5 && h < 20;
    if (id === 'heron') return h >= 6 && h < 19 && w !== 'rain';
    if (id === 'raccoon') return h >= 20 || h < 4.5;
    return true;
  }

  // ---------- 장면 준비 ----------
  let A = [], area = null, tagEl = null, sneakHint = 0, wake = null;
  const ROCKS = [];
  // 수달 안내 화살표도 첫 등장 구간의 강변을 가리킨다.
  const atBank=PTS.length?at(sOf(98.6,-1.5),WEST*5.2):{x:0,z:0};
  // 다리의 실제 상판 폭에 회전 반경까지 남긴다. 발자국의 기준 좌표는 그대로 둔다.
  let reaches=[];
  function openWater(bridges){
    let spans=[[S0,S1]];
    for(const bridge of bridges){
      const s=sOf(bridge.x,bridge.z), p=at(s);
      if(Math.hypot(p.x-bridge.x,p.z-bridge.z)>bridge.len/2)continue;
      const cross=Math.abs(bridge.rot||0)>.7;
      const across=Math.abs(cross?p.tz:p.tx);
      const margin=(bridge.w*.5+2.15)/Math.max(.45,across);
      const lo=s-margin,hi=s+margin;
      spans=spans.flatMap(([a,b])=>hi<=a||lo>=b?[[a,b]]:[[a,lo],[hi,b]].filter(([l,r])=>r-l>8));
    }
    return spans.length?spans:[[S0,S1]];
  }
  function reach(s){
    // 강을 따라 가까운 열린 구간을 고른다. 평소에는 구간 안에서만 이동한다.
    let near=reaches[0],best=Infinity;
    for(const span of reaches){
      const dist=Math.max(0,span[0]-s,s-span[1]);
      if(dist<best){near=span;best=dist}
    }
    return near;
  }
  function surfaceS(s) {
    const [a,b]=reach(s);
    return T.MathUtils.clamp(s,a,b);
  }
  function diveEnd(w,span){
    // 평소의 짧은 잠수는 같은 구간 안에서, 긴 잠수는 물속에서만 다리를 가로지른다.
    for(const dir of [w.dir,-w.dir]){
      const s=w.s+dir*span;
      if(s===surfaceS(s)){ w.dir=dir; return s; }
    }
    const [a,b]=reach(w.s);
    w.dir=w.s-a>b-w.s?-1:1;
    return T.MathUtils.clamp(w.s+w.dir*span,a,b);
  }
  function onScene(s, ar, S) {
    if(tagEl)tagEl.hidden=true;
    A = []; area = ar; ROCKS.length = 0; wake = null;
    if (ar.id !== 'gp' || !S.flags.p_done || !PTS.length) return;
    const E = window.ENGINE.E;
    reaches=openWater(ar.bridges||window.GP_MAP.bridges.map(b=>({...b,w:b.w+1.2})));
    const [start,end]=reaches[0];
    // 물 위 바위 두 개 (수달이 올라가 물고기를 먹는 자리)
    [[sOf(98.6, -1.5), -1.0], [sOf(88.6, -28.5), 1.0]].forEach(([sv, lat]) => { const p = at(sv, lat); const r = put(s, M.ROCK ? M.ROCK(0.55, '#8a8a84') : SPH(0.55, '#8a8a84'), [p.x, 0.02, p.z], [1.2, 0.5, 1]); r.receiveShadow = true; ROCKS.push({ s: sv, lat, x: p.x, z: p.z, top: 0.3 }); });
    // 물살 동그라미
    const ring = new T.RingGeometry(0.12, 0.2, 16); ring.rotateX(-Math.PI / 2);
    const wm = new T.InstancedMesh(ring, new T.MeshBasicMaterial({ color: '#eaf6ff', transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false }), 40); wm.frustumCulled = false; wm.renderOrder = 3;
    const z0 = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 40; i++) wm.setMatrixAt(i, z0); s.add(wm); wake = { wm, life: new Float32Array(40), xz: new Float32Array(80), sc: new Float32Array(40), i: 0, m4: new T.Matrix4() };
    const add = (id, obj, st) => { obj.userData.h = { otter: 0.5, duck: 0.5, heron: 1.5, raccoon: 0.7 }[id]; const shadow=blob(id==='heron'?.3:.35);obj.add(shadow);if(id==='heron')obj.userData.shadow=shadow; s.add(obj); const en = { kind: 'animal', id, x: 0, z: 0, r: id === 'otter' ? 7 : 6, obj, w: st, hidden: true }; obj.visible = false; E.ents.push(en); A.push(en); return en; };
    add('otter', otterModel(), { st: 'swim', s: (start+end)*.5, dir: 1, lat: 0, t: rnd(3, 6), alarm: 0, safeTime: 0, y: 0, look: 0, rock: null });
    for (let i = 0; i < 3; i++) add('duck', duckModel(), { st: 'swim', s: start+(end-start)*(.15+i*.29), dir: i % 2 ? 1 : -1, lat: (i - 1) * 0.6, t: rnd(2, 5), alarm: 0, y: 0 });
    { const sv = sOf(100.6, 3.5), p = at(sv, -WEST * 1.9); add('heron', HERON.build(), { st: 'stand', newPose:true, s: sv, x: p.x, z: p.z, t: rnd(4, 8), alarm: 0, away: 0, y: 0, face: Math.atan2(-WEST * p.tx, WEST * p.tz) }); }
    { const sv = S0 + (S1 - S0) * 0.7; add('raccoon', raccoonModel(), { st: 'walk', s: sv, dir: 1, lat: WEST * 5.5, t: rnd(3, 6), alarm: 0, y: 0 }); }
    // 수달 발자국 (이야기 중에만)
    for (const en of A)if(en.id!=='heron')M.lightAnimal(en.obj);
    if (S.flags.otter_meet && !S.flags.otter_tracks) {
      const w = ensure();
      [[0.25, 2.9], [0.47, -2.9], [0.8, 2.9]].forEach(([k, lat], i) => {
        if (w.tracks.includes(i)) return; const p = at(S0 + (S1 - S0) * k, WEST * Math.abs(lat)); const [x, z] = window.ENGINE.freeSpot(p.x, p.z);
        const o = trackDecal(); o.position.set(x, 0, z); o.rotation.y = Math.atan2(p.tx, p.tz); s.add(o);
        E.ents.push({ kind: 'track', id: 'track' + i, idx: i, x, z, r: 1.8, obj: o });
      });
    }
  }
  let trackTex = null;
  function trackDecal() {
    if (!trackTex) { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = 'rgba(70,46,26,.85)';
      const paw = (x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.ellipse(0, 6, 11, 9, 0, 0, 7); c.fill(); [[-12, -8], [-5, -14], [4, -14], [11, -8], [15, 0]].forEach(([tx, ty]) => { c.beginPath(); c.ellipse(tx * 0.8, ty * 0.8, 3.6, 4.6, 0, 0, 7); c.fill(); }); c.restore(); };
      paw(40, 210, 0.15); paw(88, 170, -0.1); paw(38, 120, 0.12); paw(86, 76, -0.12); paw(42, 30, 0.1); trackTex = new T.CanvasTexture(cv); }
    const g = new T.Group(); const m = new T.Mesh(new T.PlaneGeometry(0.9, 1.8), new T.MeshBasicMaterial({ map: trackTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; g.add(m);
    const sp = new T.Mesh(new T.SphereGeometry(0.09, 8, 6), new T.MeshBasicMaterial({ color: '#fff6c0', toneMapped: false })); sp.position.y = 0.5; g.add(sp); g.userData.spark = sp; return g;
  }

  // ---------- 매 장면: 움직임 ----------
  function spawnWake(x, z, sc = 1) { if (!wake) return; const i = wake.i = (wake.i + 1) % 40; wake.life[i] = 1; wake.xz[i * 2] = x; wake.xz[i * 2 + 1] = z; wake.sc[i] = sc; }
  function tick(dt, t) {
    const g = G(); if (!g || !A.length || g.E.area !== area) return; const E = g.E, S = g.S, h = E.hero.position;
    const vel = Math.hypot(E.vx || 0, E.vz || 0), loud = E.running || (E.ride && !area.noRide && vel > 0.5), busy = g.depth || E.frozen;
    let nearWild = false;
    for (const en of A) {
      const w = en.w, o = en.obj, u = o.userData;
      if(E.camLook?.subject===en&&E.camLook.locked)continue;
      const ctl = en.id === 'otter' && window.OTTER ? window.OTTER.drive(en, dt, t, h) : 0;
      if (ctl) { en.hidden = ctl === 'away'; o.visible = !en.hidden; if (!en.hidden) o.position.set(en.x, w.y || 0, en.z); continue; }
      const pres = E.camLook?.subject===en || present(en.id, S) || w.st === 'flee' || (en.id==='heron'&&w.st==='fly');
      en.hidden = !pres || !!w.under; o.visible = !en.hidden || (w.st === 'dive' && !w.under);
      if (!pres) continue;
      const d = Math.hypot(h.x - en.x, h.z - en.z);
      // 강변을 지나갈 때 먼 새 때문에 달리기가 풀리지 않게 한다.
      // 경계 거리(수달 9, 다른 동물 7)보다 2.5칸 먼저 감속하고 나갈 때는 1칸의 여유를 둔다.
      const quietRange = S.travelPace === 'classic' ? 16 : (en.id === 'otter' ? 11.5 : 9.5) + (E.sneak ? 1 : 0);
      if (d < quietRange && !en.hidden) nearWild = true;
      if (!busy && !AUTO && !en.hidden) {
        if (en.id === 'otter') {
          // 가만히 있거나 천천히 걷거나 물러나면 안심한다. 소음과 거리의 경고는 겹치지 않는다.
          const approaching = (en.x-h.x)*(E.vx||0) + (en.z-h.z)*(E.vz||0) > 0;
          let rate = 0;
          if (!w.safeTime && w.st !== 'dive' && vel > 1.2 && approaching && d < 9) {
            rate = loud ? .72 : d < 2.6 ? .48 : (w.st === 'look' || w.look > 0) ? .32 : 0;
            if (window.OTTER) rate *= window.OTTER.calm();
          }
          w.alarm = Math.max(0, w.alarm + (rate || -1.1) * dt);
          w.safeTime = Math.max(0,(w.safeTime || 0)-dt);
        } else {
          const up = (loud && d < 7 ? 1.4 : 0) + (d < 2 ? 1.2 : 0);
          w.alarm = Math.max(0, w.alarm + (up || -.25) * dt);
        }
        if (w.alarm >= 1 && w.st !== 'flee' && w.st !== 'dive') startle(en, d);
      }
      ({ otter: otterTick, duck: duckTick, heron: heronTick, raccoon: raccoonTick })[en.id](en, dt, t, d, h);
      if(en.id==='otter'){en.hidden=!!w.under;o.visible=!en.hidden}
      o.position.set(en.x, w.y || 0, en.z);
    }
    // 물살
    if (wake) { let ch = false; for (let i = 0; i < 40; i++) { if (wake.life[i] <= 0) continue; wake.life[i] -= dt * 0.9; const k = Math.max(0, wake.life[i]), s = ((1 - k) * 2.4 + 0.4) * wake.sc[i]; wake.m4.makeScale(k > 0 ? s : 0, 1, k > 0 ? s : 0); wake.m4.setPosition(wake.xz[i * 2], 0.05, wake.xz[i * 2 + 1]); wake.wm.setMatrixAt(i, wake.m4); ch = true; } if (ch) wake.wm.instanceMatrix.needsUpdate = true; wake.wm.material.opacity = 0.55; }
    // 살금살금: 생물 가까이에서는 멀리 눌러도 뛰지 않는다
    E.sneak = nearWild; if (nearWild && !busy && (sneakHint -= dt) < 0 && !S.flags.sneak_tip && S.flags.got_camera) { sneakHint = 999; S.flags.sneak_tip = 1; g.banner('살금살금…', '살짝 밀어 걷고, 두리번거리면 잠깐 멈춰요', 2200); }
    // 발자국 반짝
    E.ents.forEach(en => { if (en.kind === 'track' && en.obj && en.obj.userData.spark) { const sp = en.obj.userData.spark; sp.position.y = 0.45 + Math.sin(t * 3 + en.idx) * 0.1; sp.scale.setScalar(0.8 + Math.sin(t * 6 + en.idx) * 0.3); } });
    tagTick(E);
  }
  function startle(en, d) {
    if(en.id==='heron'&&!['stand','strike'].includes(en.w.st))return;
    const w = en.w, g = G(); w.alarm = 0;
    g.AU.play('wind');
    if (en.id === 'otter') { w.st = 'dive'; w.t = 0; w.flee = true; w.rock = null; if (d < 20) say(en, '첨벙!'); hint('잠깐 숨었어요. 하트는 그대로예요!'); }
    else if (en.id === 'heron') { HERON.lift(en,g.E.hero.position,at); if (d < 20) say(en, '푸드덕!'); }
    else { w.st = 'flee'; w.t = 4; w.fdir = w.dir = (Math.random() < 0.5 ? 1 : -1); if (d < 20) say(en, en.id === 'duck' ? '꽥꽥!' : '휙!'); }
  }
  let hintT = 0; function hint(msg) { const now = performance.now(); if (now < hintT) return; hintT = now + 9000; G().banner(msg, '', 2600); }
  // 강 굽이에서 양쪽 구간의 접선을 섞는다. 꺾이는 지점에서도 옆으로 튀지 않는다.
  function waterline(s,lat){
    const p=at(s),a=at(s-1.5),b=at(s+1.5);
    const len=Math.hypot(b.x-a.x,b.z-a.z)||1,tx=(b.x-a.x)/len,tz=(b.z-a.z)/len;
    return {x:p.x-tz*lat,z:p.z+tx*lat,tx,tz};
  }
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  function nextPlay(w){
    // 한 바퀴 안에 같은 행동을 또 뽑지 않는다. 맨 처음에도 사냥과 돌놀이를 볼 수 있다.
    if(!w.plays?.length){
      const first=Math.random()<.5?'stone':'hunt';
      w.plays=[first,'groom',first==='stone'?'hunt':'stone','dive'];
      if(Math.random()<.5)[w.plays[1],w.plays[2]]=[w.plays[2],w.plays[1]];
    }
    const rock=ROCKS.find(r=>Math.abs(r.s-w.s)<4.8&&(r.s-w.s)*w.dir>0);
    if(rock&&w.lastRock!==rock&&w.lastPlay&&w.lastPlay!=='torock'){
      w.lastRock=w.rock=rock;
      return w.lastPlay='torock';
    }
    return w.lastPlay=w.plays.shift();
  }
  function otterTick(en, dt, t, d, h) {
    const w=en.w,u=en.obj.userData,pose=w.st;
    const lens=G().E.camLook?.subject===en;
    dt=Math.min(dt,.06)*(lens ? .68 : 1);
    t=w.clock=(w.clock||0)+dt;
    if(w.pose!==pose){w.age=0;w.pose=pose}
    w.age+=dt;
    if(pose!=='dive')w.t-=dt;
    if(w.look>0)w.look-=dt;
    const change=(state,time)=>{w.st=state;w.t=time};
    const resume=()=>change('swim',rnd(2.1,4.2));
    const face=(dx,dz)=>{
      const a=Math.atan2(dx,dz)-en.obj.rotation.y;
      en.obj.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*3.7));
    };
    const bob=Math.sin(t*2.2)*.018;
    let level=-.095+bob;
    u.b.rotation.set(-.14,0,0);u.head.rotation.set(-.18,0,0);
    const stroke=(speed,width)=>{
      const [start,end]=reach(w.s);
      if(w.s<=start+.24)w.dir=1;
      else if(w.s>=end-.24)w.dir=-1;
      const target=width*(.69*Math.sin(t*.87)+.31*Math.cos(t*1.49));
      const side=(target-w.lat)*1.4;
      const pace=speed*(.88+.14*Math.sin(t*2.2)+.11*Math.sin(t*4.1));
      w.s+=pace*dt*w.dir;w.lat+=side*dt;
      const p=waterline(w.s,w.lat);
      en.x=p.x;en.z=p.z;
      face(p.tx*w.dir*pace-p.tz*side,p.tz*w.dir*pace+p.tx*side);
      u.b.rotation.z=-.17*w.dir*side;
      w.wake=(w.wake||0)+pace*dt;
      if(w.wake>.54){
        w.wake=0;
        spawnWake(en.x-Math.sin(en.obj.rotation.y)*.48,en.z-Math.cos(en.obj.rotation.y)*.48,.64*speed);
      }
    };
    if(pose==='swim'){
      stroke(1.24,1.25);
      if(w.t<=0){
        const action=nextPlay(w);
        change(action,{hunt:3.6,stone:2.25,groom:3.4,torock:0,dive:0}[action]);
      }
    }else if(pose==='hunt'){
      const lunge=ease(1-w.t/.9);
      stroke(1.02+1.3*lunge,1.7);
      level=-.095-.08*Math.sin(Math.PI*lunge);
      u.head.rotation.y=.26*Math.sin(t*4)*(1-lunge);
      u.head.rotation.x=.09-.36*lunge;
      if(w.t<=0){spawnWake(en.x,en.z,1.16);change('catch',3.2)}
    }else if(pose==='catch'){
      stroke(.62,.68);level=.005+bob;
      u.b.rotation.x=-.31;u.head.rotation.x=.18;
      if(w.t<=0){
        const rock=ROCKS.find(r=>Math.abs(w.s-r.s)<6);
        if(rock){w.lastRock=w.rock=rock;w.forceEat=true;change('torock',0)}
        else resume();
      }
    }else if(pose==='stone'||pose==='carry'){
      const fetch=pose==='stone',lift=fetch?ease((w.age-.72)/1.1):ease(w.t/.82);
      if(!fetch)stroke(.83*lift+.08,.74);
      level=-.14+.22*lift+bob;
      u.b.rotation.x=.05-.53*lift;
      u.head.rotation.x=.26-.12*lift;
      u.head.rotation.y=.19*Math.cos(3*t)*(1-lift);
      if(w.t<=0){
        if(fetch)change('carry',3.9);
        else{spawnWake(en.x,en.z,.78);resume()}
      }
    }else if(pose==='look'||pose==='groom'){
      const groom=pose==='groom';
      face(h.x-en.x,h.z-en.z);
      u.b.rotation.x=groom?-.7:-.4;
      u.head.rotation.x=groom ? .49+.13*Math.sin(t*5):-.12;
      level=(groom ? .065:.042)+bob;
      if(w.t<=0)resume();
    }else if(pose==='torock'){
      const r=w.rock,dx=r.x-en.x,dz=r.z-en.z,L=Math.hypot(dx,dz);
      if(L>.025){
        face(dx,dz);
        const k=Math.min(1,dt*1.36/L);
        en.x+=dx*k;en.z+=dz*k;
        if(Math.random()<dt*2)spawnWake(en.x,en.z,.7);
      }else{
        w.s=r.s;w.lat=r.lat;
        const eat=w.forceEat||Math.random()<.4;
        w.forceEat=false;change(eat?'eat':'roll',eat?rnd(4,6):3.6);
      }
    }else if(pose==='eat'||pose==='roll'||pose==='rock'){
      level=w.rock.top;
      if(pose==='roll'){u.b.rotation.z=1.55*Math.sin(t*2.5);u.b.rotation.x=-.08}
      else{
        face(h.x-en.x,h.z-en.z);u.b.rotation.x=-.96;
        u.head.rotation.x=pose==='eat' ? .65+.12*Math.sin(t*9):.37;
      }
      if(w.t<=0){
        if(pose==='rock'){change('dive',0);w.rock=null}
        else{change('rock',1.8);w.look=w.t}
      }
    }else if(pose==='dive'){
      if(w.t===0){
        w.diveTime=w.flee?2.8:rnd(2.2,3.4);
        const span=w.flee?rnd(3.25,4.75):rnd(3.5,6);
        const to=diveEnd(w,span);
        const p=waterline(w.s,w.lat);
        w.dive={from:w.s,to,lat:w.lat,dx:en.x-p.x,dz:en.z-p.z,y:w.y};
        spawnWake(en.x,en.z,1.45);
      }
      w.t+=dt;
      const a=w.dive,k=ease(w.t/w.diveTime),down=ease(w.t/.78),up=ease(1-(w.diveTime-w.t)/.78);
      w.s=T.MathUtils.lerp(a.from,a.to,k);w.lat=a.lat*(1-k);
      const p=waterline(w.s,w.lat);
      en.x=p.x+a.dx*(1-k);en.z=p.z+a.dz*(1-k);
      face(p.tx*w.dir,p.tz*w.dir);
      w.y=T.MathUtils.lerp(a.y,-.82,down)+.86*up;
      w.under=w.y<-.59;
      u.b.rotation.x=.68*Math.sin(down*Math.PI)-.54*Math.sin(up*Math.PI)-.4*up;
      if(w.t>=w.diveTime){
        if(w.flee)w.safeTime=8;
        w.under=false;w.flee=false;
        change('look',rnd(1.15,1.85));w.look=w.t;spawnWake(en.x,en.z,1.22);
      }
    }
    if(pose!=='dive')w.y+=(level-w.y)*(1-Math.exp(-dt*6.7));
    if(u.eyes&&u.tip)M.otterArt.animate(u,pose,dt,t,w.age,w.t,w.forceEat);
  }
  function blink(u,t,phase) {
    const close=Math.max(0,1-Math.abs((t+phase)%4.37-4.25)/.102);
    for(const eye of u.eyes)eye.scale.y=eye.userData.radius*(1-.93*close);
  }
  function followWater(en,dt,p,turnRate) {
    const w=en.w, a=Math.atan2(p.tx*w.dir,p.tz*w.dir)-en.obj.rotation.y;
    en.obj.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-turnRate*dt));
    en.x=p.x;en.z=p.z;
  }
  function duckTick(en,dt,t) {
    const w=en.w,u=en.obj.userData;
    w.t-=dt;
    const startled=w.st==='flee',dabble=w.st==='dabble';
    const f=1-Math.exp(-dt*4.6);
    w.pace=(w.pace??.6)+((startled?3:dabble?0:.6)-(w.pace??.6))*f;
    w.dip=(w.dip||0)+(+dabble-(w.dip||0))*f;
    const [a,b]=reach(w.s);
    if(w.s<=a+.15)w.dir=1;
    if(w.s>=b-.15)w.dir=-1;
    w.s=T.MathUtils.clamp(w.s+w.dir*w.pace*dt,a,b);
    const offset=w.lat+.36*Math.sin(t*.53+w.s*.41);
    followWater(en,dt,waterline(w.s,offset),4);
    const ph=w.paddle=(w.paddle||0)+dt*(4+w.pace*2.9),dip=ease(w.dip);
    w.y=-.026+.014*Math.sin(t*2+w.s)-.072*dip;
    u.b.rotation.x=1.16*dip+.026*Math.sin(ph-.8);
    u.b.rotation.z=.048*Math.sin(ph*.5)*(1-dip);
    u.head.rotation.x=.12*Math.sin(t*1.71+w.lat)+.31*dip;
    u.head.rotation.y=.43*Math.sin(t*.93+w.lat*2.4)*(1-dip);
    u.feet.forEach((foot,i)=>{foot.rotation.x=.64*Math.sin(ph+Math.PI*i)-.51*dip});
    blink(u,t,w.lat+1);
    w.ripples=(w.ripples||0)+dt*(w.pace+Math.abs(+dabble-w.dip)*2);
    if(w.ripples>.51){
      w.ripples=0;
      spawnWake(en.x-.22*Math.sin(en.obj.rotation.y),en.z-.22*Math.cos(en.obj.rotation.y),.61);
    }
    if(w.t<=0){
      if(w.st==='swim'&&Math.random()<.4) {w.st='dabble';w.t=rnd(1.2,2.2);spawnWake(en.x,en.z,.84)}
      else {w.st='swim';w.t=rnd(3,7);if(!startled&&Math.random()<.3)w.dir*=-1}
    }
  }
  function heronTick(en,dt,t){HERON.tick(en,dt,t,at,WEST,spawnWake)}
  function raccoonTick(en,dt,t) {
    const w=en.w,u=en.obj.userData;
    w.t-=dt;
    const flee=w.st==='flee',sniff=w.st==='sniff';
    const mix=1-Math.exp(-dt*7);
    w.pace=(w.pace??.9)+((flee?3.5:sniff?0:.9)-(w.pace??.9))*mix;
    w.nose=(w.nose||0)+(+sniff-(w.nose||0))*mix;
    w.s+=w.dir*w.pace*dt;
    if(w.s>S1||w.s<S0){w.dir*=-1;w.s=T.MathUtils.clamp(w.s,S0,S1)}
    followWater(en,dt,waterline(w.s,w.lat+Math.sin(w.s*.3)*.92),4.1);
    // 발을 뗀 뒤에만 발목을 올린다. 질주하거나 멈춰도 누적한 보폭을 이어 간다.
    const move=Math.min(1,w.pace/.9),run=Math.max(0,(w.pace-.9)/2.6);
    const phase=w.stride=(w.stride||0)+dt*move*(8.2+run*8.1);
    u.legs.forEach((leg,i)=>{
      const a=phase+((i===1||i===2)?Math.PI:0)+(i>1?.29:0);
      leg.rotation.x=move*(.44+.26*run)*Math.sin(a);
      leg.position.y=.25+move*.046*Math.max(0,Math.cos(a));
    });
    u.b.position.y=move*.013*Math.cos(phase*2)-.018*w.nose;
    u.b.rotation.z=.04*move*Math.sin(phase);
    u.head.position.y=.436-.165*w.nose-.018*move*Math.sin(2*phase-.4);
    u.head.rotation.x=.64*w.nose+.072*Math.sin(t*9.6)*w.nose;
    u.head.rotation.y=.186*Math.sin(t*1.85)+.17*w.nose*Math.sin(t*4.8);
    u.tail.rotation.y=.24*Math.sin(t*3.2)+.16*Math.sin(phase-.32)*move;
    u.tail.rotation.x=.15*run+.08*Math.sin(phase)*move;
    u.ears.forEach((ear,i)=>ear.rotation.z=(i?1:-1)*(-.31-.22*run+.15*Math.sin(phase*.5+i)));
    blink(u,t,.4);
    if(w.t<=0){
      if(w.st==='walk'&&Math.random()<.5){w.st='sniff';w.t=rnd(1.5,3)}
      else{w.st='walk';w.t=rnd(3,6);if(!flee&&Math.random()<.35)w.dir*=-1}
    }
  }

  // ---------- 머리 위 표시: 두리번(👀)과 놀람 정도 ----------
  function tagTick(E) {
    if (typeof document === 'undefined') return;
    const ot = A.find(a => a.id === 'otter'); const g = G();
    const show = E.area===area && ot && !ot.hidden && ot.obj.visible && Math.hypot(E.hero.position.x - ot.x, E.hero.position.z - ot.z) < 18 && !g.depth && !E.camLook;
    if (!show) { if (tagEl) tagEl.hidden = true; return; }
    if (!tagEl) {
      tagEl = document.createElement('div'); tagEl.className = 'wtag';
      tagEl.innerHTML = '<button type="button" class="we" aria-label="수달이 만나기" disabled></button><i><b></b></i>';
      const button=tagEl.querySelector('.we');
      button.onclick=()=>{
        // 옆의 오리가 행동 버튼에 잡혀도 하트를 누르면 수달이를 선택한다.
        const g=G(),en=A.find(a=>a.id==='otter'),h=g.E.hero.position;
        if(!en || en.hidden || g.depth || g.E.frozen || !document.getElementById('ov').hidden)return;
        if(Math.hypot(h.x-en.x,h.z-en.z)<=en.r)g.interact(en);
      };
      button.onkeydown=e=>e.stopPropagation();
      document.body.appendChild(tagEl);
    }
    const p = window.ENGINE.toScreen(ot.obj, 1.6); if (!p) { tagEl.hidden = true; return; }
    const w = ot.w, looking = w.st === 'look' || w.look > 0;
    // 숨쉬기와 작은 물결로 버튼이 손끝에서 떨리지 않게 한다.
    if(tagEl.hidden || !tagEl.anchor || Math.hypot(p.x-tagEl.anchor.x,p.y-tagEl.anchor.y)>3){
      tagEl.anchor={x:p.x,y:p.y};
      tagEl.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -100%)`;
    }
    tagEl.hidden = false;
    const activity = w.alarm>.45?'잠깐 멈춰요':w.safeTime>0?'안심했어요':looking ? '두리번' : w.st === 'eat' ? '냠냠' : w.st === 'roll' ? '데굴데굴' : w.st === 'hunt' ? '물고기 사냥' : w.st==='carry'?'돌 옮기기':'';
    const button=tagEl.querySelector('.we');
    button.disabled=E.frozen || Math.hypot(E.hero.position.x-ot.x,E.hero.position.z-ot.z)>ot.r;
    const label=[window.OTTER?.hearts() || '수달이',activity].filter(Boolean).join('  ');
    if(button.textContent!==label)button.textContent=label;
    tagEl.classList.toggle('look', w.alarm>.45); const b = tagEl.querySelector('b'); b.style.width = Math.round(Math.min(1, w.alarm) * 100) + '%'; tagEl.querySelector('i').style.opacity = w.alarm > 0.05 ? 1 : 0;
  }
  function say(en, text) { const fam = window.FAM; if (fam && fam.barkAt) fam.barkAt(en, text); }

  // ---------- 살펴보기 · 사진 찍기 ----------
  async function interactAnimal(en) {
    const g = G(), S = g.S, info = WILD[en.id], w = ensure();
    if (!w.seen[en.id]) { w.seen[en.id] = 1; g.save(); }
    if (en.id === 'otter' && window.OTTER && (!AUTO || S.flags.otter_done)) return window.OTTER.menu(en);
    if (!S.flags.got_camera) {
      const c = info.name.charCodeAt(info.name.length - 1), bat = c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0;
      const sc = [['focus', en.x, en.z], ['narr', `${info.name}${bat ? '이에요' : '예요'}! ${info.desc}`]];
      if (!S.flags.otter_meet) sc.push(['narr', '관평천 하천 지킴이 선생님께 관찰 카메라를 빌리면 사진을 찍을 수 있어요.']);
      sc.push(['focus']); await g.run(sc); return;
    }
    return photo(en);
  }
  function shotOf(en) {
    const E = window.ENGINE, p = E.toScreen(en.obj, 0.5); if (!p || en.hidden || !en.obj.visible) return 0;
    const cx = innerWidth / 2, cy = innerHeight / 2, d = Math.hypot(p.x - cx, p.y - cy) / Math.min(innerWidth, innerHeight);
    if (p.x < 0 || p.y < 0 || p.x > innerWidth || p.y > innerHeight) return 0;
    return d < 0.1 ? 3 : d < 0.22 ? 2 : 1;
  }
  const SPECIAL = {
    swim:'물살을 가르며 헤엄치는', hunt:'물고기를 쫓는', catch:'물고기를 문', torock:'바위로 헤엄치는',
    stone:'조약돌을 고르는', carry:'조약돌을 옮기는', groom:'앞발로 털을 고르는', dive:'물속으로 뛰어드는',
    walk:'종종걸음으로 따라오는', sit:'곁에서 쉬는', land:'물가에 내려앉는',
    eat: '물고기를 먹는', roll: '데굴데굴 구르는', rock: '바위 위에서 두리번거리는', look: '고개를 쏙 내민', dabble: '물구나무 서서 먹이를 찾는', strike: '물고기를 콕 잡는', sniff: '킁킁 냄새 맡는', fly: '날아오르는' };
  // 다리, 지형, 다른 캐릭터가 렌즈 앞을 가리지 않도록 촬영 순간에는 같은 수달을 물가 장면에 담는다.
  function riverLens(en,look){
    const image=window.PLAY?.pond;
    if(!image?.naturalWidth)return;
    const scene=new T.Scene(),parent=en.obj.parent;
    const sun=new T.DirectionalLight(0xffe8cd,1.2);
    sun.position.set(-2,5,3);
    scene.add(new T.HemisphereLight(0xfff8ed,0x83cacb,1.49),sun);
    const map=new T.Texture(image);map.needsUpdate=true;
    const t={value:0},dusk={value:0};
    const water=new T.ShaderMaterial({
      uniforms:{river:{value:map},t,dusk},side:T.DoubleSide,
      vertexShader:`varying vec2 plane;varying vec4 clip;
        void main(){plane=position.xy;clip=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=clip;}`,
      fragmentShader:`uniform sampler2D river;uniform float t,dusk;varying vec2 plane;varying vec4 clip;
        void main(){
          vec2 uv=clip.xy/clip.w*.5+.5;
          float r=length(plane);
          float pulse=sin(27.*r-4.*t),foam=smoothstep(.88,1.,pulse)*(1.-smoothstep(.4,1.12,r));
          float waves=sin(104.*uv.y+2.5*t+sin(34.*uv.x-t));
          uv.y=.06+uv.y*.62+.003*waves+.011*pulse*exp(-r*2.);
          vec3 c=texture2D(river,uv).rgb*mix(vec3(1.),vec3(.29,.46,.71),dusk);
          c*=.61+.39*smoothstep(.2,.73,r);
          gl_FragColor=vec4(c+vec3(.52,.9,1.)*(foam*.49+.023*waves),1.);
        }`
    });
    const plane=new T.Mesh(new T.PlaneGeometry(70,70),water);
    plane.rotation.x=-Math.PI/2;
    const rock=M.ROCK(.59,'#867762');rock.scale.set(1.25,.55,1.18);
    scene.add(plane,rock,en.obj);look.scene=scene;
    look.tick=now=>{
      t.value=now;dusk.value=window.SKY?.night()||0;
      plane.position.set(en.x,-.015,en.z);
      const b=en.w.rock;
      rock.visible=!!b;
      if(b)rock.position.set(b.x,.012,b.z);
    };
    look.restore=()=>{
      parent.add(en.obj);map.dispose();plane.geometry.dispose();water.dispose();
    };
  }
  async function photo(en) {
    const g = G(), E = g.E, S = g.S, info = WILD[en.id], AU = g.AU;
    if (AUTO) return autoPhoto(en);
    E.frozen = true; E.target = null; E.vx = E.vz = 0; E.hero.visible = false;
    let film = 3, done = false, best = null; const hp = E.hero.position;
    const dx = en.x - hp.x, dz = en.z - hp.z, dl = Math.hypot(dx, dz) || 1;
    const visible=E.party.map(m=>m.visible);
    E.party.forEach(m=>m.visible=false);
    const otter=en.id==='otter',offset=otter?Math.min(3.9,Math.max(2.8,dl-.65)):dl-.6;
    const ux=dx/dl,uz=dx||dz?dz/dl:-1;
    const look={subject:en,from:[en.x-ux*offset,otter?1.92:2.1,en.z-uz*offset],at:[en.x,.3,en.z],fov:26};
    if(otter)riverLens(en,look);
    E.camLook=look;document.body.classList.add('takingPhoto');
    const vf = document.createElement('div'); vf.className = 'vfind';
    vf.innerHTML = `<div class="vfc tl"></div><div class="vfc tr"></div><div class="vfc bl"></div><div class="vfc br"></div><div class="vfret"></div><div class="vftop">${esc(info.name)} 관찰 · 남은 사진 <b id="vfN">3</b>장</div><div class="vfhint" id="vfH">가운데 동그라미에 들어왔을 때 찰칵!</div><div class="vfbar"><button class="btn" type="button" id="vfX">그만</button><button class="btn" type="button" aria-pressed="false" id="vfZoom">확대</button><button class="btn red vfshot" type="button" id="vfS">찰칵!</button></div><div class="vfflash"></div>`;
    document.body.appendChild(vf);
    const zoom=vf.querySelector('#vfZoom');
    let close=false,angle=en.obj.rotation.y+.87,time=0;
    const pose=()=>otter?en.obj.userData.pose||en.w.st:en.w.st;
    const hint=vf.querySelector('#vfH'),shutter=vf.querySelector('#vfS');
    let hintUntil=0;
    zoom.onclick=()=>{
      close=!close;zoom.textContent=close?'원래 크기':'확대';
      zoom.setAttribute('aria-pressed',String(close));AU.play('click');
    };
    // 동물이 움직인 프레임 안에서 렌즈도 갱신한다. 별도 RAF를 쓰면 이전 위치가 한 장씩 섞인다.
    look.follow=dt=>{
      if(done||look.locked)return;
      time+=dt;
      const t=time,blend=1-Math.exp(-dt*6.8),action=pose();
      look.tick?.(t);
      if(otter){
        const turn=en.obj.rotation.y+.87-angle;
        angle+=Math.max(-.66*dt,Math.min(.66*dt,Math.atan2(Math.sin(turn),Math.cos(turn))*blend));
        const lead=action==='hunt'?.36:action==='catch'||action==='carry'?.16:.045;
        const high=['groom','eat','rock','sit'].includes(action);
        const ty=Math.max(0,en.w.y||0)+(high?.55:action==='look'||action==='carry'?.38:.255);
        const track=1-Math.exp(-dt*11);
        look.at[0]+=(en.x+lead*Math.sin(en.obj.rotation.y)-look.at[0])*track;
        look.at[2]+=(en.z+lead*Math.cos(en.obj.rotation.y)-look.at[2])*track;
        look.at[1]+=(ty-look.at[1])*blend;
        const range=offset*Math.max(1,.94/window.ENGINE.cam.aspect);
        look.from[0]=look.at[0]+Math.sin(angle)*range;
        look.from[2]=look.at[2]+Math.cos(angle)*range;
        look.from[1]=look.at[1]+range*.49;
        shutter.disabled=!!en.hidden;
        if(t>hintUntil){
          const title=en.hidden?'잠수 중이에요. 물결을 살펴봐요':(SPECIAL[action]||'물가에서 노는')+' 수달이';
          if(hint.textContent!==title)hint.textContent=title;
        }
      }else{
        const ty=Math.max(0,en.w.y||0)+(en.id==='heron'?1.03:en.obj.userData.h*.5);
        look.at[0]+=(en.x+Math.sin(t*1.3)*.29-look.at[0])*blend;
        look.at[2]+=(en.z+Math.cos(t*1.1)*.29-look.at[2])*blend;
        look.at[1]+=(ty+.044*Math.sin(t*1.7)-look.at[1])*blend;
      }
      look.fov+=((close?19:26)-look.fov)*blend;
    };
    look.follow(.016);
    const H = vf.querySelector('#vfH'), N = vf.querySelector('#vfN');
    const finish = () => new Promise(res => {
      vf.querySelector('#vfX').onclick = () => { AU.play('click'); res(); };
      vf.querySelector('#vfS').onclick = () => {
        if (film<=0||look.locked||shutter.disabled)return;
        film--; N.textContent=film;hintUntil=time+1.6;
        const q = shotOf(en), sp = q>=2 ? (otter&&pose()==='dive'&&en.w.t>en.w.diveTime/2?'물 위로 떠오르는':SPECIAL[pose()]) : null;
        AU.play('click'); setTimeout(() => AU.play('buff'), 80);
        const fl = vf.querySelector('.vfflash'); fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on');
        const img = q ? capture() : null; const stars = q ? Math.min(3, q + (sp ? 1 : 0)) : 0;
        if (q && (!best || stars > best.stars)) best = { id: en.id, stars, special: sp, img };
        H.textContent = !q ? '앗, 놓쳤어요! 다시 맞춰 봐요.' : stars >= 3 ? (sp ? `✨ ${sp} 순간! 최고의 사진!` : '★★★ 딱 가운데! 멋진 사진!') : stars === 2 ? '★★ 좋아요! 조금 더 가운데로!' : '★ 찍혔지만 가장자리예요.';
        if (film<=0||stars>=3){
          look.locked=true;zoom.disabled=shutter.disabled=true;setTimeout(res,840);
        }
      };
    });
    try{await finish()}finally{
      document.body.classList.remove('takingPhoto');look.restore?.();
      done=true;vf.remove();E.camLook=null;E.frozen=false;E.hero.visible=true;
      E.party.forEach((m,i)=>m.visible=visible[i]??true);
    }
    if (best) await keepPhoto(best);
  }
  function capture() {
    try {
      const E = window.ENGINE; E.drawActors(E.E.camLook?.scene||E.E.scene,E.cam);
      const src=E.R.domElement,cw=src.width,ch=src.height,w=480,h=300;
      const k=Math.min(cw/w,ch/h)*(E.E.camLook?.fov<22?.99:.89);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
      c.drawImage(src, cw / 2 - w * k / 2, ch / 2 - h * k / 2, w * k, h * k, 0, 0, w, h);
      // 세 칸에 16장씩 채워도 저장 공간을 지나치게 차지하지 않도록 압축한다.
      const jpg=cv.toDataURL('image/jpeg',.81);
      if(jpg.length<=44000)return jpg;
      const thumb=document.createElement('canvas');thumb.width=352;thumb.height=220;
      thumb.getContext('2d').drawImage(cv,0,0,352,220);
      return thumb.toDataURL('image/jpeg',.71);
    } catch (e) { return null; }
  }
  async function keepPhoto(p) {
    const g = G(), S = g.S, w = ensure(), info = WILD[p.id];
    const ph = { id: p.id, stars: p.stars, special: p.special || null, img: p.img, day: S.day || 1, time: Math.round(S.time || 0) };
    w.photos.push(ph);
    while (w.photos.length > PHOTO_MAX) { const keep = new Set(Object.keys(WILD).map(id => bestOf(id)).filter(Boolean)); const i = w.photos.findIndex(x => !keep.has(x)); w.photos.splice(i < 0 ? 0 : i, 1); }
    const first = !S.flags['photo_' + p.id]; S.flags['photo_' + p.id] = 1;
    if (p.id === 'otter') { S.flags.otter_photo = 1; if (window.OTTER) window.OTTER.onPhoto(p); }
    g.save(); g.notify && g.notify('hBag');
    await g.ask(`<div class="polaroid big">${p.img ? `<img src="${p.img}" alt="">` : ''}<b>${esc(p.special ? p.special + ' ' + info.name : info.name)}</b><span class="pst">${'★'.repeat(p.stars)}${'☆'.repeat(3 - p.stars)}</span></div><p>${first ? `처음 찍은 <b>${esc(info.name)}</b> 사진이에요! 관찰 사진첩에 넣었어요.` : '관찰 사진첩에 넣었어요.'}</p>`, [{ t: '좋아요!', v: 1, c: 'red' }]);
    if (p.id === 'otter' && first) await g.run([['narr', '하천 지킴이 선생님께 보여 드리러 가요!']]);
    g.updateQuest();
  }
  // 촬영 순서대로 저장된 목록에서 동점이면 최신 사진을 액자에 건다.
  function bestPhoto(rows,id,imageOnly=false){
    let best=null;
    for(const shot of rows||[]){
      if(shot.id!==id||(imageOnly&&!shot.img))continue;
      if(!best||shot.stars>=best.stars)best=shot;
    }
    return best;
  }
  function bestOf(id){return bestPhoto(ensure().photos,id)}

  function autoPhoto(en) { return keepPhoto({ id: en.id, stars: 3, special: null, img: null }); }

  async function interactTrack(en) {
    const g = G(), S = g.S, w = ensure();
    if (!w.tracks.includes(en.idx)) w.tracks.push(en.idx);
    g.AU.play('learn'); window.ENGINE.removeEnt && window.ENGINE.removeEnt(en); if (en.obj && en.obj.parent) en.obj.parent.remove(en.obj);
    const n = w.tracks.length;
    await g.run([['narr', n === 1 ? '진흙에 발자국이 찍혀 있어요. 발가락이 다섯 개, 사이에 물갈퀴 자국도 있어요!' : n === 2 ? '또 발자국! 물가로 이어져 있어요.' : '세 번째 발자국! 물속으로 쏙 들어갔나 봐요.'], ['narr', `수달 발자국 ${n}/3`]]);
    if (n >= 3) { S.flags.otter_tracks = 1; g.save(); await g.run([['narr', '지킴이 선생님 말씀이 떠올랐어요. “수달은 해 질 녘이나 새벽, 밤에 나온단다.”'], ['narr', '수변공원 벤치에 앉아 해 질 녘까지 기다려 봐도 좋겠어요.']]); }
    g.updateQuest();
  }

  // ---------- 관찰 사진첩 ----------
  function openAlbum() {
    const g = G(), w = ensure();
    const species = Object.entries(WILD).map(([id, v]) => { const b = bestOf(id), seen = w.seen[id] || b; return `<div class="aspc ${b ? '' : 'unk'}"><div class="aimg">${b && b.img ? `<img src="${b.img}" alt="">` : `<span>${seen ? '📷' : '?'}</span>`}</div><b>${seen ? esc(v.name) : '???'}</b><small>${seen ? esc(v.when) : '어디에 있을까?'}${b ? ' · ' + '★'.repeat(b.stars) : ''}</small>${seen ? `<p>${esc(v.desc)}</p>` : ''}</div>`; }).join('');
    const list = w.photos.slice().reverse().map(p => `<div class="polaroid">${p.img ? `<img src="${p.img}" alt="">` : '<span class="noimg">📷</span>'}<b>${esc(p.special ? p.special + ' ' + WILD[p.id].name : WILD[p.id].name)}</b><span class="pst">${'★'.repeat(p.stars)}</span><small>${p.day}일째 ${window.FAM ? '' : ''}</small></div>`).join('');
    const m = g.modal(`<div class="mcard album" role="dialog" aria-label="관찰 사진첩" style="width:min(820px,calc(100vw - 24px))"><button class="btn sm mclose" type="button" data-x>닫기</button><h2>관찰 사진첩 <small>${Object.keys(WILD).filter(id => bestOf(id)).length}/${Object.keys(WILD).length}</small></h2><p class="note">관평천 생물은 잡지 않고 사진으로 남겨요. 생물이 두리번거릴 땐 멈추고, 뛰지 않고 살금살금!</p><div class="aspcs">${species}</div>${list ? `<h3>찍은 사진</h3><div class="plist">${list}</div>` : ''}</div>`);
    if(list){
      const album=m.querySelector('.album');
      SideHanja.line(album,bestOf('otter')?'水':'光',album.querySelector('.aspcs'));
    }
    m.querySelector('[data-x]').onclick = () => { g.AU.play('click'); g.closeModal(m); };
  }

  // ---------- 집에 거는 수달 사진 액자 ----------
  const P = {};
  P.photoframe = (o = {}) => {
    const g = new T.Group(); put(g, M.SBOX ? M.SBOX(1.2, 0.9, 0.06, '#7a5a3a') : BOX(1.2, 0.9, 0.06, '#7a5a3a'), [0, 1.05, 0.17]);
    const m = new T.Mesh(new T.PlaneGeometry(1.04, 0.72), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 })); m.position.set(0, 1.05, 0.205); g.add(m);
    if (o.src) new T.TextureLoader().load(o.src, tx => { tx.encoding = T.sRGBEncoding; m.material.map = tx; m.material.needsUpdate = true; });
    else m.material.color.set('#e8dcc0');
    g.userData.walk = true; return g;
  };

  // ---------- 하천 지킴이 이야기 ----------
  const SC = {
    ranger_meet: [['focus', 81, -24], ['say', 'ranger', '안녕! 나는 관평천을 지키는 하천 지킴이란다.'], ['say', 'ranger', '요즘 이 냇가에 아주 귀한 손님이 찾아와. 바로 수달이야!'], ['say', 'ranger', '수달은 천연기념물이라 잡으면 안 되고, 멀리서 조용히 지켜봐야 해.'], ['say', 'ranger', '이 관찰 카메라를 빌려줄게. 먼저 물가 진흙에서 수달 발자국을 찾아보렴. 반짝이는 곳을 잘 봐!'], ['flag', 'otter_meet'], ['flag', 'got_camera'], ['life', 'gotItem', '관찰 카메라를'], ['refresh'], ['focus']],
    ranger_tracks: [['say', 'ranger', '발자국은 물가 진흙에 찍혀 있단다. 반짝이는 곳 세 군데를 찾아보렴.']],
    ranger_wait: [['say', 'ranger', '수달은 해 질 녘이나 새벽, 밤에 나온단다.'], ['say', 'ranger', '수달이 두리번거리면 얼음! 하고 멈추렴. 고개를 돌리면 그때 살금살금 다가가는 거야.'], ['say', 'ranger', '뛰거나 자전거로 달려가면 놀라서 숨어 버려. 수변공원 벤치에서 기다려도 좋아.']],
    ranger_photo: [['say', 'ranger', '우와! 정말 수달이구나! 사진이 아주 잘 나왔네.', 'happy'], ['say', 'ranger', '수달의 ‘수’는 물 수(水) 자란다. 물에서 사는 동물이라 그런 이름이 붙었지.'], ['say', 'ranger', '이 사진은 액자에 넣어 줄게. 집에 걸어 두렴! 너는 이제 어엿한 관평천 지킴이야.'], ['flag', 'otter_done'], ['life', 'coins', 10], ['life', 'gotItem', '수달 사진 액자를']],
    ranger_after: [['say', 'ranger', '{wildline}']]
  };
  const lines = { wildline: ['왜가리는 한 다리로 서서 쉬기도 한단다.', '흰뺨검둥오리는 일 년 내내 관평천에 살아.', '밤에는 너구리도 물가에 나와. 쓰레기는 꼭 쓰레기통에 버리렴!', '반딧불이는 물이 맑은 곳에만 산단다. 밤에 공원에 가 보렴.', '비가 오면 물고기가 잘 문대. 수달도 신이 나지!', '생물 사진을 다 모으면 진짜 관찰 박사야!'] };
  const quests = [{ id: 'otter', title: '관평천의 수달', giver: '하천 지킴이', req: 'p_done', steps: [
    { t: '관평천 하천 지킴이 선생님을 만나자', done: 'otter_meet', at: { gp: [81, -24] } },
    { t: '물가에서 수달 발자국 3개를 찾자', done: 'otter_tracks', at: { gp: [at(S0 + (S1 - S0) * 0.25, 0).x, at(S0 + (S1 - S0) * 0.25, 0).z] } },
    { t: '해 질 녘·새벽·밤에 수달 사진을 찍자 (두리번거릴 땐 멈추기!)', done: 'otter_photo', at: { gp: [atBank.x, atBank.z] } },
    { t: '지킴이 선생님께 사진을 보여 드리자', done: 'otter_done', at: { gp: [81, -24] } }] }];

  window.ENT_FN = Object.assign(window.ENT_FN || {}, { animal: interactAnimal, track: interactTrack });
  window.ENT_LABEL = Object.assign(window.ENT_LABEL || {}, { animal: en => en.id==='otter' && window.OTTER ? '수달이 만나기' : `${WILD[en.id].name} ${G().S.flags.got_camera ? '사진 찍기' : '살펴보기'}`, track: () => '발자국 살펴보기' });

  function hook() { const E = window.ENGINE && window.ENGINE.E; if (!E || !E.ticks) return; if (!E.ticks.includes(tick)) E.ticks.push(tick); if (!E.sceneHooks.includes(onScene)) E.sceneHooks.push(onScene); }
  hook(); setInterval(hook, 1000);
  window.WILD = { openAlbum, present, WILD, bestOf, bestPhoto, list: () => A, startle, photo, otterModel, at, sOf, surfaceS, spawnWake, rocks: () => ROCKS, range: () => [S0, S1], WEST };

  window.GAME_PACKS = window.GAME_PACKS || [];
  window.GAME_PACKS.push({
    id: 'wild', version: 1, scripts: SC, lines, quests, props: P,
    names: { ranger: ['하천 지킴이 선생님'] },
    extend: {
      gp: { npcs: [{ id: 'ranger', model: 'ranger', x: 81, z: -24, rot: 1.2, req: 'p_done', talk: [{ req: '!otter_meet', s: 'ranger_meet' }, { req: '!otter_tracks', s: 'ranger_tracks' }, { req: '!otter_photo', s: 'ranger_wait' }, { req: '!otter_done', s: 'ranger_photo' }, { s: 'ranger_after' }] }] },
      home: { props: S => { const b = S.flags.otter_done && bestPhoto(S.wild?.photos,'otter',true); return S.flags.otter_done ? [['photoframe', -9.6, -2.85, 0, { src: b && b.img }]] : []; } }
    }
  });
})();
