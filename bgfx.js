// Fonds animés des thèmes : un seul canvas derrière l'interface (ou une image perso), dessiné en direct, sans aucun fichier.
// Économe : piloté par le moteur d'animation (anim.js) : pixel art à 30 images/s, scènes fines selon le style choisi, moitié moins pendant une question,
// pause quand l'app est en arrière-plan, image fixe en « animations réduites » ou cadence « Arrêt ».
// Les scènes « pixel » sont dessinées en très basse résolution puis agrandies sans lissage : net sur écran Retina et léger pour l'iPad.

import * as Anim from './anim.js';
const rng = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const TAU = Math.PI * 2;
const hex = h => { h = String(h).replace('#', ''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgba = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };
const mixc = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const off = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };

/* ---------- outils pixel ---------- */
// Dégradé vertical en bandes (avec une rangée tramée entre deux bandes), façon pixel art.
function bands(g, W, y0, y1, top, bot, n = 8) {
  const h = y1 - y0;
  for (let i = 0; i < n; i++) {
    const a = y0 + Math.floor((h * i) / n), b = y0 + Math.floor((h * (i + 1)) / n);
    g.fillStyle = mixc(top, bot, i / (n - 1)); g.fillRect(0, a, W, b - a);
    if (i < n - 1) { g.fillStyle = mixc(top, bot, (i + 1) / (n - 1)); for (let x = (i & 1); x < W; x += 2) g.fillRect(x, b - 1, 1, 1); }
  }
}
// Nuage (ou feuillage) pré-rendu : union de disques, reflet en haut, ombre en bas.
function blobSprite(rand, w, h, base, hi, sh, lumps = 6) {
  const c = off(w, h), g = c.getContext('2d'), disks = [];
  for (let i = 0; i < lumps; i++) { const r = h * (0.28 + rand() * 0.22); disks.push([r + rand() * (w - 2 * r), h - r - rand() * (h * 0.35), r]); }
  disks.push([w * 0.5, h * 0.62, h * 0.38]);
  const inside = (x, y) => disks.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!inside(x + 0.5, y + 0.5)) continue;
    g.fillStyle = !inside(x + 0.5, y - 1.5) ? hi : !inside(x + 0.5, y + 2.5) ? sh : base; g.fillRect(x, y, 1, 1);
  }
  return c;
}
const sparkle = (g, x, y, c, big) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); if (big) { g.fillRect(x - 1, y, 1, 1); g.fillRect(x + 1, y, 1, 1); g.fillRect(x, y - 1, 1, 1); g.fillRect(x, y + 1, 1, 1); } };
const pxHeart = (g, x, y, c) => { g.fillStyle = c; for (const [dx, dy] of [[1, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [2, 2], [3, 2], [2, 3]]) g.fillRect(x + dx, y + dy, 1, 1); };

/* ---------- scènes pixel ---------- */
const SKY = {
  day: { top: '#F2A3C9', bot: '#FBD6E6', cloud: ['#FFE6F1', '#FFFFFF', '#E3C3E6'], cloud2: ['#F9CFE3', '#FFE9F3', '#DDB4DD'], moon: '#FFF6FA', star: '#FFFFFF' },
  night: { top: '#160F2E', bot: '#4E2A5C', cloud: ['#7A4E8C', '#A77AB8', '#523568'], cloud2: ['#5C3B70', '#7C5490', '#3E2952'], moon: '#FFF0D6', star: '#FFF4E0' },
};
function skyInit(W, H, mode, rand) {
  const c = SKY[mode], st = { W, H, c, clouds: [], stars: [] };
  const bg = off(W, H), g = bg.getContext('2d'); bands(g, W, 0, H, c.top, c.bot, 9);
  // lune en croissant
  const mx = Math.round(W * 0.28), my = Math.round(H * 0.18), r = Math.max(5, Math.round(W * 0.035));
  g.fillStyle = c.moon;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r && (x - r * 0.5) ** 2 + (y - r * 0.25) ** 2 > (r * 0.85) ** 2) g.fillRect(mx + x, my + y, 1, 1);
  st.bg = bg;
  const nStars = Math.round(W * H / (mode === 'night' ? 260 : 900));
  for (let i = 0; i < nStars; i++) st.stars.push({ x: rand() * W | 0, y: rand() * H * 0.8 | 0, p: rand() * TAU, s: 0.6 + rand() * 1.6, big: rand() < 0.12 });
  for (let i = 0; i < 9; i++) {
    const layer = i % 3, w = Math.round(W * (0.22 + rand() * 0.25) * (1 + layer * 0.3)), h = Math.round(w * (0.32 + rand() * 0.12));
    const pal = layer === 0 ? c.cloud2 : c.cloud;
    st.clouds.push({ spr: blobSprite(rand, w, h, pal[0], pal[1], pal[2], 7), x: rand() * (W + w) - w, y: Math.round(H * (0.12 + rand() * 0.8)), v: (1.2 + layer * 1.6) * (0.8 + rand() * 0.4), layer });
  }
  st.clouds.sort((a, b) => a.layer - b.layer);
  return st;
}
function skyDraw(g, st, t) {
  g.drawImage(st.bg, 0, 0);
  for (const s of st.stars) { const a = 0.5 + 0.5 * Math.sin(t * s.s + s.p); if (a > 0.35) { g.globalAlpha = a; sparkle(g, s.x, s.y, st.c.star, s.big && a > 0.8); } }
  g.globalAlpha = 1;
  for (const c of st.clouds) { const w = c.spr.width, span = st.W + w; const x = ((c.x + t * c.v) % span + span) % span - w; g.drawImage(c.spr, Math.round(x), c.y); }
}

// Doudou : petit cœur original (deux vaisseaux sur le dessus, joues roses). États : éveillé, endormi, saut de joie, tremblement.
const HEART = (() => {
  const W = 22, H = 20, m = [];
  // courbe du cœur (u² + v² − 1)³ − u²v³ ≤ 0 : lobes en haut (v ≈ 1,2), pointe en bas (v = −1)
  for (let y = 0; y < H; y++) { m[y] = []; for (let x = 0; x < W; x++) { const u = ((x + 0.5 - W / 2) / (W / 2)) * 1.2, v = 1.26 - ((y + 0.5) / H) * 2.34; m[y][x] = (u * u + v * v - 1) ** 3 - u * u * v ** 3 <= 0; } }
  return { W, H, m };
})();
function drawDoudou(g, x0, y0, s, t, mode) {
  const C = mode === 'night' ? { body: '#FF7898', hi: '#FFB5C6', out: '#5E1230', cheek: '#FFA3BC', a: '#FF9DB0', v: '#8FB8FF' } : { body: '#FF6F8E', hi: '#FFB8C8', out: '#7A1E3A', cheek: '#FF9FB8', a: '#FF8FA8', v: '#86B4FF' };
  const { W, H, m } = HEART;
  const px = (x, y, c) => { g.fillStyle = c; g.fillRect(x0 + x, y0 + y, 1, 1); };
  // vaisseaux qui sortent du creux entre les lobes (aorte rouge recourbée, artère pulmonaire bleue), dessinés avant le corps
  const tube = (x, y1, y2, c) => { for (let y = y1; y <= y2; y++) { px(x - 1, y, C.out); px(x, y, c); px(x + 1, y, c); px(x + 2, y, C.out); } px(x - 1, y1 - 1, C.out); px(x, y1 - 1, C.out); px(x + 1, y1 - 1, C.out); px(x + 2, y1 - 1, C.out); };
  tube(8, -5, 3, C.a); px(10, -6, C.out); px(11, -6, C.out); px(10, -5, C.a); px(11, -5, C.out);
  tube(12, -4, 3, C.v);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!m[y][x]) continue;
    const edge = !m[y - 1]?.[x] || !m[y + 1]?.[x] || !m[y][x - 1] || !m[y][x + 1];
    px(x, y, edge ? C.out : (x > 2 && x < 7 && y > 2 && y < 7) ? C.hi : C.body);
  }
  // visage
  const ey = 9, blink = s.sleep || ((t % 4.2) < 0.14);
  if (blink) { px(7, ey, C.out); px(8, ey, C.out); px(13, ey, C.out); px(14, ey, C.out); }
  else { for (const ex of [7, 13]) { px(ex, ey - 1, C.out); px(ex + 1, ey - 1, C.out); px(ex, ey, C.out); px(ex + 1, ey, '#FFFFFF'); } }
  px(5, ey + 2, C.cheek); px(6, ey + 2, C.cheek); px(15, ey + 2, C.cheek); px(16, ey + 2, C.cheek);
  if (s.happy) { px(9, ey + 2, C.out); px(10, ey + 3, C.out); px(11, ey + 3, C.out); px(12, ey + 2, C.out); }
  else { px(10, ey + 2, C.out); px(11, ey + 2, C.out); }
}
function doudouInit(W, H, mode, rand) { const st = skyInit(W, H, mode, rand); st.dd = { last: -999, kind: '', idle: 0, hearts: [], zz: [] }; return st; }
function doudouDraw(g, st, t) {
  skyDraw(g, st, t);
  const d = st.dd, since = t - d.last, sleep = since > 45 && d.kind !== 'sleep-off';
  const bx = Math.round(st.W * 0.78 - HEART.W / 2), by = Math.round(st.H * 0.72);
  let dy = Math.round(Math.sin(t * 1.6) * 1.5), dx = 0, happy = false;
  if (since < 1.1 && d.kind === 'perfect') { const p = since / 1.1; dy -= Math.round(Math.sin(p * Math.PI) * 14); happy = true; }
  else if (since < 0.6 && d.kind === 'good') { dy -= Math.round(Math.sin((since / 0.6) * Math.PI) * 5); happy = true; }
  else if (since < 0.7 && d.kind === 'bad') dx = Math.round(Math.sin(since * 40) * 1.5);
  if (sleep) { dy = Math.round(Math.sin(t * 0.8)); if (Math.random() < 0.012 && d.zz.length < 3) d.zz.push({ t, x: bx + HEART.W, y: by - 2 }); }
  // ombre
  g.fillStyle = 'rgba(80,20,60,.18)'; g.fillRect(bx + 4, by + HEART.H + 3, HEART.W - 8, 1);
  drawDoudou(g, bx + dx, by + dy, { sleep, happy }, t, st.c === SKY.night ? 'night' : 'day');
  if (d.kind === 'bad' && since < 1.2) { g.fillStyle = '#9FD3FF'; g.fillRect(bx + HEART.W, by + 2 + Math.round(since * 6), 1, 2); }
  d.hearts = d.hearts.filter(h => t - h.t < 1.6);
  for (const h of d.hearts) { const p = (t - h.t) / 1.6; if (p < 0) continue; g.globalAlpha = 1 - p; pxHeart(g, Math.round(h.x + Math.sin(p * 6 + h.x) * 2), Math.round(h.y - p * 22), '#FF5C86'); }
  d.zz = d.zz.filter(z => t - z.t < 2.4);
  g.fillStyle = st.c === SKY.night ? '#E9D6FF' : '#8A4E86';
  for (const z of d.zz) { const p = (t - z.t) / 2.4; g.globalAlpha = 1 - p; const x = Math.round(z.x + p * 6), y = Math.round(z.y - p * 12); g.fillRect(x, y, 3, 1); g.fillRect(x + 1, y + 1, 1, 1); g.fillRect(x, y + 2, 3, 1); }
  g.globalAlpha = 1;
}
function doudouEv(st, kind, t) {
  const d = st.dd; d.last = t; d.kind = kind; d.zz = [];
  if (kind === 'perfect') for (let i = 0; i < 5; i++) d.hearts.push({ t: t + i * 0.08, x: st.W * 0.78 - 8 + i * 4, y: st.H * 0.7 });
}

const MEADOW = {
  day: { top: '#9ED0F0', bot: '#EBD8F0', cloud: ['#F7D9EE', '#FFFFFF', '#E2BCD9'], far: '#9DB3E8', farHi: '#C7D3F5', near: '#7392DA', nearHi: '#A7B9EC', tree: '#2F5E5E', tree2: '#3F7A6E', grass: '#8FCB5E', grass2: '#76B54C', blade: '#5E9E40', blade2: '#A9DD72', flower: '#F2A7D8', flower2: '#FFFFFF', bush: '#244B44' },
  night: { top: '#0C1530', bot: '#3A3466', cloud: ['#3C3D6E', '#565891', '#2A2A52'], far: '#2E3E70', farHi: '#44568C', near: '#25335E', nearHi: '#33457A', tree: '#0F2030', tree2: '#16303D', grass: '#2C4A38', grass2: '#243F30', blade: '#1D3628', blade2: '#3C6448', flower: '#B57BB0', flower2: '#D9C3E6', bush: '#0C1B22' },
};
function ridge(rand, W, base, amp, step) { const ys = []; let y = base; for (let x = 0; x <= W; x++) { if (x % step === 0) y = base - amp * (0.3 + rand() * 0.7); ys.push(y); } return ys; }
function meadowInit(W, H, mode, rand) {
  const c = MEADOW[mode], st = { W, H, c, mode, clouds: [], flowers: [], flies: [] };
  const hz = Math.round(H * 0.56), bg = off(W, H), g = bg.getContext('2d');
  bands(g, W, 0, hz, c.top, c.bot, 8);
  if (mode === 'night') { g.fillStyle = '#FFF4E0'; for (let i = 0; i < W * H / 300; i++) g.fillRect(rand() * W | 0, rand() * hz * 0.8 | 0, 1, 1); }
  // montagnes : pic net + flanc éclairé
  const drawRange = (peaks, baseY, hgt, col, hi) => {
    for (let x = 0; x < W; x++) {
      let top = baseY;
      for (const [px, ph] of peaks) top = Math.min(top, baseY - ph * hgt + Math.abs(x - px) * (0.55 + (px % 7) * 0.03));
      top = Math.round(top + (rand() < 0.15 ? 1 : 0));
      g.fillStyle = col; g.fillRect(x, top, 1, baseY - top + 1);
      g.fillStyle = hi; if (peaks.some(([px]) => x < px && x > px - hgt * 0.6)) g.fillRect(x, top, 1, Math.max(1, Math.round((baseY - top) * 0.35)));
    }
  };
  drawRange([[W * 0.18, 1], [W * 0.52, 0.8], [W * 0.86, 1.05]].map(([x, h]) => [Math.round(x), h]), hz, H * 0.2, c.far, c.farHi);
  drawRange([[W * 0.3, 0.7], [W * 0.72, 0.85]].map(([x, h]) => [Math.round(x), h]), hz + 2, H * 0.14, c.near, c.nearHi);
  // sapins aux bords
  const fir = (x, base, h, col) => { for (let y = 0; y < h; y++) { const w = Math.round((y / h) * h * 0.38) + 1; g.fillStyle = col; g.fillRect(x - w, base - h + y, w * 2 + 1, 1); } g.fillRect(x, base, 1, 2); };
  for (const [fx, fh, cc] of [[0.03, 0.16, c.tree], [0.08, 0.12, c.tree2], [0.12, 0.09, c.tree], [0.9, 0.11, c.tree2], [0.95, 0.15, c.tree], [0.99, 0.1, c.tree2]]) fir(Math.round(W * fx), hz + 1, Math.round(H * fh), cc);
  // prairie
  bands(g, W, hz, H, c.grass2, c.grass, 6);
  for (let i = 0; i < W * (H - hz) / 30; i++) { g.fillStyle = rand() < 0.5 ? c.blade : c.blade2; g.fillRect(rand() * W | 0, hz + 2 + rand() * (H - hz) | 0, 1, 1); }
  st.bg = bg; st.hz = hz;
  for (let i = 0; i < 5; i++) { const w = Math.round(W * (0.12 + rand() * 0.16)), h = Math.round(w * 0.35); st.clouds.push({ spr: blobSprite(rand, w, h, c.cloud[0], c.cloud[1], c.cloud[2], 5), x: rand() * W, y: Math.round(hz * (0.08 + rand() * 0.45)), v: 0.8 + rand() * 1.4 }); }
  const nF = Math.round(W * 0.22);
  for (let i = 0; i < nF; i++) { const y = H - 2 - Math.pow(rand(), 1.6) * (H - hz) * 0.55; st.flowers.push({ x: rand() * W | 0, y: y | 0, p: rand() * TAU, big: y > H - (H - hz) * 0.2 }); }
  st.flowers.sort((a, b) => a.y - b.y);
  if (mode === 'night') for (let i = 0; i < 14; i++) st.flies.push({ x: rand() * W, y: hz + rand() * (H - hz), p: rand() * TAU });
  return st;
}
function meadowDraw(g, st, t) {
  const { c, W, H } = st; g.drawImage(st.bg, 0, 0);
  for (const cl of st.clouds) { const w = cl.spr.width, span = W + w; g.drawImage(cl.spr, Math.round(((cl.x + t * cl.v) % span + span) % span - w), cl.y); }
  // brins d'herbe du premier plan qui ondulent
  for (let x = 0; x < W; x++) {
    const h = 3 + ((x * 7919) % 5), sway = Math.round(Math.sin(t * 1.4 + x * 0.21) * 1.2);
    g.fillStyle = x % 3 ? c.blade : c.blade2;
    for (let k = 0; k < h; k++) g.fillRect(x + (k > h / 2 ? sway : 0), H - 1 - k, 1, 1);
  }
  for (const f of st.flowers) {
    const sw = Math.round(Math.sin(t * 1.4 + f.x * 0.21 + f.p * 0.2) * 1);
    g.fillStyle = c.blade; g.fillRect(f.x, f.y + 1, 1, f.big ? 3 : 2);
    g.fillStyle = c.flower; g.fillRect(f.x - 1 + sw, f.y - 1, 3, 1); g.fillRect(f.x + sw, f.y - 2, 1, 3);
    if (f.big) { g.fillRect(f.x - 2 + sw, f.y - 1, 5, 1); g.fillRect(f.x + sw, f.y - 3, 1, 5); }
    g.fillStyle = c.flower2; g.fillRect(f.x + sw, f.y - 1, 1, 1);
  }
  for (const fl of st.flies) { const a = 0.5 + 0.5 * Math.sin(t * 2 + fl.p); if (a < 0.3) continue; g.globalAlpha = a; g.fillStyle = '#FFF3A0'; g.fillRect(Math.round(fl.x + Math.sin(t * 0.4 + fl.p) * 6), Math.round(fl.y + Math.cos(t * 0.5 + fl.p) * 3), 1, 1); }
  g.globalAlpha = 1;
}

const FOREST = {
  day: { mist: '#B4D3C2', mist2: '#9CC2B0', trunkFar: '#7E9A92', canopyFar: ['#86B48A', '#A4CB98', '#6E9C75'], trunk: '#4A3B30', trunk2: '#5E4B3C', canopy: ['#5E9A48', '#86C25A', '#467A38'], path: '#D9D2B4', path2: '#C4BC9C', grass: '#6FAE4A', grass2: '#4F8F3A', bush: ['#4F8F3A', '#7CBF52', '#3A6E2C'], lamp: '#2F3633', glow: '#FFF3B0', fly: '#FFFDE0' },
  night: { mist: '#1E302C', mist2: '#18272A', trunkFar: '#24353A', canopyFar: ['#21402F', '#2C5239', '#183326'], trunk: '#1A1714', trunk2: '#26201B', canopy: ['#1C3A22', '#2A5530', '#13291A'], path: '#4E5246', path2: '#3D4138', grass: '#1F3A22', grass2: '#173019', bush: ['#183219', '#26502A', '#102412'], lamp: '#0E1110', glow: '#FFD873', fly: '#E8FF8A' },
};
function forestInit(W, H, mode, rand) {
  const c = FOREST[mode], st = { W, H, c, mode, flies: [], leaves: [] };
  const bg = off(W, H), g = bg.getContext('2d'), hz = Math.round(H * 0.6);
  bands(g, W, 0, H, c.mist, c.mist2, 6);
  for (let i = 0; i < 9; i++) { const x = rand() * W | 0, w = 2 + rand() * 3 | 0; g.fillStyle = c.trunkFar; g.fillRect(x, 0, w, hz); }
  for (let i = 0; i < 10; i++) { const w = Math.round(W * (0.18 + rand() * 0.18)), h = Math.round(w * 0.6); g.drawImage(blobSprite(rand, w, h, ...c.canopyFar, 8), Math.round(rand() * W - w / 2), Math.round(rand() * H * 0.25 - h * 0.3)); }
  // sentier en perspective
  for (let y = hz; y < H; y++) { const p = (y - hz) / (H - hz), half = W * (0.04 + p * 0.38), cx = W * 0.5 + Math.sin(p * 2.2) * W * 0.06; g.fillStyle = c.grass; g.fillRect(0, y, W, 1); g.fillStyle = (y % 5 === 0) ? c.path2 : c.path; g.fillRect(Math.round(cx - half), y, Math.round(half * 2), 1); }
  for (let i = 0; i < W * (H - hz) / 25; i++) { g.fillStyle = c.grass2; g.fillRect(rand() * W | 0, hz + rand() * (H - hz) | 0, 1, 1); }
  // gros troncs
  for (const [fx, fw] of [[0.06, 0.07], [0.27, 0.035], [0.83, 0.05], [0.97, 0.08]]) { const x = Math.round(W * fx), w = Math.max(3, Math.round(W * fw)); g.fillStyle = c.trunk; g.fillRect(x - (w >> 1), 0, w, H * 0.86); g.fillStyle = c.trunk2; g.fillRect(x - (w >> 1), 0, Math.max(1, w >> 2), H * 0.86); }
  // lampadaires
  st.lamps = [[Math.round(W * 0.34), Math.round(hz - H * 0.18)], [Math.round(W * 0.64), Math.round(hz - H * 0.13)]];
  for (const [lx, ly] of st.lamps) { g.fillStyle = c.lamp; g.fillRect(lx, ly, 1, hz + (H - hz) * 0.25 - ly); g.fillRect(lx - 1, ly - 3, 3, 3); g.fillRect(lx - 2, ly - 4, 5, 1); }
  st.bg = bg; st.hz = hz;
  st.canopy = []; for (let i = 0; i < 7; i++) { const w = Math.round(W * (0.22 + rand() * 0.2)), h = Math.round(w * 0.55); st.canopy.push({ spr: blobSprite(rand, w, h, ...c.canopy, 9), x: Math.round(rand() * W - w / 2), y: Math.round(-h * 0.35 + rand() * H * 0.12), p: rand() * TAU }); }
  st.bush = []; for (let i = 0; i < 8; i++) { const w = Math.round(W * (0.12 + rand() * 0.14)), h = Math.round(w * 0.5); st.bush.push({ spr: blobSprite(rand, w, h, ...c.bush, 6), x: Math.round(rand() * W - w / 2), y: Math.round(H - h * 0.75), p: rand() * TAU }); }
  const nF = mode === 'night' ? 26 : 10;
  for (let i = 0; i < nF; i++) st.flies.push({ x: rand() * W, y: H * 0.25 + rand() * H * 0.65, p: rand() * TAU, s: 0.3 + rand() * 0.5 });
  return st;
}
function forestDraw(g, st, t) {
  const { c, W, H } = st; g.drawImage(st.bg, 0, 0);
  const night = st.mode === 'night';
  for (const [i, [lx, ly]] of st.lamps.entries()) {
    const fl = night ? 0.85 + 0.15 * Math.sin(t * 9 + i * 3) * (Math.sin(t * 0.7 + i) > 0.92 ? 1 : 0.2) : 0.35;
    for (let r = 9; r >= 2; r -= 2) { g.globalAlpha = (0.08 + (9 - r) * 0.025) * fl; g.fillStyle = c.glow; g.fillRect(lx - r, ly - 2 - r, r * 2 + 1, r * 2 + 1); }
    g.globalAlpha = fl; g.fillStyle = c.glow; g.fillRect(lx - 1, ly - 2, 3, 2);
  }
  g.globalAlpha = 1;
  for (const k of st.canopy) g.drawImage(k.spr, k.x + Math.round(Math.sin(t * 0.6 + k.p) * 1.2), k.y);
  for (const b of st.bush) g.drawImage(b.spr, b.x + Math.round(Math.sin(t * 0.9 + b.p) * 0.8), b.y);
  for (const f of st.flies) {
    const a = 0.5 + 0.5 * Math.sin(t * 2.3 + f.p); if (a < 0.25) continue;
    const x = Math.round(f.x + Math.sin(t * f.s + f.p) * 10), y = Math.round(f.y + Math.cos(t * f.s * 1.3 + f.p) * 6);
    g.globalAlpha = a; g.fillStyle = c.fly; g.fillRect(x, y, 1, 1); if (night && a > 0.8) { g.globalAlpha = a * 0.35; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
  }
  g.globalAlpha = 1;
}

/* ---------- scènes douces (basse résolution lissée) ---------- */
function breathInit(W, H, mode, rand, pal) { return { W, H, pal, mode }; }
function breathDraw(g, st, t) {
  const { W, H, pal } = st, cyc = 10, p = (t % cyc) / cyc, b = p < 0.4 ? Math.sin((p / 0.4) * Math.PI / 2) : Math.cos(((p - 0.4) / 0.6) * Math.PI / 2);
  g.fillStyle = pal.bg; g.fillRect(0, 0, W, H);
  const blob = (x, y, r, col, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(0, 0, W, H); };
  const m = Math.max(W, H), k = st.mode === 'night' ? 1 : 0.7;
  blob(W * 0.3, H * 0.3, m * (0.35 + 0.18 * b), pal.acc, 0.32 * k);
  blob(W * 0.75, H * 0.7, m * (0.3 + 0.15 * b), mixc(pal.acc, '#B48CFF', 0.5), 0.24 * k);
  blob(W * 0.6, H * 0.15, m * (0.22 + 0.1 * (1 - b)), mixc(pal.acc, '#FFFFFF', 0.3), 0.14 * k);
}
function auroraInit(W, H, mode, rand) { const st = { W, H, mode, stars: [] }; for (let i = 0; i < W * H / 40; i++) st.stars.push([rand() * W, rand() * H * 0.7, rand() * TAU]); return st; }
function auroraDraw(g, st, t) {
  const { W, H } = st, night = st.mode === 'night';
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, night ? '#020812' : '#DCEFF0'); gr.addColorStop(1, night ? '#0A1A26' : '#F2F7F6'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (night) for (const [x, y, p] of st.stars) { g.fillStyle = `rgba(255,255,255,${0.3 + 0.4 * Math.sin(t + p) ** 2})`; g.fillRect(x, y, 0.6, 0.6); }
  g.globalCompositeOperation = night ? 'lighter' : 'source-over';
  const cols = [['#38F2B0', '#2AD4FF'], ['#6BF2C0', '#9A7BFF'], ['#2AD4FF', '#FF7BD8']];
  cols.forEach(([c1, c2], k) => {
    for (let x = 0; x < W; x += 1) {
      const y = H * (0.18 + k * 0.1) + Math.sin(x * 0.07 + t * 0.35 + k * 2) * H * 0.07 + Math.sin(x * 0.023 - t * 0.2 + k) * H * 0.06;
      const h = H * (0.18 + 0.1 * Math.sin(x * 0.05 + t * 0.5 + k)), a = (night ? 0.22 : 0.12) * (0.6 + 0.4 * Math.sin(x * 0.11 + t * 0.8 + k * 3));
      // rideau : 6 segments d'opacité croissante puis une frange basse (pas de dégradé par colonne : bien plus léger)
      const col = mixc(c1, c2, x / W);
      for (let s = 0; s < 6; s++) { g.fillStyle = rgba(col, a * ((s + 1) / 6) ** 1.6); g.fillRect(x, y - h + (h * s) / 6, 1.2, h / 6 + 0.5); }
      g.fillStyle = rgba(c1, a * 0.5); g.fillRect(x, y, 1.2, h * 0.12);
    }
  });
  g.globalCompositeOperation = 'source-over';
}

/* ---------- scènes HD (résolution de l'écran) ---------- */
function ecgInit(W, H, mode, rand, pal) { return { W, H, pal, mode, buf: new Float32Array(Math.ceil(W) + 2), pen: 0, ph: 0, bpm: 62, target: 62, flash: 0, acc: 0, fresh: true }; }
const ecgWave = p => { // une période (0 à 1) : P, QRS, T
  const g = (c, w, a) => a * Math.exp(-(((p - c) / w) ** 2));
  return g(0.1, 0.025, 0.12) + g(0.22, 0.008, -0.12) + g(0.25, 0.01, 1) + g(0.28, 0.01, -0.28) + g(0.46, 0.05, 0.28);
};
function ecgDraw(g, st, t, dt) {
  const { W, H, pal } = st, night = st.mode === 'night';
  st.bpm += (st.target - st.bpm) * Math.min(1, dt * 1.5); st.target += (62 - st.target) * Math.min(1, dt * 0.02); st.flash = Math.max(0, st.flash - dt * 1.5);
  g.fillStyle = pal.bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = rgba(pal.acc, night ? 0.06 : 0.08); g.lineWidth = 1; g.beginPath();
  for (let x = 0; x < W; x += 28) { g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, H); } for (let y = 0; y < H; y += 28) { g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); } g.stroke();
  const speed = 150, base = H * 0.74, amp = Math.min(H * 0.14, 120), n = st.buf.length;
  // Première image : tracé déjà rempli (sinon la vignette et l'image fixe des animations réduites montrent une ligne plate).
  if (st.fresh) { st.fresh = false; for (let i = 0; i < n; i++) { st.ph = (st.ph + (62 / 60) / speed) % 1; st.buf[i] = ecgWave(st.ph); } st.pen = n - 1; }
  st.acc += speed * dt; let steps = Math.min(n, st.acc | 0); st.acc -= st.acc | 0; // fraction reportée : même vitesse à 30 et 60 images/s
  while (steps-- > 0) { st.ph = (st.ph + (st.bpm / 60) / speed) % 1; st.pen = (st.pen + 1) % n; st.buf[st.pen] = ecgWave(st.ph); }
  g.strokeStyle = rgba(pal.acc, night ? 0.85 : 0.75); g.lineWidth = 2; g.lineJoin = 'round';
  if (night) { g.shadowColor = pal.acc; g.shadowBlur = 8; }
  g.beginPath(); let started = false;
  for (let i = 0; i < n; i++) {
    const gap = (i - st.pen + n) % n; if (gap > 0 && gap < 40) { started = false; continue; }
    const y = base - st.buf[i] * amp; if (!started) { g.moveTo(i, y); started = true; } else g.lineTo(i, y);
  }
  g.stroke(); g.shadowBlur = 0;
  g.fillStyle = pal.acc; g.beginPath(); g.arc(st.pen, base - st.buf[st.pen] * amp, 3.5, 0, TAU); g.fill();
  g.font = '600 15px Inter, system-ui, sans-serif'; g.fillStyle = rgba(pal.acc, 0.55 + st.flash * 0.45); g.fillText(`♥ ${Math.round(st.bpm)}`, W - 86, base - amp - 18);
}
function ecgEv(st, kind) { if (kind === 'bad') st.target = 62; else { st.target = Math.min(150, st.target + (kind === 'perfect' ? 9 : 4)); st.flash = 1; } }

function starsInit(W, H, mode, rand, pal) {
  const n = Math.min(110, Math.round(W * H / 11000)), pts = [];
  for (let i = 0; i < n; i++) pts.push({ x: rand() * W, y: rand() * H, vx: (rand() - 0.5) * 8, vy: (rand() - 0.5) * 8, r: 0.8 + rand() * 1.6, p: rand() * TAU });
  return { W, H, pal, mode, pts, boost: 0 };
}
function starsDraw(g, st, t, dt) {
  const { W, H, pal, pts } = st, night = st.mode === 'night', P = POINTER, R = 130;
  st.boost = Math.max(0, st.boost - dt);
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, pal.bg); gr.addColorStop(1, mixc(pal.bg, pal.acc, night ? 0.12 : 0.08)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const k = 1 + st.boost * 3;
  for (const p of pts) {
    p.x += p.vx * dt * k; p.y += p.vy * dt * k;
    if (P.on) { const dx = P.x - p.x, dy = P.y - p.y, d = Math.hypot(dx, dy); if (d < R * 1.6 && d > 1) { p.x += (dx / d) * 18 * dt; p.y += (dy / d) * 18 * dt; } }
    if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20; if (p.y < -20) p.y = H + 20; if (p.y > H + 20) p.y = -20;
  }
  const lc = night ? '255,255,255' : hex(pal.acc).join(',');
  g.lineWidth = 1;
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y); if (d > R) continue;
    g.strokeStyle = `rgba(${lc},${(1 - d / R) * (night ? 0.22 : 0.2)})`; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  }
  if (P.on) for (const p of pts) { const d = Math.hypot(P.x - p.x, P.y - p.y); if (d < R * 1.3) { g.strokeStyle = rgba(pal.acc, (1 - d / (R * 1.3)) * 0.5); g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(p.x, p.y); g.stroke(); } }
  for (const p of pts) { const tw = 0.6 + 0.4 * Math.sin(t * 1.7 + p.p); g.fillStyle = night ? `rgba(255,255,255,${0.55 + 0.45 * tw})` : rgba(pal.acc, 0.45 + 0.4 * tw); g.beginPath(); g.arc(p.x, p.y, p.r * (1 + st.boost * 0.6), 0, TAU); g.fill(); }
}
function starsEv(st, kind) { if (kind !== 'bad') st.boost = kind === 'perfect' ? 1.4 : 0.6; }

function abyssInit(W, H, mode, rand) {
  const jel = [], bub = [], n = Math.max(4, Math.min(8, Math.round(W * H / 160000)));
  for (let i = 0; i < n; i++) jel.push({ x: rand() * W, y: rand() * H, s: 18 + rand() * 26, p: rand() * TAU, v: 6 + rand() * 10, hue: rand() < 0.5 ? '#6FE7FF' : rand() < 0.5 ? '#C89BFF' : '#FF9AD5' });
  for (let i = 0; i < 40; i++) bub.push({ x: rand() * W, y: rand() * H, r: 1 + rand() * 2.5, v: 14 + rand() * 26, p: rand() * TAU });
  return { W, H, mode, jel, bub };
}
function abyssDraw(g, st, t, dt) {
  const { W, H } = st, night = st.mode === 'night';
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, night ? '#05213A' : '#BFE4F2'); gr.addColorStop(1, night ? '#010611' : '#E8F5FA'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // rayons de lumière
  for (let i = 0; i < 4; i++) { const x = W * (0.15 + i * 0.25) + Math.sin(t * 0.2 + i) * 40; const lg = g.createLinearGradient(0, 0, 0, H * 0.8); lg.addColorStop(0, `rgba(255,255,255,${night ? 0.06 : 0.22})`); lg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(x - 30, 0); g.lineTo(x + 30, 0); g.lineTo(x + 120, H * 0.8); g.lineTo(x - 10, H * 0.8); g.fill(); }
  for (const b of st.bub) { b.y -= b.v * dt; if (b.y < -10) { b.y = H + 10; } g.strokeStyle = night ? 'rgba(170,230,255,.35)' : 'rgba(40,120,160,.3)'; g.lineWidth = 1; g.beginPath(); g.arc(b.x + Math.sin(t * 1.5 + b.p) * 4, b.y, b.r, 0, TAU); g.stroke(); }
  g.globalCompositeOperation = night ? 'lighter' : 'source-over';
  for (const j of st.jel) {
    const pulse = Math.sin(t * 1.8 + j.p), s = j.s * (1 + 0.08 * pulse), w = s * (1 - 0.12 * pulse);
    j.y -= j.v * dt * (0.5 + 0.5 * Math.max(0, -pulse)); if (j.y < -s * 4) { j.y = H + s * 2; }
    const x = j.x + Math.sin(t * 0.3 + j.p) * 20, y = j.y;
    const glow = g.createRadialGradient(x, y, 0, x, y, s * 2.6); glow.addColorStop(0, rgba(j.hue, night ? 0.22 : 0.12)); glow.addColorStop(1, rgba(j.hue, 0)); g.fillStyle = glow; g.fillRect(x - s * 3, y - s * 3, s * 6, s * 6);
    g.strokeStyle = rgba(j.hue, night ? 0.45 : 0.55); g.lineWidth = 1.2;
    for (let k = 0; k < 5; k++) { g.beginPath(); const tx = x - w * 0.7 + (k * w * 1.4) / 4; g.moveTo(tx, y); for (let q = 1; q <= 8; q++) g.lineTo(tx + Math.sin(t * 2 + k + q * 0.6 + j.p) * 3, y + q * s * 0.28); g.stroke(); }
    g.fillStyle = rgba(j.hue, night ? 0.55 : 0.6); g.beginPath(); g.ellipse(x, y, w, s * 0.8, 0, Math.PI, 0); g.closePath(); g.fill();
    g.fillStyle = `rgba(255,255,255,${night ? 0.25 : 0.4})`; g.beginPath(); g.ellipse(x - w * 0.3, y - s * 0.45, w * 0.25, s * 0.14, -0.3, 0, TAU); g.fill();
  }
  g.globalCompositeOperation = 'source-over';
}

function anatomyInit(W, H, mode, rand) {
  const pts = [];
  for (let i = 0; i < 520; i++) {
    const a = rand() * TAU, edge = i < 340, k = edge ? 1 : Math.sqrt(rand()) * 0.95;
    const x = 16 * Math.sin(a) ** 3, y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
    pts.push({ x: x * k, y: y * k + (edge ? 0 : 1), j: rand() * TAU, s: 0.6 + rand() * 1.4 });
  }
  const flow = []; for (let i = 0; i < 60; i++) flow.push({ u: rand(), side: i % 2, v: 0.04 + rand() * 0.03 });
  return { W, H, mode, pts, flow, kick: 0 };
}
const beat = p => Math.exp(-(((p - 0.05) / 0.05) ** 2)) + 0.6 * Math.exp(-(((p - 0.25) / 0.05) ** 2));
function anatomyDraw(g, st, t, dt) {
  const { W, H } = st, night = st.mode === 'night';
  st.kick = Math.max(0, st.kick - dt * 0.4);
  const gr = g.createRadialGradient(W * 0.72, H * 0.38, 0, W * 0.72, H * 0.38, Math.max(W, H) * 0.8);
  gr.addColorStop(0, night ? '#2A0B12' : '#FFE9EC'); gr.addColorStop(1, night ? '#0E0709' : '#FBF0F1'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const bpm = 64 + st.kick * 50, p = (t * bpm / 60) % 1, b = beat(p), cx = W * 0.72, cy = H * 0.38, sc = Math.min(W, H) * 0.0125 * (1 + 0.07 * b + st.kick * 0.03);
  // circulation : deux boucles (sang oxygéné en rouge, désoxygéné en bleu)
  const loop = (u, side) => { const a = u * TAU, rx = W * 0.28, ry = H * 0.3; return [cx + (side ? 1 : -1) * (rx * 0.5 + Math.cos(a) * rx * 0.5), cy + Math.sin(a) * ry]; };
  g.lineWidth = 1;
  for (const side of [0, 1]) { g.strokeStyle = side ? (night ? 'rgba(255,90,110,.12)' : 'rgba(180,25,47,.12)') : (night ? 'rgba(110,150,255,.12)' : 'rgba(40,80,190,.12)'); g.beginPath(); for (let u = 0; u <= 1.001; u += 0.02) { const [x, y] = loop(u, side); u ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  for (const f of st.flow) { f.u = (f.u + f.v * dt * (1 + b * 1.5 + st.kick)) % 1; const [x, y] = loop(f.u, f.side); g.fillStyle = f.side ? (night ? 'rgba(255,92,108,.8)' : 'rgba(179,25,47,.7)') : (night ? 'rgba(120,160,255,.8)' : 'rgba(40,80,190,.6)'); g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill(); }
  g.globalCompositeOperation = night ? 'lighter' : 'source-over';
  for (const q of st.pts) {
    const jx = Math.sin(t * 2 + q.j) * 0.25, jy = Math.cos(t * 1.7 + q.j) * 0.25;
    g.fillStyle = night ? `rgba(255,${80 + (q.s * 40 | 0)},${100 + (q.s * 20 | 0)},${0.35 + 0.35 * b})` : `rgba(179,25,47,${0.3 + 0.3 * b})`;
    g.fillRect(cx + (q.x + jx) * sc, cy + (q.y + jy) * sc, q.s, q.s);
  }
  g.globalCompositeOperation = 'source-over';
}
function anatomyEv(st, kind) { if (kind !== 'bad') st.kick = Math.min(1, st.kick + (kind === 'perfect' ? 0.6 : 0.25)); }

function goldInit(W, H, mode, rand) { const ps = []; for (let i = 0; i < Math.min(140, W * H / 9000); i++) ps.push({ x: rand() * W, y: rand() * H, v: 8 + rand() * 22, r: 0.6 + rand() * 1.8, p: rand() * TAU }); return { W, H, mode, ps, rain: 0 }; }
function goldDraw(g, st, t, dt) {
  const { W, H } = st, night = st.mode === 'night';
  st.rain = Math.max(0, st.rain - dt * 0.6);
  const gr = g.createRadialGradient(W * 0.5, H * 1.05, 0, W * 0.5, H, Math.max(W, H)); gr.addColorStop(0, night ? '#2A2110' : '#FFF4D6'); gr.addColorStop(1, night ? '#0A0907' : '#F8F4EA'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = night ? 'lighter' : 'source-over';
  for (const p of st.ps) {
    p.y -= p.v * dt * (1 + st.rain * 3); p.x += Math.sin(t * 0.6 + p.p) * 6 * dt; if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
    const tw = 0.5 + 0.5 * Math.sin(t * 3 + p.p * 3);
    g.fillStyle = night ? `rgba(242,200,90,${0.25 + 0.6 * tw})` : `rgba(160,118,20,${0.2 + 0.45 * tw})`;
    g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill();
    if (tw > 0.93) { g.fillRect(p.x - p.r * 3, p.y - 0.5, p.r * 6, 1); g.fillRect(p.x - 0.5, p.y - p.r * 3, 1, p.r * 6); }
  }
  g.globalCompositeOperation = 'source-over';
}
function goldEv(st, kind) { if (kind !== 'bad') st.rain = kind === 'perfect' ? 1 : 0.4; }


/* ---------- Noël kawaii : village enneigé pastel, sapin à guirlande, cadeaux, bonhomme de neige, Doudou en bonnet ---------- */
const XMAS = {
  day: { sky: ['#F7C1DC', '#FFF1F7'], cloud: ['#FFFFFF', '#FFE6F1', '#F2C6DD'], far: '#D8C6F2', farHi: '#EDE2FC', near: '#BDE7D8', nearHi: '#E0F6EC', snow: ['#FFFFFF', '#E9F1FB', '#D2E2F4'], spark: '#FFFFFF',
    wall: ['#FFD3E6', '#F4A3C4'], roof: '#FFFFFF', roof2: '#DCCCF0', win: '#FFF0B8', door: '#C9638F', trunk: '#8A5A3C', tree: ['#3FAF82', '#63CFA0', '#2B8A62'], star: '#FFE680',
    bulbs: ['#FF5A7E', '#FFD23F', '#4DB3FF', '#FF8EDB'], off: '#8FBFA8', gifts: [['#FF5A7E', '#FFFFFF'], ['#4DB3FF', '#FFD23F'], ['#7BD672', '#FF5A7E'], ['#B77BFF', '#FFFFFF'], ['#FFB84A', '#4DB3FF'], ['#FF8EDB', '#FFFFFF']],
    man: ['#FFFFFF', '#DCE8F6'], scarf: '#FF5A7E', hat: '#4A3A6A', nose: '#FF9A3C', coal: '#3A3048', twig: '#8A5A3C', heart: ['#FF6F9F', '#FFB8D0', '#B03A66'], hatc: '#E5484D', flake: '#FFFFFF' },
  night: { sky: ['#190F40', '#6B3B7C'], cloud: ['#6A4A8C', '#8C6AAE', '#4A3470'], far: '#3A2E6E', farHi: '#5A4A94', near: '#2E3A66', nearHi: '#4A5C94', snow: ['#C9D6F2', '#A8B8E0', '#8A9CCC'], spark: '#FFFFFF',
    wall: ['#6E4A8E', '#4E3470'], roof: '#E6EEFF', roof2: '#AEBCE6', win: '#FFD873', door: '#3A2658', trunk: '#4A3326', tree: ['#1F7A5A', '#2F9A74', '#145A42'], star: '#FFF0A0',
    bulbs: ['#FF5A7E', '#FFD23F', '#4DB3FF', '#FF8EDB'], off: '#2A5A4A', gifts: [['#E04A74', '#FFE6F0'], ['#3A8AD6', '#FFD23F'], ['#5AB35A', '#FF8A9A'], ['#8A5AD6', '#FFE6F0'], ['#E0963A', '#7ACBFF'], ['#D06AB8', '#FFE6F0']],
    man: ['#E6EEFF', '#B4C2E6'], scarf: '#FF5A7E', hat: '#241A3A', nose: '#FF9A3C', coal: '#1A1426', twig: '#6A4A30', heart: ['#FF6F9F', '#FFB8D0', '#B03A66'], hatc: '#E5484D', flake: '#FFFFFF' },
};
const disk = (g, cx, cy, r, c1, c2) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { if (x * x + y * y > r * r + r * 0.4) continue; g.fillStyle = (x + y * 0.6 > r * 0.45) ? c2 : c1; g.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1); } };
function xmasInit(W, H, mode, rand) {
  const c = XMAS[mode], hz = Math.round(H * 0.56), st = { W, H, c, mode, hz, lit: 6, litAt: null, gifts: 2, flakes: [], clouds: [], sp: [], jump: -9, gust: -9 };
  const bg = off(W, H), g = bg.getContext('2d');
  bands(g, W, 0, hz, c.sky[0], c.sky[1], 9);
  if (mode === 'night') { g.fillStyle = '#FFF4E0'; for (let i = 0; i < W * H / 260; i++) g.fillRect(rand() * W | 0, rand() * hz * 0.7 | 0, 1, 1); g.fillStyle = '#FFF6D8'; g.fillRect(Math.round(W * 0.14), Math.round(H * 0.1), 4, 4); g.fillStyle = '#FFE9A8'; g.fillRect(Math.round(W * 0.14) + 1, Math.round(H * 0.1) + 1, 2, 2); }
  // collines pastel (loin, puis près) avec un liseré de neige
  const hill = (base, amp, k, ph, col, hi) => { for (let x = 0; x < W; x++) { const y = Math.round(base - amp * (0.5 + 0.5 * Math.sin(x * k + ph))); g.fillStyle = col; g.fillRect(x, y, 1, hz + 6 - y); g.fillStyle = hi; g.fillRect(x, y, 1, 2); } };
  hill(hz - H * 0.015, H * 0.09, 0.034, 0.7, c.far, c.farHi); hill(hz + H * 0.02, H * 0.05, 0.06, 2.1, c.near, c.nearHi);
  // petites maisons aux fenêtres chaudes, toit enneigé
  const house = (x, base, w) => {
    const h = Math.round(w * 0.62); g.fillStyle = c.wall[0]; g.fillRect(x, base - h, w, h); g.fillStyle = c.wall[1]; g.fillRect(x + w - 2, base - h, 2, h);
    for (let i = 0; i < Math.ceil(w / 2) + 1; i++) { const rw = w + 4 - i * 2; if (rw <= 0) break; g.fillStyle = i === 0 ? c.roof : c.roof2; g.fillRect(x - 2 + i, base - h - 1 - i, rw, 1); if (i < 2) { g.fillStyle = c.roof; g.fillRect(x - 2 + i, base - h - 1 - i, rw, 1); } }
    g.fillStyle = c.win; g.fillRect(x + 2, base - h + 3, 3, 3); if (w > 14) g.fillRect(x + w - 6, base - h + 3, 3, 3);
    g.fillStyle = c.door; g.fillRect(x + Math.floor(w / 2) - 1, base - 5, 3, 5);
  };
  house(Math.round(W * 0.27), hz + 2, Math.round(W * 0.08)); house(Math.round(W * 0.4), hz + 3, Math.round(W * 0.1)); house(Math.round(W * 0.55), hz + 1, Math.round(W * 0.07));
  // sol enneigé
  bands(g, W, hz + 3, H, c.snow[0], c.snow[2], 6);
  for (let i = 0; i < W * (H - hz) / 26; i++) { g.fillStyle = rand() < 0.5 ? c.snow[1] : c.snow[0]; g.fillRect(rand() * W | 0, hz + 5 + rand() * (H - hz - 5) | 0, 2, 1); }
  // bonhomme de neige
  const sx = Math.round(W * 0.17), sy = hz + Math.round((H - hz) * 0.5), r1 = Math.max(4, Math.min(Math.round(H * 0.05), Math.round(W * 0.06))), r2 = Math.round(r1 * 0.76), r3 = Math.round(r1 * 0.56);
  g.fillStyle = 'rgba(40,60,110,.16)'; g.fillRect(sx - r1, sy + r1 - 1, r1 * 2, 2);
  disk(g, sx, sy, r1, c.man[0], c.man[1]); disk(g, sx, sy - r1 - r2 + 2, r2, c.man[0], c.man[1]); const hy = sy - r1 - r2 * 2 - r3 + 4; disk(g, sx, hy, r3, c.man[0], c.man[1]);
  g.fillStyle = c.coal; g.fillRect(sx - 2, hy - 1, 1, 1); g.fillRect(sx + 1, hy - 1, 1, 1); g.fillRect(sx - 1, hy + 2, 1, 1); g.fillRect(sx, hy + 2, 1, 1); g.fillRect(sx, sy - r1 - 1, 1, 1); g.fillRect(sx, sy - r1 + 2, 1, 1);
  g.fillStyle = c.nose; g.fillRect(sx, hy, 3, 1); g.fillStyle = c.scarf; g.fillRect(sx - r3, hy + r3 - 1, r3 * 2 + 1, 2); g.fillRect(sx + r3 - 2, hy + r3, 2, 4);
  g.fillStyle = c.hat; g.fillRect(sx - r3 - 1, hy - r3 + 1, r3 * 2 + 3, 1); g.fillRect(sx - r3 + 1, hy - r3 - 3, r3 * 2 - 1, 4); g.fillStyle = c.scarf; g.fillRect(sx - r3 + 1, hy - r3 - 1, r3 * 2 - 1, 1);
  st.man = { x: sx, y: sy - r1 - Math.round(r2 * 0.4), r: r1 };
  // sapin
  const cx = Math.round(W * 0.76), gy = hz + Math.round((H - hz) * 0.5), tH = Math.min(Math.round(H * 0.34), Math.round(W * 0.56)), tW = Math.round(tH * 0.62), ty = gy - tH;
  g.fillStyle = c.trunk; g.fillRect(cx - 2, gy - 4, 5, 5); g.fillStyle = 'rgba(40,60,110,.16)'; g.fillRect(cx - tW / 2, gy + 1, tW, 2);
  const tiers = 4, step = tH / (tiers + 0.4);
  for (let i = 0; i < tiers; i++) { const y0 = Math.round(ty + 3 + i * step), hgt = Math.round(step * 1.5), wmax = Math.round(tW * (0.38 + 0.2 * i) / 2 + 3); for (let y = 0; y < hgt; y++) { const w = Math.round((y / hgt) * wmax) + 1; g.fillStyle = c.tree[0]; g.fillRect(cx - w, y0 + y, w * 2 + 1, 1); g.fillStyle = c.tree[1]; g.fillRect(cx - w, y0 + y, Math.max(1, Math.round(w * 0.45)), 1); g.fillStyle = c.tree[2]; g.fillRect(cx + Math.round(w * 0.45), y0 + y, Math.max(1, w - Math.round(w * 0.45) + 1), 1); if (y === hgt - 1) { g.fillStyle = c.roof; for (let x = -w; x <= w; x += 3) g.fillRect(cx + x, y0 + y, 1, 1); } } }
  st.tree = { cx, gy, ty, tW };
  st.bulbs = []; for (let k = 0; k < 12; k++) { const tier = Math.floor(k / 3), u = ((k % 3) + 0.5) / 3, y = Math.round(ty + 3 + tier * step + step * 0.95), w = Math.round(tW * (0.38 + 0.2 * tier) / 2 + 3) * 0.86; st.bulbs.push({ x: Math.round(cx - w + u * 2 * w + (tier % 2 ? 1 : -1)), y, c: c.bulbs[k % 4], p: rand() * 6.28 }); }
  st.bg = bg;
  for (let i = 0; i < 4; i++) { const w = Math.round(W * (0.12 + rand() * 0.14)), h = Math.round(w * 0.34); st.clouds.push({ spr: blobSprite(rand, w, h, c.cloud[0], c.cloud[1], c.cloud[2], 5), x: rand() * W, y: Math.round(hz * (0.06 + rand() * 0.4)), v: 0.6 + rand() * 0.8 }); }
  const nF = Math.min(140, Math.round(W * H / 420)); for (let i = 0; i < nF; i++) st.flakes.push({ x: rand() * W, y: rand() * H, v: 6 + rand() * 9, p: rand() * 6.28, big: rand() < 0.25 });
  // Doudou en bonnet de Père Noël, au pied du sapin
  st.dd = { x: Math.round(W * 0.5), y: hz + Math.round((H - hz) * 0.7) };
  return st;
}
const DD_HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
function xmasDraw(g, st, t) {
  const { c, W, H } = st; g.drawImage(st.bg, 0, 0);
  for (const cl of st.clouds) { const w = cl.spr.width, span = W + w; g.drawImage(cl.spr, Math.round(((cl.x + t * cl.v) % span + span) % span - w), cl.y); }
  const tr = st.tree;
  // étoile du sommet
  const tw = 0.6 + 0.4 * Math.sin(t * 3); g.fillStyle = c.star; g.fillRect(tr.cx, tr.ty - 2, 1, 5); g.fillRect(tr.cx - 2, tr.ty, 5, 1); g.globalAlpha = 0.5 + 0.5 * tw; g.fillRect(tr.cx - 1, tr.ty - 1, 3, 3); g.globalAlpha = 1;
  // guirlande : une ampoule de plus s'allume à chaque bonne réponse (et s'éteint lentement si tu t'arrêtes)
  st.litAt ??= t; // l'horloge de la scène survit à une reconstruction (rotation, jour/nuit)
  const lit = Math.max(3, st.lit - Math.floor((t - st.litAt) / 45)); if (lit < st.lit) { st.lit = lit; st.litAt = t; }
  st.bulbs.forEach((b, i) => { const on = i < lit; g.fillStyle = on ? b.c : c.off; g.fillRect(b.x, b.y, 2, 2); if (on) { const a = 0.35 + 0.35 * Math.sin(t * 2.4 + b.p); g.globalAlpha = a; g.fillStyle = b.c; g.fillRect(b.x - 1, b.y - 1, 4, 4); g.globalAlpha = 1; } });
  // cadeaux au pied (un de plus à chaque réponse parfaite)
  const gpos = [[-9, 0], [7, 0], [-3, 1], [11, 1], [-14, 1], [3, 2]];
  for (let i = 0; i < Math.min(6, st.gifts); i++) { const [dx, dy] = gpos[i], [a, b] = c.gifts[i % c.gifts.length], x = tr.cx + dx - 2, y = tr.gy - 5 + dy + 2; g.fillStyle = a; g.fillRect(x, y, 6, 5); g.fillStyle = b; g.fillRect(x + 2, y, 2, 5); g.fillRect(x, y + 2, 6, 1); g.fillRect(x + 1, y - 1, 1, 1); g.fillRect(x + 4, y - 1, 1, 1); }
  // bonhomme de neige : il fait coucou
  const m = st.man, wv = Math.sin(t * 3.2); g.fillStyle = c.twig; const ex = m.x + m.r + 4, ey = m.y - 2 - Math.round(wv * 2 + 2);
  for (let k = 0; k <= 5; k++) g.fillRect(m.x + m.r - 1 + k, m.y - Math.round(k * (m.y - ey) / 5), 1, 1); g.fillRect(ex + 1, ey - 1, 1, 1); g.fillRect(ex + 1, ey + 1, 1, 1);
  g.fillRect(m.x - m.r + 1, m.y, -4, 1);
  // Doudou
  const dd = st.dd, jt = t - st.jump, jump = jt >= 0 && jt < 0.6 ? Math.round(Math.sin(jt / 0.6 * Math.PI) * 6) : 0, bob = Math.round(Math.sin(t * 2.2)), by = dd.y - 8 - jump + bob;
  g.fillStyle = 'rgba(40,60,110,.18)'; g.fillRect(dd.x - 3, dd.y, 7, 1);
  DD_HEART.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '#') return; const edge = !row[x - 1] || row[x - 1] === '.' || !row[x + 1] || row[x + 1] === '.' || y === 0 || (DD_HEART[y + 1] && DD_HEART[y + 1][x] === '.') || !DD_HEART[y + 1]; g.fillStyle = edge ? c.heart[2] : (x < 3 && y < 3) ? c.heart[1] : c.heart[0]; g.fillRect(dd.x - 3 + x, by + y, 1, 1); }));
  const blink = (t % 4.1) < 0.12; g.fillStyle = '#3A1A2A'; if (blink) { g.fillRect(dd.x - 2, by + 2, 1, 1); g.fillRect(dd.x + 1, by + 2, 1, 1); } else { g.fillRect(dd.x - 2, by + 2, 1, 2); g.fillRect(dd.x + 1, by + 2, 1, 2); }
  g.fillStyle = '#FFB8D0'; g.fillRect(dd.x - 3, by + 3, 1, 1); g.fillRect(dd.x + 3, by + 3, 1, 1);
  g.fillStyle = c.hatc; g.fillRect(dd.x - 2, by - 3, 4, 1); g.fillRect(dd.x - 3, by - 2, 6, 1); g.fillRect(dd.x + 1, by - 4, 2, 1); g.fillStyle = '#FFFFFF'; g.fillRect(dd.x - 3, by - 1, 7, 1); g.fillRect(dd.x + 3, by - 4, 1, 1); g.fillRect(dd.x + 4, by - 3, 1, 1);
  // flocons (une rafale quand on se trompe)
  const gust = t - st.gust < 1.5 ? (1 - (t - st.gust) / 1.5) * 18 : 0;
  g.fillStyle = c.flake; for (const f of st.flakes) { const y = (f.y + t * f.v) % (H + 4), x = (f.x + Math.sin(t * 0.8 + f.p) * 3 + gust * (y / H) + W) % W; g.fillRect(Math.round(x), Math.round(y) - 2, f.big ? 2 : 1, f.big ? 2 : 1); }
  // étincelles des réussites
  st.sp = st.sp.filter(p => t - p.t0 < 0.9); for (const p of st.sp) { const a = 1 - (t - p.t0) / 0.9; g.globalAlpha = a; g.fillStyle = p.c; g.fillRect(Math.round(p.x + p.vx * (t - p.t0)), Math.round(p.y + p.vy * (t - p.t0) + 12 * (t - p.t0) ** 2), 1, 1); } g.globalAlpha = 1;
}
function xmasEv(st, kind, t) {
  if (kind === 'bad') { st.gust = t; return; }
  st.lit = Math.min(st.bulbs.length, st.lit + 1); st.litAt = t;
  if (kind === 'perfect') { st.gifts = Math.min(6, st.gifts + 1); st.jump = t; }
  const b = st.bulbs[Math.min(st.bulbs.length - 1, st.lit - 1)], n = kind === 'perfect' ? 14 : 6;
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.28; st.sp.push({ x: b.x, y: b.y, vx: Math.cos(a) * (8 + (i % 3) * 4), vy: Math.sin(a) * (8 + (i % 3) * 4) - 8, t0: t, c: st.c.bulbs[i % 4] }); }
}

export const SCENE_DEFS = {
  sky: { kind: 'pixel', init: skyInit, draw: skyDraw },
  doudou: { kind: 'pixel', init: doudouInit, draw: doudouDraw, ev: doudouEv },
  meadow: { kind: 'pixel', init: meadowInit, draw: meadowDraw },
  forest: { kind: 'pixel', init: forestInit, draw: forestDraw },
  breath: { kind: 'soft', init: breathInit, draw: breathDraw },
  aurora: { kind: 'soft', init: auroraInit, draw: auroraDraw },
  ecg: { kind: 'hd', init: ecgInit, draw: ecgDraw, ev: ecgEv },
  stars: { kind: 'hd', init: starsInit, draw: starsDraw, ev: starsEv },
  abyss: { kind: 'hd', init: abyssInit, draw: abyssDraw },
  anatomy: { kind: 'hd', init: anatomyInit, draw: anatomyDraw, ev: anatomyEv },
  gold: { kind: 'hd', init: goldInit, draw: goldDraw, ev: goldEv },
  xmas: { kind: 'pixel', init: xmasInit, draw: xmasDraw, ev: xmasEv },
};

/* ---------- moteur ---------- */
const POINTER = { x: 0, y: 0, on: false };
const E = { gain: 1, host: null, cv: null, g: null, def: null, st: null, cfg: null, raf: 0, last: 0, t0: 0, t: 0, acc: 0, dim: false, scale: 1, key: '', resizeT: 0 };
const res = (def, vw, vh) => {
  if (def.kind === 'pixel') { const W = Math.round(Math.max(160, Math.min(260, vw / 5))); return { W, H: Math.round(W * vh / vw), s: 1 }; }
  if (def.kind === 'soft') { const W = 120; return { W, H: Math.round(W * vh / vw), s: 1 }; }
  const s = Math.min(1.5, window.devicePixelRatio || 1); return { W: vw, H: vh, s };
};
function host() {
  if (E.host && E.host.isConnected) return E.host;
  E.host = document.getElementById('bg') || Object.assign(document.createElement('div'), { id: 'bg' });
  E.host.setAttribute('aria-hidden', 'true');
  if (!E.host.isConnected) document.body.prepend(E.host);
  return E.host;
}
function build() {
  const c = E.cfg, h = host();
  stopLoop();
  h.style.opacity = c ? String((c.intensity ?? 1) * E.gain) : '';
  if (!c || E.gain <= 0) { h.innerHTML = ''; h.hidden = true; E.cv = E.g = E.def = E.st = null; return; }
  h.hidden = false;
  if (c.image) {
    h.innerHTML = ''; const d = document.createElement('div'); d.className = 'bgimg';
    // GIF : image fixe à la place en « animations réduites »
    d.style.backgroundImage = `url("${c.reduced && c.poster ? c.poster : c.image}")`;
    d.style.filter = c.blur ? `blur(${c.blur}px)` : ''; h.appendChild(d);
    E.cv = E.g = E.def = E.st = null; return;
  }
  const def = SCENE_DEFS[c.scene]; if (!def) { h.innerHTML = ''; h.hidden = true; return; }
  const vw = Math.max(1, innerWidth), vh = Math.max(1, innerHeight), r = res(def, vw, vh);
  if (!E.cv || !E.cv.isConnected) { h.innerHTML = ''; E.cv = document.createElement('canvas'); h.appendChild(E.cv); }
  E.cv.className = def.kind; E.cv.width = Math.round(r.W * r.s); E.cv.height = Math.round(r.H * r.s);
  E.g = E.cv.getContext('2d'); E.g.imageSmoothingEnabled = def.kind !== 'pixel'; E.scale = r.s; E.def = def;
  E.st = def.init(r.W, r.H, c.mode, rng(1234567), c.pal);
  E.t0 = performance.now() / 1000 - (E.t || 0); E.last = 0;
  if (c.reduced) frame(performance.now(), true); else loop();
}
function frame(now, once = false) {
  if (!E.def || !E.g) return;
  const s = now / 1000, dt = Math.min(0.1, E.last ? s - E.last : 1 / 30) * (E.dim ? 0.5 : 1);
  E.last = s; E.t = once ? 8 : E.t + dt;
  E.g.setTransform(E.scale, 0, 0, E.scale, 0, 0);
  try { E.def.draw(E.g, E.st, E.t, once ? 1 / 30 : dt); } catch (e) { console.error(e); stopLoop(); }
}
function loop() {
  stopLoop();
  const kind = E.def ? E.def.kind : '';
  E.unsub = Anim.subscribe('bg', now => frame(now), { fps: () => { const cap = Anim.sceneCap(kind, Anim.style()); return E.dim ? Math.max(15, cap / 2) : cap; }, still: now => frame(now, true) });
}
function stopLoop() { cancelAnimationFrame(E.raf); E.raf = 0; if (E.unsub) { E.unsub(); E.unsub = null; } }
// Intensité générale du fond (Réglages → Animations), de 0 (coupé) à 1.
export function setGain(g) { g = Math.max(0, Math.min(1, +g)); if (g === E.gain) return; E.gain = g; if (E.cfg) build(); }

// cfg : { scene, mode: 'day' | 'night', pal, intensity, image, blur, reduced } ou null.
export function set(cfg) {
  if (typeof document === 'undefined') return;
  const key = cfg ? JSON.stringify({ ...cfg, image: cfg.image ? cfg.image.length + cfg.image.slice(-32) : null }) : '';
  if (key === E.key) return; E.key = key;
  if (!cfg || !E.cfg || cfg.scene !== E.cfg.scene) E.t = 0;
  E.cfg = cfg; build();
}
export const active = () => !!(E.cfg && (E.cfg.scene || E.cfg.image));
// Pendant une question ou un examen : fond atténué (CSS) et animation ralentie.
export function setDim(on) { E.dim = !!on; }
// Réactions aux réponses : 'perfect' | 'good' | 'bad'.
export function event(kind) { if (E.def && E.def.ev && E.st && E.cfg && !E.cfg.reduced) E.def.ev(E.st, kind, E.t); }
// Miniature : une image fixe de la scène, pour la boutique.
// o (facultatif) : { cw, ch } proportions à dessiner (au lieu de celles de l'élément), { w } finesse du pixel art. Le CSS recadre (object-fit).
export function thumb(canvas, scene, mode, pal, o = {}) {
  const def = SCENE_DEFS[scene]; if (!def || !canvas) return;
  const cw = o.cw || canvas.clientWidth || 160, ch = o.ch || canvas.clientHeight || 100, pw = o.w || 96;
  const r = def.kind === 'pixel' ? { W: pw, H: Math.round(pw * ch / cw), s: 1 } : def.kind === 'soft' ? { W: 80, H: Math.round(80 * ch / cw), s: 1 } : { W: cw, H: ch, s: Math.min(2, window.devicePixelRatio || 1) };
  canvas.width = Math.round(r.W * r.s); canvas.height = Math.round(r.H * r.s);
  const g = canvas.getContext('2d'); g.imageSmoothingEnabled = def.kind !== 'pixel'; g.setTransform(r.s, 0, 0, r.s, 0, 0);
  canvas.classList.toggle('pixel', def.kind === 'pixel');
  const st = def.init(r.W, r.H, mode, rng(1234567), pal);
  try { def.draw(g, st, 8, 1 / 30); } catch (e) { console.error(e); }
}

if (typeof window !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (!E.def || !E.cfg || E.cfg.reduced) return; if (document.hidden) stopLoop(); else { E.last = 0; loop(); } });
  addEventListener('resize', () => { clearTimeout(E.resizeT); E.resizeT = setTimeout(() => { if (E.cfg && !E.cfg.image) build(); }, 220); }, { passive: true });
  addEventListener('pointermove', e => { POINTER.x = e.clientX; POINTER.y = e.clientY; POINTER.on = true; }, { passive: true });
  addEventListener('pointerdown', e => { POINTER.x = e.clientX; POINTER.y = e.clientY; POINTER.on = true; }, { passive: true });
  document.addEventListener('pointerleave', () => { POINTER.on = false; });
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') POINTER.on = false; }, { passive: true });
}
