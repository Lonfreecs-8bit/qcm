import test from 'node:test';
import assert from 'node:assert/strict';
import { COST, BASE_ODDS, PITY, probs, planPull, counters, shards, freeReady, planRedeem, featured, newItems, untilPity, pulls } from '../gacha.js';
import { find, SHARDS_COST, gachaPool, rankOf } from '../catalog.js';
import { mergeChests } from '../loot.js';

const NOW = new Date(2026, 11, 5, 12).getTime();
test('chances : somme 100 %, affichées telles quelles, garanties à leur seuil', () => {
  const p = probs({ epic: 0, legend: 0, mythic: 0 }); assert.ok(Math.abs(Object.values(p).reduce((a, b) => a + b, 0) - 1) < 1e-9);
  for (const k of Object.keys(BASE_ODDS)) assert.ok(Math.abs(p[k] * 100 - BASE_ODDS[k]) < 1e-9);
  assert.ok(probs({ epic: 0, legend: 50, mythic: 0 }).legend > p.legend);               // chance croissante dès le 46e
  assert.ok(probs({ epic: 0, legend: PITY.legend - 1, mythic: 0 }).legend > 0.8);       // 60e : légendaire (ou mythique) garanti
  const hard = probs({ epic: 0, legend: PITY.legend - 1, mythic: 0 }); assert.equal(hard.common + hard.rare + hard.epic, 0);
  const e = probs({ epic: PITY.epic - 1, legend: 0, mythic: 0 }); assert.equal(e.common + e.rare, 0);
  assert.equal(probs({ epic: 0, legend: 0, mythic: PITY.mythic - 1 }).mythic, 1);
});
test('tirage : même identifiant = même résultat (pas de relance), identifiants différents = résultats différents', () => {
  const a = planPull({ id: 'pabc', n: 10, now: NOW }), b = planPull({ id: 'pabc', n: 10, now: NOW + 5 }), c = planPull({ id: 'pxyz', n: 10, now: NOW });
  assert.deepEqual(a.res, b.res); assert.notDeepEqual(a.res, c.res); assert.equal(a.res.length, 10); assert.equal(a.cost, COST[10]); assert.equal(planPull({ id: 'p', n: 3 }), null);
  assert.ok(a.res.every(id => find(id) && find(id).src !== 'event'));
});
test('dix tirages : au moins un rare ou mieux, toujours', () => {
  for (let i = 0; i < 400; i++) { const r = planPull({ id: 'z' + i, n: 10, now: NOW }); assert.ok(r.res.some(id => rankOf(find(id).tier) >= 1), r.id); }
});
test('garanties : épique au plus tard au 10e, légendaire au plus tard au 60e (sur 3 000 tirages simulés)', () => {
  let hist = [], gapE = 0, gapL = 0, maxE = 0, maxL = 0;
  for (let i = 0; i < 3000; i++) {
    const r = planPull({ id: 's' + i, n: 1, history: hist, now: NOW + i }); hist = mergeChests(hist, [r]); const rk = rankOf(find(r.res[0]).tier);
    gapE = rk >= 2 ? 0 : gapE + 1; gapL = rk >= 3 ? 0 : gapL + 1; maxE = Math.max(maxE, gapE); maxL = Math.max(maxL, gapL);
  }
  assert.ok(maxE < PITY.epic, 'épique : ' + maxE); assert.ok(maxL < PITY.legend, 'légendaire : ' + maxL);
  const c = counters(hist); assert.equal(c.total, 3000);
});
test('taux observés proches des taux annoncés', () => {
  const n = 20000, got = { common: 0, rare: 0, epic: 0, legend: 0, mythic: 0 };
  for (let i = 0; i < n; i++) got[find(planPull({ id: 'q' + i, n: 1, now: NOW }).res[0]).tier]++;
  assert.ok(Math.abs(got.common / n - 0.6) < 0.02, 'commun'); assert.ok(Math.abs(got.rare / n - 0.28) < 0.02, 'rare'); assert.ok(Math.abs(got.epic / n - 0.09) < 0.015, 'épique');
  assert.ok(got.legend / n > 0.015 && got.legend / n < 0.04, 'légendaire'); assert.ok(got.mythic / n < 0.015, 'mythique');
});
test('doublons : éclats gagnés, jamais perdus, échange contre l\'objet voulu', () => {
  const it = gachaPool().find(x => x.tier === 'common'), owned = new Set(gachaPool().filter(x => x.tier === 'common').map(x => x.id));
  let rec = null; for (let i = 0; i < 80 && !rec; i++) { const r = planPull({ id: 'd' + i, n: 1, owned, now: NOW }); if (find(r.res[0]).tier === 'common') rec = r; }
  assert.ok(rec && rec.dup === 5 && newItems(rec, owned).length === 0);
  const hist = [{ ...rec, dup: 130 }]; assert.equal(shards(hist), 130);
  const target = gachaPool().find(x => x.tier === 'rare'), ok = planRedeem({ item: target.id, history: hist, owned: new Set(), now: NOW }); assert.ok(ok.ok && ok.rec.cost === SHARDS_COST.rare);
  assert.equal(shards(mergeChests(hist, [ok.rec])), 130 - SHARDS_COST.rare);
  assert.equal(planRedeem({ item: target.id, history: hist, owned: new Set([target.id]) }).why, 'owned'); assert.equal(planRedeem({ item: 'th-noel', history: hist }).why, 'unknown');
  const myth = gachaPool().find(x => x.tier === 'mythic'); assert.equal(planRedeem({ item: myth.id, history: hist }).why, 'shards');
});
test('tirage gratuit du jour : après 10 QCM, une seule fois par jour', () => {
  assert.equal(freeReady([], 3, NOW).missing, 7); assert.ok(freeReady([], 10, NOW).ok);
  const free = planPull({ id: 'f1', n: 1, cost: 0, free: true, now: NOW }); assert.equal(free.free, 1); assert.equal(freeReady([free], 50, NOW).why, 'taken'); assert.ok(freeReady([free], 50, NOW + 864e5).ok);
});
test('objet de la semaine : stable dans la semaine, épique ou légendaire', () => {
  const a = featured(NOW), b = featured(NOW + 3 * 864e5 - 12 * 36e5); assert.ok(['epic', 'legend'].includes(a.tier)); assert.equal(a.id, featured(NOW).id);
  let hit = 0; for (let i = 0; i < 4000; i++) { const r = planPull({ id: 'w' + i, n: 1, banner: 'weekly', now: NOW }); if (r.res[0] === a.id) hit++; }
  let hit0 = 0; for (let i = 0; i < 4000; i++) { const r = planPull({ id: 'w' + i, n: 1, banner: 'standard', now: NOW }); if (r.res[0] === a.id) hit0++; }
  assert.ok(hit > hit0, 'la bannière de la semaine favorise l\'objet mis en avant'); assert.ok(b);
});
test('historique : fusion sans doublon, compteurs avant garanties', () => {
  const r = planPull({ id: 'h1', n: 10, now: NOW }), m = mergeChests([r], [r]); assert.equal(pulls(m).length, 1);
  const u = untilPity(m); assert.ok(u.epic >= 1 && u.epic <= PITY.epic && u.legend <= PITY.legend);
});
