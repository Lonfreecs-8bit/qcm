import test from 'node:test';
import assert from 'node:assert/strict';
import { park, unpark, answered, liveRace, exportable } from '../examguard.js';
const solo = { ids: ['a', 'b'], picked: { a: ['A'], b: [] }, endAt: 9000 }, duel = { ids: ['c'], endAt: 9000, duel: 'd1' }, race = { ids: ['d'], endAt: 9000, race: 'r1' };
test('ranger puis rendre : dernier rangé, premier rendu', () => {
  let s = park(solo, [], 100); assert.equal(s[0].pausedAt, 100); s = park(duel, s, 200); let r = unpark(s); assert.equal(r.pending.duel, 'd1'); r = unpark(r.stack); assert.deepEqual(r.pending.picked, solo.picked); assert.deepEqual(unpark(r.stack), { pending: null, stack: [] });
});
test('une course n\'est pas mise en pause ; une pause déjà notée est gardée', () => { assert.equal(park(race, [], 100)[0].pausedAt, undefined); assert.equal(park({ ...solo, pausedAt: 50 }, [], 100)[0].pausedAt, 50); });
test('données abîmées ignorées', () => { assert.deepEqual(park(null, 'x'), []); assert.deepEqual(unpark([null, { endAt: 1 }]), { pending: null, stack: [] }); });
test('compte, course active, sauvegarde', () => { assert.equal(answered(solo), 1); assert.equal(liveRace(race, 100), true); assert.equal(liveRace(race, 9001), false); assert.equal(liveRace(solo, 1), false); assert.equal(exportable(race, [solo]), solo); assert.equal(exportable(race, []), null); });
