// Mode focus : minuteur travail / pause (25 / 5 par défaut, longue pause de 15 min toutes les 4 sessions). Sans son d'ambiance.
// L'état du minuteur reste sur l'appareil (survit à un rechargement) ; les sessions terminées sont enregistrées (journal, synchronisé).
import * as Drag from './drag.js';
import * as Anim from './anim.js';
let C = null;
export const init = ctx => { C = ctx; };
const K = { st: null, timer: 0 };
export const WORK = [15, 20, 25, 30, 45, 50, 60], BREAK = [3, 5, 10, 15];
const cfg = () => ({ work: +C.S.prefs.focusWork || 25, brk: +C.S.prefs.focusBreak || 5 });
export async function load() { K.st = (await C.DB.kvGet('focusState')) || null; if (K.st && K.st.endAt && !K.st.paused && Date.now() > K.st.endAt + 6 * 3600e3) K.st = null; tick(); if (running()) loop(); }
export const running = () => !!(K.st && K.st.phase);
export const state = () => K.st;
async function persist() { try { await C.DB.kvSet('focusState', K.st); } catch (e) { console.error(e); } }
export async function start(phase = 'work') {
  const c = cfg(), mins = phase === 'work' ? c.work : phase === 'long' ? 15 : c.brk;
  K.st = { phase, endAt: Date.now() + mins * 60000, mins, n: (K.st && K.st.n) || 0, startedAt: Date.now(), paused: false };
  await persist(); loop(); render();
}
export async function pause() { if (!running() || K.st.paused) return; K.st.paused = true; K.st.left = Math.max(0, K.st.endAt - Date.now()); await persist(); render(); }
export async function resume() { if (!running() || !K.st.paused) return; K.st.paused = false; K.st.endAt = Date.now() + K.st.left; await persist(); loop(); render(); }
export async function stop() { K.st = null; await persist(); clearInterval(K.timer); K.timer = 0; render(); }
function loop() { clearInterval(K.timer); K.timer = setInterval(tick, 1000); }
async function tick() {
  if (!running()) { render(); return; }
  if (!K.st.paused && Date.now() >= K.st.endAt) await finish();
  render();
}
async function finish() {
  const st = K.st, wasWork = st.phase === 'work';
  if (st.finishing) return; st.finishing = true; // deux « tick » simultanés (minuterie + retour sur l'onglet) ne terminent la session qu'une fois
  if (wasWork) {
    const log = (await C.DB.kvGet('focusLog')) || [];
    // « Terminer maintenant » : on ne crédite que le temps réellement passé, pas la durée prévue.
    const mins = st.skipped ? Math.min(st.mins, Math.max(0, Math.round((st.endAt - st.startedAt) / 60000))) : st.mins;
    if (mins >= 1) { log.push({ start: st.startedAt, end: st.endAt, mins }); await C.DB.kvSet('focusLog', log.slice(-2000)); }
    const n = (st.n || 0) + 1; K.st = { phase: null, n, next: n % 4 === 0 ? 'long' : 'break' };
    C.onDone && C.onDone({ type: 'work', mins, n });
  } else { K.st = { phase: null, n: st.n || 0, next: 'work' }; C.onDone && C.onDone({ type: 'break' }); }
  await persist(); clearInterval(K.timer); K.timer = 0;
}
const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
export function left() { if (!running()) return 0; return K.st.paused ? K.st.left : Math.max(0, K.st.endAt - Date.now()); }
// Pastille du minuteur (barre latérale ou en haut de l'écran) et panneau de commande.
export function render() {
  let pill = document.getElementById('focuspill');
  const P = C.S.prefs, route = document.body.dataset.route || '', exam = route === 'q' && C.S.session && C.S.session.mode === 'exam';
  const hide = (route === 'q' && !exam && P.fpQ === 'hide') || (exam && P.fpExam === 'hide');
  const show = running() && !document.body.classList.contains('sim') && !hide;
  if (!show) { if (pill) { if (K.drag) K.drag.destroy(); K.drag = null; pill.remove(); } const sf = document.getElementById('sidefocus'); if (sf) sf.innerHTML = ''; return; }
  const st = K.st, l = left(), p = 1 - l / (st.mins * 60000), label = st.phase === 'work' ? 'Focus' : 'Pause';
  const html = `<span class="fp-ring" style="--p:${p.toFixed(3)}"></span><b>${label}</b><span class="num">${mmss(l)}</span>${st.paused ? '<small>en pause</small>' : ''}`;
  if (!pill) {
    pill = document.createElement('button'); pill.type = 'button'; pill.id = 'focuspill'; pill.className = 'focuspill'; pill.onclick = () => C.openPanel(); document.body.appendChild(pill);
    pill.setAttribute('aria-keyshortcuts', 'Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown');
    K.drag = Drag.draggable(pill, {
      id: 'focus', margin: 8, springW: Anim.springW, mode: () => C.S.prefs.fpGrab || 'direct', snap: () => C.S.prefs.fpSnap !== 'off', corners: true, physics: () => 'inertia',
      perRoute: () => C.S.prefs.fpScope === 'route', route: () => document.body.dataset.route || '', reduced: () => C.reduced(), reserveBottom: Drag.bottomBar,
      avoid: () => document.getElementById('ddf'),
    });
    K.route = null;
  }
  ['work', 'break', 'long'].forEach(c => pill.classList.toggle(c, st.phase === c)); pill.classList.toggle('paused', !!st.paused); pill.innerHTML = html; pill.setAttribute('aria-label', `${label} : ${mmss(l)} restantes`);
  pill.dataset.size = P.fpSize || 'medium'; pill.style.opacity = String(((+P.fpOpacity || 100) / 100) * (st.paused ? 0.75 : 1));
  if (K.drag && K.route !== route) { K.route = route; K.drag.restore(); }
}
// Remet la mini-fenêtre à sa place d'origine (réglage « Remettre à sa place »).
export function resetPos() { if (K.drag) K.drag.reset(); else Drag.resetStored('focus'); }
export function panelHTML() {
  const { ic, seg } = C, st = K.st, c = cfg();
  const run = running();
  return `<div class="focuspanel"><h3>${ic('clock', { size: 20 })} Mode focus</h3>
    ${run ? `<p class="num fbig">${mmss(left())}</p><p class="mut">${st.phase === 'work' ? 'Travail' : st.phase === 'long' ? 'Longue pause' : 'Pause'}${st.paused ? ' · en pause' : ''} · session ${(st.n || 0) + (st.phase === 'work' ? 1 : 0)}</p>
      <div class="row" style="gap:10px;flex-wrap:wrap"><button type="button" class="btn pri" data-f="${st.paused ? 'resume' : 'pause'}">${st.paused ? 'Reprendre' : 'Mettre en pause'}</button><button type="button" class="btn" data-f="skip">${st.phase === 'work' ? 'Terminer maintenant' : 'Passer la pause'}</button><button type="button" class="btn ko" data-f="stop">Arrêter</button></div>`
      : `<p class="mut">${st && st.next && st.next !== 'work' ? `Bravo, ${st.n} session${st.n > 1 ? 's' : ''} de focus ! Place à une ${st.next === 'long' ? 'longue ' : ''}pause.` : 'Travaille par sessions courtes et régulières, avec une vraie pause entre deux.'}</p>
      <div class="row" style="gap:10px;flex-wrap:wrap">${st && st.next && st.next !== 'work' ? `<button type="button" class="btn pri" data-f="${st.next}">Commencer la pause (${st.next === 'long' ? 15 : c.brk} min)</button><button type="button" class="btn" data-f="work">Enchaîner une session</button>` : `<button type="button" class="btn pri big" data-f="work">Lancer ${c.work} min de focus</button>`}</div>`}
    <div class="setrow" style="padding:14px 0 0"><span class="lb">Durée du travail</span>${seg('fw', WORK.map(m => [String(m), m + ' min']), String(c.work), '', 'Durée du travail')}</div>
    <div class="setrow" style="padding:10px 0 0"><span class="lb">Durée de la pause</span>${seg('fb', BREAK.map(m => [String(m), m + ' min']), String(c.brk), '', 'Durée de la pause')}</div>
    <p class="mut" style="font-size:15px;margin-top:10px">Une longue pause de 15 min toutes les 4 sessions. À la fin : bannière, vibration, et un petit son seulement si les sons sont activés.</p></div>`;
}
export function bindPanel(root, rerender) {
  root.querySelectorAll('[data-f]').forEach(b => b.onclick = async () => {
    const f = b.dataset.f;
    if (f === 'pause') await pause(); else if (f === 'resume') await resume(); else if (f === 'stop') await stop();
    else if (f === 'skip') { if (K.st) { K.st.endAt = Date.now(); K.st.paused = false; K.st.skipped = true; await tick(); } }
    else await start(f);
    rerender();
  });
  C.bindSeg(root.querySelector('#fw'), x => { C.setPref('focusWork', x); rerender(); });
  C.bindSeg(root.querySelector('#fb'), x => { C.setPref('focusBreak', x); rerender(); });
}
export async function stats() {
  const log = (await C.DB.kvGet('focusLog')) || [], d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const w0 = new Date(d0); w0.setDate(w0.getDate() - ((w0.getDay() + 6) % 7));
  const sum = from => log.filter(x => x.end >= from).reduce((t, x) => t + (x.mins || 0), 0);
  return { today: sum(d0.getTime()), week: sum(w0.getTime()), n: log.length, log };
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden && running()) tick(); });
