// Gacha : capsules à tirer avec des pièces gagnées en révisant (jamais d'argent réel). Module PUR, testé dans tests/gacha.test.js.
// Principes (pour que l'envie de revenir serve à réviser) :
//  - les chances sont affichées telles quelles dans l'interface ; aucune chance cachée ;
//  - le résultat d'un tirage est fixé par son identifiant : fermer l'app avant la révélation ne permet jamais de « relancer » ;
//  - garanties : un épique au moins tous les 10 tirages, un légendaire au plus tard au 60e (chances croissantes dès le 46e), un mythique au 200e ;
//  - un doublon n'est jamais perdu : il donne des éclats, échangeables contre l'objet de ton choix ;
//  - un tirage gratuit par jour, après 10 QCM répondus ce jour-là.
import { ITEMS, gachaPool, find, rankOf, SHARDS_GAIN, SHARDS_COST } from './catalog.js';
import { rng, hash, dayKey } from './loot.js';
import { weekKey } from './quests.js';

export const COST = { 1: 100, 10: 900 };
export const BASE_ODDS = { common: 60, rare: 28, epic: 9, legend: 2.5, mythic: 0.5 }; // en %
export const PITY = { epic: 10, soft: 45, legend: 60, mythic: 200 };
export const FREE_MIN_ANSWERS = 10;
export const BANNERS = { standard: 'Standard', weekly: 'Objet de la semaine' };
const ORDER = ['common', 'rare', 'epic', 'legend', 'mythic'];

/* ---------- historique : enregistrements { k: 'g' } (tirages) et { k: 'r' } (échanges d'éclats), rangés avec les coffres ---------- */
export const pulls = list => (list || []).filter(x => x && x.k === 'g').sort((a, b) => (a.ts - b.ts) || (a.id < b.id ? -1 : 1));
export const redeemed = list => (list || []).filter(x => x && x.k === 'r');
const tierOf = id => { const it = find(id); return it ? it.tier : 'common'; };
// Compteurs depuis le dernier objet de chaque rareté (pour les garanties).
export function counters(list) {
  const c = { epic: 0, legend: 0, mythic: 0, total: 0 };
  for (const p of pulls(list)) for (const id of p.res || []) {
    const r = rankOf(tierOf(id)); c.total++;
    c.epic = r >= 2 ? 0 : c.epic + 1; c.legend = r >= 3 ? 0 : c.legend + 1; c.mythic = r >= 4 ? 0 : c.mythic + 1;
  }
  return c;
}
export const shards = list => Math.max(0, pulls(list).reduce((t, p) => t + Math.max(0, p.dup | 0), 0) - redeemed(list).reduce((t, x) => t + Math.max(0, x.cost | 0), 0));
export const pullCount = list => pulls(list).reduce((t, p) => t + (p.res || []).length, 0);

/* ---------- chances ---------- */
// Probabilités (somme = 1) pour le prochain tirage, selon les compteurs. opts : { minRank } (garantie d'épique, d'une dizaine).
export function probs(c, { minRank = 0 } = {}) {
  const p = { ...BASE_ODDS }, nl = c.legend + 1;
  if (nl >= PITY.legend) { p.common = p.rare = p.epic = 0; }
  else if (nl > PITY.soft) { // chance de légendaire croissante jusqu'à 100 % au 60e tirage
    const k = (nl - PITY.soft) / (PITY.legend - PITY.soft), lg = BASE_ODDS.legend + k * (100 - BASE_ODDS.legend), rest = 100 - BASE_ODDS.legend - BASE_ODDS.mythic, left = 100 - lg - BASE_ODDS.mythic;
    p.legend = lg; for (const r of ['common', 'rare', 'epic']) p[r] = BASE_ODDS[r] * Math.max(0, left) / rest;
  }
  if (c.mythic + 1 >= PITY.mythic) { for (const r of ORDER) p[r] = r === 'mythic' ? 1 : 0; }
  const need = Math.max(minRank, c.epic + 1 >= PITY.epic ? 2 : 0); // garantie d'épique : plus de commun ni de rare au 10e tirage
  for (const r of ORDER) if (rankOf(r) < need) p[r] = 0;
  const sum = ORDER.reduce((t, r) => t + p[r], 0), out = {};
  for (const r of ORDER) out[r] = p[r] / sum;
  return out;
}
export function rollRarity(r, c, opts) { const p = probs(c, opts); let x = r(), acc = 0; for (const t of ORDER) { acc += p[t]; if (x < acc) return t; } return ORDER.filter(t => p[t] > 0).pop(); }

/* ---------- objet de la semaine ---------- */
export const featuredPool = () => gachaPool().filter(x => x.tier === 'epic' || x.tier === 'legend').sort((a, b) => (a.id < b.id ? -1 : 1));
export function featured(now = Date.now()) { const f = featuredPool(); return f.length ? f[hash('feat:' + weekKey(now)) % f.length] : null; }

/* ---------- un tirage ---------- */
// Renvoie l'enregistrement à ranger (déterminé par id : même id, même résultat) ; owned : objets réellement possédés (hors code admin).
export function planPull({ id, n = 1, banner = 'standard', history = [], owned = new Set(), now = Date.now(), cost = COST[n], free = false } = {}) {
  if (!id || ![1, 10].includes(n)) return null;
  const pool = gachaPool(), feat = banner === 'weekly' ? featured(now) : null, have = new Set(owned), c = counters(history), res = [];
  let dup = 0, best = 0;
  for (let i = 0; i < n; i++) {
    const r = rng(hash(id + ':' + i)), minRank = n === 10 && i === n - 1 && best < 1 ? 1 : 0;
    let tier = rollRarity(r, c, { minRank }), item = null;
    if (feat && feat.tier === tier && r() < 0.5) item = feat;
    while (!item) {
      const cand = pool.filter(x => x.tier === tier).sort((a, b) => (a.id < b.id ? -1 : 1));
      if (cand.length) item = cand[Math.floor(r() * cand.length)]; else tier = ORDER[Math.max(0, ORDER.indexOf(tier) - 1)];
    }
    res.push(item.id); const rk = rankOf(item.tier); best = Math.max(best, rk);
    c.epic = rk >= 2 ? 0 : c.epic + 1; c.legend = rk >= 3 ? 0 : c.legend + 1; c.mythic = rk >= 4 ? 0 : c.mythic + 1; c.total++;
    if (have.has(item.id)) dup += SHARDS_GAIN[item.tier] || 0; else have.add(item.id);
  }
  return { id: 'g:' + id, k: 'g', ts: now, banner, n, cost: Math.max(0, cost | 0), res, dup, free: free ? 1 : 0, d: dayKey(now) };
}
// Objets réellement nouveaux d'un tirage (à offrir), dans l'ordre, sans doublon.
export function newItems(rec, owned = new Set()) { const seen = new Set(owned), out = []; for (const id of rec.res || []) if (!seen.has(id)) { seen.add(id); out.push(id); } return out; }
// Tirage gratuit du jour : pas déjà pris aujourd'hui, et au moins FREE_MIN_ANSWERS QCM répondus aujourd'hui.
export function freeReady(history, answeredToday, now = Date.now()) {
  const d = dayKey(now); if (pulls(history).some(p => p.free && p.d === d)) return { ok: false, why: 'taken' };
  return answeredToday >= FREE_MIN_ANSWERS ? { ok: true } : { ok: false, why: 'answers', missing: FREE_MIN_ANSWERS - answeredToday };
}
// Échange d'éclats contre un objet précis (jamais un objet d'événement, jamais un objet déjà possédé).
export function planRedeem({ item, history = [], owned = new Set(), now = Date.now() }) {
  const it = find(item); if (!it || it.src === 'event') return { ok: false, why: 'unknown' };
  if (owned.has(it.id)) return { ok: false, why: 'owned' };
  const cost = SHARDS_COST[it.tier] || 0; if (shards(history) < cost) return { ok: false, why: 'shards', missing: cost - shards(history) };
  return { ok: true, rec: { id: 'r:' + it.id, k: 'r', ts: now, item: it.id, cost } };
}
// Pour l'interface : combien de tirages avant chaque garantie.
export function untilPity(list) { const c = counters(list); return { epic: Math.max(1, PITY.epic - c.epic), legend: Math.max(1, PITY.legend - c.legend), mythic: Math.max(1, PITY.mythic - c.mythic), c }; }
export const newPullId = (now = Date.now(), r = Math.random) => 'p' + now.toString(36) + Math.floor(r() * 46656).toString(36).padStart(3, '0');
export const pullPurchaseId = id => 'pull-' + String(id).replace(/[^a-z0-9]/g, '').slice(0, 16).padEnd(4, '0');

/* ---------- boutique du jour : 6 objets en promotion, les mêmes pour tout le monde, renouvelés à minuit ---------- */
export const DEAL = { n: 6, off: { common: 0.3, rare: 0.3, epic: 0.2 } };
export function dailyDeals(now = Date.now()) {
  const pool = ITEMS.filter(x => x.src === 'shop' && x.price > 0 && DEAL.off[x.tier]).sort((a, b) => (a.id < b.id ? -1 : 1)), r = rng(hash('deal:' + dayKey(now)));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const out = [], kinds = {};
  for (const x of pool) { if (out.length >= DEAL.n) break; if ((kinds[x.kind] || 0) >= 2) continue; kinds[x.kind] = (kinds[x.kind] || 0) + 1; out.push(x); } // au plus 2 par type : de la variété
  return out.map(x => ({ id: x.id, was: x.price, price: Math.max(5, Math.round(x.price * (1 - DEAL.off[x.tier]) / 5) * 5) }));
}
export const msToMidnight = (now = Date.now()) => { const d = new Date(now); d.setHours(24, 0, 0, 0); return d.getTime() - now; };
