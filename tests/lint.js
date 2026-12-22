// 콘텐츠 점검: 한자 배치, 대사 참조, 획순 자료
global.window = {}; global.THREE = { Group: class { } };
const root = process.argv[2];
require(root + '/js/data.js'); try { require(root + '/v2/js/gpmap.js'); } catch (e) { } require(root + '/js/content.js');
const D = window.DATA, P = window.GAME_PACKS[0];
const strokes = require(root + '/chars.json');
const problems = [];
const taught = {};
const note = (ch, where) => { (taught[ch] = taught[ch] || []).push(where); };
const walk = (steps, where) => (steps || []).forEach(s => {
  if (s[0] === 'learn') note(s[1], where);
  if (s[0] === 'battle') (s[1].events || []).forEach(ev => walk(ev.steps, where + '/event'));
  if (s[0] === 'battle') s[1].enemies.forEach(e => { if (!D.ENEMIES[e]) problems.push('unknown enemy ' + e + ' in ' + where); });
});
Object.entries(P.scripts).forEach(([k, v]) => walk(v, 'script:' + k));
Object.values(P.areas).forEach(a => {
  (a.steles || []).forEach(s => note(s.ch, 'stele@' + a.id));
  (a.dirs || []).forEach(s => note(s.ch, 'dir@' + a.id));
  (a.npcs || []).forEach(n => (n.talk || []).forEach(t => { if (!P.scripts[t.s]) problems.push(`npc ${n.id} talk script missing: ${t.s}`); }));
  (a.triggers || []).forEach(t => { if (!P.scripts[t.s]) problems.push(`trigger ${t.id} script missing: ${t.s}`); });
  (a.onEnter || []).forEach(t => { if (!P.scripts[t.s]) problems.push(`onEnter ${t.id} script missing: ${t.s}`); });
  (a.obstacles || []).forEach(o => { if (!D.HANJA[o.need]) problems.push('obstacle needs unknown ' + o.need); if (o.teach && !P.scripts[o.teach]) problems.push('teach missing ' + o.teach); });
  (a.foes || []).forEach(f => f.set.forEach(e => { if (!D.ENEMIES[e]) problems.push('unknown foe ' + e); }));
  (a.portals || []).forEach(p => { if (!P.areas[p.to]) problems.push('portal to unknown area ' + p.to); });
});
D.ORDER.forEach(c => {
  const h = D.HANJA[c];
  if (!h) problems.push('ORDER has no HANJA ' + c);
  if (!taught[c]) problems.push('never taught: ' + c);
  if (!h.readOnly && !strokes[c]) problems.push('no stroke data: ' + c);
  ['hun', 'eum', 'name', 'desc', 'origin'].forEach(k => { if (!h[k]) problems.push(`${c} missing ${k}`); });
  if (!h.words || h.words.length < 2) problems.push(c + ' needs words');
  (h.words || []).forEach(w => { if (!w.includes(c) && !/\(.*\)/.test(w)) problems.push(`${c} word without hanja: ${w}`); if (/\((.+)\)/.test(w) && !w.match(/\((.+)\)/)[1].includes(c)) problems.push(`${c} word does not contain the character: ${w}`); });
});
Object.entries(taught).forEach(([c, w]) => { if (!D.HANJA[c]) problems.push('taught unknown ' + c); });
console.log('hanja:', D.ORDER.length, '· 8급:', Object.values(D.GRADE).filter(g => g === '8급').length);
console.log('taught in several places:', Object.entries(taught).filter(([c, w]) => w.length > 1).map(([c, w]) => c + '(' + w.join(', ') + ')').join('  '));
console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : 'no problems');
