import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, dayKey, rng, hash, planChest, rollTier, openLoot, odds, since, coinRecords, unopened, freezeInventory, milestoneFreezes, planFreeze, streakRisk, streakAt, mergeChests, validChests,
  BOSS, pickBoss, bossInit, bossApply, bossExhausted, bossPhase, recordBossWin, bossWins, chestSVG, bossHUD, CHEST_MIN, DAILY_CAP } from '../loot.js';

const T0 = new Date(2026, 11, 1, 10).getTime(), ch = (id, tier, ts, extra = {}) => ({ id: 'c:' + id, k: 'c', ts, tier, open: 0, ...extra });
test('dates : addDays traverse les fins de mois et d\'année', () => {
  assert.equal(addDays(20261231, 1), 20270101); assert.equal(addDays(20260301, -1), 20260228); assert.equal(addDays(20261025, 1), 20261026); assert.equal(dayKey(T0), 20261201);
});
test('coffre : trop court = rien, même séance = même coffre, tirage déterministe', () => {
  assert.equal(planChest({ sid: 's1', quality: 1, n: CHEST_MIN - 1, now: T0 }), null);
  const a = planChest({ sid: 's1', quality: 0.8, n: 10, now: T0 }), b = planChest({ sid: 's1', quality: 0.8, n: 10, now: T0 + 5 });
  assert.equal(a.tier, b.tier); assert.equal(a.id, 'c:s1'); assert.equal(a.open, 0);
  assert.equal(planChest({ sid: 's1', quality: 0, n: 10, history: [a], now: T0 + 9 }), a); // la séance a déjà son coffre : on le renvoie tel quel
  assert.deepEqual(openLoot(a), openLoot(a)); // ouvrir deux fois donne la même chose
});
test('coffre : plafond de 3 par jour (sauf boss), pas le lendemain', () => {
  const h = [ch('a', 'bronze', T0 - 3000), ch('b', 'bronze', T0 - 2000), ch('c', 'bronze', T0 - 1000)];
  assert.equal(h.length, DAILY_CAP); assert.equal(planChest({ sid: 'x', quality: 1, n: 10, history: h, now: T0 }), null);
  assert.ok(planChest({ sid: 'x', quality: 1, n: 10, history: h, now: T0 + 864e5 }));
  assert.ok(planChest({ sid: 'boss', quality: 1, n: 10, history: h, now: T0, src: 'boss', bypassCap: true, minTier: 'gold' }).tier === 'gold');
});
test('garantie : argent tous les 5 coffres au plus, or tous les 16 au plus (même avec la pire chance)', () => {
  const never = () => 0.999; // le tirage le plus malchanceux
  const hist = []; let sinceSilver = 0, worst = 0, sinceGold = 0, worstGold = 0;
  for (let i = 0; i < 80; i++) {
    const t = rollTier(never, { quality: 0.1, n: 10, history: hist }); hist.push(ch('p' + i, t, i));
    sinceSilver = t === 'bronze' ? sinceSilver + 1 : 0; worst = Math.max(worst, sinceSilver); sinceGold = t === 'gold' ? 0 : sinceGold + 1; worstGold = Math.max(worstGold, sinceGold);
  }
  assert.ok(worst <= 4, 'argent au moins tous les 5 : ' + worst); assert.ok(worstGold <= 15, 'or au moins tous les 16 : ' + worstGold);
  assert.equal(since([ch('a', 'gold', 1), ch('b', 'bronze', 2), ch('c', 'bronze', 3)], 'silver'), 2);
});
test('probabilités : un bon travail aide un peu, la somme reste 100 %', () => {
  for (const [q, n] of [[1, 20], [0.5, 10], [0.2, 10]]) { const w = odds(q, n); assert.equal(w.bronze + w.silver + w.gold, 100); }
  assert.ok(odds(1, 20).gold > odds(0.5, 10).gold && odds(0.5, 10).gold > odds(0.2, 10).gold);
  const r = rng(42); const count = { bronze: 0, silver: 0, gold: 0 }; for (let i = 0; i < 6000; i++) count[rollTier(r, { quality: 0.5, n: 10, history: [] })]++;
  assert.ok(count.bronze > count.silver && count.silver > count.gold && count.gold > 100, JSON.stringify(count));
});
test('contenu : pièces dans la fourchette du coffre, objet seulement en or et jamais un doublon ni un légendaire', () => {
  for (let i = 0; i < 300; i++) {
    const b = openLoot({ id: 'c:b' + i, tier: 'bronze' }), s = openLoot({ id: 'c:s' + i, tier: 'silver' }), g = openLoot({ id: 'c:g' + i, tier: 'gold' }, new Set(['acc-calot']));
    assert.ok(b.coins >= 10 && b.coins <= 25 && !b.item); assert.ok(s.coins >= 30 && s.coins <= 70 && !s.item); assert.ok(g.coins >= 100 && g.coins <= 250);
    if (g.item) { assert.notEqual(g.item, 'acc-calot'); assert.ok(!['acc-couronne', 'acc-cape', 'acc-steth'].includes(g.item)); }
  }
  const items = new Set(Array.from({ length: 400 }, (_, i) => openLoot({ id: 'c:z' + i, tier: 'gold' }).item).filter(Boolean)); assert.ok(items.size > 3);
  const all = new Set(['acc-calot', 'acc-bandeau', 'acc-casquette', 'acc-bonnet', 'acc-fleur', 'acc-lunettes', 'acc-soleil', 'acc-loupe', 'acc-echarpe', 'acc-papillon', 'acc-medaille', 'acc-cafe', 'acc-livre', 'acc-crayon', 'acc-ballon']);
  for (let i = 0; i < 50; i++) assert.equal(openLoot({ id: 'c:y' + i, tier: 'gold' }, all).item, null); // tout possédé : des pièces à la place
});
test('pièces des coffres : seuls les coffres ouverts comptent', () => {
  const l = [ch('a', 'gold', 1, { open: 5, got: { coins: 150, freeze: 1 } }), ch('b', 'bronze', 2), { id: 'u:2026-11-30', k: 'u', ts: 3, d: 20261130 }];
  assert.deepEqual(coinRecords(l), [{ id: 'c:a', reward: 150 }]); assert.deepEqual(unopened(l).map(c => c.id), ['c:b']);
});
test('gels : stock = coffres ouverts + paliers + achats − utilisés, jamais négatif', () => {
  assert.equal(milestoneFreezes(6), 0); assert.equal(milestoneFreezes(7), 1); assert.equal(milestoneFreezes(30), 3); assert.equal(milestoneFreezes(100), 7);
  const l = [ch('a', 'gold', 1, { open: 5, got: { coins: 1, freeze: 1 } }), ch('b', 'bronze', 2, { got: { coins: 1, freeze: 1 } })]; // b non ouvert : ne compte pas
  assert.equal(freezeInventory({ chests: l, best: 7, bought: 1 }), 3);
  assert.equal(freezeInventory({ chests: [...l, { id: 'u:x', k: 'u', ts: 1, d: 'x' }, { id: 'u:y', k: 'u', ts: 1, d: 'y' }], best: 0, bought: 0 }), 0); // 1 gagné − 2 utilisés : jamais < 0
});
test('série : danger la veille, gel automatique, limites', () => {
  const days = new Set([20261126, 20261127, 20261128, 20261129, 20261130]), today = 20261201;
  assert.deepEqual(streakRisk(days, today), { n: 5 }); assert.equal(streakRisk(new Set([...days, today]), today), null); assert.equal(streakRisk(new Set([20261130, 20261129]), today), null); // série < 3
  assert.equal(planFreeze({ days, inventory: 2, today }), null); // hier est couvert : rien à geler
  const missed1 = new Set([20261126, 20261127, 20261128, 20261129]); // 30 novembre manqué
  assert.deepEqual(planFreeze({ days: missed1, inventory: 1, today }), { use: [20261130], saved: 4 });
  assert.equal(planFreeze({ days: missed1, inventory: 0, today }), null);
  const missed2 = new Set([20261126, 20261127, 20261128]); // 29 et 30 manqués
  assert.deepEqual(planFreeze({ days: missed2, inventory: 2, today }).use, [20261129, 20261130]);
  assert.equal(planFreeze({ days: missed2, inventory: 1, today }), null); // pas assez de gels pour tout couvrir : on n'en gaspille pas
  assert.equal(planFreeze({ days: new Set([20261120, 20261121, 20261122]), inventory: 5, today }), null); // 8 jours d'absence : trop tard
  assert.equal(planFreeze({ days: new Set([20261127, 20261128]), inventory: 5, today }), null); // série de 2 seulement : pas de gel
  const saved = new Set([...missed1, 20261130]); assert.equal(streakAt(saved, 20261130), 5); // avec le jour gelé, la série continue
});
test('fusion : coffre ouvert gagne, utilisations de gel dédoublonnées, boss cumulés', () => {
  const a = [ch('a', 'gold', 10), { id: 'u:d1', k: 'u', ts: 4, d: 'd1' }, { id: 'b:3', k: 'b', ch: 3, ts: 100, n: 1, h: 2 }];
  const b = [ch('a', 'gold', 12, { open: 50, got: { coins: 120, freeze: 0 } }), { id: 'u:d1', k: 'u', ts: 6, d: 'd1' }, { id: 'b:3', k: 'b', ch: 3, ts: 80, n: 3, h: 1 }, { id: 'zz', k: 'x' }];
  const m = mergeChests(a, b); assert.equal(m.length, 3);
  const c = m.find(x => x.id === 'c:a'); assert.equal(c.open, 50); assert.equal(c.got.coins, 120); assert.equal(c.ts, 10);
  const bs = m.find(x => x.id === 'b:3'); assert.deepEqual([bs.ts, bs.n, bs.h], [80, 3, 2]);
  assert.deepEqual(mergeChests(m, m), m); assert.deepEqual(mergeChests(b, a).map(x => x.id).sort(), m.map(x => x.id).sort()); assert.ok(validChests(m)); assert.equal(validChests([{ id: 1 }]), false);
});
const mkItems = n => Array.from({ length: n }, (_, i) => ({ id: 'I' + i }));
test('boss : 10 QCM du plus facile au plus dur, jamais de doublon, refusé si le chapitre est trop petit', () => {
  assert.deepEqual(pickBoss(mkItems(9), new Map()), []);
  const items = mkItems(30), stats = new Map(items.map((it, i) => [it.id, { last: (i % 10) / 10 }])), r = rng(7), list = pickBoss(items, stats, r);
  assert.equal(list.length, BOSS.n); assert.equal(new Set(list.map(x => x.id)).size, BOSS.n);
  const d = it => 1 - stats.get(it.id).last; const avg = a => a.reduce((t, x) => t + d(x), 0) / a.length;
  assert.ok(avg(list.slice(0, 4)) < avg(list.slice(4, 8)) && avg(list.slice(4, 8)) < avg(list.slice(8)), 'difficulté croissante');
  assert.equal(pickBoss(mkItems(10), new Map(), rng(1)).length, 10); // exactement 10 : tous
  assert.deepEqual([0, 3, 4, 7, 8, 9].map(i => bossPhase(i)), [1, 1, 2, 2, 3, 3]);
});
test('boss : victoire, défaite, QCM raté qui revient une seule fois, parfait = 1 PV', () => {
  let b = bossInit(3); assert.equal(b.hp, BOSS.hp); assert.equal(b.hearts, BOSS.hearts);
  assert.deepEqual(bossApply(b, 1, 'a'), { dmg: 1, lost: false, requeue: false, kind: 'hit' });
  assert.equal(bossApply(b, 0.5, 'b').kind, 'graze'); assert.equal(b.hp, BOSS.hp - 1.5);
  const m1 = bossApply(b, 0, 'c'); assert.deepEqual([m1.kind, m1.lost, m1.requeue], ['miss', true, true]); assert.equal(b.hearts, 2);
  const m2 = bossApply(b, 0.2, 'c'); assert.equal(m2.requeue, false); assert.equal(b.hearts, 1); // déjà revenue une fois
  assert.equal(b.over, null); bossApply(b, 0, 'd'); assert.equal(b.over, 'lose'); assert.equal(bossApply(b, 1, 'e').kind, 'over'); // plus rien après la défaite
  b = bossInit(1); for (let i = 0; i < 7; i++) bossApply(b, 1, 'q' + i); assert.equal(b.over, 'win'); assert.equal(b.hp, 0);
  b = bossInit(1); for (let i = 0; i < 10; i++) bossApply(b, 0.5, 'q' + i); assert.equal(b.over, null); assert.equal(b.hp, 2); assert.equal(bossExhausted(b), 'lose'); // 10 coups partiels ne suffisent pas
  b = bossInit(1); bossApply(b, 1, 'q'); b.hp = 0; assert.equal(bossExhausted(b), 'win');
});
test('boss : première victoire enregistrée par chapitre, victoires et meilleur score cumulés', () => {
  let l = recordBossWin([], 3, 2, 10); assert.equal(bossWins(l, 3), 1); assert.equal(bossWins(l, 4), 0);
  l = recordBossWin(l, 3, 3, 99); const r = l.find(x => x.id === 'b:3'); assert.deepEqual([r.ts, r.n, r.h], [10, 2, 3]);
});
test('dessins : coffre et barre du boss', () => {
  for (const t of ['bronze', 'silver', 'gold']) assert.match(chestSVG(t, 90, true), /<svg[^>]+class="chestsvg open"/);
  const ic = () => '♥', b = bossInit(2); bossApply(b, 1, 'a'); bossApply(b, 0, 'b');
  const h = bossHUD(b, 3, 10, ic); assert.match(h, /--p:0\.857/); assert.equal((h.match(/class="on"/g) || []).length, 2); assert.match(h, /Phase 1/); assert.match(bossHUD(b, 9, 10, ic), /rage/);
});
test('rng et hash : stables', () => { assert.equal(hash('a'), hash('a')); assert.notEqual(hash('a'), hash('b')); const r = rng(5), s = rng(5); assert.equal(r(), s()); });

import { buildBackup, validateBackup, planImport } from '../backup.js';
import { merge, digest } from '../sync.js';
test('sauvegarde et synchro : coffres, gels et boss fusionnés sans perte ni doublon', () => {
  const opened = ch('a', 'gold', 10, { open: 50, got: { coins: 120, freeze: 1 } }), closed = ch('a', 'gold', 10), u = { id: 'u:2026-11-30', k: 'u', ts: 5, d: 20261130 }, bs = { id: 'b:3', k: 'b', ch: 3, ts: 7, n: 1, h: 2 };
  const doc = buildBackup({ attempts: [], state: [], notes: [], settings: {}, sessions: [], items: [], chests: [opened, u, bs], now: 1 });
  assert.ok(validateBackup(doc).ok); assert.equal(validateBackup({ ...doc, chests: 'x' }).ok, false);
  const local = { attempts: [], notes: new Map(), sessions: [], settings: {}, byId: new Map(), examDate: 20270115, chests: [closed] };
  for (const mode of ['merge', 'replace']) {
    const put = planImport(doc, local, mode).ops.find(o => o.key === 'chests').put;
    assert.equal(put.length, 3, mode); assert.equal(put.find(x => x.id === 'c:a').open, 50, mode + ' : le coffre ouvert gagne');
  }
  const base = { tomb: { sessions: [], attempts: [], resetTs: 0 }, attempts: [], sessions: [], notes: [], tf: [], purchases: [], customThemes: [], questsDone: [], focusLog: [], doudou: null, plan: null, profile: null, showcase: null, settings: {}, lastExam: null };
  const A = { ...base, chests: [closed, u] }, B = { ...base, chests: [opened, bs] }, m = merge(A, B);
  assert.equal(m.chests.length, 3); assert.equal(m.chests.find(x => x.id === 'c:a').open, 50); assert.equal(digest(merge(B, A)), digest(m)); assert.notEqual(digest(m), digest(A));
});
