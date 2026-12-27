// 별빛 우체국 · 우표의 작은 그림과 조작판. 그림은 색 외에 윤곽과 글자로도 구별한다.
(() => {
  const {seq,symbols,truth,clue,trace,trail,sum}=SJ_BRAIN;
  const hanja=['月','山','火','水','星'],colors=['#4864a8','#21786c','#b8493a','#196a9a','#955128'];
  const shapes=[
    '<path fill="#ffdf85" d="M63 10A42 42 0 1 0 91 66Q35 82 63 10Z"/><path fill="#fff5cb" d="M80 18l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z"/>',
    '<path fill="#72b9a0" d="M3 83l28-48 11 13L60 11l37 72Z"/><path fill="#bdd093" d="M60 11L34 83H8l23-48 11 13Z"/><path fill="#ffffdb" d="M60 11L43 46l15-7 7 9 10-9Z"/>',
    '<path fill="#ffb053" d="M42 5Q79 28 72 54l13-15C111 95 21 121 13 60Q16 43 31 33Q24 53 34 54Q53 35 42 5Z"/><path fill="#ffec98" d="M52 49C50 66 17 72 45 92C77 94 73 69 52 49"/>',
    '<path fill="#77ddf9" d="M50 4C52 20 87 50 84 65A35 33 0 0 1 16 65C14 43 42 28 50 4Z"/><path d="M26 59Q22 78 43 83" stroke="#e2fcff" stroke-width="8" fill="none"/>',
    '<path fill="#ffcf51" d="M50 4L63 34L96 39L72 61L78 95L50 79L21 95L28 61L4 39L37 34Z"/><path fill="#fff5bb" d="M50 4V55L4 39L37 34Z"/>'
  ];
  const food=[
    '<path fill="#ffe6a7" d="M10 57Q13 16 50 16T90 57V72Q45 96 10 72Z"/><path d="M13 57Q47 80 87 57" stroke="#dd9957" fill="none" stroke-width="6"/><path fill="#9bac58" d="M51 30Q28 36 28 18Q43 10 51 30Q65 4 75 15Q74 32 51 30"/>',
    '<circle fill="#ce6e31" cx="50" cy="53" r="39"/><circle fill="#f6ac44" cx="50" cy="48" r="38"/>'+seq(8).map(i=>`<ellipse cx="50" cy="26" rx="6" ry="12" fill="#c65c28" transform="rotate(${45*i} 50 48)"/>`).join('')+'<circle cx="50" cy="48" r="10" fill="#fff3c3"/>',
    '<path fill="#ed9160" d="M6 49Q22 8 77 27L91 60Q76 94 20 80Z"/><path fill="#ffc379" d="M6 49Q26 14 77 27Q82 65 20 65Z"/><path d="M24 40L31 44M47 49L57 45M55 33L61 35" fill="none" stroke="#9d4925" stroke-width="5"/>'
  ];
  const names=['찐빵','약과','강정'];
  const svg=body=>`<svg viewBox="0 0 100 100" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const mark=i=>svg(shapes[i]);
  const lamp=on=>svg(`<path d="M50 0V18M50 81V95" stroke="#db9853" stroke-width="5"/>
    <rect x="24" y="12" width="52" height="74" rx="8" fill="#ad7041"/><rect x="13" y="18" width="74" height="62" rx="21" fill="${on?'#ffa240':'#537383'}"/>
    <ellipse cx="50" cy="49" rx="26" ry="31" fill="${on?'#ffda69':'#345163'}"/><path d="M13 36H87M13 62H87" stroke="#302a3e" opacity=".16" stroke-width="4"/>
    ${on?'<path fill="#fff8e2" d="M50 26L56 43L70 49L56 55L50 72L44 55L30 49L44 43Z"/>':'<circle cx="50" cy="49" r="9" stroke="#c5ced2" stroke-width="4"/>'}`);
  const flower=svg(seq(6).map(i=>`<ellipse transform="rotate(${i*60} 50 50)" cx="50" cy="28" rx="15" ry="23" fill="#ff8a96" stroke="#ffe0b6" stroke-width="2"/>`).join('')+'<circle cx="50" cy="50" r="17" fill="#ffe593"/>');
  const stamps=[
    svg(seq(3).map(i=>`<g transform="translate(${10+i*26} ${[21,10,26][i]})"><rect width="26" height="${[64,75,59][i]}" rx="4" fill="${['#f7b953','#6ed8c7','#e37454'][i]}"/><path d="M5 9H21M5 14H21M5 45H21" stroke="#fff3c5" stroke-width="3"/></g>`).join('')),
    lamp(true),
    svg('<path d="M10 35L19 77Q49 103 81 77L90 35" fill="#e4674b"/><path d="M14 41L32 81L51 45L70 81L86 40" stroke="#ffcf77" stroke-width="4"/><ellipse cx="50" cy="37" rx="40" ry="21" fill="#fff2c4" stroke="#b47c41" stroke-width="4"/><path d="M8 6L39 34M94 4L62 32" stroke="#edaa57" stroke-width="8"/>'),
    svg('<path d="M49 46V94M50 87Q5 86 11 55Q40 55 50 87Q54 54 89 54Q92 84 50 87" fill="#8fd99c" stroke="#93de94" stroke-width="5"/><g transform="translate(17 1) scale(.66)">'+flower+'</g>'),
    mark(4),
    svg('<path fill="#53b8db" d="M1 87Q30 71 54 82T99 81V93H1"/><path d="M8 61Q50 0 92 61M19 40V76M81 40V76" stroke="#f6c271" stroke-width="9"/><path d="M7 63H93M19 43H81" stroke="#fff4ce" stroke-width="5"/>'),
    svg(food[1]),
    svg('<rect x="10" y="23" rx="6" width="80" height="56" fill="#ecd29b"/><path d="M11 76L50 45L89 76" fill="#fff0bf"/><path d="M11 23L50 59L89 23" fill="#fff6d7"/><circle cx="50" cy="55" r="11" fill="#d94f48"/>')
  ];
  const lbl=(k,body,title,cl='',extra='')=>`<button data-key="${k}" aria-label="${title}" class="${cl}" ${extra}>${body}</button>`;
  const badge=(body,col)=>`<b class="psMark" style="--pigment:${colors[col]}">${body}</b>`;
  function facts(b,a,checked){
    const line=(s,ok)=>`<li class="${checked?(ok?'fits':'oops'):''}">${s}</li>`;
    if(b.id===0)return '<ul>'+b.clues.map(c=>{
      const [op,x,y]=c,v=badge(symbols[x],x),w=badge(symbols[y],y);
      return line([v+' 위치는 '+(y+1)+'번',v+' 위치는 '+w+' 바로 왼쪽',v+' 위치는 '+w+' 왼쪽',v+' 옆에 '+w,v+' · '+w+' 사이 한 권',v+' 위치는 '+(y+1)+'번 빼고'][op],clue(c,a));
    }).join('')+'</ul>';
    if(b.id===7)return '<ul>'+b.clues.map(c=>{
      const [op,x]=c,k=b.ids[x],v=badge(symbols[k],k);
      return line([v+' 우체통 안에 있어',v+' 우체통에는 없어',v+' 보다 왼쪽이야',v+' 보다 오른쪽이야',v+' 바로 옆이야',v+' 바로 옆은 아니야'][op],truth(c,a[0]));
    }).join('')+'</ul>';
    return '';
  }
  function board(b,a,sel,checked){
    const {n}=b;
    if(b.id===0)return `<div class="psBooks">${a.map((v,i)=>lbl(i,`<i>${i+1}</i><span style="--pigment:${colors[v]}">${mark(v)}<b>${hanja[v]}</b>${symbols[v]}</span>`,(i+1)+'번 '+symbols[v],sel===i?'picked':'','aria-pressed="'+(i===sel)+'"')).join('')}</div>`;
    if(b.id===1)return `<div class="psLamps" style="--n:${b.w};--rows:${b.h}">${seq(n).map(i=>{
      const on=(a[0]>>i)&1;
      return lbl(i,lamp(on),(i+1)+'번 '+(on?'켜짐':'꺼짐'),on?'sunny':'','aria-pressed="'+!!on+'"');
    }).join('')}</div>`;
    if(b.id===2)return `<div class="psScore" style="--n:${n}">
      <div>박자</div>${seq(n).map(i=>'<i>'+(i+1)+'</i>').join('')}
      ${b.rows.map((row,k)=>`<b>${k?'딱':'둥'}</b>${row.map((v,i)=>`<span class="${i>=b.hide[k]?'guess':v?'beat'+k:'rest'}">${i>=b.hide[k]?'?':v?k?'◆':'●':'–'}</span>`).join('')}`).join('')}
      <b>짝!</b>${a.map((v,i)=>lbl(i,v?'★':'·',(i+1)+'번째 박수',v?'clap':'','aria-pressed="'+!!v+'"')).join('')}</div>`;
    if(b.id===3){
      const {path,hit}=trace(b,a);
      return `<div class="psGlass" style="--n:${n}">${seq(n*n).map(i=>{
        const k=b.glass.indexOf(i);
        return k>=0?lbl(k,'<i></i>',(k+1)+'번 거울 돌리기',a[k]?'slash':''):
          i===b.end?'<span class="bloom '+(hit?'bloomed':'')+'">'+flower+'</span>':'<span></span>';
      }).join('')}<svg class="beam" viewBox="0 0 ${n} ${n}" aria-hidden="true"><polyline points="${path.map(q=>q.join(',')).join(' ')}" stroke="#ffb33c" stroke-width=".17" stroke-linejoin="round" fill="none"/><polyline points="${path.map(q=>q.join(',')).join(' ')}" stroke="#ffffc5" stroke-width=".063" stroke-linejoin="round" fill="none"/><circle cx="-.5" cy="${b.startY+.5}" r=".29" fill="#ffe073"/></svg></div>`;
    }
    if(b.id===4)return `<div class="psStars axis${b.axis}" style="--n:${n}">${seq(n*n).map(i=>{
      if(!b.spots.includes(i))return '<span>'+(b.pattern.includes(i)?'★':'·')+'</span>';
      return lbl(i,a.includes(i)?'★':'·',(Math.floor(i/n)+1)+'행 '+(i%n+1)+'열',a.includes(i)?'starlit':'','aria-pressed="'+a.includes(i)+'"');
    }).join('')}</div>`;
    if(b.id===5){
      const used=trail(b,a),pos=a.at(-1);
      return `<div class="psRiver"><svg viewBox="0 0 140 100" aria-hidden="true">${b.edges.map(([p,q],i)=>{
        const [x,y]=b.coords[p],[u,v]=b.coords[q],ln=`x1="${x}" y1="${y}" x2="${u}" y2="${v}"`;
        return `<line ${ln} stroke="#152c38" stroke-width="7"/><line ${ln} stroke="${used.has(i)?'#577780':'#ffe1a5'}" stroke-width="5"/><line ${ln} stroke="${used.has(i)?'#355363':'#b5743e'}" stroke-width="4" stroke-dasharray="1.1 .4"/>`;
      }).join('')}</svg>${b.coords.map(([x,y],i)=>lbl(i,i===pos?'●':i===b.end?'★':i+1,(i+1)+'번 섬'+(i===pos?' 현재 위치':i===b.end?' 목적지':''),i===pos?'here':i===b.end?'dest':'',`style="left:${x/1.4}%;top:${y}%"`)).join('')}</div>`;
    }
    if(b.id===6){
      const icon=i=>svg(food[b.foods[i]]);
      return `<div class="psKitchen"><div class="psSums">${b.rows.map((r,i)=>`<div class="${checked&&sum(r,a)===b.totals[i]?'fits':''}">${r.map(icon).join(' + ')} = <b>${b.totals[i]}</b>냥</div>`).join('')}</div>
        <div class="psDials">${a.map((v,i)=>`<div><span>${icon(i)}${names[b.foods[i]]}</span>${lbl(-i-1,'−',names[b.foods[i]]+' 빼기','',v===0?'disabled':'')}<b>${v||'?'}</b>${lbl(i+1,'+',names[b.foods[i]]+' 더하기','',v===b.limit?'disabled':'')}</div>`).join('')}</div></div>`;
    }
    return `<div class="psBoxes">${b.ids.map((v,i)=>lbl(i,`<span style="--pigment:${colors[v]}">${mark(v)}<i></i>${symbols[v]}</span>`,symbols[v]+' 우체통',i===a[0]?'picked':'','aria-pressed="'+(a[0]===i)+'"')).join('')}</div>`;
  }
  window.SJ_STAMPS={stamps,board,facts,names};
})();
