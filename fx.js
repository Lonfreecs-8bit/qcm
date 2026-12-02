// Effets de récompense : éclats, petit son, vibration, « +XP » qui s'envole. Rien ne bloque un clic ; « animations réduites » respecté.
import { reduced } from './motion.js';
import { find as catFind } from './catalog.js';

let sound = true, ac = null, style = null, pack = null, vol = 1;
export const setSound = on => { sound = !!on; };
// Volume général (0 à 1) : appliqué à tous les sons de l'app. Une valeur absurde revient à 1.
export const setVolume = v => { const n = +v; vol = Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1; };
export const soundOn = () => sound && vol > 0;
export const getPack = () => pack;
// Le navigateur n'autorise le son qu'après un geste : on prépare (et réveille) l'AudioContext au premier toucher ou à la première touche, une seule fois.
let unlocked = false;
export function unlockAudio() {
  if (unlocked || typeof window === 'undefined') return; unlocked = true;
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { /* audio indisponible : sans son */ }
}
export function armAudio() { if (typeof document === 'undefined') return; const h = () => { unlockAudio(); document.removeEventListener('pointerdown', h, true); document.removeEventListener('keydown', h, true); }; document.addEventListener('pointerdown', h, true); document.addEventListener('keydown', h, true); }
// Objets du catalogue : effet de célébration (couleurs et forme des éclats) et pack de sons (forme d'onde, hauteur). null = ceux de base.
export const setStyle = id => { const it = id && catFind(id); style = it && it.kind === 'fx' ? it : null; };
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
  if (!soundOn()) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime, seq = NOTES[kind] || NOTES.perfect, gap = kind === 'level' ? 0.09 : 0.07;
    seq.forEach((f, i) => {
      const o = ac.createOscillator(), v = ac.createGain(), s = t + i * gap;
      o.type = pack ? pack.wave : 'sine'; o.frequency.value = f * (pack ? pack.mul : 1);
      v.gain.setValueAtTime(0.0001, s); v.gain.exponentialRampToValueAtTime(Math.max(0.0002, (kind === 'partial' ? 0.05 : 0.09) * vol), s + 0.012); v.gain.exponentialRampToValueAtTime(0.0001, s + (pack && pack.short ? 0.14 : 0.32));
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

/* ---------- voix instrumentales (koto, shakuhachi, taiko, clochette) : bandes sonores courtes des combos ---------- */
// list : [{ t (s), f (Hz), d (s), v: 'koto' | 'shaku' | 'taiko' | 'bell', g (0 à 1) }]. Respecte le son coupé, le volume et le pack de sons équipé
// (forme d'onde, notes courtes ; la hauteur du pack n'est transposée que par octaves pour rester dans la gamme). Renvoie false si rien n'a été joué.
export function playVoices(list) {
  if (!soundOn() || !Array.isArray(list) || !list.length) return false;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const t0 = ac.currentTime + 0.005, oct = pack && pack.mul > 0 ? 2 ** Math.round(Math.log2(pack.mul)) : 1, wave = pack && pack.wave ? pack.wave : null, short = !!(pack && pack.short);
    const out = ac.createGain(); out.gain.value = Math.min(1, vol); out.connect(ac.destination);
    for (const n of list) {
      const s = t0 + Math.max(0, +n.t || 0), g = Math.max(0.0002, Math.min(0.3, (+n.g || 0.08))), f = Math.max(20, Math.min(4000, (+n.f || 440) * (n.v === 'taiko' ? 1 : oct)));
      const o = ac.createOscillator(), e = ac.createGain(); o.connect(e).connect(out);
      if (n.v === 'taiko') { o.type = 'sine'; o.frequency.setValueAtTime(f * 2.2, s); o.frequency.exponentialRampToValueAtTime(f, s + 0.14); e.gain.setValueAtTime(g, s); e.gain.exponentialRampToValueAtTime(0.0002, s + (+n.d || 0.35)); o.start(s); o.stop(s + (+n.d || 0.35) + 0.02); }
      else if (n.v === 'shaku') { // flûte : attaque douce, léger vibrato
        const d = +n.d || 0.8, lfo = ac.createOscillator(), lg = ac.createGain(); o.type = 'sine'; o.frequency.value = f; lfo.frequency.value = 5.4; lg.gain.value = f * 0.004; lfo.connect(lg).connect(o.frequency);
        e.gain.setValueAtTime(0.0002, s); e.gain.exponentialRampToValueAtTime(g, s + 0.12); e.gain.exponentialRampToValueAtTime(0.0002, s + d); o.start(s); o.stop(s + d + 0.02); lfo.start(s); lfo.stop(s + d + 0.02);
      } else if (n.v === 'bell') { o.type = 'sine'; o.frequency.value = f; const p = ac.createOscillator(), pg = ac.createGain(); p.type = 'sine'; p.frequency.value = f * 2.76; p.connect(pg).connect(e); pg.gain.value = 0.25; const d = short ? 0.3 : (+n.d || 0.9);
        e.gain.setValueAtTime(g, s); e.gain.exponentialRampToValueAtTime(0.0002, s + d); o.start(s); o.stop(s + d + 0.02); p.start(s); p.stop(s + d + 0.02);
      } else { // koto pincé : attaque instantanée, petite chute de hauteur, déclin court
        const d = short ? 0.16 : (+n.d || 0.55); o.type = wave || 'triangle'; o.frequency.setValueAtTime(f * 1.012, s); o.frequency.exponentialRampToValueAtTime(f, s + 0.04);
        e.gain.setValueAtTime(0.0002, s); e.gain.exponentialRampToValueAtTime(g, s + 0.006); e.gain.exponentialRampToValueAtTime(0.0002, s + d); o.start(s); o.stop(s + d + 0.02);
      }
    }
    return true;
  } catch (e) { return false; }
}
