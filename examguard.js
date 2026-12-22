// Une épreuve en cours n'est jamais écrasée : avant d'en lancer une autre (duel, course), on la range dans une pile (kv « examParked »).
// Elle revient toute seule à la fin de l'autre. Fonctions pures, testées.
export const PARK_KEY = 'examParked';
const ok = p => !!(p && p.endAt && Array.isArray(p.ids));
export const answered = p => (ok(p) ? Object.values(p.picked || {}).filter(x => x && x.length).length : 0);
// Solo et duel : le chrono s'arrête (pausedAt). Course : l'horloge du serveur continue, on ne touche à rien.
export function park(pending, stack = [], now = Date.now()) {
  const s = (Array.isArray(stack) ? stack : []).filter(ok);
  return ok(pending) ? [...s, pending.race || pending.pausedAt ? pending : { ...pending, pausedAt: now }] : s;
}
export function unpark(stack = []) { const s = (Array.isArray(stack) ? stack : []).filter(ok); return { pending: s[s.length - 1] || null, stack: s.slice(0, -1) }; }
export const liveRace = (p, now = Date.now()) => ok(p) && !!p.race && p.endAt > now;
// Épreuve à mettre dans une sauvegarde : jamais une course (elle dépend du serveur).
export const exportable = (pending, stack = []) => [pending, ...(stack || []).slice().reverse()].find(p => ok(p) && !p.race) || null;
