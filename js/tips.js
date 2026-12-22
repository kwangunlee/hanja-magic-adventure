/* 한자 마법 대모험 — 붓돌이 꿀팁: 새 놀이를 처음 만났을 때 한 번씩, 놀이를 멈추지 않는 작은 알림으로 알려 준다 */
(function () {
  const G = () => window.GAME_API;
  const AUTO = /[?&]autotest/.test(location.search);
  const TIPS = [
    { id:'oakWalk',when:(s,e)=>e.area.id==='gp'&&s.flags.oak_invite&&!s.flags.oak_walk,text:'콩이가 같이 산에 가재! 왼쪽 위 할 일을 펼쳐서 길 안내를 눌러 봐.' },
    { id: 'night', when: (S, E) => E.area.id === 'gp' && window.SKY && window.SKY.night() > 0.6, text: '밤이 되면 가로등이 켜져. 수변공원 벤치에 앉으면 아침까지 기다릴 수도 있어!' },
    { id: 'rain', when: (S, E) => E.area.id === 'gp' && window.SKY && window.SKY.weather() === 'rain', text: '비 오는 날엔 물고기가 잘 물어! 나비랑 잠자리는 비를 피해 숨었대.' },
    { id: 'reqmark', when: () => !!document.querySelector('.reqmark:not([hidden])'), text: '머리 위에 ! 가 보이면 부탁이 있다는 뜻이야. 말을 걸어 봐!' },
    { id: 'otterheart', when: S => S.flags.otter_done, text: '수달 머리 위의 하트가 친밀도야. 인사하고 사진을 찍으면 쑥쑥 올라!' },
    { id: 'album', when: S => ((S.wild || {}).photos || []).length > 0, text: '찍은 사진은 가방의 ‘관찰 사진첩’에서 볼 수 있어.' },
    { id: 'week', when: S => (S.day || 1) >= 2 && S.weekShown === S.day, text: '요일 이름은 모두 한자야! 月 火 水 木 金 土 日, 다 8급 한자란다. 요일마다 좋은 일이 하나씩 있어.' },
    { id: 'exam', when: S => S.learned.filter(c => window.DATA.GRADE[c] === '8급').length >= 30, text: '한자 도감에서 ‘실전 모의고사’를 볼 수 있어. 진짜 8급 시험처럼 50문제야!' },
    { id: 'sleep', when: (S, E) => E.area.id === 'home' && (S.time || 0) >= 1200, text: '밤에 내 방 침대에서 자면 다음 날 컨디션 최고! 전투가 훨씬 쉬워져.' }
  ];
  let el = null, hideT = 0, nextAt = performance.now()+15000;
  addEventListener('pointerdown',()=>el?.classList.remove('on'),true);
  function show(text) {
    if (!el) { el = document.createElement('div'); el.className = 'tiptoast'; el.innerHTML = '<img alt=""><p></p><button class="btn sm" type="button" aria-label="닫기">✕</button>'; document.body.appendChild(el); el.querySelector('button').onclick = () => { el.classList.remove('on'); }; }
    try { el.querySelector('img').src = window.ENGINE.portrait('butdol', 'happy'); } catch (e) { }
    el.querySelector('p').textContent = (G().fmt ? G().fmt(text) : text); el.classList.add('on'); clearTimeout(hideT); hideT = setTimeout(() => el.classList.remove('on'), 4600);
  }
  setInterval(() => {
    const g = G(); if (AUTO || !g || !window.ENGINE || window.ENGINE.mode !== 'explore' || !g.E.area) { if (el) el.classList.remove('on'); return; }
    const S = g.S; if (!S.flags.p_done || g.depth || g.E.frozen || g.E.stick || !document.getElementById('act').hidden || !document.getElementById('ov').hidden || performance.now() < nextAt || document.querySelector('.banner')) return;
    S.tips = S.tips || {};
    for (const t of TIPS) { if (S.tips[t.id]) continue; let ok = false; try { ok = t.when(S, g.E); } catch (e) { } if (ok) { S.tips[t.id] = 1; g.save(); show(t.text); nextAt = performance.now() + 90000; break; } }
  }, 1500);
  window.TIPS = { show, list: TIPS };
})();
