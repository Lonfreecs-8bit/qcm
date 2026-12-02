import test from 'node:test';
import assert from 'node:assert/strict';
import { EVENTS, isOpen, daysLeft, progress, state, claimable, record, claims, startTs } from '../events.js';
import { mergeChests, validChests } from '../loot.js';
import { find } from '../catalog.js';

const ev = EVENTS.noel, at = (y, m, d, h = 12) => new Date(y, m - 1, d, h).getTime();
test('Noël : ouvert du 1er décembre au 6 janvier inclus, compte à rebours', () => {
  assert.ok(!isOpen(ev, at(2026, 11, 30, 23))); assert.ok(isOpen(ev, at(2026, 12, 1, 0))); assert.ok(isOpen(ev, at(2027, 1, 6, 23))); assert.ok(!isOpen(ev, at(2027, 1, 7, 0)));
  assert.equal(daysLeft(ev, at(2027, 1, 6)), 1); assert.equal(daysLeft(ev, at(2026, 12, 2)), 36); assert.equal(daysLeft(ev, at(2027, 2, 1)), 0);
});
test('Noël : tous les objets de la quête existent dans le catalogue et sont d\'événement', () => {
  for (const id of [...ev.steps.flatMap(s => s.reward), ...ev.finale]) { const it = find(id); assert.ok(it, id); assert.equal(it.src, 'event', id); }
  assert.ok(ev.steps.length === 3 && ev.steps.every(s => s.goal <= 20));
});
test('progression : seules les actions depuis le début comptent ; seules les quêtes du jour comptent', () => {
  const from = startTs(ev), data = { attempts: [{ ts: from - 1 }, ...Array.from({ length: 25 }, (_, i) => ({ ts: from + i }))], tfs: Array.from({ length: 7 }, (_, i) => ({ ts: from + i })),
    questsDone: [{ id: '2026-12-02:0', ts: from + 5 }, { id: 'S2026-11-30:1', ts: from + 6 }, { id: '2026-12-02:bonus', ts: from + 7 }] };
  assert.equal(progress(ev, ev.steps[0], data), 20); assert.equal(progress(ev, ev.steps[1], data), 7); assert.equal(progress(ev, ev.steps[2], data), 1);
  const st = state(ev, data, [], at(2026, 12, 3)); assert.ok(!st.all && st.steps[0].done && !st.steps[1].done);
  assert.deepEqual(claimable(ev, st).map(c => c.step), ['s1', 's3']);
});
test('réclamation : une fois par étape, finale quand tout est fait, plus rien hors période', () => {
  const from = startTs(ev), data = { attempts: Array.from({ length: 30 }, (_, i) => ({ ts: from + i })), tfs: Array.from({ length: 20 }, (_, i) => ({ ts: from + i })), questsDone: [{ id: '2026-12-02:1', ts: from + 9 }] };
  let chests = [], st = state(ev, data, chests, at(2026, 12, 4)); assert.ok(st.all); assert.deepEqual(claimable(ev, st).map(c => c.step), ['s1', 's2', 's3', 'done']);
  for (const c of claimable(ev, st)) chests = mergeChests(chests, [record(ev, c.step, at(2026, 12, 4))]);
  assert.ok(validChests(chests)); st = state(ev, data, chests, at(2026, 12, 5)); assert.deepEqual(claimable(ev, st), []); assert.ok(st.finaleClaimed); assert.equal(claims(chests, ev).size, 4);
  assert.deepEqual(claimable(ev, state(ev, data, [], at(2027, 2, 1))), []);   // fini : on ne peut plus réclamer
  assert.equal(mergeChests(chests, chests).length, 4);
});
