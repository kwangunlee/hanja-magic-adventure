/* 한자 마법 대모험 — 실전 모의고사 팩: 한국어문회 8급과 같은 짜임 (50문항 · 35문항 이상 합격)
   독음 24 · 훈음 24 · 필순 2. 실제 시험은 소리와 뜻을 직접 쓰지만, 게임에서는 골라 답한다.
   한자어 독음은 8급 한자로만 된 낱말이고, 읽는 소리는 손으로 적어 두었다 (두음 법칙: 女王 → 여왕, 年長 → 연장).
   획순은 한국 획순을 확인한 글자만 낸다 (free · readOnly 글자는 빼기). */
(function () {
  const G = () => window.GAME_API, D = () => window.DATA;
  const AUTO = /[?&]autotest/.test(location.search);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const TOTAL = 50, PASS = 35;

  // 8급 한자로만 된 낱말과 읽는 소리, 그 낱말이 들어간 문장
  const WORDS = [
    ['學校', '학교', '우리 {W} 운동장은 아주 넓어요.'], ['敎室', '교실', '쉬는 시간에 {W}에서 책을 읽었어요.'], ['先生', '선생', '담임 {W}님께 인사를 드렸어요.'],
    ['學生', '학생', '우리 반 {W}은 모두 스물다섯 명이에요.'], ['父母', '부모', '{W}님께 감사 편지를 썼어요.'], ['兄弟', '형제', '두 {W}가 사이좋게 놀아요.'],
    ['女王', '여왕', '동화 속 {W}이 왕관을 썼어요.', '女(계집 녀)는 낱말 맨 앞에서 ‘여’로 읽어요.'], ['國王', '국왕', '{W}은 백성을 아꼈어요.'], ['韓國', '한국', '우리나라 이름은 {W}이에요.'],
    ['國民', '국민', '모든 {W}이 함께 응원했어요.'], ['軍人', '군인', '{W} 아저씨께 편지를 보냈어요.'], ['東西', '동서', '이 길은 {W}로 길게 뻗어 있어요.'],
    ['南北', '남북', '{W}으로 흐르는 강이 있어요.'], ['外國', '외국', '{W}에서 친구가 놀러 왔어요.'], ['火山', '화산', '{W}이 연기를 내뿜어요.'],
    ['生日', '생일', '오늘은 동생의 {W}이에요.'], ['三寸', '삼촌', '{W}이 자전거를 고쳐 주셨어요.'], ['四寸', '사촌', '명절에 {W} 동생을 만났어요.'],
    ['外三寸', '외삼촌', '엄마의 남동생은 {W}이에요.'], ['大門', '대문', '{W} 앞에서 친구를 기다렸어요.'], ['校門', '교문', '아침마다 {W} 앞에서 인사해요.'],
    ['校長', '교장', '{W} 선생님께서 칭찬해 주셨어요.'], ['南大門', '남대문', '서울에는 {W}이 있어요.'], ['東大門', '동대문', '{W} 시장에 가 봤어요.'],
    ['大學', '대학', '사촌 언니는 {W}에 다녀요.'], ['學年', '학년', '{W}이 올라가서 새 교실로 옮겼어요.'], ['女學生', '여학생', '우리 반 {W}은 열두 명이에요.', '女(계집 녀)는 낱말 맨 앞에서 ‘여’로 읽어요.'],
    ['生水', '생수', '목이 말라서 {W}를 마셨어요.'], ['靑年', '청년', '씩씩한 {W}이 짐을 들어 주었어요.'], ['靑山', '청산', '푸른 {W}에 구름이 걸렸어요.'],
    ['白軍', '백군', '운동회에서 우리는 {W}이었어요.'], ['靑軍', '청군', '줄다리기에서 {W}이 이겼어요.'], ['中年', '중년', '{W} 아저씨가 길을 알려 주셨어요.'],
    ['萬一', '만일', '{W} 비가 오면 우산을 쓰자.'], ['王室', '왕실', '옛날 {W}에는 보물이 많았어요.'], ['人生', '인생', '할아버지께서 {W} 이야기를 들려주셨어요.'],
    ['長女', '장녀', '이모는 집안의 {W}예요.', '女(계집 녀)가 낱말 가운데나 끝에 오면 ‘녀’ 그대로 읽어요.'], ['女人', '여인', '그림 속 {W}이 미소 짓고 있어요.', '女(계집 녀)는 낱말 맨 앞에서 ‘여’로 읽어요.'],
    ['日月', '일월', '옛 그림에 {W}이 함께 그려져 있어요.'], ['山水', '산수', '{W}가 아름다운 마을이에요.'], ['水門', '수문', '비가 많이 와서 {W}을 열었어요.'],
    ['五月', '오월', '{W}에는 어린이날이 있어요.'], ['七月', '칠월', '{W}에 여름 방학이 시작돼요.'], ['三月', '삼월', '{W}에 새 학년이 시작돼요.'],
    ['八月', '팔월', '{W}은 무척 더워요.'], ['九月', '구월', '{W}이 되니 바람이 시원해요.'], ['東門', '동문', '성의 {W}으로 들어갔어요.'],
    ['大王', '대왕', '세종{W}은 한글을 만드셨어요.'], ['敎生', '교생', '{W} 선생님이 오셨어요.'], ['年長', '연장', '{W}자에게 먼저 인사해요.', '年(해 년)은 낱말 맨 앞에서 ‘연’으로 읽어요.'],
    ['中學生', '중학생', '옆집 언니는 {W}이에요.'], ['北門', '북문', '학교 {W} 쪽에 놀이터가 있어요.'], ['金土', '금토', '{W} 이틀 동안 비가 왔어요.']
  ];
  const hunEum = ch => { const h = D().HANJA[ch]; return h.hun + ' ' + h.eum; };
  const grade8 = () => Object.keys(D().GRADE).filter(c => D().GRADE[c] === '8급');

  function strokeQ(pool) {
    const cands = pool.filter(c => !D().HANJA[c].free && !D().HANJA[c].readOnly && window.HANJA_STROKES && window.HANJA_STROKES[c] && window.HANJA_STROKES[c].strokes.length >= 3);
    if (!cands.length) return null; const ch = pick(cands), d = window.HANJA_STROKES[ch], n = d.strokes.length, k = Math.floor(Math.random() * n);
    const svg = `<svg viewBox="0 0 1024 1024" class="ordsvg" aria-hidden="true"><g transform="translate(0,900) scale(1,-1)">${d.strokes.map((s, j) => `<path d="${s}" fill="${j === k ? '#d6302f' : '#c9bfa8'}"/>`).join('')}</g></svg>`;
    const opts = new Set([k + 1]); while (opts.size < Math.min(4, n)) opts.add(1 + Math.floor(Math.random() * n));
    return { part: '필순', q: `${ch}(${hunEum(ch)})에서 빨간 획은 몇 번째로 쓸까요?`, svg, a: (k + 1) + '번째', ops: shuffle([...opts].sort((x, y) => x - y).map(x => x + '번째')), ch };
  }
  function make() {
    const S = G().S, learned = new Set(S.learned), all8 = grade8(), pool = all8.filter(c => learned.has(c));
    const qs = [];
    // 독음 24: 배운 글자로만 된 낱말 (모자라면 한 글자 소리 묻기로 채운다)
    const words = shuffle(WORDS.filter(([w]) => [...w].every(c => learned.has(c))));
    for (const [w, r, s, note] of words.slice(0, 24)) {
      const others = shuffle(WORDS.filter(x => x[0] !== w && x[1].length === r.length && x[1] !== r).map(x => x[1]));
      const ops = shuffle([r, ...[...new Set(others)].slice(0, 3)]);
      qs.push({ part: '독음', q: '밑줄 친 漢字語(한자어)를 바르게 읽은 것은?', sent: s.replace('{W}', `<u class="hzu">${w}</u>`), a: r, ops, note, ch: w });
    }
    let fill = 24 - qs.length; const singles = shuffle(pool);
    for (let i = 0; i < fill; i++) { const ch = singles[i % singles.length], e = D().HANJA[ch].eum, ops = shuffle([e, ...shuffle([...new Set(pool.map(c => D().HANJA[c].eum).filter(x => x !== e))]).slice(0, 3)]); qs.push({ part: '독음', q: '다음 漢字의 音(소리)은?', big: ch, a: e, ops, ch }); }
    // 훈음 24: 18개는 훈음 고르기, 6개는 훈음에 맞는 한자 고르기
    const hs = shuffle(pool);
    for (let i = 0; i < 24; i++) {
      const ch = hs[i % hs.length];
      if (i < 18) qs.push({ part: '훈음', q: '다음 漢字의 訓(뜻)과 音(소리)은?', big: ch, a: hunEum(ch), ops: shuffle([hunEum(ch), ...shuffle(pool.filter(c => c !== ch && D().HANJA[c].eum !== D().HANJA[ch].eum)).slice(0, 3).map(hunEum)]), ch });
      else qs.push({ part: '훈음', q: `‘${hunEum(ch)}’에 알맞은 漢字는?`, a: ch, ops: shuffle([ch, ...shuffle(all8.filter(c => c !== ch)).slice(0, 3)]), glyph: 1, ch });
    }
    // 필순 2
    for (let i = 0; i < 2; i++) { const q = strokeQ(pool); if (q) qs.push(q); else { const ch = pick(pool); qs.push({ part: '필순', q: '다음 漢字의 訓(뜻)과 音(소리)은?', big: ch, a: hunEum(ch), ops: shuffle([hunEum(ch), ...shuffle(pool.filter(c => c !== ch)).slice(0, 3).map(hunEum)]), ch }); } }
    return qs;
  }

  function ask1(q, i) {
    const g = G();
    window.EXAM.cur = q;   // 시험용
    if (AUTO) return Promise.resolve(Math.random() < 0.82 ? q.a : q.ops.find(o => o !== q.a));
    return new Promise(res => {
      const m = g.modal(`<div class="mcard test exam" role="dialog" aria-label="실전 모의고사 ${i + 1}번">
        <div class="exbar"><i style="width:${(i / TOTAL * 100).toFixed(1)}%"></i></div>
        <p class="tnum">실전 모의고사 · ${q.part} · ${i + 1}/${TOTAL}</p><p class="tq">${esc(q.q)}</p>
        ${q.sent ? `<p class="exsent">${q.sent}</p>` : ''}${q.big ? `<div class="bigglyph">${esc(q.big)}</div>` : ''}${q.svg || ''}
        <div class="qopts">${q.ops.map((o, j) => `<button class="btn ${q.glyph ? 'glyphbtn' : ''}" type="button" data-j="${j}">${esc(o)}</button>`).join('')}</div>
        <div class="row" style="justify-content:space-between;margin-top:10px"><button class="btn sm" type="button" data-stop>그만 보기</button><span class="note">실제 시험처럼 정답은 끝나고 알려 줘요</span></div></div>`);
      m.querySelectorAll('[data-j]').forEach(b => b.onclick = () => { g.AU.play('click'); g.closeModal(m); res(q.ops[+b.dataset.j]); });
      m.querySelector('[data-stop]').onclick = () => { g.AU.play('click'); g.closeModal(m); res(null); };
    });
  }

  async function run() {
    const g = G(), S = g.S, pool = grade8().filter(c => S.learned.includes(c));
    if (pool.length < 20) { await g.ask(`<p>실전 모의고사는 8급 한자를 20자 넘게 배우면 볼 수 있어요. 지금 ${pool.length}자!</p><p class="note">그 전에는 짧은 모의 8급 시험(10문항)으로 연습해요.</p>`, [{ t: '알았어요', v: 1 }]); return; }
    const intro = await g.ask(`<h2>실전 모의고사</h2><p>한국어문회 8급 시험과 같은 짜임이에요.</p><p><b>독음 24</b> · <b>훈음 24</b> · <b>필순 2</b> = 50문항<br>35문항 이상 맞히면 <b>합격</b>!</p><p class="note">${pool.length >= 50 ? '8급 한자 50자에서 모두 나와요.' : `지금까지 배운 8급 한자 ${pool.length}자에서 나와요.`} 실제 시험은 50분 동안 소리와 뜻을 직접 쓰지만, 여기서는 골라서 답해요.</p>`, [{ t: '시작!', v: 1, c: 'red' }, { t: '다음에', v: 0 }]);
    if (intro !== 1) return;
    const qs = make(), t0 = Date.now(), ans = [];
    for (let i = 0; i < qs.length; i++) { const a = await ask1(qs[i], i); if (a === null) { await g.ask('<p>시험을 멈췄어요. 다음에 처음부터 다시 봐요!</p>', [{ t: '알았어요', v: 1 }]); return; } ans.push(a); }
    const mins = Math.max(1, Math.round((Date.now() - t0) / 60000));
    const parts = { 독음: [0, 0], 훈음: [0, 0], 필순: [0, 0] }; let score = 0; const wrong = [];
    qs.forEach((q, i) => { const ok = ans[i] === q.a; parts[q.part][1]++; if (ok) { parts[q.part][0]++; score++; } else wrong.push({ q, got: ans[i] }); });
    window.LeafBook.exam(S, wrong.map(w => w.q));
    const pass = score >= PASS, first = pass && !S.flags.exam_pass;
    S.exams = S.exams || []; S.exams.push({ day: S.day || 1, at: Date.now(), score, parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, v[0]])), mins }); if (S.exams.length > 12) S.exams.shift();
    S.examBest = Math.max(S.examBest || 0, score);
    if (pass) S.flags.exam_pass = 1;
    g.save();
    g.AU.play(pass ? 'level' : 'learn');
    const review = wrong.slice(0, 12).map(({ q, got }) => `<div class="exrow"><span class="exq">${q.sent ? q.sent : q.big ? `<b class="hz">${esc(q.big)}</b>` : esc(q.q)}</span><span class="exa">정답 <b>${esc(q.a)}</b>${got ? ` · 고른 답 ${esc(got)}` : ''}</span>${q.note ? `<span class="exn">${esc(q.note)}</span>` : ''}</div>`).join('');
    const practiceSet = [...new Set(wrong.flatMap(w => [...(w.q.ch || '')]).filter(c => D().HANJA[c] && !D().HANJA[c].readOnly))].slice(0, 8);
    const m = g.modal(`<div class="mcard exam result" role="dialog" aria-label="실전 모의고사 결과" style="width:min(720px,calc(100vw - 24px))"><button class="btn sm mclose" type="button" data-x>닫기</button>
      <div class="big" style="color:${pass ? '#d6302f' : '#5a3a22'}">${score}<small>/50</small></div><p style="font-size:22px">${pass ? '🎉 합격 점수예요!' : `합격까지 ${PASS - score}문항!`}</p>
      ${first ? '<p class="exgift">🎁 첫 합격 선물: 동전 20개 · 우리 집 거실에 합격증 액자가 걸려요</p>' : ''}
      <div class="exparts">${Object.entries(parts).map(([k, [a, n]]) => `<span><b>${k}</b> ${a}/${n}</span>`).join('')}<span><b>걸린 시간</b> ${mins}분</span></div>
      ${wrong.length ? `<h3>틀린 문제 ${wrong.length}개${wrong.length > 12 ? ' (12개만 보여 줘요)' : ''}</h3><div class="exlist">${review}</div>` : '<p>모두 맞혔어요! 완벽해요!</p>'}
      ${practiceSet.length ? `<p class="note">틀린 한자를 눌러 바로 연습해요</p><div class="row" style="justify-content:center;flex-wrap:wrap">${practiceSet.map(c => `<button class="btn sm glyphbtn" type="button" data-p="${c}">${c}</button>`).join('')}</div>` : ''}
      <div class="row" style="justify-content:center">${pass ? '<button class="btn red" type="button" data-cert>합격증 보기</button>' : ''}<button class="btn" type="button" data-x2>닫기</button></div></div>`);
    const close = () => { g.AU.play('click'); g.closeModal(m); };
    m.querySelector('[data-x]').onclick = close; m.querySelector('[data-x2]').onclick = close;
    m.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { close(); g.practice(b.dataset.p); });
    const cb = m.querySelector('[data-cert]'); if (cb) cb.onclick = () => { close(); cert(score); };
    if (first) { S.coins = (S.coins || 0) + 20; g.save(); g.updateHud(); }
    if (pass && score >= (S.certScore || 0)) { S.certScore = score; S.certImg = certImage(score, 420); g.save(); }
  }

  // ---------- 모의 합격증 ----------
  function certImage(score, w = 900) {
    const S = G().S, h = Math.round(w * 0.7), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'), k = w / 900;
    c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c8945a'; c.lineWidth = 18 * k; c.strokeRect(14 * k, 14 * k, w - 28 * k, h - 28 * k); c.strokeStyle = '#d6302f'; c.lineWidth = 3 * k; c.strokeRect(34 * k, 34 * k, w - 68 * k, h - 68 * k);
    c.fillStyle = '#5a3a26'; c.textAlign = 'center';
    c.font = `${46 * k}px Jua, sans-serif`; c.fillText('모의 8급 합격증', w / 2, 112 * k);
    c.font = `${26 * k}px Jua, sans-serif`; c.fillText('한자 마법 대모험 · 실전 모의고사', w / 2, 158 * k);
    c.font = `${58 * k}px Jua, sans-serif`; c.fillStyle = '#2a1d16'; c.fillText(S.name || '하람', w / 2, 262 * k);
    c.font = `${28 * k}px Jua, sans-serif`; c.fillStyle = '#5a3a26';
    c.fillText(`위 어린이는 8급 실전 모의고사에서 50문항 중 ${score}문항을 맞혀`, w / 2, 340 * k); c.fillText('합격 점수를 받았으므로 이 증서를 드립니다.', w / 2, 384 * k);
    const d = new Date(); c.font = `${24 * k}px Jua, sans-serif`; c.fillText(`${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`, w / 2, 462 * k);
    c.fillText('글월나라 백운 선생님', w / 2, 540 * k);
    c.fillStyle = 'rgba(214,48,47,.85)'; c.beginPath(); c.arc(w / 2 + 170 * k, 528 * k, 34 * k, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = `${30 * k}px "Noto Serif KR", serif`; c.fillText('合', w / 2 + 170 * k, 540 * k);
    return cv.toDataURL('image/jpeg', 0.82);
  }
  async function cert(score) {
    const g = G(), img = certImage(score || G().S.certScore || 35);
    const m = g.modal(`<div class="mcard" role="dialog" aria-label="모의 합격증" style="width:min(760px,calc(100vw - 24px))"><button class="btn sm mclose" type="button" data-x>닫기</button><img src="${img}" alt="모의 8급 합격증" style="width:100%;border-radius:10px"><p class="note">진짜 시험이 아닌 연습용 합격증이에요. 그림을 길게 누르면 저장할 수 있어요.</p><div class="row" style="justify-content:center"><a class="btn red" download="모의8급합격증.jpg" href="${img}">그림으로 저장</a></div></div>`);
    m.querySelector('[data-x]').onclick = () => { g.AU.play('click'); g.closeModal(m); };
  }

  window.EXAM = { run, make, cert, WORDS };
  window.GAME_PACKS = window.GAME_PACKS || [];
  window.GAME_PACKS.push({ id: 'exam', version: 1, extend: { home: { props: S => S.flags.exam_pass && S.certImg ? [['photoframe', -6.2, -2.85, 0, { src: S.certImg }]] : [] } } });
})();
