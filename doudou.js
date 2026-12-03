// Doudou, le compagnon : un petit cœur original (deux vaisseaux sur le dessus), dessiné en pixel art, qui grandit avec ton niveau,
// porte des accessoires achetés avec tes pièces, change d'humeur et réagit à tes réponses. Rien n'est chargé : tout est dessiné ici.
import { ACCESSORIES } from './themes.js';
import { ACC_ITEMS, SLOTS, find as catFind, RARITY_NAME } from './catalog.js';
export const ACC_ALL = [...ACCESSORIES, ...ACC_ITEMS];
import * as Drag from './drag.js';
import * as Anim from './anim.js';
import * as Brain from './doudou-brain.js';

let C = null;
export const init = ctx => { C = ctx; };
export const STAGES = [
  { lv: 1, name: 'Bébé cœur' }, { lv: 3, name: 'Petit cœur' }, { lv: 6, name: 'Cœur battant' },
  { lv: 10, name: 'Cœur en blouse' }, { lv: 15, name: 'Cœur interne' }, { lv: 25, name: 'Cœur doyen' },
];
export const stageOf = lv => { let k = 0; STAGES.forEach((s, i) => { if (lv >= s.lv) k = i; }); return k; };

/* ---------- dessin ---------- */
const PAL = {
  body: '#FF6F8E', hi: '#FFB8C8', out: '#6E1832', cheek: '#FF9FB8', aorta: '#FF8FA8', pulm: '#86B4FF', white: '#FFFFFF', coat: '#F4F6FA', coatSh: '#C9D2E0',
  steth: '#8A93A3', stethHi: '#D5DAE2', gold: '#F2C23B', goldSh: '#B8860B', dark: '#2A2230',
};
const W = 40, H = 40;
function heartMask(w, h) {
  const m = [];
  for (let y = 0; y < h; y++) { m[y] = []; for (let x = 0; x < w; x++) { const u = ((x + 0.5 - w / 2) / (w / 2)) * 1.2, v = 1.26 - ((y + 0.5) / h) * 2.34; m[y][x] = (u * u + v * v - 1) ** 3 - u * u * v ** 3 <= 0; } }
  return m;
}
const MASKS = {};
// state : { stage, equip: { head, eyes, neck, hand }, mood, t (s), jump (0..1), blink }
export function draw(g, st) {
  const stage = st.stage || 0, size = [16, 18, 20, 22, 24, 26][stage], hh = Math.round(size * 0.9);
  const mask = MASKS[size] ||= heartMask(size, hh);
  const bob = Math.round(Math.sin(st.t * 2) * 1) - Math.round((st.jump || 0) * 8);
  const x0 = Math.round((W - size) / 2) + (st.shake ? Math.round(Math.sin(st.t * 40) * 1) : 0), y0 = H - hh - 6 + bob;
  const px = (x, y, c) => { g.fillStyle = c; g.fillRect(x0 + x, y0 + y, 1, 1); };
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x0 + x, y0 + y, w, h); };
  const eq = st.equip || {}, cx = Math.floor(size / 2), sk = skinPal(eq.skin, st.t || 0), BODY = sk ? sk.body : PAL.body, HI = sk ? sk.hi : PAL.hi;
  g.clearRect(0, 0, W, H);
  // ombre
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x0 + 3, H - 5, size - 6, 1);
  // cape (derrière le corps)
  if (eq.neck === 'acc-cape') { for (let y = Math.round(hh * 0.35); y < hh + 2; y++) { const w = Math.round(size * 0.55 + (y / hh) * size * 0.35); rect(cx - Math.floor(w / 2), y, w, 1, y % 5 === 0 ? '#4B2A7A' : '#5E3594'); } }
  if (eq.back) backSprite(rect, eq.back, cx, hh, st.t || 0);
  // vaisseaux
  const tube = (x, y1, y2, c) => { for (let y = y1; y <= y2; y++) { px(x - 1, y, PAL.out); px(x, y, c); px(x + 1, y, c); px(x + 2, y, PAL.out); } rect(x - 1, y1 - 1, 4, 1, PAL.out); };
  tube(cx - 3, -4, 2, PAL.aorta); px(cx - 1, -5, PAL.out); px(cx, -5, PAL.out); px(cx - 1, -4, PAL.aorta); px(cx, -4, PAL.out);
  tube(cx + 1, -3, 2, PAL.pulm);
  // pieds et bras
  if (stage >= 1) { rect(cx - 5, hh - 1, 3, 2, PAL.out); rect(cx + 2, hh - 1, 3, 2, PAL.out); }
  const armY = Math.round(hh * 0.5);
  if (stage >= 2) { rect(-2, armY, 3, 2, PAL.out); rect(size - 1, armY, 3, 2, PAL.out); px(-1, armY, BODY); px(size, armY, BODY); }
  // corps
  for (let y = 0; y < hh; y++) for (let x = 0; x < size; x++) {
    if (!mask[y][x]) continue;
    const edge = !mask[y - 1]?.[x] || !mask[y + 1]?.[x] || !mask[y][x - 1] || !mask[y][x + 1];
    px(x, y, edge ? PAL.out : (x > 1 && x < size * 0.35 && y > 1 && y < hh * 0.35) ? HI : BODY);
  }
  // blouse (col blanc et revers) à partir du stade 3
  if (stage >= 3) for (let y = Math.round(hh * 0.62); y < hh - 1; y++) for (let x = 0; x < size; x++) { if (!mask[y][x] || !mask[y][x - 1] || !mask[y][x + 1] || !mask[y + 1]?.[x]) continue; const d = Math.abs(x + 0.5 - size / 2); if (d > (y - hh * 0.62) * 0.9 + 1) px(x, y, (x + y) % 7 ? PAL.coat : PAL.coatSh); }
  // stéthoscope à partir du stade 4
  if (stage >= 4) { const sy = Math.round(hh * 0.58); for (let x = cx - 6; x <= cx + 6; x++) { const y = sy + Math.round(((x - cx) / 6) ** 2 * 3); px(x, y, PAL.steth); } px(cx + 6, sy + 4, PAL.stethHi); px(cx + 6, sy + 5, PAL.steth); px(cx + 5, sy + 5, PAL.steth); }
  // visage
  const ey = Math.round(hh * 0.4), exL = cx - 4, exR = cx + 3, mood = st.mood || 'happy';
  if (st.blink || mood === 'sleepy') { rect(exL, ey, 2, 1, PAL.out); rect(exR, ey, 2, 1, PAL.out); }
  else if (mood === 'party' || mood === 'proud') { px(exL, ey, PAL.out); px(exL + 1, ey - 1, PAL.out); px(exL + 2, ey, PAL.out); px(exR - 1, ey, PAL.out); px(exR, ey - 1, PAL.out); px(exR + 1, ey, PAL.out); }
  else { for (const ex of [exL, exR]) { rect(ex, ey - 1, 2, 2, PAL.out); px(ex + 1, ey - 1, PAL.white); } if (mood === 'worried') { px(exL - 1, ey - 3, PAL.out); px(exL, ey - 3, PAL.out); px(exR + 1, ey - 3, PAL.out); px(exR + 2, ey - 3, PAL.out); } }
  rect(exL - 2, ey + 2, 2, 1, PAL.cheek); rect(exR + 2, ey + 2, 2, 1, PAL.cheek);
  if (mood === 'happy' || mood === 'party' || mood === 'proud') { px(cx - 2, ey + 2, PAL.out); px(cx - 1, ey + 3, PAL.out); px(cx, ey + 3, PAL.out); px(cx + 1, ey + 2, PAL.out); }
  else if (mood === 'worried') { px(cx - 1, ey + 3, PAL.out); px(cx, ey + 3, PAL.out); px(cx - 2, ey + 4, PAL.out); px(cx + 1, ey + 4, PAL.out); }
  else { px(cx - 1, ey + 3, PAL.out); px(cx, ey + 3, PAL.out); }
  // lunettes rondes du doyen (si pas d'accessoire pour les yeux) + étoile
  if (stage >= 5 && !eq.eyes) { ring(px, exL, ey, '#3A3A48'); ring(px, exR, ey, '#3A3A48'); }
  if (stage >= 5) { px(cx + 5, Math.round(hh * 0.72), PAL.gold); px(cx + 4, Math.round(hh * 0.72), PAL.goldSh); }
  // accessoires
  if (eq.eyes) { if (EYES[eq.eyes]) EYES[eq.eyes](px, rect, exL, exR, ey); else sprite(px, eq.eyes, { eyes: [exL, exR, ey] }); }
  if (eq.neck && eq.neck !== 'acc-cape') { if (NECK[eq.neck]) NECK[eq.neck](px, rect, cx, hh, size); else sprite(px, eq.neck, { x: cx, y: Math.round(hh * 0.6) }); }
  if (eq.head) { if (HEAD[eq.head]) HEAD[eq.head](px, rect, cx, size); else sprite(px, eq.head, { x: cx, top: 0 }); }
  if (eq.hand) { if (HAND[eq.hand]) HAND[eq.hand](px, rect, size, armY, st.t); else sprite(px, eq.hand, { x: size + 1, hand: armY }); }
  if (eq.aura) aura(g, eq.aura, st.t || 0, x0, y0, size, hh);
  if (st.emblem) emblem(g, st.emblem);
}
/* ---------- accessoires du catalogue : dessins en pixels, dos, auras animées, pelages ---------- */
const hslHex = (h, sat, l) => { sat /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = sat * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return '#' + [f(0), f(8), f(4)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); };
// Couleurs du corps d'un pelage (certains changent avec le temps : arc-en-ciel, glitch). null = pelage normal.
export function skinPal(id, t) {
  const it = id && catFind(id); if (!it || it.slot !== 'skin') return null;
  let { body, hi } = it.pal;
  if (it.anim === 'rainbow') { const h = (t * 70) % 360; body = hslHex(h, 85, 62); hi = hslHex((h + 30) % 360, 90, 86); }
  else if (it.anim === 'glitch' && Math.floor(t * 7) % 7 === 6) { [body, hi] = [hi, body]; }
  return { body, hi };
}
// opts : { x, top } tête (centré, au-dessus) · { x, y } cou · { x, hand } main · { eyes: [gauche, droite, y] } yeux
function sprite(px, id, o) {
  const it = catFind(id); if (!it || !it.spr) return; const rows = it.spr, w = rows[0].length, h = rows.length;
  const put = (x0, y0) => rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = row[i]; if (c !== '.' && it.pal[c]) px(x0 + i, y0 + j, it.pal[c]); } });
  if (o.eyes) { const [l, r, y] = o.eyes; if (it.perEye) { put(l + 1 - Math.floor(w / 2), y - Math.floor(h / 2)); put(r + 1 - Math.floor(w / 2), y - Math.floor(h / 2)); } else put(Math.round((l + r + 1) / 2 - w / 2), y - Math.floor(h / 2)); return; }
  if (o.hand != null) { put(o.x, o.hand - h + 2); return; }
  if (o.top != null) { put(o.x - Math.floor(w / 2) + (it.ox || 0), -h + (it.oy ?? 1)); if (it.glow) { px(o.x - Math.floor(w / 2) + 1, -h - 1, it.glow); } return; }
  put(o.x - Math.floor(w / 2), o.y);
}
// Dos : dessiné derrière le corps (ailes qui battent, cape, sac).
function backSprite(rect, id, cx, hh, t) {
  const it = catFind(id); if (!it || !it.spr) return; const rows = it.spr, w = rows[0].length, flap = it.flap ? Math.round(Math.sin(t * 4)) : 0, y0 = Math.round(hh * (it.oy ?? 0.1)) + flap;
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = row[i]; if (c !== '.' && it.pal[c]) rect(cx - Math.floor(w / 2) + i, y0 + j, 1, 1, it.pal[c]); } });
}
// Aura : petites particules qui montent, tombent ou dansent autour de Doudou (position fixée par le temps : aucune mémoire).
function aura(g, id, t, x0, y0, size, hh) {
  const it = catFind(id); if (!it || !it.aura) return; const kind = it.aura, cols = it.pal.c, n = kind === 'fire' ? 11 : 8;
  for (let i = 0; i < n; i++) {
    const sp = kind === 'fire' ? 1.1 : kind === 'sparkle' ? 0.9 : 0.5, ph = (t * sp + i / n) % 1, col = cols[i % cols.length], a = Math.sin(ph * Math.PI);
    let x = x0 + size / 2, y;
    if (kind === 'petals' || kind === 'snow') { x += Math.sin(i * 2.1 + ph * 6) * size * 0.75; y = y0 - 8 + ph * (hh + 14); }
    else if (kind === 'fire') { x += (i / n - 0.5) * size * 1.3 + Math.sin(t * 6 + i); y = y0 + hh + 1 - ph * hh * 0.8; }
    else { x += Math.sin(i * 2.4 + t * 0.9) * size * 0.8; y = y0 + hh - ph * (hh + 10); }
    x = Math.round(x); y = Math.round(y); g.globalAlpha = Math.max(0, Math.min(1, a * 1.4)); g.fillStyle = col;
    if (kind === 'hearts') { g.fillRect(x, y, 1, 1); g.fillRect(x + 2, y, 1, 1); g.fillRect(x, y + 1, 3, 1); g.fillRect(x + 1, y + 2, 1, 1); }
    else if (kind === 'stars' || kind === 'sparkle') { g.fillRect(x, y, 1, 1); if (a > 0.5) { g.fillRect(x - 1, y, 1, 1); g.fillRect(x + 1, y, 1, 1); g.fillRect(x, y - 1, 1, 1); g.fillRect(x, y + 1, 1, 1); } }
    else if (kind === 'notes') { g.fillRect(x + 1, y, 1, 4); g.fillRect(x, y + 3, 2, 1); g.fillRect(x + 2, y, 1, 1); }
    else if (kind === 'petals') { g.fillRect(x, y, 2, 1); g.fillRect(x + 1, y + 1, 1, 1); }
    else if (kind === 'snow') { g.fillRect(x, y, 1, 1); if (i % 2) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } }
    else if (kind === 'fire') { g.fillRect(x, y, 1, 2); if (a > 0.6) g.fillRect(x, y - 1, 1, 1); }
  }
  g.globalAlpha = 1;
}
// Emblème de la voie choisie (en haut à droite) : étoile (petit major), horloge (chrono), loupe (explorateur), bouclier (roc), éclair.
const EMB = {
  star: ['..#..', '.###.', '#####', '.#.#.', '#...#'], clock: ['.###.', '#.#.#', '#.##.', '#...#', '.###.'], lens: ['.##..', '#..#.', '#..#.', '.###.', '....#'],
  shield: ['#####', '#.#.#', '#.#.#', '.#.#.', '..#..'], bolt: ['..##.', '.##..', '####.', '..##.', '.##..'],
};
function emblem(g, kind) { const m = EMB[kind]; if (!m) return; m.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '#') return; g.fillStyle = PAL.goldSh; g.fillRect(33 + x, 3 + y, 1, 1); g.fillStyle = PAL.gold; g.fillRect(33 + x, 2 + y, 1, 1); })); }
function ring(px, x, y, c) { for (const [dx, dy] of [[-1, -2], [0, -2], [1, -2], [2, -2], [-2, -1], [3, -1], [-2, 0], [3, 0], [-1, 1], [0, 1], [1, 1], [2, 1]]) px(x + dx, y + dy, c); }
const HEAD = {
  'acc-calot': (px, rect, cx, w) => { rect(cx - 7, -3, 14, 3, '#3E8EF7'); rect(cx - 8, -1, 16, 1, '#2B6CD0'); px(cx - 3, -2, '#9CC4FF'); px(cx + 2, -3, '#9CC4FF'); },
  'acc-bandeau': (px, rect, cx, w) => { rect(1, 2, w - 2, 2, '#E5484D'); px(w - 2, 4, '#E5484D'); px(w - 1, 5, '#E5484D'); },
  'acc-casquette': (px, rect, cx) => { rect(cx - 6, -3, 12, 3, '#2F9E6E'); rect(cx - 6, -1, 15, 1, '#237A55'); px(cx, -4, '#237A55'); },
  'acc-bonnet': (px, rect, cx) => { rect(cx - 7, -3, 14, 4, '#8E5CE6'); for (let x = cx - 7; x < cx + 7; x += 2) px(x, 0, '#B794F6'); rect(cx - 1, -6, 3, 3, '#FFFFFF'); },
  'acc-fleur': (px, rect, cx, w) => { const x = 3, y = 1; for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) px(x + dx, y + dy, '#FFD1E8'); px(x, y, '#F2C23B'); },
  'acc-couronne': (px, rect, cx) => { rect(cx - 6, -3, 12, 3, PAL.gold); for (const dx of [-6, -2, 2, 5]) { px(cx + dx, -4, PAL.gold); px(cx + dx, -5, PAL.gold); } px(cx - 2, -2, '#E5484D'); px(cx + 2, -2, '#3E8EF7'); rect(cx - 6, -1, 12, 1, PAL.goldSh); },
};
const EYES = {
  'acc-lunettes': (px, rect, l, r, y) => { ring(px, l, y, '#2A2230'); ring(px, r, y, '#2A2230'); px(l + 3, y - 1, '#2A2230'); px(r - 1, y - 1, '#2A2230'); },
  'acc-soleil': (px, rect, l, r, y) => { rect(l - 1, y - 2, 4, 3, '#1A1A22'); rect(r - 1, y - 2, 4, 3, '#1A1A22'); rect(l + 3, y - 1, r - l - 4, 1, '#1A1A22'); px(l, y - 2, '#5A5A70'); px(r, y - 2, '#5A5A70'); },
  'acc-loupe': (px, rect, l, r, y) => { ring(px, r, y, PAL.gold); for (let k = 1; k < 6; k++) px(r + 3, y + 1 + k, PAL.goldSh); },
};
const NECK = {
  'acc-echarpe': (px, rect, cx, hh, w) => { const y = Math.round(hh * 0.58); rect(3, y, w - 6, 2, '#E5484D'); rect(cx + 2, y + 2, 2, 4, '#C2373C'); },
  'acc-papillon': (px, rect, cx, hh) => { const y = Math.round(hh * 0.6); rect(cx - 3, y, 2, 3, '#3E8EF7'); rect(cx + 1, y, 2, 3, '#3E8EF7'); rect(cx - 1, y + 1, 2, 1, '#2B6CD0'); },
  'acc-medaille': (px, rect, cx, hh) => { const y = Math.round(hh * 0.52); px(cx - 2, y, '#3E8EF7'); px(cx - 1, y + 1, '#3E8EF7'); px(cx + 1, y + 1, '#E5484D'); px(cx + 2, y, '#E5484D'); rect(cx - 1, y + 2, 3, 3, PAL.gold); px(cx, y + 3, PAL.goldSh); },
};
const HAND = {
  'acc-cafe': (px, rect, w, ay) => { rect(w + 1, ay - 3, 4, 4, '#F4F6FA'); px(w + 5, ay - 2, '#F4F6FA'); rect(w + 1, ay - 3, 4, 1, '#6B4226'); px(w + 2, ay - 5, '#C9D2E0'); px(w + 3, ay - 6, '#C9D2E0'); },
  'acc-livre': (px, rect, w, ay) => { rect(w + 1, ay - 4, 5, 6, '#2F9E6E'); rect(w + 2, ay - 3, 1, 4, '#F4F6FA'); },
  'acc-crayon': (px, rect, w, ay) => { for (let k = 0; k < 6; k++) px(w + 1 + k, ay - k, k < 1 ? '#2A2230' : k < 2 ? '#F2C9A0' : '#F2C23B'); px(w + 6, ay - 6, '#FF9FB8'); },
  'acc-steth': (px, rect, w, ay) => { for (let k = 0; k < 5; k++) px(w + 1 + (k % 2), ay - k, PAL.gold); rect(w + 1, ay - 7, 3, 3, PAL.gold); px(w + 2, ay - 6, '#FFF1B0'); },
  'acc-ballon': (px, rect, w, ay, t) => { const sw = Math.round(Math.sin(t * 1.5)); for (let k = 0; k < 10; k++) px(w + 2 + (k > 6 ? sw : 0), ay - k, '#C9D2E0'); const bx = w + 1 + sw, by = ay - 16; for (const [dx, dy] of [[1, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [2, 2], [3, 2], [2, 3]]) px(bx + dx, by + dy, '#E5484D'); px(bx + 1, by + 1, '#FF9FB8'); },
};

/* ---------- humeur et phrases ---------- */
export function mood(ctx) {
  const h = new Date().getHours();
  if (ctx.party) return 'party';
  if (!ctx.today && (h >= 21 || h < 7)) return 'sleepy';
  if (ctx.due > 60) return 'worried';
  if (ctx.today && ctx.streak >= 3) return 'proud';
  return ctx.today ? 'happy' : 'sleepy';
}
const pickOne = a => a[Math.floor(Math.random() * a.length)];
export function line(kind, ctx = {}) {
  const n = ctx.name || 'Doudou';
  const L = {
    perfect: ['Sans-faute !', 'Parfait, on enchaîne ?', 'Ça, c\'est retenu.', 'Je bats plus vite de joie !'],
    good: ['Presque !', 'Une faute seulement, bien joué.', 'On y est presque.'],
    bad: ['On le retiendra la prochaine fois.', 'Celui-là reviendra bientôt, promis.', 'Pas grave : c\'est en se trompant qu\'on retient.'],
    tap: ['Je suis là pour toi !', 'Une petite séance ?', 'Tu progresses, je le sens.', 'Bois un verre d\'eau, ton cerveau aime ça.', 'Pause de 5 minutes toutes les 25 ? Essaie le mode focus.', `${n} croit en toi.`],
    sleepy: ['Zzz… lance une séance pour me réveiller.', 'Je fais la sieste… on révise ?'],
    worried: [`Il y a ${ctx.due || 'beaucoup de'} QCM en retard… on en fait quelques-uns ?`],
    due: [`${ctx.due} QCM t'attendent aujourd'hui.`],
    plan: [`Au planning du jour : ${ctx.plan}.`],
    streak: [`${ctx.streak} jours de suite ! On continue ?`],
    exam: [`Plus que ${ctx.days} jours avant le concours. On y va pas à pas.`],
    level: ['J\'ai grandi !', 'Regarde, j\'ai changé !'],
    lift: ['Wouaah !', 'Hé, doucement !', 'On part en voyage ?', 'Je vole !'],
    drop: ['Merci, je suis bien ici.', 'Ici, c\'est parfait.', 'Nouvelle vue, j\'adore.'],
    shake: ['Hihi, ça chatouille !', 'Arrête, j\'ai le tournis !', 'Tout tourne… youpi !'],
    walk: ['Je fais un petit tour.', 'Je me dégourdis les pattes.', 'Je vais voir par là.'],
  };
  return pickOne(L[kind] || L.tap);
}

/* ---------- compagnon flottant ---------- */
const F = { facts: null, mem: null, el: null, cv: null, g: null, st: { stage: 0, equip: {}, mood: 'happy', t: 0, jump: 0 }, raf: 0, last: 0, hearts: [], bubbleT: 0, lastAuto: 0, ev: null, data: { name: 'Doudou', equip: {} } };
export async function load() { F.data = Object.assign({ name: 'Doudou', equip: {} }, (await C.DB.kvGet('doudou')) || {}); F.mem = { ...Brain.blankMemory(), ...(F.data.mem || {}) }; return F.data; }
// Faits du cerveau (recalculés par l'app à partir des réponses) ; mis à jour à chaque réponse entre deux recalculs.
export function setFacts(f) { F.facts = f; refresh(); }
const memSave = () => { clearTimeout(F.memT); F.memT = setTimeout(() => save({ mem: F.mem }), 1500); };
// Parler : le cerveau choisit le message selon la situation, le bavardage et les emplacements autorisés. force : réponse à un toucher (toujours).
const WHERE = { greet: 'ddSayHome', result: 'ddSayResult', answer: 'ddSayQ', idle: 'ddSayElse' };
export function talk(kind, extra = {}, force = false) {
  if (!F.el || F.el.hidden || !F.facts) return null;
  const P = C.S.prefs, talk = P.ddTalk || 'normal';
  if (!force) { if (talk === 'mute' || P[WHERE[kind]] === 'off') return null; if (Date.now() - (F.mem.lastAuto || 0) < Brain.TALK[talk] && !extra.levelUp && !extra.stageUp) return null; }
  const ctx = { ...(C.brainCtx ? C.brainCtx() : {}), kind, name: F.data.name || 'Doudou', ...extra };
  const mk = Brain.newMarks(F.mem, F.facts, ctx); if (mk.got.length) { ctx.mark = mk.got[0]; F.mem = { ...F.mem, marks: mk.marks }; }
  const d = Brain.decide(F.facts, ctx, F.mem); if (!d) return null;
  F.mem = Brain.remember(F.mem, d); if (!force) F.mem.lastAuto = Date.now(); memSave();
  say(d.text, d.act ? 6500 : 3800, d.act); return d;
}
export const facts = () => F.facts;
export const moodNow = () => (F.st && F.st.mood) || 'happy';
export const data = () => F.data;
export async function save(patch) { F.data = { ...F.data, ...patch, ts: Date.now() }; await C.DB.kvSet('doudou', F.data); refresh(); }
const P = () => C.S.prefs;
function ensure() {
  if (F.el && F.el.isConnected) return;
  F.el = document.createElement('div'); F.el.className = 'dd-float'; F.el.id = 'ddf';
  F.el.innerHTML = '<button type="button" class="dd-btn" aria-label="Doudou, ton compagnon" aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown"><canvas width="40" height="40"></canvas></button><div class="dd-bubble" role="status" hidden></div>';
  document.body.appendChild(F.el); F.cv = F.el.querySelector('canvas'); F.g = F.cv.getContext('2d');
  F.el.querySelector('.dd-btn').onclick = () => { react('tap'); if (!talk('tap', { event: { kind: 'tap' } }, true)) say(line('tap', { name: F.data.name })); };
  F.drag = Drag.draggable(F.el, {
    id: 'doudou', handle: F.el.querySelector('.dd-btn'), margin: 8, springW: Anim.springW,
    mode: () => P().ddGrab || 'long', snap: () => P().ddSnap !== 'off', corners: false, physics: () => P().ddPhys || 'inertia',
    perRoute: () => P().ddScope === 'route', route: () => F.route || '', reduced: () => C.reduced(), reserveBottom: Drag.bottomBar,
    avoid: () => document.getElementById('focuspill'),
    onLift: () => { if (P().ddReact === 'off') return; react('lift'); if (Math.random() < 0.5) say(line('lift'), 1800); },
    onDrop: () => { if (P().ddReact !== 'off' && Math.random() < 0.4) say(line('drop'), 2400); },
    onShake: () => { if (P().ddReact === 'off') return; react('shake'); say(line('shake'), 2200); },
  });
}
// Remet Doudou à sa place d'origine (réglage « Remettre à sa place »).
export function resetPos() { ensure(); F.drag.reset(); }
// Promenade autonome : de temps en temps, quand rien ne se passe, Doudou va faire un petit tour (jamais pendant une question ni s'il dort).
function walkLoop() {
  clearTimeout(F.walkT); F.walkT = 0;
  if (P().ddWalk !== 'on') return;
  F.walkT = setTimeout(() => { wander(); walkLoop(); }, 20000 + Math.random() * 25000);
}
function wander() {
  if (!F.el || F.el.hidden || document.hidden || F.route === 'q' || C.reduced() || !F.drag || F.drag.busy() || F.st.mood === 'sleepy') return;
  const r = F.el.getBoundingClientRect(), vw = innerWidth, vh = innerHeight, a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 240;
  F.el.classList.add('walking');
  F.drag.glideTo(r.left + Math.cos(a) * d, r.top + Math.sin(a) * d * 0.6, () => F.el.classList.remove('walking'));
  if (Math.random() < 0.35 && !talk('idle')) say(line('walk'), 2200);
}
// Où et quand l'afficher : réglage « partout / accueil et bilans / masqué » ; jamais en examen ni en simulation.
export function place(route, session) {
  const p = P(), pref = p.doudou || 'all', inQ = route === 'q', exam = inQ && session && session.mode === 'exam';
  const show = pref !== 'off' && C.S.items.length && !document.body.classList.contains('sim')
    && !(exam && p.ddExam !== 'on') && !(inQ && !exam && p.ddQ === 'off')
    && (pref === 'all' ? !['print'].includes(route) : ['home', 'result'].includes(route));
  ensure(); F.el.hidden = !show; F.el.dataset.route = route; F.route = route; F.el.classList.toggle('top', p.ddTop !== 'off');
  if (show) { refresh(); start(); F.drag.restore(); walkLoop(); } else { stop(); clearTimeout(F.walkT); F.walkT = 0; }
}
export function refresh() {
  const S = C.S, lv = C.level().n;
  F.st.stage = stageOf(lv); F.st.equip = { ...(F.data.equip || {}) };
  if (F.facts) { const n = Brain.needs(F.facts), ctx = C.brainCtx ? C.brainCtx() : {}, em = Brain.emotion(n, F.facts, ctx); F.st.mood = F.party > Date.now() ? 'party' : Brain.drawMood(em.name); F.st.emotion = em.name; F.st.needs = n; }
  else F.st.mood = mood({ today: S.days.has(C.todayKey()), streak: C.streakNow(), due: C.dueCount(), party: F.party > Date.now() });
  F.st.emblem = F.data.path && stageOf(lv) >= 2 ? (Brain.PATHS[F.data.path] || {}).emblem : null;
}
// Animation pilotée par le moteur commun (anim.js) : jusqu'à 60 images/s, une image fixe en « animations réduites » ou cadence « Arrêt ».
function start() { if (F.unsub) return; F.last = 0; F.unsub = Anim.subscribe('doudou', now => frame(now), { fps: () => (Anim.style() === 'sober' ? 30 : 60), still: now => frame(now) }); if (C.reduced()) frame(performance.now()); }
function stop() { if (F.unsub) { F.unsub(); F.unsub = null; } }
function frame(now) {
  const dt = Math.min(0.2, (now - (F.last || now)) / 1000); F.last = now; F.st.t += dt;
  if (F.ev) { const e = (now - F.ev.t0) / 1000; if (F.ev.kind === 'perfect' || F.ev.kind === 'tap' || F.ev.kind === 'lift') F.st.jump = e < 0.6 ? Math.sin(e / 0.6 * Math.PI) : 0; else if (F.ev.kind === 'good') F.st.jump = e < 0.4 ? Math.sin(e / 0.4 * Math.PI) * 0.4 : 0; F.st.shake = (F.ev.kind === 'bad' && e < 0.6) || (F.ev.kind === 'shake' && e < 1.1); if (e > 1.2) F.ev = null; }
  F.st.blink = (F.st.t % 4.3) < 0.13;
  if (!F.g) return;
  draw(F.g, F.st);
  F.hearts = F.hearts.filter(h => now - h.t0 < 1300);
  for (const h of F.hearts) { const p = (now - h.t0) / 1300; F.g.globalAlpha = 1 - p; F.g.fillStyle = '#FF5C86'; const x = Math.round(h.x + Math.sin(p * 6 + h.x) * 2), y = Math.round(h.y - p * 18); for (const [dx, dy] of [[1, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [2, 2], [3, 2], [2, 3]]) F.g.fillRect(x + dx, y + dy, 1, 1); }
  F.g.globalAlpha = 1;
  if (F.st.mood === 'sleepy' && !F.ev) { const p = (F.st.t % 2.4) / 2.4; F.g.globalAlpha = 1 - p; F.g.fillStyle = '#B9A4FF'; const x = 30 + Math.round(p * 4), y = 12 - Math.round(p * 8); F.g.fillRect(x, y, 3, 1); F.g.fillRect(x + 1, y + 1, 1, 1); F.g.fillRect(x, y + 2, 3, 1); F.g.globalAlpha = 1; }
}
export function react(kind) {
  if (!F.el || F.el.hidden) return;
  if (C.reduced()) { if (kind === 'party') { F.party = Date.now() + 8000; refresh(); } return; } // animations réduites : pas de cœurs ni de secousse, qui resteraient figés à l'écran
  F.ev = { kind, t0: performance.now() };
  if (kind === 'perfect' || kind === 'tap') for (let i = 0; i < (kind === 'tap' ? 3 : 5); i++) F.hearts.push({ x: 12 + i * 4, y: 10, t0: performance.now() + i * 70 });
  if (kind === 'party') { F.party = Date.now() + 8000; refresh(); }
  if (C.reduced()) frame(performance.now());
}
export function say(text, ms = 3800, act = null) {
  if (!F.el || F.el.hidden || !text) return;
  const b = F.el.querySelector('.dd-bubble'), canAct = act && C.S.prefs.ddAct !== 'off' && C.doAction;
  if (F.pending) { F.mem = Brain.feedback(F.mem, F.pending, false); F.pending = null; memSave(); } // l'action précédente n'a pas été suivie
  b.textContent = text; b.classList.toggle('act', !!canAct);
  if (canAct) {
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'dd-act'; btn.textContent = act.label + ' →';
    btn.onclick = e => { e.stopPropagation(); F.mem = Brain.feedback(F.mem, act, true); F.pending = null; memSave(); hide(); C.doAction(act); };
    b.appendChild(btn); F.pending = act;
  }
  clearTimeout(F.hideT); b.hidden = false; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  const hide = () => { clearTimeout(F.bubbleT); b.classList.remove('on'); clearTimeout(F.hideT); F.hideT = setTimeout(() => { b.hidden = true; }, 250); };
  clearTimeout(F.bubbleT); F.bubbleT = setTimeout(() => { if (F.pending === act && act) { F.mem = Brain.feedback(F.mem, act, false); F.pending = null; memSave(); } hide(); }, ms);
}
// Réaction à une réponse : animation tout de suite, et peut-être un mot (selon le bavardage). ev : { conf, ch, chName }.
export function onAnswer(score, ev = {}) {
  const kind = score === 1 ? 'perfect' : score > 0 ? 'good' : 'bad'; react(kind);
  const f = F.facts;
  if (f) { const now = Date.now(); f.total++; f.today++; f.h24++; f.row = score === 1 ? f.row + 1 : 0; f.lastScore = score; f.lastTs = now; f.now = now; if (ev.conf === 'sure' && score < 0.5) f.sureWrong7++; f.absent = 0; refresh(); }
  if (!talk('answer', { event: { kind: 'answer', score, conf: ev.conf || null, sure: ev.conf === 'sure', ch: ev.ch || null, chName: ev.chName || '' } }) && !f && Date.now() - F.lastAuto > 60000 && Math.random() < 0.6) { F.lastAuto = Date.now(); say(line(kind)); }
}
// Accueil : un mot choisi par le cerveau (selon le bavardage), peu après l'affichage.
export function greet() { setTimeout(() => talk('greet'), 900); }

/* ---------- espace Doudou (menu Doudou) ---------- */
const SPACE = { raf: 0, preview: null };
export function renderSpace(box) {
  const { S, esc, ic } = C, lv = C.level().n, stage = stageOf(lv), next = STAGES[stage + 1];
  const owned = id => C.owns(id), equip = F.data.equip || {};
  const slots = SLOTS, flt = SPACE.f || 'all', shown = a => flt === 'all' || (flt === 'own' ? owned(a.id) : !owned(a.id) && (a.src || 'shop') === 'shop');
  const w = C.wallet();
  box.innerHTML = `<section class="grp"><div class="pad2 ddspace"><div class="ddbig"><canvas id="ddbig" width="40" height="40" aria-label="Doudou"></canvas></div>
      <div class="grow"><label class="lb2" for="ddname" style="margin:0">Son nom</label><input id="ddname" type="text" maxlength="16" value="${esc(F.data.name || 'Doudou')}">
        <p class="num" style="margin-top:10px"><b>${esc(STAGES[stage].name)}</b> · stade ${stage + 1} / ${STAGES.length}</p>
        ${next ? `<div class="lvbar big"><i style="--p:${Math.min(1, (lv - STAGES[stage].lv) / (next.lv - STAGES[stage].lv)).toFixed(3)}"></i></div><small class="num">Prochain stade (${esc(next.name)}) au niveau ${next.lv} · tu es niveau ${lv}</small>` : '<small>Stade final atteint. Bravo !</small>'}
        <p class="mut" style="margin-top:8px">${esc(F.st.emotion ? EMO_TXT[F.st.emotion] : moodTxt(F.st.mood))}</p>${F.data.path && stage >= 2 ? `<p class="num" style="margin:4px 0 0">Voie : <b>${esc(Brain.PATHS[F.data.path].title)}</b></p>` : ''}</div></div></section>
    ${personalityHTML()}
    <div class="sech"><h2>Garde-robe</h2><span class="mut num">${ic('coin', { size: 16 })} ${w.balance} pièces</span></div>
    <div class="chips" role="group" aria-label="Filtre">${[['all', 'Tous'], ['own', 'Possédés'], ['buy', 'À acheter']].map(([k, l]) => `<button type="button" class="chip2 ${flt === k ? 'on' : ''}" data-accf="${k}" aria-pressed="${flt === k}">${l}</button>`).join('')}</div>
    ${slots.map(([slot, label]) => `<h3 style="margin:14px 0 8px">${label}</h3><div class="accgrid">${ACC_ALL.filter(a => a.slot === slot && shown(a)).sort((a, b) => (owned(b.id) - owned(a.id)) || (a.price || 9e9) - (b.price || 9e9)).map(a => { const own = owned(a.id), on = equip[slot] === a.id, r = own ? null : C.canBuy(a.id);
      return `<div class="acc ${on ? 'on' : ''} ${a.tier}" data-id="${a.id}"><canvas class="accprev" width="40" height="40" data-acc="${a.id}"></canvas><b>${esc(a.name)}</b>
        ${own ? `<button type="button" class="btn ${on ? 'pri' : ''}" data-equip="${a.id}" aria-pressed="${on}">${on ? 'Porté' : 'Porter'}</button>`
          : r.reason === 'gacha' || r.reason === 'event' ? `<a class="btn" href="#/${r.reason === 'gacha' ? 'gacha' : 'rewards'}">${ic('lock', { size: 16 })}${r.reason === 'gacha' ? 'Gacha' : 'Événement'}</a>`
          : `<button type="button" class="btn pri" data-buy="${a.id}" ${r.ok ? '' : 'disabled'}>${ic('coin', { size: 16 })}<span class="num">${a.price}</span></button>${r.reason === 'badge' ? `<small class="hint">${ic('lock', { size: 13 })} badge requis</small>` : ''}`}</div>`; }).join('')}</div>`).join('')}
    <div class="sech"><h2>Souvenirs</h2></div><section class="grp"><div class="pad2" id="ddmem"><p class="mut">…</p></div></section>`;
  const big = box.querySelector('#ddbig'), bg = big.getContext('2d');
  if (SPACE.unsub) SPACE.unsub();
  const st = { stage, equip: { ...equip }, mood: F.st.mood, t: 0, emblem: F.data.path && stage >= 2 ? (Brain.PATHS[F.data.path] || {}).emblem : null };
  const loop = now => { if (!big.isConnected) { if (SPACE.unsub) { SPACE.unsub(); SPACE.unsub = null; } return; } st.t = now / 1000; st.blink = (st.t % 4.3) < 0.13; st.equip = SPACE.preview ? { ...equip, [SPACE.preview.slot]: SPACE.preview.id } : { ...equip }; draw(bg, st); };
  SPACE.unsub = Anim.subscribe('doudou-space', loop, { fps: () => 60 }); if (C.reduced()) draw(bg, st);
  box.querySelectorAll('canvas[data-acc]').forEach(cv => { const a = ACC_ALL.find(x => x.id === cv.dataset.acc); draw(cv.getContext('2d'), { stage: Math.max(2, stage), equip: { [a.slot]: a.id }, mood: 'happy', t: 0 }); });
  box.querySelectorAll('.acc').forEach(el => { const a = ACC_ALL.find(x => x.id === el.dataset.id); el.onpointerenter = () => { SPACE.preview = { slot: a.slot, id: a.id }; }; el.onpointerleave = () => { SPACE.preview = null; }; });
  box.querySelector('#ddname').onchange = e => { const v = e.target.value.trim().slice(0, 16) || 'Doudou'; save({ name: v }); C.toast(`Il s'appelle maintenant ${v}`); };
  box.onclick = async e => {
    const eqb = e.target.closest('[data-equip]'), buy = e.target.closest('[data-buy]'), fb = e.target.closest('[data-accf]');
    if (fb) { SPACE.f = fb.dataset.accf; return renderSpace(box); }
    if (eqb) { const a = ACC_ALL.find(x => x.id === eqb.dataset.equip), cur = { ...(F.data.equip || {}) }; if (cur[a.slot] === a.id) delete cur[a.slot]; else cur[a.slot] = a.id; await save({ equip: cur }); renderSpace(box); }
    else if (buy && !buy.disabled) { const a = ACC_ALL.find(x => x.id === buy.dataset.buy); if (await C.buyItem(a.id)) { const cur = { ...(F.data.equip || {}), [a.slot]: a.id }; await save({ equip: cur }); renderSpace(box); react('party'); } }
  };
  memories(box.querySelector('#ddmem'));
  box.querySelectorAll('[data-path]').forEach(b => b.onclick = async () => { await save({ path: b.dataset.path === F.data.path ? null : b.dataset.path }); renderSpace(box); });
}
// Personnalité : besoins, traits, voie et journal de ce que Doudou a remarqué.
function personalityHTML() {
  const f = F.facts; if (!f) return '';
  const { esc } = C, name = esc(F.data.name || 'Doudou'), n = Brain.needs(f), em = Brain.emotion(n, f, C.brainCtx ? C.brainCtx() : {}), t = Brain.traits(f), stage = stageOf(C.level().n), choices = Brain.pathChoices(t), path = F.data.path;
  const bar = (label, v) => `<div class="ddbar"><span>${label}</span><div class="pb"><i style="--p:${(v / 100).toFixed(2)}"></i></div><b class="num">${v}</b></div>`;
  const journal = ((F.mem && F.mem.journal) || []).slice(-10).reverse(), when = ts => new Date(ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  const chip = k => `<button type="button" class="chip2 ${path === k ? 'on' : ''}" data-path="${k}" aria-pressed="${path === k}">${esc(Brain.PATHS[k].title)} · ${esc(Brain.TRAITS[k])}</button>`;
  return `<div class="sech"><h2>Personnalité</h2><span class="mut">${esc(Brain.EMOTIONS[em.name] || '')}</span></div>
    <section class="grp"><div class="pad2 ddpers"><div><h3>Besoins</h3>${bar('Énergie', n.energy)}${bar('Humeur', n.mood)}${bar('Curiosité', n.curiosity)}
      <p class="mut" style="font-size:15px">Ils suivent tes révisions et baissent doucement sans toi. Jamais de punition : au pire, ${name} s'endort et se réveille à ta première séance.</p></div>
      <div><h3>Traits <small class="mut">(28 derniers jours)</small></h3>${Object.entries(Brain.TRAITS).map(([k, l]) => bar(l, t[k])).join('')}</div></div>
      <div class="pad2" style="border-top:1px solid var(--line)"><h3 style="margin-top:0">Voie</h3>${stage >= 2
        ? `<p class="mut" style="margin-top:0">Choisis ce que ${name} devient : un emblème s'affiche et son caractère s'en ressent. Proposées d'après tes 3 traits dominants ; change quand tu veux.</p><div class="rchips">${choices.map(chip).join('')}${path && !choices.includes(path) ? chip(path) : ''}</div>`
        : `<p class="mut" style="margin:0">Au stade « ${esc(STAGES[2].name)} » (niveau ${STAGES[2].lv}), ${name} pourra choisir une voie selon tes habitudes.</p>`}</div></section>
    <div class="sech"><h2>Ce que ${name} a remarqué</h2></div><section class="grp"><div class="pad2">${journal.length ? `<ul class="ddjournal">${journal.map(j => `<li><span class="num mut">${when(j.t)}</span> ${esc(j.n)}</li>`).join('')}</ul>` : `<p class="mut" style="margin:0">Rien encore : ${name} observe tes révisions…</p>`}</div></section>`;
}
const EMO_TXT = { joie: 'Joyeux : tes révisions lui font plaisir.', fierte: 'Fier de toi : belle série !', inquietude: 'Un peu inquiet : il aimerait que tu révises aujourd\'hui.', fatigue: 'Fatigué : il est tard, ou la journée a été longue.', malice: 'Malicieux : il a envie de jouer et d\'explorer.', tendresse: 'Tendre : il est là pour toi.', sommeil: 'Endormi : il attend ta prochaine séance.' };
const moodTxt = m => ({ happy: 'Content : tu as révisé aujourd\'hui.', proud: 'Fier de ta série de jours !', sleepy: 'Endormi : il attend ta première séance du jour.', worried: 'Un peu soucieux : beaucoup de QCM sont en retard.', party: 'En fête !' }[m] || '');
async function memories(el) {
  const att = (await C.DB.getAll('attempts')).sort((a, b) => a.ts - b.ts); if (!el.isConnected) return;
  const out = [], fmtD = t => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  if (att.length) out.push(['Première réponse', att[0].ts]);
  const p = att.find(a => a.score === 1); if (p) out.push(['Premier sans-faute', p.ts]);
  let xp = 0, lv = 1; const lvAt = n => 50 * (n - 1) * n;
  for (const a of att) { xp += C.xpFor(a.score); while (xp >= lvAt(lv + 1)) { lv++; const st = STAGES.findIndex(s => s.lv === lv); if (st > 0) out.push([`${F.data.name || 'Doudou'} devient « ${STAGES[st].name} » (niveau ${lv})`, a.ts]); else if (lv % 5 === 0) out.push([`Niveau ${lv} atteint`, a.ts]); } }
  const ex = C.S.sessions.filter(s => s.mode === 'exam' && s.status === 'done').sort((a, b) => a.updatedTs - b.updatedTs)[0]; if (ex) out.push(['Premier examen blanc terminé', ex.updatedTs]);
  out.sort((a, b) => b[1] - a[1]);
  el.innerHTML = out.length ? `<ul class="mem">${out.slice(0, 30).map(([t, ts]) => `<li><b>${C.esc(t)}</b><small>${fmtD(ts)}</small></li>`).join('')}</ul>` : '<p class="mut">Vos souvenirs communs apparaîtront ici.</p>';
}
