/* 한자 마법 대모험 2 — 3D 캐릭터 모델 (three.js 기본 도형으로 조립) */
(function () {
  const T = THREE;
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  const matCache = new Map(), geoCache = new Map();
  function mat(c, o) {
    const key = c + (o ? JSON.stringify(o) : '');
    if (!matCache.has(key)) matCache.set(key, new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6, metalness: 0 }, o || {})));
    return matCache.get(key);
  }
  const geo = (k, f) => { if (!geoCache.has(k)) geoCache.set(k, f()); return geoCache.get(k); };
  function mesh(g, m) { const x = new T.Mesh(g, m); x.castShadow = true; return x; }
  function put(parent, m, p, s, r) {
    if (p) m.position.set(p[0], p[1], p[2]);
    if (s !== undefined) { if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(s[0], s[1], s[2]); }
    if (r) m.rotation.set(r[0], r[1], r[2]);
    parent.add(m); return m;
  }
  // 기본 도형
  const SPH = (r, c, o) => mesh(geo('s' + r, () => new T.SphereGeometry(r, 28, 20)), mat(c, o));
  const CAP = (r, h, c, o) => mesh(geo('c' + r + '_' + h, () => new T.CapsuleGeometry(r, h, 8, 16)), mat(c, o));
  const CYL = (rt, rb, h, c, o, seg = 24) => mesh(geo('y' + rt + '_' + rb + '_' + h + '_' + seg, () => new T.CylinderGeometry(rt, rb, h, seg)), mat(c, o));
  const CONE = (r, h, c, o, seg = 20) => mesh(geo('k' + r + '_' + h + '_' + seg, () => new T.ConeGeometry(r, h, seg)), mat(c, o));
  // 모서리를 둥글린 상자: 딱딱한 각 대신 부드러운 빛이 맺힌다
  function roundBoxGeo(w, h, d) {
    const r = Math.min(w, h, d) * 0.22, rr = Math.min(r, 0.32);
    if (rr < 0.012) return new T.BoxGeometry(w, h, d);
    const seg = rr > 0.12 ? 5 : 3, g0 = new T.BoxGeometry(1, 1, 1, seg, seg, seg), g = g0.toNonIndexed(); g0.dispose();
    const pos = g.attributes.position, nor = g.attributes.normal, half = 0.5 / seg, bx = w / 2 - rr, by = h / 2 - rr, bz = d / 2 - rr, n = new T.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      n.set(x - Math.sign(x) * half, y - Math.sign(y) * half, z - Math.sign(z) * half).normalize();
      pos.setXYZ(i, bx * Math.sign(x) + n.x * rr, by * Math.sign(y) + n.y * rr, bz * Math.sign(z) + n.z * rr); nor.setXYZ(i, n.x, n.y, n.z);
    }
    return g;
  }
  const BOX = (w, h, d, c, o) => mesh(geo('rb' + w + '_' + h + '_' + d, () => roundBoxGeo(w, h, d)), mat(c, o));
  const SBOX = (w, h, d, c, o) => mesh(geo('b' + w + '_' + h + '_' + d, () => new T.BoxGeometry(w, h, d)), mat(c, o));
  // 발밑의 부드러운 그림자 (그림자를 끈 낮은 그래픽에서도 땅에 붙어 보이게)
  let blobTex = null;
  function blobShadow(r) {
    if (!blobTex) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); const gr = c.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(23,16,30,.73)'); gr.addColorStop(.28, 'rgba(29,21,43,.51)'); gr.addColorStop(.67, 'rgba(34,30,54,.21)'); gr.addColorStop(1, 'rgba(20,16,30,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); blobTex = new T.CanvasTexture(cv); }
    const m = new T.Mesh(geo('blobp', () => new T.PlaneGeometry(1, 1)), new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.04; m.scale.set(r * 2, r * 2, 1); m.renderOrder = 1; m.userData.blob = 1; return m;
  }
  const TOR = (r, t, c, arc = Math.PI * 2, o) => mesh(geo('t' + r + '_' + t + '_' + arc, () => new T.TorusGeometry(r, t, 10, 28, arc)), mat(c, o));
  const ROCK = (r, c, o) => mesh(geo('r' + r, () => new T.DodecahedronGeometry(r, 0)), mat(c, Object.assign({ flatShading: true, roughness: 0.9 }, o || {})));
  const CAPSPH = (r, frac, c, o) => mesh(geo('h' + r + '_' + frac, () => new T.SphereGeometry(r, 28, 16, 0, Math.PI * 2, 0, Math.PI * frac)), mat(c, o));
  function LATHE(key, pts, c, o) { return mesh(geo('l' + key, () => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), 28)), mat(c, o)); }
  function TUBE(key, pts, r, c, o) { return mesh(geo('u' + key, () => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V3(...p))), 48, r, 12, false)), mat(c, o)); }
  const GLOW = (c, i = 1.2) => ({ emissive: c, emissiveIntensity: i });
  const INK = '#15131d';

  // 글씨가 들어간 텍스처
  const texCache = new Map();
  function textTex(text, o = {}) {
    const key = text + JSON.stringify(o);
    if (texCache.has(key)) return texCache.get(key);
    const w = o.w || 256, h = o.h || 256, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d');
    if (o.bg) { c.fillStyle = o.bg; c.fillRect(0, 0, w, h); }
    c.fillStyle = o.color || '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `${o.weight || 900} ${o.size || 180}px ${o.font || "'Noto Serif KR', serif"}`;
    if (o.stroke) { c.lineWidth = o.stroke; c.strokeStyle = o.strokeColor || '#000'; c.strokeText(text, w / 2, h / 2 + (o.dy || 0)); }
    c.fillText(text, w / 2, h / 2 + (o.dy || 0));
    const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    texCache.set(key, t); return t;
  }

  // ---------- 얼굴 ----------
  // head: {x,y,z,r} 머리 중심과 반지름. 얼굴 부품을 머리 표면에 붙인다.
  function onHead(m, hd, dx, dy, lift = 0) {
    const zz = Math.sqrt(Math.max(0.0001, hd.r * hd.r - dx * dx - dy * dy));
    const n = V3(dx, dy, zz).normalize();
    m.position.set(hd.x + n.x * (hd.r + lift), hd.y + n.y * (hd.r + lift), hd.z + n.z * (hd.r + lift));
    m.quaternion.setFromUnitVectors(V3(0, 0, 1), n);
    return m;
  }
  function face(parent, hd, o = {}) {
    const sp = o.sp ?? hd.r * 0.36, er = o.er ?? hd.r * 0.15, ey = o.ey ?? -hd.r * 0.05;
    const light = !!o.light, eyeCol = light ? '#ffffff' : '#1e1418';
    const F = { eyes: [], brows: [], er, light };
    const g = new T.Group(); parent.add(g); F.g = g;
    [-1, 1].forEach(s => {
      const e = new T.Group(); onHead(e, hd, s * sp, ey, -er * 0.2); g.add(e);
      const ball = put(e, SPH(er, eyeCol, { roughness: 0.25 }), [0, 0, 0], [0.8, 1, 0.5]);
      if (light) put(e, SPH(er * 0.55, '#120e16', { roughness: 0.2 }), [0, -er * 0.12, er * 0.35], [1, 1, 0.5]);
      const hl = put(e, SPH(er * 0.32, '#ffffff', { roughness: 0.1, emissive: '#ffffff', emissiveIntensity: 0.4 }), [-er * 0.25, er * 0.35, er * 0.42], [1, 1, 0.4]);
      F.eyes.push({ e, ball, hl });
      const b = new T.Group(); onHead(b, hd, s * sp, ey + er * 2.1, 0); g.add(b);
      put(b, BOX(er * 2.4, er * 0.5, er * 0.5, o.brow || (light ? '#ffffff' : '#2b1d16')), [0, 0, 0]);
      b.visible = false; b.userData.s = s; F.brows.push(b);
      if (o.blush !== false) { const bl = new T.Group(); onHead(bl, hd, s * (sp + er * 1.3), ey - er * 1.9, -er * 0.1); g.add(bl); put(bl, SPH(er * 0.9, '#ff8a9a', { transparent: true, opacity: 0.55, roughness: 0.9 }), [0, 0, 0], [1.1, 0.6, 0.25]); }
    });
    // 입: 웃음(∪), 찡그림(∩), 벌린 입(o)
    const mo = new T.Group(); onHead(mo, hd, 0, ey - er * 2.6, 0); g.add(mo); F.mouth = mo;
    const mc = o.mouthCol || (light ? '#ffffff' : '#2b1d16');
    F.smile = put(mo, TOR(er * 0.9, er * 0.2, mc, Math.PI), [0, er * 0.4, 0], 1, [0, 0, Math.PI]);
    F.frown = put(mo, TOR(er * 0.8, er * 0.2, mc, Math.PI), [0, -er * 0.5, 0], 1, [0, 0, 0]);
    F.open = put(mo, SPH(er * 0.7, '#a8323e'), [0, 0, 0], [1, 1.1, 0.4]);
    F.frown.visible = false; F.open.visible = false;
    if (o.grin) F.smile.scale.set(1.6, 1.6, 1);
    F.base = o.mood || 'normal';
    return F;
  }
  function setMood(m, mood) {
    const F = m.userData.face; if (!F) return;
    mood = mood || F.base || 'normal';
    if (m.userData.mood === mood) return; m.userData.mood = mood;
    const er = F.er;
    F.eyes.forEach(({ ball, hl }) => { ball.scale.set(0.8, 1, 0.5); hl.visible = true; hl.scale.y=1; ball.rotation.z = 0; ball.userData.sy = undefined; });
    F.brows.forEach(b => { b.visible = !!F.keepBrows; b.children[0].rotation.z = 0; });
    F.smile.visible = true; F.frown.visible = false; F.open.visible = false; F.smile.scale.set(1, 1, 1);
    if (mood === 'happy') { F.eyes.forEach(({ ball, hl }) => { ball.scale.set(0.95, 0.22, 0.5); hl.visible = false; }); F.smile.visible = false; F.open.visible = true; F.open.scale.set(1.2, 0.8, 0.4); }
    if (mood === 'angry') { F.brows.forEach(b => { b.visible = true; b.children[0].rotation.z = b.userData.s * 0.5; }); F.smile.visible = false; F.frown.visible = true; }
    if (mood === 'sad') { F.brows.forEach(b => { b.visible = true; b.children[0].rotation.z = -b.userData.s * 0.4; }); F.smile.visible = false; F.frown.visible = true; F.frown.scale.set(0.8, 0.8, 1); }
    if (mood === 'surprised') { F.eyes.forEach(({ ball }) => ball.scale.set(0.95, 1.2, 0.5)); F.smile.visible = false; F.open.visible = true; F.open.scale.set(0.8, 1.1, 0.4); }
    if (mood === 'hurt') { F.eyes.forEach(({ ball, hl }, i) => { ball.scale.set(1, 0.2, 0.5); ball.rotation.z = (i ? -1 : 1) * 0.35; hl.visible = false; }); F.smile.visible = false; F.frown.visible = true; }
    if (mood === 'grin') { F.smile.scale.set(1.6, 1.6, 1); }
    void er;
  }

  // ---------- 뼈대 ----------
  function rig(o = {}) {
    const root = new T.Group(); const body = new T.Group(); root.add(body);
    root.userData = { body, legs: [], arms: [], h: o.h || 1.7, float: !!o.float, phase: Math.random() * 6, face: null, mood: null, wings: [] };
    return root;
  }
  function leg(R, x, y, len, r, col, shoe) {
    const p = new T.Group(); p.position.set(x, y, 0); R.userData.body.add(p);
    put(p, CAP(r, len, col), [0, -len / 2 - r * 0.3, 0]);
    if (shoe) put(p, SPH(r * 1.25, shoe), [0, -len - r * 0.6, r * 0.35], [1, 0.7, 1.4]);
    R.userData.legs.push(p); return p;
  }
  function arm(R, x, y, len, r, col, hand, side) {
    const p = new T.Group(); p.position.set(x, y, 0); p.rotation.z = side * 0.25; R.userData.body.add(p);
    put(p, CAP(r, len, col), [0, -len / 2, 0]);
    if (hand) put(p, SPH(r * 1.05, hand), [0, -len - r * 0.4, 0]);
    R.userData.arms.push(p); return p;
  }

  const SKIN = '#ffd9bd', HAIR = '#2a2230';
  const B = {};

  // 단면마다 너비와 깊이가 다른 옷본. 어깨, 허리, 골반을 분리하고 옷자락에만 주름을 준다.
  function cut(key,rows,folds=0,depth=0){
    return geo('cut-'+key,()=>{
      const n=folds?32:16,position=[],index=[];
      rows.forEach(([y,w,d,z=0],j)=>{
        for(let i=0;i<n;i++){
          const a=i*Math.PI*2/n,v=1+Math.cos(folds*a)*depth*(1-j/rows.length);
          position.push(w*Math.sin(a)*v,y,d*Math.cos(a)*v+z);
          if(!j)continue;
          const l=(j-1)*n+i,r=(j-1)*n+(i+1)%n;
          index.push(l,r,l+n,r,r+n,l+n);
        }
      });
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(position,3));
      g.setIndex(index);g.computeVertexNormals();return g;
    });
  }
  const jacket=()=>cut('jacket',[[.687,0,0],[.688,.227,.166],[.735,.221,.159],[.881,.179,.141],[.96,.186,.151],[1.084,.211,.163],[1.179,.216,.134],[1.232,.12,.097],[1.234,0,0]],8,.033);
  function outfit(R,o,skin,top,bot){
    const u=R.userData,b=u.body,coat=o.coat||top,trim=o.beard?'#374e7e':o.mustache?'#5a3027':'#27354b';
    u.hip=.714;
    const acc=u.trim=put(b,new T.Group(),[0,.306,0],[.69,1,.535]);
    const panel=(p,g,c)=>put(p,new T.Mesh(g,mat(c,{roughness:.87})));
    const clothes=p=>{
      panel(p,jacket(),coat);
      put(p,CYL(.076,.092,.198,skin),[0,1.257,0]);
      if(o.coat||o.skirt)panel(p,o.skirt?
        cut('skirt',[[.271,0,0],[.272,.322,.237],[.326,.319,.232],[.635,.253,.186],[.839,.199,.15]],12,.056):
        cut('coat',[[.463,0,0],[.464,.273,.184],[.549,.26,.182],[.77,.218,.161],[.861,.197,.15]],10,.041),o.skirt||coat);
      panel(p,cut('sash',[[.821,.204,.156],[.831,.21,.161],[.907,.193,.153],[.915,.184,.144]]),trim);
      if(!o.apron)put(p,BOX(.065,.052,.027,'#dba25a'),[.046,.865,.159]);
      if(o.collar||o.coat){
        for(const s of [-1,1]){
          put(p,BOX(.047,.271,.021,'#f0ddbb'),[s*.068,1.096,.15],1,[.15,0,-s*.62]);
          put(p,BOX(.021,.27,.022,trim),[s*.099,1.103,.144],1,[.15,0,-s*.62]);
        }
        put(p,BOX(.026,.126,.024,trim),[-.047,.949,.156],1,[0,0,-.59]);
        put(p,BOX(.022,.12,.026,trim),[-.11,.783,.152],1,[0,0,-.15]);
      }
      if(o.apron){
        // 앞치마가 옆에서 널빤지로 보이지 않도록 허리선을 따라 감싼다.
        const cloth=geo('tailored-apron',()=>{
          const g=new T.PlaneGeometry(1,1,12,6),a=g.attributes.position;
          for(let i=0;i<a.count;i++){
            const h=a.getY(i)+.5,w=a.getX(i)*(.379-.141*h),z=.194-w*w*1.42;
            a.setXYZ(i,w,.6+h*.552,z+.007*Math.sin(h*10));
          }
          g.computeVertexNormals();return g;
        });
        panel(p,cloth,o.apron);
        for(const k of [-1,1])put(p,BOX(.019,.113,.033,o.apron),[k*.084,1.179,.13],1,[-.55,0,0]);
      }
    };
    const batch=window.MODELS.batchDollParts;
    if(batch)batch(b,'coat-'+[coat,trim,o.skirt,o.apron,o.collar,o.coat,skin].join('/'),clothes);
    else clothes(b);
    for(const s of [-1,1]){
      const thigh=put(b,new T.Group(),[s*.108,u.hip,0]);
      u.legs.push(thigh);
      panel(thigh,cut('trousers',[[-.637,.052,.053],[-.596,.062,.063],[-.486,.083,.084,-.013],[-.346,.081,.093,.011],[-.304,.089,.091,.02],[-.136,.108,.117],[.009,.106,.106],[.091,0,0]]),bot);
      put(thigh,CYL(.064,.072,.068,trim),[0,-.581,0]);
      put(thigh,SPH(.087,o.shoe||'#432827'),[0,-.644,.043],[.95,.81,1.69]);
      const upper=put(b,new T.Group(),[s*.21,1.138,0]);
      u.arms.push(upper);upper.rotation.z=s*.157;
      const sleeve=o.sleeve||coat;
      panel(upper,cut('sleeve',[[-.412,.081,.085,.045],[-.389,.087,.089,.039],[-.268,.08,.089,.004],[-.21,.073,.083,-.014],[-.062,.087,.094],[.021,.079,.085],[.063,.05,.056],[.071,0,0]]),sleeve);
      put(upper,CYL(.088,.085,.04,trim),[0,-.397,.044]);
      put(upper,CYL(.083,.069,.027,'#dfc499'),[0,-.43,.046]);
      put(upper,SPH(.059,skin),[0,-.479,.055],[.89,1.34,1.06]);
    }
    return acc;
  }
  // 사람형 공용 (주인공, 마을 사람)
  function person(o) {
    const R = rig({ h: 1.75 * (o.scale || 1) }), b = R.userData.body;
    const skin = o.skin || SKIN, top = o.top || '#5aa9ec', bot = o.bottom || '#f2efe8';
    const trim=outfit(R,o,skin,top,bot);
    const young=o.young||o.bow||o.scale<1;
    if (o.bow) { put(trim, SPH(0.05, o.bow), [0.08, 0.68, 0.28]); put(trim, CAP(0.022, 0.18, o.bow), [0.05, 0.56, 0.29], 1, [0, 0, 0.3]); put(trim, CAP(0.022, 0.16, o.bow), [0.12, 0.57, 0.28], 1, [0, 0, -0.2]); }
    const [aL,aR]=R.userData.arms;
    if (o.saek) [aL, aR].forEach(a => ['#ff5a5a', '#ffd23f', '#4cc26a', '#3f8cff', '#ff7ab8'].forEach((c, i) => put(a, CYL(0.092, 0.092, 0.05, c), [0, -0.04 - i * 0.055, 0])));
    if (o.hammer) { put(aR, CYL(0.03, 0.03, 0.55, '#a86f35'), [0, -.489, .116], 1, [1.2, 0, 0]); put(aR, BOX(0.2, 0.12, 0.12, '#9aa4ae', { metalness: 0.5, roughness: 0.35 }), [0, -.398, .35], 1, [1.2, 0, 0]); }
    const hd = { x: 0, y: 1.22, z: 0, r: 0.42 };
    const head = new T.Group(); b.add(head); R.userData.head = head;
    put(head, SPH(0.42, skin), [0, 1.22, 0]);
    put(head, SPH(0.09, skin), [-0.41, 1.2, 0]); put(head, SPH(0.09, skin), [0.41, 1.2, 0]);
    const hs = o.hair || 'short', hc = o.hairCol || HAIR;
    if (hs !== 'bald') { const cap = put(head, CAPSPH(0.45, 0.42, hc, { roughness: 0.45 }), [0, 1.22, -0.03], 1, [-0.35, 0, 0]); cap.scale.set(1, 1, 1); }
    if(hs!=='bald'&&hs!=='long'){
      put(head,SPH(.445,hc),[0,1.247,-.11],[.997,.936,.854]);
    }
    if (hs === 'short' || hs === 'spiky') for (let i = 0; i < 5; i++) put(head, CONE(0.07, 0.2, hc, { roughness: 0.45 }), [-0.24 + i * 0.12, 1.42 - Math.abs(i - 2) * 0.03, 0.27], 1, [2.3, 0, (i - 2) * 0.25]);
    if (hs === 'bun') { put(head, SPH(0.15, hc), [-0.33, 1.56, -0.05]); put(head, SPH(0.15, hc), [0.33, 1.56, -0.05]); }
    if (hs === 'long') { put(head, SPH(0.46, hc, { roughness: 0.45 }), [0, 1.18, -0.12], [1.02, 1.05, 0.9]); put(head, CAP(0.3, 0.55, hc, { roughness: 0.45 }), [0, 0.82, -0.25], [1, 1, 0.6]); }
    if (hs === 'grey') { put(head, CAPSPH(0.45, 0.32, '#d8d4cc'), [0, 1.22, -0.06], 1, [-0.5, 0, 0]); }
    if (o.topknot) { put(head, SPH(0.13, hc), [0, 1.72, -0.05]); put(head, TOR(0.1, 0.035, o.topknot), [0, 1.63, -0.05], 1, [Math.PI / 2, 0, 0]); put(head, CAP(0.03, 0.18, o.topknot), [0.16, 1.6, -0.1], 1, [0, 0, -1.1]); }
    if (o.hat === 'chef') { put(head, CYL(0.3, 0.3, 0.2, '#ffffff'), [0, 1.62, 0]); put(head, SPH(0.34, '#ffffff'), [0, 1.82, 0], [1, 0.7, 1]); }
    if (o.hat === 'cap') { put(head, CAPSPH(0.44, 0.45, o.capCol || '#3a4a7a'), [0, 1.25, 0], 1, [-0.2, 0, 0]); put(head, CYL(0.26, 0.26, 0.03, o.capCol || '#3a4a7a', null, 24), [0, 1.43, 0.32], [1, 1, 0.8], [0.2, 0, 0]); }
    if (o.band) { put(head, TOR(0.425, 0.045, o.band), [0, 1.36, -0.01], [1, 1, 1], [Math.PI / 2 + 0.08, 0, 0]); }
    if (o.gat) {
      const gat = put(head, new T.Group(), [0, 1.59, -.04], 1, [-.25, 0, 0]);
      put(gat, CYL(.64, .64, .025, '#201e30', { transparent: true, opacity: .82 }));
      put(gat, CYL(.24, .27, .36, '#201e30', { transparent: true, opacity: .94 }), [0, .19, 0]);
      put(gat, CYL(.274, .274, .048, '#75362d'), [0, .059, 0]);
      put(gat, SPH(.042, '#ffcc66'), [0, .061, .269]);
    }
    if (o.beard) {
      // 볼에서 턱까지 길이가 다른 수염을 겹친다.
      const beard = p => {
        put(p,SPH(.175,'#e8e1d9'),[0,.897,.272],[1.01,1.05,.74]);
        for (const side of [-1,1]) {
          put(p,SPH(.127,'#fff6e8'),[side*.126,.972,.272],[.73,1.36,.79],[0,0,side*-.32]);
          put(p,SPH(.083,'#fffdf5'),[side*.071,.892,.341],[.84,1.75,.72],[0,0,side*-.19]);
          put(p,SPH(.078,'#fffefa'),[side*.084,1.067,.409],[1.2,.44,.61],[0,0,side*-.28]);
        }
        put(p,SPH(.091,'#f5ecdc'),[0,.815,.318],[.85,1.37,.79]);
      };
      if(window.MODELS.batchDollParts)window.MODELS.batchDollParts(head,'elder-beard',beard);
      else beard(head);
    }
    if(o.mustache)for(const s of [-1,1]){
      put(head,SPH(.096,o.mustache),[s*.083,1.074,.397],[1,.437,.452],[0,s*.14,-s*.352]);
    }
    put(head,SPH(.049,skin),[0,1.134,.412],[.74,.95,1.06]);
    R.userData.face = face(head, hd, { brow: o.browCol, blush: o.blush??!!young, mood: o.mood, er:young ? .059 : .051 });
    R.userData.face.keepBrows=1;
    if (o.glasses) { [-1, 1].forEach(s => { const gl = new T.Group(); onHead(gl, hd, s * 0.15, -0.02, 0.03); head.add(gl); put(gl, TOR(0.085, 0.014, o.glasses, Math.PI * 2, { metalness: 0.4 }), [0, 0, 0]); }); }
    if (o.whistle) put(trim, SPH(0.05, '#c9c9c9', { metalness: 0.7, roughness: 0.3 }), [0.08, 0.74, 0.3]);
    if (o.whiteBrows) { R.userData.face.keepBrows = 1; R.userData.face.brows.forEach(x => { x.visible = true; x.children[0].material = mat('#ffffff'); x.children[0].geometry=geo('softBrow',()=>new T.SphereGeometry(.063,14,8)); x.children[0].scale.set(1.28,.46,.45); }); }
    // 목을 중심으로 시선을 바꾼다. 옷과 몸통은 제자리에 둔다.
    R.userData.human=o;
    for (const {ball,hl} of R.userData.face.eyes) {
      ball.material=mat('#311f2b',{roughness:.22});
      // 반사광의 중심도 눈꺼풀과 함께 내려오게 한다.
      ball.add(hl); hl.position.set(-.019,.021,.055); hl.scale.set(1.08,.86,.69);
    }
    const neck=put(b,new T.Group(),[0,1.26,0]);
    neck.add(head);R.userData.neck=neck;
    // 머리 장식과 표정의 원래 국소 좌표를 유지하고 목 위에서만 비율을 바꾼다.
    const height=young ? .634 : .536;
    head.scale.set(young ? .583 : .458,height,young ? .609 : .514);
    head.position.y=.236-1.22*height;
    R.scale.setScalar(o.scale || 1);
    setMood(R, o.mood || 'normal');
    return R;
  }

  // 주인공: 남자아이 / 여자아이 (플레이어가 고른다)
  let HERO_G = 'boy';
  B.heroBoy = () => person({ top: '#5ab0f0', bottom: '#f6f4ee', collar: 1, bow: '#d63a3a', topknot: '#d63a3a', hair: 'spiky' });
  B.heroGirl = () => person({ top: '#ff8fb8', skirt: '#5ab0f0', bottom: '#5ab0f0', collar: 1, bow: '#d63a3a', band: '#d63a3a', hair: 'long', hairCol: '#2a1d16' });
  B.hero = () => (HERO_G === 'girl' ? B.heroGirl : B.heroBoy)();
  B.kong = () => person({ top: '#ffd54a', skirt: '#f0566a', bottom: '#f0566a', saek: 1, collar: 1, bow: '#d63a3a', hair: 'bun', hairCol: '#3a2a22' });
  B.elder = () => { const m = person({ top: '#f7f5ef', coat: '#f7f5ef', bottom: '#f7f5ef', hair: 'grey', hairCol:'#d9d0c8', gat: 1, beard: 1, mood: 'normal', whiteBrows: 1 }); return m; };
  B.baker = () => person({ top: '#ffffff', apron: '#e8a24a', bottom: '#5a4a40', hat: 'chef', mustache: '#3a2a22', hair: 'short', hairCol: '#5a3a26' });
  B.grandma = () => person({ top: '#9a6ad0', bottom: '#5a4a6a', skirt: '#5a4a6a', hair: 'bun', hairCol: '#d8d4cc', glasses: '#b8862a', mood: 'normal' });
  B.guard = () => person({ top: '#3a5a8a', bottom: '#2a3a5a', hat: 'cap', capCol: '#2a3a5a', mustache: '#2b1d16' });
  B.coach = () => person({ top: '#e8452b', bottom: '#2a3a8a', hair: 'short', whistle: 1, band: '#ffffff' });
  B.scientist = () => person({ top: '#7ac0f0', coat: '#ffffff', bottom: '#4a5a7a', hair: 'long', hairCol: '#4a2e22', glasses: '#3a3a3a' });
  // 우리 집 식구와 오락실 사장님
  B.mom = () => person({ top: '#f29ab0', bottom: '#5a6a9a', hair: 'long', hairCol: '#3a2418', bow: '#ffd23f' });
  B.dad = () => person({ top: '#6a9ad0', bottom: '#3a3a4a', hair: 'short', hairCol: '#2a1d16', glasses: '#3a3a3a', apron: '#7ac08a' });
  B.sib = () => person({ top: '#ffb84a', bottom: '#4a7ac0', hair: 'spiky', hairCol: '#3a2a22', scale: 0.82 });
  B.baby = () => person({ top: '#a8e07a', bottom: '#f6f4ee', hair: 'bun', hairCol: '#4a3020', scale: 0.62 });
  B.arcade = () => person({ top: '#7a4ad0', bottom: '#2a2a3a', hat: 'cap', capCol: '#ff3b8a', hair: 'short', hairCol: '#2a1d16', mustache: '#2a1d16' });
  B.kid = (c = '#6ad07a') => person({ top: c, bottom: '#3a4a7a', hair: 'short', hairCol: '#3a2a22', scale: 0.9 });
  B.smith = () => { const m = person({ top: '#efe3c8', apron: '#8a5a36', bottom: '#4a3a33', band: '#d6452f', mustache: '#3a2a22', hammer: 1, hair: 'short', hairCol: '#3a2a22' }); m.scale.setScalar(1.12); return m; };

  // 붓돌이
  B.butdol = () => {
    const R = rig({ h: 1.5, float: 1 }), b = R.userData.body;
    put(b, TOR(0.1, 0.025, '#d63a3a'), [0, 1.48, 0], 1, [0, 0, 0]);
    put(b, CAP(0.24, 0.62, '#f0cf90', { roughness: 0.45 }), [0, 1.0, 0]);
    put(b, TOR(0.245, 0.02, '#b07a3a'), [0, 1.22, 0], 1, [Math.PI / 2, 0, 0]);
    put(b, CYL(0.26, 0.26, 0.14, '#e6b23a', { metalness: 0.6, roughness: 0.3 }), [0, 0.62, 0]);
    put(b, LATHE('brush', [[0, 0], [0.12, 0.08], [0.22, 0.25], [0.25, 0.42], [0.24, 0.5], [0, 0.5]], '#fbf3df'), [0, 0.06, 0]);
    put(b, LATHE('tip', [[0, 0], [0.08, 0.06], [0.15, 0.16], [0, 0.17]], INK, { roughness: 0.2 }), [0, 0.04, 0]);
    const aL = new T.Group(); aL.position.set(-0.36, 0.95, 0); b.add(aL); put(aL, SPH(0.08, '#f0cf90'), [0, 0, 0]); R.userData.arms.push(aL);
    const aR = new T.Group(); aR.position.set(0.36, 0.95, 0); b.add(aR); put(aR, SPH(0.08, '#f0cf90'), [0, 0, 0]); R.userData.arms.push(aR);
    R.userData.face = face(b, { x: 0, y: 1.05, z: 0, r: 0.245 }, { sp: 0.09, er: 0.045 });
    setMood(R, 'normal'); return R;
  };

  // 불여우
  function fox(cold) {
    const R = rig({ h: 1.25 }), b = R.userData.body;
    const fur = cold ? '#b8bcc8' : '#ff9a3c', cream = '#fff4e2';
    put(b, SPH(0.34, fur), [0, 0.42, 0], [1, 1.1, 0.95]);
    put(b, SPH(0.2, cream), [0, 0.5, 0.2], [1, 1.2, 0.7]);
    put(b, SPH(0.1, cream), [-0.12, 0.08, 0.2], [1, 0.7, 1.3]); put(b, SPH(0.1, cream), [0.12, 0.08, 0.2], [1, 0.7, 1.3]);
    const tail = new T.Group(); tail.position.set(0, 0.35, -0.25); b.add(tail); R.userData.tail = tail;
    put(tail, SPH(0.17, fur), [0.05, 0.05, -0.1]); put(tail, SPH(0.2, fur), [0.15, 0.3, -0.2]); put(tail, SPH(0.16, cold ? cream : fur), [0.2, 0.55, -0.18]);
    if (!cold) { const fl = put(tail, CONE(0.17, 0.42, '#ffb02e', GLOW('#ff6a1a', 1.4)), [0.22, 0.8, -0.16]); put(tail, CONE(0.1, 0.28, '#fff1a0', GLOW('#ffd84a', 1.6)), [0.22, 0.76, -0.12]); R.userData.flame = fl; }
    const head = new T.Group(); b.add(head); R.userData.head = head;
    put(head, SPH(0.36, fur), [0, 0.98, 0], [1.08, 0.95, 1]);
    put(head, SPH(0.2, cream), [0, 0.9, 0.24], [1.1, 0.7, 0.8]);
    put(head, SPH(0.055, '#1e1418'), [0, 0.93, 0.42]);
    [-1, 1].forEach(s => { put(head, CONE(0.13, 0.32, fur), [s * 0.22, 1.32, 0], 1, [0, 0, -s * 0.35]); put(head, CONE(0.08, 0.2, '#ffb3a6'), [s * 0.21, 1.3, 0.05], 1, [0, 0, -s * 0.35]); });
    R.userData.face = face(head, { x: 0, y: 0.98, z: 0, r: 0.35 }, { sp: 0.16, er: 0.065, ey: 0.06, mood: cold ? 'sad' : 'normal' });
    setMood(R, cold ? 'sad' : 'normal'); return R;
  }
  B.bulssi = () => fox(false); B.bulssiCold = () => fox(true);

  B.turtle = () => {
    const R = rig({ h: 1.4 }), b = R.userData.body, g = '#8fcf6a';
    put(b, SPH(0.12, g), [-0.15, 0.08, 0.05], [1, 0.6, 1.3]); put(b, SPH(0.12, g), [0.15, 0.08, 0.05], [1, 0.6, 1.3]);
    put(b, SPH(0.48, '#8a6a3e', { roughness: 0.7 }), [0, 0.55, -0.12], [1, 1.05, 0.8]);
    put(b, SPH(0.36, '#f0dc9a'), [0, 0.52, 0.12], [1, 1.15, 0.55]);
    put(b, CAPSPH(0.49, 0.3, '#6ba443'), [0, 0.58, -0.12], [1, 1.05, 0.82]);
    arm(R, -0.36, 0.7, 0.2, 0.08, g, g, -1); const aR = arm(R, 0.36, 0.7, 0.2, 0.08, g, g, 1);
    put(aR, CYL(0.025, 0.025, 1.0, '#7a4f28'), [0.02, -0.55, 0.1]);
    const head = new T.Group(); b.add(head);
    put(head, SPH(0.3, g), [0, 1.05, 0.05], [1.05, 0.95, 1]);
    put(head, CONE(0.1, 0.26, '#ffffff'), [0, 0.78, 0.25], 1, [Math.PI, 0, 0]);
    R.userData.face = face(head, { x: 0, y: 1.05, z: 0.05, r: 0.29 }, { sp: 0.12, er: 0.045, mood: 'happy', whiteBrows: 1 });
    [-1, 1].forEach(s => { const gl = new T.Group(); onHead(gl, { x: 0, y: 1.05, z: 0.05, r: 0.29 }, s * 0.12, -0.01, 0.02); head.add(gl); put(gl, TOR(0.075, 0.012, '#c8962a', Math.PI * 2, { metalness: 0.5 }), [0, 0, 0]); });
    setMood(R, 'happy'); return R;
  };

  B.iseul = () => {
    const m = person({ top: '#ffffff', skirt: '#5cc8f2', bottom: '#5cc8f2', collar: 1, bow: '#3aa8e0', hair: 'long', hairCol: '#59c9ee', sleeve: '#ffffff' });
    const b = m.userData.body;
    put(b, TOR(.326, .019, '#ffffff'), [0, .306, 0], [1,.735,1], [Math.PI / 2, 0, 0]);
    put(m.userData.head, SPH(0.09, '#7fd8ff', { roughness: 0.15, transparent: true, opacity: 0.9 }), [0.3, 1.58, 0.1]);
    put(m.userData.head, CONE(0.09, 0.14, '#7fd8ff', { roughness: 0.15, transparent: true, opacity: 0.9 }), [0.3, 1.69, 0.1]);
    for (let i = 0; i < 3; i++) put(b, SPH(0.05, '#a8ecff', { transparent: true, opacity: 0.85, roughness: 0.1, emissive: '#5fd0ff', emissiveIntensity: 0.4 }), [(-0.5 + i * 0.5), 1.0 + i * 0.25, -0.2]);
    return m;
  };

  B.kkaebi = () => {
    const R = rig({ h: 1.75 }), b = R.userData.body, sk = '#7f98ff';
    leg(R, -0.15, 0.38, 0.14, 0.12, sk, '#d8b36a'); leg(R, 0.15, 0.38, 0.14, 0.12, sk, '#d8b36a');
    put(b, SPH(0.42, sk), [0, 0.66, 0], [1, 0.92, 0.9]);
    put(b, CYL(0.4, 0.38, 0.22, '#f2c040'), [0, 0.42, 0]);
    put(b, BOX(0.12, 0.1, 0.02, '#e0763a'), [0.18, 0.42, 0.38]);
    put(b, BOX(0.16, 0.46, 0.04, '#3e4256'), [-0.24, 0.74, 0.3], 1, [0, 0.4, 0.1]); put(b, BOX(0.16, 0.46, 0.04, '#3e4256'), [0.24, 0.74, 0.3], 1, [0, -0.4, -0.1]);
    arm(R, -0.42, 0.86, 0.22, 0.1, sk, sk, -1);
    const aR = arm(R, 0.42, 0.86, 0.22, 0.1, sk, sk, 1);
    put(aR, CYL(0.04, 0.05, 0.4, '#b07a3a'), [0, -0.42, 0.18], 1, [1.3, 0, 0]);
    put(aR, CAP(0.13, 0.22, '#d9a35f'), [0, -0.48, 0.48], 1, [1.3, 0, 0]);
    [[0.08, 0.6], [-0.08, 0.45], [0.06, 0.38]].forEach(([x, z]) => put(aR, SPH(0.035, '#7a4a1f'), [x, -0.42 - (z - 0.38) * 0.3, z]));
    const head = new T.Group(); b.add(head); R.userData.head = head;
    put(head, SPH(0.44, sk), [0, 1.24, 0]);
    for (let i = 0; i < 9; i++) { const a = -1.3 + i * 0.32; put(head, CONE(0.12, 0.34, '#ff8a4a', { roughness: 0.5 }), [Math.sin(a) * 0.36, 1.5 + Math.cos(a) * 0.12, -0.12 - Math.cos(a) * 0.05], 1, [-0.4, 0, -a * 0.9]); }
    put(head, CONE(0.08, 0.32, '#ffd84a', { metalness: 0.3, roughness: 0.35 }), [0, 1.78, 0.05]);
    [-1, 1].forEach(s => put(head, CONE(0.08, 0.22, sk), [s * 0.46, 1.32, 0], 1, [0, 0, -s * 1.2]));
    R.userData.face = face(head, { x: 0, y: 1.24, z: 0, r: 0.44 }, { sp: 0.16, er: 0.075, grin: 1, mood: 'grin', brow: '#c33f17' });
    setMood(R, 'grin'); R.userData.face.base = 'grin'; return R;
  };

  B.bau = () => {
    const R = rig({ h: 1.9 }), b = R.userData.body, rk = '#a8a39a';
    put(b, ROCK(0.26, rk), [-0.25, 0.14, 0.05], [1, 0.55, 1]); put(b, ROCK(0.26, rk), [0.25, 0.14, 0.05], [1, 0.55, 1]);
    put(b, ROCK(0.72, rk), [0, 0.95, 0], [1, 1.05, 0.85]);
    put(b, CAPSPH(0.66, 0.3, '#7fbf55', { roughness: 0.8 }), [0, 1.18, -0.02], [1.05, 1, 0.9]);
    put(b, CYL(0.01, 0.01, 0.22, '#4c8a35'), [0.2, 1.82, 0.05]);
    for (let i = 0; i < 5; i++) { const a = i * 1.256; put(b, SPH(0.06, '#ff9ec2'), [0.2 + Math.cos(a) * 0.07, 1.94, 0.05 + Math.sin(a) * 0.07]); }
    put(b, SPH(0.05, '#ffe066'), [0.2, 1.95, 0.05]);
    put(b, BOX(0.4, 0.3, 0.1, '#3a3f4c', { roughness: 0.5 }), [0, 0.7, 0.58]);
    put(b, CYL(0.12, 0.12, 0.02, '#2b6aa0', { roughness: 0.1 }), [0, 0.79, 0.64], 1, [Math.PI / 2, 0, 0]);
    const aL = new T.Group(); aL.position.set(-0.75, 1.0, 0); b.add(aL); put(aL, ROCK(0.26, rk), [0, -0.25, 0]); R.userData.arms.push(aL);
    const aR = new T.Group(); aR.position.set(0.75, 1.0, 0); b.add(aR); put(aR, ROCK(0.26, rk), [0, -0.25, 0]); R.userData.arms.push(aR);
    put(b, BOX(0.62, 0.2, 0.1, '#4d4943'), [0, 1.08, 0.6]);
    const F = { eyes: [], brows: [], er: 0.06, base: 'normal' };
    [-1, 1].forEach(s => { const e = new T.Group(); e.position.set(s * 0.15, 1.08, 0.66); b.add(e); const ball = put(e, SPH(0.06, '#ffd36b', GLOW('#ffb02e', 0.9)), [0, 0, 0], [0.8, 1, 0.5]); const hl = put(e, SPH(0.02, '#ffffff'), [-0.02, 0.025, 0.03]); F.eyes.push({ e, ball, hl }); const br = new T.Group(); br.position.set(s * 0.15, 1.2, 0.66); b.add(br); put(br, BOX(0.14, 0.03, 0.03, '#3a362f'), [0, 0, 0]); br.visible = false; br.userData.s = s; F.brows.push(br); });
    const mo = new T.Group(); mo.position.set(0, 0.92, 0.66); b.add(mo); F.mouth = mo;
    F.smile = put(mo, TOR(0.06, 0.015, '#2b1d16', Math.PI), [0, 0.02, 0], 1, [0, 0, Math.PI]); F.frown = put(mo, TOR(0.06, 0.015, '#2b1d16', Math.PI), [0, -0.03, 0]); F.open = put(mo, SPH(0.04, '#5a2a2a'), [0, 0, 0], [1, 1, 0.4]);
    R.userData.face = F; setMood(R, 'normal'); return R;
  };
  B.bauSad = () => { const m = B.bau(); m.userData.face.base = 'sad'; setMood(m, 'sad'); return m; };

  // 종이학
  function crane(sad) {
    const R = rig({ h: 1.3, float: !sad }), b = R.userData.body;
    const p1 = mat('#fffdf6', { flatShading: true, side: T.DoubleSide, roughness: 0.85 }), p2 = mat('#e9dfc8', { flatShading: true, side: T.DoubleSide, roughness: 0.85 });
    const tri = (pts, m) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals(); const x = new T.Mesh(g, m); x.castShadow = true; return x; };
    // 몸통(마름모 두 면)
    b.add(tri([[-0.35, 0.55, 0], [0, 0.75, 0.12], [0.35, 0.55, 0], [-0.35, 0.55, 0], [0.35, 0.55, 0], [0, 0.42, 0.1]], p1));
    b.add(tri([[-0.35, 0.55, 0], [0.35, 0.55, 0], [0, 0.75, -0.12], [-0.35, 0.55, 0], [0, 0.42, -0.1], [0.35, 0.55, 0]], p2));
    // 꼬리, 목
    b.add(tri([[-0.3, 0.56, 0.02], [-0.72, 1.0, 0], [-0.25, 0.6, -0.02]], p2));
    b.add(tri([[0.28, 0.58, 0.02], [0.55, sad ? 0.38 : 1.05, 0], [0.33, 0.6, -0.02]], p1));
    const hx = 0.55, hy = sad ? 0.38 : 1.05;
    b.add(tri([[hx, hy, 0.03], [hx + 0.22, hy - 0.07, 0], [hx, hy - 0.06, -0.03]], p2));
    put(b, SPH(0.04, '#e23b3b'), [hx - 0.01, hy + 0.02, 0]);
    const eyeM = put(b, SPH(0.025, '#1e1418'), [hx + 0.04, hy - 0.02, 0.035]);
    // 날개
    const wL = new T.Group(), wR = new T.Group(); wL.position.set(-0.05, 0.62, 0.05); wR.position.set(-0.05, 0.62, -0.05); b.add(wL); b.add(wR);
    wL.add(tri([[-0.2, 0, 0], [0.25, 0, 0], [-0.15, sad ? -0.25 : 0.62, sad ? 0.55 : 0.35]], p1));
    wR.add(tri([[-0.2, 0, 0], [0.25, 0, 0], [-0.15, sad ? -0.25 : 0.62, sad ? -0.55 : -0.35]], p2));
    R.userData.wings = [wL, wR];
    R.userData.face = null; R.userData.eye = eyeM;
    R.userData.turn = -Math.PI / 2; // 옆모습이 기본이라 앞을 볼 때 돌린다
    return R;
  }
  B.hwiri = () => crane(false); B.hwiriSad = () => crane(true);

  B.mukwang = () => {
    const R = rig({ h: 2.4, float: 1 }), b = R.userData.body;
    put(b, LATHE('cloak', [[0, 0], [0.75, 0.02], [0.62, 0.6], [0.42, 1.3], [0.3, 1.75], [0, 1.8]], '#1c1b2a', { roughness: 0.35 }), [0, 0, 0]);
    for (let i = 0; i < 10; i++) { const a = i * 0.628; put(b, SPH(0.07, INK, { roughness: 0.2 }), [Math.cos(a) * 0.72, -0.04, Math.sin(a) * 0.72], [1, 1.5, 1]); }
    put(b, BOX(0.06, 1.5, 0.02, '#a22737'), [0, 0.8, 0.5], 1, [-0.28, 0, 0]);
    [-1, 1].forEach(s => { const a = new T.Group(); a.position.set(s * 0.38, 1.45, 0); a.rotation.z = s * 0.9; b.add(a); put(a, CONE(0.2, 0.8, '#1c1b2a', { roughness: 0.35 }), [0, -0.38, 0], 1, [Math.PI, 0, 0]); R.userData.arms.push(a); });
    put(b, SPH(0.36, '#0b0b12'), [0, 2.02, 0]);
    const mask = put(b, SPH(0.28, '#f4f1e8', { roughness: 0.3 }), [0, 2.02, .281], [1, 1.15, 0.55]);
    [-1, 1].forEach(s => put(b, BOX(0.12, 0.03, 0.05, '#ff3340', GLOW('#ff2030', 2)), [s * 0.1, 2.08, .434], 1, [0, 0, s * 0.25]));
    put(b, BOX(0.03, 0.14, 0.03, '#c21f2e'), [0.08, 1.9, .427], 1, [0, 0, 0.5]);
    put(b, TOR(0.3, 0.04, '#e6b23a', Math.PI * 2, { metalness: 0.7, roughness: 0.3 }), [0, 2.32, 0], 1, [Math.PI / 2, 0, 0]);
    [[0, 0.32], [-0.2, 0.22], [0.2, 0.22]].forEach(([x, h]) => put(b, LATHE('drop', [[0, 0], [0.09, 0.06], [0.07, 0.18], [0, 0.34]], INK, { roughness: 0.15 }), [x, 2.34, 0], [1, h / 0.32, 1]));
    const orbs = new T.Group(); b.add(orbs); R.userData.orbs = orbs;
    for (let i = 0; i < 5; i++) { const a = i * 1.256; put(orbs, SPH(0.1, INK, { roughness: 0.15 }), [Math.cos(a) * 1.1, 1.4 + Math.sin(a * 2) * 0.3, Math.sin(a) * 1.1]); }
    const F = { eyes: [], brows: [], er: 0.05, base: 'normal', mask };
    const mo = new T.Group(); b.add(mo); F.mouth = mo; F.smile = new T.Group(); F.frown = new T.Group(); F.open = new T.Group();
    R.userData.face = F; return R;
  };
  B.mugi = () => {
    const R = rig({ h: 1.0 }), b = R.userData.body;
    put(b, LATHE('mugi', [[0, 0], [0.28, 0.05], [0.34, 0.3], [0.22, 0.62], [0.08, 0.85], [0, 0.95]], '#1a1826', { roughness: 0.18 }), [0, 0, 0]);
    put(b, CYL(0.09, 0.11, 0.08, '#ffd84a', { metalness: 0.6, roughness: 0.3 }), [0.03, 0.96, 0], 1, [0, 0, -0.3]);
    R.userData.face = face(b, { x: 0, y: 0.32, z: 0, r: 0.33 }, { sp: 0.12, er: 0.07, light: 1 });
    setMood(R, 'normal'); return R;
  };
  B.sinmok = () => {
    const R = rig({ h: 3 }), b = R.userData.body;
    put(b, CYL(0.4, 0.6, 1.8, '#6a4a34', { roughness: 0.9 }), [0, 0.9, 0]);
    [[-0.6, 1.9, 0.6], [0.6, 2.0, -0.5], [0, 2.3, 0]].forEach(([x, y, r]) => put(b, CYL(0.1, 0.18, 1.0, '#6a4a34'), [x * 0.5, y - 0.2, 0], 1, [0, 0, r]));
    [[-0.7, 2.3, 0.5], [0.7, 2.4, 0.55], [0, 2.8, 0.7], [-0.3, 2.1, 0.45], [0.4, 2.0, 0.45]].forEach(([x, y, r]) => put(b, SPH(r, '#5fa84a', { roughness: 0.85 }), [x, y, 0]));
    ['#e23b3b', '#f2c230', '#3f8cff', '#ffffff', '#33333a'].forEach((c, i) => put(b, BOX(0.06, 0.5, 0.01, c), [-0.3 + i * 0.15, 1.2, 0.47], 1, [0.15, 0, (i - 2) * 0.1]));
    put(b, TOR(0.47, 0.035, '#e9e1c9'), [0, 1.45, 0], 1, [Math.PI / 2, 0, 0]);
    R.userData.face = face(b, { x: 0, y: 1.0, z: 0, r: 0.5 }, { sp: 0.15, er: 0.07, light: 1, mood: 'happy', blush: false });
    setMood(R, 'happy'); return R;
  };
  B.jar = () => {
    const R = rig({ h: 1.2 }), b = R.userData.body;
    put(b, LATHE('jar', [[0, 0], [0.32, 0.02], [0.45, 0.35], [0.4, 0.7], [0.24, 0.88], [0.26, 0.98], [0, 0.98]], '#6fae8a', { roughness: 0.3 }), [0, 0, 0]);
    put(b, TOR(0.34, 0.05, INK), [0, 0.78, 0], 1, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; put(b, SPH(0.08, '#ffc0d4'), [Math.cos(a) * 0.1, 0.5, 0.42 + Math.sin(a) * 0.02], [0.5, 1, 0.3], [0, 0, a]); }
    return R;
  };

  // 흑운룡 / 구름용
  function dragon(white) {
    const R = rig({ h: 2.6, float: 1 }), b = R.userData.body;
    const c1 = white ? '#f4f8ff' : '#3a3d55', c2 = white ? '#bcd6f0' : '#7a809e';
    put(b, TUBE('dbody', [[-1.2, 0.3, -0.4], [-0.6, 0.9, 0], [0.2, 0.5, 0.2], [0.7, 1.2, 0], [0.4, 1.9, 0.1]], 0.26, c1, { roughness: 0.5 }), [0, 0, 0]);
    for (let i = 0; i < 7; i++) put(b, CONE(0.08, 0.22, c2), [-1.0 + i * 0.28, 0.75 + Math.sin(i) * 0.35, -0.2], 1, [-0.4, 0, 0]);
    const head = new T.Group(); head.position.set(0.3, 2.05, 0.15); b.add(head); R.userData.head = head;
    put(head, SPH(0.38, c1), [0, 0, 0], [1.15, 0.85, 0.95]);
    put(head, BOX(0.32, 0.22, 0.4, c1), [0, -0.08, 0.34]);
    put(head, SPH(0.03, '#111'), [-0.08, -0.02, 0.55]); put(head, SPH(0.03, '#111'), [0.08, -0.02, 0.55]);
    [-1, 1].forEach(s => { put(head, CONE(0.05, 0.55, '#e0cc9a'), [s * 0.2, 0.38, -0.1], 1, [-0.5, 0, -s * 0.4]); put(head, TUBE('wh' + s, [[s * 0.14, -0.12, 0.5], [s * 0.45, -0.2, 0.6], [s * 0.7, -0.45, 0.5]], 0.012, '#d9cfa8'), [0, 0, 0]); });
    for (let i = 0; i < 5; i++) put(head, CONE(0.08, 0.3, c2), [0, 0.2 - i * 0.12, -0.38], 1, [-1.2, 0, 0]);
    const eyeC = white ? '#3a8ad6' : '#ffd84a';
    [-1, 1].forEach(s => put(head, SPH(0.06, eyeC, GLOW(eyeC, white ? 0.3 : 1.4)), [s * 0.2, 0.1, 0.28], [1, 0.7, 0.6]));
    const pearl = put(b, SPH(0.18, white ? '#fff7c2' : '#14121c', white ? GLOW('#fff0a0', 0.6) : { roughness: 0.1 }), [1.0, 0.8, 0.3]);
    for (let i = 0; i < 6; i++) put(b, SPH(0.25 + (i % 3) * 0.08, white ? '#ffffff' : '#4a4e64', { roughness: 0.95, transparent: true, opacity: 0.9 }), [-1.3 + i * 0.5, 0.15 + (i % 2) * 0.3, 0.3 - (i % 3) * 0.3]);
    R.userData.face = null; void pearl;
    return R;
  }
  B.clouddragon = () => dragon(false); B.clouddragonWhite = () => dragon(true);

  // ---------- 적 ----------
  function blobFace(R, parent, hd, o) { R.userData.face = face(parent, hd, Object.assign({ light: 1, blush: false, mood: 'angry' }, o)); R.userData.face.base = 'angry'; setMood(R, 'angry'); }
  B.inkblob = () => {
    const R = rig({ h: 1.1 }), b = R.userData.body;
    put(b, LATHE('blob', [[0, 0], [0.5, 0.04], [0.55, 0.25], [0.42, 0.6], [0.2, 0.88], [0.04, 1.05], [0, 1.08]], '#25222f', { roughness: 0.15 }), [0, 0, 0]);
    blobFace(R, b, { x: 0, y: 0.42, z: 0, r: 0.5 }, { sp: 0.17, er: 0.1 });
    return R;
  };
  B.inkrat = () => {
    const R = rig({ h: 0.9 }), b = R.userData.body, f = '#4a4658';
    put(b, SPH(0.34, f), [0, 0.34, -0.05], [1, 0.9, 1.2]);
    put(b, TUBE('rtail', [[0, 0.2, -0.45], [0.1, 0.25, -0.8], [0.35, 0.5, -0.95], [0.5, 0.8, -0.85]], 0.03, '#ff9aa8'), [0, 0, 0]);
    const head = new T.Group(); b.add(head);
    put(head, SPH(0.28, f), [0, 0.62, 0.18]);
    put(head, CONE(0.16, 0.3, f), [0, 0.56, 0.5], 1, [Math.PI / 2, 0, 0]);
    put(head, SPH(0.05, '#ff7a9a'), [0, 0.56, 0.66]);
    [-1, 1].forEach(s => { put(head, CYL(0.17, 0.17, 0.03, f), [s * 0.24, 0.88, 0.1], 1, [Math.PI / 2, 0, s * 0.3]); put(head, CYL(0.11, 0.11, 0.035, '#ff9aa8'), [s * 0.24, 0.88, 0.12], 1, [Math.PI / 2, 0, s * 0.3]); });
    put(b, SPH(0.1, INK, { roughness: 0.15 }), [0.2, 0.1, 0.25], [1, 0.4, 1]);
    blobFace(R, head, { x: 0, y: 0.66, z: 0.18, r: 0.27 }, { sp: 0.1, er: 0.055, light: 0 });
    R.userData.face.eyes.forEach(({ ball }) => ball.material = mat('#ff3b3b', GLOW('#ff2020', 1)));
    return R;
  };
  B.ashbat = () => {
    const R = rig({ h: 1.2, float: 1 }), b = R.userData.body, f = '#8b8794';
    put(b, SPH(0.3, f), [0, 0.8, 0]);
    [-1, 1].forEach(s => put(b, CONE(0.1, 0.28, f), [s * 0.16, 1.12, 0], 1, [0, 0, -s * 0.3]));
    const sh = new T.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.4, 0.4, 0.9, 0.2); sh.lineTo(0.8, 0.0); sh.lineTo(0.65, 0.08); sh.lineTo(0.55, -0.1); sh.lineTo(0.4, 0.0); sh.lineTo(0.28, -0.15); sh.lineTo(0, -0.05);
    const wg = geo('batwing', () => new T.ShapeGeometry(sh));
    [-1, 1].forEach(s => { const w = new T.Group(); w.position.set(s * 0.22, 0.85, -0.05); b.add(w); const m = new T.Mesh(wg, mat('#6e6a78', { side: T.DoubleSide, roughness: 0.8 })); m.castShadow = true; m.scale.set(s, 1, 1); w.add(m); R.userData.wings.push(w); });
    R.userData.face = face(b, { x: 0, y: 0.8, z: 0, r: 0.3 }, { sp: 0.11, er: 0.06, blush: false });
    R.userData.face.eyes.forEach(({ ball }) => ball.material = mat('#ffb02e', GLOW('#ff8a00', 1.2)));
    R.userData.face.base = 'angry'; setMood(R, 'angry'); return R;
  };
  B.toadgen = () => {
    const R = rig({ h: 1.9 }), b = R.userData.body, g = '#9bbf5a', iron = { metalness: 0.6, roughness: 0.35 };
    put(b, SPH(0.28, g), [-0.6, 0.18, 0], [1, 0.6, 1.3]); put(b, SPH(0.28, g), [0.6, 0.18, 0], [1, 0.6, 1.3]);
    put(b, SPH(0.8, g), [0, 0.75, 0], [1, 0.8, 0.9]);
    put(b, SPH(0.62, '#ece6a8'), [0, 0.62, 0.22], [1, 0.8, 0.7]);
    put(b, CYL(0.62, 0.7, 0.45, '#c9d1d8', iron), [0, 0.6, 0.06], [1, 1, 0.92]);
    [-1, 1].forEach(s => { put(b, SPH(0.22, g), [s * 0.36, 1.32, 0.15]); });
    put(b, CONE(0.3, 0.45, '#c9d1d8', iron), [0, 1.42, 0.0]);
    put(b, CONE(0.08, 0.4, '#d63a3a'), [0.05, 1.78, -0.08], 1, [-0.5, 0, -0.3]);
    for (let i = 0; i < 4; i++) put(b, SPH(0.07, '#2a2a32'), [-0.55 + i * 0.36, 0.95 - (i % 2) * 0.2, 0.55 - Math.abs(i - 1.5) * 0.1]);
    const aR = arm(R, 0.8, 0.8, 0.3, 0.1, g, g, 1);
    put(aR, CYL(0.035, 0.035, 0.9, '#6b4a2a'), [0, -0.3, 0.2], 1, [0.4, 0, 0]);
    put(aR, SPH(0.16, '#c9d1d8', iron), [0, 0.1, 0.38]);
    const hdL = { x: -0.36, y: 1.32, z: 0.15, r: 0.22 }, hdR = { x: 0.36, y: 1.32, z: 0.15, r: 0.22 };
    const F = { eyes: [], brows: [], er: 0.09, base: 'angry' };
    [hdL, hdR].forEach((hd, i) => { const e = new T.Group(); onHead(e, hd, 0, 0, 0); b.add(e); const ball = put(e, SPH(0.09, '#1e1418'), [0, 0, 0], [0.8, 1, 0.5]); const hl = put(e, SPH(0.03, '#fff'), [-0.02, 0.03, 0.03]); F.eyes.push({ e, ball, hl }); const br = new T.Group(); onHead(br, hd, 0, 0.16, 0); b.add(br); put(br, BOX(0.24, 0.05, 0.05, '#2b1d16'), [0, 0, 0]); br.userData.s = i ? 1 : -1; br.visible = false; F.brows.push(br); });
    const mo = new T.Group(); mo.position.set(0, 1.0, 0.74); b.add(mo); F.mouth = mo;
    F.smile = put(mo, TOR(0.4, 0.03, '#2b1d16', Math.PI), [0, 0.3, 0], 1, [0, 0, Math.PI]); F.frown = put(mo, TOR(0.4, 0.03, '#2b1d16', Math.PI), [0, -0.1, 0]); F.open = put(mo, SPH(0.15, '#a8323e'), [0, 0, 0], [1.6, 0.6, 0.3]);
    R.userData.face = F; setMood(R, 'angry'); return R;
  };
  B.dryreed = () => {
    const R = rig({ h: 1.9 }), b = R.userData.body;
    for (let i = 0; i < 5; i++) put(b, CYL(0.05, 0.07, 1.4, '#d9c27a', { roughness: 0.9 }), [-0.16 + i * 0.08, 0.7, (i % 2) * 0.05], 1, [0, 0, (i - 2) * 0.05]);
    put(b, CYL(0.2, 0.24, 0.9, '#c9b064', { roughness: 0.9 }), [0, 0.75, 0]);
    [[0, 1.55, 0.22], [-0.12, 1.75, 0.18], [0.12, 1.72, 0.2], [0, 1.9, 0.16]].forEach(([x, y, r]) => put(b, SPH(r, '#f2e8c8', { roughness: 1 }), [x, y, 0]));
    [-1, 1].forEach(s => { const a = new T.Group(); a.position.set(s * 0.2, 0.9, 0); a.rotation.z = s * 1.1; b.add(a); put(a, CONE(0.08, 0.7, '#c9b064'), [0, 0.35, 0], [1, 1, 0.3]); R.userData.arms.push(a); });
    blobFace(R, b, { x: 0, y: 1.0, z: 0, r: 0.21 }, { sp: 0.08, er: 0.045, light: 0 });
    return R;
  };
  B.hanbal = () => {
    const R = rig({ h: 2 }), b = R.userData.body, c = '#e8714a';
    put(b, SPH(0.15, c), [-0.25, 0.12, 0.05], [1, 0.7, 1.2]); put(b, SPH(0.15, c), [0.25, 0.12, 0.05], [1, 0.7, 1.2]);
    put(b, SPH(0.75, c, { roughness: 0.85 }), [0, 0.9, 0]);
    put(b, SPH(0.38, '#5fc0f0', { transparent: true, opacity: 0.85, roughness: 0.05 }), [0, 0.72, 0.42], [1, 0.8, 0.5]);
    for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; put(b, CONE(0.14, 0.55, i % 2 ? '#ffd84a' : '#ff6a1a', GLOW(i % 2 ? '#ffb02e' : '#ff4a1a', 1.3)), [Math.sin(a) * 0.5, 1.6 + Math.cos(a) * 0.12, -0.1], 1, [0, 0, -a * 0.8]); }
    [-1, 1].forEach(s => arm(R, s * 0.72, 1.0, 0.25, 0.1, c, c, s));
    const e = put(b, SPH(0.2, '#ffffff'), [0, 1.15, 0.64], [1, 1, 0.5]);
    put(b, SPH(0.11, '#ff8a1a'), [0, 1.15, 0.72], [1, 1, 0.4]); put(b, SPH(0.055, '#1a1010'), [0, 1.15, 0.76], [1, 1, 0.4]);
    put(b, BOX(0.42, 0.06, 0.05, '#2b1d16'), [0, 1.42, 0.62], 1, [0, 0, 0.15]);
    const mo = new T.Group(); mo.position.set(0, 0.92, 0.72); b.add(mo);
    const F = { eyes: [], brows: [], er: 0.1, base: 'angry', mouth: mo };
    F.smile = put(mo, TOR(0.14, 0.025, '#2b1d16', Math.PI), [0, 0.04, 0], 1, [0, 0, Math.PI]); F.frown = put(mo, TOR(0.14, 0.025, '#2b1d16', Math.PI), [0, -0.03, 0]); F.open = put(mo, SPH(0.08, '#a8323e'), [0, 0, 0], [1.4, 0.8, 0.3]);
    R.userData.face = F; void e; setMood(R, 'angry'); return R;
  };
  B.shadowwolf = () => {
    const R = rig({ h: 1.4 }), b = R.userData.body, f = '#3a3d55';
    put(b, CAP(0.28, 0.6, f), [0, 0.62, -0.1], 1, [Math.PI / 2, 0, 0]);
    [[-0.17, 0.2], [0.17, 0.2], [-0.17, -0.4], [0.17, -0.4]].forEach(([x, z]) => { const l = new T.Group(); l.position.set(x, 0.5, z); b.add(l); put(l, CYL(0.07, 0.06, 0.48, f), [0, -0.24, 0]); R.userData.legs.push(l); });
    put(b, CONE(0.12, 0.6, f), [0, 0.85, -0.65], 1, [-0.9, 0, 0]);
    const head = new T.Group(); b.add(head);
    put(head, SPH(0.3, f), [0, 1.0, 0.36]);
    put(head, CONE(0.15, 0.36, f), [0, 0.92, 0.7], 1, [Math.PI / 2, 0, 0]);
    put(head, SPH(0.05, '#0a0a0f'), [0, 0.92, 0.88]);
    [-1, 1].forEach(s => put(head, CONE(0.1, 0.3, f), [s * 0.16, 1.3, 0.3], 1, [0, 0, -s * 0.25]));
    for (let i = 0; i < 5; i++) put(b, SPH(0.18, '#22243a', { transparent: true, opacity: 0.5, roughness: 1 }), [Math.sin(i * 2) * 0.6, 0.12, -0.6 + i * 0.3]);
    R.userData.face = face(head, { x: 0, y: 1.0, z: 0.36, r: 0.3 }, { sp: 0.12, er: 0.055, blush: false });
    R.userData.face.eyes.forEach(({ ball }) => ball.material = mat('#ffe14a', GLOW('#ffd000', 1.3)));
    R.userData.face.base = 'angry'; setMood(R, 'angry'); return R;
  };
  B.mudmole = () => {
    const R = rig({ h: 1.3 }), b = R.userData.body;
    put(b, CAPSPH(0.75, 0.5, '#8a6440', { roughness: 0.95 }), [0, 0, 0], [1, 0.45, 1]);
    put(b, SPH(0.4, '#7d6a5f'), [0, 0.6, 0], [1, 1.15, 0.9]);
    put(b, SPH(0.1, '#ff9aa8'), [0, 0.62, 0.38], [1.3, 1, 0.8]);
    put(b, TOR(0.28, 0.04, '#6b4a2a'), [0, 0.9, 0.05], 1, [Math.PI / 2 + 0.3, 0, 0]);
    [-1, 1].forEach(s => { put(b, CYL(0.09, 0.09, 0.05, '#bfe6ff', { roughness: 0.1 }), [s * 0.13, 0.98, 0.3], 1, [Math.PI / 2 - 0.3, 0, 0]); for (let i = 0; i < 3; i++) put(b, CONE(0.035, 0.16, '#f2d0c0'), [s * (0.42 + i * 0.05), 0.45 + i * 0.03, 0.25], 1, [1.2, 0, s * 0.3]); });
    blobFace(R, b, { x: 0, y: 0.6, z: 0, r: 0.4 }, { sp: 0.13, er: 0.04, light: 0, ey: 0.08 });
    return R;
  };
  B.rollrock = () => {
    const R = rig({ h: 1.4 }), b = R.userData.body;
    put(b, ROCK(0.66, '#a8a39a'), [0, 0.66, 0]);
    put(b, CAPSPH(0.5, 0.25, '#7fbf55'), [-0.15, 1.05, 0], [1, 0.6, 1]);
    const F = { eyes: [], brows: [], er: 0.08, base: 'angry' };
    [-1, 1].forEach(s => { const e = new T.Group(); e.position.set(s * 0.2, 0.75, 0.56); b.add(e); const ball = put(e, SPH(0.08, '#ff5a3a', GLOW('#ff3a1a', 1)), [0, 0, 0], [1, 0.6, 0.5]); F.eyes.push({ e, ball, hl: put(e, SPH(0.02, '#fff'), [0, 0.02, 0.03]) }); const br = new T.Group(); br.position.set(s * 0.2, 0.88, 0.56); b.add(br); put(br, BOX(0.22, 0.05, 0.05, '#2b1d16'), [0, 0, 0]); br.userData.s = s; F.brows.push(br); });
    const mo = new T.Group(); mo.position.set(0, 0.5, 0.6); b.add(mo); F.mouth = mo;
    F.smile = put(mo, TOR(0.12, 0.025, '#2b1d16', Math.PI), [0, 0.03, 0], 1, [0, 0, Math.PI]); F.frown = put(mo, TOR(0.12, 0.025, '#2b1d16', Math.PI), [0, -0.03, 0]); F.open = put(mo, SPH(0.06, '#3a2020'), [0, 0, 0], [1.4, 1, 0.3]);
    R.userData.face = F; setMood(R, 'angry'); return R;
  };
  B.ironpede = () => {
    const R = rig({ h: 1.6 }), b = R.userData.body, iron = { metalness: 0.55, roughness: 0.35 };
    const seg = [[0, 0.22, -0.8], [0, 0.32, -0.45], [0, 0.48, -0.12], [0, 0.72, 0.12], [0, 1.0, 0.25]];
    seg.forEach(([x, y, z], i) => { put(b, SPH(0.24 - i * 0.01, '#b8c2cc', iron), [x, y, z]); if (i < 4) [-1, 1].forEach(s => put(b, CYL(0.025, 0.02, 0.4, '#5a6470', iron), [s * 0.3, y - 0.12, z], 1, [0, 0, s * 0.9])); });
    const head = new T.Group(); b.add(head);
    put(head, SPH(0.3, '#c9d1d8', iron), [0, 1.3, 0.35]);
    [-1, 1].forEach(s => { put(head, CONE(0.05, 0.3, '#d3a43a', iron), [s * 0.12, 1.12, 0.62], 1, [1.9, 0, -s * 0.4]); put(head, CYL(0.012, 0.012, 0.5, '#5a6470'), [s * 0.12, 1.65, 0.3], 1, [-0.4, 0, -s * 0.5]); });
    R.userData.face = face(head, { x: 0, y: 1.3, z: 0.35, r: 0.29 }, { sp: 0.11, er: 0.055, blush: false });
    R.userData.face.eyes.forEach(({ ball }) => ball.material = mat('#ff3b3b', GLOW('#ff2020', 1)));
    R.userData.face.base = 'angry'; setMood(R, 'angry'); return R;
  };
  B.inktree = () => {
    const R = rig({ h: 3.2 }), b = R.userData.body;
    for (let i = 0; i < 5; i++) { const a = i * 1.256; put(b, CONE(0.14, 0.8, '#3a2c24'), [Math.cos(a) * 0.5, 0.1, Math.sin(a) * 0.5], 1, [Math.sin(a) * 1.3, 0, -Math.cos(a) * 1.3]); }
    put(b, CYL(0.42, 0.65, 2.0, '#3e3029', { roughness: 0.95 }), [0, 1.0, 0]);
    [[-0.5, 2.1, 0.7], [0.5, 2.2, -0.7], [0, 2.4, 0]].forEach(([x, y, r]) => put(b, CYL(0.08, 0.16, 1.0, '#3e3029'), [x * 0.6, y - 0.1, 0], 1, [0, 0, r]));
    [[-0.85, 2.5, 0.6], [0.85, 2.6, 0.62], [0, 3.0, 0.75], [-0.35, 2.4, 0.5], [0.4, 2.3, 0.5]].forEach(([x, y, r]) => put(b, SPH(r, '#1e2030', { roughness: 0.2 }), [x, y, 0]));
    for (let i = 0; i < 6; i++) put(b, LATHE('idrop', [[0, 0], [0.06, 0.08], [0.04, 0.16], [0, 0.22]], INK, { roughness: 0.15 }), [-0.9 + i * 0.36, 1.9 - (i % 2) * 0.15, 0.4], [1, -1, 1]);
    const F = { eyes: [], brows: [], er: 0.1, base: 'angry' };
    [-1, 1].forEach(s => { const e = new T.Group(); e.position.set(s * 0.18, 1.35, 0.5); b.add(e); const ball = put(e, SPH(0.1, '#c8ff5a', GLOW('#a0ff20', 1.3)), [0, 0, 0], [1.2, 0.6, 0.4]); F.eyes.push({ e, ball, hl: put(e, SPH(0.02, '#fff'), [0, 0, 0.04]) }); const br = new T.Group(); br.position.set(s * 0.18, 1.5, 0.5); b.add(br); put(br, BOX(0.26, 0.06, 0.06, '#120d0b'), [0, 0, 0]); br.userData.s = s; F.brows.push(br); });
    const mo = new T.Group(); mo.position.set(0, 1.0, 0.55); b.add(mo); F.mouth = mo;
    F.smile = put(mo, TOR(0.15, 0.03, '#120d0b', Math.PI), [0, 0.03, 0], 1, [0, 0, Math.PI]); F.frown = put(mo, TOR(0.15, 0.03, '#120d0b', Math.PI), [0, -0.03, 0]); F.open = put(mo, SPH(0.12, '#120d0b'), [0, 0, 0], [1.5, 0.8, 0.3]);
    R.userData.face = F; setMood(R, 'angry'); return R;
  };
  B.eraser = () => {
    const R = rig({ h: 2.3 }), b = R.userData.body;
    leg(R, -0.3, 0.34, 0.12, 0.16, '#f2c6ce', '#d99aa6'); leg(R, 0.3, 0.34, 0.12, 0.16, '#f2c6ce', '#d99aa6');
    put(b, BOX(1.2, 1.6, 0.8, '#ffd6dd', { roughness: 0.8 }), [0, 1.2, 0]);
    put(b, BOX(1.24, 0.6, 0.84, '#4a9cf0', { roughness: 0.6 }), [0, 0.9, 0]);
    const lbl = new T.Mesh(geo('erlbl', () => new T.PlaneGeometry(1.0, 0.45)), new T.MeshStandardMaterial({ map: textTex('지우개', { w: 256, h: 128, size: 70, font: 'Jua, sans-serif', weight: 400 }), transparent: true, roughness: 0.6 }));
    lbl.position.set(0, 0.9, 0.43); b.add(lbl);
    put(b, BOX(1.1, 0.06, 0.7, '#9a8f96'), [0, 2.0, 0]);
    [-1, 1].forEach(s => arm(R, s * 0.66, 1.4, 0.35, 0.14, '#ffd6dd', '#ffd6dd', s));
    R.userData.face = face(b, { x: 0, y: 1.6, z: 0.1, r: 0.42 }, { sp: 0.2, er: 0.08, blush: false }); R.userData.face.base = 'angry'; setMood(R, 'angry'); return R;
  };
  B.inkcrow = () => {
    const R = rig({ h: 1.3, float: 1 }), b = R.userData.body, f = '#2a2c3a';
    put(b, SPH(0.32, f), [0, 0.8, -0.1], [1, 0.9, 1.3]);
    const head = new T.Group(); b.add(head);
    put(head, SPH(0.24, f), [0, 1.08, 0.25]);
    put(head, CONE(0.08, 0.3, '#b8b3a0'), [0, 1.04, 0.55], 1, [Math.PI / 2, 0, 0]);
    put(b, CONE(0.14, 0.45, f), [0, 0.8, -0.6], [1, 1, 0.4], [-Math.PI / 2, 0, 0]);
    [-1, 1].forEach(s => { const w = new T.Group(); w.position.set(s * 0.25, 0.9, -0.1); b.add(w); put(w, BOX(0.8, 0.05, 0.36, f), [s * 0.4, 0.05, 0], 1, [0, 0, s * 0.25]); R.userData.wings.push(w); });
    R.userData.face = face(head, { x: 0, y: 1.08, z: 0.25, r: 0.23 }, { sp: 0.1, er: 0.045, blush: false });
    R.userData.face.eyes.forEach(({ ball }) => ball.material = mat('#ff3b3b', GLOW('#ff2020', 1)));
    R.userData.face.base = 'angry'; setMood(R, 'angry'); return R;
  };
  B.thundercloud = () => {
    const R = rig({ h: 1.5, float: 1 }), b = R.userData.body;
    [[0, 1.0, 0.45], [-0.4, 0.9, 0.32], [0.42, 0.92, 0.34], [-0.2, 1.25, 0.3], [0.22, 1.22, 0.32]].forEach(([x, y, r]) => put(b, SPH(r, '#8a93a6', { roughness: 0.95 }), [x, y, 0]));
    const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(0.12, 0); sh.lineTo(0.04, -0.2); sh.lineTo(0.14, -0.2); sh.lineTo(-0.06, -0.5); sh.lineTo(0, -0.26); sh.lineTo(-0.1, -0.26); sh.closePath();
    const bg = geo('bolt', () => new T.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }));
    [-0.25, 0.25].forEach(x => { const m = new T.Mesh(bg, mat('#ffe04a', GLOW('#ffd000', 1.5))); m.position.set(x, 0.6, 0); b.add(m); });
    blobFace(R, b, { x: 0, y: 1.0, z: 0, r: 0.45 }, { sp: 0.15, er: 0.06, light: 0 });
    return R;
  };
  B.inkknight = () => {
    const R = rig({ h: 2.0 }), b = R.userData.body, k = '#3a3e52', mt = { metalness: 0.5, roughness: 0.35 };
    leg(R, -0.15, 0.45, 0.25, 0.11, k, '#22242e'); leg(R, 0.15, 0.45, 0.25, 0.11, k, '#22242e');
    put(b, CYL(0.3, 0.36, 0.6, k, mt), [0, 0.8, 0]);
    put(b, SPH(0.36, k, mt), [0, 1.42, 0]);
    put(b, BOX(0.5, 0.06, 0.05, '#bfe8ff', GLOW('#80d0ff', 1.5)), [0, 1.42, 0.34]);
    put(b, CONE(0.08, 0.5, INK), [0, 1.9, -0.05], 1, [-0.4, 0, 0]);
    const aL = arm(R, -0.38, 1.08, 0.28, 0.09, k, k, -1);
    const sm = new T.Mesh(geo('kshield', () => new T.CylinderGeometry(0.32, 0.32, 0.06, 6)), mat(k, mt)); sm.rotation.set(Math.PI / 2, 0, 0); sm.position.set(-0.05, -0.35, 0.25); sm.castShadow = true; aL.add(sm);
    const sym = new T.Mesh(geo('kpl', () => new T.PlaneGeometry(0.4, 0.4)), new T.MeshStandardMaterial({ map: textTex('墨', { color: '#e6e0cc' }), transparent: true })); sym.position.set(-0.05, -0.35, 0.29); aL.add(sym);
    const aR = arm(R, 0.38, 1.08, 0.28, 0.09, k, k, 1);
    put(aR, CYL(0.035, 0.035, 0.5, '#4a3426'), [0, -0.4, 0.15], 1, [1.2, 0, 0]);
    put(aR, CONE(0.09, 0.7, INK, { roughness: 0.2 }), [0, -0.25, 0.65], 1, [1.2 + Math.PI, 0, 0]);
    R.userData.face = null; return R;
  };

  // ---------- 애니메이션 ----------
  function tick(m, t, moving, o) {
    const u = m.userData, ph = u.phase || 0;
    if (!u.body) return;
    o = o || {};
    const dt = Math.min(0.1, o.dt || 1 / 60), b = u.body;
    // 눈 깜빡임
    const F = u.face;
    if (F && F.eyes && F.eyes.length && (u.mood === 'normal' || u.mood === 'angry' || u.mood === 'sad' || u.mood === 'grin' || !u.mood)) {
      if (u.blinkAt === undefined) u.blinkAt = t + 1 + Math.random() * 3;
      const closing = t > u.blinkAt && t < u.blinkAt + 0.13;
      const blink=closing?Math.sin(Math.PI*(t-u.blinkAt)/.13):0;
      F.eyes.forEach(({ball,hl})=>{
        if(ball.userData.sy===undefined)ball.userData.sy=ball.scale.y;
        ball.scale.y=ball.userData.sy*(1-.93*blink);
        if(hl&&hl.parent!==ball)hl.scale.y=1-.95*blink;
      });
      if (t > u.blinkAt + 0.13) u.blinkAt = t + 2 + Math.random() * 3.5;
    }
    if (u.blob) { const sy = m.scale.y || 1, hgt = Math.max(0, m.position.y); u.blob.position.y = (.052 - hgt) / sy; u.blob.material.opacity = Math.max(0.4, 1 - hgt * 0.35); }
    // 움직임 정도와 빠르기를 부드럽게 바꾼다 (갑자기 출발하거나 멈추지 않게)
    const tgt = moving ? 1 : 0; u.mv = u.mv === undefined ? tgt : u.mv + (tgt - u.mv) * Math.min(1, dt * 9);
    const sp0 = moving ? (o.speed === undefined ? 1 : o.speed) : 0; u.sp = u.sp === undefined ? sp0 : u.sp + (sp0 - u.sp) * Math.min(1, dt * 6);
    const k = u.mv, run = Math.max(0, Math.min(1, (u.sp - 1.15) / 0.45)), ride = o.ride || null;
    const rate = ride ? 3.5 : 8.5 * Math.max(0.65, Math.min(2.1, u.sp || 0.65));
    let advance = dt * rate * k;
    if(ride!=='kick'||!moving) u.kickDistance=-.232;
    else {
      const d=(u.kickDistance??-.232)+(o.distance??dt*6.6);
      u.kickDistance=d>3.232?d-6.464:d;
    }
    if (ride === 'bike' && o.distance != null) advance = o.distance * 1.05;
    else if (!ride && u.stepLegs && o.distance != null) {
      u.stepLength = Math.max(.37, .735*Math.min(1,u.sp+.1)) + .47*Math.max(0,Math.min(1,(u.sp-1)/.6));
      advance = Math.PI * o.distance / u.stepLength;
    }
    // 보드에서 발을 구르는 동작은 출발 때만, 미끄러지는 동안은 두 발을 판 위에 둔다.
    if(ride!=='skate'||(!moving && k<.04)) u.launch=0;
    else u.launch=Math.min(1,(u.launch||0)+dt/.78);
    u.gait = (u.gait || 0) + advance;
    const g = u.gait, sw = Math.sin(g), turn = Math.max(-3, Math.min(3, o.turn || 0));
    if (!u.base) u.base = { arms: u.arms.map(a => a.rotation.z), legs: u.legs.map(l => l.rotation.z) };
    let bodyY = 0, lean = 0, roll = 0, yaw = 0, sy = 1 + Math.sin(t * 2.6 + ph) * 0.018 * (1 - k), headX = 0, headY = o.look || 0, headZ = Math.sin(t * 1.3 + ph) * 0.05 * (1 - k);
    const legX = [0, 0], legZ = [0, 0], armX = [Math.sin(t * 2 + ph) * 0.05 * (1 - k), Math.sin(t * 2 + ph + 1) * 0.05 * (1 - k)], armZ = [0, 0];
    if (u.float) { bodyY = 0.12 + Math.sin(t * 2.2 + ph) * 0.08; lean = 0.18 * k; roll = -turn * 0.08; }
    else if (ride === 'bike') {
      bodyY = .198 + .009 * Math.abs(sw) * k; lean = .125; roll = -turn * .038;
      legX[0] = -.65 + sw*.4; legX[1] = -.65 - sw*.4;
      armX[0] = armX[1] = -1.36; armZ[0] = .25; armZ[1] = -.25;
      headX = -.11;
    } else if (ride === 'kick') {
      const push = Math.max(0,1-Math.abs(u.kickDistance)*.93) * k;
      bodyY = .184 - push*.024; lean = .078 + push*.034; roll = -turn * .038;
      legX[0] = -.17; legX[1] = .08 + k * (.25 - .48 * Math.cos(g));
      armX[0] = armX[1] = -1.4; armZ[0] = .25; armZ[1] = -.25;
      headX = -.082;
    } else if (ride === 'skate') {
      const push = Math.sin(Math.PI*u.launch)**2;
      bodyY = .193 - .014*k - push*.082; lean = .055 + push*.115;
      yaw = 1.33 - push*.73; roll = -turn * .069 - push*.076;
      legZ[0] = -.19; legZ[1] = .19;
      const balance = .39 + .66*k;
      armZ[0] = -balance + .12*Math.sin(t*2.1);
      armZ[1] = balance + .12*Math.sin(t*2.1+1.3);
      armX[0] -= turn*.1; armX[1] += turn*.1;
      headY -= .84*yaw;
    }
    else if (!u.legs.length && !u.arms.length) {
      // 다리 없는 녀석(먹방울 같은)은 통통 튀며 다닌다
      const hop = Math.abs(Math.sin(g * 0.75)); bodyY = hop * 0.28 * k; sy += (hop - 0.45) * 0.22 * k; lean = 0.1 * k;
    } else {
      const amp = 0.5 + 0.38 * run;
      bodyY = Math.abs(sw) * (0.045 + 0.05 * run) * k;
      lean = (0.05 + 0.15 * run) * k; roll = -turn * 0.05 * k + sw * 0.035 * k; yaw = sw * 0.08 * k;
      sy += Math.cos(g * 2) * 0.03 * k;
      legX[0] = sw * amp * k; legX[1] = -sw * amp * k;
      armX[0] = armX[0] - sw * (0.6 + 0.35 * run) * k; armX[1] = armX[1] + sw * (0.6 + 0.35 * run) * k;
      armZ[0] = -0.18 * run * k; armZ[1] = 0.18 * run * k; headX = -lean * 0.5;
    }
    // 자세 (멈춰 있을 때, 기어가기는 움직일 때도)
    const pose = !ride && !u.float && u.legs.length && (k < 0.3 || o.pose === 'crawl') ? o.pose : null;
    if (pose) {
      const tw = Math.sin(t * 6 + ph);
      if (pose === 'sit' || pose === 'eat' || pose === 'read') { bodyY = o.seatY ?? 0.12; lean = -0.06; legX[0] = legX[1] = -1.45; armX[0] = armX[1] = -0.55; armZ[0] = 0.15; armZ[1] = -0.15; if (pose === 'eat') { armX[1] = -1.9 - Math.max(0, Math.sin(t * 4 + ph)) * 0.5; headX = 0.1; } if (pose === 'read') { armX[0] = armX[1] = -1.15; armZ[0] = 0.35; armZ[1] = -0.35; headX = 0.28; } }
      else if (pose === 'lie') { bodyY = o.lieY ?? 0.66; lean = -Math.PI / 2; legX[0] = legX[1] = 0; armZ[0] = -0.15; armZ[1] = 0.15; headX = 0; headZ = Math.sin(t * 0.8 + ph) * 0.03; sy = 1 + Math.sin(t * 1.6 + ph) * 0.02; }
      else if (pose === 'cook') { lean = 0.1; armX[0] = -1.15; armX[1] = -1.1 + Math.sin(t * 6) * 0.22; armZ[1] = -0.25 + Math.cos(t * 6) * 0.2; headX = 0.25; }
      else if (pose === 'sweep') { lean = 0.18; yaw = Math.sin(t * 3 + ph) * 0.2; armX[0] = armX[1] = -0.7; armZ[0] = 0.25 + Math.sin(t * 3 + ph) * 0.35; armZ[1] = -0.25 + Math.sin(t * 3 + ph) * 0.35; headX = 0.2; }
      else if (pose === 'water') { lean = 0.16; armX[1] = -1.0; armZ[1] = -0.35 + Math.sin(t * 1.5) * 0.1; armX[0] = -0.3; headX = 0.3; }
      else if (pose === 'write') { lean = 0.22; armX[1] = -1.0 + Math.sin(t * 2.2) * 0.15; armZ[1] = -0.3 + Math.sin(t * 3.1) * 0.15; armX[0] = -0.4; headX = 0.35; }
      else if (pose === 'clip') { armX[0] = -1.1; armZ[0] = 0.4; armX[1] = -0.9 + Math.sin(t * 3) * 0.1; armZ[1] = -0.35; headX = 0.3; }
      else if (pose === 'hammer') { lean = 0.12; armX[1] = -1.6 - Math.max(0, Math.sin(t * 5)) * 1.0; armX[0] = -0.9; headX = 0.3; }
      else if (pose === 'jump') { const j = Math.abs(Math.sin(t * 5 + ph)); bodyY = j * 0.28; armZ[0] = -0.7 - Math.sin(t * 10) * 0.3; armZ[1] = 0.7 + Math.sin(t * 10) * 0.3; armX[0] = armX[1] = Math.sin(t * 10) * 0.6; sy = 1 + (j - 0.5) * 0.08; }
      else if (pose === 'play') { bodyY = -0.22; legX[0] = -1.5; legX[1] = -1.4; armX[0] = -0.9 + tw * 0.25; armX[1] = -0.9 - tw * 0.25; headX = 0.3; }
      else if (pose === 'cry') { bodyY = Math.abs(Math.sin(t * 9)) * 0.04; armX[0] = armX[1] = -2.3; armZ[0] = 0.45; armZ[1] = -0.45; headX = 0.25; roll = Math.sin(t * 18) * 0.05; }
      else if (pose === 'angry') { bodyY = Math.abs(Math.sin(t * 8)) * 0.06; lean = -0.06; armZ[0] = -0.9; armZ[1] = 0.9; armX[0] = armX[1] = 0.35; headY += Math.sin(t * 6) * 0.25; }
      else if (pose === 'cheer') { const j = Math.abs(Math.sin(t * 7)); bodyY = j * 0.22; armZ[0] = -2.5 - j * 0.2; armZ[1] = 2.5 + j * 0.2; }
      else if (pose === 'tv') { bodyY = o.seatY ?? 0.12; lean = -0.12; legX[0] = legX[1] = -1.45; armX[0] = armX[1] = -0.3; headX = -0.05; }
      else if (pose === 'crawl') { bodyY = -0.18; lean = 0.95; const c2 = Math.sin(g * 0.9) * k; armX[0] = -1.4 + c2 * 0.4; armX[1] = -1.4 - c2 * 0.4; legX[0] = 0.9 - c2 * 0.3; legX[1] = 0.9 + c2 * 0.3; headX = -0.7; }
    }
    if (o.sleep && F && F.eyes) F.eyes.forEach(({ ball }) => { if (ball.userData.sy === undefined) ball.userData.sy = ball.scale.y; ball.scale.y = ball.userData.sy * 0.1; });
    // 서 있을 때 가끔 하는 행동: 두리번, 기지개, 깡충, 몸 흔들기, 손 흔들기
    if (!pose && !ride && !u.float && u.arms.length >= 2 && k < 0.08) {
      if (u.idleAt === undefined) u.idleAt = t + 2 + Math.random() * 6;
      if(o.wave&&!u.act){
        const nod=['elder','guard','smith','scientist','ranger','dad'].includes(u.id);
        u.act={k:nod?'nod':'wave',t0:t,d:nod?1.16:1.55};
      }
      if (!u.act && t > u.idleAt && !o.still) { const ks=u.human&&!['kong','sib','kid','baby'].includes(u.id)?['look','sway','look','nod']:['look','stretch','hop','sway','look']; u.act = { k: ks[Math.floor(Math.random() * ks.length)], t0: t, d: 1.6 + Math.random() * 0.6 }; }
      if (u.act) {
        const q = (t - u.act.t0) / u.act.d;
        if (q >= 1) { u.act = null; u.idleAt = t + 4 + Math.random() * 7; }
        else {
          const e = Math.sin(q * Math.PI);
          if(u.act.k==='nod'){headX+=.235*e;lean+=.058*e;armX[1]-=.385*e}
          else if (u.act.k === 'wave') { armZ[1] += e * 2.5 + Math.sin(q * 28) * 0.3 * e; armX[1] -= 0.3 * e; headZ += 0.1 * e; }
          else if (u.act.k === 'look') headY += Math.sin(q * Math.PI * 2) * 0.65 * e;
          else if (u.act.k === 'stretch') { armZ[0] -= 2.6 * e; armZ[1] += 2.6 * e; sy += 0.05 * e; headX -= 0.25 * e; }
          else if (u.act.k === 'hop') { bodyY += Math.max(0, Math.sin(q * Math.PI * 2)) * 0.22; sy += Math.cos(q * Math.PI * 4) * 0.04; }
          else if (u.act.k === 'sway') roll += Math.sin(q * Math.PI * 4) * 0.09 * e;
        }
      }
    } else if (k > 0.3) u.act = null;
    if(u.hip && (pose==='sit'||pose==='eat'||pose==='read'))bodyY-=u.hip-.42;
    b.position.y = bodyY; b.rotation.set(lean, yaw, roll, ride ? 'ZXY' : 'XYZ');
    b.scale.y = sy; b.scale.x = b.scale.z = 1 - (sy - 1) * 0.6;
    u.legs.forEach((l, i) => { l.rotation.x = legX[i % 2]; l.rotation.z = (u.base.legs[i] || 0) + legZ[i % 2]; });
    u.arms.forEach((a, i) => { a.rotation.x = armX[i % 2]; a.rotation.z = (u.base.arms[i] || 0) + armZ[i % 2]; });
    if (u.head) {
      const approach=(u.human||u.animateArt)&&!pose&&!ride;
      const up=approach?(o.pitch||0):0;
      const lead=approach?turn*.049*k:0;
      (u.neck||u.head).rotation.set(headX+up+.04*k+Math.sin(t*.9+ph)*.03*(1-k),headY+lead,headZ);
    }
    if (u.animateArt) u.animateArt(t, o, turn);
    if ((u.human||u.animateArt) && F?.eyes) {
      // 먼저 눈동자, 뒤이어 목과 몸통이 돌아간다. 양쪽 눈의 기준점을 매번 복구한다.
      const gaze=pose||o.sleep||ride ? 0 : Math.max(-1,Math.min(1,(o.look||0)*2.5+turn*k*.22));
      u.eyeTurn=(u.eyeTurn||0)+(gaze-(u.eyeTurn||0))*(1-Math.exp(-dt*18));
      for(const {e} of F.eyes) {
        e.userData.restX ??= e.position.x;
        e.position.x=e.userData.restX+F.er*.19*u.eyeTurn;
      }
    }
    u.wings.forEach((w, i) => { w.rotation.x = Math.sin(t * (u.float ? 8 + k * 4 : 2) + ph) * 0.4 * (i ? -1 : 1); });
    if (u.tail) u.tail.rotation.z = Math.sin(t * (3 + k * 6) + ph) * (0.15 + k * 0.15);
    if (u.flame) u.flame.scale.set(1 + Math.sin(t * 13) * 0.12, 1 + Math.sin(t * 9) * 0.18, 1);
    if (u.orbs) u.orbs.rotation.y = t * 0.8;
    if (u.fishTail) { u.fishTail.rotation.y = Math.sin(t * (6 + k * 6) + ph) * 0.5; b.rotation.y = Math.sin(t * (6 + k * 6) + ph + 1.2) * 0.08; }
    if (u.flap) u.flap.forEach(w => { const a = u.flapFast ? Math.sin(t * 38 + ph) * 0.35 : 0.35 + Math.sin(t * 13 + ph) * 0.75; w.rotation.z = -w.userData.side * a; });
    // 악당의 기운: 발밑의 보랏빛이 숨 쉬듯 번지고, 먹물 방울이 둘레를 돈다
    if (u.vfx) {
      const v = u.vfx; v.aura.material.opacity = 0.5 + Math.sin(t * 2.6 + ph) * 0.15; v.aura.scale.setScalar(v.r * (2.5 + Math.sin(t * 2.6 + ph) * 0.2));
      v.motes.forEach((d, i) => { const a = t * 1.3 + i * Math.PI * 2 / v.motes.length + ph; d.position.set(Math.cos(a) * v.r * 0.95, v.h * 0.45 + Math.sin(t * 2.2 + i * 1.7) * 0.18, Math.sin(a) * v.r * 0.95); });
    }
  }
  // ---------- 물고기 ----------
  const FISHV = {
    pirami: { col: '#9fb8c8', belly: '#f2f4f0', fin: '#e88a6a', len: 1, stripe: '#6a8aa0' },
    songsari: { col: '#c8c2a0', belly: '#f4f0e0', fin: '#c8c2a0', len: 0.7, tall: 0.9 },
    bungeo: { col: '#b8963a', belly: '#e8d8a0', fin: '#8a6a2a', len: 0.95, tall: 1.35 },
    mikkuraji: { col: '#8a6a3a', belly: '#c8b080', fin: '#8a6a3a', len: 1.7, tall: 0.6, thin: 0.8, whisk: 1 },
    swiri: { col: '#e8e0c8', belly: '#f8f4e8', fin: '#f2b630', len: 1.05, stripe: '#3a3a4a', stripe2: '#f2b630' },
    goldcarp: { col: '#f2b630', belly: '#ffe9a8', fin: '#ff8a3a', len: 1.2, tall: 1.2, whisk: 1, metal: 1 }
  };
  Object.entries(FISHV).forEach(([k, sp]) => { B['fish_' + k] = () => {
    const R = rig({ h: 0.5 }), b = R.userData.body, L = sp.len || 1, th = sp.thin || 1, tl = sp.tall || 1, mo = sp.metal ? { metalness: 0.55, roughness: 0.25 } : { roughness: 0.35 };
    put(b, SPH(0.3, sp.col, mo), [0, 0.32, 0], [0.42 * th, 0.5 * tl, 1.0 * L]);
    put(b, SPH(0.3, sp.belly, { roughness: 0.45 }), [0, 0.26, 0.02], [0.37 * th, 0.33 * tl, 0.88 * L]);
    if (sp.stripe) [-1, 1].forEach(sd => { put(b, SPH(0.3, sp.stripe), [sd * 0.115 * th, 0.34, -0.02], [0.03, 0.1 * tl, 0.8 * L]); if (sp.stripe2) put(b, SPH(0.3, sp.stripe2), [sd * 0.118 * th, 0.28, -0.02], [0.02, 0.05 * tl, 0.7 * L]); });
    const tail = new T.Group(); tail.position.set(0, 0.32, -0.28 * L); b.add(tail);
    put(tail, SPH(0.3, sp.fin), [0, 0.05, -0.1], [0.05, 0.36 * tl, 0.32], [0.5, 0, 0]); put(tail, SPH(0.3, sp.fin), [0, -0.05, -0.1], [0.05, 0.36 * tl, 0.32], [-0.5, 0, 0]);
    put(b, SPH(0.3, sp.fin), [0, 0.48 * (0.6 + 0.4 * tl), -0.02], [0.03, 0.22, 0.42 * L], [0.25, 0, 0]);
    [-1, 1].forEach(sd => { put(b, SPH(0.055, '#ffffff'), [sd * 0.1 * th, 0.36, 0.2 * L]); put(b, SPH(0.032, '#1d1714', { roughness: 0.1 }), [sd * 0.13 * th, 0.37, 0.215 * L]); put(b, SPH(0.3, sp.fin), [sd * 0.12 * th, 0.24, 0.06], [0.03, 0.1, 0.18], [0, 0, sd * 0.6]); });
    if (sp.whisk) [-1, 1].forEach(sd => put(b, CAP(0.012, 0.12, sp.col), [sd * 0.06, 0.27, 0.29 * L], 1, [1.2, sd * 0.4, 0]));
    R.userData.fishTail = tail; R.userData.swim = true; return R;
  }; });
  // ---------- 곤충 ----------
  const wingMat = c => mat(c, { roughness: 0.6, side: T.DoubleSide });
  function wingPair(b, y, z, front, back, sc = 1, spots) {
    const W2 = [];
    [-1, 1].forEach(sd => { const g = new T.Group(); g.position.set(0, y, z); b.add(g); W2.push(g);
      const f = new T.Mesh(geo('wingF', () => new T.CircleGeometry(0.2, 18)), wingMat(front)); f.position.set(sd * 0.2 * sc, 0, 0.06 * sc); f.scale.set(1.15 * sc, 0.95 * sc, 1); f.rotation.x = -Math.PI / 2; g.add(f);
      const r = new T.Mesh(geo('wingB', () => new T.CircleGeometry(0.15, 16)), wingMat(back || front)); r.position.set(sd * 0.15 * sc, -0.005, -0.13 * sc); r.scale.set(sc, sc, 1); r.rotation.x = -Math.PI / 2; g.add(r);
      (spots || []).forEach(([x, zz, rr, c]) => { const d = new T.Mesh(geo('wingD', () => new T.CircleGeometry(1, 12)), wingMat(c)); d.position.set(sd * x * sc, 0.004, zz * sc); d.scale.set(rr * sc, rr * sc, 1); d.rotation.x = -Math.PI / 2; g.add(d); });
      g.userData.side = sd; });
    return W2;
  }
  const BUGV = {
    whitebf: R => { const b = R.userData.body; put(b, CAP(0.035, 0.22, '#3a3a3a'), [0, 0.6, 0], 1, [Math.PI / 2, 0, 0]); put(b, SPH(0.05, '#3a3a3a'), [0, 0.6, 0.16]); R.userData.flap = wingPair(b, 0.6, 0, '#fbfaf2', '#f4f2e6', 1, [[0.28, 0.12, 0.035, '#3a3a3a']]); },
    tigerbf: R => { const b = R.userData.body; put(b, CAP(0.04, 0.26, '#2a2a2a'), [0, 0.6, 0], 1, [Math.PI / 2, 0, 0]); put(b, SPH(0.055, '#2a2a2a'), [0, 0.6, 0.18]); R.userData.flap = wingPair(b, 0.6, 0, '#ffd23f', '#2a2a2a', 1.25, [[0.18, 0.1, 0.05, '#2a2a2a'], [0.32, 0.02, 0.04, '#2a2a2a'], [0.14, -0.16, 0.035, '#3f8cff'], [0.2, -0.2, 0.03, '#ff5a3a']]); },
    dragonfly: R => { const b = R.userData.body; put(b, CAP(0.03, 0.5, '#e8452b'), [0, 0.6, -0.08], 1, [Math.PI / 2, 0, 0]); put(b, SPH(0.07, '#c83a2a'), [0, 0.6, 0.22]); [-1, 1].forEach(sd => put(b, SPH(0.045, '#8a2a1a', { roughness: 0.15 }), [sd * 0.045, 0.62, 0.25])); const W2 = [];
      [0.1, 0.0].forEach(z => [-1, 1].forEach(sd => { const g = new T.Group(); g.position.set(0, 0.62, z); b.add(g); const w = new T.Mesh(geo('dfw', () => new T.CircleGeometry(0.2, 14)), mat('#e8f4ff', { transparent: true, opacity: 0.55, side: T.DoubleSide, roughness: 0.2 })); w.position.set(sd * 0.22, 0, 0); w.scale.set(1.25, 0.28, 1); w.rotation.x = -Math.PI / 2; g.add(w); g.userData.side = sd; W2.push(g); })); R.userData.flap = W2; R.userData.flapFast = 1; },
    ladybug: R => { const b = R.userData.body; put(b, CAPSPH(0.16, 0.5, '#e8302a', { roughness: 0.25 }), [0, 0.04, 0]); put(b, SPH(0.08, '#1d1714'), [0, 0.06, 0.14]); put(b, BOX(0.006, 0.02, 0.3, '#1d1714'), [0, 0.19, -0.01]); [[0.07, 0.05], [-0.07, 0.05], [0.09, -0.06], [-0.09, -0.06], [0, 0.11], [0.04, -0.12], [-0.04, -0.12]].forEach(([x, z]) => put(b, SPH(0.03, '#1d1714'), [x, 0.15 - Math.hypot(x, z) * 0.35, z])); [-1, 1].forEach(sd => put(b, SPH(0.022, '#ffffff'), [sd * 0.04, 0.1, 0.2])); },
    cicada: R => { const b = R.userData.body; put(b, CAP(0.07, 0.2, '#5a4a32'), [0, 0.1, 0], 1, [Math.PI / 2, 0, 0]); put(b, SPH(0.08, '#4a3a26'), [0, 0.12, 0.15]); [-1, 1].forEach(sd => { put(b, SPH(0.035, '#a83a2a', { roughness: 0.15 }), [sd * 0.07, 0.15, 0.19]); const w = new T.Mesh(geo('cw', () => new T.CircleGeometry(0.2, 14)), mat('#dff0ff', { transparent: true, opacity: 0.5, side: T.DoubleSide })); w.position.set(sd * 0.06, 0.18, -0.06); w.scale.set(0.45, 1.25, 1); w.rotation.set(-Math.PI / 2 + 0.25, sd * 0.35, 0); b.add(w); }); },
    beetle: R => { const b = R.userData.body; put(b, SPH(0.2, '#4a2a16', { roughness: 0.15, metalness: 0.2 }), [0, 0.12, -0.04], [0.85, 0.6, 1.15]); put(b, SPH(0.1, '#3a2010', { roughness: 0.15 }), [0, 0.12, 0.18]); const hn = put(b, CONE(0.04, 0.32, '#3a2010', { roughness: 0.2 }), [0, 0.24, 0.3], 1, [-0.6, 0, 0]); void hn; put(b, CONE(0.03, 0.12, '#3a2010'), [0, 0.24, 0.12], 1, [-0.3, 0, 0]); [-1, 1].forEach(sd => [0.1, 0, -0.1].forEach(z => put(b, CAP(0.012, 0.12, '#2a1608'), [sd * 0.16, 0.05, z], 1, [0, 0, sd * 1.1]))); },
    stag: R => { const b = R.userData.body; put(b, SPH(0.18, '#2a1a10', { roughness: 0.15, metalness: 0.2 }), [0, 0.1, -0.06], [0.8, 0.45, 1.2]); put(b, SPH(0.09, '#2a1a10'), [0, 0.1, 0.16], [1.3, 0.7, 1]); [-1, 1].forEach(sd => { put(b, CAP(0.022, 0.2, '#3a2412'), [sd * 0.06, 0.11, 0.3], 1, [Math.PI / 2, sd * -0.5, 0]); [0.08, -0.02, -0.12].forEach(z => put(b, CAP(0.01, 0.12, '#1a0e06'), [sd * 0.14, 0.04, z], 1, [0, 0, sd * 1.1])); }); },
    firefly: R => { const b = R.userData.body; put(b, CAP(0.035, 0.14, '#2a2a32'), [0, 0.6, 0.02], 1, [Math.PI / 2, 0, 0]); put(b, SPH(0.05, '#ffe86a', GLOW('#f6ff6a', 2.2)), [0, 0.6, -0.1], [0.9, 0.9, 1.3]); put(b, SPH(0.035, '#e8452b'), [0, 0.61, 0.12]); R.userData.flap = wingPair(b, 0.63, 0.02, '#3a3a42', '#3a3a42', 0.45); R.userData.flapFast = 1; R.userData.glow = 1; }
  };
  Object.entries(BUGV).forEach(([k, f]) => { B['bug_' + k] = () => { const R = rig({ h: 0.4 }); f(R); R.userData.bug = true; return R; }; });
  // ---------- 탈것: 자전거 · 씽씽카 · 스케이트보드 ----------
  function rod(parent, a, b, r, col, o) { const A = new T.Vector3(...a), Bv = new T.Vector3(...b), d = Bv.clone().sub(A), L = d.length(); const mid = A.clone().add(Bv).multiplyScalar(0.5), m = put(parent, CYL(r, r, L, col, o, 10), [mid.x, mid.y, mid.z]); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m; }
  // 같은 축에 붙은 부품만 묶는다. 차체·바퀴·페달은 독립적으로 움직인다.
  function rideParts(parent, key, draw) {
    if (window.MODELS.batchDollParts) window.MODELS.batchDollParts(parent, 'ride-' + key, draw);
    else draw(parent);
  }
  const tire = '#25263d', steel = '#a4bbc9', cream = '#fff0c7', amber = '#ffac16';
  const axle = [0, 0, Math.PI / 2], rim = [0, Math.PI / 2, 0];
  function rideWheel(g, kind, x, z, r, accent) {
    const wheel = put(g, new T.Group(), [x, r, z]);
    rideParts(wheel, kind + '-wheel', p => {
      if (kind === 'bike') {
        put(p, TOR(r-.048, .048, tire), [0,0,0], 1, rim);
        put(p, TOR(r-.086, .028, cream), [0,0,0], 1, rim);
        for (let i=0; i<5; i++) put(p, SBOX(.018, .46, .014, steel), [0,0,0], 1, [i*Math.PI/5,0,0]);
        put(p, BOX(.041,.068,.036,amber), [0,.169,0]);
      } else {
        put(p, CYL(r,r,.081,kind==='kick'?tire:accent), [0,0,0], 1, axle);
        put(p, CYL(r*.73,r*.73,.089,kind==='kick'?accent:tire), [0,0,0], 1, axle);
        put(p, CYL(.012,.012,.094,cream), [0,r*.52,0], 1, axle);
      }
      put(p, CYL(.033,.033,.115,kind==='bike'?accent:steel), [0,0,0], 1, axle);
    });
    return wheel;
  }
  function handlebar(p, y, z, grip) {
    put(p, CYL(.026,.026,.74,steel), [0,y,z], 1, axle);
    for (const s of [-1,1]) {
      put(p, CYL(.046,.046,.175,grip), [s*.307,y,z], 1, axle);
      put(p, CYL(.05,.05,.025,cream), [s*.39,y,z], 1, axle);
    }
    put(p, SPH(.049,amber), [.166,y+.046,z]);
  }
  const RIDE = {};
  RIDE.bike = () => {
    const g = new T.Group(), red = '#da2940', saddle = '#592638';
    const wheels = [-.53,.53].map(z => rideWheel(g,'bike',0,z,.31,red));
    rideParts(g, 'bike', p => {
      const rear = [0,.31,-.53], hub = [0,.278,.05], seat = [0,.566,-.15], head = [0,.65,.32];
      for (const a of [rear,seat,head]) rod(p,a,hub,.036,red);
      rod(p,rear,seat,.029,red);
      rod(p,seat,head,.031,red);
      rod(p,head,[0,.914,.25],.029,steel);
      for (const s of [-1,1]) {
        rod(p,head,[s*.072,.31,.53],.024,red);
        rod(p,[.075,.31+s*.039,-.53],[.075,.278+s*.076,.05],.008,tire);
      }
      put(p, BOX(.24,.077,.295,saddle), [0,.577,-.16]);
      put(p, BOX(.214,.033,.14,red), [0,.567,-.447]);
      put(p, BOX(.115,.05,.058,'#ff3938'), [0,.576,-.515]);
      rod(p,[0,.55,-.464],rear,.016,steel);
      handlebar(p,.914,.25,saddle);
      rod(p,[0,.727,.304],[0,.728,.434],.033,saddle);
      rod(p,[0,.65,.32],[0,.696,.548],.023,steel);
      // 바구니 윗면은 테두리 안쪽을 어둡게 칠한다.
      put(p, BOX(.41,.18,.264,'#c67232'), [0,.761,.524]);
      for (let i=0;i<3;i++) put(p, BOX(.434,.032,.285,'#ffa84c'), [0,.71+.054*i,.524]);
      put(p, BOX(.461,.043,.31,cream), [0,.857,.524]);
      put(p, SBOX(.367,.008,.23,'#805034'), [0,.879,.524]);
      put(p, SPH(.081,tire), [0,.773,.665]);
      put(p, SPH(.064,cream), [0,.773,.704]);
    });
    const crank = put(g,new T.Group(),[0,.278,.05]);
    rideParts(crank,'crank',p=>{
      put(p, CYL(.093,.093,.051,tire), [.07,0,0], 1, axle);
      put(p, CYL(.058,.058,.068,amber), [.07,0,0], 1, axle);
      for (const s of [-1,1]) put(p, BOX(.028,.112,.035,steel), [s*.094,-s*.045,0]);
    });
    const pedals = [-1,1].map(s=>put(crank,BOX(.147,.032,.102,tire),[s*.147,-s*.09,0]));
    g.userData = { kind:'bike', wheels, crank, pedals, wr:.31 };
    return g;
  };
  RIDE.kick = () => {
    const g = new T.Group(), mint = '#00b8a2', deep = '#104a60';
    const wheels = [-.476,.476].map(z => rideWheel(g,'kick',0,z,.117,mint));
    rideParts(g, 'kick', p => {
      put(p, BOX(.289,.079,.824,mint), [0,.129,0]);
      put(p, BOX(.244,.018,.739,deep), [0,.176,0]);
      for (const s of [-1,1]) {
        rod(p,[s*.078,.122,-.48],[s*.078,.129,-.31],.027,deep);
        rod(p,[s*.078,.117,.476],[0,.354,.45],.023,mint);
        put(p, SBOX(.012,.023,.566,cream), [s*.144,.127,0]);
      }
      put(p,TUBE('rear-guard',[[0,.179,-.33],[0,.251,-.437],[0,.237,-.545],[0,.188,-.59]],.023,mint),[0,0,0],[3.1,1,1]);
      put(p, BOX(.105,.046,.03,'#ff582b'), [0,.205,-.587]);
      rod(p,[0,.125,.33],[0,.32,.449],.049,mint);
      rod(p,[0,.323,.449],[0,.926,.389],.035,steel);
      rod(p,[0,.25,.458],[0,.63,.42],.053,mint);
      rod(p,[0,.58,.425],[0,.646,.419],.059,amber);
      handlebar(p,.926,.389,deep);
      put(p, BOX(.146,.153,.065,deep), [0,.876,.428]);
      put(p, SPH(.055,cream), [0,.878,.455]);
    });
    g.userData = { kind:'kick', wheels, wr:.117 };
    return g;
  };
  // 원통 둘레를 둥근 사각형으로 넓히고 앞뒤 끝은 위로 기울인다.
  function boardLayer(parent,width,length,height,offset,color) {
    const shape = geo('board-'+width+'-'+length+'-'+height,()=>{
      const g = new T.CylinderGeometry(1,1,height,64);
      const a = g.attributes.position;
      for(let i=0;i<a.count;i++){
        const x=a.getX(i), z=a.getZ(i);
        a.setXYZ(i,width*Math.sign(x)*Math.sqrt(Math.abs(x)),a.getY(i),length*Math.sign(z)*Math.sqrt(Math.abs(z)));
      }
      g.computeVertexNormals();
      return g;
    });
    put(parent,mesh(shape,mat(color)),[0,offset,0]);
  }
  RIDE.skate = () => {
    const g = new T.Group(), deck = put(g,new T.Group()), coral = '#f84257', blue = '#243477';
    const wheels = [];
    for (const z of [-.384,.384]) for(const x of [-.173,.173]) wheels.push(rideWheel(g,'skate',x,z,.077,amber));
    rideParts(g, 'trucks', p=>{
      for (const z of [-.384,.384]) {
        put(p, CYL(.023,.023,.358,steel), [0,.078,z], 1, axle);
        put(p, BOX(.122,.075,.066,tire), [0,.11,z]);
      }
    });
    rideParts(deck, 'board', p=>{
      boardLayer(p,.207,.492,.047,.158,coral);
      boardLayer(p,.198,.481,.012,.187,cream);
      boardLayer(p,.188,.464,.013,.199,blue);
      for(const s of [-1,1]){
        const tip = put(p,new T.Group(),[0,.202,s*.504],1,[-s*.359,0,0]);
        boardLayer(tip,.198,.162,.044,0,coral);
        boardLayer(tip,.188,.152,.014,.027,cream);
        boardLayer(tip,.178,.144,.011,.039,s>0?amber:blue);
        put(tip, BOX(.29,.012,.036,coral), [0,.047,0]);
        put(p, BOX(.36,.012,.037,amber), [0,.208,s*.318],1,[0,.18,0]);
      }
    });
    g.userData = { kind:'skate', wheels, wr:.077, deck };
    return g;
  };
  function buildRide(kind) {
    const g = (RIDE[kind] || RIDE.bike)();
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
    return g;
  }
  // 인물의 테두리 빛: 친구는 따뜻한 빛, 악당은 보랏빛
  const rimCache = new Map();
  const lantern = {value:0};
  function rimMat(m, col, str) {
    const key = m.uuid + col + str; if (rimCache.has(key)) return rimCache.get(key);
    const c = m.clone();
    c.onBeforeCompile = sh => {
      sh.uniforms.uRim = {value:new T.Color(col)};
      sh.uniforms.uRimS = {value:str};
      sh.uniforms.uLantern = str<=.3 ? lantern : {value:0};
      sh.fragmentShader = `uniform vec3 uRim;
uniform float uRimS, uLantern;
` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        vec3 n = normalize(normal);
        float fr = 1.0 - clamp(dot(n, normalize(vViewPosition)), 0.0, 1.0);
        // 화면 왼쪽 위에서 비추는 등불과 반대편 달빛. 옷의 꼭짓점 색도 보존한다.
        float key = max(0.0, dot(n,vec3(-0.46,0.47,0.75)));
        vec3 fill = vec3(0.145,0.135,0.193) + vec3(0.51,0.35,0.225)*key;
        totalEmissiveRadiance += diffuseColor.rgb * uLantern * fill;
        vec3 edge = mix(uRim, vec3(0.36,0.56,1.0), uLantern * smoothstep(-0.55,0.55,n.x));
        totalEmissiveRadiance += edge * pow(fr,2.6) * uRimS * (1.0+0.28*uLantern);
      }`);
    };
    c.customProgramCacheKey = () => 'rim' + col + str;
    rimCache.set(key, c); return c;
  }
  let auraTex = null;
  function villainFx(m, rad, h) {
    if (!auraTex) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); const gr = c.createRadialGradient(64, 64, 6, 64, 64, 62); gr.addColorStop(0, 'rgba(70,20,110,.75)'); gr.addColorStop(0.5, 'rgba(60,15,90,.35)'); gr.addColorStop(1, 'rgba(40,10,60,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); auraTex = new T.CanvasTexture(cv); auraTex.encoding = T.sRGBEncoding; }
    const aura = new T.Mesh(geo('blobp', () => new T.PlaneGeometry(1, 1)), new T.MeshBasicMaterial({ map: auraTex, transparent: true, depthWrite: false, toneMapped: false }));
    aura.rotation.x = -Math.PI / 2; aura.position.y = 0.035; aura.renderOrder = 2; m.add(aura);
    const motes = [0, 1, 2, 3].map(i => { const d = put(m, SPH(0.07 + (i % 2) * 0.03, '#161320', { roughness: 0.1, metalness: 0.2, emissive: '#5a1a8a', emissiveIntensity: 0.6 }), [0, 0, 0]); d.castShadow = false; return d; });
    m.userData.vfx = { aura, motes, r: rad, h };
  }
  function build(id, opt) {
    const f = B[id] || B.inkblob;
    const m = f();
    m.userData.id = id;
    window.CAST_ART?.detail(m.userData,id);
    m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
    const bb = new T.Box3().setFromObject(m), rad = Math.max(0.35, Math.min(1.6, Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * 0.55));
    const sh = blobShadow(rad); sh.castShadow = false; m.add(sh); m.userData.blob = sh;
    const bad = !(opt && opt.plain) && !!(window.DATA && window.DATA.ENEMIES && window.DATA.ENEMIES[id]);
    m.traverse(o => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial && !o.userData.blob) o.material = rimMat(o.material, bad ? '#b066ff' : '#fff0d6', bad ? 0.6 : 0.3); });
    if (bad) villainFx(m, rad, bb.max.y - bb.min.y);
    return m;
  }

  function lightAnimal(root) {
    root.traverse(o=>{
      if(!o.isMesh||!o.material.isMeshStandardMaterial||o.material.transparent)return;
      o.material=rimMat(o.material,'#ffc989',.115);
      o.castShadow=true;
    });
  }
  window.MODELS = { cut, jacket, lantern, lightAnimal, rig, face,  setHeroGender: g => { HERO_G = g === 'girl' ? 'girl' : 'boy'; }, build, buildRide, setMood, tick, mat, textTex, geo, person, SPH, CYL, CONE, BOX, SBOX, blobShadow, ROCK, TOR, CAP, CAPSPH, LATHE, TUBE, put, GLOW, B };
})();
