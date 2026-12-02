// Moteur d'animation : UNE seule boucle (requestAnimationFrame) pour toute l'app.
// Chaque animation continue (fond animé, Doudou, son espace…) s'y abonne avec sa propre cadence maximale ;
// la boucle applique la cadence choisie (Auto, 120, 60, 30 ips ou Arrêt), détecte la fréquence réelle de l'écran
// (120 Hz sur iPad Pro ProMotion), se met en pause quand l'app est cachée, baisse d'un cran si ça saccade
// et remonte quand tout redevient fluide. Les mouvements sont calculés sur le temps réel (dt en secondes) :
// même vitesse à 30, 60 ou 120 ips. Les calculs de décision sont des fonctions pures, testées à part.

/* ---------- calculs purs ---------- */
export const RATES = [30, 48, 60, 75, 90, 100, 120, 144, 165, 240];
// Fréquence de l'écran d'après les intervalles entre deux images (ms) : médiane, arrondie à la fréquence courante la plus proche.
export function detectRefresh(intervals) {
  const s = intervals.filter(x => x > 2 && x < 100).sort((a, b) => a - b); if (s.length < 8) return 60;
  const med = s[Math.floor(s.length / 2)], hz = 1000 / med;
  return RATES.reduce((b, r) => (Math.abs(r - hz) < Math.abs(b - hz) ? r : b), 60);
}
// Cadence visée. pref : 'auto' | '120' | '60' | '30' | 'off' ; adapt : crans retirés pour cause de saccades (0, 1, 2) ; low : batterie faible.
export const LADDER = [120, 60, 30];
export function targetFps({ pref = 'auto', refresh = 60, adapt = 0, low = false, hidden = false, reduced = false } = {}) {
  if (hidden || pref === 'off' || reduced) return 0;
  let f = pref === 'auto' ? refresh : Math.min(+pref || 60, refresh);
  if (low) f = Math.min(f, 30);
  for (let i = 0; i < adapt; i++) { const next = LADDER.find(x => x < f - 1); if (next) f = next; }
  return Math.max(30, Math.min(f, refresh));
}
// Faut-il calculer une image maintenant ? (tolérance d'un quart d'image : pas de « une sur deux » à cause d'un léger retard)
export const due = (last, now, fps) => !!fps && (!last || now - last >= 1000 / fps - 1000 / fps / 4);
// Adaptation : si moins de 85 % des images attendues arrivent pendant 2 s, on retire un cran ; après 12 s à plus de 95 %, on le rend.
export function adaptStep(st, ratio, dt, max = 2) {
  const s = { level: st.level || 0, bad: st.bad || 0, good: st.good || 0 };
  if (ratio < 0.85) { s.bad += dt; s.good = 0; } else if (ratio > 0.95) { s.good += dt; s.bad = 0; } else { s.bad = Math.max(0, s.bad - dt); }
  if (s.bad >= 2 && s.level < max) { s.level++; s.bad = 0; s.good = 0; }
  if (s.good >= 12 && s.level > 0) { s.level--; s.good = 0; }
  return s;
}
// Plafond d'une scène selon le style : pixel art à 30 ips (c'est son rythme), le reste suit le style choisi.
export function sceneCap(kind, style) { if (kind === 'pixel') return 30; return style === 'rich' ? 240 : style === 'sober' ? 30 : 60; }
// Raideur des ressorts (glisser, transitions) selon l'intensité choisie.
export const SPRING = { soft: { w: 15, ease: 'cubic-bezier(.25,1.1,.5,1)' }, normal: { w: 22, ease: 'cubic-bezier(.3,1.35,.5,1)' }, vivid: { w: 32, ease: 'cubic-bezier(.3,1.7,.45,1)' } };
export const SPEED = { fast: 0.7, normal: 1, slow: 1.45 };

/* ---------- boucle ---------- */
const A = { subs: new Map(), raf: 0, last: 0, cfg: { pref: 'auto', style: 'balanced', adapt: true, battery: true, hud: false, reduced: false }, refresh: 60, ivals: [], ad: { level: 0 }, low: false,
  win: { t: 0, n: 0, ran: 0 }, fps: 0, work: 0, hud: null, hidden: false };
export const refresh = () => A.refresh;
export const target = () => A.cfg.freeze ? 0 : targetFps({ pref: A.cfg.pref, refresh: A.refresh, adapt: A.cfg.adapt ? A.ad.level : 0, low: A.cfg.battery && A.low, hidden: A.hidden, reduced: A.cfg.reduced });
export const stats = () => ({ refresh: A.refresh, target: target(), fps: A.fps, work: A.work, adapt: A.ad.level, low: A.low });
export const style = () => A.cfg.style;
export const springW = () => (SPRING[A.cfg.spring] || SPRING.normal).w;

// fn(now ms, dt s) ; opts.fps() : cadence maximale propre à l'abonné (sinon celle de l'app). Renvoie la fonction de désabonnement.
// Si la cadence est nulle (Arrêt, animations réduites, app cachée), l'abonné reçoit une seule image fixe : opts.still(now).
export function subscribe(id, fn, opts = {}) {
  const s = { fn, opts, last: 0 }; A.subs.set(id, s);
  if (!target() && opts.still !== false) { try { (opts.still || fn)(performance.now(), 0); } catch (e) { console.error(e); } }
  ensure(); return () => { if (A.subs.get(id) === s) A.subs.delete(id); };
}
export const unsubscribe = id => A.subs.delete(id);
function ensure() { if (!A.raf && typeof requestAnimationFrame === 'function') { A.last = 0; A.raf = requestAnimationFrame(tick); } }
function tick(now) {
  A.raf = 0; if (A.hidden) return;
  if (A.last) { const iv = now - A.last; A.ivals.push(iv); if (A.ivals.length > 90) A.ivals.shift(); }
  A.last = now;
  const g = target(); let ran = 0;
  for (const [id, s] of A.subs) {
    const cap = s.opts.fps ? s.opts.fps() : g, f = Math.min(g, cap || g);
    if (!f) continue;
    if (!due(s.last, now, f)) continue;
    const dt = s.last ? Math.min(0.1, (now - s.last) / 1000) : 1 / f; s.last = now; ran++;
    try { s.fn(now, dt); } catch (e) { console.error(e); A.subs.delete(id); }
  }
  measure(now, ran);
  if (A.subs.size || A.cfg.hud) A.raf = requestAnimationFrame(tick);
}
// Mesure : fréquence de l'écran (toutes les 90 images), ips réelles, adaptation et compteur à l'écran (deux fois par seconde).
function measure(now, ran) {
  const w = A.win; if (!w.t) w.t = now; w.n++; w.ran += ran ? 1 : 0;
  const span = now - w.t; if (span < 500) return;
  if (A.ivals.length >= 30) A.refresh = Math.max(A.refresh, detectRefresh(A.ivals)); // la fréquence ne fait que monter : une baisse = saccades (ou mode économie), gérée par l'adaptation
  A.fps = Math.round(w.n * 1000 / span); A.work = Math.round(w.ran * 1000 / span);
  if (A.cfg.adapt && A.subs.size && target()) { const prev = A.ad.level; A.ad = adaptStep(A.ad, A.fps / A.refresh, span / 1000); if (A.ad.level !== prev) A.onChange && A.onChange(stats()); }
  w.t = now; w.n = 0; w.ran = 0; drawHud();
}
function drawHud() {
  if (!A.cfg.hud) { if (A.hud) { A.hud.remove(); A.hud = null; } return; }
  if (!A.hud) { A.hud = document.createElement('div'); A.hud.id = 'fpshud'; A.hud.setAttribute('aria-hidden', 'true'); document.body.appendChild(A.hud); }
  const st = stats(); A.hud.textContent = `${st.fps} ips · écran ${st.refresh} Hz · visé ${st.target || 'arrêt'}${st.adapt ? ' · −' + st.adapt : ''}${st.low ? ' · éco' : ''}`;
}
// Réglages (appelé par applyPrefs) : { pref, style, adapt, battery, hud, reduced, spring, freeze (aucune animation continue, ex. pendant une question) }
export function configure(c) {
  const before = target(); Object.assign(A.cfg, c); if (!A.cfg.adapt) A.ad = { level: 0 };
  drawHud(); if (A.cfg.hud) ensure();
  const after = target();
  if (before !== after) { for (const s of A.subs.values()) { s.last = 0; if (!after && s.opts.still !== false) { try { (s.opts.still || s.fn)(performance.now(), 0); } catch (e) { console.error(e); } } } if (after) ensure(); }
}
export const setOnChange = fn => { A.onChange = fn; };
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { A.hidden = document.hidden; if (!A.hidden) { A.last = 0; A.ivals = []; for (const s of A.subs.values()) s.last = 0; ensure(); } });
  // Batterie faible (si le navigateur le dit) : 30 ips au plus quand l'économie est activée.
  try { if (navigator.getBattery) navigator.getBattery().then(b => { const upd = () => { A.low = !b.charging && b.level <= 0.2; }; upd(); b.addEventListener('levelchange', upd); b.addEventListener('chargingchange', upd); }).catch(() => {}); } catch (e) { /* pas d'information de batterie */ }
}
