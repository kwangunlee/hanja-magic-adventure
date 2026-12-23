/* 2부 서울 — 자개 지도 장면. 지도 자료는 seoul/map.json (tools/gen_seoulmap.py로 생성) */
(async function () {
  const T = window.THREE, $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (T) T.ColorManagement.legacyMode = false;   // 모형 색이 하얗게 날지 않게
  // 장소 자료: at = 지도 자료의 장소 이름, lift = 도장 높이, view = [거리, 방향, 내려다보는 각도]
  const PLACES = [
    { id: 'station', no: '一', name: '서울역', at: 'station', lift: 7, view: [27, 0.35, 0.95], text: '댕— 종소리와 함께 시계가 거꾸로 돌아요. 대전에서 온 기차가 뒤로 가기 시작했어요!', word: '時間', read: ['때 시 · 사이 간', '시간'] },
    { id: 'gate', no: '二', name: '광화문 · 경복궁', at: 'gate', lift: 6.5, view: [31, 0.4, 0.92], text: '문패가 뒤집혀 커다란 문이 열리지 않아요. 수문장은 틀린 말을 하고 얼굴이 빨개졌어요.', word: '正直', read: ['바를 정 · 곧을 직', '정직'] },
    { id: 'memorial', no: '三', name: '용산 전쟁기념관', at: 'memorial', lift: 5.5, view: [26, 0.25, 0.92], text: '꼭 붙어 있던 兄과 弟가 남쪽과 북쪽으로 멀리 떨어졌어요. 다시 만나게 해 주세요.', word: '平安', read: ['평평할 평 · 편안 안', '평안'] },
    { id: 'han', no: '四', name: '한강', at: 'bridge', lift: 5, view: [30, 0.75, 1.0], text: '강물이 멈추고 다리가 끊겼어요. 다리를 이으면 무지개 분수가 켜지고, 라면도 보글보글!', word: '漢江', read: ['한수 한 · 강 강', '한강'] },
    { id: 'park', no: '五', name: '잠실 놀이공원', at: 'park', lift: 8.5, view: [32, -0.3, 0.98], text: '뒤죽이가 놀이기구를 몽땅 섞어 놓았어요. 틀려도 괜찮아요, 다시 고치면 되니까요!', word: '自力', read: ['스스로 자 · 힘 력', '자력 (스스로의 힘)'] },
    { id: 'namsan', name: '남산타워', at: 'namsan', lift: 8.2, view: [30, 0.3, 1.02], text: '기차 창밖으로 보이던 바로 그 산이에요. 글자 하나가 바뀌면 산도 바뀐대요.', word: '南山', read: ['남녘 남 · 메 산', '남산'] },
    { id: 'stadium', name: '잠실야구장', at: 'stadium', lift: 4.5, view: [24, 0.1, 0.9], text: '왼쪽과 오른쪽이 바뀌면 주자는 어디로 뛸까요? 다음에 열릴 곳이에요.', word: '左右', read: ['왼 좌 · 오른 우', '좌우'] }
  ];

  let D; try { const r = await fetch('seoul/map.json'); if (!r.ok) throw 0; D = await r.json(); if (!T) throw 0; } catch (e) { $('#load').textContent = '지도를 불러오지 못했어요. 새로고침해 주세요.'; return; }
  const [X0, Y0, X1, Y1] = D.box, W = X1 - X0, H = Y1 - Y0, [GW, GH] = D.grid, EX = 0.04 * 2.1;   // 4 m = 0.04칸, 높이는 2.1배
  const hb = Float32Array.from(atob(D.h4), c => c.charCodeAt(0));
  // 모형이 언덕에 파묻히지 않게 자리를 고른다
  Object.entries({ station: 9, gate: 12, memorial: 9, stadium: 6, park: 9 }).forEach(([n, r]) => { const [x, z] = D.places[n], ci = (x - X0) / W * (GW - 1), cj = (z - (n === 'gate' ? 3 : 0) - Y0) / H * (GH - 1), base = hb[Math.round(cj) * GW + Math.round(ci)]; for (let j = Math.ceil(cj - r); j <= cj + r; j++) for (let i = Math.ceil(ci - r); i <= ci + r; i++) { const q = Math.min(1, Math.max(0, (Math.hypot(i - ci, j - cj) / r - 0.62) / 0.38)), t = q * q * (3 - 2 * q); hb[j * GW + i] = base * (1 - t) + hb[j * GW + i] * t; } });
  const hAt = (x, z) => { const u = Math.max(0, Math.min(GW - 1.001, (x - X0) / W * (GW - 1))), v = Math.max(0, Math.min(GH - 1.001, (z - Y0) / H * (GH - 1))), i = u | 0, j = v | 0, a = u - i, b = v - j, q = (m, n) => hb[n * GW + m]; return ((q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b) * EX; };

  let R; try { R = new T.WebGLRenderer({ canvas: $('#gl'), antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { $('#load').textContent = '이 기기에서는 3D 지도를 볼 수 없어요.'; return; }
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.0; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const S = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 1, 900), SUN = new T.Vector3(-0.55, 0.62, 0.42).normalize(), time = { value: 0 };
  S.add(new T.HemisphereLight('#bcd8dc', '#24403c', 0.62)); const sun = new T.DirectionalLight('#ffdfb4', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04; Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 10, far: 140 }); S.add(sun, sun.target);
  const rim = new T.DirectionalLight('#7fb6d0', 0.8); rim.position.set(60, 40, -80); S.add(rim);

  // ---------- 땅 ----------
  // 무늬 그림: 빨강 = 물, 초록 = 길
  const TW = Math.min(R.capabilities.maxTextureSize, innerWidth < 700 ? 2048 : 4096), TH = Math.round(TW * H / W), cv = document.createElement('canvas'); cv.width = TW; cv.height = TH;
  const c = cv.getContext('2d'), k = TW / W; c.fillStyle = '#000'; c.fillRect(0, 0, TW, TH); c.setTransform(k, 0, 0, k, -X0 * k, -Y0 * k); c.globalCompositeOperation = 'lighter'; c.lineJoin = c.lineCap = 'round';
  c.fillStyle = '#f00'; c.beginPath(); D.water.forEach(p => p.forEach(r => { r.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); })); c.fill('evenodd');
  [[1, 0.07, '#003400'], [2, 0.11, '#007000'], [3, 0.16, '#00d000']].forEach(([lv, w, col]) => { c.strokeStyle = col; c.lineWidth = w; c.globalCompositeOperation = 'lighten'; c.beginPath(); D.roads.forEach(([q, p]) => q === lv && p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); });
  const tex = new T.CanvasTexture(cv); tex.flipY = false; tex.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy());
  const geo = new T.PlaneGeometry(W, H, GW - 1, GH - 1); geo.rotateX(-Math.PI / 2); geo.translate((X0 + X1) / 2, 0, (Y0 + Y1) / 2);
  const P = geo.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, hb[i] * EX); geo.computeVertexNormals();
  const fireAmt = { value: 0 }, NS = D.places.namsan;
  const land = new T.Mesh(geo, new T.ShaderMaterial({
    uniforms: { map: { value: tex }, box: { value: new T.Vector4(X0, Y0, W, H) }, sun: { value: SUN }, time, fire: fireAmt, ns: { value: new T.Vector2(NS[0], NS[1]) } },
    vertexShader: 'varying vec3 p;varying vec3 n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D map;uniform vec4 box;uniform vec3 sun;uniform float time,fire;uniform vec2 ns;varying vec3 p;varying vec3 n;
      vec2 h2(vec2 q){q=vec2(dot(q,vec2(127.1,311.7)),dot(q,vec2(269.5,183.3)));return fract(sin(q)*43758.5453);}
      vec3 pearl(float t){return .72+.22*cos(6.2832*(t+vec3(.0,.33,.62)));}
      void main(){
        vec2 uv=(p.xz-box.xy)/box.zw;vec4 m=texture2D(map,uv);vec3 N=normalize(n),V=normalize(cameraPosition-p);float far=length(cameraPosition-p);
        float e=p.y,lit=max(dot(N,sun),0.),slope=1.-N.y;
        vec3 c=mix(vec3(.0075,.026,.031),vec3(.020,.082,.078),smoothstep(.8,9.,e));c=mix(c,vec3(.16,.24,.19),smoothstep(6.,42.,e)*.85);
        c*=.42+1.15*lit;c+=vec3(.50,.62,.58)*pow(max(dot(reflect(-sun,N),V),0.),18.)*.09;                 // 옻칠한 듯 은은한 윤기
        float lv=e/1.68,ln=abs(fract(lv-.5)-.5)/max(fwidth(lv),1e-4);c+=vec3(.62,.46,.22)*(1.-smoothstep(.0,1.3,ln))*smoothstep(2.,4.5,e)*.26*smoothstep(330.,60.,far);   // 금실 등고선
        c+=vec3(1.,.62,.26)*m.g*mix(.30,.40,smoothstep(40.,190.,far))*(.85+.15*sin(p.x*.7+p.z*.5-time*1.4));
        float d=length(p.xz-ns);c+=vec3(1.,.22,.05)*fire*smoothstep(15.,2.,d)*(.12+.6*smoothstep(1.,16.,e))*(.85+.15*sin(time*2.));
        if(m.r>.02){                                                                                       // 자개: 조각마다 기울기가 달라 빛깔이 바뀐다
          vec2 q=p.xz*vec2(.85,1.15),g=floor(q),f=fract(q);float a=9.,b=9.;vec2 id=vec2(0.);
          for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j)),r=o+h2(g+o)*.9-f;float s=dot(r,r);if(s<a){b=a;a=s;id=g+o;}else if(s<b)b=s;}
          float seam=smoothstep(.015,.06,sqrt(b)-sqrt(a));vec2 t=h2(id+7.)-.5;vec3 w=normalize(vec3(t.x*.55,1.,t.y*.55));
          float ang=dot(w,V);vec3 nac=pearl(ang*1.7+t.x*.5+p.x*.012+time*.012)*(.48+.4*pow(max(dot(reflect(-sun,w),V),0.),5.)+.25*h2(id).x);
          nac*=mix(.42,1.,mix(seam,1.,smoothstep(70.,200.,far)));c=mix(c,nac*vec3(.80,.94,.98),smoothstep(.2,.7,m.r)*(1.-m.g*.55));}
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`
  })); S.add(land);
  // 옻칠 쟁반: 지도를 담는 판과 금테
  const cx = (X0 + X1) / 2, cz = (Y0 + Y1) / 2, lac = new T.MeshStandardMaterial({ color: '#0d2326', roughness: 0.28, metalness: 0.2 }), brass = new T.MeshStandardMaterial({ color: '#c9a766', roughness: 0.3, metalness: 0.8 });
  { // 네 옆면은 땅의 높이를 따라간다
    const pos = [], idx = []; const edge = (n, f) => { const b = pos.length / 3; for (let i = 0; i <= n; i++) { const [x, z] = f(i / n); pos.push(x, hAt(x, z), z, x, -3, z); } for (let i = 0; i < n; i++) idx.push(b + i * 2, b + i * 2 + 1, b + i * 2 + 2, b + i * 2 + 1, b + i * 2 + 3, b + i * 2 + 2); };
    edge(GW, t => [X0 + W * t, Y1]); edge(GW, t => [X1 - W * t, Y0]); edge(GH, t => [X1, Y1 - H * t]); edge(GH, t => [X0, Y0 + H * t]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); S.add(new T.Mesh(g, new T.MeshStandardMaterial({ color: '#0c2428', roughness: 0.4, side: T.DoubleSide }))); }
  const bar = (w, h, d, x, y, z, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); S.add(o); }; bar(W + 16, 2, H + 16, cx, -3.4, cz, lac);
  [[W + 17, 1, 1, cx, cz - H / 2 - 8], [W + 17, 1, 1, cx, cz + H / 2 + 8], [1, 1, H + 17, cx - W / 2 - 8, cz], [1, 1, H + 17, cx + W / 2 + 8, cz]].forEach(([w, h, d, x, z]) => bar(w, h, d, x, -2.2, z, brass));

  // ---------- 건물 ----------
  const near = Object.entries({ station: 6, gate: 8, hall: 6, memorial: 6.5, stadium: 4, park: 6, tower: 2.5, namsan: 3 }).map(([n, r]) => [...D.places[n], r * r]);
  const bs = D.buildings.filter(b => !near.some(([x, z, r]) => (b[0] - x) ** 2 + (b[1] - z) ** 2 < r)), bg = new T.BoxGeometry(1, 1, 1); bg.translate(0, 0.5, 0);
  const inst = new T.InstancedMesh(bg, new T.ShaderMaterial({
    uniforms: { sun: { value: SUN } },
    vertexShader: 'varying vec3 n;varying float y,hh;varying vec3 w;varying float s;void main(){mat4 m=modelMatrix*instanceMatrix;n=normalize(mat3(m)*normal/vec3(1.));vec4 q=m*vec4(position,1.);w=q.xyz;y=position.y;hh=length(instanceMatrix[1].xyz);s=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*4375.5);gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `uniform vec3 sun;varying vec3 n;varying float y,hh,s;varying vec3 w;void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);float l=max(dot(N,sun),0.),top=step(.7,N.y);
      vec3 c=mix(vec3(.022,.068,.075),vec3(.20,.27,.26),smoothstep(.3,3.2,hh));c=mix(c,c*vec3(1.25,1.02,.95),s*.6);c*=.35+1.1*l;c*=mix(.45+.55*y,1.,top);
      c+=top*(.075+.07*cos(6.28*(dot(N,V)*2.+s+vec3(0.,.33,.62))))*smoothstep(.4,2.,hh);
      float near=smoothstep(110.,35.,length(cameraPosition-w));vec2 g=vec2(w.x+w.z,w.y)*vec2(7.,8.);vec2 id=floor(g),f=fract(g);float win=step(.86,fract(sin(dot(id,vec2(41.3,289.1))+s*9.)*951.7))*step(.25,f.x)*step(f.x,.8)*step(.25,f.y)*step(f.y,.8);
      c+=vec3(1.,.68,.32)*win*(1.-top)*near*.75;gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` }), bs.length);
  { const o = new T.Object3D(); bs.forEach(([x, z, w, d, a, h], i) => { o.position.set(x, hAt(x, z) - 0.15, z); o.rotation.y = -a; o.scale.set(w, h * 0.017 + 0.15, d); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }); inst.frustumCulled = false; } S.add(inst);

  // ---------- 장소와 다리 ----------
  const L = window.LANDMARKS, spot = {}, jam = D.places.jamsugyo, mid = b => [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2], dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const banpo = D.bridges.slice().sort((a, b) => dist(mid(a), jam) - dist(mid(b), jam))[0]; D.places.bridge = mid(banpo);
  const add = (n, o, s = 1, y) => { const [x, z] = D.places[n]; o.position.set(x, y ?? hAt(x, z), z); o.scale.setScalar(s); S.add(o); spot[n] = o; return o; };
  add('station', L.station()).rotation.y = 0.35; add('gate', L.gate()); add('memorial', L.memorial()).rotation.y = 0.15; add('namsan', L.namsan(), 1.1); add('stadium', L.stadium(), 0.95); add('park', L.park(), 0.95, 0.05); add('tower', L.tower(), 1.05); add('bridge', L.bridge(...banpo), 1, 0);
  const deck = new T.MeshStandardMaterial({ color: '#e6dfcc', roughness: 0.5 });
  D.bridges.forEach(b => { if (b === banpo) return; const l = dist(...b), [x, z] = mid(b), a = -Math.atan2(b[1][1] - b[0][1], b[1][0] - b[0][0]), g = new T.Group(), n = Math.max(3, Math.round(l / 1.4)); const m = new T.Mesh(new T.BoxGeometry(l + 0.6, 0.1, 0.34), deck); m.position.y = 0.62; g.add(m); for (let i = 0; i <= n; i++) { const q = new T.Mesh(new T.BoxGeometry(0.1, 0.62, 0.26), deck); q.position.set((i / n - 0.5) * l, 0.31, 0); g.add(q); } g.position.set(x, 0, z); g.rotation.y = a; S.add(g); });
  // 다섯 장을 잇는 금빛 길
  const order = PLACES.filter(p => p.no).map(p => D.places[p.at]), way = []; order.forEach(([x, z], i) => { way.push(new T.Vector3(x, hAt(x, z) + 1, z)); const n = order[i + 1]; if (n) { const mx = (x + n[0]) / 2, mz = (z + n[1]) / 2; way.push(new T.Vector3(mx, hAt(mx, mz) + 2.5 + dist([x, z], n) * 0.12, mz)); } });
  const path = new T.CatmullRomCurve3(way, false, 'centripetal'), dots = new T.InstancedMesh(new T.SphereGeometry(0.17, 8, 6), new T.MeshBasicMaterial({ color: '#ffdf9f', toneMapped: false }), 150); { const o = new T.Object3D(); for (let i = 0; i < 150; i++) { o.position.copy(path.getPointAt(i / 149)); o.updateMatrix(); dots.setMatrixAt(i, o.matrix); } dots.frustumCulled = false; } S.add(dots);
  const orb = new T.Mesh(new T.SphereGeometry(0.55, 20, 14), new T.MeshBasicMaterial({ color: '#fff4d8', toneMapped: false })); S.add(orb);
  // 남산이 화산이 되면: 몽글몽글한 연기 (무섭지 않게)
  const puffs = Array.from({ length: 16 }, (_, i) => { const m = new T.Mesh(new T.SphereGeometry(1, 16, 12), new T.MeshStandardMaterial({ color: ['#f3e8e2', '#e9c9bd', '#dfe6e2'][i % 3], roughness: 1, emissive: '#c8502d', emissiveIntensity: 0.12 })); m.visible = false; S.add(m); return m; });

  // ---------- 카메라 ----------
  const v = { x: 24, z: 14, y: 0, d: 200, a: 0.12, e: 0.98 }, to = { ...v }; let vw = 1, vh = 1, cur = null, fire = false;
  const fit = () => { vw = innerWidth; vh = innerHeight; R.setSize(vw, vh, false); cam.aspect = vw / vh; cam.updateProjectionMatrix(); };
  const home = () => { const wide = vw / vh; return wide < 1 ? { x: 34, z: 14, y: 0, d: Math.min(400, 195 / wide), a: 0.72, e: 1.0 } : { x: 38, z: 13, y: 0, d: wide < 1.4 ? 275 : 214, a: 0.1, e: 0.98 }; };
  const clamp = () => { to.x = Math.max(X0 + 20, Math.min(X1 - 10, to.x)); to.z = Math.max(Y0 + 40, Math.min(Y1 - 20, to.z)); to.d = Math.max(16, Math.min(420, to.d)); };
  function place() {
    cam.clearViewOffset(); const open = !$('#card').hidden;   // 카드에 가리지 않게 화면 가운데를 옮긴다
    if (open) { if (vw > 900) cam.setViewOffset(vw, vh, 190, 0, vw, vh); else if (vw <= 640) cam.setViewOffset(vw, vh, 0, vh * 0.2, vw, vh); else cam.setViewOffset(vw, vh, 150, 0, vw, vh); }
    cam.position.set(v.x + Math.sin(v.a) * Math.cos(v.e) * v.d, v.y + Math.sin(v.e * 0.72) * v.d, v.z + Math.cos(v.a) * Math.cos(v.e) * v.d * 1.25); cam.lookAt(v.x, v.y, v.z); cam.updateMatrixWorld();
  }
  addEventListener('resize', () => { fit(); if (!cur) Object.assign(to, home()); });
  const ptr = new Map(); let moved = 0; const gl = $('#gl');
  gl.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); gl.setPointerCapture(e.pointerId); moved = 0; });
  gl.addEventListener('pointermove', e => { const o = ptr.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; moved += Math.abs(dx) + Math.abs(dy);
    if (ptr.size === 1) { const s = v.d * 0.6 / vh, ca = Math.cos(v.a), sa = Math.sin(v.a); to.x -= (dx * ca + dy * sa * 1.4) * s; to.z -= (dy * ca * 1.4 - dx * sa) * s; }
    else { const [p, q] = [...ptr.values()], b = dist(p, q); o[0] = e.clientX; o[1] = e.clientY; const n = dist(...[...ptr.values()]); to.d *= b / Math.max(n, 1); }
    ptr.set(e.pointerId, [e.clientX, e.clientY]); clamp(); });
  ['pointerup', 'pointercancel'].forEach(t => gl.addEventListener(t, e => ptr.delete(e.pointerId)));
  gl.addEventListener('wheel', e => { e.preventDefault(); to.d *= Math.exp(e.deltaY * 0.001); clamp(); }, { passive: false });

  // ---------- 도장과 카드 ----------
  const pins = PLACES.map(p => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pin' + (p.no ? '' : ' small'); b.id = 'pin-' + p.id; b.innerHTML = `<i>${p.no || ''}</i><span>${p.name}</span>`; b.onclick = () => open(p); $('#pins').append(b); const [x, z] = D.places[p.at]; return { p, b, pos: new T.Vector3(x, spot[p.at].position.y + p.lift, z) }; });
  function setFire(on) { fire = on; }
  function open(p) {
    cur = p; const [x, z] = D.places[p.at], volcano = p.id === 'namsan' && fire, word = volcano ? '火山' : p.word, read = volcano ? ['불 화 · 메 산', '화산'] : p.read;
    $('#card').innerHTML = `<button id="x" type="button" aria-label="닫기">✕</button><h2>${volcano ? '앗, 남산이 화산으로!' : p.name}</h2><p>${volcano ? '南이 火로 바뀌자 산꼭대기에서 연기가 퐁퐁 솟아나요. 글자를 고쳐서 산을 되돌려 주세요!' : p.text}</p><div class="word"><b>${word}</b><span>${read[0]}<br><strong>${read[1]}</strong></span></div><div class="row">${p.id === 'namsan' ? `<button id="swap" class="${fire ? 'go' : 'fire'}" type="button">${fire ? '南으로 고치기' : '南을 火로 바꿔 보기'}</button>` : '<button id="next" class="go" type="button">다음 장소</button>'}</div>`;
    $('#card').hidden = false; document.body.classList.add('open'); pins.forEach(q => q.b.classList.toggle('on', q.p === p));
    const [d, a, e] = p.view; Object.assign(to, { x, z, y: spot[p.at].position.y + 2.2, d: d * (vw / vh < 1 ? 1.75 : 1.15), a, e });
    $('#x').onclick = close; if ($('#next')) $('#next').onclick = () => open(PLACES[(PLACES.indexOf(p) + 1) % PLACES.length]); if ($('#swap')) $('#swap').onclick = () => { setFire(!fire); open(p); $('#swap').focus(); };
  }
  function close() { cur = null; $('#card').hidden = true; document.body.classList.remove('open'); pins.forEach(q => q.b.classList.remove('on')); Object.assign(to, home()); }
  $('#all').onclick = close; addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  // ---------- 그리기 ----------
  const q3 = new T.Vector3(); let last = performance.now(), shadowAt = '';
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now; if (!calm) time.value += dt; const t = time.value, s = calm ? 1 : 1 - Math.exp(-dt * 3.2); Object.keys(v).forEach(n => { v[n] += (to[n] - v[n]) * s; });
    fireAmt.value += ((fire ? 1 : 0) - fireAmt.value) * (calm ? 1 : 1 - Math.exp(-dt * 2.5)); place();
    const top = spot.namsan.position; puffs.forEach((m, i) => { const f = (t * 0.16 + i / puffs.length) % 1; m.visible = fireAmt.value > 0.05; m.position.set(top.x + Math.sin(i * 2.4) * (1.6 + f * 2) + f * 3, top.y + 0.2 + f * 9.5, top.z + Math.cos(i * 2.4) * (1.5 + f * 1.5) - 0.8); m.scale.setScalar((0.35 + f * 0.95) * fireAmt.value * (1 - Math.max(0, f - 0.75) * 3.6)); });
    spot.park.userData.wheel.rotation.z = t * 0.25; spot.park.userData.bal.position.y = Math.sin(t * 0.7) * 0.25; spot.bridge.userData.jets.children.forEach(m => { m.scale.y = 0.9 + 0.12 * Math.sin(t * 2 + m.userData.i * 0.35); }); orb.position.copy(path.getPointAt((t * 0.035) % 1)); const far = v.d > 90; orb.visible = dots.visible = far;
    // 그림자는 보고 있는 곳에만 또렷하게
    const wide = Math.min(60, Math.max(14, v.d * 0.4)), key = [v.x, v.z, wide].map(n => n.toFixed(1)).join(); if (key !== shadowAt) { shadowAt = key; sun.target.position.set(v.x, v.y, v.z); sun.position.copy(sun.target.position).addScaledVector(SUN, 80); Object.assign(sun.shadow.camera, { left: -wide, right: wide, top: wide, bottom: -wide }); sun.shadow.camera.updateProjectionMatrix(); }
    const big = 1 + 0.75 * Math.min(1, Math.max(0, (v.d - 60) / 130)); ['station', 'gate', 'memorial', 'namsan', 'stadium', 'park', 'tower'].forEach(n => spot[n].scale.setScalar(big));   // 멀리서도 알아보게
    pins.forEach(({ p, b, pos }) => { q3.set(pos.x, spot[p.at].position.y + p.lift * (p.at === 'bridge' ? 1 : big), pos.z).project(cam); const show = q3.z < 1 && Math.abs(q3.x) < 1.05 && Math.abs(q3.y) < 1.05 && p !== cur && !(cur && vw <= 640); b.style.visibility = show ? 'visible' : 'hidden'; if (show) { const px = (q3.x + 1) / 2 * vw, left = p.id === 'station' || p.id === 'stadium' ? px > 90 : px > vw - 150; b.style.flexDirection = left ? 'row-reverse' : 'row'; const half = p.no ? (vw <= 640 ? 14 : 17) : 6; b.style.transform = `translate(${(left ? px + half - b.offsetWidth : px - half).toFixed(1)}px,${((1 - q3.y) / 2 * vh - 22).toFixed(1)}px)`; } });
    R.render(S, cam); requestAnimationFrame(frame);
  }
  fit(); Object.assign(to, home()); Object.assign(v, home(), calm ? {} : { d: home().d * 1.25, a: -0.25 }); requestAnimationFrame(n => { last = n; frame(n); $('#load').classList.add('off'); });
  window.SEOUL = { open: id => open(PLACES.find(p => p.id === id)), close, setFire, view: () => ({ ...to }), jump: () => Object.assign(v, to), info: () => R.info.render };   // 시험용
})();
