// Outils pendant la question : barrer une proposition, surligner des mots, brouillon au stylet (Apple Pencil), notes perso.
// Les surlignages, le brouillon « gardé » et les notes sont enregistrés avec le QCM (store « notes »), fusionnés champ par champ.
let C = null; // contexte fourni par app.js
export const init = ctx => { C = ctx; };

/* ---------- notes du QCM (page, texte, favori, tuteur, étiquettes, surlignages, brouillon) ---------- */
const EMPTY = n => !n.page && !n.text && !n.fav && !n.tutor && !(n.tags && n.tags.length) && !(n.hl && Object.keys(n.hl).length) && !n.pin;
export const note = id => C.S.notes.get(id) || { id };
export async function saveNote(id, patch) {
  const n = { ...note(id), ...patch, id, ts: Date.now() };
  for (const k of Object.keys(n)) if (n[k] == null || n[k] === '' || (Array.isArray(n[k]) && !n[k].length)) delete n[k];
  if (n.hl) for (const k of Object.keys(n.hl)) if (!n.hl[k] || !n.hl[k].length) delete n.hl[k];
  if (n.hl && !Object.keys(n.hl).length) delete n.hl;
  if (EMPTY(n)) { C.S.notes.delete(id); await C.DB.del('notes', id); return null; }
  C.S.notes.set(id, n); await C.DB.put('notes', n); C.onNotes && C.onNotes();
  return n;
}
// Fusion de deux versions d'une note (deux appareils) : la plus récente gagne, champ par champ quand c'est possible.
export function mergeNote(a, b) {
  if (!a) return b; if (!b) return a;
  const [o, n] = (a.ts || 0) >= (b.ts || 0) ? [b, a] : [a, b];
  const out = { ...o, ...n };
  if (!n.page && o.page) out.page = o.page; // une ancienne note de page (sans date) n'efface pas une page saisie ailleurs
  out.tags = [...new Set([...(o.tags || []), ...(n.tags || [])])]; if (!out.tags.length) delete out.tags;
  return out;
}

/* ---------- surlignage : chaque mot devient un <span data-w> ---------- */
const escH = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function words(text, part, hl) {
  const on = new Set((hl && hl[part]) || []); let k = 0;
  return String(text ?? '').split(/(\s+)/).map(t => (/^\s+$/.test(t) || !t ? escH(t) : `<span class="w${on.has(k) ? ' hl' : ''}" data-w="${k++}" data-part="${part}">${escH(t)}</span>`)).join('');
}
const T = { hl: false, pad: null, pinned: false };
export const hlOn = () => T.hl;
export function setHl(on) {
  T.hl = !!on; document.body.classList.toggle('hlmode', T.hl);
  const b = document.getElementById('t-hl'); if (b) b.setAttribute('aria-pressed', String(T.hl));
  if (T.hl) C.toast('Surligneur : touche un mot pour le surligner');
}
async function toggleWord(it, w) {
  const part = w.dataset.part, k = +w.dataset.w, n = note(it.id), hl = { ...(n.hl || {}) }, list = new Set(hl[part] || []);
  if (list.has(k)) list.delete(k); else list.add(k);
  hl[part] = [...list].sort((a, b) => a - b); w.classList.toggle('hl', list.has(k));
  await saveNote(it.id, { hl });
}
export async function clearHl(it, host) { host.querySelectorAll('.w.hl').forEach(w => w.classList.remove('hl')); await saveNote(it.id, { hl: null }); }

/* ---------- barrer une proposition (appui long, clic droit, Maj + lettre) ---------- */
export function toggleStrike(a, l, host) {
  a.strike ||= [];
  const i = a.strike.indexOf(l);
  if (i >= 0) a.strike.splice(i, 1);
  else { a.strike.push(l); const p = a.picked.indexOf(l); if (p >= 0) a.picked.splice(p, 1); }
  const el = host && host.querySelector(`.opt[data-l="${l}"]`);
  if (el) { const on = a.strike.includes(l); el.classList.toggle('x', on); el.classList.toggle('sel', a.picked.includes(l)); el.setAttribute('aria-checked', String(a.picked.includes(l))); el.setAttribute('aria-description', on ? 'barrée' : ''); }
  C.buzz && C.buzz(8);
}
// Branche l'appui long et le surligneur sur le corps de question. Renvoie une fonction qui dit si le prochain clic doit être ignoré.
export function bindQuestion(host, getCtx) {
  let timer = 0, x0 = 0, y0 = 0, swallow = false;
  host.addEventListener('pointerdown', e => {
    swallow = false; const o = e.target.closest('.opt'); if (!o || o.getAttribute('aria-disabled') === 'true' || e.button > 0 || T.hl) return;
    x0 = e.clientX; y0 = e.clientY; clearTimeout(timer);
    timer = setTimeout(() => { const { a } = getCtx(); if (!a || (a.done && !getCtx().exam)) return; swallow = true; toggleStrike(a, o.dataset.l, host); getCtx().onChange(); }, 480);
  });
  const cancel = e => { if (e && e.type === 'pointermove' && Math.hypot(e.clientX - x0, e.clientY - y0) < 10) return; clearTimeout(timer); };
  host.addEventListener('pointermove', cancel); host.addEventListener('pointerup', () => clearTimeout(timer)); host.addEventListener('pointercancel', cancel);
  host.addEventListener('contextmenu', e => { const o = e.target.closest('.opt'); if (!o || o.getAttribute('aria-disabled') === 'true') return; e.preventDefault(); clearTimeout(timer); const { a, exam } = getCtx(); if (!a || (a.done && !exam)) return; if (!swallow) { toggleStrike(a, o.dataset.l, host); getCtx().onChange(); } swallow = true; setTimeout(() => { swallow = false; }, 350); });
  // surligneur : un toucher sur un mot le surligne au lieu de cocher la proposition
  host.addEventListener('click', e => {
    if (!T.hl) return; const w = e.target.closest('.w'); if (!w) return;
    e.preventDefault(); e.stopImmediatePropagation(); toggleWord(getCtx().it, w);
  }, true);
  return () => { if (swallow) { swallow = false; return true; } return false; };
}

/* ---------- brouillon (canvas au-dessus de la question) ---------- */
const COLORS = ['tx', '#E5484D', '#3E8EF7'];
const P = { open: false, el: null, cv: null, g: null, strokes: [], cur: null, tool: 'pen', color: 'tx', it: null, host: null, ro: null };
export const padOpen = () => P.open;
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
function colorOf(c) { return c === 'tx' ? css('--tx') || '#E7E9ED' : c; }
function redraw() {
  if (!P.cv) return; const r = P.cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  if (P.cv.width !== Math.round(r.width * dpr) || P.cv.height !== Math.round(r.height * dpr)) { P.cv.width = Math.round(r.width * dpr); P.cv.height = Math.round(r.height * dpr); }
  const g = P.g; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, r.width, r.height);
  for (const s of P.strokes) drawStroke(g, s, r.width, r.height);
}
function drawStroke(g, s, W, H) {
  if (!s.pts.length) return;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  if (s.t === 'er') g.globalCompositeOperation = 'destination-out';
  g.strokeStyle = s.t === 'er' ? '#000' : colorOf(s.c); g.globalAlpha = s.t === 'hl' ? 0.32 : 1;
  const base = s.t === 'hl' ? 18 : s.t === 'er' ? 26 : 2.6;
  if (s.pts.length === 1) { const [x, y, p] = s.pts[0]; g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(x * W, y * H, base * (0.6 + p) / 2, 0, Math.PI * 2); g.fill(); g.restore(); return; }
  for (let i = 1; i < s.pts.length; i++) {
    const [x0, y0, p0] = s.pts[i - 1], [x1, y1, p1] = s.pts[i];
    g.lineWidth = s.t === 'pen' ? base * (0.45 + (p0 + p1) * 0.55) : base;
    g.beginPath(); g.moveTo(x0 * W, y0 * H); g.lineTo(x1 * W, y1 * H); g.stroke();
  }
  g.restore();
}
function toolbar() {
  const { ic, esc } = C;
  return `<div class="padbar" role="toolbar" aria-label="Brouillon">
    ${[['pen', 'Stylo', 'train'], ['hl', 'Surligneur', 'palette'], ['er', 'Gomme', 'eraser']].map(([t, l, i]) => `<button type="button" class="pb-t ${P.tool === t ? 'on' : ''}" data-tool="${t}" aria-pressed="${P.tool === t}" title="${l}" aria-label="${l}">${ic(i, { size: 20 })}</button>`).join('')}
    <span class="pb-sep"></span>${COLORS.map(c => `<button type="button" class="pb-c ${P.color === c ? 'on' : ''}" data-color="${esc(c)}" aria-label="Couleur" style="--c:${c === 'tx' ? 'var(--tx)' : c}"><i></i></button>`).join('')}
    <span class="pb-sep"></span><button type="button" class="pb-t" data-act="undo" aria-label="Annuler" title="Annuler">${ic('back', { size: 20 })}</button><button type="button" class="pb-t" data-act="clear" aria-label="Tout effacer" title="Tout effacer">${ic('trash', { size: 20 })}</button>
    <button type="button" class="btn pb-pin ${T.pinned ? 'on' : ''}" data-act="pin" aria-pressed="${T.pinned}">${T.pinned ? 'Gardé' : 'Garder'}</button>
    <button type="button" class="btn pb-close" data-act="close" aria-label="Fermer le brouillon">${ic('check', { size: 18 })}</button></div>`;
}
export function padMount(host, it) {
  padUnmount(false);
  P.it = it; P.host = host; const n = note(it.id);
  P.strokes = n.pin && Array.isArray(n.pin.strokes) ? JSON.parse(JSON.stringify(n.pin.strokes)) : [];
  T.pinned = !!n.pin;
  if (T.pinned || P.open) openPad();
}
function openPad() {
  if (!P.host) return; P.open = true;
  let el = P.host.querySelector('.pad');
  if (!el) { el = document.createElement('div'); el.className = 'pad'; el.innerHTML = '<canvas aria-hidden="true"></canvas>'; P.host.appendChild(el); }
  P.el = el; P.cv = el.querySelector('canvas'); P.g = P.cv.getContext('2d');
  let bar = document.querySelector('#padbar'); if (!bar) { bar = document.createElement('div'); bar.id = 'padbar'; document.querySelector('.qwrap')?.appendChild(bar); }
  bar.innerHTML = toolbar(); bar.onclick = onBar;
  document.body.classList.add('padmode'); const b = document.getElementById('t-pad'); if (b) b.setAttribute('aria-pressed', 'true');
  P.host.classList.toggle('fingerdraw', C.S.prefs.drawFinger === 'on');
  if (!P.ro && window.ResizeObserver) { P.ro = new ResizeObserver(() => redraw()); } if (P.ro) P.ro.observe(P.host);
  requestAnimationFrame(redraw);
}
function closePad() {
  P.open = false; document.body.classList.remove('padmode');
  const bar = document.querySelector('#padbar'); if (bar) bar.remove();
  const b = document.getElementById('t-pad'); if (b) b.setAttribute('aria-pressed', 'false');
  if (P.ro) P.ro.disconnect();
  if (!T.pinned && P.el) { P.el.remove(); P.el = P.cv = P.g = null; P.strokes = []; }
}
export function togglePad() { if (P.open) closePad(); else openPad(); }
// Question suivante : on enregistre le brouillon gardé, sinon il disparaît. keepOpen : le brouillon reste ouvert pour la question suivante.
export async function padUnmount(save = true) {
  const keepOpen = P.open;
  if (save && P.it && T.pinned) await saveNote(P.it.id, { pin: P.strokes.length ? { v: 1, strokes: P.strokes } : null });
  if (P.ro) P.ro.disconnect();
  if (P.el) P.el.remove(); P.el = P.cv = P.g = null; P.strokes = []; T.pinned = false; P.it = null;
  const bar = document.querySelector('#padbar'); if (bar) bar.remove();
  document.body.classList.remove('padmode');
  P.open = keepOpen && save;
}
export function padReset() { P.open = false; T.pinned = false; P.strokes = []; P.it = null; P.el = null; document.body.classList.remove('padmode'); }
async function onBar(e) {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tool) P.tool = b.dataset.tool;
  else if (b.dataset.color) { P.color = b.dataset.color; if (P.tool === 'er') P.tool = 'pen'; }
  else if (b.dataset.act === 'undo') { P.strokes.pop(); redraw(); }
  else if (b.dataset.act === 'clear') { P.strokes = []; redraw(); }
  else if (b.dataset.act === 'pin') {
    T.pinned = !T.pinned;
    await saveNote(P.it.id, { pin: T.pinned && P.strokes.length ? { v: 1, strokes: P.strokes } : null });
    C.toast(T.pinned ? 'Brouillon gardé avec ce QCM' : 'Brouillon jetable : il s\'effacera à la question suivante');
  } else if (b.dataset.act === 'close') { if (T.pinned) await saveNote(P.it.id, { pin: P.strokes.length ? { v: 1, strokes: P.strokes } : null }); closePad(); return; }
  const bar = document.querySelector('#padbar'); if (bar) bar.innerHTML = toolbar();
}
// Saisie : le stylet et la souris dessinent toujours ; le doigt seulement si « dessiner au doigt » est activé (sinon il fait défiler et coche).
export function bindPad(host) {
  const pos = e => { const r = P.cv.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)), e.pointerType === 'pen' ? (e.pressure || 0.5) : 0.5]; };
  const draws = e => P.open && P.cv && (e.pointerType === 'pen' || e.pointerType === 'mouse' || (e.pointerType === 'touch' && C.S.prefs.drawFinger === 'on'));
  host.addEventListener('pointerdown', e => {
    if (!draws(e) || e.target.closest('.padbar')) return;
    e.preventDefault(); e.stopPropagation(); host.setPointerCapture && host.setPointerCapture(e.pointerId);
    P.cur = { t: P.tool, c: P.color, pts: [pos(e)] }; P.strokes.push(P.cur); redraw();
  }, true);
  host.addEventListener('pointermove', e => {
    if (!P.cur || !draws(e)) return; e.preventDefault(); e.stopPropagation();
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of evs) P.cur.pts.push(pos(ev));
    const r = P.cv.getBoundingClientRect(); const s = P.cur, n = s.pts.length;
    if (n > 1) { const g = P.g, dpr = Math.min(2, devicePixelRatio || 1); g.setTransform(dpr, 0, 0, dpr, 0, 0); drawStroke(g, { ...s, pts: s.pts.slice(Math.max(0, n - evs.length - 1)) }, r.width, r.height); }
  }, true);
  const end = e => { if (!P.cur) return; e.stopPropagation(); if (P.cur.pts.length > 400) P.cur.pts = P.cur.pts.filter((_, i, a) => i % 2 === 0 || i === a.length - 1); P.cur = null; redraw(); };
  host.addEventListener('pointerup', end, true); host.addEventListener('pointercancel', end, true);
  // le clic qui suit un trait ne doit pas cocher la proposition dessous
  host.addEventListener('click', e => { if (P.open && (P.lastPen && Date.now() - P.lastPen < 350)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  host.addEventListener('pointerup', e => { if (draws(e)) P.lastPen = Date.now(); }, true);
}
export const toolsHTML = () => `<span class="qtools"><button type="button" class="qt brk" id="t-hl" aria-pressed="${T.hl}" title="Surligner (H)">${C.ic('palette', { size: 20 })}<span>Surligner</span></button><button type="button" class="qt brk" id="t-pad" aria-pressed="${P.open}" title="Brouillon (D)">${C.ic('train', { size: 20 })}<span>Brouillon</span></button></span>`;
