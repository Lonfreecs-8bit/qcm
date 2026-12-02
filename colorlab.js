// Laboratoire de couleurs : module PUR (aucun DOM, aucun hasard, aucune horloge). Même entrée = même sortie, toujours.
//  - analyse de couleurs (hex 3/4/6/8 chiffres, noms CSS courants, rgb()/hsl()) ; jamais d'exception : null si invalide ;
//  - conversions sRGB ↔ OKLab ↔ OKLCH (Ottosson), mise dans le gamut par réduction de la chroma ;
//  - contraste WCAG 2.x, correction automatique de la luminosité L par dichotomie (teinte et chroma conservées) ;
//  - simulation du daltonisme (Machado 2009 : protanopie, deutéranopie, tritanopie) et écart ΔE OK ;
//  - générateur de palette complète (jetons de l'app) + 6 variantes classées ; contrôle des cibles de contraste.
const TAU = Math.PI * 2, EPS = 1e-9;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const fin = (x, d = 0) => (Number.isFinite(x) ? x : d);

/* ---------- analyse et mise en forme ---------- */
export const NAMES = {
  black: '#000000', white: '#ffffff', red: '#ff0000', green: '#008000', blue: '#0000ff', yellow: '#ffff00', cyan: '#00ffff', aqua: '#00ffff', magenta: '#ff00ff', fuchsia: '#ff00ff',
  gray: '#808080', grey: '#808080', silver: '#c0c0c0', maroon: '#800000', olive: '#808000', lime: '#00ff00', teal: '#008080', navy: '#000080', purple: '#800080', orange: '#ffa500',
  pink: '#ffc0cb', brown: '#a52a2a', gold: '#ffd700', indigo: '#4b0082', violet: '#ee82ee', crimson: '#dc143c', coral: '#ff7f50', salmon: '#fa8072', khaki: '#f0e68c', beige: '#f5f5dc',
  ivory: '#fffff0', lavender: '#e6e6fa', turquoise: '#40e0d0', tan: '#d2b48c', plum: '#dda0dd', orchid: '#da70d6', skyblue: '#87ceeb', steelblue: '#4682b4', tomato: '#ff6347',
  slategray: '#708090', darkgreen: '#006400', darkblue: '#00008b', darkred: '#8b0000', lightgray: '#d3d3d3', lightgrey: '#d3d3d3', darkgray: '#a9a9a9', darkgrey: '#a9a9a9', forestgreen: '#228b22',
  seagreen: '#2e8b57', midnightblue: '#191970', chocolate: '#d2691e', sienna: '#a0522d', linen: '#faf0e6', snow: '#fffafa', mintcream: '#f5fffa', hotpink: '#ff69b4', deeppink: '#ff1493',
};
const h2 = s => parseInt(s, 16);
// Renvoie { r, g, b, a } (r, g, b : 0 à 255 entiers ; a : 0 à 1) ou null.
export function parseColor(input) {
  if (typeof input !== 'string') return null;
  const s = input.trim().toLowerCase(); if (!s || s.length > 64) return null;
  if (s === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  let m = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(s);
  if (m) {
    let x = m[1]; if (x.length <= 4) x = x.split('').map(c => c + c).join('');
    return { r: h2(x.slice(0, 2)), g: h2(x.slice(2, 4)), b: h2(x.slice(4, 6)), a: x.length === 8 ? h2(x.slice(6, 8)) / 255 : 1 };
  }
  if (NAMES[s]) return parseColor(NAMES[s]);
  m = /^rgba?\(\s*([\d.]+%?)[\s,]+([\d.]+%?)[\s,]+([\d.]+%?)(?:[\s,/]+([\d.]+%?))?\s*\)$/.exec(s);
  if (m) {
    const ch = v => { const n = parseFloat(v); if (!Number.isFinite(n)) return null; return Math.round(clamp(v.endsWith('%') ? n * 2.55 : n, 0, 255)); };
    const r = ch(m[1]), g = ch(m[2]), b = ch(m[3]); if (r === null || g === null || b === null) return null;
    let a = 1; if (m[4] !== undefined) { a = parseFloat(m[4]); if (!Number.isFinite(a)) return null; if (m[4].endsWith('%')) a /= 100; a = clamp(a, 0, 1); }
    return { r, g, b, a };
  }
  m = /^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:[\s,/]+([\d.]+%?))?\s*\)$/.exec(s);
  if (m) {
    const H = ((parseFloat(m[1]) % 360) + 360) % 360, S = clamp(parseFloat(m[2]) / 100, 0, 1), Lg = clamp(parseFloat(m[3]) / 100, 0, 1);
    if (![H, S, Lg].every(Number.isFinite)) return null;
    const k = n => (n + H / 30) % 12, aa = S * Math.min(Lg, 1 - Lg), f = n => Lg - aa * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    let a = 1; if (m[4] !== undefined) { a = parseFloat(m[4]); if (m[4].endsWith('%')) a /= 100; a = Number.isFinite(a) ? clamp(a, 0, 1) : 1; }
    return { r: Math.round(f(0) * 255), g: Math.round(f(8) * 255), b: Math.round(f(4) * 255), a };
  }
  return null;
}
const b2 = n => clamp(Math.round(fin(n)), 0, 255).toString(16).padStart(2, '0');
export const toHex = ({ r, g, b }) => ('#' + b2(r) + b2(g) + b2(b)).toUpperCase();
// Hex opaque normalisé (#RRGGBB) ou null. Une couleur semi-transparente est composée sur le fond donné (blanc par défaut) ; totalement transparente = null.
export function normHex(input, over = '#FFFFFF') {
  const c = parseColor(input); if (!c || c.a <= 0) return null;
  if (c.a >= 1) return toHex(c);
  const o = parseColor(over) || { r: 255, g: 255, b: 255 };
  return toHex({ r: o.r + (c.r - o.r) * c.a, g: o.g + (c.g - o.g) * c.a, b: o.b + (c.b - o.b) * c.a });
}
export const isValidColor = s => normHex(s) !== null;

/* ---------- espaces de couleur ---------- */
const toLin = u => { u /= 255; return u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4; };
const fromLin = x => { const v = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055; return v * 255; };
export function rgbToLab({ r, g, b }) {
  const R = toLin(r), G = toLin(g), B = toLin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return { L: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, a: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, b: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s };
}
// Linéaire (non borné) : sert au test de gamut.
export function labToLinear({ L, a, b }) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
}
export function labToRgb(lab) { const [R, G, B] = labToLinear(lab); return { r: clamp(fromLin(clamp(R, 0, 1)), 0, 255), g: clamp(fromLin(clamp(G, 0, 1)), 0, 255), b: clamp(fromLin(clamp(B, 0, 1)), 0, 255) }; }
export const labToLch = ({ L, a, b }) => { const C = Math.hypot(a, b); return { L, C, h: C < 1e-4 ? 0 : (((Math.atan2(b, a) * 180 / Math.PI) % 360) + 360) % 360, achromatic: C < 1e-4 }; };
export const lchToLab = ({ L, C, h }) => ({ L, a: C * Math.cos(h * Math.PI / 180), b: C * Math.sin(h * Math.PI / 180) });
export const hexToLch = hex => { const c = parseColor(hex); return labToLch(rgbToLab(c || { r: 0, g: 0, b: 0 })); };
const inGamut = lab => labToLinear(lab).every(v => v >= -EPS && v <= 1 + EPS);
// Gamut-mapping : on garde L et la teinte, on réduit la chroma jusqu'à entrer dans sRGB (dichotomie).
export function lchToHex({ L, C, h }) {
  L = clamp(fin(L), 0, 1); C = Math.max(0, fin(C)); h = fin(h);
  if (L >= 1 - 1e-7) return '#FFFFFF'; if (L <= 1e-7) return '#000000';
  let lab = lchToLab({ L, C, h });
  if (!inGamut(lab)) { let lo = 0, hi = C; for (let i = 0; i < 28; i++) { const mid = (lo + hi) / 2; if (inGamut(lchToLab({ L, C: mid, h }))) lo = mid; else hi = mid; } lab = lchToLab({ L, C: lo, h }); }
  return toHex(labToRgb(lab));
}

/* ---------- contraste WCAG 2.x ---------- */
export function luminance(hex) { const c = parseColor(hex) || { r: 0, g: 0, b: 0 }; return 0.2126 * toLin(c.r) + 0.7152 * toLin(c.g) + 0.0722 * toLin(c.b); }
export function contrast(a, b) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
// Mélange dans OKLab (t = 0 → a, t = 1 → b).
export function mix(a, b, t) {
  const A = rgbToLab(parseColor(a) || { r: 0, g: 0, b: 0 }), B = rgbToLab(parseColor(b) || { r: 0, g: 0, b: 0 }); t = clamp(fin(t), 0, 1);
  return toHex(labToRgb({ L: A.L + (B.L - A.L) * t, a: A.a + (B.a - A.a) * t, b: A.b + (B.b - A.b) * t }));
}
// Corrige la luminosité de `fg` pour atteindre `target` contre TOUS les fonds donnés (teinte et chroma conservées, chroma réduite seulement si le gamut l'impose).
// Dichotomie des deux côtés (plus clair / plus sombre) ; on garde le résultat qui bouge le moins. Le test porte sur le hex FINAL arrondi : la garantie est exacte.
export function ensureContrast(fg, bgs, target) {
  const list = (Array.isArray(bgs) ? bgs : [bgs]).map(b => normHex(b) || '#000000'), f = normHex(fg) || '#808080';
  const worst = h => Math.min(...list.map(b => contrast(h, b)));
  if (worst(f) >= target) return f;
  const o = hexToLch(f), at = L => lchToHex({ L, C: o.C, h: o.h }), best = [];
  for (const end of [1, 0]) {
    const e = at(end); if (worst(e) < target) continue;
    let pass = end, fail = o.L; // invariant : `pass` valide, `fail` non valide
    for (let i = 0; i < 30; i++) { const mid = (pass + fail) / 2; if (worst(at(mid)) >= target) pass = mid; else fail = mid; }
    best.push({ d: Math.abs(pass - o.L), hex: at(pass) });
  }
  if (best.length) { best.sort((x, y) => x.d - y.d || (x.hex < y.hex ? -1 : 1)); return best[0].hex; }
  // cible inatteignable (ex. 7 : 1 sur un fond moyen) : on prend le meilleur extrême
  const w = worst('#FFFFFF') >= worst('#000000') ? '#FFFFFF' : '#000000'; return w;
}

/* ---------- daltonisme ---------- */
export const CVD = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
};
export function simulate(hex, kind) {
  const M = CVD[kind]; const c = parseColor(hex) || { r: 0, g: 0, b: 0 }; if (!M) return toHex(c);
  const v = [toLin(c.r), toLin(c.g), toLin(c.b)], o = M.map(row => clamp(row[0] * v[0] + row[1] * v[1] + row[2] * v[2], 0, 1));
  return toHex({ r: fromLin(o[0]), g: fromLin(o[1]), b: fromLin(o[2]) });
}
// Écart perceptuel ΔE OK (×100 : ~2 = à peine visible, ≥ 8 = nettement distinct).
export function deltaE(a, b) { const x = rgbToLab(parseColor(a) || { r: 0, g: 0, b: 0 }), y = rgbToLab(parseColor(b) || { r: 0, g: 0, b: 0 }); return 100 * Math.hypot(x.L - y.L, x.a - y.a, x.b - y.b); }
export const CVD_MIN_DE = 8;
// Plus petit écart entre les couleurs données, en vision normale et pour les 3 formes de daltonisme.
export function minPairDE(cols) {
  let min = Infinity; const kinds = [null, 'protan', 'deutan', 'tritan'];
  for (const k of kinds) { const s = cols.map(c => (k ? simulate(c, k) : c)); for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) min = Math.min(min, deltaE(s[i], s[j])); }
  return min;
}

/* ---------- jetons de palette ---------- */
export const PALETTE_KEYS = ['bg', 's1', 's2', 'line', 'line2', 'tx', 'mut', 'dim', 'acc', 'on-acc', 'ok', 'ok-bg', 'ok-line', 'ko', 'ko-bg', 'ko-line', 'wa', 'wa-bg', 'wa-line', 'bar-fill', 'bar-track', 'xp'];
export const HARMONIES = { complementaire: [0, 180], analogue: [0, 30], triade: [0, 120], split: [0, 150], tetrade: [0, 90], monochrome: [0, 0] };
export const HARMONY_LABELS = { complementaire: 'Complémentaire', analogue: 'Analogue', triade: 'Triade', split: 'Complémentaire scindée', tetrade: 'Tétrade', monochrome: 'Monochrome' };
const TARGETS = { aa: { text: 4.5, ui: 3 }, aaa: { text: 7, ui: 4.5 } };
// Contrôle des cibles : retourne { ok, failures: [{ a, b, ratio, target }] }.
export function checkTokens(t, level = 'aa') {
  const T = TARGETS[level] || TARGETS.aa, f = [];
  const need = (a, b, target) => { if (!t[a] || !t[b]) { f.push({ a, b, ratio: 0, target }); return; } const r = contrast(t[a], t[b]); if (r + 1e-9 < target) f.push({ a, b, ratio: Math.round(r * 100) / 100, target }); };
  for (const bg of ['bg', 's1', 's2']) { need('tx', bg, T.text); need('mut', bg, T.text); need('acc', bg, T.text); for (const s of ['ok', 'ko', 'wa']) need(s, bg, T.text); }
  need('dim', 'bg', 3); need('on-acc', 'acc', T.text);
  for (const s of ['ok', 'ko', 'wa']) need(s, s + '-bg', T.text);
  need('bar-fill', 'bar-track', T.ui); need('bar-fill', 'bg', T.ui); need('xp', 'bg', T.ui); need('xp', 'bar-track', T.ui);
  return { ok: f.length === 0, failures: f };
}
const DEFAULT_BG = '#0D0F12', DEFAULT_ACC = '#6FD3FF';
const SEM = { ok: { h: 152, C: 0.15, d: 0.76, l: 0.45 }, ko: { h: 25, C: 0.17, d: 0.7, l: 0.5 }, wa: { h: 85, C: 0.14, d: 0.82, l: 0.5 } };
const LABS = [null, 'protan', 'deutan', 'tritan'];
const wrap = h => ((h % 360) + 360) % 360;

// opts : { acc : accent imposé (hex), role: 'bg' | 'accent', mode: 'auto' | 'dark' | 'light', harmony, level: 'aa' | 'aaa', vivid: 0 à 1.5, oled: bool, bg2 : fond imposé (rôle accent) }
export function generatePalette(input, opts = {}) {
  try { return build(input, opts); } catch (e) { return build(null, { ...opts, role: 'bg' }); } // filet : jamais d'exception
}
function build(input, opts) {
  const o = { role: 'bg', mode: 'auto', harmony: 'complementaire', level: 'aa', vivid: 1, oled: false, ...opts };
  if (!HARMONIES[o.harmony]) o.harmony = 'complementaire';
  if (!TARGETS[o.level]) o.level = 'aa';
  const vivid = clamp(fin(+o.vivid, 1), 0, 1.5), T = TARGETS[o.level];
  const given = normHex(input), role = o.role === 'accent' ? 'accent' : 'bg';
  const base = given || (role === 'accent' ? DEFAULT_ACC : DEFAULT_BG), bl = hexToLch(base);
  let mode = o.mode === 'dark' || o.mode === 'light' ? o.mode : (role === 'bg' ? (bl.L < 0.62 ? 'dark' : 'light') : (bl.L > 0.62 ? 'dark' : 'light'));
  if (!given && role === 'bg' && o.mode === 'auto') mode = 'dark';
  const dark = mode === 'dark';
  // teinte de référence (gris pur : teinte définie par défaut, 250 = bleu froid)
  const baseH = bl.achromatic || bl.C < 0.004 ? 250 : bl.h;
  // fond
  let bgL, bgC, bgH;
  if (role === 'bg') { bgH = baseH; bgC = Math.min(bl.C, 0.04); bgL = dark ? clamp(bl.L, o.oled ? 0 : 0.1, 0.3) : clamp(bl.L, 0.93, 1); if (dark && o.oled) bgL = Math.min(bl.L, 0.12); }
  else { bgH = baseH; bgC = bl.achromatic ? 0 : 0.02; bgL = dark ? (o.oled ? 0.1 : 0.18) : 0.96; }
  const bg = o.oled && dark && role === 'bg' && bl.L <= 0.08 ? '#000000' : lchToHex({ L: bgL, C: bgC, h: bgH });
  const bgl = hexToLch(bg), at = (dL, C = bgC) => lchToHex({ L: clamp(bgl.L + dL, 0, 1), C, h: bgH });
  const s1 = dark ? at(0.035) : at(0.03, bgC * 0.5), s2 = dark ? at(0.07) : at(-0.03), line = dark ? at(0.12) : at(-0.075), line2 = dark ? at(0.2) : at(-0.15);
  const surf = [bg, s1, s2];
  const tx = ensureContrast(lchToHex({ L: dark ? 0.94 : 0.2, C: Math.min(bgC, 0.02), h: bgH }), surf, T.text);
  const mut = ensureContrast(lchToHex({ L: dark ? 0.72 : 0.46, C: Math.min(bgC + 0.01, 0.03), h: bgH }), surf, T.text);
  const dim = ensureContrast(lchToHex({ L: dark ? 0.55 : 0.62, C: Math.min(bgC, 0.03), h: bgH }), [bg], 3);
  // accent et seconde couleur d'après l'harmonie
  const hs = HARMONIES[o.harmony], accSeed = normHex(o.acc), as = accSeed ? hexToLch(accSeed) : null;
  const accHue = as ? (as.achromatic ? 250 : as.h) : role === 'accent' ? (bl.achromatic ? 250 : bl.h) : wrap(baseH + 150), xpHue = wrap(accHue + hs[1]);
  const aSrc = as || (role === 'accent' ? bl : null), accC = aSrc ? clamp(aSrc.C, 0, 0.2) : 0.14 * vivid;
  const accRaw = lchToHex({ L: aSrc ? clamp(aSrc.L, dark ? 0.7 : 0.4, dark ? 0.85 : 0.55) : (dark ? 0.8 : 0.5), C: accC, h: accHue });
  const acc = ensureContrast(accRaw, surf, T.text);
  const accL = hexToLch(acc);
  const onAcc = pickOn(acc, bgl, bgH, T.text);
  // sémantique : on cherche, parmi quelques luminosités, la combinaison la plus lisible pour un daltonien
  const cand = k => { const out = []; for (const dh of [0, 12, -12]) for (const d of [-0.1, -0.05, 0, 0.05, 0.1]) { const hex = ensureContrast(lchToHex({ L: (dark ? SEM[k].d : SEM[k].l) + d, C: SEM[k].C * Math.min(1, 0.6 + vivid * 0.4), h: SEM[k].h + dh * (k === 'wa' ? 1 : k === 'ok' ? 1.4 : 1) }), surf, T.text); if (!out.some(x => x.hex === hex)) out.push({ hex, v: LABS.map(kd => { const c = parseColor(kd ? simulate(hex, kd) : hex); return rgbToLab(c); }) }); } return out; };
  const dE = (x, y) => { let m = Infinity; for (let i = 0; i < 4; i++) m = Math.min(m, 100 * Math.hypot(x.v[i].L - y.v[i].L, x.v[i].a - y.v[i].a, x.v[i].b - y.v[i].b)); return m; };
  let best = null; const A = cand('ok'), B = cand('ko'), Cc = cand('wa');
  for (const a of A) for (const b of B) { const ab = dE(a, b); if (best && ab <= best.m) continue; for (const c of Cc) { const m = Math.min(ab, dE(a, c), dE(b, c)); if (!best || m > best.m + 1e-9) best = { m, ok: a.hex, ko: b.hex, wa: c.hex }; } }
  const semBg = c => { for (const t of [0.14, 0.1, 0.07, 0.04, 0.02, 0]) { const x = mix(bg, c, t); if (contrast(c, x) >= T.text) return x; } return bg; };
  const semLine = c => mix(bg, c, 0.4);
  const cvdMin = Math.round(best.m * 10) / 10;
  // barre de progression : remplissage = accent, piste = trait ajusté pour que remplissage / piste ≥ 3 (4,5 en AAA)
  const barFill = acc;
  const barTrack = contrast(barFill, line) >= T.ui ? line : ensureContrast(line, [barFill], T.ui);
  const xp = ensureContrast(lchToHex({ L: accL.L, C: Math.max(accL.C * 0.95, 0.05) * (o.harmony === 'monochrome' ? 0.6 : 1), h: xpHue }), [bg, s1, barTrack], Math.max(T.ui, 3));
  const tokens = { bg, s1, s2, line, line2, tx, mut, dim, acc, 'on-acc': onAcc, ok: best.ok, 'ok-bg': semBg(best.ok), 'ok-line': semLine(best.ok), ko: best.ko, 'ko-bg': semBg(best.ko), 'ko-line': semLine(best.ko),
    wa: best.wa, 'wa-bg': semBg(best.wa), 'wa-line': semLine(best.wa), 'bar-fill': barFill, 'bar-track': barTrack, xp };
  const chk = checkTokens(tokens, o.level);
  return { mode, tokens, harmony: o.harmony, level: o.level, valid: given !== null, checks: chk, cvd: { minDeltaE: cvdMin, needsIcons: best.m < CVD_MIN_DE } };
}
function pickOn(acc, bgl, h, target) {
  const dk = lchToHex({ L: 0.16, C: 0.02, h }), cands = [dk, '#FFFFFF', '#000000'];
  for (const c of cands) if (contrast(c, acc) >= target) return c;
  return contrast('#000000', acc) >= contrast('#FFFFFF', acc) ? '#000000' : '#FFFFFF';
}

/* ---------- 6 variantes classées ---------- */
// Note sur 100 : contraste (marge au-dessus des cibles), harmonie (daltonisme + écart de teinte accent / second), équilibre (chroma de l'accent, séparation fond / texte).
export function scorePalette(p) {
  const t = p.tokens, T = TARGETS[p.level] || TARGETS.aa;
  const ratios = [contrast(t.tx, t.bg) / (T.text * 2.2), contrast(t.mut, t.bg) / (T.text * 1.6), contrast(t.acc, t.bg) / (T.text * 1.5), contrast(t['bar-fill'], t['bar-track']) / (T.ui * 1.6)];
  const con = ratios.reduce((s, x) => s + Math.min(1, x), 0) / ratios.length;
  const har = Math.min(1, p.cvd.minDeltaE / 14) * 0.7 + Math.min(1, deltaE(t.acc, t.xp) / 20) * 0.3;
  const a = hexToLch(t.acc), bal = (1 - Math.min(1, Math.abs(a.C - 0.13) / 0.13)) * 0.5 + Math.min(1, Math.abs(hexToLch(t.tx).L - hexToLch(t.bg).L) / 0.7) * 0.5;
  return Math.round((con * 0.4 + har * 0.35 + bal * 0.25) * 1000) / 10;
}
export function suggest(input, opts = {}) {
  const out = Object.keys(HARMONIES).map(h => { const p = generatePalette(input, { ...opts, harmony: h }); return { ...p, score: scorePalette(p) }; });
  return out.sort((x, y) => y.score - x.score || (x.harmony < y.harmony ? -1 : 1)).slice(0, 6);
}
