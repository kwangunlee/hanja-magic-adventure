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
  function player(raw,areas){
    const validText=t=>!/[<>"\x00-\x08]/.test(t)&&!['__proto__','prototype','constructor'].includes(t);
    const d=JSON.parse(raw,(k,v)=>{
      if(!validText(k)||typeof v==='string'&&!validText(v)||typeof v==='number'&&!Number.isFinite(v))throw Error();
      return v;
    });
    if(d?.v!==2||typeof d.name!=='string'||!d.name||!Number.isInteger(d.lv)||d.lv<1||
       typeof d.area!=='string'||!Object.hasOwn(areas,d.area)||!d.flags||typeof d.flags!=='object'||Array.isArray(d.flags)||
       !Array.isArray(d.learned)||!(d.learned.length||Object.keys(d.flags).length)||
       (d.pos!=null&&(!Array.isArray(d.pos)||d.pos.length!==2||!d.pos.every(Number.isFinite))))throw Error();
    for(const key of ['learned','deck','party','met','foes','rides']){
      if(d[key]!=null&&(!Array.isArray(d[key])||!d[key].every(v=>typeof v==='string')))throw Error();
    }
    if(d.bag!=null&&(!Array.isArray(d.bag)||d.bag.some(b=>!b||typeof b.k!=='string'||typeof b.id!=='string')))throw Error();
    return d;
  }
  window.openSaveCopy=({modal,closeModal,keyOf,areas,back,done})=>{
    const root=modal(`<section class="mcard saveCopy" role="dialog" aria-label="기록 옮기기">
      <button class="btn sm mclose" data-close>닫기</button><h2>기록 옮기기</h2>
      <div class="copyTabs"><button class="btn sm" data-out>이 기기에서 복사</button>
      <button class="btn sm" data-in>여기에 가져오기</button></div>
      <div data-body></div><p role="status"></p>
      <small>원본은 그대로 남아요. 복사한 뒤에는 두 기록이 따로 저장돼요.<br>내가 만든 기록만 사용하고 코드는 다른 사람에게 보내지 마세요.</small>
    </section>`);
    const find=q=>root.querySelector(q),body=find('[data-body]'),status=find('[role=status]');
    const say=text=>status.textContent=text,slots=[1,2,3];
    const read=n=>localStorage.getItem(keyOf(n));
    const label=d=>d.name+' · Lv '+d.lv+' · 한자 '+d.learned.length+'자 · '+areas[d.area].name;
    const writer=find('[data-out]'),reader=find('[data-in]');
    const field='spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" translate="no"';
    const error='기록을 확인할 수 없어요. 원래 화면에서 코드를 다시 복사해 주세요.';
    const full='빈칸이 없어요. 이 브라우저의 기존 기록은 그대로 두었어요.';
    function tab(out){
      writer.classList.toggle('gold',out);reader.classList.toggle('gold',!out);
      say('');body.replaceChildren();
    }
    function showOut(){
      tab(true);
      body.innerHTML=`<p>가져갈 주인공을 골라요.</p><div data-list></div>`;
      const list=find('[data-list]');
      for(const n of slots){
        try{
          const raw=read(n);
          if(!raw)continue;
          const d=player(raw,areas),b=document.createElement('button');
          b.className='btn sm';b.textContent=n+'번 · '+label(d);
          b.onclick=async()=>{
            try{
              const code=await pack(raw);
              if(!b.isConnected)return;
              if(read(n)!==raw)return showOut();
              body.innerHTML=`<p data-who></p><textarea readonly aria-label="복사할 기록 코드" ${field}></textarea>
                <div class="row"><button class="btn sm" data-file>파일로 저장</button>
                <button class="btn sm red" data-copy>기록 복사</button></div>`;
              find('[data-who]').textContent=b.textContent;
              const box=find('textarea');box.value=code;
              say('기록 복사를 누른 뒤 크롬에서 같은 게임을 열어요.');
              find('[data-copy]').onclick=async()=>{
                try{
                  await navigator.clipboard.writeText(code);
                  say('복사했어요! 크롬에서 기록 옮기기 → 여기에 가져오기를 눌러요.');
                }catch{
                  box.focus();box.select();box.setSelectionRange(0,code.length);
                  say('코드를 길게 눌러 전체 선택 → 복사하거나 파일로 저장해 주세요.');
                }
              };
              find('[data-file]').onclick=()=>{
                const a=document.createElement('a'),url=URL.createObjectURL(new Blob([code],{type:'text/plain'}));
                a.href=url;a.download='hanja-'+n+'-'+Date.now()+'.txt';body.append(a);a.click();a.remove();
                setTimeout(()=>URL.revokeObjectURL(url),60000);
              };
            }catch{say('복사 준비에 실패했어요. 원래 기록은 그대로예요.')}
          };
          list.append(b);
        }catch{say('읽을 수 없는 칸이 있어요. 원본을 지우지 마세요.')}
      }
      const empty=!list.children.length&&!status.textContent;
      if(empty)say('이 화면에는 저장된 모험이 없어요. 원래 게임하던 앱에서 복사해 주세요.');
      return empty;
    }
    function showIn(){
      tab(false);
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
