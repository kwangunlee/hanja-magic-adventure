// 관평천 배경은 카메라 뒤가 아니라 무대 뒤에 세워서 카메라 이동 시 시차가 생긴다.
(() => {
  const T = THREE;
  let river, pattern;
  function tiles() {
    if (pattern) return pattern;
    const paper = document.createElement('canvas');
    paper.width = paper.height = 1024;
    const c = paper.getContext('2d');
    c.translate(512,512);
    const ring = (radius, width, color) => {
      c.beginPath(); c.arc(0,0,radius,0,Math.PI*2);
      c.lineWidth = width; c.strokeStyle = color; c.stroke();
    };
    const gradient = c.createRadialGradient(0,0,0,0,0,510);
    gradient.addColorStop(0,'#fff4c455'); gradient.addColorStop(.78,'#e1ad6340');
    gradient.addColorStop(1,'#e1ad6300');
    c.fillStyle = gradient; c.fillRect(-512,-512,1024,1024);
    for(const r of [93,114,379,398,458,470]){
      ring(r,8,'#95421a88'); ring(r,4,'#ffefb4');
    }
    c.lineWidth = 4; c.strokeStyle = '#ffe7a1';
    for(let i=0;i<16;i++){
      c.rotate(Math.PI/8);
      c.beginPath(); c.moveTo(0,114);
      c.quadraticCurveTo(-92,235,0,345);
      c.quadraticCurveTo(92,235,0,114); c.stroke();
      c.beginPath(); c.moveTo(0,401); c.lineTo(44,428); c.lineTo(0,455);
      c.lineTo(-44,428); c.closePath(); c.stroke();
      c.fillStyle = i%2 ? '#c47b3b' : '#508e78'; c.fill();
    }
    c.fillStyle='#a4582b'; c.font='bold 125px "Noto Serif KR",serif';
    c.textAlign='center'; c.textBaseline='middle'; c.fillText('字',0,0);
    pattern = new T.CanvasTexture(paper); pattern.encoding = T.sRGBEncoding;
    pattern.anisotropy = 4;
    return pattern;
  }
  window.dressArena = (scene, town, rain) => {
    const plane = MODELS.geo('arenaPlane', () => new T.PlaneGeometry(1,1));
    const seal = new T.Mesh(plane, new T.MeshBasicMaterial({
      map: tiles(), transparent:true, depthWrite:false, opacity:.72, toneMapped:false
    }));
    seal.scale.set(14,10,1); seal.rotation.x = -Math.PI/2;
    seal.position.y = .024; seal.renderOrder = -1; scene.add(seal);
    if (!town) return;
    if (!river) {
      river = new T.TextureLoader().load('images/bridge.png');
      river.encoding = T.sRGBEncoding;
    }
    const art = new T.Mesh(plane, new T.MeshBasicMaterial({
      map:river, toneMapped:false, fog:false, color: rain ? '#a19ec4' : '#ffffff'
    }));
    art.position.set(0,2.55,-5.8); art.scale.set(29,6.2,1); scene.add(art);
    return art;
  };
})();
