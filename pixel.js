// Pixel art : fonctions pures sur des tampons d'indices de palette (Uint8Array w×h, indice 0 à 15).
// Sert à l'éditeur du Studio (outils de dessin) et à l'import d'une photo ou d'un GIF (réduction + palette de 16 couleurs au plus).
import { rleEncode, rleDecode, LIMITS } from './themev2.js';

const hx = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
export const rgbOf = h => { const n = parseInt(String(h).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

/* ---------- réduction d'une image (moyenne par zones : net, sans escalier) ---------- */
export function downscale(rgba, sw, sh, tw, th) {
  const out = new Uint8ClampedArray(tw * th * 4);
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const x0 = Math.floor(x * sw / tw), x1 = Math.max(x0 + 1, Math.floor((x + 1) * sw / tw)), y0 = Math.floor(y * sh / th), y1 = Math.max(y0 + 1, Math.floor((y + 1) * sh / th));
    let r = 0, g = 0, b = 0, a = 0, n = 0;
    for (let yy = y0; yy < y1 && yy < sh; yy++) for (let xx = x0; xx < x1 && xx < sw; xx++) { const i = (yy * sw + xx) * 4, al = rgba[i + 3]; r += rgba[i] * al; g += rgba[i + 1] * al; b += rgba[i + 2] * al; a += al; n++; }
    const o = (y * tw + x) * 4; if (a > 0) { out[o] = r / a; out[o + 1] = g / a; out[o + 2] = b / a; } out[o + 3] = n ? a / n : 0;
  }
  return out;
}
// Taille de la grille pour une image (sw × sh) : le grand côté vaut `long` pixels, au plus 192 × 108.
export function gridFor(sw, sh, long = 96) {
  const k = long / Math.max(sw, sh); let w = Math.max(LIMITS.minGrid, Math.round(sw * k)), h = Math.max(9, Math.round(sh * k));
  w = Math.min(LIMITS.maxW, w); h = Math.min(LIMITS.maxH, h); return [w, h];
}

/* ---------- palette : coupe médiane ---------- */
// colors : tableau de [r, g, b] (éventuellement très long). Renvoie au plus n couleurs représentatives.
export function medianCut(colors, n) {
  if (!colors.length) return [];
  let boxes = [colors];
  const range = b => { let mn = [255, 255, 255], mx = [0, 0, 0]; for (const c of b) for (let k = 0; k < 3; k++) { if (c[k] < mn[k]) mn[k] = c[k]; if (c[k] > mx[k]) mx[k] = c[k]; } return mx.map((v, k) => v - mn[k]); };
  while (boxes.length < n) {
    let bi = -1, bs = 0, bk = 0;
    boxes.forEach((b, i) => { if (b.length < 2) return; const r = range(b), k = r.indexOf(Math.max(...r)), s = r[k] * Math.sqrt(b.length); if (s > bs) { bs = s; bi = i; bk = k; } });
    if (bi < 0) break;
    const b = boxes[bi].slice().sort((p, q) => p[bk] - q[bk]), mid = b.length >> 1; boxes.splice(bi, 1, b.slice(0, mid), b.slice(mid));
  }
  return boxes.map(b => { const s = [0, 0, 0]; for (const c of b) for (let k = 0; k < 3; k++) s[k] += c[k]; return s.map(v => v / b.length); });
}
const nearest = (pal, r, g, b) => { let bi = 0, bd = Infinity; for (let i = 0; i < pal.length; i++) { const p = pal[i]; if (!p) continue; const d = (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2; if (d < bd) { bd = d; bi = i; } } return bi; };
// frames : [Uint8ClampedArray RGBA w×h]. Palette commune à toutes les images ; indice de la transparence = la première entrée null si besoin.
export function quantize(frames, w, h, maxColors = 16, alphaThr = 128) {
  const samples = []; let transparent = false;
  for (const f of frames) for (let i = 0; i < f.length; i += 4) { if (f[i + 3] < alphaThr) { transparent = true; continue; } if ((i >> 2) % 3 === 0 || frames.length === 1) samples.push([f[i], f[i + 1], f[i + 2]]); }
  const k = Math.max(1, Math.min(LIMITS.pal, maxColors) - (transparent ? 1 : 0)), cols = medianCut(samples.length > 40000 ? samples.filter((_, i) => i % Math.ceil(samples.length / 40000) === 0) : samples, k);
  const pal = cols.map(c => c.map(Math.round)), palOut = transparent ? [null, ...pal] : pal, off = transparent ? 1 : 0;
  const ixs = frames.map(f => { const ix = new Uint8Array(w * h); for (let p = 0; p < w * h; p++) { const i = p * 4; ix[p] = f[i + 3] < alphaThr ? 0 : off + nearest(pal, f[i], f[i + 1], f[i + 2]); } return ix; });
  return { pal: palOut.map(c => (c ? hx(...c) : null)), frames: ixs };
}
// Import : une ou plusieurs images RGBA de taille sw × sh -> couche pixel art (grille tw × th).
export function layerFromImages(images, sw, sh, { long = 96, colors = 16, fps = 6 } = {}) {
  const [w, h] = gridFor(sw, sh, long), small = images.slice(0, LIMITS.frames).map(f => downscale(f, sw, sh, w, h)), q = quantize(small, w, h, colors);
  return { t: 'pix', w, h, pal: q.pal, fr: q.frames.map(rleEncode), fps, op: 100, spd: 100, blur: 0, blend: 'normal', zone: 'all', react: 'none', dx: 0, dy: 0, scale: 'cover' };
}

/* ---------- outils de dessin (sur un tampon d'indices) ---------- */
export const blank = (w, h, c = 0) => new Uint8Array(w * h).fill(c);
export const decodeFrames = layer => layer.fr.map(f => rleDecode(f, layer.w * layer.h));
export const encodeFrames = frames => frames.map(rleEncode);
export function put(ix, w, h, x, y, c, mirror = 0) {
  const set = (xx, yy) => { if (xx >= 0 && yy >= 0 && xx < w && yy < h) ix[yy * w + xx] = c; };
  set(x, y); if (mirror & 1) set(w - 1 - x, y); if (mirror & 2) set(x, h - 1 - y); if ((mirror & 3) === 3) set(w - 1 - x, h - 1 - y);
}
export function line(ix, w, h, x0, y0, x1, y1, c, mirror = 0) {
  let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy;
  for (;;) { put(ix, w, h, x0, y0, c, mirror); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}
export function rect(ix, w, h, x0, y0, x1, y1, c, filled = false, mirror = 0) {
  const [a, b] = [Math.min(x0, x1), Math.max(x0, x1)], [d, e] = [Math.min(y0, y1), Math.max(y0, y1)];
  for (let y = d; y <= e; y++) for (let x = a; x <= b; x++) if (filled || x === a || x === b || y === d || y === e) put(ix, w, h, x, y, c, mirror);
}
export function ellipse(ix, w, h, x0, y0, x1, y1, c, filled = false, mirror = 0) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = Math.abs(x1 - x0) / 2 + 0.5, ry = Math.abs(y1 - y0) / 2 + 0.5;
  for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) {
    const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (filled ? d <= 1 : d <= 1 && d > ((rx - 1) / rx) ** 2 * 0.85 - 0.0001 + (ry < 2 ? 0 : 0)) put(ix, w, h, x, y, c, mirror);
  }
}
// Seau : remplit la zone de même indice (4 voisins). Renvoie le nombre de pixels changés.
export function fill(ix, w, h, x, y, c) {
  if (x < 0 || y < 0 || x >= w || y >= h) return 0; const from = ix[y * w + x]; if (from === c) return 0;
  const st = [[x, y]]; let n = 0;
  while (st.length) { const [px, py] = st.pop(); if (px < 0 || py < 0 || px >= w || py >= h || ix[py * w + px] !== from) continue; ix[py * w + px] = c; n++; st.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]); }
  return n;
}
export function shift(ix, w, h, dx, dy, wrap = true) {
  const out = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let nx = x + dx, ny = y + dy; if (wrap) { nx = (nx % w + w) % w; ny = (ny % h + h) % h; } else if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; out[ny * w + nx] = ix[y * w + x]; }
  return out;
}
export function replaceIndex(ix, from, to) { let n = 0; for (let i = 0; i < ix.length; i++) if (ix[i] === from) { ix[i] = to; n++; } return n; }
export function flip(ix, w, h, horizontal = true) { const out = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[(horizontal ? y * w + (w - 1 - x) : (h - 1 - y) * w + x)] = ix[y * w + x]; return out; }
// Redimensionne la grille en gardant le dessin (rogne ou complète avec l'indice c).
export function resize(ix, w, h, nw, nh, c = 0) { const out = blank(nw, nh, c); for (let y = 0; y < Math.min(h, nh); y++) for (let x = 0; x < Math.min(w, nw); x++) out[y * nw + x] = ix[y * w + x]; return out; }
// Tampon d'indices -> RGBA pour un canvas ; onion : image précédente en transparence (papier calque).
export function toRGBA(ix, pal, w, h, onion = null, bgA = 0) {
  const out = new Uint8ClampedArray(w * h * 4), rgb = pal.map(c => (c ? rgbOf(c) : null));
  for (let i = 0; i < w * h; i++) {
    const c = rgb[ix[i]], o = i * 4;
    if (c) { out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255; }
    else if (onion && rgb[onion[i]]) { const q = rgb[onion[i]]; out[o] = q[0]; out[o + 1] = q[1]; out[o + 2] = q[2]; out[o + 3] = 70; }
    else out[o + 3] = bgA;
  }
  return out;
}
