// 세종 그림 극장. 그림마다 같은 100×100 무대, 글자·색 구분 없이 실루엣으로도 구별한다.
(() => {
  const gold='#ffbe44',sun='#ffe279',red='#ee7250',blue='#439bcb',mint='#55bd92',green='#81bd56',
    ink='#213d52',white='#fff9df',sand='#e5aa67',brown='#a86946',pink='#ef8497',purple='#9576bf';
  const P=(d,c='none')=>`<path d="${d}" fill="${c}"/>`;
  const C=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const R=(x,y,w,h,c,r=5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const G=(a,x,y,z=1)=>`<g transform="translate(${x} ${y}) scale(${z})">${a}</g>`;
  const eyes=(x,y)=>G(C(-11,0,2.2,ink)+C(11,0,2.2,ink)+P('M-5 5q5 6 10 0'),x,y);
  const beam=P('M50 5V15M18 18l7 7M5 50H15M18 82l7-7M50 95V85M82 82l-7-7M95 50H85M82 18l-7 7');
  const star=P('M50 7L63 34L94 38L71 60L76 90L50 75L24 90L29 60L6 38L37 34Z',gold)+P('M50 20L56 40L25 44',sun);
  const sprout=P('M50 86V53M50 61Q9 65 9 23Q52 22 50 61M50 51Q50 11 92 12Q90 51 50 51',green)+P('M26 40L49 61M72 30L50 52');
  const book=c=>R(19,9,65,79,c,8)+R(19,69,66,20,white,7)+P('M28 78H76M32 10V69')+G(star,39,21,.4);
  const face=c=>R(14,32,72,56,c,26)+eyes(50,57);
  const light=c=>R(33,13,34,14,brown)+R(33,74,34,11,brown)+P('M50 85v9M42 85v8M58 85v8')+R(17,24,66,52,c,22)+P('M39 24Q23 49 39 76M61 24Q77 49 61 76');
  const petal=Array.from({length:6},(_,i)=>`<g transform="rotate(${i*60} 50 45)">${C(50,22,14,pink)}</g>`).join('');
  const art={
    눈:C(50,64,28,white)+C(50,34,20,white)+R(27,44,46,9,red)+G(eyes(50,50),14,-4,.72)+R(26,13,49,9,blue)+R(34,4,33,11,blue)+C(50,65,2,ink)+C(50,77,2,ink),
    별:star,해:beam+C(50,50,29,gold)+eyes(50,48),달:P('M60 8A41 41 0 1 0 92 63Q40 75 60 8',sun)+G(eyes(50,50),6,26,.6),
    물:P('M50 6C44 25 18 43 18 62A32 31 0 1 0 82 62Q81 47 50 6',blue)+P('M29 59Q29 44 45 31',white)+eyes(52,65),
    꽃:P('M50 52V94M50 93Q22 92 22 73Q46 72 50 93',mint)+petal+C(50,45,16,sun)+G(eyes(50,50),19,12,.63),
    씨앗:P('M78 14Q19 17 20 60C19 103 99 98 78 14Z',sand)+P('M35 73Q44 47 65 30'),
    새싹:sprout+P('M9 86Q40 63 91 86Z',brown),
    나무:R(43,51,14,42,brown)+C(29,48,22,green)+C(70,48,22,green)+C(50,32,26,mint)+P('M30 50L50 67V30M50 58L69 43'),
    당근:G(sprout,23,-2,.65)+P('M22 43Q25 32 50 35Q79 30 77 45L52 93Q46 97 41 87Z','#fa9638')+P('M29 58h17m10 12h7'),
    도토리:P('M19 42Q20 80 50 91Q84 78 80 42Z',sand)+P('M45 22Q46 10 58 9M13 45C8 8 88 9 87 45Z',brown)+eyes(50,61),
    토끼:R(20,5,20,49,white,10)+R(56,6,20,49,white,10)+P('M30 15v20M66 16v19',pink)+face(white)+C(49,60,3,pink),
    개구리:face(mint)+C(30,32,15,mint)+C(70,32,15,mint)+C(30,32,6,ink)+C(70,32,6,ink)+R(18,45,64,36,green,16)+P('M30 57Q50 79 70 57'),
    고양이:P('M14 51L15 10L43 35H60L85 10V55Z',sand)+face(sand)+P('M6 62h17M78 62h16M9 73l14-5M77 68l16 5'),
    곰:C(22,32,16,brown)+C(78,32,16,brown)+face(sand),
    원숭이:C(16,53,12,sand)+C(84,53,12,sand)+C(50,48,39,brown)+face('#ffdb98'),
    새:P('M21 47Q26 13 52 15Q77 15 79 52L94 72Q20 103 21 47',blue)+P('M23 38L5 51H25Z',gold)+C(40,34,3,ink)+P('M49 49Q47 80 82 67Z',white)+P('M44 81v10M59 81v10'),
    무당벌레:C(50,25,18,ink)+C(50,57,34,red)+P('M50 23V90M38 15l-8-8M62 15l8-8')+[34,66].map(x=>C(x,47,5,ink)+C(x,66,4,ink)).join(''),
    우산:P('M50 9V81Q50 99 33 84')+P('M7 52C7 4 93 4 93 52Q72 40 64 52Q48 42 35 52Q20 41 7 52Z',red)+P('M35 52Q36 22 50 15Q65 24 64 52Q48 42 35 52',white),
    구름:P('M25 74C0 75 3 36 25 40C25 6 73 6 74 41C98 40 101 74 75 74Z','#b5c8db')+eyes(50,49),
    비:P('M25 56C0 58 3 25 27 29C24 2 72 0 74 29C98 26 101 57 75 56Z','#8396b2')+P('M28 66l-7 15M49 67L37 91M70 66l-8 18'),
    사탕:P('M29 42L7 22V72L29 58M69 40L93 24V76L69 57',pink)+C(50,49,26,pink)+P('M28 32L62 71M38 25L74 61',white),
    약과:petal.replaceAll(pink,sand)+C(50,45,17,brown)+C(50,45,8,gold),
    꿀:R(23,26,54,62,gold,16)+R(24,15,52,14,sand)+R(21,42,58,29,white)+G(eyes(50,50),5,10,.9),
    밥:P('M15 48C9 25 30 25 32 28Q45 7 61 22Q83 18 84 50',white)+P('M9 46H91Q82 89 50 86Q17 86 9 46Z',blue)+R(35,81,30,9,blue)+eyes(50,60),
    숟갈:P('M44 51C16 48 20 12 50 10C83 11 81 50 56 51L58 85Q50 96 42 85Z',white)+P('M37 30q4-9 16-9'),
    찻잔:P('M70 45Q97 39 91 54Q90 66 73 65',white)+P('M12 36H79V52Q76 84 46 84Q14 82 12 52Z',mint)+P('M28 28q-8-9 2-18M50 27q-8-9 4-18')+eyes(46,57),
    편지:R(8,22,84,57,white)+P('M9 26L50 58L91 26M9 74L35 50M91 74L65 50')+C(50,55,9,red),
    가방:P('M36 27V13H64V27')+R(17,23,66,64,red,12)+R(25,49,50,29,gold)+P('M26 59H74M63 59v7'),
    책:book(mint),동화책:book(red),지도:P('M9 22L36 11L64 23L91 11V76L64 88L36 76L9 87Z',white)+P('M36 11V76M64 23V88M11 54L35 45L64 62L89 47')+C(64,43,10,red),
    다리:P('M5 47Q50 3 95 47V69Q50 30 5 69Z',sand)+P('M18 39V58M38 29V49M62 29V49M82 39V58M7 82q10-8 20 0t20 0t20 0t20 0'),
    돌:P('M9 77L17 47L39 26L70 29L93 69L80 80Z','#91a5af')+P('M13 61L38 39L72 42L70 29L39 26L17 47Z','#dbe5eb'),
    계단:P('M6 88V66H29V44H52V22H91V88Z','#98b6c5')+P('M14 79H81V33'),
    오르막:P('M5 84L92 19V84Z',sand)+C(26,44,12,blue),
    배:P('M7 61H93L74 85H26Z',brown)+P('M48 10L14 51H48ZM56 20L80 51H56Z',white),
    북:R(15,28,70,56,red,15)+R(14,24,72,16,white,8)+R(15,69,70,13,gold)+P('M21 40L35 68L47 40L62 68L78 40M20 9L41 30M78 9L58 30'),
    종:P('M15 68Q27 59 27 41Q27 11 50 15Q74 12 74 41Q74 56 86 69Z',gold)+C(50,77,9,sand)+P('M34 45Q34 28 46 27'),
    신발:P('M10 37L41 35L54 50Q96 47 91 78H12Z',red)+R(9,69,83,12,white)+P('M38 50l9-9M48 58L59 49'),
    등불:light(gold),꺼진등:light('#698198'),
    하트:P('M50 89L13 52C-6 15 31 3 50 30C70 4 109 20 85 55Z',pink)+P('M17 38q0-13 13-12'),
    집:P('M19 44H81V89H19Z',white)+P('M8 47L50 10L92 47Z',red)+R(39,59,22,30,brown),
    나비:P('M50 46C14 -2 -6 25 23 55C-2 82 41 99 50 62C65 98 97 81 77 54C108 18 75 3 50 46Z',purple)+C(26,39,8,sun)+C(74,39,8,sun)+P('M50 43V76M50 43L39 22M50 43L61 22'),
    깃발:P('M22 9V92')+P('M23 13Q51 2 86 21V63Q57 40 23 53Z',red)
  };
  function icon(k){
    if(!Object.prototype.hasOwnProperty.call(art,k))return `<b class="skGlyph">${k}</b>`;
    return `<svg aria-hidden="true" viewBox="0 0 100 100" stroke="${ink}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${art[k]}</svg>`;
  }
  window.SJ_PAPER={icon,has:k=>Object.prototype.hasOwnProperty.call(art,k)};
})();
