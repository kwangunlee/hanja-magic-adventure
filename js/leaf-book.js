// 글자 잎은 현재 플레이어의 기록만 읽는다. 읽기 카드도 같은 자리에서 다시 연습할 수 있다.
(() => {
  const D = window.DATA;
  function record(s, ch, miss, hinted = false) {
    if (!D.ORDER.includes(ch)) return;
    const notes = s.review || (s.review = {});
    const before = notes[ch] || 0;
    if (miss || hinted) notes[ch] = Math.min(6, before + (miss ? 2 : 1));
    else if (before <= 2) delete notes[ch];
    else notes[ch] = before - 2;
  }
  function exam(s, questions) {
    const chars = new Set(questions.flatMap(q => [...(q.ch || '')]));
    for (const ch of chars) if (s.learned.includes(ch)) record(s, ch, true);
  }
  function picks(s) {
    return D.ORDER.filter(c => s.learned.includes(c) && s.review?.[c] > 0)
      .sort((a, b) => s.review[b] - s.review[a]).slice(0, 3);
  }
  function strip(s) {
    const list = picks(s);
    if (!list.length) return '';
    return '<div class="rev"><div>붓돌이와 한 번 더<small>힌트를 보거나 헷갈린 글자예요.</small></div>' +
      list.map(c => '<button type="button" data-review="' + c + '"><b>' + c + '</b>' +
        (D.HANJA[c].readOnly ? '읽기' : '쓰기') + '</button>').join('') + '</div>';
  }

  // 지역을 되살리면 짧은 뒷이야기가 열린다. 아직 못 본 장면은 미리 보여 주지 않는다.
  const pages = [
    ['火','불꽃골','빵집 굴뚝에서 고소한 냄새가 났어. 불씨가 빵 한가운데에 작은 불꽃 무늬를 찍어 놓았지.'],
    ['水','맑은내','관평천에 물이 차오르자 물가의 납작한 돌 위로 젖은 발자국이 이어졌어. 누구의 발일까?'],
    ['木','도깨비숲','깨비가 나무에 그네를 달았어. 옆자리는 비워 두었대. 같이 탈 친구가 생겼거든.'],
    ['山','바위산','바우의 어깨에서 바라본 산봉우리가 세 개였어. 가운데가 제일 높아서 꼭 山처럼 보였지.'],
    ['風','구름봉','휘리가 손을 휘젓자 바람이 창문을 두드렸어. 방 안의 일기장이 한 장씩 넘어갔지.'],
    ['友','묵왕성','친구에게 편지를 썼어. 맨 아래에는 아주 작은 글씨로 적었지. ‘오늘도 내 글자가 되어 준 먹에게, 고마워.’']
  ];
  function journal(s) {
    const got = pages.filter((_, i) => s.flags['c' + (i + 1) + 'done']).length;
    return '<section class="leafbook"><strong>관평동에 돌아온 글자 · ' + got +
      '/6</strong><div>' + pages.map(([c, name], i) => {
        const open = !!s.flags['c' + (i + 1) + 'done'];
        return '<button type="button" data-memory="' + i + '" ' + (open ? '' : 'disabled') +
          '><b>' + (open ? c : '?') + '</b>' + (open ? name : (i + 1) + '장') + '</button>';
      }).join('') + '</div><p aria-live="polite">글자 잎을 되찾으면 붓돌이의 이야기가 열려요.</p></section>';
  }
  function bind(root) {
    const tabs = [...root.querySelectorAll('[data-memory]:enabled')];
    for (const tab of tabs) tab.onclick = () => {
      const [ch, , story] = pages[Number(tab.dataset.memory)];
      tabs.forEach(t => t.setAttribute('aria-pressed', String(tab === t)));
      root.querySelector('.leafbook p').textContent = D.HANJA[ch].hun + ' ' + D.HANJA[ch].eum + ' · ' + story;
    };
    tabs[tabs.length - 1]?.click();
  }
  function seal(ch, pos) {
    const strokes = window.HANJA_STROKES?.[ch]?.strokes;
    if (!strokes || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ring = document.createElement('div');
    ring.className = 'spell-seal';
    ring.setAttribute('aria-hidden', 'true');
    ring.style.left = pos.x + 'px';
    ring.style.top = pos.y + 'px';
    ring.style.setProperty('--aura', D.EL_COL[D.HANJA[ch].el] || '#eb9928');
    ring.innerHTML = '<svg viewBox="0 0 1024 1024"><g transform="translate(0 900) scale(1 -1)">' +
      strokes.map(d => '<path d="' + d + '"/>').join('') + '</g></svg>';
    document.body.appendChild(ring);
    setTimeout(() => ring.remove(), 850);
  }
  window.LeafBook = { record, exam, picks, strip, journal, bind, seal };
})();
