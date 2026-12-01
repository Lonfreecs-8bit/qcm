import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, SHOP, SCENES, coinsEarned, balance, spent, canBuy, buy, owns, mergePurchases, mergeCustom, cleanCustom, derive, checkPalette, contrast,
  resolveSkin, sha256Hex, normCode, CODE_HASH, byId } from '../themes.js';
import { SCENE_DEFS } from '../bgfx.js';
import { buildBackup, validateBackup, planImport } from '../backup.js';

test('catalogue : 18 thèmes (Classique, 6 non animés, 11 animés), identifiants uniques, prix et badges cohérents', () => {
  assert.equal(THEMES.length, 18);
  assert.equal(new Set(THEMES.map(t => t.id)).size, THEMES.length);
  assert.equal(THEMES.filter(t => t.price > 0 && !t.scene).length, 6);
  assert.equal(THEMES.filter(t => t.scene).length, 11);
  assert.equal(THEMES.filter(t => t.tier === 'legend').length, 3);
  for (const t of THEMES.filter(t => t.tier === 'legend')) assert.ok(t.badge, t.id);
  for (const t of THEMES.filter(t => t.scene)) assert.ok(SCENE_DEFS[t.scene], `scène ${t.scene}`);
  assert.ok(SHOP.some(t => t.id === 'editor'));
});

test('toutes les palettes du catalogue sont lisibles (sombre et clair)', () => {
  for (const t of THEMES) for (const m of ['dark', 'light']) if (t[m]) assert.deepEqual(checkPalette(t[m], m), [], `${t.id} ${m}`);
});

test('thèmes perso : couleurs au hasard toujours lisibles', () => {
  let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const hex = () => '#' + Math.floor(r() * 0xFFFFFF).toString(16).padStart(6, '0');
  for (let i = 0; i < 2000; i++) { const d = derive(hex(), hex()); assert.deepEqual(checkPalette(d.dark, 'dark'), []); assert.deepEqual(checkPalette(d.light, 'light'), []); }
  assert.ok(contrast('#000000', '#FFFFFF') > 20);
  assert.equal(derive('#14171C', '#3B82F6').fixed, false);
  assert.equal(derive('#14171C', '#FFFF00').fixed, true); // jaune illisible sur fond clair : ajusté et signalé
});

test('pièces : chaque source compte, recalculées à partir de la progression', () => {
  const badges = [{ id: 'perfect1', got: true }, { id: 'n100', got: false }];
  const sessions = [{ mode: 'exam', status: 'done', max: 36, score: 27 }, { mode: 'exam', status: 'done', max: 10, score: 8, race: true }, { mode: 'exam', status: 'paused', max: 36, score: 30 }, { mode: 'train', status: 'done', max: 36, score: 36 }];
  const m = { ch: { 1: { tier: 'or' }, 2: { tier: 'bronze' }, 3: { tier: null } } };
  const c = coinsEarned({ xp: 1239, badges, best: 8, sessions, m });
  assert.deepEqual(c.parts, { answers: 123, badges: 50, streak: 110, exams: 40 + 9 + 10, mastery: 160, quests: 0 });
  assert.equal(coinsEarned({ quests: [{ id: 'd1', reward: 30 }, { id: 'd1', reward: 30 }, { id: 'w1', reward: 9999 }] }).parts.quests, 530); // une quête ne compte qu'une fois, plafonnée
  assert.equal(c.total, 123 + 50 + 110 + 59 + 160);
  assert.equal(coinsEarned().total, 0);
});

test('solde : jamais négatif, les gains comblent d\'abord le trou', () => {
  const p = [{ id: 'ocean', price: 100, ts: 1 }, { id: 'bloc', price: 100, ts: 2 }];
  assert.equal(spent(p), 200); assert.equal(balance(500, p), 300); assert.equal(balance(150, p), 0); assert.equal(balance(260, p), 60);
});

test('achat : badge exigé, solde suffisant, pas de double achat, prix figé', () => {
  const badges = [{ id: 'streak7', got: false }];
  assert.deepEqual(canBuy('ocean', { earned: 99 }), { ok: false, reason: 'coins', missing: 1 });
  assert.equal(canBuy('ocean', { earned: 100 }).ok, true);
  assert.equal(canBuy('doudou', { earned: 99999, badges }).reason, 'badge');
  assert.equal(canBuy('doudou', { earned: 99999, badges: [{ id: 'streak7', got: true }] }).ok, true);
  assert.equal(canBuy('classic', { earned: 9999 }).reason, 'unknown');
  const p = buy('ocean', [], 5); assert.deepEqual(p, [{ id: 'ocean', price: 100, ts: 5 }]);
  assert.equal(canBuy('ocean', { purchases: p, earned: 9999 }).reason, 'owned');
  assert.equal(canBuy('bloc', { purchases: p, earned: 150 }).reason, 'coins');
  assert.ok(owns('classic', [])); assert.ok(!owns('ocean', [])); assert.ok(owns('major', [], true));
});

test('fusion iPad + Mac : union sans double débit, données invalides ignorées', () => {
  const a = [{ id: 'ocean', price: 100, ts: 10 }, { id: 'bloc', price: 100, ts: 3 }];
  const b = [{ id: 'ocean', price: 120, ts: 4 }, { id: 'nope', price: 5, ts: 1 }, null, { id: 'ciel', price: 500, ts: 8 }];
  const m = mergePurchases(a, b);
  assert.deepEqual(m.map(p => p.id), ['bloc', 'ocean', 'ciel']);
  assert.equal(m.find(p => p.id === 'ocean').ts, 4);
  assert.deepEqual(mergePurchases(m, m), m);
});

test('thèmes perso : nettoyage, fusion par date, thème actif résolu', () => {
  assert.equal(cleanCustom({ id: 'x' }), null);
  const c = cleanCustom({ id: 'c-abcd', name: 'A'.repeat(80), bg: 'red', acc: '#ff00aa', scene: 'pirate', intensity: 500, image: 'javascript:alert(1)', updatedTs: 3 });
  assert.equal(c.name.length, 40); assert.equal(c.bg, '#14171C'); assert.equal(c.acc, '#FF00AA'); assert.equal(c.scene, null); assert.equal(c.intensity, 100); assert.equal(c.image, null);
  const m = mergeCustom([{ id: 'c-abcd', name: 'vieux', updatedTs: 1 }], [{ id: 'c-abcd', name: 'neuf', updatedTs: 2 }, { id: 'c-efgh', name: 'autre', updatedTs: 1 }]);
  assert.deepEqual(m.map(x => x.name), ['neuf', 'autre']);
  // sans l'éditeur, un thème perso n'est pas appliqué ; une scène non possédée est ignorée
  assert.equal(resolveSkin('c-abcd', { custom: m }), null);
  const withScene = mergeCustom([{ id: 'c-zzzz', bg: '#102030', acc: '#ffcc00', scene: 'gold', updatedTs: 1 }]);
  assert.equal(resolveSkin('c-zzzz', { purchases: [{ id: 'editor', price: 800, ts: 1 }], custom: withScene }).scene, null);
  assert.equal(resolveSkin('c-zzzz', { purchases: [{ id: 'editor', price: 800, ts: 1 }, { id: 'major', price: 2500, ts: 2 }], custom: withScene }).scene, 'gold');
  assert.equal(resolveSkin('ocean', {}), null);
  assert.equal(resolveSkin('ocean', { purchases: [{ id: 'ocean' }] }).id, 'ocean');
  assert.equal(resolveSkin('major', { unlockAll: true }).fx, 'gold');
  assert.equal(resolveSkin('classic', { unlockAll: true }), null);
  assert.ok(SCENES.length === 11 && byId('editor'));
});

test('code : seule l\'empreinte est stockée, comparaison insensible à la casse et aux espaces', async () => {
  assert.equal(await sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.match(CODE_HASH, /^[0-9a-f]{64}$/);
  assert.equal(normCode('  ab c '), 'AB C');
});

test('sauvegarde v4 : achats et thèmes perso, réunis même en « Remplacer »', () => {
  const doc = buildBackup({ attempts: [], state: [], notes: [], settings: {}, sessions: [], items: [], purchases: [{ id: 'ciel', price: 500, ts: 2 }], customThemes: [{ id: 'c-abcd', name: 'Rose', bg: '#200010', acc: '#ff88cc', updatedTs: 5 }], includeBase: false });
  assert.equal(doc.schemaVersion, 4); assert.ok(validateBackup(doc).ok);
  assert.ok(validateBackup({ kind: 'qcm-backup', schemaVersion: 2, attempts: [] }).ok);
  assert.equal(validateBackup({ ...doc, purchases: {} }).ok, false);
  const local = { attempts: [], notes: new Map(), sessions: [], settings: {}, byId: new Map(), examDate: '2027-01-15', purchases: [{ id: 'ocean', price: 100, ts: 1 }], customThemes: [] };
  for (const mode of ['merge', 'replace']) {
    const { ops, sum } = planImport(doc, local, mode);
    const p = ops.find(o => o.key === 'purchases'), c = ops.find(o => o.key === 'customThemes');
    assert.deepEqual(p.put.map(x => x.id), ['ocean', 'ciel'], mode); assert.equal(sum.purchases, 1);
    assert.equal(c.put.length, 1); assert.equal(sum.customThemes, 1);
  }
  // refaire la même fusion n'écrit rien de plus
  const again = planImport(doc, { ...local, purchases: [{ id: 'ocean', price: 100, ts: 1 }, { id: 'ciel', price: 500, ts: 2 }], customThemes: doc.customThemes }, 'merge');
  assert.equal(again.ops.filter(o => o.key === 'purchases' || o.key === 'customThemes').length, 0);
});

test('sauvegarde v4 : cartes Vrai/Faux, quêtes, focus et Doudou fusionnés sans doublon', () => {
  const doc = buildBackup({ attempts: [], state: [], notes: [], settings: {}, sessions: [], items: [], includeBase: false,
    tf: [{ itemId: 'a', l: 'A', ans: true, ok: true, ts: 5 }], questsDone: [{ id: 'd:0', reward: 30 }], focusLog: [{ start: 1, end: 2, mins: 25 }], doudou: { name: 'Bibi', equip: {}, ts: 9 }, plan: { order: [2, 1], ts: 3 }, showcase: { ids: ['n100'], ts: 4 } });
  const local = { attempts: [], notes: new Map(), sessions: [], settings: {}, byId: new Map(), examDate: '2027-01-15', tf: [{ itemId: 'a', l: 'A', ans: true, ok: true, ts: 5 }], questsDone: [], focusLog: [], doudou: { name: 'Doudou', ts: 1 }, plan: null, showcase: { ids: [], ts: 0 } };
  const { ops, sum } = planImport(doc, local, 'merge');
  assert.equal(sum.tf, 0); // déjà présente
  assert.deepEqual(ops.find(o => o.key === 'questsDone').put.map(q => q.id), ['d:0']);
  assert.equal(ops.find(o => o.key === 'doudou').put.name, 'Bibi');
  assert.deepEqual(ops.find(o => o.key === 'showcase').put, ['n100']);
  assert.equal(ops.find(o => o.key === 'plan').put.order[0], 2);
  assert.ok(validateBackup({ ...doc, tf: 'x' }).ok === false);
});
