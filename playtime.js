// Temps de jeu : temps ACTIF passé dans l'app (au premier plan, avec une interaction dans les 90 dernières secondes).
// Stocké dans « kv » sous la clé « playtime » : une entrée par appareil et par jour (heure de l'appareil),
//   { d: identifiant d'appareil, k: AAAAMMJJ, ms, m: { mode: ms }, u: dernière mise à jour }
// Les jours d'avant la mesure sont estimés d'après la durée des réponses (appareil « est »). Règle de lecture : pour un jour donné,
// le temps mesuré (somme des appareils) remplace l'estimation dès qu'il existe : rien n'est jamais compté deux fois.
// Les fonctions du haut sont pures (testées) ; le minuteur est en bas.

export const IDLE_MS = 90000, TICK_MS = 15000, DAY_MS = 864e5, DAY_CAP = 16 * 3600000;
export const EST = 'est';
export const MODES = ['daily', 'train', 'exam', 'tf', 'learn', 'autre'];

export const dayKey = t => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const keyDate = k => new Date(Math.floor(k / 10000), Math.floor(k / 100) % 100 - 1, k % 100, 12);
const nextMidnight = t => { const d = new Date(t); d.setHours(24, 0, 0, 0); return d.getTime(); };
export const mondayKey = now => { const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dayKey(d.getTime()); };
export const monthKey = now => Math.floor(dayKey(now) / 100) * 100 + 1;

const validRec = r => r && typeof r.d === 'string' && r.d && Number.isInteger(r.k) && r.k >= 20200101 && r.k <= 21000101 && typeof r.ms === 'number' && r.ms >= 0 && r.ms <= DAY_MS;
export const clean = recs => (Array.isArray(recs) ? recs.filter(validRec) : []);

// Ajoute le temps actif [from, to[ au compte de l'appareil, en coupant à minuit. Renvoie une nouvelle liste.
export function addSpan(recs, dev, from, to, mode = 'autre', now = to) {
  const out = clean(recs).map(r => ({ ...r, m: { ...(r.m || {}) } })), md = MODES.includes(mode) ? mode : 'autre';
  let t = from;
  while (t < to) {
    const end = Math.min(to, nextMidnight(t)), ms = end - t, k = dayKey(t);
    let r = out.find(x => x.d === dev && x.k === k);
    if (!r) { r = { d: dev, k, ms: 0, m: {}, u: now }; out.push(r); }
    r.ms = Math.min(DAY_MS, r.ms + ms); r.m[md] = Math.min(DAY_MS, (r.m[md] || 0) + ms); r.u = now;
    t = end;
  }
  return out;
}

// Fusion de deux appareils (synchro, sauvegarde) : pour un même appareil et un même jour, la valeur la plus avancée gagne.
export function merge(a, b, resetTs = 0) {
  const m = new Map();
  for (const r of [...clean(a), ...clean(b)]) {
    if (resetTs && (r.u || 0) < resetTs) continue;
    const key = r.d + '|' + r.k, o = m.get(key);
    if (!o || r.ms > o.ms || (r.ms === o.ms && (r.u || 0) > (o.u || 0))) m.set(key, r);
  }
  return [...m.values()].sort((x, y) => x.k - y.k || (x.d < y.d ? -1 : x.d > y.d ? 1 : 0));
}

// Temps de chaque jour : Map AAAAMMJJ -> { ms, m, est }
export function byDay(recs) {
  const meas = new Map(), est = new Map();
  for (const r of clean(recs)) {
    const tgt = r.d === EST ? est : meas, o = tgt.get(r.k) || { ms: 0, m: {} };
    o.ms += r.ms; for (const [k, v] of Object.entries(r.m || {})) o.m[k] = (o.m[k] || 0) + v;
    tgt.set(r.k, o);
  }
  const out = new Map();
  for (const [k, o] of est) if (!meas.has(k) && o.ms > 0) out.set(k, { ms: Math.min(DAY_CAP, o.ms), m: o.m, est: true });
  for (const [k, o] of meas) if (o.ms > 0) out.set(k, { ms: Math.min(DAY_CAP, o.ms), m: o.m, est: false });
  return out;
}

// Aujourd'hui, semaine (depuis lundi), mois (calendaire), total, + quelques repères.
export function totals(recs, now = Date.now()) {
  const days = byDay(recs), td = dayKey(now), mon = mondayKey(now), mo = monthKey(now);
  const o = { today: 0, week: 0, month: 0, total: 0, days: 0, best: 0, bestDay: null, avg: 0, estimated: false, byMode: {} };
  for (const [k, d] of days) {
    if (k > td) continue;
    o.total += d.ms; o.days++; if (d.ms > o.best) { o.best = d.ms; o.bestDay = k; }
    if (k === td) o.today += d.ms;
    if (k >= mon) o.week += d.ms;
    if (k >= mo) o.month += d.ms;
    if (d.est) o.estimated = true;
    for (const [m, v] of Object.entries(d.m)) o.byMode[m] = (o.byMode[m] || 0) + v;
  }
  o.avg = o.days ? o.total / o.days : 0;
  return o;
}

// Barres : n derniers jours (n = 0 : tout, par semaine).
export function series(recs, n = 30, now = Date.now()) {
  const days = byDay(recs), out = [];
  if (n > 0) {
    const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n + 1);
    for (let i = 0; i < n; i++) { const k = dayKey(d.getTime()), x = days.get(k); out.push({ k, label: d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), ms: x ? x.ms : 0, est: !!(x && x.est) }); d.setDate(d.getDate() + 1); }
    return { step: 1, bars: out };
  }
  const keys = [...days.keys()].filter(k => k <= dayKey(now)); if (!keys.length) return { step: 7, bars: [] };
  const first = keyDate(Math.min(...keys)); first.setDate(first.getDate() - ((first.getDay() + 6) % 7));
  const end = new Date(now); end.setHours(12, 0, 0, 0);
  for (const w = new Date(first); w <= end && out.length < 260; w.setDate(w.getDate() + 7)) {
    let ms = 0, est = false; const c = new Date(w);
    for (let i = 0; i < 7; i++) { const x = days.get(dayKey(c.getTime())); if (x) { ms += x.ms; est = est || x.est; } c.setDate(c.getDate() + 1); }
    out.push({ k: dayKey(w.getTime()), label: w.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), ms, est });
  }
  return { step: 7, bars: out };
}

// Estimation des jours passés (avant le début de la mesure) : somme des durées de réponse, + 15 s par réponse (lecture de la correction).
export function estimate(attempts, beforeKey, now = Date.now()) {
  const m = new Map();
  for (const a of attempts || []) {
    if (!a || typeof a.ts !== 'number') continue;
    const k = dayKey(a.ts); if (k >= beforeKey) continue;
    const ms = (typeof a.ms === 'number' && a.ms > 0 && a.ms < 10 * 60000 ? a.ms : 30000) + 15000;
    const md = MODES.includes(a.mode) ? a.mode : a.mode === 'review' ? 'train' : 'autre', o = m.get(k) || { d: EST, k, ms: 0, m: {}, u: now };
    o.ms = Math.min(DAY_CAP, o.ms + ms); o.m[md] = (o.m[md] || 0) + ms; m.set(k, o);
  }
  return [...m.values()];
}

// Lignes à envoyer au serveur du groupe : celles qui ont changé depuis le dernier envoi (sent : { "appareil|jour": ms }).
export function toSend(recs, sent = {}) {
  return clean(recs).filter(r => (sent[r.d + '|' + r.k] ?? -1) !== Math.round(r.ms)).map(r => ({ d: r.d, k: r.k, ms: Math.round(r.ms) }));
}

// « 1 h 05 », « 12 min », « 0 min »
export function fmt(ms, short = false) {
  const m = Math.round((ms || 0) / 60000);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  if (h >= 100 || (short && h >= 10)) return `${h} h`;
  return r ? `${h} h ${String(r).padStart(2, '0')}` : `${h} h`;
}

/* ---------- minuteur (dans l'app) ---------- */
let C = null;
const P = { dev: null, lastAct: 0, prev: 0, timer: 0, recs: null, busy: null, on: false };
const visible = () => typeof document === 'undefined' || document.visibilityState !== 'hidden';
const act = () => { const now = Date.now(); if (now - P.lastAct > IDLE_MS) { flush(); P.prev = now; } P.lastAct = now; };

export async function init(ctx) {
  C = ctx;
  P.dev = await C.DB.kvGet('ptDevice');
  if (!P.dev) { const b = new Uint8Array(8); crypto.getRandomValues(b); P.dev = [...b].map(x => x.toString(36).padStart(2, '0')).join('').slice(0, 12); await C.DB.kvSet('ptDevice', P.dev); }
  P.recs = clean(await C.DB.kvGet('playtime'));
  // Première fois : on estime les jours passés d'après l'historique des réponses.
  if (!(await C.DB.kvGet('ptStart'))) {
    const today = dayKey(Date.now()); await C.DB.kvSet('ptStart', today);
    try { const est = estimate(await C.DB.getAll('attempts'), today); if (est.length) { P.recs = merge(P.recs, est); await C.DB.kvSet('playtime', P.recs); } } catch (e) { /* estimation facultative */ }
  }
  for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll']) addEventListener(ev, act, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => { if (visible()) { P.prev = Date.now(); } else flush(); });
  addEventListener('pagehide', () => { flush(); });
  P.on = true; P.lastAct = P.prev = Date.now();
  clearInterval(P.timer); P.timer = setInterval(() => { if (visible()) flush(); else P.prev = Date.now(); }, TICK_MS);
}

// Crédite le temps actif écoulé depuis le dernier passage (borné à la dernière interaction + 90 s).
export function flush() {
  if (!P.on) return Promise.resolve();
  const now = Date.now(), from = P.prev, to = Math.min(now, P.lastAct + IDLE_MS);
  P.prev = now;
  if (to - from < 1000) return Promise.resolve();
  const mode = (C.mode && C.mode()) || 'autre';
  P.recs = addSpan(P.recs, P.dev, from, Math.min(to, from + 5 * 60000), mode, now); // jamais plus de 5 min d'un coup (horloge déréglée, veille)
  return (P.busy = C.DB.kvSet('playtime', P.recs).catch(() => {}));
}

export const records = () => P.recs || [];
export const device = () => P.dev;
export const summary = (now = Date.now()) => totals(records(), now);
// Après une synchro ou une sauvegarde importée : relire la base.
export async function reload() { if (!C) return; P.recs = clean(await C.DB.kvGet('playtime')); }
// Remise à zéro de la progression.
export async function reset() { if (!C) return; P.recs = []; await C.DB.kvSet('playtime', []); await C.DB.kvSet('ptStart', dayKey(Date.now())); }
