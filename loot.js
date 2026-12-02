// Coffres à récompense variable, gels de série et boss de chapitre. Tout est pur et testé : l'interface et le stockage sont dans app.js.
// Principes (pour que l'envie de revenir serve vraiment à réviser) :
//  - un coffre ne se gagne qu'en travaillant (au moins 5 QCM dans la séance), au plus 3 par jour ;
//  - le contenu est tiré une fois pour toutes avec un tirage « gradué » : le même coffre donne toujours la même chose (pas de relance) ;
//  - une garantie évite la frustration : un coffre argent au moins tous les 5 coffres, un coffre or au moins tous les 16 ;
//  - les gels protègent une série, ils ne se paient jamais en argent réel et ne s'accumulent pas sans fin à l'achat (3 en réserve au plus).
import { ACCESSORIES } from './themes.js';

/* ---------- dates et tirage ---------- */
// Les jours sont des entiers AAAAMMJJ, comme partout dans l'app (stats.js).
export const dayKey = t => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const parts = k => [Math.floor(k / 10000), Math.floor(k / 100) % 100, k % 100];
export const addDays = (key, n) => { const [y, m, d] = parts(key); return dayKey(new Date(y, m - 1, d + n, 12).getTime()); };
const daysBetween = (a, b) => { const p = k => { const [y, m, d] = parts(k); return Date.UTC(y, m - 1, d); }; return Math.round((p(b) - p(a)) / 864e5); };
export const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export const rng = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const between = (r, a, b) => a + Math.floor(r() * (b - a + 1));

/* ---------- coffres ---------- */
export const TIERS = ['bronze', 'silver', 'gold'];
export const TIER_NAME = { bronze: 'Coffre bronze', silver: 'Coffre argent', gold: 'Coffre or' };
export const CHEST_MIN = 5, DAILY_CAP = 3, PITY_SILVER = 4, PITY_GOLD = 15;
const COINS = { bronze: [10, 25], silver: [30, 70], gold: [100, 200] }, FREEZE_P = { bronze: 0.08, silver: 0.25, gold: 0.45 }, ITEM_P = 0.35;
const rank = t => TIERS.indexOf(t);

// Poids de tirage : un bon travail (qualité ≥ 90 % sur 10 QCM ou plus) déplace un peu la chance vers l'argent et l'or.
export function odds(quality, n) {
  let w = { bronze: 72, silver: 22, gold: 6 };
  if (quality >= 0.9 && n >= 10) w = { bronze: 61, silver: 30, gold: 9 };
  else if (quality < 0.4) w = { bronze: 80, silver: 18, gold: 2 };
  return w;
}
// Combien de coffres depuis le dernier coffre (≥ tier), pour les garanties.
export function since(history, tier) { const cs = chests(history).sort((a, b) => a.ts - b.ts); let n = 0; for (let i = cs.length - 1; i >= 0; i--) { if (rank(cs[i].tier) >= rank(tier)) break; n++; } return n; }
export const chests = list => (list || []).filter(c => c && c.k === 'c');
export function rollTier(r, { quality = 0.5, n = 10, history = [], minTier = 'bronze' } = {}) {
  let t;
  if (since(history, 'gold') >= PITY_GOLD) t = 'gold';
  else if (since(history, 'silver') >= PITY_SILVER) { const w = odds(quality, n), x = r() * (w.silver + w.gold); t = x < w.gold ? 'gold' : 'silver'; }
  else { const w = odds(quality, n), x = r() * (w.bronze + w.silver + w.gold); t = x < w.bronze ? 'bronze' : x < w.bronze + w.silver ? 'silver' : 'gold'; }
  return rank(t) >= rank(minTier) ? t : minTier;
}
// Un coffre pour une séance terminée. Renvoie le coffre existant (même séance), un nouveau, ou null (trop court, plafond du jour atteint).
// opts : { src: 'session' | 'boss', minTier, bypassCap }
export function planChest({ sid, quality, n, history = [], now = Date.now(), src = 'session', minTier = 'bronze', bypassCap = false }) {
  const id = 'c:' + sid, old = chests(history).find(c => c.id === id); if (old) return old;
  if (src === 'session' && n < CHEST_MIN) return null;
  if (!bypassCap && chests(history).filter(c => dayKey(c.ts) === dayKey(now)).length >= DAILY_CAP) return null;
  const r = rng(hash(id)), tier = rollTier(r, { quality, n, history, minTier });
  return { id, k: 'c', ts: now, tier, src, open: 0 };
}
// Contenu du coffre au moment de l'ouverture (tiré avec l'identifiant du coffre : toujours identique). owned : accessoires déjà possédés.
export function openLoot(chest, owned = new Set()) {
  const r = rng(hash('loot:' + chest.id)), [a, b] = COINS[chest.tier] || COINS.bronze;
  const out = { coins: between(r, a, b), freeze: r() < FREEZE_P[chest.tier] ? 1 : 0, item: null };
  const roll = r();
  if (chest.tier === 'gold' && roll < ITEM_P) {
    const free = ACCESSORIES.filter(x => x.tier !== 'legend' && !owned.has(x.id));
    if (free.length) out.item = free[Math.floor(r() * free.length)].id; else out.coins += 50;
  }
  return out;
}
// Pièces apportées par les coffres ouverts, au format des quêtes (compté dans le solde de la boutique).
export const coinRecords = list => chests(list).filter(c => c.open && c.got).map(c => ({ id: c.id, reward: Math.max(0, c.got.coins | 0) }));
export const unopened = list => chests(list).filter(c => !c.open).sort((a, b) => a.ts - b.ts);

/* ---------- gels de série ---------- */
export const MILESTONES = [[7, 1], [14, 1], [30, 1], [60, 2], [100, 2]]; // série record atteinte -> gels offerts (une fois chacun)
export const milestoneFreezes = best => MILESTONES.reduce((t, [d, n]) => t + (best >= d ? n : 0), 0);
export const usedFreezes = list => (list || []).filter(x => x && x.k === 'u');
export function freezeInventory({ chests: list = [], best = 0, bought = 0 }) {
  const won = chests(list).filter(c => c.open && c.got).reduce((t, c) => t + (c.got.freeze | 0), 0);
  return Math.max(0, won + milestoneFreezes(best) + bought - usedFreezes(list).length);
}
export const FREEZE_MAX_STOCK = 3, FREEZE_PRICE = 150;
// Longueur de la série qui se termine à la date `end` (jours consécutifs présents dans `days`).
export function streakAt(days, end) { let n = 0, k = end; while (days.has(k)) { n++; k = addDays(k, -1); } return n; }
// Dernier jour couvert (actif ou gelé) avant aujourd'hui, ou aujourd'hui s'il est actif.
function lastCovered(days, today) { if (days.has(today)) return today; let k = addDays(today, -1); for (let i = 0; i < 400; i++, k = addDays(k, -1)) if (days.has(k)) return k; return null; }
// Série en danger : dernier jour actif = hier, rien aujourd'hui, série d'au moins 3 jours.
export function streakRisk(days, today) {
  if (days.has(today)) return null; const y = addDays(today, -1); if (!days.has(y)) return null;
  const n = streakAt(days, y); return n >= 3 ? { n } : null;
}
// Jours manqués à couvrir : le plan ne s'applique que si la série valait au moins 3 jours, et au plus 2 jours d'absence d'affilée.
export function planFreeze({ days, inventory, today }) {
  if (inventory < 1) return null; const L = lastCovered(days, today); if (!L || L === today) return null;
  const gap = daysBetween(L, today) - 1; if (gap < 1 || gap > 2 || gap > inventory) return null;
  if (streakAt(days, L) < 3) return null;
  return { use: Array.from({ length: gap }, (_, i) => addDays(L, i + 1)), saved: streakAt(days, L) };
}

/* ---------- fusion (sauvegarde, synchro) ---------- */
// Par identifiant. Coffre : la version ouverte gagne (la plus ancienne ouverture) ; boss : première victoire, plus de victoires, meilleur score.
// Types d'enregistrements : c coffre, u gel utilisé, b boss, g tirage du gacha, r rachat contre des éclats, e étape d'événement réclamée.
export const KINDS = ['c', 'u', 'b', 'g', 'r', 'e'];
export function mergeChests(a, b) {
  const m = new Map();
  for (const x of [...(a || []), ...(b || [])]) {
    if (!x || typeof x.id !== 'string' || !KINDS.includes(x.k)) continue;
    const o = m.get(x.id); if (!o) { m.set(x.id, x); continue; }
    if (x.k === 'c') { const w = o.open && x.open ? (o.open <= x.open ? o : x) : (o.open ? o : x.open ? x : o); m.set(x.id, { ...w, ts: Math.min(o.ts || 0, x.ts || 0) || w.ts }); }
    else if (x.k === 'b') m.set(x.id, { ...o, ts: Math.min(o.ts || 0, x.ts || 0) || o.ts, n: Math.max(o.n || 0, x.n || 0), h: Math.max(o.h || 0, x.h || 0) });
    else m.set(x.id, o.ts <= x.ts ? o : x);
  }
  return [...m.values()].sort((x, y) => (x.ts || 0) - (y.ts || 0));
}
export const validChests = l => Array.isArray(l) && l.every(x => x && typeof x.id === 'string' && KINDS.includes(x.k));

/* ---------- boss de chapitre ---------- */
export const BOSS = { n: 10, hp: 7, hearts: 3, maxRequeue: 1 };
export const bossRecords = list => (list || []).filter(x => x && x.k === 'b');
export const bossWins = (list, ch) => (bossRecords(list).find(x => x.id === 'b:' + ch) || {}).n || 0;
export function recordBossWin(list, ch, hearts, now = Date.now()) {
  const o = bossRecords(list).find(x => x.id === 'b:' + ch);
  return mergeChests([], [...(list || []).filter(x => !(x && x.id === 'b:' + ch)), o ? { ...o, n: (o.n || 0) + 1, h: Math.max(o.h || 0, hearts) } : { id: 'b:' + ch, k: 'b', ch, ts: now, n: 1, h: hearts }]);
}
// 10 QCM du chapitre, du plus facile au plus dur : 4 de chauffe, 4 plus durs, 2 « finaux » (les plus fragiles pour toi).
// stats : Map id -> { last }. Un QCM jamais vu compte comme moyennement difficile.
export function pickBoss(items, stats, r = Math.random) {
  if (items.length < BOSS.n) return [];
  const diff = it => { const s = stats.get(it.id); return s ? 1 - Math.max(0, Math.min(1, s.last)) : 0.5; };
  const sorted = items.map(it => ({ it, d: diff(it) + r() * 0.05 })).sort((a, b) => a.d - b.d);
  const pickAt = (from, to, k) => { const pool = sorted.slice(from, to).map(x => x.it); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; } return pool.slice(0, k); };
  const n = sorted.length, a = Math.floor(n * 0.4), b = Math.floor(n * 0.8);
  const out = [...pickAt(0, Math.max(a, 4), 4), ...pickAt(Math.max(a, 4), Math.max(b, 8), 4), ...pickAt(Math.max(b, 8), n, 2)];
  const seen = new Set(out.map(x => x.id)); // complète si une tranche était trop courte
  for (const x of sorted) { if (out.length >= BOSS.n) break; if (!seen.has(x.it.id)) { seen.add(x.it.id); out.push(x.it); } }
  return out.slice(0, BOSS.n);
}
export const bossInit = ch => ({ ch, hp: BOSS.hp, hpMax: BOSS.hp, hearts: BOSS.hearts, heartsMax: BOSS.hearts, requeued: [], over: null, dealt: 0 });
export const bossPhase = (i, n = BOSS.n) => (i < Math.round(n * 0.4) ? 1 : i < Math.round(n * 0.8) ? 2 : 3);
// Une réponse terminée : parfait = 1 PV, partiel (≥ 0,5) = ½ PV, raté = un cœur perdu et la question revient une fois.
export function bossApply(b, score, itemId) {
  if (b.over) return { dmg: 0, lost: false, requeue: false, kind: 'over' };
  let dmg = 0, lost = false, requeue = false, kind;
  if (score === 1) { dmg = 1; kind = 'hit'; } else if (score >= 0.5) { dmg = 0.5; kind = 'graze'; } else { lost = true; kind = 'miss'; b.hearts--; if (!b.requeued.includes(itemId) && b.requeued.length < 6) { b.requeued.push(itemId); requeue = true; } }
  b.hp = Math.max(0, b.hp - dmg); b.dealt += dmg;
  if (b.hp <= 0) b.over = 'win'; else if (b.hearts <= 0) b.over = 'lose';
  return { dmg, lost, requeue, kind };
}
// Plus de questions mais le boss tient encore : défaite.
export function bossExhausted(b) { if (!b.over) b.over = b.hp <= 0 ? 'win' : 'lose'; return b.over; }

/* ---------- dessins ---------- */
const CH_COL = { bronze: ['#B7794A', '#8A5632', '#E3A672'], silver: ['#C5CDD6', '#8E98A5', '#EEF2F6'], gold: ['#F2C94C', '#B8891A', '#FFE9A0'] };
export function chestSVG(tier = 'bronze', size = 120, open = false) {
  const [a, b, c] = CH_COL[tier] || CH_COL.bronze;
  return `<svg class="chestsvg ${open ? 'open' : ''}" width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="108" rx="42" ry="7" fill="rgba(0,0,0,.22)"/>
    <g class="cbody"><rect x="20" y="58" width="80" height="44" rx="7" fill="${a}" stroke="${b}" stroke-width="3"/><rect x="20" y="72" width="80" height="6" fill="${b}" opacity=".55"/><rect x="54" y="66" width="12" height="16" rx="3" fill="${c}" stroke="${b}" stroke-width="2"/></g>
    <g class="clid"><path d="M18 60 V50 a42 30 0 0 1 84 0 V60 z" fill="${a}" stroke="${b}" stroke-width="3"/><path d="M18 56 H102" stroke="${b}" stroke-width="3" opacity=".6"/><path d="M34 42 q26 -18 52 0" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/></g></svg>`;
}
// Barre du combat : phase, cœurs et points de vie du boss.
export function bossHUD(b, i, n, ic) {
  const ph = bossPhase(Math.min(i, BOSS.n - 1)), p = Math.max(0, b.hp / b.hpMax);
  return `<span class="bosshud" role="status" aria-label="Boss : ${b.hp} points de vie sur ${b.hpMax}, ${b.hearts} cœur${b.hearts > 1 ? 's' : ''}"><span class="bosshp"><i style="--p:${p.toFixed(3)}"></i><b class="num">${b.hp % 1 ? b.hp.toFixed(1) : b.hp}</b></span><span class="bosshearts">${Array.from({ length: b.heartsMax }, (_, k) => `<span class="${k < b.hearts ? 'on' : ''}">${ic('heart', { size: 18 })}</span>`).join('')}</span><small class="bossph">Phase ${ph}${ph === 3 ? ' · rage' : ''}</small></span>`;
}
