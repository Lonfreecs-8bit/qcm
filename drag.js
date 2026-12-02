// Glisser-déposer des éléments flottants (Doudou, mini-fenêtre Focus) au doigt, à l'Apple Pencil ou à la souris.
// Les positions sont mémorisées en fractions de l'écran (u, v dans [0, 1]) : elles survivent aux rotations et aux changements de taille.
// Les calculs (cadrage, aimantation, inertie, ressort, secousse, évitement) sont des fonctions pures, testées à part.

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/* ---------- calculs purs ---------- */
// Position (coin haut-gauche, en pixels) -> fractions. m = marge intérieure, rb = place réservée en bas (bandeau du menu).
export function toFrac(left, top, w, h, vw, vh, m = 0, rb = 0) {
  const rw = Math.max(1, vw - w - 2 * m), rh = Math.max(1, vh - h - 2 * m - rb);
  return { u: clamp((left - m) / rw, 0, 1), v: clamp((top - m) / rh, 0, 1) };
}
export function fromFrac(p, w, h, vw, vh, m = 0, rb = 0) {
  return { left: m + clamp(p.u, 0, 1) * Math.max(0, vw - w - 2 * m), top: m + clamp(p.v, 0, 1) * Math.max(0, vh - h - 2 * m - rb) };
}
export function clampBox(left, top, w, h, vw, vh, m = 0, rb = 0) {
  return { left: clamp(left, m, Math.max(m, vw - w - m)), top: clamp(top, m, Math.max(m, vh - h - m - rb)) };
}
// Aimantation : le coin le plus proche (corners) ou le bord gauche ou droit le plus proche (la hauteur est gardée).
export function snapTarget(left, top, w, h, vw, vh, m = 8, corners = false, rb = 0) {
  const L = m, R = Math.max(m, vw - w - m), T = m, B = Math.max(m, vh - h - m - rb);
  const x = left + w / 2 < vw / 2 ? L : R;
  const y = corners ? (top + h / 2 < (vh - rb) / 2 ? T : B) : clamp(top, T, B);
  return { left: x, top: y };
}
// Un pas de mouvement libre : friction (ou gravité) et rebonds sur les bords. Modifie et renvoie st = { x, y, vx, vy }.
export function stepFree(st, dt, box, o = {}) {
  const fr = o.friction == null ? 4.2 : o.friction, g = o.gravity || 0, e = o.bounce == null ? 0.45 : o.bounce, k = Math.exp(-fr * dt);
  st.vx *= k; if (!g) st.vy *= k; else st.vy += g * dt;
  st.x += st.vx * dt; st.y += st.vy * dt;
  if (st.x < box.minX) { st.x = box.minX; st.vx = Math.abs(st.vx) * e; } else if (st.x > box.maxX) { st.x = box.maxX; st.vx = -Math.abs(st.vx) * e; }
  if (st.y < box.minY) { st.y = box.minY; st.vy = Math.abs(st.vy) * e; } else if (st.y > box.maxY) { st.y = box.maxY; st.vy = -Math.abs(st.vy) * e; if (g && Math.abs(st.vy) < 60) st.vy = 0; }
  return st;
}
export const speed = st => Math.hypot(st.vx, st.vy);
// Ressort critique vers (tx, ty) : retour doux sans oscillation. w = raideur (rad/s).
export function stepSpring(st, tx, ty, dt, w = 22) {
  const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
  for (let i = 0; i < n; i++) {
    const ax = -w * w * (st.x - tx) - 2 * w * st.vx, ay = -w * w * (st.y - ty) - 2 * w * st.vy;
    st.vx += ax * h; st.vy += ay * h; st.x += st.vx * h; st.y += st.vy * h;
  }
  return st;
}
export const arrived = (st, tx, ty) => Math.hypot(st.x - tx, st.y - ty) < 0.6 && speed(st) < 8;
// Secousse : nombre d'inversions de sens horizontal d'au moins `min` pixels dans la fenêtre `win` (ms). samples = [{ t, x }].
export function shakeScore(samples, now, win = 800, min = 14) {
  const s = samples.filter(p => now - p.t <= win); let dir = 0, last = s.length ? s[0].x : 0, n = 0;
  for (const p of s) { const d = p.x - last; if (Math.abs(d) < min) continue; const sg = d > 0 ? 1 : -1; if (dir && sg !== dir) n++; dir = sg; last = p.x; }
  return n;
}
// Vitesse (px/s) sur les derniers échantillons { t, x, y }.
export function velocity(samples, now, win = 90) {
  const s = samples.filter(p => now - p.t <= win); if (s.length < 2) return { vx: 0, vy: 0 };
  const a = s[0], b = s[s.length - 1], dt = Math.max(1, b.t - a.t) / 1000; return { vx: (b.x - a.x) / dt, vy: (b.y - a.y) / dt };
}
const hit = (a, b, gap = 0) => a.left < b.left + b.w + gap && a.left + a.w + gap > b.left && a.top < b.top + b.h + gap && a.top + a.h + gap > b.top;
// Évitement : si la boîte a (left, top, w, h) recouvre la boîte b, la décale au plus près au-dessus, en dessous, à gauche ou à droite.
export function avoidRect(a, b, vw, vh, m = 8, rb = 0, gap = 8) {
  if (!b || !hit(a, b, 0)) return { left: a.left, top: a.top };
  const cands = [{ left: a.left, top: b.top - a.h - gap }, { left: a.left, top: b.top + b.h + gap }, { left: b.left - a.w - gap, top: a.top }, { left: b.left + b.w + gap, top: a.top }];
  let best = null, bd = Infinity;
  for (const c of cands) {
    const k = clampBox(c.left, c.top, a.w, a.h, vw, vh, m, rb); if (hit({ ...k, w: a.w, h: a.h }, b, 0)) continue;
    const d = Math.hypot(k.left - a.left, k.top - a.top); if (d < bd) { bd = d; best = k; }
  }
  return best || { left: a.left, top: a.top };
}

/* ---------- positions mémorisées (propres à l'appareil) ---------- */
const KEY = 'qcm-pos';
const readAll = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
const writeAll = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* stockage indisponible : la position ne sera pas gardée */ } };
export function getStored(id, route, perRoute) { const a = readAll()[id]; if (!a) return null; return (perRoute && a.r && a.r[route]) || a.g || null; }
export function setStored(id, route, perRoute, pos) { const all = readAll(), a = all[id] || {}; if (perRoute) { a.r = a.r || {}; a.r[route] = pos; } else a.g = pos; all[id] = a; writeAll(all); }
export function resetStored(id) { const all = readAll(); delete all[id]; writeAll(all); }

/* ---------- liaison avec le DOM ---------- */
// Hauteur du bandeau du bas quand il est visible (les éléments flottants ne s'y posent pas à l'aimantation).
export function bottomBar() {
  const t = typeof document !== 'undefined' && document.getElementById('tabs');
  if (!t || document.documentElement.hasAttribute('data-navhide') || (document.body.dataset.route || '') === 'q') return 0;
  return getComputedStyle(t).display === 'none' ? 0 : t.offsetHeight;
}
// o : { id, handle, mode(): 'long' | 'direct' | 'off', snap(): bool, corners: bool, physics(): 'inertia' | 'gravity' | 'none', perRoute(): bool, route(): string,
//       reduced(): bool, margin, reserveBottom(): px, avoid(): élément à éviter, onLift, onDrop, onShake, onMove }
export function draggable(el, o) {
  const handle = o.handle || el, M = o.margin == null ? 8 : o.margin, LP = 360;
  handle.style.touchAction = 'none';
  const S = { id: -1, sx: 0, sy: 0, gx: 0, gy: 0, on: false, timer: 0, samples: [], raf: 0, st: null, suppress: 0, shakeAt: 0 };
  const vw = () => document.documentElement.clientWidth || innerWidth, vh = () => innerHeight;
  const rb = () => (o.reserveBottom ? o.reserveBottom() : 0);
  const size = () => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height }; };
  const place = (left, top) => {
    el.style.left = Math.round(left * 10) / 10 + 'px'; el.style.top = Math.round(top * 10) / 10 + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto'; el.dataset.custom = '';
    const { w, h } = size(); el.dataset.side = left + w / 2 < vw() / 2 ? 'l' : 'r'; el.dataset.v = top + h / 2 < vh() / 2 ? 't' : 'b';
    if (o.onMove) o.onMove(left, top);
  };
  const clear = () => { el.style.left = el.style.top = el.style.right = el.style.bottom = ''; delete el.dataset.custom; delete el.dataset.side; delete el.dataset.v; };
  const route = () => (o.route ? o.route() : '');
  const per = () => !!(o.perRoute && o.perRoute());
  const save = (left, top) => { const { w, h } = size(); setStored(o.id, route(), per(), toFrac(left, top, w, h, vw(), vh(), M, rb())); };
  const otherBox = () => { const x = o.avoid && o.avoid(); if (!x || x.hidden || !x.isConnected) return null; const r = x.getBoundingClientRect(); return r.width ? { left: r.left, top: r.top, w: r.width, h: r.height } : null; };
  const settle = (left, top) => { // cadre, évite l'autre élément flottant, place, mémorise
    const { w, h } = size(); let p = clampBox(left, top, w, h, vw(), vh(), M, rb());
    const ob = otherBox(); if (ob) p = avoidRect({ ...p, w, h }, ob, vw(), vh(), M, rb());
    place(p.left, p.top); save(p.left, p.top); return p;
  };
  // Rejoue la position mémorisée (ou rend la main au style par défaut).
  const restore = () => {
    const p = getStored(o.id, route(), per()); if (!p) { clear(); return false; }
    const { w, h } = size(); if (!w) return false; const q = fromFrac(p, w, h, vw(), vh(), M, rb()); place(q.left, q.top); return true;
  };
  const stopAnim = () => { cancelAnimationFrame(S.raf); S.raf = 0; el.classList.remove('gliding'); };
  const finish = (left, top) => { stopAnim(); const p = settle(left, top); if (o.onDrop) o.onDrop(p); };
  const animate = (x, y, vx, vy) => {
    const { w, h } = size(), V = vw(), H = vh(), mode = o.physics ? o.physics() : 'inertia', snap = !!(o.snap && o.snap());
    if (o.reduced && o.reduced()) { const t = snap ? snapTarget(x, y, w, h, V, H, M, !!o.corners, rb()) : { left: x, top: y }; return finish(t.left, t.top); }
    const box = { minX: M, maxX: Math.max(M, V - w - M), minY: M, maxY: Math.max(M, H - h - M - rb()) };
    const st = { x, y, vx, vy }; let phase = mode === 'none' ? 'spring' : 'free', tgt = null, last = performance.now(), idle = 0;
    el.classList.add('gliding');
    const tick = now => {
      const dt = Math.min(0.033, (now - last) / 1000); last = now;
      if (phase === 'free') {
        stepFree(st, dt, box, { gravity: mode === 'gravity' ? 2600 : 0, friction: mode === 'gravity' ? 0.4 : 4.2 });
        const rest = mode === 'gravity' ? (st.y >= box.maxY - 0.5 && Math.abs(st.vy) < 40 && Math.abs(st.vx) < 30) : speed(st) < 50;
        idle = rest ? idle + dt : 0;
        if (rest && idle > 0.05) { if (snap) { phase = 'spring'; tgt = snapTarget(st.x, st.y, w, h, V, H, M, !!o.corners, rb()); st.vx = st.vy = 0; } else return finish(st.x, st.y); }
      } else {
        if (!tgt) tgt = snap ? snapTarget(st.x, st.y, w, h, V, H, M, !!o.corners, rb()) : { left: st.x, top: st.y };
        stepSpring(st, tgt.left, tgt.top, dt, o.springW ? o.springW() : 22);
        if (arrived(st, tgt.left, tgt.top)) return finish(tgt.left, tgt.top);
      }
      place(st.x, st.y); S.raf = requestAnimationFrame(tick);
    };
    S.raf = requestAnimationFrame(tick);
  };
  const begin = e => {
    S.on = true; clearTimeout(S.timer); stopAnim(); el.classList.remove('holding'); el.classList.add('dragging');
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch (err) { /* sans effet */ } }
    const r = el.getBoundingClientRect(); S.gx = e.clientX - r.left; S.gy = e.clientY - r.top; place(r.left, r.top);
    S.samples = [{ t: performance.now(), x: e.clientX, y: e.clientY }];
    if (o.onLift) o.onLift();
  };
  handle.addEventListener('pointerdown', e => {
    if (e.button > 0 || S.on) return; const mode = o.mode ? o.mode() : 'direct'; if (mode === 'off') return;
    clearTimeout(S.timer); S.id = e.pointerId; S.sx = e.clientX; S.sy = e.clientY; S.on = false; S.samples = [];
    try { handle.setPointerCapture(e.pointerId); } catch (err) { /* capture refusée : le suivi se fait sans */ } // le relâchement arrive toujours ici, même hors de l'élément
    if (mode === 'long') { el.classList.add('holding'); S.timer = setTimeout(() => { if (S.id !== -1 && !S.on) begin({ clientX: S.sx, clientY: S.sy }); }, LP); }
    else if (el.classList.contains('gliding')) stopAnim();
  });
  handle.addEventListener('pointermove', e => {
    if (e.pointerId !== S.id) return; const mode = o.mode ? o.mode() : 'direct';
    if (!S.on) {
      const d = Math.hypot(e.clientX - S.sx, e.clientY - S.sy);
      if (mode === 'direct' && d > 6) begin({ clientX: S.sx, clientY: S.sy }); else if (mode === 'long' && d > 9) { clearTimeout(S.timer); el.classList.remove('holding'); return; } else return;
    }
    const { w, h } = size(), p = clampBox(e.clientX - S.gx, e.clientY - S.gy, w, h, vw(), vh(), 0, 0), now = performance.now();
    place(p.left, p.top); S.samples.push({ t: now, x: e.clientX, y: e.clientY }); if (S.samples.length > 40) S.samples.shift();
    if (o.onShake && now - S.shakeAt > 2500 && shakeScore(S.samples, now) >= 4) { S.shakeAt = now; o.onShake(); }
  });
  const up = e => {
    if (e.pointerId !== S.id) return; clearTimeout(S.timer); el.classList.remove('holding'); const was = S.on; S.id = -1; S.on = false;
    try { handle.releasePointerCapture(e.pointerId); } catch (err) { /* déjà relâché */ }
    el.classList.remove('dragging'); if (!was) return;
    S.suppress = performance.now() + 350; // pas de « clic » après un glissement
    const v = e.type === 'pointercancel' ? { vx: 0, vy: 0 } : velocity(S.samples, performance.now()), r = el.getBoundingClientRect();
    animate(r.left, r.top, clamp(v.vx, -3200, 3200), clamp(v.vy, -3200, 3200));
  };
  handle.addEventListener('contextmenu', e => { if (S.on || S.timer) e.preventDefault(); });
  handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
  handle.addEventListener('lostpointercapture', e => { if (S.on && e.pointerId === S.id) up(e); });
  el.addEventListener('click', e => { if (performance.now() < S.suppress) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  // Au clavier : Alt + flèches déplacent (Maj : par grands pas), Alt + Début remet à sa place.
  handle.addEventListener('keydown', e => {
    if (!e.altKey || (o.mode && o.mode() === 'off')) return;
    if (e.key === 'Home') { e.preventDefault(); resetStored(o.id); clear(); return; }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault();
    const r = el.getBoundingClientRect(), k = e.shiftKey ? 96 : 24; settle(r.left + d[0] * k, r.top + d[1] * k);
  });
  let rz = 0; const onResize = () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { if (!S.on && !S.raf) restore(); }); }; addEventListener('resize', onResize);
  return {
    restore, reset() { stopAnim(); resetStored(o.id); clear(); }, destroy() { stopAnim(); clearTimeout(S.timer); removeEventListener('resize', onResize); },
    // Déplacement par le code (promenade de Doudou) : ressort jusqu'à (left, top), puis mémorisation facultative.
    glideTo(left, top, done) {
      if (S.on) return; stopAnim(); const r = el.getBoundingClientRect(), { w, h } = size(); let t = clampBox(left, top, w, h, vw(), vh(), M, rb());
      const ob = otherBox(); if (ob) t = avoidRect({ ...t, w, h }, ob, vw(), vh(), M, rb());
      if (o.reduced && o.reduced()) { place(t.left, t.top); save(t.left, t.top); if (done) done(); return; }
      const st = { x: r.left, y: r.top, vx: 0, vy: 0 }; let last = performance.now(); el.classList.add('gliding');
      const tick = now => { const dt = Math.min(0.033, (now - last) / 1000); last = now; stepSpring(st, t.left, t.top, dt, 5); place(st.x, st.y); if (arrived(st, t.left, t.top)) { stopAnim(); place(t.left, t.top); save(t.left, t.top); if (done) done(); return; } S.raf = requestAnimationFrame(tick); };
      S.raf = requestAnimationFrame(tick);
    },
    busy: () => S.on || !!S.raf, rect: () => el.getBoundingClientRect(),
  };
}
