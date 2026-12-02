// Partitions des sons de combo (données PURES : aucune lecture audio ici, voir fx.playVoices).
// Gammes pentatoniques japonaises : yo = ré mi sol la si (D E G A B), in (miyako-bushi) = la si do mi fa (A B C E F).
export const YO = [0, 2, 5, 7, 9], IN = [0, 2, 3, 7, 8]; // demi-tons depuis D4 (293,66 Hz) et A4 (440 Hz)
export const D4 = 293.66, A4 = 440;
// Note d'une gamme : degré n (0 à 4 = première octave, 5 à 9 = octave suivante, etc.).
export const yo = n => D4 * 2 ** ((YO[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
export const inn = n => A4 * 2 ** ((IN[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
const run = (degs, gap, t0 = 0, g = 0.08, d = 0.5) => degs.map((n, i) => ({ t: t0 + i * gap, f: yo(n), d, v: 'koto', g }));
// Niveau 0 : simple « tic » de koto à chaque bonne réponse (retour immédiat). Niveaux 1 à 5 : plus de notes, plus aigu, plus rapide, harmonie qui s'enrichit.
export const LEVELS = [
  run([1], 0, 0, 0.05, 0.28),
  run([1, 2], 0.075, 0, 0.07),
  run([0, 2, 3], 0.065),
  [...run([0, 1, 2, 3, 4], 0.055), { t: 0, f: yo(0), d: 0.7, v: 'shaku', g: 0.035 }],
  [...run([0, 2, 3, 5, 6], 0.05, 0, 0.085), { t: 0, f: yo(0), d: 0.8, v: 'shaku', g: 0.04 }, { t: 0, f: yo(3), d: 0.8, v: 'shaku', g: 0.03 }, { t: 0, f: 110, d: 0.3, v: 'taiko', g: 0.12 }],
  [...run([0, 1, 2, 3, 4, 5, 6, 7], 0.045, 0, 0.085), { t: 0, f: yo(0), d: 0.9, v: 'shaku', g: 0.04 }, { t: 0, f: yo(3), d: 0.9, v: 'shaku', g: 0.03 }, { t: 0, f: 110, d: 0.32, v: 'taiko', g: 0.14 }, { t: 0.36, f: yo(9), d: 0.8, v: 'bell', g: 0.05 }],
];
// Fanfare « kanpeki » (20) et « kami » (50) : deux coups de taiko, accord de shakuhachi, gamme montante de koto, clochette.
export const FANFARE = [{ t: 0, f: 98, d: 0.4, v: 'taiko', g: 0.16 }, { t: 0.2, f: 98, d: 0.5, v: 'taiko', g: 0.16 },
  { t: 0.1, f: yo(0), d: 1.2, v: 'shaku', g: 0.05 }, { t: 0.1, f: yo(3), d: 1.2, v: 'shaku', g: 0.04 }, { t: 0.1, f: yo(5), d: 1.2, v: 'shaku', g: 0.035 },
  ...run([5, 6, 7, 8, 9, 10], 0.065, 0.28, 0.085, 0.6), { t: 0.7, f: yo(10), d: 1.1, v: 'bell', g: 0.06 }];
// Rupture : descente douce de la gamme in, jamais de bruit sec ni de note grave « d'échec ».
export const BREAK = [0.0, 0.17, 0.34].map((t, i) => ({ t, f: inn([4, 2, 0][i]), d: 0.9, v: 'bell', g: 0.035 }));
// Filet de sécurité : deux petites clochettes rassurantes.
export const SHIELD = [{ t: 0, f: inn(0) * 2, d: 0.6, v: 'bell', g: 0.05 }, { t: 0.11, f: inn(3) * 2, d: 0.8, v: 'bell', g: 0.05 }];
// Partition d'un événement du combo (combo.js) : tableau de voix, éventuellement vide.
export function scoreFor(ev) {
  if (!ev) return [];
  if (ev.type === 'step') { const base = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, ev.level | 0))]; return ev.fanfare ? FANFARE : base; }
  if (ev.type === 'break') return BREAK;
  if (ev.type === 'shield') return SHIELD;
  return [];
}
