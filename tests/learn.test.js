import test from 'node:test';
import assert from 'node:assert/strict';
import { grade, review, retrievability, intervalFor, boxOf } from '../fsrs.js';
import { next } from '../scheduler.js';
import { replayState, retention } from '../analytics.js';
import { truth, propHistory, traps, isBeaten } from '../traps.js';
import { tokens, search, twins, markHTML, buildIndex } from '../search.js';
import { mergeNote, words } from '../study.js';

const DAY = 864e5, T0 = new Date(2026, 9, 1, 10).getTime();

test('FSRS : notes, rétention et intervalles', () => {
  assert.equal(grade(1, 'sure'), 4); assert.equal(grade(1, 'mid'), 3); assert.equal(grade(0.5), 2); assert.equal(grade(0.2), 1); assert.equal(grade(0), 1);
  assert.ok(Math.abs(retrievability(10, 10) - 0.9) < 1e-9); // après S jours, il reste 90 %
  assert.ok(Math.abs(intervalFor(10, 0.9) - 10) < 1e-9);
  assert.ok(intervalFor(10, 0.95) < intervalFor(10, 0.8));
  assert.equal(boxOf(1), 0); assert.equal(boxOf(40), 5);
});

test('FSRS : la stabilité grandit avec les réussites et chute après un oubli', () => {
  let s = review(undefined, 3, T0); const s1 = s.s;
  s = review(s, 3, T0 + 3 * DAY); assert.ok(s.s > s1);
  s = review(s, 4, T0 + 20 * DAY); const high = s.s; assert.ok(high > 10);
  const lapse = review(s, 1, T0 + 60 * DAY); assert.ok(lapse.s < high); assert.equal(lapse.lapses, 1);
  assert.ok(review(review(undefined, 1, T0), 1, T0 + DAY).d > review(review(undefined, 4, T0), 4, T0 + DAY).d); // échecs → plus difficile
  const same = review(review(undefined, 3, T0), 3, T0 + 3600e3); assert.ok(same.s > 0); // même journée : pas d'explosion
});

test('ordonnanceur : jamais le jour même, erreur = demain, plafond de la veille du concours', () => {
  const a = next(undefined, 0, T0, null); assert.equal((a.due - new Date(2026, 9, 1).getTime()) / DAY, 1);
  let st = next(undefined, 1, T0, null, { conf: 'sure' }); assert.ok(st.due > T0);
  for (let k = 1; k < 8; k++) st = next({ ...st, lastTs: T0 + (k - 1) * 30 * DAY }, 1, T0 + k * 30 * DAY, null);
  assert.ok(st.due - (T0 + 7 * 30 * DAY) <= 366 * DAY);
  const capped = next(st, 1, T0, '2026-10-05'); assert.equal(new Date(capped.due).getDate(), 4); // la veille
  const tomorrowExam = next(undefined, 1, new Date(2026, 9, 4, 9).getTime(), '2026-10-05'); assert.equal(new Date(tomorrowExam.due).getDate(), 5);
  assert.ok(next(undefined, 1, T0, null, { retention: 0.95 }).due <= next(undefined, 1, T0, null, { retention: 0.8 }).due);
});

test('rejouer l\'historique donne un état FSRS complet', () => {
  const att = [{ itemId: 'x', ts: T0, score: 1, conf: 'sure' }, { itemId: 'x', ts: T0 + 5 * DAY, score: 0.5 }, { itemId: 'y', ts: T0, score: 0 }];
  const st = replayState(att, null); assert.equal(st.length, 2);
  const x = st.find(s => s.id === 'x'); assert.equal(x.n, 2); assert.ok(x.s > 0 && x.d >= 1 && x.d <= 10); assert.equal(x.last, 0.5);
  const r = retention(new Map(st.map(s => [s.id, s])), T0 + 6 * DAY); assert.ok(r > 0 && r <= 1);
});

const items = [
  { id: 'q1', q: 'Concernant le nerf fibulaire commun', p: { A: 'Il contourne le col de la fibula', B: 'Il innerve le quadriceps', C: 'c', D: 'd', E: 'e' }, key: ['A'], tut: { ch: 22 } },
  { id: 'q2', q: 'À propos du ménisque médial', p: { A: 'Il est en forme de C', B: 'b', C: 'c', D: 'd', E: 'e' }, key: ['A', 'C'], tut: { ch: 22 } },
  { id: 'q3', q: 'Question posée sur le faux', p: { A: 'vrai', B: 'faux', C: 'c', D: 'd', E: 'e' }, key: ['B'], flags: ['question-sur-le-faux'], tut: { ch: 23 } },
  { id: 'q4', q: 'Le nerf fibulaire superficiel et le col de la fibula', p: { A: 'Il innerve les fibulaires', B: 'b', C: 'c', D: 'd', E: 'e' }, key: ['A'], tut: { ch: 22 } },
];
const byId = new Map(items.map(i => [i.id, i]));

test('vérité d\'une proposition, y compris les questions posées sur le faux', () => {
  assert.equal(truth(items[0], 'A'), true); assert.equal(truth(items[0], 'B'), false);
  assert.equal(truth(items[2], 'B'), false); assert.equal(truth(items[2], 'A'), true);
});

test('pièges : 2 erreurs ou plus, levés après 3 réussites de suite', () => {
  const now = T0 + 10 * DAY;
  const att = [{ itemId: 'q1', ts: T0, picked: ['A', 'B'] }, { itemId: 'q1', ts: T0 + DAY, picked: ['A', 'B'] }, { itemId: 'q2', ts: T0, picked: ['A'] }];
  let tr = traps(att, [], byId, now);
  assert.equal(tr.length, 1); assert.equal(tr[0].id, 'q1'); assert.equal(tr[0].l, 'B'); assert.equal(tr[0].cocheTort, 2);
  const tf = [{ itemId: 'q1', l: 'B', ans: false, ts: T0 + 2 * DAY }, { itemId: 'q1', l: 'B', ans: false, ts: T0 + 3 * DAY }, { itemId: 'q1', l: 'B', ans: false, ts: T0 + 4 * DAY }];
  assert.equal(traps(att, tf, byId, now).length, 0);
  assert.ok(isBeaten(propHistory(att, tf, byId, now).get('q1|B')));
  // une carte ratée sur une question « sur le faux » compte bien comme une erreur
  const tf2 = [{ itemId: 'q3', l: 'A', ans: false, ts: T0 }, { itemId: 'q3', l: 'A', ans: false, ts: T0 + DAY }];
  assert.equal(traps([], tf2, byId, now)[0].oubli, 2);
});

test('recherche : accents ignorés, tous les mots, début de mot, surlignage', () => {
  assert.deepEqual(tokens('Le Ménisque médial !'), ['menisque', 'medial']);
  assert.deepEqual(search(items, 'menisque').map(r => r.it.id), ['q2']);
  assert.deepEqual(search(items, 'nerf fib').map(r => r.it.id).sort(), ['q1', 'q4']);
  assert.equal(search(items, 'nerf menisque').length, 0);
  assert.equal(search(items, '').length, 0);
  assert.equal(markHTML('Le m&eacute;nisque <b>médial</b>', 'medial'), 'Le m&eacute;nisque <b><mark>médial</mark></b>');
  assert.equal(markHTML('Ménisque', 'menis'), '<mark>Ménis</mark>que');
});

test('QCM jumeaux : le plus proche par le vocabulaire, jamais lui-même', () => {
  buildIndex(items);
  const tw = twins(items, items[0], 3);
  assert.equal(tw[0].id, 'q4'); assert.ok(!tw.some(x => x.id === 'q1'));
});

test('notes : fusion par date sans perdre la page ni les étiquettes', () => {
  const a = { id: 'x', page: '512', tags: ['genou'], ts: 1 }, b = { id: 'x', text: 'note', fav: true, tags: ['revoir'], ts: 2 };
  const m = mergeNote(a, b);
  assert.equal(m.page, '512'); assert.equal(m.text, 'note'); assert.equal(m.fav, true); assert.deepEqual(m.tags.sort(), ['genou', 'revoir']);
  assert.equal(mergeNote(null, b), b);
  assert.equal(words('a <b>', 'q', { q: [1] }), '<span class="w" data-w="0" data-part="q">a</span> <span class="w hl" data-w="1" data-part="q">&lt;b&gt;</span>');
});
