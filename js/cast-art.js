// 사람의 옷 솔기와 소품은 몸통에, 모자와 잔머리는 목 관절에 묶는다.
(() => {
  const T=THREE,M=MODELS,{put,mat,geo,batchDollParts:batch}=M;
  const oval=geo('trimOval',()=>new T.SphereGeometry(1,10,7));
  const square=geo('trimBlock',()=>new T.BoxGeometry(1,1,1));
  const bead=(p,c,x,y,z,w,h,d,a=0)=>put(p,new T.Mesh(oval,mat(c)),[x,y,z],[w,h,d],[0,0,a]);
  const seam=(p,c,x,y,z,w,h,d,a=0)=>put(p,new T.Mesh(square,mat(c)),[x,y,z],[w,h,d],[0,0,a]);
  const cream='#fff4d8',gold='#f3b443',hot='#cf4055',blue='#2e597a',ink='#362534';
  const accents={guard:gold,arcade:'#ffdd59',ranger:'#80deba',dad:'#aaffbd',mom:'#ffe367',smith:'#f4a041',kong:'#fe4871',kid:'#038574',coach:'#ffdd88',baker:'#ffe5b7',grandma:'#ffa6c1',scientist:'#6dbddd',elder:'#b24238',sib:'#ffd962',baby:cream};
  function person(u,id){
    const o=u.human,c=accents[id]||cream,hair=o.hairCol||'#302331';
    batch(u.body,'garment-'+id,p=>{
      if(o.apron){
        for(const s of [-1,1]){
          seam(p,c,.16*s,.792,.285,.035,.24,.026,s*.11);
          bead(p,gold,s*.14,.766,.33,.024,.024,.012);
        }
        seam(p,c,0,.495,.323,.246,.12,.018);
        seam(p,'#926548',0,.55,.341,.25,.014,.018);
        if(id==='baker'){
          bead(p,'#b76530',0,.666,.325,.09,.05,.035,-.17);
          for(let i=-1;i<=1;i++)bead(p,cream,i*.04,.678,.359,.008,.025,.005,.45);
        }
      }else if(o.hat==='cap'||id==='scientist'||id==='coach'){
        for(const s of [-1,1]){
          seam(p,cream,s*.076,.82,.254,.061,.204,.034,s*.73);
          seam(p,c,s*.165,.705,.256,.112,.017,.037);
        }
        for(let i=0;i<3;i++)bead(p,gold,0,.724-i*.097,.293+i*.014,.021,.021,.013);
        if(id==='scientist')for(let i=0;i<2;i++)seam(p,i?hot:blue,-.17+i*.045,.75,.264,.023,.11,.02,.15);
        if(id==='ranger'){
          for(const s of [-1,1]){
            bead(p,'#294246',.076*s,.574,.343,.074,.11,.074);
            bead(p,'#61989f',.076*s,.532,.392,.053,.061,.047);
          }
        }
      }else{
        for(const s of [-1,1])seam(p,c,s*.118,.791,.245,.035,.212,.029,s*.82);
        if(!o.bow){
          const r=o.coat?.377:o.skirt?.37:.329;
          for(let i=0;i<32;i++){
            const a=i*Math.PI/16;
            bead(p,c,r*Math.cos(a),o.coat?.307:o.skirt?.29:.47,r*Math.sin(a),.042,.016,.042);
          }
        }
        if(id==='baby'||id==='sib'||id==='kid'){
          bead(p,cream,0,.691,.298,.129,.114,.046);
          for(const s of [-1,1]){
            bead(p,cream,.105*s,.784,.287,.051,.051,.038);
            bead(p,ink,.056*s,.704,.339,.016,.019,.009);
          }
          bead(p,'#af6753',0,.666,.35,.026,.018,.012);
        }
      }
    });
    batch(u.head,'hairstyle-'+id,p=>{
      for(const s of [-1,1]){
        bead(p,'#f9ab90',s*.436,1.2,.071,.04,.049,.022);
        if(o.hair!=='bald'){
          const tone=o.hair==='grey'?'#dedad4':hair;
          bead(p,tone,.363*s,1.32,.09,.072,.17,.085,-s*.21);
          if(!o.hat&&!o.gat)for(let i=0;i<3;i++){
            const x=.087+i*.095,y=1.524-i*.042;
            bead(p,tone,x*s,y,.288-i*.014,.078,.165,.061,s*(.95-i*.12));
          }
        }
      }
      if(o.hat==='cap'){
        seam(p,blue,0,1.47,.382,.191,.128,.025);
        bead(p,c,0,1.47,.406,.059,.049,.015);
        for(const s of [-1,1])seam(p,cream,s*.075,1.5,.401,.093,.028,.017,.28*s);
      }else if(o.hat==='chef'){
        for(let i=0;i<5;i++)bead(p,'#fffdfa',(i-2)*.114,1.86-.02*Math.abs(i-2),.143,.117,.165,.136);
        seam(p,'#db8a45',0,1.608,.286,.23,.042,.035);
      }else if(o.gat){
        for(const s of [-1,1])for(let i=0;i<13;i++)bead(p,i%4?ink:gold,s*(.462-.004*i),1.525-.046*i,.162+.006*i,.022,.028,.022);
      }else if(['mom','kong','grandma','baby'].includes(id)){
        for(let j=0;j<5;j++)bead(p,c,-.328+.073*Math.sin(j*1.257),1.45+.073*Math.cos(j*1.257),.217,.052,.061,.036,-j*1.257);
        bead(p,'#ffe591',-.328,1.45,.249,.044,.044,.035);
      }
    });
  }
  function inkDrop(u){
    batch(u.body,'ink-finial',p=>{
      // 墨 방울 끝이 한쪽으로 휘고 두 볼 아래로 작은 번짐이 남는다.
      for(let i=0;i<6;i++)bead(p,'#2e2143',.008*i*i,.886+i*.051,-.01,.139-i*.018,.11-i*.011,.129-i*.016,-.15*i);
      bead(p,'#8e73ae',-.134,.788,.159,.042,.103,.023,-.42);
      bead(p,'#d6bceb',-.073,.884,.101,.024,.033,.023);
      for(const s of [-1,1]){
        bead(p,'#32243e',.39*s,.091,.21,.193,.094,.187);
        for(let j=0;j<2;j++)bead(p,'#886185',s*(.271+.049*j),.299,.435-.036*j,.013,.037,.019,-.23);
      }
    });
  }
  const bands=(p,c,y,r,w=.026,z=0)=>{
    const g=geo('band-'+r+'-'+w,()=>new T.TorusGeometry(r,w,6,27));
    return put(p,new T.Mesh(g,mat(c)),[0,y,z],1,[Math.PI/2,0,0]);
  };
  const trim={
    mukwang(p){
      const red='#ac2948',violet='#522c60';
      bands(p,gold,.19,.721,.033);bands(p,violet,.26,.697,.04);
      bands(p,gold,1.55,.405,.03);
      for(const s of [-1,1]){
        for(let i=0;i<3;i++){
          const x=.405+i*.091;
          bead(p,i===1?gold:violet,s*x,1.538-i*.047,.073,.188,.075,.235,s*.41);
        }
        for(let j=0;j<14;j++){
          const t=j/13;
          bead(p,gold,s*(.108+t*.228),1.45-1.25*t,.357+.287*t,.019,.078,.019,s*.16);
        }
        for(let j=0;j<5;j++)bead(p,j===4?red:gold,.327*s,2.295-.09*j,.167,.03,.054,.033);
        bead(p,ink,.108*s,2.08,.402,.102,.044,.019,s*.25);
        bead(p,red,.15*s,1.964,.407,.054,.018,.012,s*.42);
      }
      bead(p,gold,0,1.459,.384,.111,.154,.058);
      bead(p,red,0,1.459,.432,.075,.111,.041);
      bead(p,gold,0,2.286,.347,.054,.068,.028);
    },
    inkknight(p){
      bands(p,gold,1.11,.324,.037);bands(p,'#9ca2bf',.6,.36,.036);
      for(const s of [-1,1]){
        bead(p,'#686481',s*.373,1.111,.032,.208,.134,.227,-s*.19);
        bead(p,gold,s*.398,1.12,.24,.038,.036,.022);
        bead(p,'#737995',s*.188,1.56,.273,.21,.036,.037,s*.32);
        for(let j=0;j<3;j++)seam(p,'#222535',s*(.04+j*.056),1.288,.336-j*.012,.029,.113,.023);
      }
      for(let j=0;j<7;j++)bead(p,'#ad3655',0,1.825+.163*Math.sin(.55*j),-.127*j,.087,.126,.123);
      seam(p,gold,0,.882,.313,.187,.187,.046,.785);
      seam(p,'#381861',0,.882,.355,.124,.124,.049,.785);
    },
    toadgen(p){
      for(const s of [-1,1]){
        bead(p,'#434f57',s*.7,.927,.066,.32,.15,.34,-s*.31);
        bead(p,gold,s*.78,.96,.364,.058,.05,.045);
        for(let j=0;j<3;j++)bead(p,gold,s*(.16+j*.146),.491,.695-.104*j,.035,.037,.039);
      }
      bands(p,'#946335',.528,.685,.057,.047);
      seam(p,gold,0,.52,.736,.18,.18,.034,.78);
    },
    jar(p){
      bands(p,'#457b86',.962,.264,.026);
      bands(p,'#37828b',.227,.414,.013);bands(p,'#e9d37e',.261,.423,.014);
      for(let i=0;i<18;i++){
        const a=6.283*i/18;
        bead(p,i%2?'#66b1a2':'#1c6d78',.403*Math.sin(a),.645,.403*Math.cos(a),.043,.078,.043,.24);
      }
    },
    turtle(p){
      for(const s of [-1,1]){
        for(let j=0;j<3;j++)bead(p,'#6f9841',s*(.17+j*.044),1.18-.02*j,.272-j*.038,.025,.028,.022);
        bead(p,'#fff1be',s*.126,1.141,.342,.097,.019,.015,-s*.26);
        bead(p,'#ba8155',s*.212,.793,.231,.068,.045,.026,-s*.4);
      }
      for(let j=0;j<3;j++)seam(p,'#caa256',0,.36+j*.135,.316,.449,.012,.014);
      bead(p,blue,0,.769,.301,.07,.076,.032);
    },
    bau(p){
      for(const s of [-1,1]){
        for(let i=0;i<7;i++)bead(p,i%2?'#6f9641':'#8caf57',s*(.087+i*.074),1.504-.04*i,.323+i*.015,.117,.101,.103,-s*.26);
        for(let i=0;i<3;i++)bead(p,'#715e4a',s*(.34+.062*i),.901,.511-i*.053,.028,.022,.025);
        bead(p,'#7c8c47',s*.29,.366,.34,.155,.064,.112);
      }
      seam(p,'#edc985',0,.707,.645,.264,.014,.017);
    },
    sinmok(p){
      for(let j=0;j<17;j++){
        const a=j*2.4;
        bead(p,j%2?'#89b452':'#6d9a40',1.01*Math.sin(a),2.38+.35*Math.sin(j*1.85),.61*Math.cos(a),.336,.23,.251,a);
        if(j%2)bead(p,'#fd9662',.96*Math.sin(a),2.139+.35*Math.sin(j*1.85),.61*Math.cos(a),.086,.109,.083);
        bead(p,'#684532',.55*Math.cos(a),.113,.55*Math.sin(a),.28,.12,.19,a);
      }
    },
    shadowwolf(p){
      for(const s of [-1,1]){
        for(let i=0;i<3;i++)bead(p,i===1?'#817692':'#625d79',s*(.19+i*.047),.887-.048*i,.472-i*.114,.121,.218,.093,s*.58);
        bead(p,'#b37a84',s*.16,1.277,.387,.036,.09,.02,-s*.26);
      }
    }
  };
  trim.bauSad=trim.bau;
  function fox(u,id){
    batch(u.head,'fox-'+id,p=>{
      for(const s of [-1,1]){
        for(let j=0;j<3;j++){
          bead(p,cream,s*(.31+.028*j),.889+j*.045,.131,.108,.039,.07,s*(.18+j*.22));
          bead(p,'#824c42',s*(.09+j*.024),.894+j%2*.017,.389-j*.006,.009,.009,.009);
        }
        bead(p,'#ba7461',.235*s,1.33,.088,.046,.098,.031,-s*.34);
        bead(p,cream,.15*s,1.181,.279,.063,.016,.022,s*.34);
      }
    });
    batch(u.body,'fox-kerchief-'+id,p=>{
      const c=id==='bulssiCold'?'#5387b6':'#bf3940';
      bands(p,c,.689,.323,.058);
      bead(p,c,-.27,.571,.214,.081,.204,.039,-.41);
      bead(p,gold,0,.651,.362,.062,.063,.034);
    });
  }
  function detail(u,id){
    if(trim[id])batch(u.body,'trim-'+id,trim[id]);
    if(id==='bulssi'||id==='bulssiCold')fox(u,id);
    if(id==='kkaebi'){
      batch(u.body,'kkaebi-sash',p=>{
        bands(p,'#6c3249',.645,.33,.069);
        seam(p,gold,0,.648,.388,.16,.16,.041,.784);
      });
    }
    if(id==='hwiri'||id==='hwiriSad'){
      const folded=id==='hwiriSad',tip=folded?-.25:.62;
      u.wings.forEach((w,i)=>{
        const k=i?-1:1;
        const tri=new T.BufferGeometry();
        const f=folded?.55:.35;
        tri.setAttribute('position',new T.Float32BufferAttribute([-.153,tip*.59+.006,k*f*.59,.003,tip*.62+.006,k*f*.62,-.15,tip+.006,k*f],3));
        tri.computeVertexNormals();
        w.add(new T.Mesh(tri,mat(folded?'#7298c6':'#d44c49',{side:T.DoubleSide})));
      });
    }
    if(u.human)person(u,id);
    if(id==='inkblob')inkDrop(u);
    if(id==='inkrat')batch(u.body,'rat-toes',p=>{
      for(const s of [-1,1]){
        for(let j=0;j<3;j++)bead(p,'#eac5c2',s*.174,.53-j*.038,.462,.128,.006,.009,s*(.22-j*.13));
        for(const z of [-.247,.168])bead(p,'#bc7a87',s*.187,.063,z,.085,.059,.137);
      }
    });
  }
  window.CAST_ART={detail};
})();
