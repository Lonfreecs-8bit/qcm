// Scènes de l'intro d'ouverture : Flip, Pulse, Concours (+ fondu pour « animations réduites »).
// Chaque scène est une fonction pure du temps t (secondes) : render(t) redessine tout, ce qui rend le saut et le mode court exacts.
// Coordonnées en pixels CSS (le contexte est mis à l'échelle de l'écran avant chaque image).

/* ---------- outils ---------- */
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const lerp = (a, b, p) => a + (b - a) * p;
export const E = {
  outExpo: p => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)),
  inExpo: p => (p <= 0 ? 0 : Math.pow(2, 10 * p - 10)),
  outCubic: p => 1 - Math.pow(1 - p, 3),
  inCubic: p => p * p * p,
  inQuad: p => p * p,
  inQuart: p => p * p * p * p,
  inOut: p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  outBack: p => { const c = 1.9, c3 = c + 1; return 1 + c3 * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); },
};
export function rng(seed) { let s = (seed >>> 0) || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
export const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a)})`;
const WHITE = [255, 255, 255], OK = [76, 195, 138], KO = [240, 100, 92];
const FONT = 'Inter, -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif';
const font = (w, px) => `${w} ${Math.max(1, Math.round(px))}px ${FONT}`;
const gauss = (x, w) => Math.exp(-(x * x) / (2 * w * w));
const LET = ['A', 'B', 'C', 'D', 'E'];

// Contenu de secours (base non importée) : énoncés d'anatomie justes, affichés sans verdict.
export const FALLBACK = {
  chapters: ['Ostéologie', 'Myologie', 'Arthrologie', 'Épaule', 'Coude', 'Poignet', 'Main', 'Hanche', 'Genou', 'Cheville', 'Pied', 'Plexus brachial', 'Plexus lombal', 'Rachis', 'Thorax', 'Bassin'],
  questions: [
    { q: 'À propos du membre supérieur, quelle(s) proposition(s) est (sont) exacte(s) ?', p: { A: 'Le muscle deltoïde est innervé par le nerf axillaire.', B: 'Le nerf médian traverse le canal carpien.', C: "L'humérus s'articule avec la scapula.", D: 'Le radius est situé en dehors de l\'ulna.', E: "Le muscle biceps brachial est fléchisseur du coude." }, key: [], tag: 'QCM Pro !', ch: 'Membre supérieur' },
    { q: 'À propos du membre inférieur, quelle(s) proposition(s) est (sont) exacte(s) ?', p: { A: "Le fémur est l'os le plus long du corps humain.", B: 'La patella est un os sésamoïde.', C: 'Le tibia est situé en dedans de la fibula.', D: 'Le muscle quadriceps fémoral étend le genou.', E: "Le talus s'articule avec le tibia." }, key: [], tag: 'QCM Pro !', ch: 'Membre inférieur' },
    { q: "À propos de l'ostéologie, quelle(s) proposition(s) est (sont) exacte(s) ?", p: { A: 'La clavicule est un os long.', B: 'Le sternum est un os plat.', C: "L'atlas est la première vertèbre cervicale.", D: "L'os coxal s'articule avec le sacrum.", E: 'La scapula est un os plat.' }, key: [], tag: 'QCM Pro !', ch: 'Ostéologie' },
  ],
};

function wrap(ctx, text, maxW, maxLines) {
  const words = String(text).split(/\s+/), lines = []; let cur = '';
  for (const w of words) {
    const tryL = cur ? cur + ' ' + w : w;
    if (ctx.measureText(tryL).width <= maxW || !cur) cur = tryL;
    else { lines.push(cur); cur = w; if (lines.length === maxLines) break; }
  }
  if (lines.length < maxLines && cur) lines.push(cur);
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) lines[maxLines - 1] = ellip(ctx, lines[maxLines - 1] + '…', maxW);
  return lines.map(l => ellip(ctx, l, maxW));
}
function ellip(ctx, s, maxW) {
  if (ctx.measureText(s).width <= maxW) return s;
  let lo = 0, hi = s.length;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (ctx.measureText(s.slice(0, m) + '…').width <= maxW) lo = m; else hi = m - 1; }
  return s.slice(0, lo).trimEnd() + '…';
}
function rrect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

/* ---------- effets communs ---------- */
export function makeCommon(env) {
  const r = rng(7);
  // grain : petite texture de bruit répétée avec un décalage aléatoire à chaque image
  const g = document.createElement('canvas'); g.width = g.height = 160;
  const gx = g.getContext('2d'), id = gx.createImageData(160, 160);
  for (let i = 0; i < id.data.length; i += 4) { const v = (r() * 255) | 0; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  gx.putImageData(id, 0, 0);
  env.grain = env.ctx.createPattern(g, 'repeat');
  env.sparks = Array.from({ length: 190 }, () => ({ a: r() * Math.PI * 2, sp: 0.35 + r() * 1.15, life: 0.55 + r() * 0.95, w: 1 + r() * 2.2, hot: r() < 0.55, k: 2.2 + r() * 2.5 }));
  env.embers = Array.from({ length: 150 }, () => ({ x: r(), y: r(), sp: 0.03 + r() * 0.1, sw: 6 + r() * 26, ph: r() * 6.28, s: 0.6 + r() * 2.2, a: 0.15 + r() * 0.55 }));
  env.rays = Array.from({ length: 16 }, (_, i) => ({ a: (i / 16) * Math.PI * 2 + r() * 0.2, w: 0.04 + r() * 0.09, al: 0.4 + r() * 0.6 }));
}
export function grain(env, a = 0.05) {
  const { ctx, W, H } = env; if (!env.grain) return;
  ctx.save(); ctx.globalAlpha = a * 0.5; ctx.globalCompositeOperation = 'lighter';
  ctx.translate(-((Math.random() * 160) | 0), -((Math.random() * 160) | 0)); ctx.fillStyle = env.grain; ctx.fillRect(0, 0, W + 160, H + 160); ctx.restore();
}
export function vignette(env, a = 0.85) {
  const { ctx, W, H } = env, R = Math.hypot(W, H) / 2;
  const v = ctx.createRadialGradient(W / 2, H / 2, R * 0.35, W / 2, H / 2, R);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${a})`);
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
// Tout ce qui suit l'impact du logo : halo, rayons, braises, onde de choc, éclats, reflet anamorphique. tau = t - impact.
export function impactFX(env, tau, { acc = env.acc, rays = true, embers = true, lift = 1 } = {}) {
  if (tau < 0) return;
  const { ctx, W, H } = env, cx = env.logo.cx, cy = env.logo.cy, D = Math.hypot(W, H), m = Math.min(W, H);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  // halo derrière le logo
  const hp = E.outCubic(seg(tau, 0, 0.6)) * (0.85 + 0.15 * Math.sin(tau * 2.4));
  let gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, m * 0.75);
  gr.addColorStop(0, rgba(acc, 0.42 * hp)); gr.addColorStop(0.35, rgba(acc, 0.14 * hp)); gr.addColorStop(1, rgba(acc, 0));
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  // rayons lents qui couvrent tout l'écran
  if (rays) {
    const ra = seg(tau, 0.05, 0.6) * 0.07, rot = tau * 0.08;
    for (const ry of env.rays) {
      const a = ry.a + rot;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - ry.w) * D, cy + Math.sin(a - ry.w) * D); ctx.lineTo(cx + Math.cos(a + ry.w) * D, cy + Math.sin(a + ry.w) * D); ctx.closePath();
      gr = ctx.createRadialGradient(cx, cy, m * 0.12, cx, cy, D * 0.7);
      gr.addColorStop(0, rgba(acc, ra * ry.al * 2)); gr.addColorStop(1, rgba(acc, 0));
      ctx.fillStyle = gr; ctx.fill();
    }
  }
  // braises qui montent sur toute la largeur
  if (embers) {
    const ea = seg(tau, 0.1, 0.9);
    for (const e of env.embers) {
      const y = ((e.y - tau * e.sp * lift) % 1 + 1) % 1, x = e.x * W + Math.sin(tau * 1.3 + e.ph) * e.sw;
      const fl = 0.6 + 0.4 * Math.sin(tau * 7 + e.ph * 3);
      ctx.fillStyle = rgba(e.ph > 3 ? acc : [255, 214, 160], e.a * ea * fl);
      ctx.fillRect(x, y * H, e.s, e.s);
    }
  }
  // onde de choc (2 anneaux)
  for (const [d, k] of [[0, 1], [0.09, 0.55]]) {
    const p = seg(tau, d, d + 1.0); if (p <= 0 || p >= 1) continue;
    const rr = E.outExpo(p) * D * 0.72;
    ctx.strokeStyle = rgba(WHITE, (1 - p) * 0.75 * k); ctx.lineWidth = (1 - p) * 34 * k + 1;
    ctx.beginPath(); ctx.ellipse(cx, cy, rr, rr * 0.92, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = rgba(acc, (1 - p) * 0.5 * k); ctx.lineWidth = (1 - p) * 80 * k + 1;
    ctx.beginPath(); ctx.ellipse(cx, cy, rr * 0.97, rr * 0.89, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // éclats
  for (const s of env.sparks) {
    const p = tau / s.life; if (p >= 1) continue;
    const pos = q => { const d = (1 - Math.exp(-s.k * q)) / s.k * s.sp * D * 0.55; return [cx + Math.cos(s.a) * d, cy + Math.sin(s.a) * d * 0.8 + 0.18 * H * q * q]; };
    const [x1, y1] = pos(Math.max(0, tau - 0.035)), [x2, y2] = pos(tau);
    ctx.strokeStyle = rgba(s.hot ? WHITE : acc, (1 - p) * (1 - p)); ctx.lineWidth = s.w;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  // reflet anamorphique horizontal (toute la largeur)
  const fa = Math.max(0, 1 - tau / 1.3);
  if (fa > 0) {
    const h = m * 0.006 + 2;
    gr = ctx.createLinearGradient(0, 0, W, 0);
    gr.addColorStop(0, rgba(acc, 0)); gr.addColorStop(0.5, rgba(WHITE, 0.9 * fa)); gr.addColorStop(1, rgba(acc, 0));
    ctx.fillStyle = gr; ctx.fillRect(0, cy - h / 2, W, h);
    gr = ctx.createLinearGradient(0, 0, W, 0);
    gr.addColorStop(0, rgba(acc, 0)); gr.addColorStop(0.5, rgba(acc, 0.35 * fa)); gr.addColorStop(1, rgba(acc, 0));
    ctx.fillStyle = gr; ctx.fillRect(0, cy - h * 6, W, h * 12);
  }
  ctx.restore();
}
// Secousse : somme d'oscillations amorties déclenchées à des instants donnés. hits = [[t, amplitude px]]
export function shakeAt(t, hits) {
  let x = 0, y = 0;
  for (const [t0, a] of hits) {
    const d = t - t0; if (d < 0 || d > 0.9) continue;
    const k = a * Math.exp(-d * 7);
    x += Math.sin(d * 63 + t0) * k; y += Math.cos(d * 51 + t0 * 2) * k * 0.8;
  }
  return [x, y];
}
// Bandes de texte géantes qui défilent sur toute la hauteur (noms de chapitres) : remplissent l'espace.
function marquee(env, rows, pos, alpha, { outline = true, color = WHITE } = {}) {
  const { ctx, W, H } = env; if (alpha <= 0) return;
  const rh = H / rows.length, fs = rh * 0.78;
  ctx.save(); ctx.font = font(700, fs); ctx.textBaseline = 'middle'; ctx.lineWidth = Math.max(1, fs * 0.012);
  rows.forEach((txt, i) => {
    const w = (env._mq ||= {})[txt + fs] ||= ctx.measureText(txt).width;
    if (!w) return;
    const dir = i % 2 ? 1 : -1, off = ((pos * (0.75 + (i % 3) * 0.2) * dir) % w + w) % w;
    const y = rh * (i + 0.5);
    ctx.globalAlpha = alpha * (i % 2 ? 1 : 0.7);
    for (let x = -off; x < W; x += w) {
      if (outline && i % 2 === 0) { ctx.strokeStyle = rgba(color, 1); ctx.strokeText(txt, x, y); }
      else { ctx.fillStyle = rgba(color, 0.55); ctx.fillText(txt, x, y); }
    }
  });
  ctx.restore();
}
const chapterRows = (env, n) => {
  const ch = env.data.chapters.length ? env.data.chapters : FALLBACK.chapters;
  return Array.from({ length: n }, (_, i) => { const a = []; for (let k = 0; k < 6; k++) a.push(ch[(i * 5 + k * 3) % ch.length]); return a.join('  ·  ').toUpperCase() + '  ·  '; });
};

/* ---------- carte de QCM ---------- */
function cardLayout(ctx, card, w, h) {
  const pad = w * 0.055, qfs = h * 0.064, ofs = h * 0.044;
  ctx.font = font(700, qfs);
  const q = wrap(ctx, card.q, w - pad * 2, 3);
  ctx.font = font(500, ofs);
  const keyW = ofs * 1.7;
  const opts = LET.map(l => ellip(ctx, (card.p && card.p[l]) || '', w - pad * 2 - keyW - ofs));
  ctx.font = font(600, h * 0.032);
  const tag = ellip(ctx, card.tag || '', w * 0.4), ch = ellip(ctx, card.ch || '', w * 0.42);
  return { w, h, pad, qfs, ofs, keyW, q, opts, tag, ch };
}
function drawCard(env, card, w, h, { reveal = false, glow = 0 } = {}) {
  const { ctx, acc } = env;
  const L = (card._l && card._l.w === w && card._l.h === h) ? card._l : (card._l = cardLayout(ctx, card, w, h));
  const x = -w / 2, y = -h / 2;
  const bg = ctx.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0, '#171C24'); bg.addColorStop(1, '#0B0E13');
  rrect(ctx, x, y, w, h, h * 0.045); ctx.fillStyle = bg; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = rgba(acc, 0.35 + glow * 0.5); ctx.stroke();
  // pastilles
  ctx.font = font(600, h * 0.032); ctx.textBaseline = 'middle';
  let tx = x + L.pad; const ty = y + L.pad + h * 0.03;
  for (const [txt, dot] of [[L.tag, true], [L.ch, false]]) {
    if (!txt) continue;
    const tw = ctx.measureText(txt).width + h * 0.05 + (dot ? h * 0.03 : 0);
    rrect(ctx, tx, ty - h * 0.03, tw, h * 0.06, h * 0.03); ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fill();
    if (dot) { ctx.fillStyle = rgba(acc, 1); ctx.beginPath(); ctx.arc(tx + h * 0.03, ty, h * 0.009, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(231,233,237,.75)'; ctx.fillText(txt, tx + h * 0.025 + (dot ? h * 0.03 : 0), ty + 1);
    tx += tw + h * 0.02;
  }
  // énoncé
  ctx.font = font(700, L.qfs); ctx.fillStyle = '#E7E9ED'; ctx.textBaseline = 'alphabetic';
  let yy = ty + h * 0.06 + L.qfs;
  for (const l of L.q) { ctx.fillText(l, x + L.pad, yy); yy += L.qfs * 1.2; }
  // propositions
  const top = Math.max(yy + h * 0.01, y + h * 0.4), rowH = (y + h - L.pad - top) / 5;
  LET.forEach((l, i) => {
    const ry = top + rowH * i, good = reveal && card.key.includes(l), bad = reveal && !good && card.bad === l;
    rrect(ctx, x + L.pad, ry + rowH * 0.1, w - L.pad * 2, rowH * 0.8, rowH * 0.2);
    ctx.fillStyle = good ? 'rgba(76,195,138,.16)' : bad ? 'rgba(240,100,92,.16)' : 'rgba(255,255,255,.035)'; ctx.fill();
    if (good || bad) { ctx.lineWidth = 1.5; ctx.strokeStyle = good ? 'rgba(76,195,138,.7)' : 'rgba(240,100,92,.7)'; ctx.stroke(); }
    const ks = rowH * 0.56;
    rrect(ctx, x + L.pad + rowH * 0.18, ry + rowH * 0.22, ks, ks, ks * 0.25);
    ctx.fillStyle = good ? rgba(OK, 1) : bad ? rgba(KO, 1) : 'rgba(255,255,255,.08)'; ctx.fill();
    ctx.font = font(700, ks * 0.55); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = good || bad ? '#04141C' : '#C9CED6'; ctx.fillText(l, x + L.pad + rowH * 0.18 + ks / 2, ry + rowH / 2 + 1);
    ctx.textAlign = 'left'; ctx.font = font(500, L.ofs); ctx.fillStyle = 'rgba(231,233,237,.82)';
    ctx.fillText(L.opts[i], x + L.pad + rowH * 0.18 + ks + L.ofs * 0.6, ry + rowH / 2 + 1);
  });
  ctx.textBaseline = 'alphabetic';
}
function prepCards(env, n, r) {
  const qs = env.data.questions.length ? env.data.questions : FALLBACK.questions;
  return Array.from({ length: n }, (_, i) => {
    const s = qs[i % qs.length], key = Array.isArray(s.key) ? s.key : [];
    const wrong = LET.filter(l => !key.includes(l));
    return { ...s, key, bad: key.length && r() < 0.6 && wrong.length ? wrong[(r() * wrong.length) | 0] : null, _l: null };
  });
}

/* ================================================================
   FLIP : montage de cartes qui accélère, lettres A–E, impact du logo.
   ================================================================ */
export const flip = {
  impact: 4.6, end: 7.9, pro: 5.15, gleam: 5.55, logo: 'slam',
  setup(env) {
    const r = rng(11);
    this.cards = prepCards(env, 30, r);
    this.times = []; let t = 0.95, iv = 0.44;
    while (t < 3.6) { this.times.push(t); t += iv; iv = Math.max(0.045, iv * 0.84); }
    this.times.push(3.6);
    const stamps = ['ok', 'n1', 'ko', 'n05', 'xp', 'ok', 'n02', 'ko'];
    this.kind = this.times.map((_, i) => (i > 2 && i % 3 === 0 ? stamps[(i / 3) % stamps.length | 0] : null));
    this.rows = chapterRows(env, 6);
    this.lines = Array.from({ length: 90 }, () => ({ a: r() * Math.PI * 2, o: r(), l: 0.1 + r() * 0.25, w: 0.5 + r() * 2 }));
    this.streaks = Array.from({ length: 40 }, () => ({ y: r(), l: 0.2 + r() * 0.6, o: r(), w: 1 + r() * 3 }));
    const cues = [{ at: 0, s: 'drone', dur: 4.6, long: true }, { at: 0.52, s: 'beep' }, { at: 1.3, s: 'riser', dur: 3.3, long: true }];
    this.times.forEach((tt, i) => { const nx = this.times[i + 1] ?? 3.6; if (i < this.times.length - 1 && nx - tt > 0.09) cues.push({ at: tt, s: this.kind[i] ? 'hit' : 'flip' }); });
    LET.forEach((_, i) => cues.push({ at: 3.66 + i * 0.12, s: 'slam' }));
    cues.push({ at: 4.25, s: 'suck' }, { at: 4.6, s: 'impact' }, { at: 5.15, s: 'pro' }, { at: 5.55, s: 'shimmer' });
    this.cues = cues;
    this.hits = [...LET.map((_, i) => [3.66 + i * 0.12, 9]), [4.6, 26], [5.15, 9]];
  },
  shake(t) { return shakeAt(t, this.hits); },
  render(t, env) {
    const { ctx, W, H, acc } = env, m = Math.min(W, H);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const tau = t - this.impact;
    // zoom de « l'aspiration » avant l'impact
    const suck = E.inExpo(seg(t, 4.2, 4.58)), Z = 1 + suck * 5;
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(Z, Z); ctx.translate(-W / 2, -H / 2); ctx.globalAlpha = 1 - suck * 0.85;
    // bandes de chapitres géantes, de plus en plus rapides
    const u = seg(t, 1, 4.5), pos = 60 * t + 2600 * Math.pow(u, 3.2);
    marquee(env, this.rows, pos, seg(t, 0.7, 1.5) * (0.07 + 0.06 * u) * (1 - seg(t, 4.3, 4.6)));
    // électrocardiogramme d'ouverture : un trait qui traverse l'écran, un battement au centre
    if (t < 1.4) {
      const p = E.inOut(seg(t, 0.08, 0.95)), a = 1 - seg(t, 0.95, 1.35), y0 = H / 2;
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const path = () => { ctx.beginPath(); for (let x = 0; x <= W * p; x += 3) { const d = (x - W / 2) / W; ctx.lineTo(x, y0 - (gauss(d, 0.006) * 1 - gauss(d - 0.012, 0.005) * 0.35 + gauss(d + 0.02, 0.01) * 0.12) * m * 0.32); } };
      path(); ctx.strokeStyle = rgba(acc, 0.25 * a); ctx.lineWidth = 9; ctx.stroke();
      path(); ctx.strokeStyle = rgba(WHITE, 0.9 * a); ctx.lineWidth = 2; ctx.stroke();
      const hx = W * p, gl = ctx.createRadialGradient(hx, y0, 0, hx, y0, 40);
      gl.addColorStop(0, rgba(WHITE, a)); gl.addColorStop(1, rgba(acc, 0)); ctx.fillStyle = gl; ctx.fillRect(hx - 40, y0 - 40, 80, 80);
      ctx.restore();
    }
    // montage de cartes
    const T = this.times, k = T.findIndex((x, i) => t >= x && t < (T[i + 1] ?? -1));
    if (k >= 0 && t < 3.6 && tau < 0) {
      const t0 = T[k], t1 = T[k + 1], iv = t1 - t0, p = (t - t0) / iv, fast = iv < 0.13;
      const cw = Math.min(W * 0.84, H * 1.3), ch = Math.min(H * 0.76, cw * 0.72);
      // traînées de vitesse
      if (fast) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (const s of this.streaks) { const x = ((s.o + t * 3.1 * s.l) % 1.4 - 0.2) * W; ctx.fillStyle = rgba(acc, 0.22 * (1 - iv / 0.13)); ctx.fillRect(x, s.y * H, s.l * W * 0.6, s.w); }
        ctx.restore();
      }
      const draw = (i, rot, dark, zoom, ghost) => {
        const kind = this.kind[i];
        ctx.save(); ctx.translate(W / 2, H / 2);
        if (kind) { this.stamp(env, kind, zoom); ctx.restore(); return; }
        // page qui tourne autour de son bord gauche
        ctx.translate(-cw / 2, 0); ctx.transform(Math.cos(rot), Math.sin(rot) * 0.18, 0, 1, 0, 0); ctx.translate(cw / 2, 0);
        ctx.scale(zoom, zoom);
        const cd = this.cards[i % this.cards.length];
        if (ghost) { ctx.save(); ctx.globalAlpha = 0.18; ctx.translate(-ghost, 0); drawCard(env, cd, cw, ch, { reveal: i % 2 === 1 }); ctx.translate(ghost * 2, 0); drawCard(env, cd, cw, ch, { reveal: i % 2 === 1 }); ctx.restore(); }
        drawCard(env, cd, cw, ch, { reveal: i % 2 === 1, glow: 1 - Math.min(1, p * 3) });
        if (dark > 0) { rrect(ctx, -cw / 2, -ch / 2, cw, ch, ch * 0.045); ctx.fillStyle = `rgba(0,0,0,${dark})`; ctx.fill(); }
        ctx.restore();
      };
      const turn = seg(p, 0.55, 1), next = k + 1 < T.length - 1 ? k + 1 : -1;
      if (next >= 0 && turn > 0 && !this.kind[k]) draw(next, 0, 0.6 * (1 - turn), 1, 0);
      const rot = this.kind[k] ? 0 : E.inCubic(turn) * Math.PI / 2;
      draw(k, rot, Math.sin(rot) * 0.7, lerp(1.06, 1, E.outCubic(Math.min(1, p * 2.5))), fast ? m * 0.02 : 0);
      // coupes blanches d'une image quand ça va vite
      if (fast && p < 0.18 && k % 2) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(0, 0, W, H); }
    }
    // lettres A–E qui tombent en rafale
    if (t >= 3.62 && tau < 0) {
      const cell = W * 0.9 / 5, fs = Math.min(cell * 1.18, H * 0.55);
      ctx.save(); ctx.font = font(700, fs); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      LET.forEach((l, i) => {
        const ls = 3.66 + i * 0.12, p = seg(t, ls - 0.06, ls); if (p <= 0) return;
        const s = lerp(2.8, 1, E.inCubic(p)), x = W * 0.05 + cell * (i + 0.5), y = H / 2;
        const fresh = 1 - seg(t, ls, ls + 0.25);
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = p;
        ctx.lineWidth = fs * 0.02; ctx.strokeStyle = rgba(acc, 0.9); ctx.strokeText(l, 0, 0);
        ctx.fillStyle = rgba(fresh > 0.01 ? WHITE : acc, 0.18 + 0.82 * fresh); ctx.fillText(l, 0, 0);
        ctx.restore();
      });
      ctx.restore();
    }
    ctx.restore();
    // lignes de vitesse qui convergent vers le centre
    const conv = seg(t, 4.15, 4.6);
    if (conv > 0 && t < this.impact) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const D = Math.hypot(W, H) / 2;
      for (const L of this.lines) {
        const o = ((L.o + t * 2.6) % 1), r1 = D * (1 - o), r2 = r1 + D * L.l;
        ctx.strokeStyle = rgba(o > 0.5 ? WHITE : acc, conv * 0.7); ctx.lineWidth = L.w;
        ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(L.a) * r1, H / 2 + Math.sin(L.a) * r1); ctx.lineTo(W / 2 + Math.cos(L.a) * r2, H / 2 + Math.sin(L.a) * r2); ctx.stroke();
      }
      ctx.restore();
    }
    // après l'impact : bandes lentes en fond + effets
    if (tau >= 0) {
      marquee(env, this.rows, 40 * tau + 300, 0.045 * seg(tau, 0.4, 1.4), { color: acc });
      impactFX(env, tau);
    }
    vignette(env, 0.8); grain(env, 0.07);
    env.flash = tau < 0 ? Math.pow(seg(t, 4.42, 4.6), 2) : Math.pow(Math.max(0, 1 - tau / 0.4), 2);
  },
  // grand visuel plein écran entre deux cartes : ✓, ✗, notes
  stamp(env, kind, zoom) {
    const { ctx, W, H, acc } = env, s = Math.min(W, H) * 0.7 * zoom;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (kind === 'ok' || kind === 'ko') {
      const c = kind === 'ok' ? OK : KO;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s); g.addColorStop(0, rgba(c, 0.35)); g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g; ctx.fillRect(-W, -H, W * 2, H * 2);
      ctx.strokeStyle = rgba(c, 1); ctx.lineWidth = s * 0.11; ctx.beginPath();
      if (kind === 'ok') { ctx.moveTo(-s * 0.36, s * 0.02); ctx.lineTo(-s * 0.1, s * 0.28); ctx.lineTo(s * 0.4, -s * 0.26); }
      else { ctx.moveTo(-s * 0.3, -s * 0.3); ctx.lineTo(s * 0.3, s * 0.3); ctx.moveTo(s * 0.3, -s * 0.3); ctx.lineTo(-s * 0.3, s * 0.3); }
      ctx.stroke();
    } else {
      const txt = { n1: '1', n05: '0,5', n02: '0,2', xp: '+15 XP' }[kind];
      ctx.font = font(700, kind === 'xp' ? s * 0.42 : s * 0.95); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = s * 0.012; ctx.strokeStyle = rgba(acc, 1); ctx.strokeText(txt, 0, 0);
      ctx.fillStyle = rgba(WHITE, 0.92); ctx.fillText(txt, 0, s * 0.02);
      ctx.textAlign = 'left';
    }
  },
};

/* ================================================================
   PULSE : particules → cœur 3D qui bat, ECG, arrêt, choc, le mot « QCM » se forme.
   ================================================================ */
const BEATS = [1.9, 2.75, 3.4, 3.88, 4.25, 4.52], AFTER = [6.35, 7.15, 7.95];
export const pulse = {
  impact: 5.6, end: 8.6, pro: 6.45, gleam: 6.85, logo: 'form', gl: true,
  setup(env) {
    const r = rng(23), N = env.gl ? 16000 : 2600;
    env.ps = env.gl ? 1 : 1.5; // sans WebGL : moins de particules, un peu plus grosses
    this.N = N; this.p = new Float32Array(N * 14); this.buf = new Float32Array(N * 5);
    for (let i = 0; i < N; i++) {
      const o = i * 14, tt = r() * Math.PI * 2, shell = r() < 0.72, rr = shell ? 0.92 + r() * 0.08 : Math.sqrt(r());
      const hx = 16 * Math.pow(Math.sin(tt), 3) / 17, hy = (13 * Math.cos(tt) - 5 * Math.cos(2 * tt) - 2 * Math.cos(3 * tt) - Math.cos(4 * tt)) / 17;
      const depth = Math.sqrt(Math.max(0, 1 - rr * rr)) * 0.55 + 0.05;
      this.p.set([
        (r() * 2 - 1) * 1.9, (r() * 2 - 1) * 1.2, (r() * 2 - 1) * 1.3, // poussière
        hx * rr, hy * rr + 0.1, (r() * 2 - 1) * depth, // cœur
        0, 0, // cible du mot (pixels), remplie dans resize
        r(), r(), r(), r() * 6.28, // aléas
        0.5 + r() * 1.6, r() < 0.12 ? 1 : 0, // taille, particule « chaude »
      ], o);
    }
    this.rows = (env.data.chapters.length ? env.data.chapters : FALLBACK.chapters).slice(0, 40);
    const cues = [{ at: 0, s: 'drone', dur: 5.45, long: true }, { at: 0.6, s: 'beep' }];
    BEATS.forEach(b => cues.push({ at: b, s: 'beat' }, { at: b + 0.02, s: 'beep', f: 988 }));
    cues.push({ at: 3.3, s: 'riser', dur: 1.35, long: true }, { at: 4.72, s: 'flat', dur: 0.78, long: true }, { at: 5.12, s: 'charge', dur: 0.46, long: true },
      { at: 5.6, s: 'zap' }, { at: 5.6, s: 'impact' }, { at: 5.78, s: 'swarm' }, { at: 6.45, s: 'pro' }, { at: 6.85, s: 'shimmer' });
    AFTER.forEach(b => cues.push({ at: b, s: 'beep', f: 988, v: 0.05 }));
    this.cues = cues;
    this.hits = [[5.6, 22], [6.45, 7]];
  },
  resize(env) {
    // cibles du mot « QCM » : pixels du texte dessiné exactement là où le logo HTML s'affiche
    const L = env.logo; if (!L.w || !this.p) return;
    const c = document.createElement('canvas'), sc = Math.min(1, 900 / L.w);
    c.width = Math.ceil(L.w * sc); c.height = Math.ceil(L.h * sc);
    const g = c.getContext('2d'); g.scale(sc, sc);
    g.font = font(700, L.fs); if ('letterSpacing' in g) g.letterSpacing = L.ls + 'px';
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('QCM', L.w / 2, L.base);
    const d = g.getImageData(0, 0, c.width, c.height).data, pts = [];
    for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 128) pts.push(x / sc + L.x, y / sc + L.y);
    const n = pts.length / 2, r = rng(5);
    for (let i = 0; i < this.N; i++) { const k = (r() * n) | 0; this.p[i * 14 + 6] = n ? pts[k * 2] + (r() - 0.5) * 2 : env.W / 2; this.p[i * 14 + 7] = n ? pts[k * 2 + 1] + (r() - 0.5) * 2 : env.H / 2; }
  },
  shake(t) { return shakeAt(t, this.hits); },
  beatAt(t) { let v = 0; for (const b of BEATS) v += gauss(t - b, 0.05) + 0.55 * gauss(t - b - 0.17, 0.05); return v; },
  ecg(t) {
    let v = 0;
    for (const b of t < 5 ? BEATS : AFTER) {
      const d = t - b; if (d < -0.3 || d > 0.45) continue;
      v += 0.12 * gauss(d + 0.13, 0.025) - 0.12 * gauss(d + 0.025, 0.008) + gauss(d, 0.011) - 0.3 * gauss(d - 0.028, 0.01) + 0.22 * gauss(d - 0.2, 0.045);
    }
    return v;
  },
  render(t, env) {
    const { ctx, W, H, acc } = env, m = Math.min(W, H), S = m * 0.47, tau = t - this.impact;
    const P = this.p, B = this.buf, N = this.N;
    const rot = t * 0.55, cr = Math.cos(rot), sr = Math.sin(rot), beat = this.beatAt(t);
    const flat = seg(t, 4.7, 4.95) * (1 - seg(t, 5.55, 5.6)), dark = seg(t, 5.2, 5.5) * (tau < 0 ? 1 : 0);
    const hs = 1 + beat * 0.11 - flat * 0.06, live = 1 - flat * 0.55 - dark * 0.35;
    const ex = tau >= 0 ? E.outExpo(seg(tau, 0, 0.55)) : 0, cx = env.logo.cx, cy = env.logo.cy;
    for (let i = 0; i < N; i++) {
      const o = i * 14, r1 = P[o + 8], r2 = P[o + 9], r3 = P[o + 10], ph = P[o + 11];
      // poussière qui dérive
      let x = P[o] + Math.sin(t * 0.35 + ph) * 0.06, y = P[o + 1] + Math.cos(t * 0.3 + ph * 1.3) * 0.05, z = P[o + 2];
      // vers le cœur
      const hp = E.inOut(seg(t, 1.0 + r1 * 0.9, 2.4 + r1 * 1.1));
      if (hp > 0) {
        let hx = P[o + 3] * hs, hy = P[o + 4] * hs, hz = P[o + 5] * hs;
        const j = flat * 0.08; hx += Math.sin(t * 3 + ph) * j; hy += Math.cos(t * 2.6 + ph) * j;
        const rx = hx * cr - hz * sr, rz = hx * sr + hz * cr;
        x = lerp(x, rx, hp); y = lerp(y, hy, hp); z = lerp(z, rz, hp);
      }
      const k = 2.4 / (2.4 + z);
      let sx = W / 2 + x * S * k, sy = H / 2 - y * S * k;
      let size = (1.2 + P[o + 12] * 1.5) * k * (1 + Math.abs(z - 0.05) * 1.8) * env.ps, al = (0.4 + r2 * 0.6) / (1 + Math.abs(z) * 1.4) * live;
      let heat = P[o + 13] * 0.8 + beat * 0.35;
      if (tau >= 0) {
        // explosion puis le mot se forme
        const dx = sx - cx, dy = sy - cy, dl = Math.hypot(dx, dy) || 1, push = (0.25 + r3 * 0.8) * m * ex;
        const exX = sx + dx / dl * push, exY = sy + dy / dl * push;
        const wp = E.inOut(seg(tau, 0.15 + r1 * 0.3, 0.6 + r1 * 0.3));
        sx = lerp(exX, P[o + 6], wp); sy = lerp(exY, P[o + 7], wp);
        size = lerp(size, (2.6 + P[o + 12] * 1.2) * env.ps * (1 - seg(tau, 1.0, 1.8) * 0.5), wp);
        const fade = seg(tau, 1.2, 2.1);
        sy -= fade * (10 + r2 * 60) * (r3 < 0.35 ? 1 : 0.15); al = lerp(lerp(Math.max(al, 0.75 * (1 - wp * 0.3)), 0.9, wp), r3 < 0.35 ? 0.4 : 0.06, fade);
        heat = lerp(1, heat * 0.3, seg(tau, 0, 0.6));
      }
      if (t < 0.9) al *= seg(t, 0, 0.9);
      const b = i * 5; B[b] = sx; B[b + 1] = sy; B[b + 2] = size; B[b + 3] = al; B[b + 4] = Math.min(1, heat);
    }
    if (env.gl) { ctx.clearRect(0, 0, W, H); env.gl.draw(B, N, acc, W, H); }
    else {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < N; i++) { const b = i * 5, s = B[b + 2]; ctx.fillStyle = rgba(B[b + 4] > 0.5 ? WHITE : acc, B[b + 3]); ctx.fillRect(B[b] - s / 2, B[b + 1] - s / 2, s, s); }
      ctx.restore();
    }
    // halo du cœur à chaque battement
    if (tau < 0 && beat > 0.05) {
      const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, m * 0.6);
      g.addColorStop(0, rgba(acc, 0.22 * beat)); g.addColorStop(1, rgba(acc, 0));
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    this.hud(t, env, flat, dark);
    if (tau >= 0) impactFX(env, tau, { rays: true, embers: true, lift: 0.6 });
    vignette(env, 0.7); grain(env, 0.05);
    env.flash = tau >= 0 ? Math.pow(Math.max(0, 1 - tau / 0.45), 2) : 0;
  },
  hud(t, env, flat, dark) {
    const { ctx, W, H, acc } = env, m = Math.min(W, H), tau = t - this.impact;
    const red = flat > 0.5 && tau < 0, col = red ? KO : acc;
    const ha = seg(t, 0.5, 1.4) * (1 - dark * 0.8) * (tau >= 0 ? 1 - seg(tau, 0, 1.2) * 0.65 : 1) * (red ? 0.75 + 0.25 * Math.sin(t * 30) : 1);
    if (ha <= 0) return;
    ctx.save();
    // grille de moniteur sur tout l'écran
    ctx.strokeStyle = rgba(col, 0.045 * ha); ctx.lineWidth = 1; const gs = Math.max(28, m / 22);
    ctx.beginPath(); for (let x = (W / 2) % gs; x < W; x += gs) { ctx.moveTo(x, 0); ctx.lineTo(x, H); } for (let y = (H / 2) % gs; y < H; y += gs) { ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke();
    // coins
    const pad = Math.max(18, m * 0.035), cl = m * 0.06;
    ctx.strokeStyle = rgba(col, 0.7 * ha); ctx.lineWidth = 2;
    for (const [x, y, sx, sy] of [[pad, pad, 1, 1], [W - pad, pad, -1, 1], [pad, H - pad, 1, -1], [W - pad, H - pad, -1, -1]]) { ctx.beginPath(); ctx.moveTo(x, y + cl * sy); ctx.lineTo(x, y); ctx.lineTo(x + cl * sx, y); ctx.stroke(); }
    // textes de moniteur
    const fs = Math.max(11, m * 0.019); ctx.font = font(600, fs); ctx.fillStyle = rgba(WHITE, 0.6 * ha); ctx.textBaseline = 'top';
    const D = env.data;
    ctx.fillText('QCM PRO !  ·  MONITORING UE5', pad + fs, pad + fs);
    ctx.textBaseline = 'bottom';
    ctx.fillText(D.days != null && D.days >= 0 ? `EXAMEN  J-${D.days}` : 'EXAMEN', pad + fs, H - pad - fs);
    ctx.textAlign = 'right';
    ctx.fillText([D.streak ? `SÉRIE ${D.streak} J` : '', D.level ? `NIV. ${D.level}` : ''].filter(Boolean).join('  ·  ') || 'ANATOMIE', W - pad - fs, H - pad - fs);
    // fréquence cardiaque
    let bpm = 64; for (let i = 1; i < BEATS.length; i++) if (t >= BEATS[i]) bpm = Math.round(60 / (BEATS[i] - BEATS[i - 1]));
    const txt = red ? '– – –' : tau >= 0 ? (tau > 0.7 ? '72' : '– – –') : String(bpm);
    const fy = Math.max(pad + fs, 74); // sous le bouton « Passer »
    ctx.textBaseline = 'top'; ctx.fillText('FC', W - pad - fs, fy);
    ctx.font = font(700, Math.max(34, m * 0.075)); ctx.fillStyle = rgba(red ? KO : WHITE, 0.92 * ha); ctx.fillText(txt, W - pad - fs, fy + fs * 1.4);
    ctx.textAlign = 'left';
    // colonne des chapitres qui défile à gauche
    ctx.font = font(600, fs); const rh = fs * 1.9, col0 = pad + fs, top = H * 0.22, nrow = W < 700 ? 0 : Math.floor((H * 0.5) / rh);
    const off = t * 2.2;
    for (let i = 0; i < nrow; i++) {
      const idx = Math.floor(off) + i, y = top + (i - (off % 1)) * rh, name = this.rows[idx % this.rows.length] || '';
      const fe = Math.min(seg(y, top - rh, top + rh), seg(y, top + nrow * rh, top + (nrow - 2) * rh));
      ctx.fillStyle = rgba(i === 2 ? col : WHITE, (i === 2 ? 0.9 : 0.32) * ha * fe);
      ctx.fillText(name.toUpperCase(), col0, y);
    }
    // ECG pleine largeur, balayage de moniteur
    const base = lerp(H * 0.8, H * 0.86, seg(tau, 0, 0.8)), amp = lerp(H * 0.11, H * 0.06, seg(tau, 0, 0.8)), v = W / 2.4;
    const t0 = 0.6, pen = t > t0 ? ((t - t0) * v) % W : -1;
    if (pen >= 0) {
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const back = W * 0.9, step = 3, n = Math.floor(back / step), chunks = 6;
      for (let c = 0; c < chunks; c++) {
        const a = (1 - c / chunks) * ha, both = () => { ctx.strokeStyle = rgba(col, 0.25 * a); ctx.lineWidth = 8; ctx.stroke(); ctx.strokeStyle = rgba(c === 0 ? WHITE : col, 0.95 * a); ctx.lineWidth = 2; ctx.stroke(); };
        ctx.beginPath(); let last = null;
        for (let i = Math.floor(n * c / chunks); i <= Math.floor(n * (c + 1) / chunks); i++) {
          const tt = t - (i * step) / v; if (tt < t0) break;
          const x = ((tt - t0) * v) % W, y = base - this.ecg(tt) * amp * (flat > 0.9 && tt > 4.8 && tt < 5.6 ? 0 : 1);
          if (last !== null && x > last) { both(); ctx.beginPath(); ctx.moveTo(x, y); } else ctx.lineTo(x, y);
          last = x;
        }
        both();
      }
      const py = base - this.ecg(t) * amp, g = ctx.createRadialGradient(pen, py, 0, pen, py, 26);
      g.addColorStop(0, rgba(WHITE, ha)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.fillRect(pen - 26, py - 26, 52, 52);
    }
    ctx.restore();
  },
};

/* ================================================================
   CONCOURS : chrono 45:00 géant, 36 cartes (mélange, éventail, tourbillon), A–E, impact.
   ================================================================ */
export const concours = {
  impact: 5.5, end: 8.4, pro: 6.05, gleam: 6.45, logo: 'slam',
  setup(env) {
    const r = rng(31), ch = env.data.chapters.length ? env.data.chapters : FALLBACK.chapters;
    this.cards = Array.from({ length: 36 }, (_, i) => ({ face: i % 3 === 0 ? LET[i % 5] : (ch[i % ch.length] || ''), letter: i % 3 === 0, rz: (r() - 0.5) * 0.08, ord: 0, j: r() }));
    const ord = [...Array(36).keys()].sort(() => r() - 0.5); ord.forEach((c, k) => { this.cards[c].ord = k; });
    this.dust = Array.from({ length: 160 }, () => ({ x: r(), y: r(), s: 0.5 + r() * 1.8, sp: 0.01 + r() * 0.03, ph: r() * 6.28 }));
    this.puffs = Array.from({ length: 5 * 14 }, () => ({ a: Math.PI + r() * Math.PI, sp: 0.3 + r(), s: 1 + r() * 3 }));
    const cues = [{ at: 0, s: 'drone', dur: 5.42, long: true }];
    let prev = 2700;
    for (let t = 0.6; t < 3.4; t += 0.004) { const s = Math.floor(this.secs(t)); if (s !== prev) { if (!cues.length || t - (cues[cues.length - 1].at || 0) > 0.11) cues.push({ at: t, s: 'tick', f: s % 2 ? 2300 : 1500 }); prev = s; } }
    cues.push({ at: 1.0, s: 'riffle', dur: 0.5 }, { at: 1.95, s: 'riffle', dur: 0.55 }, { at: 2.5, s: 'swish' }, { at: 3.4, s: 'riser', dur: 2.02, long: true });
    LET.forEach((_, i) => cues.push({ at: 4.45 + i * 0.1, s: 'slam' }));
    cues.push({ at: 4.95, s: 'suck' }, { at: 5.3, s: 'buzzer' }, { at: 5.5, s: 'impact' }, { at: 6.05, s: 'pro' }, { at: 6.45, s: 'shimmer' });
    this.cues = cues;
    this.hits = [...LET.map((_, i) => [4.45 + i * 0.1, 10]), [5.5, 26], [6.05, 9]];
  },
  secs(t) { return 2700 * (1 - E.inQuart(seg(t, 0.6, 5.3))); },
  shake(t) { return shakeAt(t, this.hits); },
  render(t, env) {
    const { ctx, W, H, acc } = env, m = Math.min(W, H), tau = t - this.impact;
    const cold = [205, 225, 255];
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const off = seg(t, 5.38, 5.46) * (tau < 0 ? 1 : 0); // noir total juste avant l'impact
    // faisceau de lumière froide (amphi)
    const beam = seg(t, 0.1, 1.2) * (1 - off) * (tau >= 0 ? 0.45 : 1);
    if (beam > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, rgba(cold, 0.2 * beam)); g.addColorStop(1, rgba(cold, 0.02 * beam));
      ctx.beginPath(); ctx.moveTo(W * 0.42, -10); ctx.lineTo(W * 0.58, -10); ctx.lineTo(W * 0.95, H); ctx.lineTo(W * 0.05, H); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
      for (const d of this.dust) {
        const y = ((d.y + t * d.sp) % 1) * H, half = lerp(W * 0.08, W * 0.45, y / H), x = W / 2 + (d.x * 2 - 1) * half + Math.sin(t + d.ph) * 6;
        ctx.fillStyle = rgba(cold, (0.25 + 0.35 * Math.sin(t * 2 + d.ph) ** 2) * beam); ctx.fillRect(x, y, d.s, d.s);
      }
      ctx.restore();
    }
    // après l'impact : mur de cartes sur tout l'écran
    if (tau >= 0) this.wall(env, tau);
    // chrono géant
    if (tau < 0 && off < 1) this.chrono(env, t, 1 - off);
    // cartes
    if (tau < 0 && t > 0.95) this.deck(env, t, 1 - off);
    // tuiles A–E
    if (tau < 0 && t > 4.2) this.tiles(env, t, 1 - off);
    if (tau >= 0) impactFX(env, tau, { lift: 0.8 });
    // fissure de lumière à l'impact
    if (tau >= 0 && tau < 0.5) {
      const p = E.outExpo(seg(tau, 0, 0.35)), w = lerp(4, W, p);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(W / 2 - w / 2, 0, W / 2 + w / 2, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, rgba(WHITE, 1 - tau / 0.5)); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(W / 2 - w / 2, 0, w, H); ctx.restore();
    }
    vignette(env, 0.85); grain(env, 0.07);
    env.flash = Math.max(tau >= 0 ? Math.pow(Math.max(0, 1 - tau / 0.35), 2) : 0, t > 5.28 && t < 5.36 ? 0.25 : 0);
  },
  chrono(env, t, a) {
    const { ctx, W, H, acc } = env, s = this.secs(t), fs = Math.min(W * 0.27, H * 0.42), cw = fs * 0.62;
    const urgent = s < 60, col = urgent ? KO : acc, al = seg(t, 0.25, 0.9) * a * (t > 4.9 ? lerp(1, 0.4, seg(t, 4.9, 5.25)) : 1);
    // chiffres de la seconde affichée (v1) et de la précédente (v0) : chaque position qui change glisse en même temps
    const dg = v => { const mm = Math.floor(v / 60), ss = v % 60; return [Math.floor(mm / 10) % 10, mm % 10, -1, Math.floor(ss / 10), ss % 10]; };
    const v1 = Math.max(0, Math.floor(s)), digits = dg(v1), prev = dg(Math.min(2700, v1 + 1));
    const frac = t > 0.6 ? s - v1 : 0, slide = frac > 0.8 ? E.outCubic((frac - 0.8) / 0.2) : 0;
    const total = cw * 4 + fs * 0.35, x0 = W / 2 - total / 2, y = H * 0.44;
    ctx.save(); ctx.font = font(700, fs); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let x = x0;
    digits.forEach((d, i) => {
      const w = d < 0 ? fs * 0.35 : cw, cx = x + w / 2; x += w;
      if (d < 0) { ctx.fillStyle = rgba(col, al * (0.5 + 0.5 * (Math.floor(t * 2) % 2))); ctx.fillText(':', cx, y - fs * 0.05); return; }
      // chiffre qui glisse quand il change (seulement le dernier : les autres changent trop lentement pour le voir)
      ctx.save(); ctx.beginPath(); ctx.rect(cx - w / 2, y - fs * 0.55, w, fs * 1.1); ctx.clip();
      const draw = (v, dy, aa) => {
        ctx.lineWidth = fs * 0.012; ctx.strokeStyle = rgba(col, aa * al); ctx.strokeText(String(v), cx, y + dy);
        ctx.fillStyle = rgba(WHITE, aa * al * 0.9); ctx.fillText(String(v), cx, y + dy);
      };
      // compte à rebours : juste après un changement, la partie décimale est proche de 1 ; le nouveau chiffre descend du haut
      if (slide > 0 && prev[i] !== d) { draw(d, -slide * fs * 0.9, 1 - slide * 0.7); draw(prev[i], (1 - slide) * fs * 0.9, slide * 0.8); }
      else draw(d, 0, 1);
      ctx.restore();
    });
    // halo du chrono
    const g = ctx.createRadialGradient(W / 2, y, 0, W / 2, y, fs * 1.6);
    g.addColorStop(0, rgba(col, 0.14 * al)); g.addColorStop(1, rgba(col, 0));
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  },
  cardPos(i, t, env) {
    const { W, H } = env, c = this.cards[i], cw = Math.min(W, H) * 0.12, n = 36;
    // 1. chute en pile
    const dp = E.outCubic(seg(t, 1.0 + i * 0.012, 1.25 + i * 0.012));
    let x = 0, y = lerp(-H * 0.9, -i * 1.1, dp), z = 0, rz = c.rz, ry = Math.PI;
    // 2. mélange : deux moitiés puis entrelacement
    const half = i < 18 ? -1 : 1, sp = E.inOut(seg(t, 1.6, 1.85));
    x = lerp(x, half * cw * 1.25, sp); rz = lerp(rz, half * 0.12, sp);
    const rp = E.inOut(seg(t, 1.95 + c.ord * 0.012, 2.12 + c.ord * 0.012));
    if (rp > 0) { x = lerp(half * cw * 1.25, 0, rp); y = lerp(-i * 1.1, -c.ord * 1.1, rp) - Math.sin(rp * Math.PI) * cw * 0.5; rz = lerp(half * 0.12, c.rz, rp); }
    // 3. éventail sur toute la largeur
    const th = lerp(-1.3, 1.3, c.ord / (n - 1)), R = Math.max(W, H) * 0.62;
    const fp = E.outCubic(seg(t, 2.5 + Math.abs(c.ord - 17.5) * 0.008, 2.95 + Math.abs(c.ord - 17.5) * 0.008));
    if (fp > 0) {
      const fx = Math.sin(th) * R, fy = R * 0.8 - Math.cos(th) * R;
      x = lerp(x, fx, fp); y = lerp(y, fy, fp); rz = lerp(rz, th, fp);
      ry = lerp(Math.PI, 0, E.inOut(seg(t, 2.75 + c.ord * 0.012, 3.0 + c.ord * 0.012)));
      // 4. tourbillon qui accélère
      const vt = t - 3.4, vp = E.inOut(seg(t, 3.4 + c.j * 0.2, 3.85 + c.j * 0.2));
      if (vp > 0) {
        const ang = (c.ord / n) * Math.PI * 2 + 1.2 * vt + 3.4 * vt * vt, shrink = 1 - 0.35 * seg(t, 3.4, 4.9);
        const vx = Math.cos(ang) * W * 0.44 * shrink, vy = Math.sin(ang) * H * 0.2 * shrink - H * 0.04, vz = Math.sin(ang) * 380;
        x = lerp(x, vx, vp); y = lerp(y, vy, vp); z = lerp(z, vz, vp); rz = lerp(rz, ang + Math.PI / 2, vp * 0.6); ry = lerp(ry, vt * 5 + c.j * 3, vp);
      }
      // 5. tout est aspiré au centre
      const cp = E.inCubic(seg(t, 4.95 + c.j * 0.1, 5.35));
      if (cp > 0) { x = lerp(x, 0, cp); y = lerp(y, 0, cp); z = lerp(z, -200, cp); }
    }
    return { x, y, z, rz, ry, cw };
  },
  deck(env, t, a) {
    const { ctx, W, H, acc, dpr } = env, F = 900;
    const st = this.cards.map((_, i) => ({ i, ...this.cardPos(i, t, env) })).sort((p, q) => q.z - p.z);
    const conv = seg(t, 4.95, 5.38);
    for (const s of st) {
      const k = F / (F + s.z), sc = k * (1 - conv * 0.85), sx = Math.cos(s.ry), front = sx >= 0;
      const X = W / 2 + s.x * k, Y = H / 2 + s.y * k, cw = s.cw, ch = cw * 1.4;
      const c = Math.cos(s.rz), sn = Math.sin(s.rz), ax = Math.abs(sx) * sc;
      ctx.setTransform(dpr * c * ax, dpr * sn * ax, -dpr * sn * sc, dpr * c * sc, dpr * X, dpr * Y);
      ctx.globalAlpha = a * (t < 1.25 ? seg(t, 0.95, 1.2) : 1);
      rrect(ctx, -cw / 2, -ch / 2, cw, ch, cw * 0.09);
      const card = this.cards[s.i];
      if (front) {
        ctx.fillStyle = '#EEF1F5'; ctx.fill();
        ctx.fillStyle = card.letter ? rgba(acc, 1) : '#14171C';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if (card.letter) { ctx.font = font(700, cw * 0.7); ctx.fillStyle = '#0D0F12'; ctx.fillText(card.face, 0, cw * 0.02); }
        else {
          ctx.font = font(700, cw * 0.13); const words = card.face.split(' ');
          const lines = words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [card.face];
          lines.forEach((l, j) => ctx.fillText(l.length > 13 ? l.slice(0, 12) + '…' : l, 0, (j - (lines.length - 1) / 2) * cw * 0.16));
          ctx.fillStyle = rgba(acc, 1); ctx.fillRect(-cw * 0.25, ch * 0.32, cw * 0.5, cw * 0.035);
        }
      } else {
        const g = ctx.createLinearGradient(0, -ch / 2, 0, ch / 2); g.addColorStop(0, '#1A2029'); g.addColorStop(1, '#0C0F14');
        ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = rgba(acc, 0.6); ctx.stroke();
        rrect(ctx, -cw * 0.38, -ch * 0.4, cw * 0.76, ch * 0.8, cw * 0.06); ctx.strokeStyle = rgba(acc, 0.3); ctx.stroke();
        ctx.font = font(700, cw * 0.26); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = rgba(acc, 0.85); ctx.fillText('Q', 0, 0);
      }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  },
  tiles(env, t, a) {
    const { ctx, W, H, acc } = env, w = Math.min(W * 0.15, H * 0.22), conv = E.inCubic(seg(t, 4.95, 5.36));
    ctx.save();
    LET.forEach((l, i) => {
      const lt = 4.45 + i * 0.1, p = seg(t, lt - 0.22, lt); if (p <= 0) return;
      let x = W / 2 + (i - 2) * W * 0.18, y = lerp(-w, H * 0.74, E.inQuad(p));
      const land = t - lt, sq = land > 0 ? Math.exp(-land * 14) * Math.sin(land * 40) * 0.14 : 0;
      x = lerp(x, W / 2, conv); y = lerp(y, H / 2, conv); const sc = 1 - conv * 0.9;
      ctx.save(); ctx.translate(x, y); ctx.scale(sc * (1 + sq), sc * (1 - sq)); ctx.globalAlpha = a;
      rrect(ctx, -w / 2, -w / 2, w, w, w * 0.16);
      const g = ctx.createLinearGradient(0, -w / 2, 0, w / 2); g.addColorStop(0, rgba(acc, 1)); g.addColorStop(1, rgba(acc.map(v => v * 0.55), 1));
      ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.stroke();
      ctx.font = font(700, w * 0.62); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#04141C'; ctx.fillText(l, 0, w * 0.03);
      ctx.restore();
      // poussière à l'atterrissage
      if (land > 0 && land < 0.6 && conv < 0.2) {
        ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 14; k++) {
          const pf = this.puffs[i * 14 + k], d = (1 - Math.exp(-land * 5)) * pf.sp * w * 1.3;
          ctx.fillStyle = rgba([210, 225, 245], (1 - land / 0.6) * 0.5);
          ctx.fillRect(x + Math.cos(pf.a) * d * 1.6, y + w / 2 + Math.sin(pf.a) * d * 0.5, pf.s, pf.s);
        }
        ctx.globalCompositeOperation = 'source-over';
      }
    });
    ctx.restore();
  },
  wall(env, tau) {
    const { ctx, W, H, acc } = env, cw = Math.max(44, Math.min(W, H) * 0.075), ch = cw * 1.4, gap = cw * 0.35;
    const a = seg(tau, 0.2, 1.2) * 0.13, dx = (tau * 14) % (cw + gap);
    if (a <= 0) return;
    ctx.save(); ctx.strokeStyle = rgba(acc, a * 1.6); ctx.lineWidth = 1;
    let row = 0;
    for (let y = -ch; y < H + ch; y += ch + gap, row++) {
      for (let x = -cw * 2 + (row % 2 ? (cw + gap) / 2 : 0) - dx; x < W + cw; x += cw + gap) {
        const tw = 0.5 + 0.5 * Math.sin(x * 0.07 + y * 0.05 + tau * 2);
        rrect(ctx, x, y, cw, ch, cw * 0.1); ctx.fillStyle = rgba(acc, a * 0.35 * tw); ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
  },
};

/* ---------- fondu simple (animations réduites) ---------- */
export const fade = {
  impact: 0, end: 1.7, pro: 0, gleam: 99, logo: 'fade', cues: [],
  setup() {}, shake() { return [0, 0]; },
  render(t, env) { const { ctx, W, H } = env; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); env.flash = 0; },
};

export const SCENES = { flip, pulse, concours, fade };
