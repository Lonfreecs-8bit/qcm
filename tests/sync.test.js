import test from 'node:test';
import assert from 'node:assert/strict';
import { newCode, validCode, normCode, showCode, deriveKeys, seal, open, merge, digest, sizeText, LIMIT_CHARS, errorText } from '../sync.js';

test('code de synchro : 20 caractères lisibles, saisie tolérante', () => {
  const c = newCode(); assert.equal(c.length, 20); assert.ok(validCode(c));
  assert.ok(validCode(showCode(c).toLowerCase())); // tirets et minuscules acceptés
  assert.equal(validCode('ABC'), false); assert.equal(normCode('ab-cd'), 'ABCD');
  assert.match(showCode(c), /^(\w{4}-){4}\w{4}$/);
});

test('chiffrement : aller-retour, clé différente refusée, identifiants dérivés stables', async () => {
  const c = newCode(), k1 = await deriveKeys(c), k2 = await deriveKeys(showCode(c).toLowerCase());
  assert.equal(k1.box, k2.box); assert.equal(k1.auth, k2.auth); assert.match(k1.box, /^[0-9a-f]{64}$/); assert.notEqual(k1.box, k1.auth);
  const data = { attempts: [{ itemId: 'x', ts: 1, score: 1 }], note: 'é'.repeat(5000) };
  const blob = await seal(data, k1.key);
  assert.ok(!blob.includes('itemId')); // illisible pour le serveur
  assert.deepEqual(await open(blob, k2.key), data);
  const other = await deriveKeys(newCode());
  await assert.rejects(open(blob, other.key));
});

const A = { tomb: { sessions: [], attempts: [], resetTs: 0 }, attempts: [{ itemId: 'a', ts: 10, score: 1 }, { itemId: 'b', ts: 20, score: 0 }], sessions: [{ id: 's1', status: 'active', answered: 2, updatedTs: 5 }],
  notes: [{ id: 'a', page: '12', ts: 1 }], tf: [{ itemId: 'a', l: 'A', ts: 3, ok: true }], purchases: [{ id: 'ocean', price: 100, ts: 1 }], customThemes: [], questsDone: [{ id: 'd:0', reward: 30 }], focusLog: [],
  doudou: { name: 'Bibi', ts: 5 }, plan: null, pipe: { chapters: { 10: { start: 1, steps: {} } }, ts: 9 }, showcase: null, settings: { examDate: '2027-01-15', ts: 1 }, lastExam: null };
const B = { tomb: { sessions: ['s9'], attempts: [], resetTs: 0 }, attempts: [{ itemId: 'a', ts: 10, score: 1 }, { itemId: 'c', ts: 30, score: 0.5 }], sessions: [{ id: 's1', status: 'done', answered: 5, updatedTs: 9 }, { id: 's9', status: 'done' }],
  notes: [{ id: 'a', text: 'mnémo', ts: 2 }], tf: [{ itemId: 'a', l: 'A', ts: 3, ok: true }, { itemId: 'b', l: 'C', ts: 4, ok: false }], purchases: [{ id: 'ocean', price: 100, ts: 2 }, { id: 'ciel', price: 500, ts: 3 }], customThemes: [], questsDone: [{ id: 'd:0', reward: 30 }, { id: 'd:1', reward: 25 }], focusLog: [{ start: 1, end: 2, mins: 25 }],
  doudou: { name: 'Doudou', ts: 1 }, plan: { order: [3], ts: 4 }, showcase: { ids: ['n100'], ts: 2 }, settings: { examDate: '2027-02-01', ts: 7 }, lastExam: { score: 20, max: 36, ts: 8 } };

test('fusion : union sans doublon, la version la plus avancée gagne', () => {
  const m = merge(A, B);
  assert.deepEqual(m.attempts.map(a => a.itemId), ['a', 'b', 'c']);
  assert.equal(m.sessions.length, 1); assert.equal(m.sessions[0].status, 'done'); // s9 supprimée, s1 terminée gagne
  assert.equal(m.notes[0].page, '12'); assert.equal(m.notes[0].text, 'mnémo');
  assert.equal(m.tf.length, 2); assert.deepEqual(m.purchases.map(p => p.id), ['ocean', 'ciel']); assert.equal(m.purchases[0].ts, 1);
  assert.equal(m.questsDone.length, 2); assert.equal(m.doudou.name, 'Bibi'); assert.equal(m.settings.examDate, '2027-02-01'); assert.equal(m.lastExam.score, 20);
  assert.ok(m.pipe.chapters[10]); // pipeline : la version la plus récente gagne
  assert.equal(digest(merge(m, m)), digest(m)); // refusionner ne change rien
  assert.equal(digest(merge(B, A)), digest(m)); // l'ordre n'a pas d'importance
});

test('suppressions et remise à zéro se propagent', () => {
  const t = { ...A, tomb: { sessions: ['s1'], attempts: ['b|20'], resetTs: 0 } };
  const m = merge(t, B);
  assert.ok(!m.sessions.some(s => s.id === 's1')); assert.ok(!m.attempts.some(a => a.itemId === 'b'));
  const r = merge({ ...A, tomb: { sessions: [], attempts: [], resetTs: 25 } }, B);
  assert.deepEqual(r.attempts.map(a => a.itemId), ['c']); // tout ce qui précède la remise à zéro disparaît partout
  assert.equal(merge(null, null).attempts.length, 0);
});

test('taille de la copie : texte lisible, limite sous celle du serveur, erreur trop grosse explicite', () => {
  assert.equal(sizeText(0), ''); assert.equal(sizeText(300), '1 Ko'); assert.equal(sizeText(2048), '2 Ko'); assert.equal(sizeText(3.5 * 1048576), '3,5 Mo');
  assert.ok(LIMIT_CHARS < 16000000); assert.match(errorText('too_big'), /E-SYN-BIG/); assert.match(errorText('timeout'), /E-SYN-57014/); assert.equal(errorText(null), '');
});

import { init as syncInit, ping } from '../sync.js';
test('test de connexion : durée mesurée, aucune écriture, codes d\'erreur lisibles', async () => {
  const calls = [];
  syncInit({ DB: { kvGet: async () => null, kvSet: async () => {} }, rpc: async (fn, args) => { calls.push([fn, args]); return { rev: 0 }; } });
  const ok = await ping(); assert.equal(ok.ok, true); assert.ok(ok.ms >= 0);
  assert.equal(calls.length, 1); assert.equal(calls[0][0], 'qcm_sync_get'); assert.match(calls[0][1].p_box, /^[0-9a-f]{64}$/); assert.ok(calls[0][1].p_auth.length >= 32);
  syncInit({ DB: { kvGet: async () => null, kvSet: async () => {} }, rpc: async () => { throw Object.assign(new Error('canceling statement due to statement timeout'), { code: '57014' }); } });
  assert.deepEqual(await ping(), { ok: false, code: 'E-SYN-57014' });
  syncInit({ DB: { kvGet: async () => null, kvSet: async () => {} }, rpc: async () => { throw Object.assign(new Error('Could not find the function public.qcm_sync_get'), { code: 'PGRST202' }); } });
  assert.equal((await ping()).code, 'E-SRV-OLD');
});

test('fusion : temps de jeu réuni par appareil et par jour, sans double compte', () => {
  const a = { playtime: [{ d: 'ipad', k: 20261203, ms: 600000, m: {}, u: 5 }] }, b = { playtime: [{ d: 'ipad', k: 20261203, ms: 300000, m: {}, u: 3 }, { d: 'mac', k: 20261203, ms: 120000, m: {}, u: 4 }] };
  const m = merge(a, b);
  assert.equal(m.playtime.length, 2);
  assert.equal(m.playtime.find(x => x.d === 'ipad').ms, 600000);
  assert.notEqual(digest(merge(a, {})), digest(m)); // une différence de temps de jeu déclenche bien un envoi
});
