// Combos de réponses parfaites : logique pure (testée dans tests/combo.test.js). L'affichage et les sons sont dans comboui.js.
//
// Principes retenus (motivation sans manipulation) :
//  - Objectif proche et visible : des paliers fixes (3, 5, 10, 20, 35, 50) et une jauge vers le suivant (effet de gradient d'objectif).
//  - Retour immédiat et riche : chaque réponse parfaite fait monter une note de la gamme japonaise ; la hauteur raconte la progression.
//  - Célébration à rythme variable : l'éclat « fortune » (pétales dorés) arrive de façon imprévisible, au plus tous les 3 coups et au plus tous les 9 ;
//    il est purement décoratif : aucune pièce, aucun XP, rien qui se paie ou qui s'achète.
//  - Erreur sans punition : une réponse partielle laisse la chaîne telle quelle ; une erreur totale consomme d'abord la « garde » (1 au plus, gagnée aux paliers) ;
//    la fin d'une chaîne est annoncée avec douceur (son bas et court, rappel du record), jamais de blâme.
//  - Aucun combo à l'examen blanc (pas de correction pendant l'épreuve) ; réglable ou coupable à tout moment (Réglages).
export const TIERS = [
  { n: 3, k: '良', ro: 'Ryō', fr: 'Bien' }, { n: 5, k: '優', ro: 'Yū', fr: 'Très bien' }, { n: 10, k: '秀', ro: 'Shū', fr: 'Excellent' },
  { n: 20, k: '極', ro: 'Kiwami', fr: 'Maîtrise' }, { n: 35, k: '神', ro: 'Kami', fr: 'Sublime' }, { n: 50, k: '天', ro: 'Ten', fr: 'Légendaire' },
];
export const IDLE_RESET_MS = 30 * 60000; // une pause de plus de 30 min repart d'une chaîne neuve (nouvelle séance)
export const FORTUNE = { min: 3, max: 9, p: 0.12 }; // jamais deux fortunes à moins de 3 coups ; toujours une au bout de 9 coups sans fortune
export const SCALES = { hirajoshi: [0, 2, 3, 7, 8], in: [0, 1, 5, 7, 8], yo: [0, 2, 5, 7, 9] };
const BASE_HZ = 293.66; // ré, le centre des gammes ci-dessus
const BEYOND = 25;       // au-delà de 50 : un palier « Ten » tous les 25

export const initial = () => ({ n: 0, best: 0, shield: 0, since: 0, lastTs: 0 });
export const clean = o => ({ n: Number.isInteger(o && o.n) && o.n >= 0 ? Math.min(o.n, 9999) : 0, best: Number.isInteger(o && o.best) && o.best >= 0 ? Math.min(o.best, 9999) : 0, shield: o && o.shield === 1 ? 1 : 0, since: Number.isInteger(o && o.since) && o.since >= 0 ? Math.min(o.since, 99) : 0, lastTs: Number.isFinite(o && o.lastTs) ? o.lastTs : 0 });

// Palier atteint pile à n (ou null), palier courant et suivant.
export function tierAt(n) {
  const t = TIERS.find(x => x.n === n); if (t) return t;
  const top = TIERS[TIERS.length - 1]; return n > top.n && (n - top.n) % BEYOND === 0 ? top : null;
}
export function tierOf(n) { let cur = null; for (const t of TIERS) if (n >= t.n) cur = t; return cur; }
export function nextTier(n) {
  const nx = TIERS.find(t => t.n > n); if (nx) return { ...nx };
  const top = TIERS[TIERS.length - 1]; return { ...top, n: top.n + (Math.floor((n - top.n) / BEYOND) + 1) * BEYOND };
}
export function gauge(n) {
  const nx = nextTier(n), prev = n >= TIERS[TIERS.length - 1].n ? nx.n - BEYOND : (TIERS.filter(t => t.n <= n).pop() || { n: 0 }).n;
  return { next: nx, toNext: nx.n - n, frac: Math.max(0, Math.min(1, (n - prev) / (nx.n - prev))) };
}

// Fait avancer la chaîne d'une réponse. rng : () => [0,1[ (injecté pour les tests). Renvoie { st, ev }.
export function step(stIn, score, now, rng = Math.random) {
  let st = clean(stIn);
  if (st.lastTs && now - st.lastTs > IDLE_RESET_MS) st = { ...initial(), best: st.best };
  const s = Number.isFinite(score) ? score : 0, ev = { type: 'none', n: st.n, tier: null, shield: false, fortune: false, lost: 0, record: false };
  st.lastTs = now;
  if (s >= 1) {
    st.n += 1; st.since += 1; ev.type = 'up'; ev.n = st.n; ev.tier = tierAt(st.n);
    if (st.n > st.best) { st.best = st.n; ev.record = st.n >= 5; }
    if (ev.tier && st.shield < 1) { st.shield = 1; ev.shield = true; }
    const due = st.since >= FORTUNE.max || (st.since >= FORTUNE.min && rng() < FORTUNE.p);
    if (st.n >= 2 && (ev.tier || due)) { ev.fortune = !!ev.tier || due; st.since = 0; }
  } else if (s > 0) { ev.type = 'hold'; }
  else if (st.shield > 0 && st.n > 0) { st.shield = 0; ev.type = 'shield'; }
  else { if (st.n >= 3) { ev.type = 'break'; ev.lost = st.n; } st.n = 0; st.since = 0; ev.n = 0; }
  return { st, ev };
}

// Plan sonore (sans Web Audio : testable). Chaque note : { f: Hz, t: décalage en s, k: 'pluck'|'taiko'|'chime', g: gain relatif }.
export const freqOf = (deg, oct, scale = 'hirajoshi') => { const sc = SCALES[scale] || SCALES.hirajoshi; return +(BASE_HZ * 2 ** ((sc[((deg % 5) + 5) % 5] + 12 * oct) / 12)).toFixed(2); };
export function pitchFor(n, scale = 'hirajoshi') { const i = Math.max(0, n - 1), deg = i % 5, oct = Math.min(1, Math.floor(i / 5)); return freqOf(deg, oct, scale); } // monte sur deux octaves de cinq notes puis reste dans la haute (jamais strident : 293 à 988 Hz)
export function soundPlan(ev, scale = 'hirajoshi') {
  const n = ev.n, plan = [];
  if (ev.type === 'up') {
    plan.push({ f: pitchFor(n, scale), t: 0, k: 'pluck', g: 1 });
    if (ev.tier) {
      const idx = TIERS.findIndex(t => t.n === ev.tier.n), strength = Math.min(5, idx + 1);
      plan.push({ f: 0, t: 0, k: 'taiko', g: 0.5 + 0.1 * strength });
      for (let i = 0; i < Math.min(5, 2 + strength); i++) plan.push({ f: freqOf(i, 1, scale), t: 0.12 + i * 0.075, k: 'pluck', g: 0.8 });
      plan.push({ f: freqOf(0, 2, scale), t: 0.12 + Math.min(5, 2 + strength) * 0.075, k: 'chime', g: 0.7 });
    } else if (ev.fortune) { plan.push({ f: freqOf(4, 1, scale), t: 0.09, k: 'chime', g: 0.6 }, { f: freqOf(2, 2, scale), t: 0.2, k: 'chime', g: 0.45 }); }
    if (ev.shield) plan.push({ f: freqOf(3, 1, scale), t: 0.5, k: 'chime', g: 0.5 });
  } else if (ev.type === 'shield') { plan.push({ f: freqOf(3, 1, scale), t: 0, k: 'chime', g: 0.5 }); }
  else if (ev.type === 'break') { plan.push({ f: freqOf(3, 0, scale), t: 0, k: 'pluck', g: 0.45 }, { f: freqOf(0, 0, scale), t: 0.16, k: 'pluck', g: 0.4 }); }
  return plan;
}

// Plus longue suite de réponses parfaites dans une liste de notes (bilan d'une séance).
export function longestRun(scores) { let best = 0, cur = 0; for (const s of scores || []) { if (s >= 1) { cur++; if (cur > best) best = cur; } else cur = 0; } return best; }
