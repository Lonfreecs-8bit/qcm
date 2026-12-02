import test from 'node:test';
import assert from 'node:assert/strict';
import { merge, digest } from '../sync.js';
import { buildBackup, validateBackup } from '../backup.js';
import { mergeChests, validChests } from '../loot.js';
import { planPull, pulls, shards, planRedeem, pullPurchaseId } from '../gacha.js';
import { EVENTS, record } from '../events.js';
import { mergePurchases, byId } from '../themes.js';
import { gachaPool } from '../catalog.js';

const base = { tomb: { sessions: [], attempts: [], resetTs: 0 }, attempts: [], sessions: [], notes: [], tf: [], purchases: [], customThemes: [], questsDone: [], focusLog: [], doudou: null, plan: null, showcase: null, settings: null, lastExam: null };
const NOW = new Date(2026, 11, 5, 12).getTime();
test('tirages, échanges d\'éclats et étapes d\'événement : synchro entre deux appareils sans doublon ni perte', () => {
  const p1 = planPull({ id: 'pa1', n: 10, now: NOW }), p2 = planPull({ id: 'pb2', n: 1, now: NOW + 5 }), ev = record(EVENTS.noel, 's1', NOW);
  const A = { ...base, chests: [p1, ev], purchases: [{ id: pullPurchaseId('pa1'), price: 900, ts: NOW }] }, B = { ...base, chests: [p2, p1], purchases: [{ id: pullPurchaseId('pb2'), price: 100, ts: NOW + 5 }] };
  const m = merge(A, B); assert.equal(pulls(m.chests).length, 2); assert.equal(m.chests.filter(x => x.k === 'e').length, 1);
  assert.equal(mergePurchases(m.purchases).length, 2, 'les deux achats de capsules (prix conservés)'); assert.equal(m.purchases.reduce((t, x) => t + x.price, 0), 1000);
  assert.equal(digest(merge(m, m)), digest(m), 'refusionner ne change rien'); assert.equal(digest(merge(B, A)), digest(m), 'l\'ordre n\'a pas d\'importance');
  assert.notEqual(digest(merge(base, A)), digest(merge(base, { ...A, chests: [] })), 'un tirage en plus change l\'empreinte (la synchro l\'envoie)');
});
test('éclats : le solde survit à la fusion, un échange n\'est compté qu\'une fois', () => {
  const rare = gachaPool().find(x => x.tier === 'rare'), hist = [{ id: 'g:x', k: 'g', ts: 1, n: 1, res: ['acc-toque'], dup: 200, cost: 100 }];
  const r = planRedeem({ item: rare.id, history: hist, owned: new Set(), now: 5 }); assert.ok(r.ok);
  const m = mergeChests(mergeChests(hist, [r.rec]), [r.rec]); assert.equal(m.length, 2); assert.equal(shards(m), 200 - r.rec.cost);
});
test('sauvegarde : les nouveaux enregistrements sont acceptés à l\'import, les inconnus refusés', () => {
  const chests = [planPull({ id: 'pbk1', n: 1, now: NOW }), record(EVENTS.noel, 'done', NOW)];
  const doc = buildBackup({ attempts: [], state: [], notes: [], settings: {}, sessions: [], items: [], purchases: [{ id: 'th-neon', price: 520, ts: 1 }, { id: pullPurchaseId('pbk1'), price: 100, ts: 2 }], chests, now: NOW });
  const v = validateBackup(doc); assert.ok(v.ok, JSON.stringify(v.errors));
  assert.equal(validateBackup({ ...doc, chests: [...chests, { id: 'z', k: 'z' }] }).ok, false);
  assert.ok(validChests(chests)); assert.ok(byId('th-neon') && byId(pullPurchaseId('pbk1')));
});
