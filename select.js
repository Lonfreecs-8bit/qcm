// Construction des séances (fonctions pures, testables).
export const EXAM_BLOCKS = { mi: 8, ms: 6, plexus: 2, sens: 4, parois: 3, cardio: 3, sn: 3, dig: 3, rachis: 2, uro: 1, intro: 1 }; // = 36

export const scorable = it => Array.isArray(it.key) && !(it.flags || []).includes('image'); // les QCM sur schéma sont exclus (images absentes de la base)

// stats : Map id -> { n, last, lastTs, box, due }
export const examTotal = (blocks = EXAM_BLOCKS) => Object.values(blocks).reduce((a, b) => a + b, 0);

// blocks : répartition par bloc { clé: nombre } ; par défaut EXAM_BLOCKS, ou celle fournie par la base (champ "exam").
export function pickExam(items, stats, rnd = Math.random, blocks = EXAM_BLOCKS) {
  const pool = items.filter(it => scorable(it) && it.src !== 'tutanat'); // les QCM de fin de chapitre du TutAnat ne sont pas des sujets de concours
  const byBlk = {};
  pool.forEach(it => (byBlk[it.blk] ||= []).push(it));
  const rank = it => { const s = stats.get(it.id); return (s ? 1 : 0) + rnd() * 0.5 + (s ? (s.lastTs || 0) / 1e15 : 0); };
  const chosen = [], used = new Set();
  for (const [b, n] of Object.entries(blocks)) {
    (byBlk[b] || []).slice().sort((a, c) => rank(a) - rank(c)).slice(0, n).forEach(it => { chosen.push(it); used.add(it.id); });
  }
  const total = examTotal(blocks);
  if (chosen.length < total) {
    pool.filter(it => !used.has(it.id)).sort((a, c) => rank(a) - rank(c)).slice(0, total - chosen.length).forEach(it => chosen.push(it));
  }
  return shuffle(chosen, rnd);
}

export function shuffle(a, rnd = Math.random) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function todayPlan(items, stats, daysLeft, now = Date.now()) {
  const pool = items.filter(scorable);
  const due = pool.filter(it => { const s = stats.get(it.id); return s && s.due <= now; });
  const unseen = pool.filter(it => !stats.has(it.id));
  const horizon = Math.max(1, daysLeft - 3);
  const newQuota = Math.min(unseen.length, Math.max(5, Math.min(40, Math.ceil(unseen.length / horizon))));
  return { due, unseen, newQuota };
}

// prefer : identifiants à servir en premier parmi les nouveaux QCM (chapitres du planning du jour, puis des jours suivants).
export function buildDaily(plan, rnd = Math.random, prefer = null) {
  const due = shuffle(plan.due, rnd).slice(0, 40);
  let fresh;
  if (prefer && prefer.length) { const rank = new Map(prefer.map((id, i) => [id, i])); const a = shuffle(plan.unseen, rnd); fresh = a.filter(it => rank.has(it.id)).sort((x, y) => rank.get(x.id) - rank.get(y.id)).concat(a.filter(it => !rank.has(it.id))).slice(0, plan.newQuota); }
  else fresh = shuffle(plan.unseen, rnd).slice(0, plan.newQuota);
  return shuffle(due.concat(fresh), rnd);
}

// Proportions de l'examen ramenées à n QCM (plus forts restes), pour une course rapide.
export function scaleBlocks(blocks = EXAM_BLOCKS, n = 10) {
  const tot = examTotal(blocks) || 1, rows = Object.entries(blocks).map(([b, k]) => { const x = k * n / tot; return { b, k: Math.floor(x), r: x - Math.floor(x) }; });
  let left = n - rows.reduce((t, x) => t + x.k, 0);
  rows.slice().sort((a, c) => c.r - a.r).forEach(x => { if (left > 0) { x.k++; left--; } });
  return Object.fromEntries(rows.filter(x => x.k > 0).map(x => [x.b, x.k]));
}
export const pickQuick = (items, stats, n = 10, rnd = Math.random, blocks = EXAM_BLOCKS) => pickExam(items, stats, rnd, scaleBlocks(blocks, n));

// f.blk / f.ch : 'all' ou 0 (tout), une valeur, ou un tableau de valeurs (vide = tout).
const asSet = (v, none) => (Array.isArray(v) ? (v.length ? new Set(v) : null) : v && v !== none ? new Set([v]) : null);
export function filterItems(items, f, stats) {
  const blks = asSet(f.blk, 'all'), chs = asSet(f.ch, 0);
  return items.filter(it => {
    if (!scorable(it)) return false;
    if (blks && !blks.has(it.blk)) return false;
    if (chs && (!it.tut || !chs.has(it.tut.ch))) return false;
    if (f.src && f.src !== 'all' && it.src !== f.src) return false;
    if (f.unseen && stats.has(it.id)) return false;
    if (f.weak) { const s = stats.get(it.id); if (!s || s.last >= 1) return false; }
    return true;
  });
}
