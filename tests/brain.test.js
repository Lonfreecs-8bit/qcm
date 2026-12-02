import test from 'node:test';
import assert from 'node:assert/strict';
import { facts, needs, emotion, traits, decide, remember, feedback, newMarks, blankMemory, toneFor, pathChoices, drawMood, TALK, DAY, vars } from '../doudou-brain.js';
import { BANK } from '../doudou-lines.js';

const NOW = new Date(2026, 11, 2, 15).getTime(), H = 36e5;
const chapters = [{ n: 1, name: 'Genou' }, { n: 2, name: 'Épaule' }, { n: 3, name: 'Hanche' }];
const byId = new Map([...Array(60)].map((_, i) => ['Q' + i, { tut: { ch: 1 + (i % 3) } }]));
const at = (i, ts, score, extra = {}) => ({ itemId: 'Q' + i, ts, score, mode: 'train', ...extra });
const seq = (n, from, step, score, i0 = 0, extra) => Array.from({ length: n }, (_, k) => at(i0 + k * 3, from + k * step, typeof score === 'function' ? score(k) : score, extra));

test('perception : chapitre faible, fort, stagnation, progrès, série de sans-faute', () => {
  // Genou (ch 1, i ≡ 0 mod 3) faible et qui stagne ; Épaule (ch 2) forte ; Hanche (ch 3) qui progresse
  const a = [...seq(8, NOW - 12 * DAY, H, 0.3, 0), ...seq(8, NOW - 5 * DAY, H, 0.3, 0),
    ...seq(10, NOW - 6 * DAY, H, 1, 1), ...seq(6, NOW - 12 * DAY, H, 0.3, 2), ...seq(6, NOW - 3 * DAY, H, 0.9, 2), ...seq(4, NOW - 2 * H, 60e3, 1, 1)];
  const f = facts({ attempts: a, byId, chapters, now: NOW });
  assert.equal(f.weak.ch, 1); assert.equal(f.weak.name, 'Genou'); assert.equal(f.strong.ch, 2); assert.equal(f.stagnant.ch, 1); assert.equal(f.rising.ch, 3);
  assert.equal(f.row, 4); assert.equal(f.today, 4); assert.equal(f.total, a.length); assert.equal(f.chTotal, 3);
});
test('perception : erreurs « sûr de moi », absence (jours de repos exclus), heure habituelle, premier sans-faute', () => {
  const a = [at(0, NOW - 4 * DAY + 0, 0, { conf: 'sure' }), at(1, NOW - 4 * DAY + 1, 0.2, { conf: 'sure' }), at(2, NOW - 4 * DAY + 2, 1, { conf: 'sure' }), at(3, NOW - 9 * DAY, 1)];
  const f = facts({ attempts: a, byId, chapters, now: NOW });
  assert.equal(f.sureWrong7, 2); assert.equal(f.lastSure.name, 'Épaule'); assert.equal(f.absent, 3); assert.equal(f.firstPerfectTs, NOW - 9 * DAY);
  const k = t => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  assert.equal(facts({ attempts: a, byId, chapters, now: NOW, restDays: [k(NOW - DAY), k(NOW - 2 * DAY)] }).absent, 1, 'les jours de repos du planning ne comptent pas');
  const h = facts({ attempts: seq(10, NOW - 10 * DAY, DAY, 1, 0).map(x => ({ ...x, ts: new Date(new Date(x.ts).setHours(20, 10)).getTime() })), byId, chapters, now: NOW });
  assert.equal(h.habit, 20); assert.equal(facts({ attempts: [], now: NOW }).absent, 0);
});
test('besoins : bornés, l\'absence baisse l\'énergie sans jamais tomber à zéro, une séance la remonte', () => {
  const idle = needs(facts({ attempts: [at(0, NOW - 10 * DAY, 1)], byId, chapters, now: NOW }), NOW);
  const busy = needs(facts({ attempts: seq(30, NOW - 3 * H, 60e3, 1, 0), byId, chapters, now: NOW }), NOW);
  for (const n of [idle, busy]) for (const k of ['energy', 'mood', 'curiosity']) assert.ok(n[k] >= 5 && n[k] <= 100, k + '=' + n[k]);
  assert.equal(idle.energy, 5); assert.ok(busy.energy > 80); assert.ok(busy.mood > idle.mood);
});
test('émotions : tendresse après un échec, fierté sur une belle série, fatigue tard, inquiétude si la série est en danger', () => {
  const f = facts({ attempts: seq(6, NOW - H, 60e3, 1, 0), byId, chapters, now: NOW }), n = needs(f);
  assert.equal(emotion(n, f, { event: { kind: 'answer', score: 0 }, hour: 15 }).name, 'tendresse');
  assert.equal(emotion(n, f, { streak: 9, hour: 15 }).name, 'fierte');
  assert.equal(emotion(n, facts({ attempts: [at(0, NOW - H, 0.5)], byId, chapters, now: NOW }), { hour: 1 }).name, 'fatigue');
  assert.equal(emotion(needs(facts({ attempts: [at(0, NOW - DAY, 0.4)], byId, chapters, now: NOW })), facts({ attempts: [at(0, NOW - DAY, 0.4)], byId, chapters, now: NOW }), { risk: true, due: 80, hour: 15 }).name, 'inquietude');
  assert.equal(drawMood('fatigue'), 'sleepy'); assert.equal(toneFor('tendresse'), 'tendre'); assert.equal(toneFor('inquietude'), 'serieux'); assert.equal(toneFor('fierte'), 'taquin');
});
test('traits : 0 à 100, la régularité suit les jours actifs, voies proposées = 3 traits dominants', () => {
  const daily = Array.from({ length: 28 }, (_, d) => at(d, NOW - d * DAY - 60e3, 1));
  const t = traits(facts({ attempts: daily, byId, chapters, now: NOW })); for (const v of Object.values(t)) assert.ok(v >= 0 && v <= 100);
  assert.ok(t.regularite >= 95); assert.equal(pathChoices(t).length, 3); assert.equal(pathChoices(t)[0], 'regularite');
});
test('banque : plus de 250 phrases, identifiants uniques, chaque entrée bien formée', () => {
  let n = 0; const ids = new Set();
  for (const t of BANK) { assert.ok(!ids.has(t.id), 'doublon ' + t.id); ids.add(t.id); assert.equal(typeof t.when, 'function'); const list = [...(t.say || []), ...Object.values(t.tones || {}).flat()]; assert.ok(list.length >= 3, t.id); n += list.length; for (const s of list) assert.ok(s.length < 160, t.id + ' trop long : ' + s); }
  assert.ok(n >= 250, n + ' phrases');
});
const base = (over = {}) => ({ attempts: seq(10, NOW - 2 * H, 60e3, 0.8, 0), byId, chapters, now: NOW, ...over });
test('décision : la priorité gagne (série en danger), avec son action ; occasions respectées', () => {
  const f = facts(base({ attempts: [at(0, NOW - DAY, 1), at(3, NOW - 2 * DAY, 1), at(6, NOW - 3 * DAY, 1)] }));
  const d = decide(f, { kind: 'greet', risk: true, streak: 3, hour: 15 }, blankMemory(), () => 0);
  assert.equal(d.id, 'risk'); assert.equal(d.act.do, 'daily'); assert.match(d.text, /3 jours|QCM/);
  const ans = decide(facts(base()), { kind: 'answer', event: { kind: 'answer', score: 1 }, hour: 15 }, blankMemory(), () => 0);
  assert.ok(['perfect', 'row', 'weak-win'].includes(ans.id), ans.id);
  for (let i = 0; i < 30; i++) { const r = decide(facts(base()), { kind: 'answer', event: { kind: 'answer', score: 1 }, hour: 15 }, blankMemory(), Math.random); assert.ok(BANK.find(t => t.id === r.id).on.includes('answer')); }
});
test('décision : jamais une phrase dont une variable manque', () => {
  for (let i = 0; i < 200; i++) { const d = decide(facts(base()), { kind: ['greet', 'tap', 'idle', 'result'][i % 4], hour: i % 24 }, blankMemory(), Math.random); if (d) assert.ok(!/\{\w+\}/.test(d.text), d.text); }
});
test('mémoire : pas de répétition, délai propre à chaque message, journal sans doublon', () => {
  const f = facts(base()), ctx = { kind: 'tap', hour: 15, streak: 4 };
  let mem = blankMemory(); const said = new Set();
  for (let i = 0; i < 12; i++) { const d = decide(f, ctx, mem, Math.random); if (!d) break; assert.ok(!said.has(d.text), 'répétition : ' + d.text); said.add(d.text); mem = remember(mem, d, NOW + i * 1000); }
  assert.ok(said.size >= 5, said.size + ' messages différents');
  const d = { id: 'weak', text: 'x', note: 'Genou est fragile' }; let m = remember(blankMemory(), d, NOW); m = remember(m, { ...d, text: 'y' }, NOW + 1000);
  assert.equal(m.journal.length, 1); assert.equal(m.seen.weak, NOW + 1000); assert.equal(remember(m, null, NOW).texts.length, 2);
});
test('apprentissage : une action ignorée revient moins, une action suivie revient plus', () => {
  const f = facts(base({ attempts: [...seq(8, NOW - 3 * DAY, H, 0.2, 0), at(1, NOW - H, 1)] })), ctx = { kind: 'greet', hour: 15, due: 20 };
  const count = mem => { let w = 0; for (let i = 0; i < 400; i++) { const d = decide(f, ctx, mem, Math.random); if (d && d.act && d.act.do === 'weak') w++; } return w; };
  let ign = blankMemory(); for (let i = 0; i < 6; i++) ign = feedback(ign, { do: 'weak' }, false);
  let fol = blankMemory(); for (let i = 0; i < 3; i++) fol = feedback(fol, { do: 'weak' }, true);
  assert.ok(count(ign) < count(blankMemory()), 'ignorée : moins souvent'); assert.ok(count(fol) >= count(blankMemory()) * 0.9);
});
test('souvenirs : chacun une seule fois', () => {
  const f = facts(base({ attempts: seq(120, NOW - 20 * DAY, 3 * H, 1, 0) }));
  const a = newMarks(blankMemory(), f, { streak: 8, bossWins: 1 }, NOW); assert.deepEqual(a.got.map(x => x.id).sort(), ['ans-100', 'boss-1', 'first-perfect', 'row-10', 'streak-7']);
  assert.equal(newMarks({ marks: a.marks }, f, { streak: 8, bossWins: 1 }, NOW).got.length, 0);
});
test('bavardage : du plus bavard au muet', () => { assert.ok(TALK.chatty < TALK.normal && TALK.normal < TALK.quiet && TALK.mute === Infinity); assert.equal(vars(facts(base()), {}).chName, ''); });
