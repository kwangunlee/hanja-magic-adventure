// 가방에 있는 물건 한 개만 최종 확인 때 꺼낸다. 수집 기록은 그대로 둔다.
(() => {
  const family=['mom','dad','sib','baby'];
  const replies={
    mom:'우리 아이가 골라 준 거네. 침대 옆에 두고 매일 볼게!',
    dad:'낚시 갈 때마다 이 친구도 같이 데려가야겠다!',
    sib:'오늘은 꼭 안고 잘래!',baby:'폭신폭신! 꼬옥 안아 줄래!',
    kkaebi:'이 인형도 메밀묵 좋아할까? 그릇 하나 더 꺼내야지!',
    kong:'다음엔 내 인형이랑 같이 소풍 가자!',
    butdol:'붓끝으로 살살 간질이면 얘도 웃을까?',
    elder:'이 친구에게 어울리는 이름을 붓으로 써 봐야겠구나.',
    baker:'가게에 오는 아이들에게도 보여 줘야겠다!',
    bulssi:'꼬리 불은 조심할게. 살며시 안아 줘야지!',
    iseul:'물이 튀지 않는 예쁜 돌 위에 앉혀 줄게.',
    bau:'내 손바닥에 쏙 들어와. 참 작고 귀엽다!',
    hwiri:'종이를 접어서 작은 모자를 만들어 줄래!'
  };
  function canGiftOtter(s,item){
    return !!window.OTTER && item?.k==='plush' && ['starotter','otter'].includes(item.id) && (s.otter?.heart||0)<100;
  }
  function recipients(s,item){
    const met=new Set([...(s.met||[]),...(s.party||[])]);
    const friends=Object.keys(DATA.PEOPLE).filter(id=>id!=='hero'&&id!=='sudal'&&met.has(id));
    if(canGiftOtter(s,item))friends.unshift('sudal');
    if(s.flags.home_visit||s.flags.got_bag)friends.push(...family);
    return [...new Set(friends)];
  }
  function take(s,item,to){
    const i=s.bag.indexOf(item);
    if(i<0||s!==GAME_API.S)return false;
    if(to&&(item.k!=='plush'||!recipients(s,item).includes(to)))return false;
    s.bag.splice(i,1);
    if(to){
      const sent=s.plushGifts||(s.plushGifts={});
      sent[to]={id:item.id,count:(sent[to]?.count||0)+1};
      if(to==='sudal')OTTER.receivePlush();
      if(to==='sib'&&!s.flags.gift_sib){
        s.home.plush.push(item.id);s.home.slots.s6=item.id;
        s.flags.gift_sib=1;s.coins+=3;
      }
    }
    GAME_API.save();
    return true;
  }
  function open(parent,s,item,label,image,onChange){
    if(parent&&(parent.hidden||!parent.isConnected))return;
    const g=GAME_API,plush=item.k==='plush';
    const name=id=>id==='sudal'?'수달이':DATA.PEOPLE[id]?.name||g.nameOf(id);
    const icon='<img alt="" src="'+image+'">';
    const face=id=>'<img alt="" src="'+g.EN.portrait(id,'happy')+'">';
    const btn=(key,text,style='')=>'<button type="button" class="btn '+style+'" data-do="'+key+'">'+text+'</button>';
    if(parent)parent.hidden=true;
    const m=g.modal('<section class="mcard giftCard" role="dialog" aria-modal="true" aria-labelledby="giftTitle"></section>','bagChoice');
    const card=m.firstChild;
    let changed=false,mode='pick',person=null;
    function draw(body){
      card.innerHTML=body;card.scrollTop=0;
      // 같은 자리를 연달아 두드려 확인까지 넘어가는 일을 막는다.
      const confirm=card.querySelector('[data-do=drop],[data-do=send]');
      if(confirm){
        confirm.disabled=true;
        setTimeout(()=>{if(confirm.isConnected)confirm.disabled=false},380);
      }
    }
    function show(title,caption,buttons,id){
      draw('<div class="giftArt">'+icon+(id?'<b>›</b>'+face(id):'')+'</div><h2 id="giftTitle">'+title+'</h2><p>'+caption+'</p><div class="row">'+buttons+'</div>');
    }
    function pick(){
      mode='pick';person=null;
      show(label+(item.cm?' · '+item.cm+'cm':''),canGiftOtter(s,item)?'수달이에게 선물하면 호감도가 한 번에 하트 다섯 개로 올라가!':plush?'우리 집 꾸미기로 옮기거나, 만난 친구와 가족에게 선물할 수 있어.':'놓아줘도 도감 기록은 남아. 집에 데려가서 키울 수도 있어.',
        btn('cancel','그대로 두기')+(plush?btn('friends','선물하기','gold')+btn('discard','버리기','sm'):btn('release','놓아주기','red')));
    }
    function friends(){
      mode='friends';person=null;
      const choices=recipients(s,item).map(id=>{
        const count=s.plushGifts?.[id]?.count;
        return '<button type="button" data-to="'+id+'">'+face(id)+'<span>'+name(id)+(id==='sudal'?'<small>♥ 호감도 최고</small>':count?'<small>선물 '+count+'번</small>':'')+'</span></button>';
      });
      draw('<header><h2 id="giftTitle">누구에게 줄까?</h2>'+btn('back','뒤로','sm')+'</header><p>'+label+' 한 개를 선물해.</p><div class="giftPeople">'+choices.join('')+'</div>');
    }
    function close(){
      g.closeModal(m);
      if(!parent){onChange(changed);return}
      if(changed){g.closeModal(parent);onChange()}else parent.hidden=false;
    }
    function confirmGift(id){
      mode='send';person=id;
      if(id==='sudal'){
        show('수달이에게 보낼까?',label+' 한 개를 마법으로 보내면 호감도가 최고가 돼!<br><b class="otterBond">♥♥♥♥♥ · 100점</b><br>선물한 인형은 돌아오지 않아.',
          (parent?btn('friends','다시 고르기'):btn('cancel','가방에 두기'))+btn('send','선물할래','gold'),id);
        return;
      }
      const bonus=id==='sib'&&!s.flags.gift_sib;
      show(name(id)+'에게 줄까?',label+' 한 개를 선물하면 돌려받을 수 없어.'+(bonus?' 동생 방에 인형이 놓이고 동전 3개를 받아.':''),
        btn('friends','다시 고르기')+btn('send','선물할래','gold'),id);
    }
    function finish(){
      const id=person,bonus=id==='sib'&&!s.flags.gift_sib;
      if(!take(s,item,id))return close();
      changed=true;g.updateHud();
      if(!id)return close();
      if(id==='sudal'){
        g.updateQuest();g.AU.play('level');g.FX.burst(innerWidth*.5,innerHeight*.4,'#ff708a');
        const msg=s.flags.otter_talk?'“나랑 꼭 닮았어! 잠들 때 꼭 안고 잘게.”':'수달이가 인형을 꼭 안고 기쁘게 물장구를 쳐!';
        show('수달이와 최고로 친해졌어!',msg+'<br><b class="otterBond">♥♥♥♥♥ · 100점</b><br>'+(s.flags.otter_talk?'수달이에게 같이 가자고 해 봐.':'관평천 하천 지킴이 선생님을 만나 봐.'),btn('done',parent?'가방으로':'확인','gold'),id);
        return;
      }
      if(bonus&&s.area==='home')g.refreshArea();
      g.AU.play('leaf');
      show(name(id)+'에게 선물했어!',bonus?'“내 방에 둘게! 이건 내 용돈 동전 세 개야!”':'“'+(replies[id]||'나를 생각해서 골라 줬구나. 고마워, 잘 간직할게!')+'”',btn('done','가방으로','gold'),id);
    }
    card.onclick=e=>{
      const b=e.target.closest('button');
      if(!b||!card.contains(b))return;
      const k=b.dataset.do;
      g.AU.play('click');
      if(changed){if(k==='done')close();return}
      if(k==='cancel')return close();
      if(k==='back')return pick();
      if(k==='friends'&&plush)return friends();
      if(mode==='friends'&&b.dataset.to)return confirmGift(b.dataset.to);
      if(k==='discard'&&mode==='pick'){
        mode='discard';
        return show(label+' 한 개를 버릴까?','버리면 되찾을 수 없어. 수집 도감 기록은 남아.',btn('back','아니, 둘래')+btn('drop','한 개 버리기','red'));
      }
      if((k==='drop'&&mode==='discard')||(k==='send'&&mode==='send')||(k==='release'&&!plush))finish();
    };
    if(parent)pick();else confirmGift('sudal');
  }
  function offerOtter(s,item){
    if(!canGiftOtter(s,item)||!s.bag.includes(item))return false;
    return new Promise(resolve=>open(null,s,item,LIFE_DATA.PLUSH[item.id],TOYS.icon(item.id),resolve));
  }
  window.BAG_ACTIONS={open,take,canGiftOtter,offerOtter};
})();
