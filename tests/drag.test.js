import test from 'node:test';
import assert from 'node:assert/strict';
import { clamp, toFrac, fromFrac, clampBox, snapTarget, stepFree, stepSpring, arrived, speed, shakeScore, velocity, avoidRect } from '../drag.js';

test('fractions : aller-retour et position toujours dans l\'écran', () => {
  const p = toFrac(300, 200, 80, 80, 1000, 700, 8, 0), q = fromFrac(p, 80, 80, 1000, 700, 8, 0);
  assert.ok(Math.abs(q.left - 300) < 1e-6 && Math.abs(q.top - 200) < 1e-6);
  const big = fromFrac({ u: 2, v: -1 }, 80, 80, 1000, 700, 8, 0); // fractions hors limites : ramenées dans [0, 1]
  assert.equal(big.left, 8 + 1000 - 80 - 16); assert.equal(big.top, 8);
  const r = fromFrac(p, 80, 80, 500, 900, 8, 0); // même fraction après une rotation de l'écran
  assert.ok(r.left >= 8 && r.left <= 500 - 80 - 8 && r.top >= 8 && r.top <= 900 - 80 - 8);
});
test('cadrage : jamais hors de l\'écran, bandeau du bas réservé', () => {
  assert.deepEqual(clampBox(-50, -50, 80, 80, 1000, 700, 8), { left: 8, top: 8 });
  assert.deepEqual(clampBox(5000, 5000, 80, 80, 1000, 700, 8, 100), { left: 912, top: 700 - 80 - 8 - 100 });
  assert.deepEqual(clampBox(5, 5, 2000, 2000, 1000, 700, 8), { left: 8, top: 8 }); // plus grand que l'écran : pas de valeur négative
});
test('aimantation : coin le plus proche, ou bord le plus proche', () => {
  assert.deepEqual(snapTarget(100, 100, 80, 80, 1000, 700, 8, true), { left: 8, top: 8 });
  assert.deepEqual(snapTarget(900, 600, 80, 80, 1000, 700, 8, true), { left: 912, top: 612 });
  assert.deepEqual(snapTarget(800, 300, 80, 80, 1000, 700, 8, false), { left: 912, top: 300 });
  assert.deepEqual(snapTarget(100, 650, 80, 80, 1000, 700, 8, true, 100), { left: 8, top: 512 }); // réserve du bas respectée
});
test('inertie : rebond sur les bords, jamais de sortie, la vitesse décroît', () => {
  const box = { minX: 0, maxX: 500, minY: 0, maxY: 400 }, st = { x: 250, y: 200, vx: 3000, vy: -2500 };
  for (let i = 0; i < 600; i++) { stepFree(st, 1 / 60, box); assert.ok(st.x >= 0 && st.x <= 500 && st.y >= 0 && st.y <= 400); }
  assert.ok(speed(st) < 5);
});
test('gravité : retombe en bas puis se pose', () => {
  const box = { minX: 0, maxX: 500, minY: 0, maxY: 400 }, st = { x: 100, y: 20, vx: 0, vy: 0 };
  for (let i = 0; i < 400; i++) stepFree(st, 1 / 60, box, { gravity: 2600, friction: 0.4 });
  assert.ok(st.y > 399 && Math.abs(st.vy) < 60);
});
test('ressort : converge vers la cible sans dépasser, quelle que soit la cadence', () => {
  for (const fps of [30, 60, 120]) {
    const st = { x: 0, y: 0, vx: 0, vy: 0 }; let maxX = 0, n = 0;
    while (!arrived(st, 300, 120) && n++ < 600) { stepSpring(st, 300, 120, 1 / fps); maxX = Math.max(maxX, st.x); }
    assert.ok(n < 600, 'doit arriver (' + fps + ' ips)'); assert.ok(maxX < 301, 'sans dépassement');
    assert.ok(n / fps < 1.2, 'en moins de 1,2 s');
  }
});
test('secousse : détecte des allers-retours rapides, pas un glissement droit', () => {
  const now = 1000, shake = [0, 40, 0, 40, 0, 40, 0].map((x, i) => ({ t: 700 + i * 40, x })), line = [0, 40, 80, 120, 160, 200].map((x, i) => ({ t: 800 + i * 40, x }));
  assert.ok(shakeScore(shake, now) >= 4); assert.equal(shakeScore(line, now), 0);
  assert.equal(shakeScore([{ t: 0, x: 0 }, { t: 10, x: 50 }, { t: 20, x: 0 }], 2000), 0); // trop ancien
});
test('vitesse du lâcher', () => {
  const v = velocity([{ t: 900, x: 0, y: 0 }, { t: 950, x: 50, y: 25 }, { t: 1000, x: 100, y: 50 }], 1000);
  assert.ok(Math.abs(v.vx - 1000) < 1 && Math.abs(v.vy - 500) < 1); assert.deepEqual(velocity([], 0), { vx: 0, vy: 0 });
});
test('évitement : ne se pose pas sur l\'autre élément flottant', () => {
  const b = { left: 100, top: 100, w: 150, h: 40 }, a = { left: 120, top: 110, w: 80, h: 80 };
  const r = avoidRect(a, b, 1000, 700, 8, 0), box = { ...r, w: 80, h: 80 };
  assert.ok(!(box.left < b.left + b.w && box.left + 80 > b.left && box.top < b.top + b.h && box.top + 80 > b.top));
  assert.deepEqual(avoidRect({ left: 500, top: 500, w: 80, h: 80 }, b, 1000, 700), { left: 500, top: 500 });
  assert.equal(clamp(5, 0, 3), 3);
});
