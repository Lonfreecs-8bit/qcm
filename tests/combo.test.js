import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as K from '../combo.js';

const run = (s, seq) => { const evs = []; for (const ok of seq) { const r = ok ? K.onCorrect(s, 1000) : K.onWrong(s, 1000); s = r.state; evs.push(r.ev); } return { s, evs }; };

test('paliers : 3, 5, 8, 12, 20, 30, 50 ; multiplicateur croissant ; kanji de la 連 à la 神', () => {
  assert.deepEqual(K.TIERS.map(t => t.min), [3, 5, 8, 12, 20, 30, 50]);
  assert.deepEqual(K.TIERS.map(t => t.mult), [2, 3, 4, 5, 6, 7, 8]);
  assert.equal(K.TIERS[0].kanji, '連'); assert.equal(K.TIERS[3].kanji, '絶好'); assert.equal(K.TIERS[4].kanji, '完璧'); assert.equal(K.TIERS[6].kanji, '神');
  for (const t of K.TIERS) assert.ok(t.romaji && t.label);
  for (const [n, t] of [[0, -1], [1, -1], [2, -1], [3, 0], [4, 0], [5, 1], [7, 1], [8, 2], [11, 2], [12, 3], [19, 3], [20, 4], [29, 4], [30, 5], [49, 5], [50, 6], [999, 6]]) assert.equal(K.tierOf(n), t, 'n=' + n);
  assert.equal(K.nextTier(2).min, 3); assert.equal(K.nextTier(50), null);
});
test('chaque bonne réponse donne un retour immédiat ; changement de palier signalé une seule fois', () => {
  const { evs } = run(K.create(), Array(13).fill(true));
  assert.ok(evs.every(e => e.type === 'step'));
  assert.deepEqual(evs.map((e, i) => e.tierUp ? i + 1 : 0).filter(Boolean), [3, 5, 8, 12]);
  assert.equal(evs[0].toNext, 2); assert.equal(evs[2].toNext, 2); assert.equal(evs[11].nextAt, 20);
  assert.equal(evs[0].level, 0); assert.equal(evs[2].level, 1); assert.equal(evs[11].level, 4);
});
test('fanfare « kanpeki » à 20 et « kami » à 50 uniquement ; le niveau sonore monte avec le palier', () => {
  const { evs } = run(K.create(), Array(50).fill(true));
  assert.deepEqual(evs.filter(e => e.fanfare).map(e => e.streak), [20, 50]);
  const lv = evs.map(e => e.level); for (let i = 1; i < lv.length; i++) assert.ok(lv[i] >= lv[i - 1]); assert.equal(Math.max(...lv), 5);
});
test('rupture : repart de zéro, mémorise le combo perdu comme « record à battre », jamais de pénalité', () => {
  let s = K.create({ shieldOn: false }); const a = run(s, [true, true, true, true, false]); s = a.s;
  assert.equal(s.streak, 0); assert.equal(s.lost, 4); assert.equal(s.best, 4);
  const e = a.evs.at(-1); assert.equal(e.type, 'break'); assert.equal(e.lost, 4); assert.equal(e.record, 4); assert.equal(e.isRecord, true); assert.equal(e.toBeat, 5);
  const b = run(s, [true, true, true, true, true, true, false]); assert.equal(b.evs.at(-1).lost, 6); assert.equal(b.s.best, 6);
  const c = run(b.s, [true, true, true, false]); assert.equal(c.evs.at(-1).isRecord, false); assert.equal(c.evs.at(-1).record, 6);
});
test('petite série perdue (< 3) : réinitialisation silencieuse, pas de « rupture »', () => {
  const r = run(K.create({ shieldOn: false }), [true, true, false]); assert.equal(r.evs.at(-1).type, 'reset'); assert.equal(r.s.streak, 0);
  assert.equal(run(K.create(), [false]).evs[0].type, 'none');
});
test('filet de sécurité : absorbe UNE erreur par série (≥ 3), puis la suivante casse', () => {
  const r = run(K.create({ shieldOn: true }), [true, true, true, false]);
  assert.equal(r.evs.at(-1).type, 'shield'); assert.equal(r.s.streak, 3); assert.equal(r.s.shield, false);
  const r2 = run(r.s, [true, false]); assert.equal(r2.evs.at(-1).type, 'break'); assert.equal(r2.evs.at(-1).lost, 4);
  const r3 = run(K.create({ shieldOn: true }), [true, false]); assert.equal(r3.evs.at(-1).type, 'reset'); assert.equal(r3.s.shield, true, 'le filet n\'est pas gaspillé sur une petite série');
  const off = run(K.create({ shieldOn: false }), [true, true, true, false]); assert.equal(off.evs.at(-1).type, 'break');
});
test('nouvelle série : remet à zéro et recharge le filet, sans effacer le record', () => {
  let s = run(K.create(), [true, true, true, true, false]).s; s = K.startRun(s); assert.equal(s.streak, 0); assert.equal(s.shield, true); assert.equal(s.best, 4);
  assert.equal(K.startRun(s, false).shield, false); assert.equal(K.setShield(s, false).shield, false);
});
test('record : un nouveau record n\'est annoncé qu\'à partir de 3 et seulement quand il est battu', () => {
  const { evs } = run(K.create({ best: 5 }), Array(7).fill(true));
  assert.deepEqual(evs.map(e => e.newBest), [false, false, false, false, false, true, true]);
  assert.equal(run(K.create({ best: 0 }), [true]).evs[0].newBest, false);
});
test('persistance : seul le record est conservé, valeurs corrompues = 0', () => {
  const s = run(K.create(), Array(9).fill(true)).s, saved = K.serialize(s); assert.deepEqual(saved, { v: 1, best: 9 });
  assert.equal(K.restore(JSON.stringify(saved)), 9); assert.equal(K.restore(saved), 9);
  for (const bad of [null, undefined, 'x', '{', '[]', { best: -3 }, { best: 'abc' }, { best: NaN }, 12]) assert.equal(K.restore(bad), 0, String(bad));
  assert.equal(K.restore({ best: 7.9 }), 7); assert.equal(K.create({ best: K.restore({ best: 4 }) }).best, 4); assert.equal(K.create({ best: 'x' }).best, 0);
});
test('limite douce : message bienveillant une seule fois après 45 min d\'étude ACTIVE, jamais bloquant', () => {
  let s = K.create({ now: 0 }); const m = 60000;
  for (let i = 1; i <= 44; i++) s = K.onCorrect(s, i * m).state; assert.equal(K.limitDue(s), false, '44 min');
  s = K.onCorrect(s, 45 * m).state; assert.equal(K.limitDue(s), true, '45 min');
  s = K.markLimit(s); s = K.onCorrect(s, 90 * m).state; assert.equal(K.limitDue(s), false, 'une seule fois');
  assert.match(K.LIMIT_MESSAGE, /pause/); assert.ok(!/(échec|nul|honte|faute)/i.test(K.LIMIT_MESSAGE));
  assert.equal(K.onCorrect(s, 100 * m).ev.type, 'step', 'on peut continuer');
});
test('limite douce : une longue inactivité (app laissée ouverte) ne compte pas', () => {
  let s = K.create({ now: 0 }); s = K.onCorrect(s, 3 * 3600000).state; assert.equal(K.limitDue(s), false); assert.ok(K.minutes(s) <= 5);
  s = K.onCorrect(s, 3 * 3600000 + 60000).state; assert.ok(K.minutes(s) <= 6);
  assert.equal(K.minutes({}), 0);
});
test('le combo n\'influence rien d\'autre : état pur, entrées non modifiées, annonces lisibles', () => {
  const s = K.create(); const frozen = JSON.stringify(s); K.onCorrect(s, 5); K.onWrong(s, 5); assert.equal(JSON.stringify(s), frozen);
  assert.match(K.announce(K.onCorrect({ ...s, streak: 2 }).ev), /Enchaînement/); assert.match(K.announce({ type: 'shield' }), /Filet/); assert.equal(K.announce(null), '');
  assert.match(K.announce({ type: 'break', lost: 5, record: 9, isRecord: false }), /Record à battre : 9/);
});
test('AUCUNE dépendance à l\'aléatoire ni à l\'horloge : combo.js ne les appelle jamais', () => {
  const src = readFileSync(new URL('../combo.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
  assert.ok(!/Math\.random|crypto|Date\.now|new Date|performance\./.test(src));
  const a = run(K.create(), [true, true, true, false, true, true, true, true, true]), b = run(K.create(), [true, true, true, false, true, true, true, true, true]); assert.deepEqual(a, b);
});
test('valeurs extrêmes : aucune dérive (NaN, négatif) même avec des entrées absurdes', () => {
  const s = K.create({ best: -5, now: NaN }); assert.equal(s.best, 0); assert.equal(s.last, null); assert.equal(K.minutes(s), 0);
  const r = K.onCorrect({ ...s, streak: 49 }, 'x'); assert.equal(r.ev.tier, 6); assert.equal(r.ev.fanfare, true); assert.equal(r.ev.toNext, 0);
});

import * as SND from '../combosound.js';
const pc = (f, root, scale) => { const semi = 12 * Math.log2(f / root); const m = ((Math.round(semi) % 12) + 12) % 12; return Math.abs(semi - Math.round(semi)) < 0.05 && scale.includes(m); };
test('sons : toutes les notes (koto, shakuhachi, clochette) sont dans la gamme yo ; la rupture dans la gamme in', () => {
  for (const [i, lv] of [...SND.LEVELS, SND.FANFARE].entries()) for (const n of lv) if (n.v !== 'taiko') assert.ok(pc(n.f, SND.D4, SND.YO), `niveau ${i} : ${n.f}`);
  for (const n of SND.BREAK) assert.ok(pc(n.f, SND.A4, SND.IN), String(n.f));
  assert.ok(SND.BREAK.every((n, i, a) => !i || n.f < a[i - 1].f), 'descente douce');
});
test('sons : l\'intensité monte avec le palier (plus de notes, plus aigu, plus rapide)', () => {
  const notes = lv => lv.filter(n => n.v === 'koto'), top = lv => Math.max(...notes(lv).map(n => n.f)), gap = lv => { const t = notes(lv).map(n => n.t); return t.length > 1 ? (t[t.length - 1] - t[0]) / (t.length - 1) : 1; };
  for (let i = 2; i < SND.LEVELS.length; i++) { assert.ok(notes(SND.LEVELS[i]).length >= notes(SND.LEVELS[i - 1]).length); assert.ok(top(SND.LEVELS[i]) >= top(SND.LEVELS[i - 1]) - 1e-9); assert.ok(gap(SND.LEVELS[i]) <= gap(SND.LEVELS[i - 1]) + 1e-9); }
  assert.ok(SND.LEVELS[5].some(n => n.v === 'taiko') && SND.LEVELS[3].some(n => n.v === 'shaku') && SND.LEVELS[5].some(n => n.v === 'bell'));
});
test('sons : partitions valides (temps croissants, gains doux, durées finies) et choix selon l\'événement', () => {
  for (const lv of [...SND.LEVELS, SND.FANFARE, SND.BREAK, SND.SHIELD]) for (const n of lv) { assert.ok(Number.isFinite(n.t) && n.t >= 0 && n.t < 2); assert.ok(n.g > 0 && n.g <= 0.2); assert.ok(n.d > 0 && n.d <= 1.5); assert.ok(n.f >= 50 && n.f <= 4000); assert.ok(['koto', 'shaku', 'taiko', 'bell'].includes(n.v)); }
  assert.equal(SND.scoreFor({ type: 'step', level: 0 }), SND.LEVELS[0]); assert.equal(SND.scoreFor({ type: 'step', level: 4, fanfare: true }), SND.FANFARE);
  assert.equal(SND.scoreFor({ type: 'break' }), SND.BREAK); assert.equal(SND.scoreFor({ type: 'shield' }), SND.SHIELD); assert.deepEqual(SND.scoreFor({ type: 'none' }), []); assert.deepEqual(SND.scoreFor(null), []);
  assert.equal(SND.scoreFor({ type: 'step', level: 99 }), SND.LEVELS[5]); assert.equal(SND.scoreFor({ type: 'step', level: -3 }), SND.LEVELS[0]);
  assert.ok(Math.max(...SND.LEVELS[5].map(n => n.t + n.d)) < 1.6, 'jamais plus de 1,6 s');
});
test('sons : la rupture est douce (gain bas, aucune voix grave)', () => { for (const n of SND.BREAK) { assert.ok(n.g <= 0.04); assert.ok(n.f > 300); } });
