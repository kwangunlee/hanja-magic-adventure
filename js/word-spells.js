// 표제어는 직접 정한다. 독음은 첫소리와 유월·시월처럼 달라지는 경우가 있어 따로 둔다.
// 같은 전술은 같은 비용 규칙을 쓰고, 그림과 속성은 낱말의 뜻으로 정한다.
(() => {
  const shapes = {
    blaze:['불꽃','火'], vent:['화산','火'], fireline:['불길','火'],
    wave:['파도','水'], rain:['물방울','水'], spring:['샘물','水'],
    gale:['회오리','風'], feather:['깃바람','風'], storm:['벼락','雷'],
    beam:['햇살','日'], moon:['달빛','光'], nova:['별빛','光'],
    ridge:['바위','土'], wall:['성벽','土'], crystal:['수정','金'],
    blades:['검무','金'], grove:['새싹','木'], blossom:['꽃비','木'],
    scroll:['붓결',null], ring:['울림',null], ribbon:['인연',null], star:['별자리',null]
  };
  const moves = {
    dart:{cost:2,pow:29}, fan:{cost:3,pow:27,all:1},
    twin:{cost:3,pow:20,hits:2}, flurry:{cost:4,pow:16,hits:3},
    heavy:{cost:4,pow:52}, comet:{cost:5,pow:64,cd:1},
    pierce:{cost:4,pow:37,pierce:1}, sweep:{cost:4,pow:39,all:1},
    erupt:{cost:5,pow:42,all:1,burn:1,cd:1}, spread:{cost:4,pow:31,all:1,burn:1},
    ignite:{cost:4,pow:48,burn:1}, spark:{cost:3,pow:33,burn:1},
    tide:{cost:4,pow:38,all:1,shield:1,cd:1},
    shelter:{cost:4,pow:32,shield:2,cd:1}, guard:{cost:3,pow:31,shield:1},
    calm:{cost:3,pow:28,weak:2}, squall:{cost:4,pow:32,all:1,weak:2},
    tempest:{cost:5,pow:41,all:1,weak:2,flyBonus:1.4,cd:1},
    shock:{cost:4,pow:39,stun:.5}, thunder:{cost:5,pow:37,all:1,stun:.35},
    bind:{cost:5,pow:32,stun:1,cd:2},
    leaf:{cost:2,pow:21,pct:.12}, bloom:{cost:4,pow:30,pct:.32},
    circle:{cost:4,pow:24,all:1,pct:.18}, share:{cost:5,pow:29,all:1,pct:.25,shield:1,cd:1},
    ink:{cost:2,pow:20,inkGain:1}, pool:{cost:3,pow:23,inkGain:2,cd:1},
    dawn:{cost:4,pow:28,all:1}, shine:{cost:4,pow:34}, gleam:{cost:3,pow:24}
  };
  const special={
    '火山':'용암 분출','大水':'홍수','大風':'회오리 낙하','雷光':'이어지는 번개',
    '白金':'백금 창','中止':'봉인','大王':'임금의 검','山水':'산과 폭포','一心':'마음 모으기'
  };
  const words=Object.create(null);
  function add(key,name,shape,move,meaning) {
    if (words[key] || !moves[move] || !shapes[shape] || key.length!==2 || ![...key].every(c=>DATA.HANJA[c])) throw Error('단어 자료 '+key);
    const [motif,element]=shapes[shape], h=moves[move];
    // 날짜는 해와 달로 그리되 먹물에 대한 빛의 약점 보너스는 주지 않는다.
    const el=/^[一二三四五六七八九十][月日]$/.test(key)?null:element;
    const text=[h.all?'모든 적 공격':'한 적 공격'];
    if(h.hits)text.push(h.hits+'연타');
    if(h.burn)text.push('화상 2턴');
    if(h.shield)text.push('받는 피해 70% 감소 '+h.shield+'회');
    if(h.pct)text.push('체력 '+Math.round(h.pct*100)+'% 회복');
    if(h.weak)text.push('적 공격력 40% 감소 '+h.weak+'턴');
    if(h.stun)text.push(h.stun===1?'한 턴 멈춤':'멈출 확률 '+Math.round(100*h.stun)+'%');
    if(h.inkGain)text.push('먹물 +'+h.inkGain);
    if(h.pierce)text.push('장막 관통');
    if(h.flyBonus)text.push('날아다니는 적에게 '+h.flyBonus+'배');
    if(h.cd)text.push('사용 후 '+h.cd+'턴 대기');
    if(key==='中止')text.push('준비 중인 필살기 취소');
    if(key==='一心')text.push('붓돌이와 동료 한 명당 위력 +4, 최대 +16');
    words[key]={...h,key,name,shape,move,meaning,motif:special[key]||motif,el,k:'atk',desc:text.join(' · ')};
  }
  const list=`
火力 화력 blaze ignite 불이 내는 힘
火山 화산 vent erupt 땅속의 마그마가 솟아 나와 생긴 산
山火 산화 fireline spread 산에 난 불, 곧 산불
大火 대화 fireline erupt 크게 번진 불
火光 화광 blaze spark 불에서 나오는 빛
水火 수화 blaze twin 물과 불을 아울러 이르는 말
水力 수력 wave tide 흐르는 물이나 떨어지는 물이 내는 힘
水上 수상 wave fan 물의 표면이나 물 위
水中 수중 rain bind 물속
水門 수문 wave sweep 물의 흐름을 조절하는 문
水生 수생 grove leaf 물에서 나고 자람
生水 생수 spring bloom 땅에서 솟아난 깨끗한 물
山水 산수 spring share 산과 물이 어우러진 경치
水土 수토 spring guard 물과 흙, 또는 그 고장의 자연환경
水軍 수군 wave flurry 옛날에 바다와 강을 지키던 군대
水月 수월 moon dawn 물에 비친 달
水光 수광 rain fan 물 위에 비치는 빛
大水 대수 wave sweep 크게 불어난 물
中水 중수 rain dart 한 번 쓴 물을 깨끗이 처리해 다시 쓰는 물
風力 풍력 gale squall 바람이 미는 힘
大風 대풍 gale tempest 세차게 부는 큰 바람
東風 동풍 feather fan 동쪽에서 불어오는 바람
西風 서풍 feather calm 서쪽에서 불어오는 바람
南風 남풍 feather circle 남쪽에서 불어오는 바람
北風 북풍 gale bind 북쪽에서 불어오는 바람
山風 산풍 gale fan 산에서 불어오는 바람
風光 풍광 feather pool 눈앞에 펼쳐진 자연의 경치
風水 풍수 gale tide 바람과 물 등 땅의 생김새를 살피는 일
風土 풍토 feather guard 한 고장의 날씨와 땅의 성질
風月 풍월 feather dawn 맑은 바람과 밝은 달
風雷 풍뢰 storm thunder 바람과 우레
雷光 뇌광 storm thunder 번개가 칠 때 번쩍이는 빛
雷火 뇌화 storm ignite 번개가 떨어져 생긴 불
光力 광력 beam heavy 빛의 세기
日光 일광 beam dawn 해에서 오는 빛
月光 월광 moon circle 달에서 비쳐 오는 빛
白光 백광 nova shine 하얗게 빛나는 빛
金光 금광 beam shine 금빛으로 반짝이는 빛
日月 일월 star share 해와 달
白日 백일 beam gleam 환하게 밝은 대낮
日中 일중 beam shine 해가 높이 뜬 한낮
日日 일일 star ink 하루하루, 날마다
月日 월일 moon gleam 달과 날
月中 월중 moon gleam 한 달 동안
年月 연월 star guard 해와 달, 지나가는 세월
年中 연중 star guard 한 해 동안
年年 연년 star pool 해마다
生年 생년 blossom leaf 태어난 해
生日 생일 blossom bloom 태어난 날
年長 연장 grove guard 나이가 더 많음
長年 장년 grove shelter 오랜 세월
靑年 청년 grove twin 젊은 나이의 사람
靑山 청산 grove circle 나무가 푸르게 우거진 산
山中 산중 ridge guard 산속
山上 산상 ridge sweep 산의 위쪽
山下 산하 ridge calm 산 아래
山門 산문 wall guard 산에 있는 절의 큰 문
山木 산목 grove guard 산에서 자라는 나무
山土 산토 ridge dart 산에서 나는 흙
土山 토산 ridge heavy 흙으로 된 산
金山 금산 crystal heavy 금이 나는 산
大山 대산 ridge comet 크고 높은 산
小山 소산 ridge dart 작은 산
山外 산외 ridge pierce 산의 바깥
土木 토목 wall shelter 땅을 다듬고 다리나 길을 놓는 일
土中 토중 ridge bind 흙 속
國土 국토 wall shelter 나라의 땅
大木 대목 grove shelter 큰 나무
木門 목문 grove guard 나무로 만든 문
木人 목인 grove twin 나무로 깎은 사람 모양
金力 금력 crystal heavy 돈이 가진 힘
白金 백금 crystal pierce 은백색의 귀한 금속
金門 금문 crystal shelter 금빛으로 장식한 문
人力 인력 ring twin 사람이 몸을 움직여 내는 힘
力學 역학 ring heavy 힘과 물체의 움직임을 연구하는 학문
心力 심력 ring bloom 마음을 써서 애쓰는 힘
國力 국력 wall comet 나라가 가진 힘
軍力 군력 blades flurry 군대의 힘
學力 학력 scroll pool 공부해서 쌓은 실력
大力 대력 ring heavy 아주 큰 힘
一心 일심 ring calm 하나로 모은 마음
中心 중심 ring guard 한가운데, 또는 가장 중요한 부분
心中 심중 ring calm 마음속
小心 소심 ring guard 겁이 많고 조심스러움
心友 심우 ribbon bloom 속마음을 나누는 친구
心學 심학 scroll pool 마음을 살피고 닦는 학문
人心 인심 ribbon circle 사람들이 품은 마음
民心 민심 ribbon share 백성의 마음
外心 외심 ring pierce 삼각형의 세 꼭짓점에서 같은 거리에 있는 점
心火 심화 blaze spark 마음속에서 치미는 화
心門 심문 ring guard 마음의 문
心外 심외 ring calm 생각하지 못했던 뜻밖의 일
中止 중지 ring bind 하던 일을 도중에 그만둠
止水 지수 spring calm 흐르지 않고 고요한 물
光年 광년 star comet 빛이 일 년 동안 나아가는 거리
光學 광학 beam pierce 빛의 성질을 연구하는 학문
月下 월하 moon calm 달빛 아래
大金 대금 crystal flurry 아주 많은 돈
年金 연금 crystal pool 일정한 나이 등이 되면 정기적으로 받는 돈
中年 중년 star shelter 청년과 노년 사이의 나이
學長 학장 scroll heavy 대학의 한 단과 대학을 이끄는 사람
三國 삼국 blades flurry 세 나라, 우리 역사에서는 고구려와 백제와 신라
大國 대국 wall comet 영토가 넓거나 힘이 센 나라
小國 소국 wall dart 크기가 작은 나라
國外 국외 feather sweep 한 나라의 범위 밖
大韓 대한 wall share 대한민국을 줄여 부르는 말
寸心 촌심 ring leaf 작고 소중한 마음, 자기 마음을 낮추어 이르는 말
學校 학교 scroll share 함께 배우고 가르치는 곳
學年 학년 scroll guard 학교에서 공부하는 한 해의 단계
學生 학생 scroll ink 학교에서 배우는 사람
學友 학우 ribbon circle 함께 공부하는 친구
學兄 학형 scroll twin 함께 공부하는 친구를 높여 부르는 말
敎學 교학 scroll twin 가르치고 배움
敎室 교실 scroll guard 학교에서 수업하는 방
校門 교문 wall guard 학교를 드나드는 문
校長 교장 scroll shelter 학교를 이끄는 선생님
校友 교우 ribbon twin 같은 학교를 다니거나 나온 친구
校外 교외 feather fan 학교 밖
校風 교풍 feather circle 학교마다 다른 분위기나 전통
下校 하교 feather ink 수업을 마치고 학교에서 집으로 돌아감
大學 대학 scroll comet 고등학교를 마치고 전문 분야를 배우는 곳
中學 중학 scroll twin 초등학교를 마친 뒤 다니는 중학교
先生 선생 scroll bloom 먼저 배워서 다른 사람을 가르치는 분
先人 선인 scroll guard 우리보다 앞선 시대에 살았던 사람
先王 선왕 wall guard 지금 임금의 바로 앞 임금
門下 문하 scroll pool 스승에게 가르침을 받는 자리
門外 문외 wall pierce 문 밖
大門 대문 wall shelter 집으로 들어가는 큰 문
中門 중문 wall guard 대문과 안채 사이에 있는 문
東門 동문 wall twin 동쪽으로 난 문
西門 서문 wall calm 서쪽으로 난 문
南門 남문 wall fan 남쪽으로 난 문
北門 북문 wall bind 북쪽으로 난 문
門生 문생 scroll ink 가르침을 받는 제자
室外 실외 feather fan 건물의 바깥
室長 실장 scroll guard 한 부서를 맡아 이끄는 사람
王室 왕실 wall shelter 임금과 그 집안
王國 왕국 wall sweep 임금이 다스리는 나라
國王 국왕 blades heavy 한 나라를 다스리는 임금
大王 대왕 blades comet 훌륭한 임금을 높여 부르는 말
女王 여왕 blades sweep 여자 임금
王女 왕녀 blossom shine 왕의 딸
國民 국민 ribbon share 한 나라에 속한 사람들
國學 국학 scroll pool 자기 나라의 역사와 문화를 연구하는 학문
國軍 국군 blades flurry 나라를 지키는 군대
軍人 군인 blades twin 군대에서 나라를 지키는 사람
大軍 대군 blades sweep 많은 병사로 이루어진 군대
友軍 우군 blades guard 전투에서 같은 편인 군대
外國 외국 feather fan 자기 나라가 아닌 다른 나라
外人 외인 feather pierce 다른 나라 사람이나 바깥사람
韓國 한국 ribbon share 우리나라 대한민국을 줄인 말
韓日 한일 star twin 한국과 일본
日韓 일한 star twin 일본과 한국
韓中 한중 star twin 한국과 중국
中韓 중한 star twin 중국과 한국
韓人 한인 ribbon guard 한국 사람
中國 중국 ridge heavy 우리나라 서쪽에 있는 나라
民國 민국 ribbon guard 국민이 주인인 나라
人民 인민 ribbon fan 나라를 이루는 사람들
母國 모국 ribbon share 자기가 태어나고 자란 나라
父母 부모 ribbon share 아버지와 어머니
父女 부녀 ribbon twin 아버지와 딸
母女 모녀 blossom circle 어머니와 딸
兄弟 형제 blades twin 형과 아우
父兄 부형 ribbon guard 아버지와 형, 또는 학생의 보호자
兄長 형장 ribbon guard 형을 높여 부르는 말
長女 장녀 blossom bloom 맏딸
女人 여인 blossom circle 어른 여자
友人 우인 ribbon bloom 친구를 뜻하는 말
大人 대인 ring heavy 몸과 마음이 자란 어른
小人 소인 ring dart 작은 사람 또는 자신을 낮춰 이르는 말
人生 인생 star bloom 사람이 살아가는 한평생
生人 생인 spring leaf 살아 있는 사람
生母 생모 blossom bloom 자기를 낳은 어머니
生父 생부 ribbon guard 자기를 낳은 아버지
生長 생장 grove bloom 살아 있는 것이 자라남
長生 장생 grove share 오래도록 삶
一生 일생 grove circle 태어나서 살아가는 한평생
生生 생생 grove leaf 끊임없이 새로 생겨남
人人 인인 ribbon fan 사람마다
萬人 만인 ribbon sweep 아주 많은 사람, 모든 사람
萬年 만년 star share 만 년, 아주 오랜 세월
萬一 만일 star guard 혹시 일어날지 모르는 경우
一萬 일만 star comet 천이 열인 수
一日 일일 beam ink 하루 또는 달의 첫째 날
一月 일월 moon ink 한 해의 첫 번째 달
一寸 일촌 ribbon guard 부모와 자식 사이의 촌수
三寸 삼촌 ribbon twin 나와 부모님의 형제자매 사이의 촌수
四寸 사촌 ribbon circle 부모님의 형제자매가 낳은 자녀와 나의 사이
六寸 육촌 ribbon bloom 부모님 사촌의 자녀와 나의 사이
八寸 팔촌 ribbon share 부모님 육촌의 자녀와 나의 사이
大小 대소 ring twin 큰 것과 작은 것
中小 중소 ring guard 중간 크기와 작은 크기
大中 대중 ring heavy 큰 것과 중간 크기
上下 상하 ring twin 위와 아래
上中 상중 ring heavy 위와 가운데
中下 중하 ring calm 가운데와 아래
上水 상수 spring bloom 마실 수 있게 깨끗이 한 수돗물
下水 하수 wave sweep 쓰고 난 물이나 빗물이 흘러가는 물길
水下 수하 wave bind 물 아래
上山 상산 ridge heavy 산으로 올라감
下山 하산 ridge fan 산에서 내려옴
上人 상인 ring guard 덕이 높은 스님
下人 하인 ring calm 옛날 남의 집에서 심부름하던 사람
上王 상왕 wall guard 자리를 물려준 임금
王上 왕상 wall guard 임금을 높여 이르는 말
長大 장대 ridge heavy 길고 큼
長兄 장형 ribbon guard 맏형
東西 동서 feather twin 동쪽과 서쪽
南北 남북 gale twin 남쪽과 북쪽
東南 동남 feather sweep 동쪽과 남쪽 사이의 방향
東北 동북 storm shock 동쪽과 북쪽 사이의 방향
西南 서남 feather circle 서쪽과 남쪽 사이의 방향
西北 서북 gale squall 서쪽과 북쪽 사이의 방향
南東 남동 feather fan 남쪽과 동쪽 사이의 방향
南西 남서 feather twin 남쪽과 서쪽 사이의 방향
北東 북동 storm thunder 북쪽과 동쪽 사이의 방향
北西 북서 gale fan 북쪽과 서쪽 사이의 방향
北上 북상 gale heavy 북쪽으로 올라감
南下 남하 feather sweep 남쪽으로 내려감
中東 중동 ridge fan 아시아 서쪽과 아프리카 북동쪽에 걸친 지역
東山 동산 ridge guard 동쪽에 있는 산
西山 서산 beam calm 서쪽에 있는 산
南山 남산 grove guard 남쪽에 있는 산
北山 북산 ridge heavy 북쪽에 있는 산
中外 중외 feather twin 안과 밖
`;
  for(const line of list.trim().split('\n')){
    const [key,name,shape,move,...meaning]=line.split(' ');
    add(key,name,shape,move,meaning.join(' '));
  }
  // 달과 날짜, 햇수, 큰 수. 천체의 수와 별자리 모양도 숫자를 따라 바뀐다.
  const digits='一二三四五六七八九十', sounds='일이삼사오육칠팔구십';
  const days=['하루','이틀','사흘','나흘','닷새','엿새','이레','여드레','아흐레','열흘'];
  const months=['일월','이월','삼월','사월','오월','유월','칠월','팔월','구월','시월'];
  const tactics=['ink','twin','fan','calm','bloom','guard','flurry','shock','circle','sweep'];
  for(let i=0;i<10;i++){
    const d=digits[i], n=i+1, sound=sounds[i];
    if(i>0){
      add(d+'月',months[i],'moon',tactics[i],'한 해의 '+n+'번째 달');
      add(d+'日',sound+'일','beam',tactics[(i+1)%10],days[i]+', 또는 달의 '+n+'번째 날');
      if(i<9)add(d+'十',sound+'십','ring',tactics[(i+2)%10],'10이 '+n+'개인 수, '+(10*n));
      add(d+'萬',sound+'만','star',tactics[(i+3)%10],'만이 '+n+'개인 수, '+n+'만');
    }
    if(i<9) add('十'+d,'십'+sound,'star',tactics[i],'열에 '+n+'을 더한 수, '+(10+n));
    add(d+'年',sound+'년','star',tactics[(i+6)%10],n+'년 동안, 달로는 '+n*12+'개월');
  }
  const all=Object.values(words);
  function known(s){
    if(!Array.isArray(s.spellbook))return [];
    const learned=new Set(s.learned);
    return [...new Set(s.spellbook)].filter(k=>typeof k==='string'&&words[k]&&[...k].every(c=>learned.has(c)));
  }
  function discover(s,key){
    if(!words[key]||![...key].every(c=>s.learned.includes(c)))return false;
    const found=known(s);
    if(found.includes(key))return false;
    s.spellbook=[key,...found];
    return true;
  }
  function unavailable(b,key){
    const h=words[key];
    if(!b)return '전투에서 사용해요';
    if(b.support)return '다음 턴에 사용해요';
    if(b.cds[key])return b.cds[key]+'턴 뒤에 사용해요';
    if(b.ink<h.cost)return '먹물 '+(h.cost-b.ink)+'칸 부족';
    return '';
  }
  function lock(s,b,key){
    if(!known(s).includes(key))return '먼저 조합해 보세요';
    return unavailable(b,key);
  }
  window.WORDS={words,all,shapes,known,discover,lock,unavailable};
})();
