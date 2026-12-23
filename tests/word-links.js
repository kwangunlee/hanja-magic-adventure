// node tests/word-links.js — 선행 주문을 달리한 모든 경로와 표식 수명을 검사한다.
const assert=require('node:assert/strict');
global.window=global;
require('../js/data');
require('../js/word-spells');
require('../js/word-links');
const {rules,practice,landed,match,current,suggest}=WORD_LINKS;
const {words}=WORDS;
const all=new Set(),starts=new Set();
const foe=()=>({hp:300});
for(const rule of rules){
  for(const key of rule.start){
    assert(!starts.has(key));starts.add(key);assert(words[key],key);
    for(const next of rule.finish){
      assert(words[next],next);
      if(words[next].hits)assert.equal(next,'國軍','추가 연타는 전환 대상의 배율 검사 필요');
      assert(!all.has(key+next));all.add(key+next);
      const target=foe(),other=foe(),b={en:[target,other],tgt:0,cds:{},ink:10,turn:2};
      const s={learned:[...key,...next],spellbook:[key,next],pinnedSpell:next};
      const original=JSON.stringify(s);
      landed(target,key,1);
      assert.equal(match(target,next,1),null);
      assert.equal(match(other,next,2),null);
      assert.equal(match(target,next,2),rule);
      assert.equal(match(target,next,3),rule);
      assert.equal(match(target,next,4),null);
      assert.equal(suggest(b,s).key,next);
      assert.equal(suggest({...b,support:'大'},s),null);
      const otherOffer=suggest({...b,tgt:1},s);
      if(otherOffer)assert(words[otherOffer.key].all,'다른 대상을 골랐으면 전체 주문만 추천 가능');
      assert.equal(JSON.stringify(s),original);
      landed(target,next,2);
      assert.equal(current(target,3),WORD_LINKS.origin(next)||null);
      target.hp=0;
      assert.equal(current(target,3),null);
    }
  }
}
assert.equal(all.size,74);
assert.equal(new Set(practice).size,10);
assert(practice.every(k=>words[k]));
console.log('PASS',all.size,'가지 연계의 대상, 두 턴, 추천과 소모');
