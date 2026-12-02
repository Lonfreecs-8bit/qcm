// Suggestion automatique de palette (fond → accent, barres de progression, combo) et préréglages. Fonctions pures, testées dans tests/suggest.test.js.
// Garanties, pour TOUT fond (même invalide, noir, blanc, gris moyen) : accent ≥ 3:1 sur la carte, barre ≥ 3:1 sur sa piste et sur la carte, texte de bouton ≥ 4,5:1, aucune sortie hors format #RRGGBB.
import { hexRgb, rgbHex, isHex, mix, luminance, contrast, ensureContrast } from './themes.js';

const DEF_BG = '#14171C';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function toHsl(h) {
  const [r, g, b] = hexRgb(h).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (d < 1e-9) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [((hue * 60) % 360 + 360) % 360, clamp(s), l];
}
export function fromHsl(h, s, l) {
  h = ((h % 360) + 360) % 360; s = clamp(s); l = clamp(l);
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return rgbHex([r + m, g + m, b + m].map(v => v * 255));
}
export const cleanHex = (h, def = DEF_BG) => isHex(h) ? String(h).toUpperCase() : def;
export const isDarkBg = bg => luminance(cleanHex(bg)) < 0.18;

// Teinte donnée → la couleur la plus vive qui atteint le contraste demandé contre « against » (recherche sur la luminosité, saturation réduite si besoin).
export function fitHue(hue, against, min, sat = 0.78) {
  const dark = luminance(against) < 0.18;
  for (let s = sat; s >= -0.001; s -= 0.13) {
    const ss = Math.max(0, s);
    let lo = dark ? 0.5 : 0, hi = dark ? 1 : 0.5, best = null;
    // dark : on cherche le l le plus bas qui passe ; clair : le l le plus haut qui passe (couleur la plus riche possible).
    for (let i = 0; i < 24; i++) {
      const l = (lo + hi) / 2, c = fromHsl(hue, ss, l), ok = contrast(c, against) >= min;
      if (ok) { best = c; if (dark) hi = l; else lo = l; } else if (dark) lo = l; else hi = l;
    }
    if (best) return best;
  }
  return ensureContrast(fromHsl(hue, 0, dark ? 1 : 0), against, min, dark ? '#FFFFFF' : '#000000');
}

export const HARMONIES = [
  { id: 'comp', name: 'Complémentaire', off: 180 }, { id: 'ana', name: 'Voisines', off: 30 }, { id: 'ana2', name: 'Voisines inversées', off: -30 },
  { id: 'tri', name: 'Triade', off: 120 }, { id: 'tri2', name: 'Triade inversée', off: -120 }, { id: 'split', name: 'Complément éclaté', off: 150 },
  { id: 'mono', name: 'Monochrome', off: 0 },
];

// Rôles personnalisables de l'interface. Chacun a une valeur automatique ; l'utilisateur peut la remplacer.
export const ROLES = [
  { id: 'acc', name: 'Accent' }, { id: 'bar', name: 'Barre de progression' }, { id: 'barTrack', name: 'Piste de la barre' }, { id: 'barDone', name: 'Barre terminée' },
  { id: 'combo', name: 'Combo' }, { id: 'ok', name: 'Bonne réponse' }, { id: 'ko', name: 'Mauvaise réponse' }, { id: 'wa', name: 'Attention' },
];
export const ROLE_VARS = { acc: '--acc', bar: '--bar', barTrack: '--bar-track', barDone: '--bar-done', combo: '--combo', ok: '--ok', ko: '--ko', wa: '--wa' };

// Palette complète pour un fond et une teinte d'accent (en degrés) : tous les rôles, tous garantis lisibles.
export function build(bgIn, hue, { sat = 0.78, card: cardIn } = {}) {
  const bg = cleanHex(bgIn), dark = isDarkBg(bg), fg = dark ? '#FFFFFF' : '#0B0B10';
  const card = isHex(cardIn) ? cleanHex(cardIn) : mix(bg, dark ? '#FFFFFF' : '#000000', dark ? 0.045 : 0.03);
  const { acc, on } = withOn(fitHue(hue, card, 3.2, sat), card);
  const track = ensureContrast(mix(bg, fg, 0.14), bg, 1.15, fg);
  const bar = fitBoth(hue, card, track, 3.2, sat);
  const barDone = fitBoth(hue + 120, card, track, 3.2, sat);
  const combo = fitHue(hue + (dark ? 40 : -40), card, 3.2, Math.min(0.95, sat + 0.12));
  const ok = fitHue(145, card, 3.2, 0.62), ko = fitHue(2, card, 3.2, 0.72), wa = fitHue(40, card, 3.2, 0.85);
  return { bg, card, acc, bar, barTrack: track, barDone, combo, ok, ko, wa, on, dark };
}
// La barre doit se voir à la fois sur la carte et sur sa piste : on durcit l'exigence jusqu'à ce que les deux passent.
function fitBoth(hue, a, b, min, sat) {
  let c = fitHue(hue, a, min, sat);
  for (let m = min; m < 12 && (contrast(c, a) < min - 0.01 || contrast(c, b) < min - 0.01); m += 0.25) c = fitHue(hue, contrast(c, a) < contrast(c, b) ? a : b, m, sat);
  if (contrast(c, a) < min - 0.01 || contrast(c, b) < min - 0.01) c = ensureContrast(ensureContrast(c, a, min, luminance(a) < 0.18 ? '#FFFFFF' : '#000000'), b, min, luminance(a) < 0.18 ? '#FFFFFF' : '#000000');
  return c;
}

// Texte de bouton noir ou blanc ≥ 4,5:1 sur l'accent ; au besoin l'accent est poussé (en gardant 3:1 sur la carte).
function withOn(acc, card) {
  const pick = c => contrast(c, '#000000') >= contrast(c, '#FFFFFF') ? '#000000' : '#FFFFFF';
  let on = pick(acc);
  for (let t = 0.04; contrast(acc, on) < 4.6 && t <= 1; t += 0.04) { const c = mix(acc, luminance(card) < 0.18 ? '#FFFFFF' : '#000000', t); if (contrast(c, card) >= 3) { acc = c; on = pick(c); } }
  return { acc, on };
}

// Propositions à partir d'un fond : une par harmonie, la teinte de départ venant du fond (ou de l'accent actuel s'il est donné).
export function suggest(bgIn, accIn) {
  const bg = cleanHex(bgIn), [hb, sb] = toHsl(bg);
  const base = accIn && isHex(accIn) ? toHsl(accIn)[0] : sb < 0.08 ? 200 : hb;
  return HARMONIES.map(h => ({ id: h.id, name: h.name, ...build(bg, base + h.off) }));
}

// Remplace certains rôles par des couleurs choisies, sans jamais laisser passer une valeur invalide ni illisible.
export function applyRoles(palette, custom = {}) {
  const p = { ...palette }, warn = [];
  for (const r of ROLES) {
    const v = custom[r.id]; if (v == null) continue;
    if (!isHex(v)) { warn.push(r.id + ' : couleur invalide ignorée'); continue; }
    p[r.id] = v.toUpperCase();
  }
  if (contrast(p.bar, p.barTrack) < 3) { p.bar = ensureContrast(p.bar, p.barTrack, 3, p.dark ? '#FFFFFF' : '#000000'); warn.push('bar : rapprochée de la lisibilité'); }
  if (contrast(p.acc, p.card) < 3) { p.acc = ensureContrast(p.acc, p.card, 3, p.dark ? '#FFFFFF' : '#000000'); warn.push('acc : éclaircie ou assombrie'); }
  p.on = contrast(p.acc, '#000000') >= contrast(p.acc, '#FFFFFF') ? '#000000' : '#FFFFFF';
  if (contrast(p.acc, p.on) < 4.5) { const w = withOn(p.acc, p.card); p.acc = w.acc; p.on = w.on; warn.push('acc : ajustée pour le texte du bouton'); }
  return { palette: p, warn };
}
export function cssVars(p) { const o = {}; for (const [k, v] of Object.entries(ROLE_VARS)) if (isHex(p[k])) o[v] = p[k]; if (isHex(p.on)) o['--on-acc'] = p.on; return o; }

// Préréglages prêts à l'emploi : un fond + une teinte, le reste est calculé (donc toujours cohérent).
const SEEDS = [
  ['nuit', 'Nuit bleue', '#0E1624', 205], ['encre', 'Encre', '#0B0D12', 265], ['foret', 'Forêt', '#0D1A14', 150], ['braise', 'Braise', '#1A0F0C', 18], ['prune', 'Prune', '#1A0E1C', 300],
  ['ocean', 'Océan', '#071A22', 185], ['minuit', 'Minuit', '#05060A', 230], ['graphite', 'Graphite', '#1A1C20', 210], ['sakura', 'Sakura sombre', '#1C1018', 335], ['matcha', 'Matcha', '#12180E', 95],
  ['aube', 'Aube', '#F6F1EA', 24], ['papier', 'Papier', '#FAFAF7', 215], ['menthe', 'Menthe', '#EAF6F0', 160], ['ciel', 'Ciel', '#E8F1FB', 215], ['lavande', 'Lavande', '#F1ECFA', 270],
  ['rose', 'Rose poudré', '#FBEDF1', 340], ['sable', 'Sable', '#F3EAD8', 38], ['neon', 'Néon', '#0A0014', 320], ['cuivre', 'Cuivre', '#241410', 28], ['glace', 'Glace', '#EDF6FA', 195],
  ['olive', 'Olive', '#1B1D0F', 70], ['bordeaux', 'Bordeaux', '#1E0A12', 350], ['acier', 'Acier', '#2A2F36', 200], ['gris', 'Gris moyen', '#777777', 210],
];
export const PRESETS = SEEDS.map(([id, name, bg, hue]) => ({ id, name, hue, ...build(bg, hue) }));

/* ---------- réglages de couleurs enregistrés (barres de progression, couleurs d'état) ---------- */
export const COLOR_ROLES = [
  { id: 'bar', name: 'Barre de progression', vars: ['--bar'] }, { id: 'barTrack', name: 'Piste de la barre', vars: ['--bar-track'] },
  { id: 'combo', name: 'Combo', vars: ['--combo'] }, { id: 'ok', name: 'Bonne réponse', vars: ['--ok', '--ok-bg', '--ok-line'] }, { id: 'ko', name: 'Mauvaise réponse', vars: ['--ko', '--ko-bg', '--ko-line'] }, { id: 'wa', name: 'Attention', vars: ['--wa', '--wa-bg', '--wa-line'] },
];
const ROLE_IDS = COLOR_ROLES.map(r => r.id);
export const ALL_VARS = COLOR_ROLES.flatMap(r => r.vars);
const cleanRoles = r => { const o = {}; for (const k of ROLE_IDS) if (r && isHex(r[k])) o[k] = r[k].toUpperCase(); return o; };
export function cleanColors(o) {
  const H = HARMONIES.length, hue = o && typeof o.hue === 'number' && isFinite(o.hue) ? ((o.hue % 360) + 360) % 360 : null;
  return { hue, preset: o && PRESETS.some(p => p.id === o.preset) ? o.preset : null, roles: cleanRoles(o && o.roles), step: o && Number.isInteger(o.step) ? ((o.step % H) + H) % H : 0, ts: o && Number.isFinite(o.ts) && o.ts > 0 ? o.ts : 0 };
}
export const colorsActive = c => c.hue != null || Object.keys(c.roles).length > 0;
export function cleanPresets(a) {
  if (!Array.isArray(a)) return [];
  const seen = new Set(), out = [];
  for (const x of a) {
    if (!x || typeof x.id !== 'string' || !/^u-[a-z0-9]{4,12}$/.test(x.id) || seen.has(x.id)) continue;
    const c = cleanColors(x); if (!colorsActive(c)) continue;
    seen.add(x.id); out.push({ id: x.id, name: String(x.name || 'Mon réglage').replace(/[<>]/g, '').trim().slice(0, 24) || 'Mon réglage', hue: c.hue, roles: c.roles });
    if (out.length >= 12) break;
  }
  return out;
}
// Variables CSS à poser pour un réglage, sur un fond et une carte donnés. Les états (vert, rouge, ambre) reçoivent aussi leur fond et leur trait.
export function colorVars(c, bgIn, cardIn, accIn) {
  const bg = cleanHex(bgIn), hue = c.hue != null ? c.hue : toHsl(cleanHex(accIn, '#6FD3FF'))[0], base = build(bg, hue, { card: cardIn }), card = base.card, dark = base.dark, warn = [];
  const { palette } = applyRoles(base, cleanRoles(c.roles).bar || cleanRoles(c.roles).barTrack ? { bar: c.roles.bar, barTrack: c.roles.barTrack } : {});
  const vars = {}, r = c.roles || {};
  if (c.hue != null || r.bar || r.barTrack) {
    // La barre doit se voir sur la carte et sur sa piste, même si l'une des deux couleurs vient d'un choix libre.
    const toward = dark ? '#FFFFFF' : '#000000', away = dark ? '#000000' : '#FFFFFF';
    let bar = ensureContrast(palette.bar, card, 3, toward), track = palette.barTrack;
    if (contrast(bar, track) < 3) track = ensureContrast(track, bar, 3, away);
    if (contrast(bar, track) < 3) bar = ensureContrast(bar, track, 3, toward);
    if (bar !== palette.bar || track !== palette.barTrack) warn.push('bar');
    vars['--bar'] = bar; vars['--bar-track'] = track;
  }
  if (c.hue != null || r.combo) vars['--combo'] = isHex(r.combo) ? ensureContrast(r.combo.toUpperCase(), card, 3, dark ? '#FFFFFF' : '#000000') : palette.combo;
  for (const k of ['ok', 'ko', 'wa']) if (isHex(r[k])) {
    const col = ensureContrast(r[k].toUpperCase(), card, 3, dark ? '#FFFFFF' : '#000000'); if (col !== r[k].toUpperCase()) warn.push(k);
    vars['--' + k] = col; vars['--' + k + '-bg'] = mix(card, col, dark ? 0.16 : 0.12); vars['--' + k + '-line'] = mix(card, col, dark ? 0.45 : 0.4);
  }
  return { vars, palette, warn };
}
