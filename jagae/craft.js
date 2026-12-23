/* 자개 지도 공용 — 장소 모형을 만드는 재료와 한옥 지붕. 앞면은 +z(남쪽), 바닥은 y=0. */
(function () {
  const T = window.THREE, cache = {}; if (!T) return;
  const mat = (c, o = {}) => cache[c + JSON.stringify(o)] || (cache[c + JSON.stringify(o)] = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55, metalness: 0.05 }, o)));
  const PEARL = '#e6dfcd', STONE = '#b3b1a3', GOLD = '#d9b870', TILE = '#33494d', RED = '#a8382c', GREEN = '#3f7d6b', GLOW = { emissive: '#ffcf8a', emissiveIntensity: 0.9 };
  const gold = () => mat(GOLD, { metalness: 0.75, roughness: 0.3 });
  const put = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (a, b, h, n = 24) => new T.CylinderGeometry(a, b, h, n);

  // 한옥 지붕: 처마 끝이 살짝 들리고 가운데가 오목한 곡면
  function roof(w, d, h, lift = 0.35) {
    const N = 16, M = 8, pos = [], idx = [], ridge = Math.max(0.2, (w - d) / 2 + d * 0.16);
    const sides = [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]];
    sides.forEach(([ax, az, bx, bz]) => { const base = pos.length / 3;
      for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const s = i / N, t = j / M, e = Math.abs(s * 2 - 1), ex = (ax + (bx - ax) * s) * w / 2, ez = (az + (bz - az) * s) * d / 2, rx = Math.max(-ridge, Math.min(ridge, ex * ridge * 2 / w)); pos.push(ex + (rx - ex) * t, h * (0.55 * t + 0.45 * t * t) + lift * e ** 4 * (1 - t) ** 3, ez * (1 - t)); }
      for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = base + j * (N + 1) + i, b = a + N + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.userData.ridge = ridge; return g;
  }
  function hanok(g, w, d, y, h, rh, z = 0, cols = 6) {   // 기둥 있는 한 층 + 지붕
    put(g, box(w * 0.92, h, d * 0.86), mat('#5d3a30'), 0, y + h / 2, z);
    for (let i = 0; i <= cols; i++) { const x = (i / cols - 0.5) * w * 0.94; [1, -1].forEach(s => put(g, cyl(0.07, 0.07, h, 8), RED, x, y + h / 2, z + s * d * 0.45)); if (i < cols) put(g, box(w / cols * 0.6, h * 0.62, 0.03), mat('#f6dca6', GLOW), x + w * 0.47 / cols, y + h * 0.42, z + d * 0.44); }
    put(g, box(w * 1.04, 0.14, d * 1.04), GREEN, 0, y + h + 0.05, z);
    const r = roof(w * 1.28, d * 1.5, rh), m = put(g, r, mat(TILE, { side: T.DoubleSide, roughness: 0.42 }), 0, y + h + 0.1, z);
    put(g, box(r.userData.ridge * 2 + 0.3, 0.13, 0.16), PEARL, 0, y + h + 0.1 + rh, z); return m;
  }
  const PEARL_GLSL = `vec2 h2(vec2 q){q=vec2(dot(q,vec2(127.1,311.7)),dot(q,vec2(269.5,183.3)));return fract(sin(q)*43758.5453);}
      vec3 pearl(float t){return .72+.22*cos(6.2832*(t+vec3(.0,.33,.62)));}`;
  // 모형에 붙이는 자개: 조각마다 빛깔이 다르고 보는 각도에 따라 바뀐다. size = 조각 크기
  const nacre = (size = 0.5, tint = '#cdeffa') => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { k: { value: 1 / size }, tint: { value: new T.Color(tint) } },
    vertexShader: 'varying vec3 w,n,q;void main(){q=position;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform float k;uniform vec3 tint;varying vec3 w,n,q;${PEARL_GLSL}
      void main(){vec2 s=(abs(n.y)>.6?q.xz:vec2(q.x+q.z,q.y))*k,g=floor(s),f=fract(s);float a=9.,b=9.;vec2 id=vec2(0.);
      for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j)),r=o+h2(g+o)*.9-f;float d=dot(r,r);if(d<a){b=a;a=d;id=g+o;}else if(d<b)b=d;}
      vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);vec2 t=h2(id+7.)-.5;float v=dot(normalize(N+vec3(t.x,0.,t.y)*.5),normalize(cameraPosition-w));
      gl_FragColor=vec4(pearl(v*1.7+t.x*.6)*tint*(.45+.35*max(N.y,0.)+.3*h2(id).x)*mix(.45,1.,smoothstep(.02,.08,sqrt(b)-sqrt(a))),1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      }` });
  window.CRAFT = { PEARL_GLSL, nacre, T, mat, put, gold, box, cyl, roof, hanok, PEARL, STONE, GOLD, TILE, RED, GREEN, GLOW };
})();
