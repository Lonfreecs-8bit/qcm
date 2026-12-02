import test from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, FORTUNE, IDLE_RESET_MS, initial, clean, tierAt, tierOf, nextTier, gauge, step, freqOf, pitchFor, soundPlan, SCALES } from '../combo.js';

const rnd = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const run = (scores, rng = rnd(1), t0 = 1e12) => { let st = initial(); const evs = []; scores.forEach((s, i) => { const r = step(st, s, t0 + i * 20000, rng); st = r.st; evs.push(r.ev); }); return { st, evs }; };

test('paliers : 3, 5, 10, 20, 35, 50 puis tous les 25, jauge cohérente', () => {
  assert.deepEqual(TIERS.map(t => t.n), [3, 5, 10, 20, 35, 50]);
  for (const n of [3, 5, 10, 20, 35, 50, 75, 100, 125]) assert.ok(tierAt(n), String(n));
  for (const n of [0, 1, 2, 4, 6, 11, 49, 51, 74, 76]) assert.equal(tierAt(n), null, String(n));
  assert.equal(tierOf(2), null); assert.equal(tierOf(12).n, 10); assert.equal(tierOf(500).n, 50);
  assert.equal(nextTier(0).n, 3); assert.equal(nextTier(3).n, 5); assert.equal(nextTier(50).n, 75); assert.equal(nextTier(74).n, 75); assert.equal(nextTier(75).n, 100);
  for (let n = 0; n < 400; n++) { const g = gauge(n); assert.ok(g.frac >= 0 && g.frac <= 1 && g.toNext > 0 && g.next.n === n + g.toNext, 'n=' + n); }
  assert.equal(gauge(0).frac, 0); assert.equal(gauge(4).frac, 0.5);
});
test('chaîne : parfait monte, partiel garde, zéro casse, la garde absorbe une erreur', () => {
  const a = run([1, 1, 1, 1]); assert.equal(a.st.n, 4); assert.equal(a.evs[2].tier.n, 3);
  const b = run([1, 1, 0.5, 1]); assert.equal(b.st.n, 3, 'un partiel ne casse pas'); assert.equal(b.evs[2].type, 'hold');
  const c = run([1, 1, 0, 1]); assert.equal(c.evs[2].type, 'none', 'chaîne de 2 : rien à annoncer'); assert.equal(c.st.n, 1);
  const d = run([1, 1, 1, 0, 0, 1]); assert.equal(d.evs[2].shield, true, 'garde gagnée au palier 3'); assert.equal(d.evs[3].type, 'shield'); assert.equal(d.evs[4].type, 'break'); assert.equal(d.evs[4].lost, 3); assert.equal(d.st.n, 1);
  const e = run([1, 1, 1, 1, 1, 0, 1]); assert.equal(e.evs[4].shield, false, 'déjà une garde : pas de seconde'); assert.equal(e.evs[5].type, 'shield'); assert.equal(e.st.n, 6, 'la chaîne survit'); assert.equal(e.st.shield, 0);
  const f = run([1, 1, 1, 1, 1, 0, 0]); assert.equal(f.evs[6].type, 'break'); assert.equal(f.evs[6].lost, 5, 'puis la chaîne tombe');
  assert.equal(run([1, 1, 1]).st.shield, 1); assert.equal(run(Array(60).fill(1)).st.shield, 1, 'une garde au plus');
});
test('record : suivi du meilleur, annoncé seulement à partir de 5', () => {
  const r = run([1, 1, 1, 1, 1, 1]); assert.equal(r.st.best, 6); assert.equal(r.evs[5].record, true); assert.equal(r.evs[1].record, false);
  const s = run([1, 1, 1, 1, 1, 1, 0, 0, 1, 1]); assert.equal(s.st.best, 6); assert.equal(s.evs[9].record, false);
});
test('pause longue : nouvelle chaîne, le record reste', () => {
  const r = step({ n: 9, best: 12, shield: 1, since: 4, lastTs: 1000 }, 1, 1000 + IDLE_RESET_MS + 1, () => 0.5);
  assert.equal(r.st.n, 1); assert.equal(r.st.best, 12); assert.equal(r.st.shield, 0);
  assert.equal(step({ n: 9, best: 12, shield: 0, since: 0, lastTs: 1000 }, 1, 1000 + IDLE_RESET_MS - 1, () => 0.5).st.n, 10);
});
test('fortune : espacée de 3 à 9 coups, toujours aux paliers, jamais sur une erreur', () => {
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const { evs } = run(Array(300).fill(1), rnd(seed)); let last = -1;
    evs.forEach((ev, i) => { if (ev.fortune) { if (last >= 0 && !ev.tier) assert.ok(i - last >= FORTUNE.min, `seed ${seed} i=${i} écart ${i - last}`); last = i; } });
    let gap = 0, maxGap = 0; evs.forEach(ev => { if (ev.fortune) gap = 0; else { gap++; maxGap = Math.max(maxGap, gap); } }); assert.ok(maxGap <= FORTUNE.max + 1, `seed ${seed} écart max ${maxGap}`);
    const share = evs.filter(e => e.fortune).length / evs.length; assert.ok(share > 0.08 && share < 0.35, `seed ${seed} part ${share}`);
  }
  assert.equal(run([1, 1, 1, 0, 0, 0], () => 0).evs.slice(3).some(e => e.fortune), false);
  assert.equal(run([1, 0.5, 0]).evs.some(e => e.fortune), false);
});
test('déterminisme et robustesse des entrées', () => {
  assert.deepEqual(run(Array(40).fill(1), rnd(9)).evs, run(Array(40).fill(1), rnd(9)).evs);
  assert.deepEqual(clean({ n: -3, best: 'x', shield: 7, since: NaN, lastTs: Infinity }), initial());
  const r = step({ n: NaN }, undefined, 5); assert.equal(r.st.n, 0);
  assert.equal(step(initial(), NaN, 5).ev.type, 'none'); assert.equal(step(initial(), 1.0000001, 5).ev.type, 'up');
});
test('sons : gamme japonaise, notes qui montent puis restent dans une plage douce, plan de palier complet', () => {
  for (const sc of Object.keys(SCALES)) {
    for (let n = 1; n <= 120; n++) { const f = pitchFor(n, sc); assert.ok(f >= 280 && f <= 1000, `${sc} n=${n} f=${f}`); }
    assert.ok(pitchFor(2, sc) > pitchFor(1, sc) && pitchFor(5, sc) > pitchFor(4, sc) && pitchFor(6, sc) > pitchFor(5, sc), sc + ' monte');
    assert.equal(pitchFor(1, sc), freqOf(0, 0, sc)); assert.equal(new Set(Array.from({ length: 5 }, (_, i) => freqOf(i, 0, sc))).size, 5);
  }
  assert.equal(freqOf(0, 1) / freqOf(0, 0), 2);
  for (let n = 1; n <= 60; n++) {
    const { evs } = run(Array(n).fill(1), () => 0.99), ev = evs[n - 1], plan = soundPlan(ev);
    assert.ok(plan.length >= 1 && plan.every(p => p.t >= 0 && p.t < 1.5 && p.g > 0 && p.g <= 1 && (p.k === 'taiko' ? p.f === 0 : p.f > 250 && p.f < 1500)), 'n=' + n);
    if (ev.tier) assert.ok(plan.some(p => p.k === 'taiko') && plan.filter(p => p.k === 'pluck').length >= 4, 'palier ' + n); else if (!ev.fortune) assert.equal(plan.length, 1);
  }
  assert.equal(soundPlan({ type: 'hold', n: 4 }).length, 0); assert.equal(soundPlan({ type: 'none', n: 0 }).length, 0);
  assert.ok(soundPlan({ type: 'break', n: 0, lost: 8 }).every(p => p.g <= 0.5), 'fin de chaîne : son bas et doux');
  assert.equal(soundPlan({ type: 'shield', n: 7 }).length, 1);
});

import { longestRun } from '../combo.js';
test('bilan : plus longue suite de réponses parfaites', () => {
  assert.equal(longestRun([]), 0); assert.equal(longestRun(null), 0); assert.equal(longestRun([1, 1, 0.5, 1, 1, 1, 0, 1]), 3); assert.equal(longestRun([0, 0.9, 0]), 0); assert.equal(longestRun([1, 1, 1, 1]), 4);
});
