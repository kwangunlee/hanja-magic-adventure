// 프리뷰에서 직접 고른 한 칸만 복사한다. 주소/서버에 기록을 보내지 않는다.
(() => {
  const prefix='HANJA95.1.',limit=2*1024*1024;
  async function checksum(bytes){
    const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    return btoa(String.fromCharCode(...hash));
  }
  async function pack(raw){
    const bytes=new TextEncoder().encode(raw);
    if(bytes.length>limit)throw Error();
    let bin='';
    for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return prefix+await checksum(bytes)+'.'+btoa(bin);
  }
  async function unpack(code){
    if(code.length>2*limit)throw Error();
    const parts=code.replace(/\s/g,'').split('.');
    if(parts.length!==4||parts[0]+'.'+parts[1]+'.'!==prefix)throw Error();
    const bytes=Uint8Array.from(atob(parts[3]),c=>c.charCodeAt(0));
    if(bytes.length>limit||parts[2]!==await checksum(bytes))throw Error();
    return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  }
  // 숫자 징검돌은 중복 출제를 피하려고 [숫자 목록, 연산자 목록, 답]을 문자열로 저장한다.
  // 이 위치의 산식만 허용하고, 캐릭터 이름 등 다른 문자열의 따옴표 검사는 유지한다.
  const mathSignature = /^\[\[\d+(?:,\d+)*\],\["[+−×]"(?:,"[+−×]")?\],\d+\]$/;
  function player(raw,areas){
    const validText=t=>!/[<>"\x00-\x08]/.test(t)&&!['__proto__','prototype','constructor'].includes(t);
    const d=JSON.parse(raw);
    const history=d?.kkaebiNight?.yard?.history;
    const mathRows=new Set([0,1,2,3].map(i=>history?.['1-'+i]).filter(Array.isArray));
    function validate(value,parent){
      if(typeof value==='string'&&!validText(value)){
        if(!mathRows.has(parent)||value.length>=180||!mathSignature.test(value))throw Error('text');
      }else if(typeof value==='number'&&!Number.isFinite(value))throw Error('number');
      else if(value&&typeof value==='object'){
        for(const [key,item] of Object.entries(value)){
          if(!validText(key))throw Error('text');
          validate(item,value);
        }
      }
    }
    validate(d);
    if(d?.v!==2||typeof d.name!=='string'||!d.name||!Number.isInteger(d.lv)||d.lv<1||
       typeof d.area!=='string'||!Object.prototype.hasOwnProperty.call(areas,d.area)||!d.flags||typeof d.flags!=='object'||Array.isArray(d.flags)||
       !Array.isArray(d.learned)||!(d.learned.length||Object.keys(d.flags).length)||
       (d.pos!=null&&(!Array.isArray(d.pos)||d.pos.length!==2||!d.pos.every(Number.isFinite))))throw Error('player');
    for(const key of ['learned','deck','party','met','foes','rides']){
      if(d[key]!=null&&(!Array.isArray(d[key])||!d[key].every(v=>typeof v==='string')))throw Error('list');
    }
    if(d.bag!=null&&(!Array.isArray(d.bag)||d.bag.some(b=>!b||typeof b.k!=='string'||typeof b.id!=='string')))throw Error('bag');
    return d;
  }
  window.openSaveCopy=({modal,closeModal,keyOf,areas,back,done})=>{
    const root=modal(`<section class="mcard saveCopy" role="dialog" aria-label="기록 옮기기">
      <button class="btn sm mclose" data-close>닫기</button><h2>기록 옮기기</h2>
      <div data-body></div><p role="status"></p>
      <div class="copyTabs"><button class="btn sm" data-out>주인공 다시 선택</button>
      <button class="btn sm gold" data-in>여기에 가져오기</button></div>
      <small>원본은 그대로 남고 두 기록은 따로 저장돼요. 코드와 파일은 공유하지 마세요.</small>
    </section>`);
    const find=q=>root.querySelector(q),body=find('[data-body]'),status=find('[role=status]');
    const say=(text,ok=false)=>{status.textContent=text;status.classList.toggle('copyOK',ok)},slots=[1,2,3];
    const read=n=>localStorage.getItem(keyOf(n));
    const label=d=>d.name+' · Lv '+d.lv+' · 한자 '+d.learned.length+'자 · '+areas[d.area].name;
    const writer=find('[data-out]'),reader=find('[data-in]');
    const field='spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" translate="no"';
    const error='기록을 확인할 수 없어요. 원래 화면에서 코드를 다시 복사해 주세요.';
    const full='빈칸이 없어요. 이 브라우저의 기존 기록은 그대로 두었어요.';
    const card=find('.saveCopy'),title=find('h2');
    function screen(heading,previous,canImport){
      title.textContent=heading;
      writer.hidden=!previous; reader.hidden=!canImport;
      writer.textContent=previous;
      reader.textContent='여기에 가져오기';
      say('');body.replaceChildren();card.scrollTop=0;
    }
    function showOut(){
      screen('기록 옮기기','',true);
      body.innerHTML=`<p>옮길 주인공의 이름을 눌러요.</p><div data-list></div>`;
      const list=find('[data-list]');
      const issues=[];
      for(const n of slots){
        try{
          const raw=read(n);
          if(!raw)continue;
          const d=player(raw,areas),b=document.createElement('button');
          const who=n+'번 · '+label(d);
          b.className='btn sm';b.textContent=who;
          const choose=document.createElement('strong');choose.textContent='선택 ›';b.append(choose);
          b.onclick=async()=>{
            try{
              const code=await pack(raw);
              if(!b.isConnected)return;
              if(read(n)!==raw)return showOut();
              screen('기록 내보내기','주인공 다시 선택',false);
              body.innerHTML=`<p data-who></p><textarea readonly aria-label="복사할 기록 코드" ${field}></textarea>
                <div class="row"><button class="btn sm red" data-copy>기록 복사</button>
                <button class="btn sm gold" data-file>파일로 저장</button>
                <button class="btn sm" data-verify>저장 파일 확인</button>
                <input type="file" hidden accept=".txt,text/plain"></div>`;
              find('[data-who]').textContent=who;
              const box=find('textarea');box.value=code;
              say('크롬에 붙여넣으려면 ‘기록 복사’를 눌러요.');
              let action=0;
              const current=id=>id===action&&box.isConnected;
              find('[data-copy]').onclick=async()=>{
                const id=++action;
                try{
                  await navigator.clipboard.writeText(code);
                  if(current(id))say('복사했어요! 크롬에서 ‘여기에 가져오기’에 붙여넣고 ‘기록 확인’을 눌러요.',true);
                }catch{
                  if(!current(id))return;
                  box.focus();box.select();box.setSelectionRange(0,code.length);
                  say('코드를 길게 눌러 전체 선택 → 복사하거나 파일로 저장해 주세요.');
                }
              };
              find('[data-file]').onclick=()=>{
                ++action;
                try{
                  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([code],{type:'text/plain'}));
                  a.href=url;a.download='hanja-'+n+'-'+Date.now()+'.txt';
                  say('다운로드 요청 · '+a.download+'\n‘저장 파일 확인’에서 이 파일을 열어 주세요. 파일이 없으면 ‘기록 복사’를 눌러요.');
                  body.append(a);a.click();a.remove();
                  setTimeout(()=>URL.revokeObjectURL(url),60000);
                }catch{say('파일 저장을 시작할 수 없어요. ‘기록 복사’를 이용해 주세요.')}
              };
              // 다운로드 요청만으로는 완료 여부를 알 수 없다. 직접 다시 연 파일만 원본과 대조한다.
              const file=find('input[type=file]');
              find('[data-verify]').onclick=()=>{file.value='';file.click()};
              file.onchange=async()=>{
                const f=file.files[0];if(!f)return;
                const id=++action;
                try{
                  if(f.size>limit*2)throw Error();
                  const saved=await unpack(await f.text()),whoSaved=player(saved,areas);
                  if(!current(id))return;
                  if(saved!==raw)return say('다른 기록이에요 · '+label(whoSaved)+'\n선택한 주인공의 최신 파일을 확인해 주세요.');
                  if(read(n)!==raw)return say('파일을 만든 뒤 원본이 달라졌어요. 주인공을 다시 선택해 주세요.');
                  say('파일 확인 완료 · '+who+'\n이 기기의 원본과 일치해요.',true);
                }catch{if(current(id))say('파일을 확인할 수 없어요. 원본은 그대로예요. 다시 저장하거나 ‘기록 복사’를 눌러요.')}
              };
            }catch{say('복사 준비에 실패했어요. 원래 기록은 그대로예요.')}
          };
          list.append(b);
        }catch(e){
          const reason={text:'문자 형식',player:'주인공 정보',list:'모험 목록',bag:'가방',number:'숫자 형식'}[e.message];
          issues.push(n+'번 · '+(reason||(e instanceof SyntaxError?'파일 형식':'저장 공간')));
        }
      }
      if(issues.length)say('확인이 필요한 칸 · '+issues.join(' / ')+'\n원본을 지우지 마세요.');
      if(!list.children.length)body.querySelector('p').textContent='이 화면에 옮길 수 있는 기록이 없어요.';
      const empty=!list.children.length&&!status.textContent;
      if(empty)say('이 화면에는 저장된 모험이 없어요. 원래 게임하던 앱에서 복사해 주세요.');
      return empty;
    }
    function showIn(){
      screen('여기에 가져오기','이 기기의 기록 보기',false);
      const empty=()=>slots.filter(n=>read(n)===null);
      try{if(!empty().length)return say(full)}catch{return say('이 브라우저에서 저장 공간을 열 수 없어요.')}
      body.innerHTML=`<p>기록 코드를 붙여넣거나 저장한 파일을 열어요.</p>
        <textarea aria-label="가져올 기록 코드" placeholder="여기를 길게 눌러 붙여넣기" maxlength="${limit*2}" ${field}></textarea>
        <div class="row"><input type="file" hidden accept=".txt,text/plain"><button class="btn sm" data-file>파일 열기</button>
        <button class="btn sm gold" data-check>기록 확인</button></div>`;
      const box=find('textarea'),file=find('input');
      find('[data-file]').onclick=()=>file.click();
      file.onchange=async()=>{
        const f=file.files[0];if(!f)return;
        try{if(f.size>limit*2)throw Error();box.value=await f.text();await check()}
        catch{say(error)}
      };
      find('[data-check]').onclick=check;
      async function check(){
        const code=box.value;
        try{
          const raw=await unpack(code),d=player(raw,areas);
          if(!box.isConnected||box.value!==code)return;
          const dest=empty();
          if(!dest.length)return say(full);
          body.innerHTML=`<p data-who></p><div class="row"><label>저장할 자리 <select aria-label="저장할 빈칸"></select></label>
            <button class="btn sm red" data-commit>빈칸에 가져오기</button></div>`;
          find('[data-who]').textContent=label(d);
          reader.hidden=false;reader.textContent='다른 기록 가져오기';
          say('이름과 레벨이 맞는지 확인해 주세요.');
          const target=find('select');
          for(const n of dest)target.add(new Option(n+'번 빈칸',n));
          find('[data-commit]').onclick=async()=>{
            const n=Number(target.value);
            try{
              // 확인하는 동안 다른 탭에서 새 모험을 시작했을 수 있다.
              if(!dest.includes(n)||read(n)!==null)return say('이미 사용 중인 자리예요. 다른 빈칸을 골라 주세요.');
              localStorage.setItem(keyOf(n),raw);
              if(read(n)!==raw)throw Error();
            }catch{return say('저장 공간을 확인해 주세요. 복사한 코드나 파일을 보관해 주세요.')}
            closeModal(root);await done(n);
          };
        }catch{if(box.isConnected)say(error)}
      }
    }
    find('[data-close]').onclick=()=>{closeModal(root);back()};
    writer.onclick=showOut;reader.onclick=showIn;
    if(showOut()){
      showIn();
      if(!status.textContent)say('여기에는 저장된 모험이 없어요. 원래 게임하던 앱에서 복사해 주세요.');
    }
  };
})();
