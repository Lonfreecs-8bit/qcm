// Combo d'enchaînement « série parfaite » : logique PURE (aucun DOM, aucun son, aucune horloge, AUCUN hasard).
// Principes (science de l'apprentissage et du renforcement, version éthique) :
//  - le combo ne dépend QUE des bonnes réponses consécutives : jamais de chance cachée, jamais d'effet sur le score, l'XP, la répétition espacée ni le gacha ;
//  - paliers rapprochés (3, 5, 8, 12, 20, 30, 50) : un objectif toujours proche (effet de gradient de but) ;
//  - à la rupture : aucun reproche. Le combo perdu devient un « record à battre » ; un filet de sécurité (option) absorbe UNE erreur par série ;
//  - limite douce de session : un message bienveillant après 45 min, jamais bloquant.
export const TIERS = [
  { min: 3, mult: 2, kanji: '連', romaji: 'ren', label: 'Enchaînement' },
  { min: 5, mult: 3, kanji: '二連', romaji: 'niren', label: 'Double série' },
  { min: 8, mult: 4, kanji: '三連', romaji: 'sanren', label: 'Triple série' },
  { min: 12, mult: 5, kanji: '絶好', romaji: 'zekkō', label: 'Excellent' },
  { min: 20, mult: 6, kanji: '完璧', romaji: 'kanpeki', label: 'Parfait', fanfare: true },
  { min: 30, mult: 7, kanji: '極', romaji: 'kiwami', label: 'Maîtrise' },
  { min: 50, mult: 8, kanji: '神', romaji: 'kami', label: 'Divin', fanfare: true },
];
export const SOFT_LIMIT_MIN = 45, IDLE_MS = 5 * 60000, VERSION = 1; // la limite compte le temps d'étude ACTIF : un silence de plus de 5 min n'est pas compté
export const SOUND_LEVEL = [0, 1, 2, 3, 4, 4, 4]; // palier (index) → niveau sonore 1 à 5 ; 0 = simple « tic » avant le premier palier

// Temps actif : on ajoute l'écart depuis la réponse précédente, plafonné à 5 minutes.
const tick = (s, now) => { const t = int(now); const gap = s.last === null || s.last === undefined ? 0 : Math.min(Math.max(0, t - s.last), IDLE_MS); return { last: t, active: (s.active || 0) + gap }; };
// Palier atteint pour une série n : index dans TIERS, ou -1.
export const tierOf = n => { let t = -1; for (let i = 0; i < TIERS.length; i++) if (n >= TIERS[i].min) t = i; return t; };
export const nextTier = n => TIERS.find(t => t.min > n) || null;
export const levelOf = n => { const t = tierOf(n); return t < 0 ? 0 : SOUND_LEVEL[t] + 1; };
const int = (x, d = 0) => { const n = Math.floor(+x); return Number.isFinite(n) && n >= 0 ? Math.min(n, 1e15) : d; }; // 1e15 : assez pour un horodatage en ms

export function create({ best = 0, now = null, shieldOn = true } = {}) {
  return { v: VERSION, streak: 0, best: int(best), last: Number.isFinite(+now) && now !== null ? int(now) : null, active: 0, shieldOn: !!shieldOn, shield: !!shieldOn, lost: 0, limitShown: false, answers: 0 };
}
// Nouvelle série (début d'un QCM, d'un examen, d'une séance) : le filet est rechargé ; le chrono de séance continue.
export const startRun = (s, shieldOn = s.shieldOn) => ({ ...s, streak: 0, lost: 0, shieldOn: !!shieldOn, shield: !!shieldOn });
export const setShield = (s, on) => ({ ...s, shieldOn: !!on, shield: on ? s.shield || s.streak === 0 : false });

// Bonne réponse (score = 1). Renvoie { state, ev } ; ev décrit ce que l'interface doit montrer.
export function onCorrect(s, now = 0) {
  const prevTier = tierOf(s.streak), n = s.streak + 1, tier = tierOf(n), nb = n > s.best;
  const next = nextTier(n);
  const state = { ...s, streak: n, best: Math.max(s.best, n), lost: 0, answers: s.answers + 1, ...tick(s, now) };
  const tierUp = tier > prevTier && tier >= 0;
  return { state, ev: { type: 'step', streak: n, tier, tierUp, level: levelOf(n), mult: tier >= 0 ? TIERS[tier].mult : 1, newBest: nb && n >= 3, fanfare: tierUp && !!TIERS[tier].fanfare,
    toNext: next ? next.min - n : 0, nextAt: next ? next.min : null, best: state.best } };
}
// Réponse imparfaite (faute, oubli ou score partiel). Jamais punitif : le filet absorbe une erreur par série si la série vaut la peine d'être protégée (≥ 3).
export function onWrong(s, now = 0) {
  const base = { ...s, answers: s.answers + 1, ...tick(s, now) };
  if (s.streak >= 3 && s.shieldOn && s.shield) return { state: { ...base, shield: false }, ev: { type: 'shield', streak: s.streak, tier: tierOf(s.streak) } };
  if (s.streak < 1) return { state: { ...base, lost: 0 }, ev: { type: 'none', streak: 0 } };
  const lost = s.streak, nearMiss = lost >= 3;
  return { state: { ...base, streak: 0, lost }, ev: { type: nearMiss ? 'break' : 'reset', lost, record: Math.max(s.best, lost), isRecord: lost >= s.best, toBeat: Math.max(s.best, lost) + 1, tier: tierOf(lost) } };
}
export const minutes = s => (s.active || 0) / 60000;
// Limite douce : vrai UNE seule fois quand la séance dépasse 45 min ; l'appelant affiche le message puis appelle markLimit.
export const limitDue = s => !s.limitShown && minutes(s) >= SOFT_LIMIT_MIN;
export const markLimit = s => ({ ...s, limitShown: true });
export const LIMIT_MESSAGE = 'Ça fait 45 minutes que tu t\'entraînes : bravo. Une courte pause aide la mémoire à fixer ce que tu viens de voir. Reprends quand tu veux, rien n\'est perdu.';
// Persistance : seul le record est conservé.
export const serialize = s => ({ v: VERSION, best: int(s.best) });
export function restore(raw) { try { const r = typeof raw === 'string' ? JSON.parse(raw) : raw; return r && typeof r === 'object' ? int(r.best) : 0; } catch (e) { return 0; } }
// Texte accessible et lisible à voix haute pour un événement.
export function announce(ev) {
  if (!ev) return '';
  if (ev.type === 'step') return ev.tierUp ? `${TIERS[ev.tier].label}, série de ${ev.streak}` : ev.newBest ? `Nouveau record : ${ev.streak}` : `Série de ${ev.streak}`;
  if (ev.type === 'shield') return 'Filet de sécurité utilisé : ta série continue';
  if (ev.type === 'break') return ev.isRecord ? `Série terminée à ${ev.lost} : c'est ton record` : `Série terminée à ${ev.lost}. Record à battre : ${ev.record}`;
  return '';
}
