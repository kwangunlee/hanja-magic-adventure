// 지도에 흩어진 복주머니. 지역과 자리 번호로 저장하므로 지형을 새로 그려도 되살아나지 않는다.
(() => {
  const EN = window.ENGINE, E = EN.E, M = window.MODELS;
  const spots = {
    gp:[[44,0,'rice'],[58,-37,'ink'],[13,-2,'peach'],[-43,32,'ink'],[80,-21,'rice'],[31,18,'peach']],
    fire:[[-28,2,'ink'],[24,1,'peach']], river:[[-31,7,'rice'],[18,6,'ink']],
    forest:[[-32,0,'peach'],[20,0,'rice']], mountain:[[-33,0,'rice'],[26,3,'peach']],
    sky:[[-30,0,'ink'],[26,0,'peach']], castle:[[-31,0,'peach'],[20,0,'ink']]
  };
  const pouches = [];
  function model(id) {
    const root = new THREE.Group();
    const col = {ink:'#12819a', peach:'#e34a46', rice:'#57913d'}[id];
    const gold = '#ffcb55';
    M.batchDollParts(root,'loot-'+id,p=>{
      M.put(p,M.SPH(.39,col),[0,0,0],[1,.88,.8]);
      M.put(p,M.CYL(.25,.13,.21,col),[0,.37,0]);
      M.put(p,M.CYL(.21,.21,.08,gold),[0,.26,0]);
      M.put(p,M.SPH(.16,gold),[0,.02,.305],[1,1,.24]);
      M.put(p,M.SPH(.082,'#fff1aa'),[0,.02,.333],[1,1,.25]);
      for (const side of [-1,1]) {
        M.put(p,M.TOR(.075,.02,gold),[side*.1,.3,.19]);
        M.put(p,M.CYL(.02,.02,.21,gold),[side*.17,.21,.235],1,[0,0,side*.6]);
      }
    });
    const star = M.put(root,new THREE.Mesh(M.geo('pouch-star',()=>new THREE.OctahedronGeometry(.12)),M.mat(gold,M.GLOW(gold,.9))),[0,.79,0],[.86,1.55,.86]);
    star.castShadow=false;
    return root;
  }
  E.sceneHooks.push((scene,area,s)=>{
    pouches.length=0;
    if (!s.flags.p_done) return;
    (spots[area.id] || []).forEach(([x,z,id],i)=>{
      const key=area.id+'-'+i;
      if (GEAR.ensure(s).found[key]) return;
      const [px,pz]=EN.freeSpot(x,z);
      if (EN.blocked(px,pz)) return;
      const obj=model(id);
      obj.name='복주머니'; obj.position.set(px,.57,pz); scene.add(obj);
      pouches.push({obj,id,key});
    });
  });
  E.ticks.push((dt,t)=>{
    const g=window.GAME_API;
    for (let i=pouches.length-1;i>=0;i--) {
      const {obj,id,key}=pouches[i], p=obj.position;
      p.y=.62+.09*Math.sin(t*2.4+i);
      obj.rotation.y=.32*Math.sin(t*1.8+i);
      if (!g || E.frozen || g.depth || !document.getElementById('ov').hidden ||
          Math.hypot(p.x-E.hero.position.x,p.z-E.hero.position.z)>1.28) continue;
      const reward=GEAR.collect(g.S,key,id);
      obj.removeFromParent(); pouches.splice(i,1);
      if (!reward) continue;
      g.save(); g.notify('hSelf'); g.AU.play('leaf');
      const at=EN.worldToScreen(p.x,1.2,p.z);
      g.FX.sparkle(at.x,at.y,'#ffd465',16);
      g.banner(reward,'메뉴 → 내 정보 → 주머니',1500);
    }
  });
})();
