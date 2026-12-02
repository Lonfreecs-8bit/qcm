// Format de thème v2 (Studio de thèmes) : un thème est une donnée, jamais du code. Ce module est PUR (aucun DOM) et sert à :
//  - valider et normaliser un thème (limites strictes, importé d'un autre membre ou non) ;
//  - encoder le pixel art (suites de pixels identiques) ;
//  - estimer le coût de performance, détecter le risque de clignotement, empreinte anti-copie ;
//  - calculer le PRIX IMPOSÉ d'un thème (même formule en SQL dans supabase/schema.sql, comparée aux mêmes jeux d'essai).
// Un thème v2 prolonge le thème perso v1 : { id, name, bg, acc, scene, intensity, image, poster, blur } + (facultatif)
//   ov (palette : couleurs modifiées à la main), type (polices), shape (formes), layers (jusqu'à 6 couches au-dessus du fond).

// Passe-droit (ADMIN200 sur l'appareil, thèmes achetés au marché) : seules les limites de TAILLE des images et GIF sont levées, jamais celles de format.
export const LIFT = { on: false };
export const setLift = on => { const was = LIFT.on; LIFT.on = !!on; return was; };
export const LIMITS = { layers: 6, frames: 24, minGrid: 16, maxW: 192, maxH: 108, pal: 16, particles: 150, local: 4e6, market: 8e5, total: 1.5e6, name: 40, stops: 4 };
export const LAYER_TYPES = ['grad', 'solid', 'img', 'pix', 'part', 'fx'];
export const BLENDS = ['normal', 'screen', 'multiply', 'overlay', 'lighten', 'soft-light'];
export const ZONES = ['all', 'top', 'bottom'];
export const REACTS = ['none', 'answer', 'streak', 'pointer', 'mood'];
export const PARTS = ['stars', 'rain', 'snow', 'petals', 'fireflies', 'bubbles', 'sparks', 'embers'];
export const FXS = ['waves', 'noise', 'scan', 'vignette', 'aurora'];
export const FONT_IDS = ['inter', 'atkinson', 'dyslexic', 'lexend', 'serif', 'system'];
export const PAL_KEYS = ['bg', 's1', 's2', 'line', 'line2', 'tx', 'mut', 'dim', 'acc', 'on', 'ok', 'wa', 'ko', 'bar', 'bt', 'cb']; // bar : barre de progression, bt : sa piste, cb : combo
export const DEFAULT_SHAPE = { r: 2, bw: 1, sh: 1, gl: 0 };

const isHex = s => typeof s === 'string' && /^#[0-9a-fA-F]{6}$/.test(s);
const hex = (s, d) => (isHex(s) ? s.toUpperCase() : d);
const int = (x, a, b, d) => { const n = Math.round(+x); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d; };
const oneOf = (x, list, d) => (list.includes(x) ? x : d);
const IMG_RE = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;

/* ---------- pixel art : suites de pixels identiques ---------- */
// Un pixel = un indice de palette 0 à 15, écrit g à v ; chaque suite = lettre + longueur. Ex. « g12h3 » = 12 pixels n°0 puis 3 pixels n°1.
const RLE_RE = /([g-v])(\d+)/g;
export function rleEncode(ix) {
  let out = '', i = 0; while (i < ix.length) { let j = i; while (j < ix.length && ix[j] === ix[i]) j++; out += String.fromCharCode(103 + (ix[i] & 15)) + (j - i); i = j; }
  return out;
}
// Renvoie un tableau d'indices de longueur n, ou null si le texte est invalide ou ne fait pas exactement n pixels.
export function rleDecode(s, n) {
  if (typeof s !== 'string' || !/^([g-v]\d+)+$/.test(s)) return null;
  const out = new Uint8Array(n); let p = 0, m; RLE_RE.lastIndex = 0;
  while ((m = RLE_RE.exec(s))) { const run = +m[2], ix = m[1].charCodeAt(0) - 103; if (run < 1 || p + run > n) return null; out.fill(ix, p, p + run); p += run; }
  return p === n ? out : null;
}

/* ---------- validation ---------- */
export function cleanLayer(l) {
  if (!l || typeof l !== 'object' || !LAYER_TYPES.includes(l.t)) return null;
  const o = { t: l.t, op: int(l.op, 0, 100, 100), spd: int(l.spd, 0, 300, 100), blur: int(l.blur, 0, 20, 0), blend: oneOf(l.blend, BLENDS, 'normal'), zone: oneOf(l.zone, ZONES, 'all'),
    react: oneOf(l.react, REACTS, 'none'), dx: int(l.dx, -50, 50, 0), dy: int(l.dy, -50, 50, 0) };
  if (l.t === 'grad') { const c = (Array.isArray(l.c) ? l.c : []).filter(isHex).slice(0, LIMITS.stops).map(x => x.toUpperCase()); if (c.length < 2) return null; Object.assign(o, { c, ang: int(l.ang, 0, 359, 180), anim: l.anim ? 1 : 0 }); }
  else if (l.t === 'solid') Object.assign(o, { c: hex(l.c, '#000000') });
  else if (l.t === 'img') { if (typeof l.src !== 'string' || !IMG_RE.test(l.src) || (l.src.length > LIMITS.local && !LIFT.on)) return null; Object.assign(o, { src: l.src, fit: oneOf(l.fit, ['cover', 'contain', 'tile'], 'cover'), pix: l.pix ? 1 : 0 }); }
  else if (l.t === 'pix') {
    const w = int(l.w, LIMITS.minGrid, LIMITS.maxW, 0), h = int(l.h, 9, LIMITS.maxH, 0); if (!w || !h) return null;
    const pal = (Array.isArray(l.pal) ? l.pal : []).slice(0, LIMITS.pal).map(c => (isHex(c) ? c.toUpperCase() : null)); if (!pal.length) return null;
    const fr = (Array.isArray(l.fr) ? l.fr : []).slice(0, LIMITS.frames); if (!fr.length) return null;
    for (const f of fr) { const d = rleDecode(f, w * h); if (!d) return null; for (let i = 0; i < d.length; i++) if (d[i] >= pal.length) return null; }
    Object.assign(o, { w, h, pal, fr: fr.slice(), fps: int(l.fps, 1, 12, 6), scale: oneOf(l.scale, ['cover', 'contain'], 'cover') });
  } else if (l.t === 'part') {
    const c = (Array.isArray(l.c) ? l.c : []).filter(isHex).slice(0, 3).map(x => x.toUpperCase());
    Object.assign(o, { k: oneOf(l.k, PARTS, 'stars'), n: int(l.n, 1, LIMITS.particles, 40), sz: int(l.sz, 1, 8, 2), c: c.length ? c : ['#FFFFFF'], wind: int(l.wind, -100, 100, 0) });
  } else if (l.t === 'fx') Object.assign(o, { k: oneOf(l.k, FXS, 'vignette'), c: hex(l.c, '#000000'), p: int(l.p, 0, 100, 50) });
  return o;
}
export function cleanShape(s) {
  if (!s || typeof s !== 'object') return null;
  const o = { r: int(s.r, 0, 3, 2), bw: int(s.bw, 1, 3, 1), sh: int(s.sh, 0, 3, 1), gl: int(s.gl, 0, 3, 0) };
  return JSON.stringify(o) === JSON.stringify(DEFAULT_SHAPE) ? null : o;
}
export function cleanType(t) {
  if (!t || typeof t !== 'object') return null;
  const o = { h: FONT_IDS.includes(t.h) ? t.h : null, b: FONT_IDS.includes(t.b) ? t.b : null, w: [400, 500, 600, 700, 800].includes(+t.w) ? +t.w : 0 };
  return o.h || o.b || o.w ? o : null;
}
export function cleanOverrides(ov) {
  if (!ov || typeof ov !== 'object') return null; const out = {};
  for (const m of ['dark', 'light']) { const src = ov[m]; if (!src || typeof src !== 'object') continue; for (const k of PAL_KEYS) if (isHex(src[k])) (out[m] ||= {})[k] = src[k].toUpperCase(); }
  return out.dark || out.light ? out : null;
}
// Extras v2 d'un thème perso (appelé par cleanCustom de themes.js). Rien d'invalide ne passe : une couche douteuse est écartée.
export function cleanExtras(c) {
  const out = {}, layers = (Array.isArray(c.layers) ? c.layers : []).slice(0, LIMITS.layers).map(cleanLayer).filter(Boolean);
  if (layers.length) out.layers = layers;
  const sh = cleanShape(c.shape), ty = cleanType(c.type), ov = cleanOverrides(c.ov); if (sh) out.shape = sh; if (ty) out.type = ty; if (ov) out.ov = ov;
  if (c.lt && isHex(c.lt.bg) && isHex(c.lt.acc)) out.lt = { bg: c.lt.bg.toUpperCase(), acc: c.lt.acc.toUpperCase() }; // graine du mode clair
  if (c.ty && typeof c.ty === 'string') out.ty = String(c.ty).slice(0, 20);
  return out;
}
export const bytesOf = t => { try { return JSON.stringify(t).length; } catch (e) { return Infinity; } };
export const hasV2 = t => !!(t && (t.layers || t.shape || t.type || t.ov || t.lt));

/* ---------- profil, coût de performance, prix ---------- */
// Profil : les quelques nombres entiers dont dépendent le coût et le prix (même calcul côté SQL : qcm_theme_profile).
export function profile(t) {
  const L = t.layers || [], img = t.image || '', pix = L.filter(l => l.t === 'pix'), kb = s => Math.floor((s.length * 3 / 4) / 1024);
  const imgs = L.filter(l => l.t === 'img');
  const frames = l => l.fr.length;
  const pixAnim = pix.filter(l => frames(l) > 1);
  const pixPerf = pix.reduce((a, l) => a + (frames(l) > 1 ? Math.floor(l.w * l.h * l.fps / 2000) : Math.floor(l.w * l.h / 8000)), 0);
  const gifN = (/^data:image\/gif/.test(img) ? 1 : 0) + imgs.filter(l => /^data:image\/gif/.test(l.src)).length;
  const p = {
    L: L.length, scene: t.scene ? 1 : 0, img: img ? 1 : 0, gif: gifN, imgKb: kb(img) + imgs.reduce((a, l) => a + kb(l.src), 0),
    pixCells: pix.reduce((a, l) => a + l.w * l.h * frames(l), 0), pixAnim: pixAnim.length, pixPerf,
    partN: L.filter(l => l.t === 'part').reduce((a, l) => a + l.n, 0), fx: L.filter(l => l.t === 'fx').length, react: L.filter(l => l.react && l.react !== 'none').length,
    shape: t.shape ? 1 : 0, type: t.type ? 1 : 0, ov: Object.values(t.ov || {}).reduce((a, m) => a + Object.keys(m).length, 0),
  };
  p.perf = 2 * p.L + 8 * p.scene + 4 * p.img + 8 * p.gif + p.pixPerf + Math.floor(p.partN / 3) + 6 * p.fx;
  return p;
}
export const PERF = { heavy: 60, max: 110 };
export const perfLevel = perf => (perf >= PERF.max ? 'trop lourd' : perf >= PERF.heavy ? 'lourd' : perf >= 30 ? 'moyen' : 'léger');
// Prix imposé (pièces). Il ne dépend que du contenu du thème : pas de négociation, pas de surprise. Un thème lourd vaut moins (−15 %).
export function priceBreakdown(t) {
  const p = profile(t), lines = [['Base', 40]];
  const add = (label, v) => { if (v > 0) lines.push([label, v]); };
  add('Couches', 14 * p.L); add('Scène animée', 18 * p.scene); add('Image de fond', 14 * p.img); add('GIF animé', 16 * p.gif); add('Poids des images', Math.min(50, Math.floor(p.imgKb / 16)));
  add('Pixel art', Math.min(90, Math.floor(p.pixCells / 1500))); add('Pixel art animé', 10 * p.pixAnim); add('Particules', Math.min(40, Math.floor(p.partN / 5))); add('Effets', 8 * p.fx);
  add('Réactions', Math.min(24, 8 * p.react)); add('Formes', 10 * p.shape); add('Polices', 6 * p.type); add('Palette retouchée', Math.min(20, 2 * p.ov));
  let sum = lines.reduce((a, l) => a + l[1], 0);
  if (p.perf >= PERF.heavy) { const cut = sum - Math.floor(sum * 85 / 100); lines.push(['Thème lourd (−15 %)', -cut]); sum -= cut; }
  const price = Math.min(600, Math.max(50, Math.floor((sum + 5) / 10) * 10));
  return { price, lines, sum, profile: p };
}
export const price = t => priceBreakdown(t).price;

/* ---------- clignotement (photosensibilité) ---------- */
const lum = h => { const n = parseInt(h.slice(1), 16), f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); };
// Luminances moyennes d'une suite d'images (0..1) et délai entre images (ms) : trop de flashs par seconde ?
export function flashCount(lums, delayMs, thr = 0.2) {
  if (lums.length < 2) return 0; let n = 0; for (let i = 1; i < lums.length; i++) if (Math.abs(lums[i] - lums[i - 1]) >= thr) n++;
  const secs = (lums.length * delayMs) / 1000; return secs ? n / secs : 0;
}
// Pixel art animé : la luminance moyenne de chaque image vient de sa palette. Renvoie { ok, reasons } (trois flashs par seconde au plus).
export function flashCheck(t) {
  const reasons = [];
  for (const l of t.layers || []) {
    if (l.t === 'pix' && l.fr.length > 1) {
      const lums = l.fr.map(f => { const d = rleDecode(f, l.w * l.h); let s = 0, n = 0; for (const v of d) { const c = l.pal[v]; if (c) { s += lum(c); n++; } } return n ? s / n : 0; });
      if (flashCount(lums, 1000 / l.fps) > 3) reasons.push('Un pixel art change trop brutalement de luminosité (plus de 3 flashs par seconde).');
    }
    if (l.t === 'fx' && l.k === 'noise' && l.p > 85 && l.op > 85) reasons.push('Le bruit plein écran est trop fort.');
    if (l.t === 'part' && l.k === 'sparks' && l.n > 120 && l.spd > 220) reasons.push('Trop d\'étincelles rapides.');
  }
  return { ok: !reasons.length, reasons };
}

/* ---------- empreinte anti-copie ---------- */
const h32 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(16).padStart(8, '0'); };
// Empreinte du contenu visuel (pas du nom, ni de l'identifiant) : deux thèmes identiques ont la même.
export function fingerprint(t) {
  const core = { bg: t.bg, acc: t.acc, scene: t.scene || null, image: t.image ? h32(t.image) : null, ov: t.ov || null, shape: t.shape || null, type: t.type || null,
    layers: (t.layers || []).map(l => ({ ...l, src: l.src ? h32(l.src) : undefined, fr: l.fr ? l.fr.map(h32) : undefined })) };
  return h32(JSON.stringify(core)) + h32(JSON.stringify(core).split('').reverse().join(''));
}

/* ---------- modèles de départ ---------- */
export const TEMPLATES = [
  { id: 'tpl-neon', name: 'Néon nocturne', bg: '#0B0A1E', acc: '#FF3CAC', layers: [{ t: 'grad', c: ['#0B0A1E', '#2B0F4F', '#0B0A1E'], ang: 200, anim: 1, op: 100 }, { t: 'fx', k: 'scan', c: '#000000', p: 30, op: 40 }, { t: 'part', k: 'sparks', n: 30, sz: 2, c: ['#FF3CAC', '#3CF0FF'], react: 'answer', op: 80 }], shape: { r: 1, bw: 2, sh: 2, gl: 1 } },
  { id: 'tpl-aurore', name: 'Aurore douce', bg: '#0C1A24', acc: '#6FE3C0', layers: [{ t: 'fx', k: 'aurora', c: '#6FE3C0', p: 60, op: 70 }, { t: 'part', k: 'stars', n: 60, sz: 1, c: ['#FFFFFF'], op: 80 }] },
  { id: 'tpl-pluie', name: 'Pluie de fenêtre', bg: '#10151C', acc: '#8AB4FF', layers: [{ t: 'grad', c: ['#10151C', '#1B2633'], ang: 180 }, { t: 'part', k: 'rain', n: 90, sz: 1, c: ['#8AB4FF'], wind: 20, op: 70 }, { t: 'fx', k: 'vignette', c: '#000000', p: 55, op: 80 }] },
  { id: 'tpl-sakura', name: 'Pétales', bg: '#FFF3F7', acc: '#E0457B', layers: [{ t: 'grad', c: ['#FFF3F7', '#FFD9E6'], ang: 160 }, { t: 'part', k: 'petals', n: 36, sz: 3, c: ['#FFB3CF', '#FF8FB7'], wind: 30, op: 90 }] },
  { id: 'tpl-braises', name: 'Braises', bg: '#140A08', acc: '#FF8A3C', layers: [{ t: 'grad', c: ['#140A08', '#3A140A'], ang: 0 }, { t: 'part', k: 'embers', n: 60, sz: 2, c: ['#FF8A3C', '#FFD27A'], react: 'streak', op: 90 }, { t: 'fx', k: 'vignette', c: '#000000', p: 60 }] },
];
