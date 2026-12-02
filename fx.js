// Effets de récompense : éclats, petit son, vibration, « +XP » qui s'envole. Rien ne bloque un clic ; « animations réduites » respecté.
import { reduced } from './motion.js';
import { find as catFind } from './catalog.js';

let sound = true, ac = null, style = null, pack = null;
export const setSound = on => { sound = !!on; };
// Objets du catalogue : effet de célébration (couleurs et forme des éclats) et pack de sons (forme d'onde, hauteur). null = ceux de base.
export const setStyle = id => { const it = id && catFind(id); style = it && it.kind === 'fx' ? it : null; };
export const packInfo = () => (pack ? { wave: pack.wave || 'sine', mul: pack.mul || 1, short: !!pack.short } : null);
export const styleColors = () => (style && Array.isArray(style.colors) && style.colors.length ? style.colors : null);
export const setPack = id => { const it = id && catFind(id); pack = it && it.kind === 'sound' ? it : null; };
// Une particule de forme : cœur, étoile à 4 branches, pétale, ou carré (la forme d'origine : rond ou rectangle).
function shapePath(g, kind, r) {
  g.beginPath();
  if (kind === 'heart') { g.moveTo(0, r * 0.9); g.bezierCurveTo(-r * 1.8, -r * 0.2, -r * 0.8, -r * 1.5, 0, -r * 0.4); g.bezierCurveTo(r * 0.8, -r * 1.5, r * 1.8, -r * 0.2, 0, r * 0.9); }
  else if (kind === 'star') { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = i % 2 ? r * 0.45 : r * 1.5; g.lineTo(Math.cos(a) * k, Math.sin(a) * k); } g.closePath(); }
  else if (kind === 'petal') g.ellipse(0, 0, r * 1.5, r * 0.8, 0, 0, Math.PI * 2);
  else g.rect(-r, -r, r * 2, r * 2);
  g.fill();
}

/* ---------- éclats (canvas éphémère, ~0,8 s) ---------- */
export function burst(x, y, { n = 34, colors = null } = {}) {
  if (reduced() || typeof document === 'undefined') return;
  if (style && style.n) n = Math.round(n * style.n);
  const cs = getComputedStyle(document.documentElement);
  // Les thèmes légendaires ont leurs propres éclats (pluie d'or, cœurs, sang rouge et bleu).
  const SKIN_FX = { gold: ['#F2C85A', '#FFE7A0', '#C9971F', '#FFFFFF'], hearts: ['#FF5C86', '#FF9DB8', '#FFD1DE', '#FFFFFF'], blood: ['#FF3B4E', '#FF8A95', '#6E8BFF', '#FFFFFF'] };
  const pal = colors || (style && style.colors) || SKIN_FX[document.documentElement.dataset.fx] || [cs.getPropertyValue('--ok'), cs.getPropertyValue('--acc'), '#FFD23F', '#FFFFFF'].map(c => c.trim()).filter(Boolean);
  const cv = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.className = 'fx-canvas'; cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  document.body.appendChild(cv);
  const g = cv.getContext('2d'); if (!g) { cv.remove(); return; }
  g.scale(dpr, dpr);
  const ps = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4, v = 3.2 + Math.random() * 4.2;
    return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2.2, r: (2.5 + Math.random() * 3) * (style && style.big ? 1.3 : 1), c: pal[i % pal.length], rot: Math.random() * 6, sq: i % 3 === 0 };
  });
  const t0 = performance.now(), LIFE = 820;
  const step = now => {
    const t = (now - t0) / LIFE;
    g.clearRect(0, 0, innerWidth, innerHeight);
    if (t >= 1) { cv.remove(); return; }
    g.globalAlpha = 1 - t * t;
    for (const p of ps) {
      p.vy += 0.22; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.rot += 0.2;
      g.fillStyle = p.c;
      if (style && style.shape) { g.save(); g.translate(p.x, p.y); g.rotate(style.shape === 'heart' ? 0 : p.rot); shapePath(g, style.shape, p.r); g.restore(); }
      else if (p.sq) { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); g.restore(); }
      else { g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill(); }
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
export function burstFrom(el, opts) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, opts);
}

/* ---------- son (WebAudio, aucun fichier) ---------- */
const NOTES = { perfect: [880, 1318.5], partial: [659.3], level: [523.3, 659.3, 784, 1046.5], badge: [784, 1046.5, 1318.5] };
export function chime(kind = 'perfect') {
  if (!sound) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime, seq = NOTES[kind] || NOTES.perfect, gap = kind === 'level' ? 0.09 : 0.07;
    seq.forEach((f, i) => {
      const o = ac.createOscillator(), v = ac.createGain(), s = t + i * gap;
      o.type = pack ? pack.wave : 'sine'; o.frequency.value = f * (pack ? pack.mul : 1);
      v.gain.setValueAtTime(0.0001, s); v.gain.exponentialRampToValueAtTime(kind === 'partial' ? 0.05 : 0.09, s + 0.012); v.gain.exponentialRampToValueAtTime(0.0001, s + (pack && pack.short ? 0.14 : 0.32));
      o.connect(v).connect(ac.destination); o.start(s); o.stop(s + (pack && pack.short ? 0.16 : 0.34));
    });
  } catch (e) { /* audio indisponible : sans son */ }
}
// Vibration : seulement après une première interaction (sinon le navigateur la refuse et le signale).
export const buzz = ms => { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(ms); } catch (e) { /* ignoré */ } };

/* ---------- « +15 XP » qui s'envole depuis un élément ---------- */
export function floatText(el, text, cls = '') {
  if (!el || typeof document === 'undefined') return;
  const r = el.getBoundingClientRect(), s = document.createElement('span');
  s.className = 'fx-float ' + cls; s.textContent = text; s.setAttribute('aria-hidden', 'true');
  s.style.left = (r.left + r.width / 2) + 'px'; s.style.top = r.top + 'px';
  document.body.appendChild(s);
  setTimeout(() => s.remove(), reduced() ? 900 : 1300);
}
