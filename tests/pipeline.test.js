import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildChapter, evaluate, schedule, progressOf, topNotions, REVISION_DAYS } from '../pipeline.js';

const mk = (id, ch, src, txt, key = ['A']) => ({ id, src, key, q: 'Parmi les propositions suivantes concernant ' + txt, p: { A: txt + ' grand rond', B: 'subscapulaire tubercule mineur' }, tut: { ch, name: 'Ch' + ch, p: [100 * ch, 100 * ch + 14] } });
const items = [];
for (let i = 0; i < 12; i++) items.push(mk('a' + i, 10, i < 4 ? 'annales' : 'eb', 'deltoïde axillaire'));
for (let i = 0; i < 6; i++) items.push(mk('b' + i, 2, 'eb', 'moelle spinale', null));

test('le chapitre a des étapes fermées avec pages, durée et seuil', () => {
  const c = buildChapter({ n: 10, name: 'Ceinture scapulaire' }, items);
  assert.equal(c.pages, 'p.1000 à 1014');
  assert.equal(c.weight, 12);
  for (const s of c.steps.filter(s => s.kind !== 'gift')) { assert.ok(s.min > 0); assert.ok(s.pass); }
  assert.deepEqual(c.steps.find(s => s.id === 'ann').ids.length, 4);
  assert.equal(c.steps.find(s => s.id === 'eb').take, 15);
});

test('sans QCM corrigé, les rappels passent en auto-évaluation', () => {
  const c = buildChapter({ n: 2, name: 'Système nerveux' }, items);
  assert.equal(c.steps.find(s => s.id === 'ann').kind, 'self');
  assert.equal(c.steps.find(s => s.id === 'eb').kind, 'self');
});

test('les notions prioritaires viennent des QCM du chapitre', () => {
  const n = topNotions(items, 10).map(x => x.label);
  assert.ok(n.some(l => l.includes('deltoïde') || l.includes('axillaire')));
  assert.ok(!n.some(l => l.includes('moelle')));
});

test('seuil de 80 %, Anki inversé, reprise à J+2 pour les rappels', () => {
  const c = buildChapter({ n: 10, name: 'x' }, items), s = id => c.steps.find(x => x.id === id);
  assert.equal(evaluate(s('tut'), 8).ok, true);
  assert.equal(evaluate(s('tut'), 7).ok, false);
  assert.equal(evaluate(s('tut'), 7).retryIn, 0);
  assert.equal(evaluate(s('anki'), 15).ok, true);
  assert.equal(evaluate(s('anki'), 25).ok, false);
  assert.equal(evaluate(s('ann'), 0.75).retryIn, 2);
  assert.equal(evaluate(s('ann'), 0.8).ok, true);
});

test('planification : J0 par poids décroissant, J+7 avant la phase d\'examens blancs', () => {
  const chs = [buildChapter({ n: 10, name: 'x' }, items), buildChapter({ n: 2, name: 'y' }, items)];
  const now = new Date('2026-12-03T10:00').getTime();
  const sc = schedule({ chapters: chs, examDate: '2027-01-22', now });
  assert.ok(sc.j0.get(10) <= sc.j0.get(2));
  const stop = new Date('2027-01-22T00:00').getTime() - REVISION_DAYS * 864e5;
  for (const t of sc.tasks) assert.ok(t.due <= stop);
  assert.equal(sc.focus, 10);
  const prog = { 10: { start: new Date('2026-12-03T00:00').getTime(), steps: Object.fromEntries(chs[0].steps.filter(s => s.day === 0).map(s => [s.id, { ok: true }])) } };
  const sc2 = schedule({ chapters: chs, prog, examDate: '2027-01-22', now: now + 2 * 864e5 });
  assert.ok(sc2.today.some(t => t.n === 10 && t.step === 'ann'));
  assert.equal(progressOf(chs[0], prog[10]).done, 6);
});
