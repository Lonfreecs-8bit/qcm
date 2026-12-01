import test from 'node:test';
import assert from 'node:assert/strict';
import { generate, progress, dayKey, weekKey } from '../quests.js';
import { extraStats, evalBadges, badgeCtx } from '../gamify.js';
import { ACCESSORIES, byId, canBuy, mergePurchases } from '../themes.js';
import { stageOf, mood } from '../doudou.js';

const NOW = new Date(2026, 10, 18, 15).getTime(); // mercredi

test('quêtes : tirage fixe pour une date, 3 du jour et 3 de la semaine', () => {
  const a = generate(NOW, { ch: 22, chName: 'Genou' }), b = generate(NOW + 3600e3, { ch: 22 });
  assert.equal(a.daily.length, 3); assert.equal(a.weekly.length, 3);
  assert.deepEqual(a.daily.map(q => q.kind), b.daily.map(q => q.kind));
  assert.ok(a.daily.every(q => q.id.startsWith(dayKey(NOW)))); assert.ok(a.weekly.every(q => q.id.startsWith(weekKey(NOW))));
  assert.notDeepEqual(generate(NOW + 864e5 * 1).daily.map(q => q.title), a.daily.map(q => q.title).concat('x'));
  assert.equal(new Set(a.daily.map(q => q.kind)).size, 3);
});

test('quêtes : progression du jour et de la semaine', () => {
  const t = new Date(2026, 10, 18, 9).getTime(), byId = new Map([['x', { tut: { ch: 22 } }], ['y', { tut: { ch: 5 } }]]);
  const attempts = [{ itemId: 'x', ts: t, score: 1, mode: 'train' }, { itemId: 'x', ts: t + 1, score: 1, conf: 'sure', mode: 'errors' }, { itemId: 'y', ts: t + 2, score: 0, mode: 'train' }, { itemId: 'y', ts: t - 864e5 * 2, score: 1, mode: 'train' }];
  const data = { attempts, tfs: [{ ts: t, ok: true }, { ts: t, ok: false }], focus: [{ end: t }], sessions: [{ mode: 'exam', status: 'done', max: 36, updatedTs: t }], byId, firstTs: new Map([['x', t], ['y', t - 864e5 * 2]]) };
  const p = (kind, extra = {}, tt = 'd', goal = 99) => progress({ kind, goal, t: tt, ...extra }, data, NOW);
  assert.equal(p('n'), 3); assert.equal(p('row'), 2); assert.equal(p('ch', { ch: 22 }), 2); assert.equal(p('tf'), 2); assert.equal(p('tfok'), 1);
  assert.equal(p('err'), 1); assert.equal(p('sure'), 1); assert.equal(p('focus'), 1); assert.equal(p('new'), 1);
  assert.equal(p('n', {}, 'w'), 4); assert.equal(p('days', {}, 'w'), 2); assert.equal(p('exam', {}, 'w'), 1);
  assert.equal(progress({ kind: 'n', goal: 2, t: 'd' }, data, NOW), 2); // plafonnée au but
});

test('badges : compteurs supplémentaires et badges secrets', () => {
  const day = d => new Date(2026, 9, d, 10).getTime();
  const attempts = [{ itemId: 'a', ts: new Date(2026, 9, 3, 2).getTime(), score: 1 }, { itemId: 'a', ts: day(4), score: 1 }, { itemId: 'b', ts: day(20), score: 0 }];
  const tfs = Array.from({ length: 25 }, (_, i) => ({ ts: i, ok: true }));
  const byId = new Map([['a', { blk: 'mi' }], ['b', { blk: 'ms' }]]);
  const x = extraStats({ attempts, tfs, focusLog: [{}, {}], questsDone: [{ id: 'd:0' }, { id: 'd:bonus' }], byId, level: 10 });
  assert.equal(x.tfN, 25); assert.equal(x.tfBestRow, 25); assert.equal(x.focusN, 2); assert.equal(x.questsN, 1); assert.equal(x.doudouStage, 3);
  assert.equal(x.night, true); assert.equal(x.comeback, true); assert.equal(x.weekend, true); // 3 et 4 octobre 2026 = samedi, dimanche
  const ev = evalBadges({ ...badgeCtx({}), ...x });
  assert.equal(ev.find(b => b.id === 'tf20row').got, true); assert.equal(ev.find(b => b.id === 'nightowl').secret, true);
  assert.deepEqual(ev.find(b => b.id === 'tf100').prog, [25, 100]);
});

test('Doudou : stades, humeur, accessoires achetables et fusionnables', () => {
  assert.equal(stageOf(1), 0); assert.equal(stageOf(6), 2); assert.equal(stageOf(40), 5);
  assert.equal(mood({ party: true }), 'party'); assert.equal(mood({ today: true, streak: 5, due: 0 }), 'proud'); assert.equal(mood({ today: true, due: 99 }), 'worried');
  assert.equal(ACCESSORIES.length, 18); assert.ok(byId('acc-calot'));
  assert.equal(canBuy('acc-calot', { earned: 120 }).ok, true);
  assert.equal(canBuy('acc-couronne', { earned: 9999, badges: [] }).reason, 'badge');
  assert.deepEqual(mergePurchases([{ id: 'acc-calot', price: 120, ts: 1 }], [{ id: 'acc-calot', price: 120, ts: 2 }]).length, 1);
});
