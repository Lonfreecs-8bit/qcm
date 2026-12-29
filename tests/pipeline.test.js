import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildChapter, evaluate, schedule, progressOf, topNotions, REVISION_DAYS, init, focus, dailyHints } from '../pipeline.js';

const mk = (id, ch, src, txt, key = ['A']) => ({ id, src, key, q: 'Parmi les propositions suivantes concernant ' + txt, p: { A: txt + ' grand rond', B: 'subscapulaire tubercule mineur' }, tut: { ch, name: 'Ch' + ch, p: [100 * ch, 100 * ch + 14] } });
const items = [];
for (let i = 0; i < 12; i++) items.push(mk('a' + i, 10, i < 4 ? 'annales' : 'eb', 'deltoïde axillaire'));
for (let i = 0; i < 6; i++) items.push(mk('b' + i, 2, 'eb', 'moelle spinale', null));

test('le chapitre a des étapes fermées avec pages, durée et seuil', () => {
  const c = buildChapter({ n: 10, name: 'Ceinture scapulaire' }, items);
  assert.equal(c.pages, 'p.1000 à 1014');
  assert.equal(c.weight, 12);
  for (const s of c.steps.filter(s => s.kind !== 'gift')) { assert.ok(s.min > 0); assert.ok(s.pass); }
  assert.deepEqual(c.steps.find(s => s.id === 'ann').ids.length, 4);
  assert.equal(c.steps.find(s => s.id === 'eb').take, 15);
});

test('sans QCM corrigé, les rappels passent en auto-évaluation', () => {
  const c = buildChapter({ n: 2, name: 'Système nerveux' }, items);
  assert.equal(c.steps.find(s => s.id === 'ann').kind, 'self');
  assert.equal(c.steps.find(s => s.id === 'eb').kind, 'self');
});

test('les notions prioritaires viennent des QCM du chapitre', () => {
  const n = topNotions(items, 10).map(x => x.label);
  assert.ok(n.some(l => l.includes('deltoïde') || l.includes('axillaire')));
  assert.ok(!n.some(l => l.includes('moelle')));
});

test('seuil de 80 %, Anki inversé, reprise à J+2 pour les rappels', () => {
  const c = buildChapter({ n: 10, name: 'x' }, items), s = id => c.steps.find(x => x.id === id);
  assert.equal(evaluate(s('tut'), 8).ok, true);
  assert.equal(evaluate(s('tut'), 7).ok, false);
  assert.equal(evaluate(s('tut'), 7).retryIn, 0);
  assert.equal(evaluate(s('anki'), 15).ok, true);
  assert.equal(evaluate(s('anki'), 25).ok, false);
  assert.equal(evaluate(s('ann'), 0.75).retryIn, 2);
  assert.equal(evaluate(s('ann'), 0.8).ok, true);
});

test('planification : J0 par poids décroissant, J+7 avant la phase d\'examens blancs', () => {
  const chs = [buildChapter({ n: 10, name: 'x' }, items), buildChapter({ n: 2, name: 'y' }, items)];
  const now = new Date('2026-12-03T10:00').getTime();
  const sc = schedule({ chapters: chs, examDate: '2027-01-22', now });
  assert.ok(sc.j0.get(10) <= sc.j0.get(2));
  const stop = new Date('2027-01-22T00:00').getTime() - REVISION_DAYS * 864e5;
  for (const t of sc.tasks) assert.ok(t.due <= stop);
  assert.equal(sc.focus, 10);
  const prog = { 10: { start: new Date('2026-12-03T00:00').getTime(), steps: Object.fromEntries(chs[0].steps.filter(s => s.day === 0).map(s => [s.id, { ok: true }])) } };
  const sc2 = schedule({ chapters: chs, prog, examDate: '2027-01-22', now: now + 2 * 864e5 });
  assert.ok(sc2.today.some(t => t.n === 10 && t.step === 'ann'));
  assert.equal(progressOf(chs[0], prog[10]).done, 5);
  assert.equal(progressOf(chs[0], {}).pct, 0);
});

test('chapitre absent de la base : pages du sommaire, étapes en auto-évaluation, pas de notions inventées', () => {
  const c = buildChapter({ n: 26, name: 'Muscles du pied', p: [573, null] }, items);
  assert.equal(c.pages, 'p.573 à la fin du chapitre');
  assert.equal(c.notions.length, 0);
  assert.ok(c.steps.every(s => s.kind !== 'app'));
  assert.equal(c.curated, true); // rédigé depuis le TutAnat même sans QCM dans la base
  assert.match(c.steps.find(s => s.id === 'blank').action, /Sans rien ouvrir/);
});

test('QCM réservés : seulement pour les chapitres commencés, libérés une fois l\'étape validée', async () => {
  const { hints } = await import('../pipeline.js');
  const c = buildChapter({ n: 10, name: 'x' }, items);
  assert.equal(hints([c], {}).reserved.size, 0);
  const h = hints([c], { 10: { start: 1, steps: {} } });
  assert.equal(h.reserved.size, 12);
  assert.deepEqual(h.order, [10]);
  assert.equal(hints([c], { 10: { start: 1, steps: { ann: { ok: true }, eb: { ok: true } } } }).reserved.size, 0);
});

test('le pipeline suit l\'ordre et les chapitres sautés du Planning', () => {
  const chs = [buildChapter({ n: 10, name: 'x' }, items), buildChapter({ n: 2, name: 'y' }, items)];
  const now = new Date('2026-12-03T10:00').getTime();
  const sc = schedule({ chapters: chs, examDate: '2027-01-22', order: [2, 10], now });
  assert.ok(sc.j0.get(2) < sc.j0.get(10));
  const sk = schedule({ chapters: chs, examDate: '2027-01-22', skip: [2], now });
  assert.ok(!sk.tasks.some(t => t.n === 2));
});

test('sauvegarde : l\'avancement du pipeline voyage dans le fichier et la version la plus récente gagne', async () => {
  const { buildBackup, validateBackup, planImport } = await import('../backup.js');
  const pipe = { chapters: { 10: { start: 1, steps: { blank: { ok: true, v: 7 } } } }, ts: 50 };
  const doc = buildBackup({ attempts: [], state: [], notes: [], settings: {}, sessions: [], items: [], pipe, now: 1 });
  assert.deepEqual(doc.pipe, pipe); assert.ok(validateBackup(doc).ok);
  const local = { attempts: [], notes: new Map(), sessions: [], settings: {}, byId: new Map(), examDate: '2027-01-22' };
  for (const mode of ['merge', 'replace']) {
    assert.deepEqual(planImport(doc, { ...local, pipe: { chapters: {}, ts: 10 } }, mode).ops.find(o => o.key === 'pipe').put, pipe);
    assert.equal(planImport(doc, { ...local, pipe: { chapters: {}, ts: 99 } }, mode).ops.find(o => o.key === 'pipe'), undefined);
  }
});

test('aujourd\'hui : les étapes de J0 d\'un chapitre sont regroupées sur une ligne', async () => {
  const { groupToday } = await import('../pipeline.js');
  const g = groupToday([{ n: 2, step: 'blank', title: 'A', min: 8 }, { n: 2, step: 'read', title: 'B', min: 20 }, { n: 10, step: 'ann', day: 2, title: 'C', min: 15, retry: true }]);
  assert.equal(g.length, 2);
  assert.deepEqual([g[0].min, g[0].tag, g[1].tag, g[1].retry], [28, 'J0', 'J+2', true]);
});

test('séance du jour : QCM réservés retirés, puis vraie séance construite par buildDaily', async () => {
  const { dailyPool, hints } = await import('../pipeline.js');
  const { todayPlan, buildDaily } = await import('../select.js');
  const extra = []; for (let i = 0; i < 10; i++) extra.push(mk('z' + i, 4, 'eb', 'vertèbre'));
  const all = [...items, ...extra], c10 = buildChapter({ n: 10, name: 'x' }, all), c4 = buildChapter({ n: 4, name: 'y' }, all);
  const plan = todayPlan(all, new Map(), 40);
  // chapitre 10 commencé : ses 12 QCM sont réservés aux étapes J+2/J+7 ; le chapitre 4 (pas commencé) reste libre
  const h = hints([c10, c4], { 10: { start: 1, steps: {} } });
  const { plan: p, prefer } = dailyPool(plan, h, [4]);
  assert.ok(p.unseen.every(it => it.tut.ch !== 10));
  assert.equal(p.unseen.length, 10);
  const s = buildDaily(p, () => 0.5, prefer);
  assert.ok(s.length > 0 && s.every(it => !h.reserved.has(it.id)));
  // étapes validées : les QCM du chapitre 10 reviennent dans la séance
  const h2 = hints([c10, c4], { 10: { start: 1, steps: { ann: { ok: true }, eb: { ok: true } } } });
  assert.equal(dailyPool(plan, h2).plan.unseen.length, 22);
  assert.equal(dailyPool(plan, h2).prefer[0].startsWith('a'), true); // chapitre commencé en premier
});

test('gros chapitre : J0 coupé sur deux jours, aucun jour au-delà de 90 min', async () => {
  const { MAX_DAY_MIN } = await import('../pipeline.js');
  const big = buildChapter({ n: 2, name: 'Système nerveux', p: [23, 78] }, items), small = buildChapter({ n: 10, name: 'x', p: [305, 320] }, items);
  assert.equal(big.split, true); assert.equal(small.split, false);
  for (const c of [big, small]) for (let d = 0; d < c.days; d++) assert.ok(c.steps.filter(s => s.day === d).reduce((a, s) => a + s.min, 0) <= MAX_DAY_MIN, `Ch${c.n} jour ${d}`);
  assert.ok(big.steps.find(s => s.id === 'tut').day >= 1);
  assert.equal(evaluate(big.steps.find(s => s.id === 'tut'), 5).retryIn, 0);
});

test('un chapitre démarré aujourd\'hui occupe la journée : pas deux J0 le même jour', () => {
  const chs = [buildChapter({ n: 10, name: 'x' }, items), buildChapter({ n: 2, name: 'y' }, items)];
  const now = new Date('2026-12-03T10:00').getTime(), today = new Date('2026-12-03T00:00').getTime();
  const sc = schedule({ chapters: chs, prog: { 2: { start: today, steps: {} } }, examDate: '2027-01-22', now });
  assert.equal(sc.j0.get(2), today);
  assert.ok(sc.j0.get(10) > today);
});

test('pipeline sur mesure : consignes, tableau, QCM du TutAnat et pièges propres au chapitre', async () => {
  const { CURATED } = await import('../pipeline-data.js');
  const c = buildChapter({ n: 10, name: 'Ceinture scapulaire', p: [305, 320] }, items), s = id => c.steps.find(x => x.id === id);
  assert.equal(c.curated, true);
  assert.match(s('blank').action, /14 muscles/); assert.equal(s('blank').max, 17);
  assert.equal(s('recall').max, 30); assert.match(s('recall').action, /Subscapulaire/);
  assert.equal(s('tut').max, 10); assert.equal(c.traps.length, CURATED[10].traps.length);
  const { AUTO } = await import('../pipeline-data-auto.js');
  assert.equal(Object.keys({ ...CURATED, ...AUTO }).length, 26, 'les 26 chapitres ont un pipeline sur mesure');
  for (const [n, d] of Object.entries({ ...AUTO, ...CURATED })) {
    assert.ok(d.traps.every(t => t.t && /QCM \d/.test(t.ref)), 'Ch' + n + ' : chaque piège cite son QCM');
    assert.ok(d.parts.every(p => /^\d+(-\d+)?$/.test(p.p)), 'Ch' + n + ' : pages au format x ou x-y');
    assert.ok(d.parts.every(p => +p.p.split('-').pop() <= d.of), 'Ch' + n + ' : pages dans le chapitre');
  }
  assert.equal(buildChapter({ n: 99, name: 'Inconnu' }, items).curated, false); // chapitre inconnu : modèle générique
});

test('les QCM du TutAnat font une étape dans l\'app (20 QCM, seuil 80 %) sans gonfler les stats du chapitre', () => {
  const tut = Array.from({ length: 30 }, (_, i) => ({ ...mk('t' + i, 10, 'tutanat', 'deltoïde axillaire'), tut: { ch: 10, name: 'x' } }));
  const base = buildChapter({ n: 10, name: 'Ceinture scapulaire' }, items), c = buildChapter({ n: 10, name: 'Ceinture scapulaire' }, items.concat(tut));
  const s = c.steps.find(x => x.id === 'tut');
  assert.equal(s.kind, 'app'); assert.equal(s.take, 20); assert.equal(s.ids.length, 30); assert.match(s.pass, /16\/20/);
  assert.equal(c.weight, base.weight); assert.equal(c.steps.find(x => x.id === 'eb').ids.length, base.steps.find(x => x.id === 'eb').ids.length);
  assert.equal(evaluate(s, 0.8).ok, true); assert.equal(evaluate(s, 0.75).ok, false);
});
test('sans base TutAnat, l\'étape reste à saisir à la main', () => {
  assert.equal(buildChapter({ n: 10, name: 'Ceinture scapulaire' }, items).steps.find(x => x.id === 'tut').kind, 'self');
});

test('notions : un QCM n\'est découpé qu\'une fois, et une base remplacée est bien reprise', async () => {
  let reads = 0;
  const its = items.map(i => ({ ...i, get q() { reads++; return i.q; } })), S = { items: its, chapters: [], settings: { examDate: '2027-01-22' } };
  const pipe = { chapters: { 10: { start: Date.now(), steps: {} } } };
  init({ S, DB: { kvGet: async k => (k === 'pipe' ? pipe : null) } });
  await focus(); await focus();
  assert.equal(reads, its.length);
  assert.ok((await dailyHints()).reserved.has('a0'));
  S.items = items.filter(i => i.id !== 'a0');
  assert.ok(!(await dailyHints()).reserved.has('a0'));
});
