import test from 'node:test';
import assert from 'node:assert/strict';
import { introPlan, pickIntro, timeline, skipTarget, INTROS, INTRO_OPTS } from '../intro.js';
import { SCENES } from '../intro-scenes.js';

test('intro désactivée : aucune animation', () => {
  assert.equal(introPlan({ intro: 'off' }), null);
  assert.equal(introPlan({ intro: 'off' }, { reduced: true }), null);
});

test('par défaut : Flip, complète, écran « Toucher pour majorer », son', () => {
  assert.deepEqual(introPlan({}), { kind: 'flip', short: false, gate: true, sound: true, hybrid: false });
});

test('chaque intro peut être choisie', () => {
  for (const k of INTROS) assert.equal(introPlan({ intro: k }).kind, k);
  assert.deepEqual(INTRO_OPTS.map(o => o[0]), ['off', 'flip', 'pulse', 'concours', 'random']);
});

test('son hybride seulement sans écran d\'attente, et jamais si les sons sont coupés', () => {
  assert.equal(introPlan({ introGate: 'off' }).hybrid, true);
  assert.equal(introPlan({ introGate: 'on' }).hybrid, false);
  assert.equal(introPlan({ introGate: 'on' }).sound, true);
  assert.equal(introPlan({ introGate: 'off', introSound: 'off' }).hybrid, false);
  assert.equal(introPlan({ introGate: 'off', introSound: 'off' }).sound, false);
  assert.equal(introPlan({ introGate: 'on', sound: 'off' }).sound, false);
  assert.equal(introPlan({ introGate: 'off', sound: 'off' }).hybrid, false);
});

test('animations réduites : simple fondu, sans écran d\'attente ni son', () => {
  assert.deepEqual(introPlan({ intro: 'pulse', introGate: 'on' }, { reduced: true }), { kind: 'fade', short: true, gate: false, sound: false, hybrid: false });
});

test('aléatoire : jamais deux fois de suite la même', () => {
  for (const last of INTROS) for (let i = 0; i < 20; i++) {
    const k = pickIntro('random', () => i / 20, last);
    assert.ok(INTROS.includes(k)); assert.notEqual(k, last);
  }
  assert.ok(INTROS.includes(pickIntro('random', () => 0.9999)));
});

test('durées : complète ≥ 7 s, courte ≤ 3 s', () => {
  for (const k of INTROS) {
    const sc = SCENES[k], full = timeline(sc, false), short = timeline(sc, true);
    assert.ok(full.end - full.start >= 7, `${k} complète`);
    assert.ok(short.end - short.start <= 3, `${k} courte`);
    assert.ok(short.start < sc.impact && short.end > sc.impact, `${k} : le mode court contient l'impact`);
    assert.ok(full.hand < full.end && full.hand > sc.impact);
  }
});

test('« Passer » : juste avant l\'impact, puis directement à la sortie', () => {
  const sc = SCENES.flip, tl = timeline(sc, false);
  assert.equal(skipTarget(0.5, sc, tl), sc.impact - 0.3);
  assert.equal(skipTarget(sc.impact + 0.2, sc, tl), tl.hand);
  assert.equal(skipTarget(tl.hand + 0.1, sc, tl), tl.hand + 0.1);
});
