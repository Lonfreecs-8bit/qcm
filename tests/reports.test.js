import test from 'node:test';
import assert from 'node:assert/strict';
import { makeQcmReport, makeBugReport, forQcm, openQcm, setStatus, remove, mergeReports, exportDoc, validateExport, validateList, pushError, errors, live } from '../reports.js';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';
test('signalement de QCM : motif obligatoire, propositions filtrées, un seul actif par QCM', () => {
  assert.equal(makeQcmReport({ qid: 'Q1', why: [] }).ok, false);
  assert.equal(makeQcmReport({ qid: 'Q1', why: ['inconnu'] }).ok, false);
  assert.equal(makeQcmReport({ why: ['typo'] }).ok, false);
  const r = makeQcmReport({ qid: 'Q1', why: ['correction', 'correction', 'page'], props: ['C', 'A', 'Z', 'A'], note: '  vu au TutAnat  ', sketch: PNG, ctx: { ch: 3 } }, 1000);
  assert.ok(r.ok); assert.deepEqual(r.rec.w, ['correction', 'page']); assert.deepEqual(r.rec.p, ['A', 'C']); assert.equal(r.rec.n, 'vu au TutAnat'); assert.equal(r.rec.s, 'o'); assert.equal(r.rec.sk, PNG);
  const r2 = makeQcmReport({ qid: 'Q1', why: ['typo'] }, 2000, { ...r.rec, s: 'c' }); // modifier : même identifiant, même date de création, remis à vérifier
  assert.equal(r2.rec.i, r.rec.i); assert.equal(r2.rec.t, 1000); assert.equal(r2.rec.u, 2000); assert.equal(r2.rec.s, 'o');
  assert.equal(makeQcmReport({ qid: 'Q1', why: ['typo'], sketch: 'data:text/html;base64,AAAA' }).rec.sk, null); // seuls PNG et JPEG sont acceptés
  assert.equal(makeQcmReport({ qid: 'Q1', why: ['typo'], note: 'x'.repeat(5000) }).rec.n.length, 1000);
});
test('bug : description minimale, valeurs inconnues ramenées aux défauts', () => {
  assert.equal(makeBugReport({ desc: 'ok' }, null, []).ok, false);
  const b = makeBugReport({ desc: 'Le bouton ne répond pas', cat: 'zzz', sev: 'zzz', steps: '1. ouvrir' }, { app: '8' }, Array.from({ length: 30 }, (_, i) => ({ m: 'e' + i })), 5);
  assert.ok(b.ok); assert.equal(b.rec.cat, 'bug'); assert.equal(b.rec.sev, 'gênant'); assert.equal(b.rec.e.length, 20); assert.equal(b.rec.env.app, '8');
});
test('statut, suppression par pierre tombale, recherche par QCM', () => {
  const r = makeQcmReport({ qid: 'Q1', why: ['typo'] }, 1).rec, list = [r];
  assert.ok(openQcm(list, 'Q1')); assert.equal(forQcm(list, 'Q2'), null);
  const c = setStatus(r, 'c', 9); assert.equal(c.s, 'c'); assert.equal(c.u, 9); assert.equal(setStatus(r, 'zz').s, 'o');
  assert.equal(openQcm([c], 'Q1'), false);
  const d = remove(r, 20); assert.ok(d.del); assert.equal(live([d]).length, 0); assert.equal(forQcm([d], 'Q1'), null);
});
test('fusion : sans doublon, version la plus récente, suppression propagée, ordre stable', () => {
  const a = { i: 'a', k: 'q', q: 'Q1', t: 1, u: 1 }, a2 = { ...a, u: 5, s: 'c' }, b = { i: 'b', k: 'b', d: 'x', t: 2, u: 2 };
  const m = mergeReports([a, b], [a2]); assert.equal(m.length, 2); assert.equal(m.find(x => x.i === 'a').s, 'c');
  const m2 = mergeReports(m, [remove(b, 10)]); assert.ok(m2.find(x => x.i === 'b').del);
  assert.deepEqual(mergeReports(m2, m2), m2); assert.deepEqual(mergeReports(null, undefined), []);
  assert.ok(validateList(m2)); assert.equal(validateList([{ i: 1 }]), false); assert.equal(validateList('x'), false);
});
test('export compact : en-tête, clés courtes, croquis à part, énoncé seulement sur demande', () => {
  const q = makeQcmReport({ qid: 'Q1', why: ['enonce'], props: ['B'], sketch: PNG, ctx: { ch: 2, y: ['A'], ok: ['B'] } }, 100).rec;
  const bug = makeBugReport({ desc: 'Ça plante au retour', cat: 'bug' }, { app: '8', vp: [1366, 1024] }, [{ t: 1, o: 'error', m: 'boom', w: 'app.js:1' }], 200).rec;
  const gone = remove(makeQcmReport({ qid: 'Q9', why: ['typo'] }, 50).rec, 60);
  const byId = new Map([['Q1', { q: 'Énoncé secret', p: { A: 'a', B: 'b', C: 'c', D: 'd', E: 'e' } }]]);
  const doc = exportDoc([q, bug, gone], { app: '8' }), txt = JSON.stringify(doc);
  assert.ok(validateExport(doc)); assert.equal(doc.n, 2); assert.equal(doc.kind, 'qcmpro-reports'); assert.deepEqual(doc.sk, { k1: PNG });
  assert.equal(doc.r[0].sk, 'k1'); assert.ok(!txt.includes('Énoncé secret')); assert.ok(!('n' in doc.r[0])); assert.ok(!('qt' in doc.r[0])); // pas d'énoncé ni de champ vide
  assert.equal(doc.r[1].env.app, '8'); assert.equal(doc.r[1].e[0].m, 'boom');
  assert.equal(exportDoc([q], {}, { incl: true, byId }).r[0].qt.q, 'Énoncé secret');
  assert.ok(!('env' in exportDoc([bug], {}, { tech: false }).r[0]));
  assert.ok(!('sk' in exportDoc([bug], {}))); // aucun croquis : pas de table « sk »
  assert.equal(validateExport({ kind: 'autre' }), false); assert.equal(validateExport({ ...doc, n: 5 }), false);
});
test('journal des erreurs : 20 au plus, répétitions regroupées', () => {
  for (let i = 0; i < 30; i++) pushError('error', 'erreur ' + i, 'a.js:1', i);
  assert.equal(errors().length, 20); assert.equal(errors().at(-1).m, 'erreur 29');
  pushError('error', 'erreur 29', 'a.js:1', 99); assert.equal(errors().length, 20); assert.equal(errors().at(-1).x, 2);
  assert.equal(pushError('console', 'y'.repeat(1000)).m.length, 240);
});

import { buildBackup, validateBackup, planImport } from '../backup.js';
import { merge, digest } from '../sync.js';
test('sauvegarde : les signalements voyagent, fusion sans doublon, jamais effacés même en « Remplacer »', () => {
  const r1 = makeQcmReport({ qid: 'Q1', why: ['typo'] }, 10).rec, r2 = makeQcmReport({ qid: 'Q2', why: ['page'] }, 20).rec;
  const doc = buildBackup({ attempts: [], state: [], notes: [], settings: {}, sessions: [], items: [], reports: [r1, r2], now: 1 });
  assert.equal(doc.reports.length, 2); assert.ok(validateBackup(doc).ok); assert.equal(validateBackup({ ...doc, reports: 'x' }).ok, false);
  const local = { attempts: [], notes: new Map(), sessions: [], settings: {}, byId: new Map(), examDate: '2027-01-15', reports: [r1, { ...r2, u: 99, s: 'c' }] };
  for (const mode of ['merge', 'replace']) {
    const put = planImport(doc, local, mode).ops.find(o => o.key === 'reports');
    assert.equal(put, undefined, mode + ' : ici le local est déjà plus récent et complet, rien à écrire');
    const out = planImport(doc, { ...local, reports: [r1] }, mode).ops.find(o => o.key === 'reports');
    assert.deepEqual(out.put.map(x => x.q), ['Q1', 'Q2'], mode);
  }
});
test('synchro : signalements fusionnés, empreinte sensible aux changements', () => {
  const base = { tomb: { sessions: [], attempts: [], resetTs: 0 }, attempts: [], sessions: [], notes: [], tf: [], purchases: [], customThemes: [], questsDone: [], focusLog: [], doudou: null, plan: null, profile: null, showcase: null, settings: {}, lastExam: null };
  const r = makeQcmReport({ qid: 'Q1', why: ['typo'] }, 10).rec, A = { ...base, reports: [r] }, B = { ...base, reports: [setStatus(r, 'c', 50), makeBugReport({ desc: 'Un bug ici' }, null, [], 40).rec] };
  const m = merge(A, B); assert.equal(m.reports.length, 2); assert.equal(m.reports.find(x => x.k === 'q').s, 'c');
  assert.equal(digest(merge(B, A)), digest(m)); assert.notEqual(digest(m), digest(A)); assert.equal(merge(base, base).reports.length, 0);
});
