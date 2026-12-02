// Rendu des couches d'un thème v2 : dégradés, couleurs, images et GIF, pixel art animé, particules, effets.
// Chaque couche vit dans #bgl, juste au-dessus du fond animé (#bg). Les animations passent par la boucle unique d'anim.js :
// cadence choisie, adaptation automatique, pause en arrière-plan, image fixe en « animations réduites ».
// Les couches réagissent (au choix du thème) aux bonnes réponses, à la série, au doigt et à l'humeur de Doudou.
import * as Anim from './anim.js';
import { rleDecode } from './themev2.js';

const E = { host: null, layers: [], key: '', reduced: false, dim: false, gain: 1, sig: { streak: 0, mood: 'happy', px: 0.5, py: 0.5 }, pulse: 0, pulseAt: 0, subs: [], ptr: false };
const rng = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rgb = h => { const n = parseInt(String(h).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgba = (h, a) => { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${a})`; };
const TAU = Math.PI * 2;

function host() {
  if (E.host && E.host.isConnected) return E.host;
  E.host = document.getElementById('bgl') || Object.assign(document.createElement('div'), { id: 'bgl' });
  E.host.setAttribute('aria-hidden', 'true');
  if (!E.host.isConnected) { const bg = document.getElementById('bg'); if (bg && bg.nextSibling) bg.parentNode.insertBefore(E.host, bg.nextSibling); else document.body.prepend(E.host); }
  return E.host;
}
const zoneBox = z => (z === 'top' ? { top: 0, height: '50%' } : z === 'bottom' ? { top: '50%', height: '50%' } : { top: 0, height: '100%' });
const baseOpacity = l => (l.op / 100) * E.gain * (E.dim ? 0.55 : 1);

/* ---------- construction ---------- */
function make(l, i) {
  const w = document.createElement('div'); w.className = 'bgl'; const z = zoneBox(l.zone);
  Object.assign(w.style, { top: z.top + (typeof z.top === 'number' ? 'px' : ''), height: z.height, mixBlendMode: l.blend, filter: l.blur ? `blur(${l.blur}px)` : '' });
  w.style.opacity = String(baseOpacity(l)); w.dataset.i = i;
  const rec = { l, w, i, cv: null, g: null };
  const drift = el => { if ((l.dx || l.dy) && !E.reduced && el.animate) { const k = Math.max(0.1, l.spd / 100), t = 40 / k; el.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${l.dx * 6}px,${l.dy * 6}px)` }], { duration: t * 1000, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }); el.style.inset = '-8%'; el.style.width = '116%'; el.style.height = '116%'; } };
  if (l.t === 'solid') w.style.background = l.c;
  else if (l.t === 'grad') {
    const d = document.createElement('div'); d.className = 'bgl-in'; d.style.background = `linear-gradient(${l.ang}deg, ${l.c.join(',')})`;
    if (l.anim && !E.reduced) { d.style.backgroundSize = '200% 200%'; d.animate([{ backgroundPosition: '0% 0%' }, { backgroundPosition: '100% 100%' }], { duration: 60000 / Math.max(0.2, l.spd / 100), iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }); }
    w.appendChild(d); drift(d);
  } else if (l.t === 'img') {
    const d = document.createElement('div'); d.className = 'bgl-in'; d.style.backgroundImage = `url("${l.src}")`; d.style.backgroundSize = l.fit === 'tile' ? 'auto' : l.fit; d.style.backgroundRepeat = l.fit === 'tile' ? 'repeat' : 'no-repeat'; d.style.backgroundPosition = 'center';
    if (l.pix) d.style.imageRendering = 'pixelated';
    w.appendChild(d); drift(d);
  } else if (l.t === 'pix') pixel(rec);
  else if (l.t === 'part') particles(rec);
  else if (l.t === 'fx') effect(rec);
  return rec;
}

/* ---------- pixel art animé ---------- */
function pixel(rec) {
  const { l, w } = rec, cv = document.createElement('canvas'); cv.width = l.w; cv.height = l.h; cv.className = 'bgl-in bgl-pix'; cv.style.objectFit = l.scale; w.appendChild(cv);
  const g = cv.getContext('2d'), rgbs = l.pal.map(c => (c ? rgb(c) : null)), frames = l.fr.map(f => rleDecode(f, l.w * l.h));
  const imgs = frames.map(ix => { const d = new ImageData(l.w, l.h); for (let p = 0; p < ix.length; p++) { const c = rgbs[ix[p]]; if (c) { d.data[p * 4] = c[0]; d.data[p * 4 + 1] = c[1]; d.data[p * 4 + 2] = c[2]; d.data[p * 4 + 3] = 255; } } return d; });
  let k = 0; g.putImageData(imgs[0], 0, 0);
  if (imgs.length > 1 && !E.reduced) sub(rec, now => { k = (k + 1) % imgs.length; g.putImageData(imgs[k], 0, 0); }, () => Math.max(1, l.fps * (l.spd / 100)), () => g.putImageData(imgs[0], 0, 0));
  if (l.dx || l.dy) { /* dérive du pixel art : même mécanisme que les images */ const k2 = Math.max(0.1, l.spd / 100); if (!E.reduced && cv.animate) { cv.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${l.dx * 6}px,${l.dy * 6}px)` }], { duration: 40000 / k2, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }); } }
}
function sub(rec, fn, fps, still) {
  const id = 'bgl-' + rec.i + '-' + Math.random().toString(36).slice(2, 6); E.subs.push(id);
  Anim.subscribe(id, fn, { fps, still: still || false });
}

/* ---------- canvas plein écran ---------- */
function canvasLayer(rec, scale = 0.5) {
  const cv = document.createElement('canvas'); cv.className = 'bgl-in'; const W = Math.max(64, Math.round(innerWidth * scale)), H = Math.max(64, Math.round(innerHeight * scale * (rec.l.zone === 'all' ? 1 : 0.5)));
  cv.width = W; cv.height = H; rec.w.appendChild(cv); rec.cv = cv; rec.g = cv.getContext('2d'); rec.W = W; rec.H = H; return rec.g;
}
// Facteurs de réaction : densité (série), pulsation (bonne réponse), décalage (doigt), teinte (humeur).
const reactK = l => {
  const r = { dens: 1, pulse: 0, ox: 0, oy: 0, mood: 1 };
  if (l.react === 'streak') r.dens = 0.45 + Math.min(1, E.sig.streak / 10) * 0.9;
  else if (l.react === 'answer') r.pulse = E.pulse;
  else if (l.react === 'pointer') { r.ox = (E.sig.px - 0.5) * 40; r.oy = (E.sig.py - 0.5) * 30; }
  else if (l.react === 'mood') r.mood = { happy: 1, proud: 1.25, party: 1.5, worried: 0.7, sleepy: 0.45 }[E.sig.mood] || 1;
  return r;
};
function particles(rec) {
  const { l } = rec, g = canvasLayer(rec, l.k === 'stars' ? 0.5 : 0.6), W = rec.W, H = rec.H, r = rng(l.n * 7919 + l.sz * 31 + l.k.length), cols = l.c, sp = Math.max(0.05, l.spd / 100);
  const P = Array.from({ length: l.n }, (_, i) => ({ x: r() * W, y: r() * H, v: 0.4 + r() * 0.9, ph: r() * TAU, c: cols[i % cols.length], s: 0.6 + r() * 0.8, a: r() * TAU }));
  const sz = l.sz;
  const draw = (now, dt, still) => {
    g.clearRect(0, 0, W, H); const t = now / 1000, k = reactK(l), cnt = Math.max(1, Math.round(P.length * Math.min(1.4, k.dens)));
    for (let i = 0; i < cnt && i < P.length; i++) {
      const p = P[i], a0 = (0.5 + 0.5 * k.mood * 0.5) * (1 + k.pulse * 0.8); let x = p.x + k.ox * p.s, y = p.y + k.oy * p.s;
      if (!still) {
        if (l.k === 'rain') { p.y += (260 + 220 * p.v) * sp * dt * (1 + k.pulse * 0.6); p.x += (l.wind * 0.9) * sp * dt; }
        else if (l.k === 'snow') { p.y += (22 + 30 * p.v) * sp * dt; p.x += (Math.sin(t * 0.8 + p.ph) * 14 + l.wind * 0.3) * dt; }
        else if (l.k === 'petals') { p.y += (26 + 34 * p.v) * sp * dt; p.x += (Math.sin(t * 0.9 + p.ph) * 26 + 12 + l.wind * 0.5) * dt; p.a += dt * (0.8 + p.v); }
        else if (l.k === 'bubbles') { p.y -= (18 + 30 * p.v) * sp * dt; p.x += Math.sin(t * 0.7 + p.ph) * 10 * dt + l.wind * 0.2 * dt; }
        else if (l.k === 'fireflies') { p.x += Math.sin(t * 0.5 + p.ph) * 22 * sp * dt + l.wind * 0.2 * dt; p.y += Math.cos(t * 0.43 + p.ph * 1.7) * 16 * sp * dt; }
        else if (l.k === 'sparks') { p.y -= (90 + 110 * p.v) * sp * dt * (1 + k.pulse); p.x += (Math.sin(p.ph) * 40 + l.wind * 0.6) * dt; if (p.y < -10) { p.y = H + 5; p.x = r() * W; } }
        else if (l.k === 'embers') { p.y -= (24 + 40 * p.v) * sp * dt; p.x += (Math.sin(t * 1.3 + p.ph) * 18 + l.wind * 0.4) * dt; }
        if (p.y > H + 12) { p.y = -8; p.x = Math.random() * W; } if (p.y < -12 && l.k !== 'sparks') { p.y = H + 8; p.x = Math.random() * W; }
        if (p.x > W + 12) p.x = -8; else if (p.x < -12) p.x = W + 8;
      }
      const tw = 0.55 + 0.45 * Math.sin(t * (1.2 + p.v * 2) + p.ph), c = p.c;
      if (l.k === 'stars') { g.fillStyle = rgba(c, a0 * tw); g.fillRect(Math.round(x), Math.round(y), sz, sz); }
      else if (l.k === 'rain') { g.strokeStyle = rgba(c, a0 * 0.7); g.lineWidth = Math.max(1, sz * 0.5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l.wind * 0.06, y + 8 + 8 * p.v); g.stroke(); }
      else if (l.k === 'snow' || l.k === 'bubbles') { g.beginPath(); g.arc(x, y, sz * p.s * 1.4, 0, TAU); if (l.k === 'snow') { g.fillStyle = rgba(c, a0); g.fill(); } else { g.strokeStyle = rgba(c, a0); g.lineWidth = 1; g.stroke(); } }
      else if (l.k === 'petals') { g.save(); g.translate(x, y); g.rotate(p.a); g.fillStyle = rgba(c, a0 * 0.9); g.beginPath(); g.ellipse(0, 0, sz * 1.8 * p.s, sz * 0.9 * p.s, 0, 0, TAU); g.fill(); g.restore(); }
      else if (l.k === 'fireflies') { const rr = sz * 4 * p.s, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, rgba(c, a0 * tw)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
      else if (l.k === 'sparks') { g.strokeStyle = rgba(c, a0 * tw); g.lineWidth = Math.max(1, sz * 0.5); g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.sin(p.ph) * 4, y + 6 + 6 * p.v); g.stroke(); }
      else if (l.k === 'embers') { g.fillStyle = rgba(c, a0 * (0.4 + 0.6 * tw)); g.fillRect(Math.round(x), Math.round(y), sz, sz); }
    }
  };
  draw(1000, 0, true);
  if (!E.reduced) sub(rec, (now, dt) => draw(now, dt, false), () => (l.k === 'stars' || l.k === 'embers' ? 30 : 45), () => draw(1000, 0, true));
}

/* ---------- effets ---------- */
function effect(rec) {
  const { l, w } = rec, p = l.p / 100;
  if (l.k === 'vignette') { const d = document.createElement('div'); d.className = 'bgl-in'; d.style.background = `radial-gradient(ellipse at center, ${rgba(l.c, 0)} ${Math.round(70 - 35 * p)}%, ${rgba(l.c, 0.25 + 0.65 * p)} 100%)`; w.appendChild(d); }
  else if (l.k === 'scan') { const d = document.createElement('div'); d.className = 'bgl-in'; d.style.background = `repeating-linear-gradient(0deg, ${rgba(l.c, 0.05 + 0.3 * p)} 0px, ${rgba(l.c, 0.05 + 0.3 * p)} 1px, transparent 1px, transparent 3px)`; w.appendChild(d); if (!E.reduced && d.animate) d.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(3px)' }], { duration: 1600 / Math.max(0.2, l.spd / 100), iterations: Infinity }); }
  else if (l.k === 'noise') {
    const g = canvasLayer(rec, 0.12), W = rec.W, H = rec.H, draw = () => { const im = g.createImageData(W, H), a = Math.round(14 + 70 * p), [r, gg, b] = rgb(l.c === '#000000' ? '#FFFFFF' : l.c); for (let i = 0; i < W * H; i++) { const v = Math.random(); im.data[i * 4] = r * v; im.data[i * 4 + 1] = gg * v; im.data[i * 4 + 2] = b * v; im.data[i * 4 + 3] = a * v; } g.putImageData(im, 0, 0); };
    draw(); rec.cv.style.imageRendering = 'pixelated'; if (!E.reduced) sub(rec, draw, () => 8, null);
  } else if (l.k === 'waves') {
    const g = canvasLayer(rec, 0.35), W = rec.W, H = rec.H, sp = Math.max(0.05, l.spd / 100), draw = (now) => { g.clearRect(0, 0, W, H); const t = now / 1000 * sp, k = reactK(l); for (let b = 0; b < 3; b++) { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 4) g.lineTo(x, H * (0.62 + b * 0.11) + Math.sin(x * 0.02 + t * (0.8 + b * 0.35) + b) * (6 + 14 * p) * (1 + k.pulse)); g.lineTo(W, H); g.closePath(); g.fillStyle = rgba(l.c, (0.12 + 0.18 * p) * (1 - b * 0.22)); g.fill(); } };
    draw(1000); if (!E.reduced) sub(rec, draw, () => 30, () => draw(1000));
  } else if (l.k === 'aurora') {
    const g = canvasLayer(rec, 0.3), W = rec.W, H = rec.H, sp = Math.max(0.05, l.spd / 100), draw = (now) => { g.clearRect(0, 0, W, H); const t = now / 1000 * sp; for (let b = 0; b < 4; b++) { const cx = W * (0.15 + 0.23 * b) + Math.sin(t * 0.3 + b * 1.7) * W * 0.12, gr = g.createLinearGradient(cx, 0, cx + W * 0.12 * Math.sin(t * 0.2 + b), H * 0.8); gr.addColorStop(0, rgba(l.c, 0)); gr.addColorStop(0.35, rgba(l.c, (0.18 + 0.3 * p) * (0.6 + 0.4 * Math.sin(t * 0.6 + b)))); gr.addColorStop(1, rgba(l.c, 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(cx - W * 0.1, 0); g.bezierCurveTo(cx + 30, H * 0.3, cx - 30 + Math.sin(t + b) * 20, H * 0.6, cx + W * 0.06, H * 0.9); g.lineTo(cx + W * 0.2, H * 0.9); g.bezierCurveTo(cx + W * 0.18, H * 0.5, cx + W * 0.2, H * 0.3, cx + W * 0.12, 0); g.fill(); } };
    draw(1000); if (!E.reduced) sub(rec, draw, () => 24, () => draw(1000));
  }
}

/* ---------- API ---------- */
function teardown() { for (const id of E.subs) Anim.unsubscribe(id); E.subs = []; E.layers = []; if (E.host) E.host.innerHTML = ''; }
// layers : tableau de couches validées (themev2.cleanLayer) ou null. opts : { reduced }
export function set(layers, opts = {}) {
  if (typeof document === 'undefined') return;
  const key = JSON.stringify([layers, !!opts.reduced]); if (key === E.key) return; E.key = key; E.reduced = !!opts.reduced;
  teardown();
  if (!layers || !layers.length) { if (E.host) E.host.hidden = true; return; }
  const h = host(); h.hidden = false;
  layers.forEach((l, i) => { try { const rec = make(l, i); E.layers.push(rec); h.appendChild(rec.w); } catch (e) { console.error('couche ignorée', e); } });
  bindPointer();
}
export const active = () => E.layers.length > 0;
function refreshOpacity() { for (const r of E.layers) r.w.style.opacity = String(baseOpacity(r.l)); }
export function setDim(on) { on = !!on; if (on === E.dim) return; E.dim = on; refreshOpacity(); }
export function setGain(g) { g = Math.max(0, Math.min(1, +g)); if (g === E.gain) return; E.gain = g; refreshOpacity(); if (E.host) E.host.hidden = !E.layers.length || g <= 0; }
// Signaux de l'app : série en cours, humeur de Doudou.
export function signal(o) { Object.assign(E.sig, o); }
// Bonne réponse (perfect), partielle (good), ratée (bad) : une impulsion de 0,7 s pour les couches « réagit aux réponses ».
export function event(kind) { if (!E.layers.length || E.reduced) return; E.pulse = kind === 'perfect' ? 1 : kind === 'good' ? 0.5 : 0.15; E.pulseAt = performance.now(); const decay = () => { const dt = performance.now() - E.pulseAt; E.pulse = Math.max(0, E.pulse - dt / 700 * 0.04 * 16); if (E.pulse > 0.01) requestAnimationFrame(decay); else E.pulse = 0; }; requestAnimationFrame(decay); }
function bindPointer() {
  if (E.ptr || typeof addEventListener !== 'function') return; E.ptr = true;
  addEventListener('pointermove', e => { if (!E.layers.some(r => r.l.react === 'pointer')) return; E.sig.px = e.clientX / innerWidth; E.sig.py = e.clientY / innerHeight; }, { passive: true });
}

/* ---------- formes et polices du thème ---------- */
const RADII = [[2, 2, 2, 2, 6], [6, 8, 10, 12, 20], null, [14, 22, 26, 30, 40]];
const FONTS = { inter: 'Inter, -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif', atkinson: '"Atkinson Hyperlegible", Inter, system-ui, sans-serif', dyslexic: '"OpenDyslexic", Inter, system-ui, sans-serif',
  lexend: '"Lexend", Inter, system-ui, sans-serif', serif: '"Literata", ui-serif, Georgia, serif', system: '-apple-system, BlinkMacSystemFont, system-ui, sans-serif' };
const STYLE_VARS = ['--r-key', '--r-btn', '--r-row', '--r-grp', '--r-sheet', '--bw', '--font-h', '--fw-h'];
// shape : { r, bw, sh, gl } ou null ; type : { h, b, w } ou null. Revient au style normal quand ils sont absents.
export function applyStyle(shape, type) {
  if (typeof document === 'undefined') return; const d = document.documentElement;
  for (const k of STYLE_VARS) d.style.removeProperty(k); delete d.dataset.bw; delete d.dataset.sh; delete d.dataset.gl; delete d.dataset.tfw; d.style.removeProperty('--font');
  if (shape) {
    const rd = RADII[shape.r]; if (rd) ['--r-key', '--r-btn', '--r-row', '--r-grp', '--r-sheet'].forEach((k, i) => d.style.setProperty(k, rd[i] + 'px'));
    if (shape.bw > 1) { d.style.setProperty('--bw', shape.bw + 'px'); d.dataset.bw = shape.bw; }
    if (shape.sh !== 1) d.dataset.sh = shape.sh; if (shape.gl) d.dataset.gl = shape.gl;
  }
  if (type) { if (type.h) d.style.setProperty('--font-h', FONTS[type.h]); if (type.b) d.style.setProperty('--font', FONTS[type.b]); if (type.w) { d.style.setProperty('--fw-h', String(type.w)); d.dataset.tfw = ''; } }
}
export const FONT_FAMILIES = FONTS;
