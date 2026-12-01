// Récompenses : XP, niveaux, maîtrise par chapitre et badges. Fonctions pures, tout se recalcule à partir des réponses.
// Le serveur du mode en ligne applique exactement la même formule d'XP (voir qcm_group_stats dans supabase/schema.sql).
import { bestStreak, dnum } from './analytics.js';
import { propHistory, isBeaten } from './traps.js';

// XP d'une réponse : 10 × la note, + 5 pour un QCM parfait. 1 → 15, 0,5 → 5, 0,2 → 2, 0 → 0.
export const xpFor = score => (typeof score === 'number' ? Math.round(score * 10) + (score === 1 ? 5 : 0) : 0);
export const totalXp = attempts => attempts.reduce((t, a) => t + xpFor(a.score), 0);

// Niveau n atteint à 50·(n-1)·n XP : niveau 2 à 100 XP, niveau 3 à 300, niveau 4 à 600…
export const levelStart = n => 50 * (n - 1) * n;
const TITLES = ['Bizut', 'Carabin', 'Externe', 'Externe confirmé', 'Faisant fonction', 'Interne', 'Interne confirmé', 'Chef de clinique', 'Praticien', 'Agrégé', 'Professeur', 'Doyen'];
export const titleFor = n => TITLES[Math.min(TITLES.length, Math.ceil(n / 2)) - 1];
export function levelFor(xp) {
  xp = Math.max(0, xp | 0);
  let n = Math.floor((1 + Math.sqrt(1 + 0.08 * xp)) / 2); // racine de 50·n·(n-1) = xp
  while (levelStart(n + 1) <= xp) n++;
  while (n > 1 && levelStart(n) > xp) n--;
  const cur = levelStart(n), next = levelStart(n + 1);
  return { n, title: titleFor(n), xp, cur, next, into: xp - cur, need: next - xp, p: (xp - cur) / (next - cur) };
}

// Maîtrise : Bronze, Argent, Or selon la part des QCM vus et la moyenne de leur dernière note.
export const TIERS = { bronze: 'Bronze', argent: 'Argent', or: 'Or' };
export function masteryTier(seen, total, avg) {
  if (!total || !seen || avg == null) return null;
  const r = seen / total;
  if (r >= 1 && avg >= 0.85) return 'or';
  if (r >= 0.8 && avg >= 0.7) return 'argent';
  if (r >= 0.5 && avg >= 0.5) return 'bronze';
  return null;
}
const RANK = { bronze: 1, argent: 2, or: 3 };
export const tierAtLeast = (t, min) => (RANK[t] || 0) >= RANK[min];

// Progression par chapitre et par bloc. scorable : QCM notés. stats : Map id -> { last }.
// Renvoie { ch: { n: { total, seen, avg, tier, blk } }, blk: { b: { … } } } ; blk d'un chapitre = bloc le plus fréquent de ses QCM.
export function mastery(items, stats, scorable) {
  const mk = () => ({ total: 0, seen: 0, sum: 0, blks: {} });
  const ch = {}, blk = {};
  for (const it of items) {
    if (!scorable(it)) continue;
    const s = stats.get(it.id), c = it.tut && it.tut.ch;
    const targets = [blk[it.blk] ||= mk()];
    if (c) { const o = (ch[c] ||= mk()); o.blks[it.blk] = (o.blks[it.blk] || 0) + 1; targets.push(o); }
    for (const o of targets) { o.total++; if (s) { o.seen++; o.sum += s.last; } }
  }
  const fin = o => { const avg = o.seen ? o.sum / o.seen : null; return { total: o.total, seen: o.seen, avg, tier: masteryTier(o.seen, o.total, avg) }; };
  const out = { ch: {}, blk: {} };
  for (const [k, o] of Object.entries(ch)) out.ch[k] = { ...fin(o), blk: Object.entries(o.blks).sort((a, b) => b[1] - a[1])[0][0] };
  for (const [k, o] of Object.entries(blk)) out.blk[k] = fin(o);
  return out;
}

// Contexte des badges, construit à partir des données de l'app.
// attempts : réponses ; sessions : historique ; m : résultat de mastery() ; raceWins : nombre de courses gagnées.
export function badgeCtx({ attempts = [], sessions = [], m = { ch: {}, blk: {} }, raceWins = 0, streakNow = 0 }) {
  const exams = sessions.filter(s => s.mode === 'exam' && s.status === 'done');
  const chs = Object.values(m.ch), byBlk = {};
  for (const c of chs) (byBlk[c.blk] ||= []).push(c);
  return {
    answered: attempts.length,
    perfect: attempts.filter(a => a.score === 1).length,
    streak: Math.max(bestStreak(attempts), streakNow),
    exams: exams.length,
    bestExam: exams.reduce((b, s) => Math.max(b, s.max ? (s.score || 0) / s.max : 0), 0),
    bestExam25: exams.some(s => s.max >= 36 && (s.score || 0) >= 25),
    examPerfect: exams.some(s => s.max >= 36 && (s.score || 0) >= s.max),
    goldCh: chs.filter(c => c.tier === 'or').length,
    silverBlock: Object.values(byBlk).some(l => l.length >= 2 && l.every(c => tierAtLeast(c.tier, 'argent'))),
    races: sessions.filter(s => s.mode === 'exam' && s.race && s.status === 'done').length,
    raceWins,
  };
}

export const BADGES = [
  { id: 'perfect1', name: 'Premier sans-faute', desc: 'Réussir un QCM sans aucune faute', test: c => c.perfect >= 1 },
  { id: 'perfect10', name: 'Main sûre', desc: '10 QCM parfaits', test: c => c.perfect >= 10 },
  { id: 'perfect100', name: 'Chirurgien', desc: '100 QCM parfaits', test: c => c.perfect >= 100 },
  { id: 'n100', name: 'Centurion', desc: 'Répondre à 100 QCM', test: c => c.answered >= 100 },
  { id: 'n500', name: 'Marathonien', desc: 'Répondre à 500 QCM', test: c => c.answered >= 500 },
  { id: 'n1000', name: 'Encyclopédie', desc: 'Répondre à 1000 QCM', test: c => c.answered >= 1000 },
  { id: 'streak3', name: 'Lancé', desc: '3 jours de suite', test: c => c.streak >= 3 },
  { id: 'streak7', name: 'Régulier', desc: '7 jours de suite', test: c => c.streak >= 7 },
  { id: 'streak30', name: 'Inarrêtable', desc: '30 jours de suite', test: c => c.streak >= 30 },
  { id: 'exam1', name: 'Baptême du feu', desc: 'Terminer un examen blanc', test: c => c.exams >= 1 },
  { id: 'exam25', name: 'Admissible', desc: 'Au moins 25 / 36 à un examen blanc', test: c => c.bestExam25 },
  { id: 'exam36', name: 'Major', desc: '36 / 36 à un examen blanc', test: c => c.examPerfect },
  { id: 'gold1', name: 'Chapitre en or', desc: 'Un chapitre maîtrisé au niveau Or', test: c => c.goldCh >= 1 },
  { id: 'silverblk', name: 'Bloc solide', desc: "Tous les chapitres d'un bloc en Argent ou mieux", test: c => c.silverBlock },
  { id: 'race1', name: 'Sur la ligne', desc: 'Terminer une course du groupe', test: c => c.races >= 1 },
  { id: 'racewin', name: 'Premier de la course', desc: 'Gagner une course du groupe', test: c => c.raceWins >= 1 },
];
// Nouveaux badges (Vrai/Faux, pièges, focus, quêtes, Doudou, simulation, notes, duel, ligue) et badges secrets.
// prog : [actuel, but] pour afficher une barre de progression.
const cnt = (k, goal) => ({ test: c => (c[k] || 0) >= goal, prog: c => [Math.min(goal, c[k] || 0), goal] });
BADGES.push(
  { id: 'tf100', name: 'Tranchant', desc: '100 cartes Vrai/Faux', ...cnt('tfN', 100) },
  { id: 'tf20row', name: 'Coup d\'œil', desc: '20 bonnes cartes Vrai/Faux d\'affilée', ...cnt('tfBestRow', 20) },
  { id: 'traps5', name: 'Déminage', desc: 'Vaincre 5 pièges récurrents (3 réussites de suite)', ...cnt('trapsBeaten', 5) },
  { id: 'focus10', name: 'Concentré', desc: '10 sessions de focus', ...cnt('focusN', 10) },
  { id: 'quests10', name: 'Aventurier', desc: '10 quêtes réussies', ...cnt('questsN', 10) },
  { id: 'quests50', name: 'Légende des quêtes', desc: '50 quêtes réussies', ...cnt('questsN', 50) },
  { id: 'doudou3', name: 'Doudou en blouse', desc: 'Faire grandir Doudou jusqu\'au stade « Cœur en blouse »', ...cnt('doudouStage', 3) },
  { id: 'doudou5', name: 'Doudou doyen', desc: 'Faire grandir Doudou jusqu\'à son stade final', ...cnt('doudouStage', 5) },
  { id: 'sim25', name: 'Prêt pour le jour J', desc: 'Au moins 25 / 36 en simulation concours', ...cnt('simBest', 25) },
  { id: 'notes10', name: 'Annotateur', desc: 'Annoter 10 QCM (note, étiquette, favori ou tuteur)', ...cnt('notesN', 10) },
  { id: 'duel1', name: 'Duelliste', desc: 'Gagner un duel', ...cnt('duelWins', 1) },
  { id: 'league', name: 'Diamant', desc: 'Atteindre la ligue Diamant une semaine', ...cnt('leagueBest', 5) },
  { id: 'nightowl', name: 'Noctambule', desc: 'Répondre à un QCM entre minuit et 5 h', hint: 'Les révisions tardives…', secret: true, test: c => c.night },
  { id: 'earlybird', name: 'Lève-tôt', desc: 'Répondre à un QCM entre 5 h et 7 h du matin', hint: 'Avant le café…', secret: true, test: c => c.early },
  { id: 'comeback', name: 'Retour gagnant', desc: 'Reprendre après une pause d\'au moins 7 jours', hint: 'On revient toujours.', secret: true, test: c => c.comeback },
  { id: 'marathon', name: 'Marathon', desc: '200 QCM en une seule journée', hint: 'Une très longue journée.', secret: true, ...cnt('marathon', 200) },
  { id: 'chapterperfect', name: 'Chapitre parfait', desc: 'Tous les QCM d\'un chapitre réussis sans faute', hint: 'Pas une seule faute…', secret: true, test: c => c.chapterPerfect },
  { id: 'polyvalent', name: 'Polyvalent', desc: 'Réviser tous les blocs dans la même semaine', hint: 'Un peu de tout.', secret: true, test: c => c.polyvalent },
  { id: 'sim36', name: 'Major de la simulation', desc: '36 / 36 en simulation concours', hint: 'Le sans-faute ultime.', secret: true, test: c => (c.simBest || 0) >= 36 },
  { id: 'tfperfect', name: 'Infaillible', desc: '40 bonnes cartes Vrai/Faux d\'affilée', hint: 'Une série sans fin.', secret: true, ...cnt('tfBestRow', 40) },
  { id: 'weekend', name: 'Week-end studieux', desc: 'Réviser le samedi et le dimanche du même week-end', hint: 'Même le week-end.', secret: true, test: c => c.weekend },
);
// Compteurs des nouveaux badges, calculés une fois à partir des données (rappelé après chaque réponse, sans bloquer).
export function extraStats({ attempts = [], tfs = [], focusLog = [], questsDone = [], sessions = [], notes = [], byId = new Map(), m = { ch: {} }, level = 1, duelWins = 0, leagueBest = 0 } = {}) {
  const o = { tfN: tfs.length, tfBestRow: 0, focusN: focusLog.length, questsN: questsDone.filter(q => q && q.id && !String(q.id).endsWith(':bonus')).length, duelWins, leagueBest };
  let row = 0; for (const t of tfs.slice().sort((a, b) => a.ts - b.ts)) { row = t.ok ? row + 1 : 0; if (row > o.tfBestRow) o.tfBestRow = row; }
  o.trapsBeaten = attempts.length || tfs.length ? [...propHistory(attempts, tfs, byId).values()].filter(isBeaten).length : 0;
  o.doudouStage = [1, 3, 6, 10, 15, 25].filter(l => level >= l).length - 1;
  o.simBest = sessions.filter(s => s.mode === 'exam' && s.status === 'done' && s.sim && s.max >= 36).reduce((b, s) => Math.max(b, s.score || 0), 0);
  o.notesN = notes.filter(n => n.text || n.fav || n.tutor || (n.tags && n.tags.length)).length;
  const perDay = new Map(), days = new Set();
  for (const a of attempts) { const h = new Date(a.ts).getHours(); if (h < 5) o.night = true; else if (h < 7) o.early = true; const d = dnum(a.ts); perDay.set(d, (perDay.get(d) || 0) + 1); days.add(d); }
  o.marathon = Math.max(0, ...perDay.values());
  const ds = [...days].sort((a, b) => a - b); o.comeback = ds.some((d, i) => i > 0 && d - ds[i - 1] >= 7);
  o.weekend = ds.some(d => new Date(d * 864e5).getUTCDay() === 6 && days.has(d + 1));
  o.chapterPerfect = Object.values(m.ch || {}).some(c => c.total >= 3 && c.seen === c.total && c.avg === 1);
  const allB = new Set([...byId.values()].map(i => i.blk).filter(Boolean)), wk = new Map();
  for (const a of attempts) { const it = byId.get(a.itemId); if (!it) continue; const d = dnum(a.ts), w = d - ((new Date(d * 864e5).getUTCDay() + 6) % 7); (wk.get(w) || wk.set(w, new Set()).get(w)).add(it.blk); }
  o.polyvalent = allB.size >= 3 && [...wk.values()].some(s => s.size >= allB.size);
  return o;
}
export const evalBadges = ctx => BADGES.map(b => ({ id: b.id, name: b.name, desc: b.desc, hint: b.hint || '', secret: !!b.secret, got: !!b.test(ctx), prog: b.prog ? b.prog(ctx) : null }));
