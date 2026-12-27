// node tests/sejong-words.js · 수첩과 같은 play 경로에 한 급의 12자만 연다.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const script=fs.readFileSync(require.resolve('../js/sejong-study.js'),'utf8');
const answers={
  7:{입춘:'春',하복:'夏',추수:'秋',동복:'冬',천문대:'天',지진:'地',입학식:'入',출발선:'出',폐지:'紙',글자:'字',휴일:'休',태극기:'旗'},
  6:{조회:'朝',야행성:'夜',주야:'晝',태양광:'陽',근거리:'近',망원경:'遠',고속:'速',교통:'通',개화:'開',동물원:'園',수목원:'樹',태양계:'太'}
};
async function check(grade,diff){
  const words=Object.entries(answers[grade]),seen=new Set();
  const S={diff,day:1,coins:0,sjStudy:Object.fromEntries(words.map(([,c])=>[c,1]))};
  const window={},GAME_API={S,save(){},updateHud(){},AU:{play(){}}};
  vm.runInNewContext(script,{window,GAME_API});
  let end=false,last,rounds=0;
  await window.SJ_STUDY.play(async(title,body,buttons)=>{
    if(end)return 'close';
    if(title==='세종 한자 놀이터')return String(grade);
    if(title.includes('오늘의 놀이'))return 'apply';
    if(title.includes('생활 속 한자 ·')){
      const line=body.match(/class="sjSentence">([^<]*)<u>(.)<\/u>([^<]*)<\/p>/);
      assert(line,body);
      const text=line[1]+line[2]+line[3];
      const found=words.filter(([word])=>text.includes(word));
      assert.equal(found.length,1,text);
      const [word,ch]=found[0];
      assert(word.includes(line[2]));
      assert.equal(buttons.length,diff==='easy'?2:3);
      assert.equal(new Set(buttons.map(b=>b[1])).size,buttons.length);
      last=ch;seen.add(ch);
      return buttons.find(([,label])=>label.includes(ch))[0];
    }
    if(title==='생활 속 한자'){
      assert(body.includes('3 / 3'));
      if(++rounds===4)assert.equal(seen.size,12);
      if(rounds===5)end=true;
      S.day++;
    }else assert(title.startsWith(last+' · '),title);
    return 'ok';
  },true);
  assert.equal(S.coins,12);
  assert.equal(Object.keys(S.sjRecall).length,12);
  console.log('PASS',grade+'급',diff,'12문장과 재도전, 새 글자별 1회 보상');
}
(async()=>{
  for(const grade of [7,6])for(const diff of ['easy','normal','hard'])await check(grade,diff);
})().catch(e=>{console.error(e);process.exitCode=1});
