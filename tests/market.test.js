import test from 'node:test';
import assert from 'node:assert/strict';
import { sellerGain, burned, gainText, sellerReady, buyerReady, errorText, shortId, mergeOwned, gainRecords, RULES, ACTION_TEXT } from '../market.js';

test('part du vendeur : 50 % dégressif, plafond de 300 par semaine, couple limité à 2 ventes', () => {
  assert.equal(sellerGain(200, 0, 0), 100); assert.equal(sellerGain(150, 0, 0), 75); assert.equal(sellerGain(50, 0, 0), 25); assert.equal(sellerGain(600, 0, 0), 225);
  assert.equal(sellerGain(200, 140, 0), 55, '10 au taux plein puis le reste à moitié'); assert.equal(sellerGain(200, 150, 0), 50, 'au-delà de 150 : 25 % du prix');
  assert.equal(sellerGain(200, 299, 0), 1, 'jamais au-delà du plafond'); assert.equal(sellerGain(600, 280, 0), 20); assert.equal(sellerGain(200, 300, 0), 0); assert.equal(sellerGain(200, 450, 0), 0);
  assert.equal(sellerGain(200, 0, 2), 0); assert.equal(sellerGain(200, 0, 1), 100);
  for (let p = 50; p <= 600; p += 10) for (const wk of [0, 100, 149, 150, 200, 299, 300]) { const g = sellerGain(p, wk, 0); assert.ok(g >= 0 && g <= p / 2 && wk + g <= 300, `p=${p} wk=${wk} g=${g}`); assert.ok(burned(p, g) >= p / 2); }
});
test('aucune pièce n\'est créée : un aller-retour entre complices fait perdre au moins la moitié', () => {
  let a = 1000, b = 1000; // a achète à b puis b achète à a, au même prix, 10 fois
  for (let i = 0; i < 10; i++) { const p = 200; a -= p; b += sellerGain(p, 0, 0) - 0; b -= p; a += sellerGain(p, 0, 0); }
  assert.ok(a + b <= 2000 - 10 * 200, 'chaque tour détruit au moins la moitié des pièces échangées : ' + (a + b));
});
test('un montage entre amis ne dépasse jamais 300 pièces par semaine ni 2 ventes par couple', () => {
  let wk = 0, pair = 0, got = 0; for (let i = 0; i < 30; i++) { const g = sellerGain(400, wk, pair); got += g; wk += g; pair++; } assert.ok(got <= 300);
  let w2 = 0, total = 0; for (let buyer = 0; buyer < 20; buyer++) for (let k = 0; k < 2; k++) { const g = sellerGain(300, w2, k); total += g; w2 += g; } assert.ok(total <= 300);
});
test('éligibilité, textes, identifiants', () => {
  assert.ok(sellerReady(100) && !sellerReady(99)); assert.ok(buyerReady({ hours: 72, answers: 150, days: 3 })); assert.ok(!buyerReady({ hours: 71, answers: 150, days: 3 })); assert.ok(!buyerReady({ hours: 100, answers: 149, days: 3 }));
  assert.match(gainText(200, 0), /100 pièces/); assert.match(gainText(200, 300), /plafond/); assert.match(errorText('budget'), /budget/); assert.match(errorText('zzz'), /zzz/); assert.equal(typeof errorText(null), 'string');
  for (const code of ['forbidden', 'banned', 'duplicate', 'rate_limited', 'buyer_not_ready', 'bad_theme', 'too_heavy', 'not_eligible', 'too_late']) assert.ok(errorText(code).length > 10, code);
  assert.equal(shortId('0a1b2c3d-4e5f-6789-abcd-ef0123456789'), 'm-0a1b2c3d'); assert.ok(ACTION_TEXT.kick && RULES.cap === 300);
});
test('thèmes achetés et gains : fusion sans doublon, un seul compte par vente', () => {
  const a = [{ id: 'm-0a1b2c3d', name: 'X', ts: 5 }], b = [{ id: 'm-0a1b2c3d', name: 'X', ts: 9, data: { bg: '#000000' } }, { id: 'zz' }, { id: 'm-ffffffff', ts: 1 }];
  const m = mergeOwned(a, b); assert.equal(m.length, 2); assert.ok(m.find(x => x.id === 'm-0a1b2c3d').data); assert.equal(m[0].id, 'm-ffffffff'); assert.equal(mergeOwned(m, m).length, 2);
  assert.deepEqual(gainRecords([{ id: 's1', gain: 50 }, { id: 's2', gain: 0 }, { id: 's3', gain: 20, refunded: true }]), [{ id: 'ms:s1', reward: 50 }]);
});
