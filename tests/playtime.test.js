import test from 'node:test';
import assert from 'node:assert/strict';
import { addSpan, merge, byDay, totals, series, estimate, toSend, fmt, dayKey, mondayKey, monthKey, DAY_CAP, EST } from '../playtime.js';

const at = (y, m, d, h = 12, mi = 0) => new Date(y, m - 1, d, h, mi).getTime();
const MIN = 60000;

test('addSpan : ajoute au bon jour et coupe à minuit', () => {
  let r = addSpan([], 'ipad', at(2026, 12, 2, 23, 50), at(2026, 12, 3, 0, 10), 'train');
  assert.equal(r.length, 2);
  assert.equal(r.find(x => x.k === 20261202).ms, 10 * MIN);
  assert.equal(r.find(x => x.k === 20261203).ms, 10 * MIN);
  r = addSpan(r, 'ipad', at(2026, 12, 3, 9), at(2026, 12, 3, 9, 5), 'tf');
  const d3 = r.find(x => x.k === 20261203);
  assert.equal(d3.ms, 15 * MIN); assert.equal(d3.m.train, 10 * MIN); assert.equal(d3.m.tf, 5 * MIN);
  assert.equal(addSpan([], 'x', 10, 5).length, 0); // intervalle vide
  assert.equal(addSpan([], 'x', at(2026, 1, 1, 10), at(2026, 1, 1, 10, 1), 'bidon')[0].m.autre, MIN); // mode inconnu
});

test('fusion : même appareil et même jour, la valeur la plus avancée gagne ; deux appareils s\'additionnent', () => {
  const a = [{ d: 'ipad', k: 20261203, ms: 10 * MIN, m: {}, u: 1 }], b = [{ d: 'ipad', k: 20261203, ms: 25 * MIN, m: {}, u: 2 }, { d: 'mac', k: 20261203, ms: 5 * MIN, m: {}, u: 2 }];
  const m = merge(a, b);
  assert.equal(m.length, 2);
  assert.equal(m.find(x => x.d === 'ipad').ms, 25 * MIN);
  assert.equal(byDay(m).get(20261203).ms, 30 * MIN);
  assert.deepEqual(merge(m, m), m); // idempotent
  assert.equal(merge(a, b, 2).length, 2); assert.equal(merge(a, [], 2).length, 0); // remise à zéro
  assert.equal(merge([{ d: '', k: 1, ms: 1 }, null, { d: 'x', k: 20261203, ms: -4 }]).length, 0); // entrées invalides
});

test('estimation remplacée par la mesure, jamais additionnée ; plafond de 16 h', () => {
  const recs = [{ d: EST, k: 20261201, ms: 20 * MIN, m: {} }, { d: EST, k: 20261202, ms: 30 * MIN, m: {} }, { d: 'ipad', k: 20261202, ms: 12 * MIN, m: {} }, { d: 'mac', k: 20261130, ms: 20 * 3600000, m: {} }];
  const d = byDay(recs);
  assert.equal(d.get(20261201).ms, 20 * MIN); assert.equal(d.get(20261201).est, true);
  assert.equal(d.get(20261202).ms, 12 * MIN); assert.equal(d.get(20261202).est, false);
  assert.equal(d.get(20261130).ms, DAY_CAP);
});

test('totaux : aujourd\'hui, semaine depuis lundi, mois calendaire, total', () => {
  const now = at(2026, 12, 3, 15); // jeudi 3 décembre 2026
  assert.equal(mondayKey(now), 20261130); assert.equal(monthKey(now), 20261201); assert.equal(dayKey(now), 20261203);
  const recs = [
    { d: 'a', k: 20261203, ms: 30 * MIN, m: { daily: 30 * MIN } }, // aujourd'hui
    { d: 'a', k: 20261130, ms: 60 * MIN, m: { train: 60 * MIN } }, // lundi : semaine, pas le mois
    { d: 'a', k: 20261201, ms: 15 * MIN, m: {} },                  // semaine + mois
    { d: 'a', k: 20261115, ms: 45 * MIN, m: {} },                  // seulement le total
    { d: 'a', k: 20261210, ms: 99 * MIN, m: {} },                  // futur : ignoré
  ];
  const t = totals(recs, now);
  assert.equal(t.today, 30 * MIN); assert.equal(t.week, 105 * MIN); assert.equal(t.month, 45 * MIN); assert.equal(t.total, 150 * MIN);
  assert.equal(t.days, 4); assert.equal(t.best, 60 * MIN); assert.equal(t.bestDay, 20261130); assert.equal(t.avg, 37.5 * MIN);
  assert.equal(t.byMode.train, 60 * MIN);
  assert.equal(totals([], now).total, 0);
});

test('séries : n derniers jours, ou par semaine', () => {
  const now = at(2026, 12, 3, 15), recs = [{ d: 'a', k: 20261203, ms: 10 * MIN, m: {} }, { d: 'a', k: 20261101, ms: 5 * MIN, m: {} }];
  const s7 = series(recs, 7, now);
  assert.equal(s7.bars.length, 7); assert.equal(s7.bars[6].k, 20261203); assert.equal(s7.bars[6].ms, 10 * MIN); assert.equal(s7.bars[0].k, 20261127);
  const all = series(recs, 0, now);
  assert.equal(all.step, 7); assert.equal(all.bars.reduce((t, b) => t + b.ms, 0), 15 * MIN); assert.equal(all.bars[0].k, 20261026); // lundi de la 1re semaine
});

test('estimation depuis les réponses : avant le jour de départ seulement', () => {
  const est = estimate([{ ts: at(2026, 11, 20, 10), ms: 30000, mode: 'daily' }, { ts: at(2026, 11, 20, 11), mode: 'review' }, { ts: at(2026, 12, 3, 9), ms: 5000 }], 20261203);
  assert.equal(est.length, 1); assert.equal(est[0].d, EST); assert.equal(est[0].k, 20261120);
  assert.equal(est[0].ms, (30000 + 15000) + (30000 + 15000)); assert.equal(est[0].m.daily, 45000); assert.equal(est[0].m.train, 45000);
});

test('envoi au groupe : seulement ce qui a changé', () => {
  const recs = [{ d: 'a', k: 20261203, ms: 600000.4, m: {} }, { d: 'a', k: 20261202, ms: 0, m: {} }];
  assert.deepEqual(toSend(recs, {}), [{ d: 'a', k: 20261203, ms: 600000 }, { d: 'a', k: 20261202, ms: 0 }]);
  assert.deepEqual(toSend(recs, { 'a|20261203': 600000, 'a|20261202': 0 }), []);
});

test('affichage des durées', () => {
  assert.equal(fmt(0), '0 min'); assert.equal(fmt(12 * MIN), '12 min'); assert.equal(fmt(65 * MIN), '1 h 05'); assert.equal(fmt(120 * MIN), '2 h');
  assert.equal(fmt(130 * 3600000), '130 h'); assert.equal(fmt(12.5 * 3600000, true), '12 h');
});
