import test from 'node:test';
import assert from 'node:assert/strict';
import { detectRefresh, targetFps, due, adaptStep, sceneCap, SPRING, SPEED } from '../anim.js';

test('fréquence de l\'écran : 60, 120 (ProMotion), robuste aux images perdues', () => {
  const mk = (ms, n = 60) => Array.from({ length: n }, () => ms);
  assert.equal(detectRefresh(mk(16.67)), 60); assert.equal(detectRefresh(mk(8.33)), 120); assert.equal(detectRefresh(mk(33.3)), 30);
  assert.equal(detectRefresh([...mk(8.33, 50), 40, 60, 25, 33]), 120); // quelques images en retard ne changent pas la médiane
  assert.equal(detectRefresh([]), 60); assert.equal(detectRefresh([1, 500, 0]), 60); // trop peu de mesures : 60 par défaut
});
test('cadence visée : choix, plafond de l\'écran, batterie, adaptation, arrêt', () => {
  assert.equal(targetFps({ pref: 'auto', refresh: 120 }), 120); assert.equal(targetFps({ pref: 'auto', refresh: 60 }), 60);
  assert.equal(targetFps({ pref: '120', refresh: 60 }), 60, '120 ips sur un écran à 60 Hz : 60');
  assert.equal(targetFps({ pref: '60', refresh: 120 }), 60); assert.equal(targetFps({ pref: '30', refresh: 120 }), 30);
  assert.equal(targetFps({ pref: 'auto', refresh: 120, low: true }), 30);
  assert.equal(targetFps({ pref: 'auto', refresh: 120, adapt: 1 }), 60); assert.equal(targetFps({ pref: 'auto', refresh: 120, adapt: 2 }), 30); assert.equal(targetFps({ pref: 'auto', refresh: 120, adapt: 5 }), 30);
  assert.equal(targetFps({ pref: 'auto', refresh: 90, adapt: 1 }), 60);
  for (const o of [{ pref: 'off' }, { reduced: true }, { hidden: true }]) assert.equal(targetFps({ refresh: 120, ...o }), 0);
});
test('découpage du temps : pas d\'image sautée à cause d\'un léger retard', () => {
  assert.ok(due(0, 5, 60)); assert.ok(!due(100, 105, 60)); assert.ok(due(100, 113, 60), '13 ms après à 60 ips : image due (tolérance)');
  assert.ok(!due(100, 105, 120) && due(100, 107, 120)); assert.ok(!due(0, 100, 0));
  // simulation : écran à 120 Hz, abonné à 30 ips -> environ 30 images par seconde, jamais plus
  for (const fps of [30, 60, 120]) { let last = 0, n = 0; for (let t = 8.33; t <= 1000; t += 8.333) if (due(last, t, fps)) { last = t; n++; } assert.ok(Math.abs(n - fps) <= 2, fps + ' -> ' + n); }
});
test('adaptation : baisse après 2 s de saccades, remonte après 12 s fluides, jamais au-delà des bornes', () => {
  let s = { level: 0 };
  for (let i = 0; i < 3; i++) s = adaptStep(s, 0.6, 0.5); assert.equal(s.level, 0);
  s = adaptStep(s, 0.6, 0.5); assert.equal(s.level, 1);
  for (let i = 0; i < 40; i++) s = adaptStep(s, 0.5, 0.5); assert.equal(s.level, 2, 'plafond');
  for (let i = 0; i < 23; i++) s = adaptStep(s, 1, 0.5); assert.equal(s.level, 2);
  s = adaptStep(s, 1, 0.5); assert.equal(s.level, 1);
  s = adaptStep({ level: 1, bad: 1.9 }, 0.9, 0.5); assert.equal(s.level, 1, 'zone neutre : pas de changement'); assert.ok(s.bad < 1.9);
});
test('plafonds et réglages : pixel art à 30, style sobre à 30, ressorts et vitesses ordonnés', () => {
  assert.equal(sceneCap('pixel', 'rich'), 30); assert.equal(sceneCap('smooth', 'sober'), 30); assert.equal(sceneCap('smooth', 'balanced'), 60); assert.ok(sceneCap('smooth', 'rich') >= 120);
  assert.ok(SPRING.soft.w < SPRING.normal.w && SPRING.normal.w < SPRING.vivid.w); assert.ok(SPEED.fast < SPEED.normal && SPEED.normal < SPEED.slow);
});
