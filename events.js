// Événements limités : une quête simple et rapide débloque des objets exclusifs, que tout le monde peut gagner pendant la période.
// Après la fin, on ne peut plus les obtenir, mais ceux qui les ont les gardent (édition datée). Module PUR, testé dans tests/events.test.js.
// Les avancées réclamées sont rangées avec les coffres sous la forme { k: 'e' } (synchronisées et sauvegardées comme eux).
import { dayKey } from './loot.js';

export const EVENTS = {
  noel: {
    id: 'noel', name: 'Noël kawaii', edition: 2026, from: 20261201, to: 20270106,
    blurb: 'Trois petites missions, et le village de Noël est à toi pour toujours.',
    // chaque étape donne un objet tout de suite ; les trois réunies donnent le thème et le reste du lot
    steps: [
      { id: 's1', kind: 'n', goal: 20, title: 'Répondre à 20 QCM', reward: ['acc-bonnet-noel'] },
      { id: 's2', kind: 'tf', goal: 20, title: 'Faire une série Vrai/Faux (20 cartes)', reward: ['acc-sucre-orge'] },
      { id: 's3', kind: 'quest', goal: 1, title: 'Terminer une quête du jour', reward: ['acc-flocons'] },
    ],
    finale: ['th-noel', 'fr-noel', 'ti-noel', 'fx-noel', 'so-noel'],
  },
};
export const list = () => Object.values(EVENTS);
// L'événement est ouvert du jour « from » au jour « to » inclus (jours locaux).
export const isOpen = (ev, now = Date.now()) => { const d = dayKey(now); return d >= ev.from && d <= ev.to; };
export const daysLeft = (ev, now = Date.now()) => {
  const p = k => Date.UTC(Math.floor(k / 10000), Math.floor(k / 100) % 100 - 1, k % 100), n = dayKey(now);
  return n > ev.to ? 0 : Math.max(0, Math.round((p(ev.to) - p(Math.max(n, ev.from))) / 864e5) + 1);
};
export const startTs = ev => new Date(Math.floor(ev.from / 10000), Math.floor(ev.from / 100) % 100 - 1, ev.from % 100).getTime();
// data : { attempts, tfs, questsDone } ; seules les actions depuis le début de l'événement comptent.
export function progress(ev, step, data) {
  const from = startTs(ev); let v = 0;
  if (step.kind === 'n') v = (data.attempts || []).filter(a => a.ts >= from).length;
  else if (step.kind === 'tf') v = (data.tfs || []).filter(t => t.ts >= from).length;
  else if (step.kind === 'quest') v = (data.questsDone || []).filter(q => (q.ts || 0) >= from && /^\d{4}-\d{2}-\d{2}:\d$/.test(String(q.id))).length; // quêtes du jour (pas les bonus, pas les hebdo)
  return Math.min(step.goal, v);
}
export const claimId = (ev, step) => `e:${ev.id}:${step}`;
export const claims = (list, ev) => new Set((list || []).filter(x => x && x.k === 'e' && x.ev === ev.id).map(x => x.step));
// État de l'événement : pour chaque étape, progression, terminée ?, réclamée ? ; finale prête ?
export function state(ev, data, chests, now = Date.now()) {
  const got = claims(chests, ev), steps = ev.steps.map(s => { const v = progress(ev, s, data); return { ...s, v, done: v >= s.goal, claimed: got.has(s.id) }; });
  const all = steps.every(s => s.done);
  return { open: isOpen(ev, now), left: daysLeft(ev, now), steps, all, finaleClaimed: got.has('done'), got };
}
// Ce qu'il reste à réclamer, dans l'ordre. Rien n'est réclamable hors période (mais une étape accomplie pendant la période l'est jusqu'à la fin).
export function claimable(ev, st) {
  if (!st.open) return [];
  const out = st.steps.filter(s => s.done && !s.claimed).map(s => ({ step: s.id, items: s.reward }));
  if (st.all && !st.finaleClaimed) out.push({ step: 'done', items: ev.finale });
  return out;
}
export const record = (ev, step, now = Date.now()) => ({ id: claimId(ev, step), k: 'e', ts: now, ev: ev.id, step });
