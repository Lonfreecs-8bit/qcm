import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPlan, REVISION_DAYS } from '../plan.js';
import { predict } from '../predict.js';
import { buildDaily } from '../select.js';

const NOW = new Date(2026, 9, 5, 10).getTime(); // lundi 5 octobre 2026
const chapters = [{ n: 1, name: 'A' }, { n: 2, name: 'B' }, { n: 3, name: 'C' }];
const items = []; for (const n of [1, 2, 3]) for (let k = 0; k < 30; k++) items.push({ id: `c${n}-${k}`, tut: { ch: n }, blk: 'mi', key: ['A'] });

test('planning : chapitres dans l\'ordre, avant la révision générale, quota régulier', () => {
  const p = buildPlan({ chapters, items, stats: new Map(), examDate: '2026-11-20', now: NOW });
  assert.equal(p.totalLeft, 90);
  assert.deepEqual(p.todayChs, [1]);
  const last = p.days[p.days.length - 1];
  assert.ok(last.t < new Date(2026, 10, 20).getTime() - (REVISION_DAYS - 1) * 864e5);
  assert.equal(p.days.reduce((s, d) => s + d.chs.reduce((a, c) => a + c.q, 0), 0), 90);
  assert.ok(p.span.get(1).to <= p.span.get(2).from && p.span.get(2).to <= p.span.get(3).from);
  assert.ok(p.perDay >= 5);
});

test('planning : ordre modifié, chapitres faits ou sautés, jours de repos', () => {
  const p = buildPlan({ chapters, items, stats: new Map(), examDate: '2026-11-20', cfg: { order: [3, 1, 2], done: [1], skip: [2], rest: [1] }, now: NOW });
  assert.deepEqual(p.todayChs, []); // lundi = repos
  assert.equal(p.totalLeft, 30); assert.equal(p.state(1), 'done'); assert.equal(p.state(2), 'skip');
  assert.ok(p.days.every(d => new Date(d.t).getDay() !== 1));
  assert.equal(p.days[0].chs[0].n, 3);
});

test('planning : se recale sur ce qui reste, avance ou retard, révision générale', () => {
  const stats = new Map(items.slice(0, 40).map(i => [i.id, { last: 1 }]));
  const p = buildPlan({ chapters, items, stats, examDate: '2026-11-20', cfg: { start: NOW - 7 * 864e5, total: 90 }, now: NOW });
  assert.equal(p.totalLeft, 50); assert.ok(p.status.diff > 0); // 40 vus en une semaine : en avance
  assert.equal(p.state(1), 'seen');
  const r = buildPlan({ chapters, items, stats: new Map(), examDate: '2026-10-12', now: NOW });
  assert.equal(r.revision, true); assert.equal(r.days.length, 0); assert.equal(r.late, false);
});

test('séance du jour : les nouveaux QCM du planning passent en premier', () => {
  const plan = { due: [], unseen: items, newQuota: 10 };
  const prefer = items.filter(i => i.tut.ch === 3).map(i => i.id);
  const d = buildDaily(plan, Math.random, prefer);
  assert.equal(d.length, 10); assert.ok(d.every(i => i.tut.ch === 3));
});

test('prévision : refuse sans assez de données, sinon médiane dans la fourchette', () => {
  const its = [], att = [];
  for (const b of ['mi', 'ms']) for (let k = 0; k < 60; k++) its.push({ id: b + k, blk: b, key: ['A'] });
  assert.equal(predict({ items: its, attempts: [], blocks: { mi: 18, ms: 18 }, now: NOW }).ok, false);
  its.forEach((it, k) => { att.push({ itemId: it.id, ts: NOW - k * 3600e3, score: it.blk === 'mi' ? 1 : 0 }); });
  const p = predict({ items: its, attempts: att, blocks: { mi: 18, ms: 18 }, now: NOW });
  assert.equal(p.ok, true); assert.ok(p.lo <= p.median && p.median <= p.hi);
  assert.ok(p.median > 12 && p.median < 24, 'environ la moitié : ' + p.median);
  assert.deepEqual(predict({ items: its, attempts: att, blocks: { mi: 18, ms: 18 }, now: NOW }), p); // stable sur la journée
});
