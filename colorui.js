// Couleurs des barres de progression : suggestion automatique, préréglages et choix libre (Réglages → Apparence).
// Tout est recalculé sur le fond actuel (thème, mode clair ou sombre) : une couleur choisie reste donc toujours lisible.
import * as DB from './db.js';
import { suggest, build, applyRoles, toHsl, PRESETS, HARMONIES, cleanHex } from './suggest.js';
import { isHex } from './themes.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'barColors', VARS = { bar: '--bar', barTrack: '--bar-track' };
let C = { hue: null, preset: null, roles: {}, step: 0 }, lastSig = '', obs = null, toastFn = null;

export const clean = o => {
  const r = {}; for (const k of Object.keys(VARS)) if (o && o.roles && isHex(o.roles[k])) r[k] = o.roles[k].toUpperCase();
  const hue = o && typeof o.hue === 'number' && isFinite(o.hue) ? ((o.hue % 360) + 360) % 360 : null;
  return { hue, preset: o && PRESETS.some(p => p.id === o.preset) ? o.preset : null, roles: r, step: o && Number.isInteger(o.step) ? ((o.step % HARMONIES.length) + HARMONIES.length) % HARMONIES.length : 0 };
};
const root = () => document.documentElement;
const rgbToHex = s => { const m = String(s).match(/\d+(\.\d+)?/g); return m && m.length >= 3 ? '#' + m.slice(0, 3).map(v => Math.round(+v).toString(16).padStart(2, '0')).join('').toUpperCase() : null; };
export function readBg() {
  const v = getComputedStyle(root()).getPropertyValue('--bg').trim();
  return isHex(v) ? v.toUpperCase() : (rgbToHex(getComputedStyle(document.body).backgroundColor) || cleanHex(null));
}
const readAcc = () => { const v = getComputedStyle(root()).getPropertyValue('--acc').trim(); return isHex(v) ? v : '#6FD3FF'; };
const active = () => C.hue != null || Object.keys(C.roles).length > 0;

export function palette() {
  const bg = readBg(), hue = C.hue != null ? C.hue : toHsl(readAcc())[0];
  return applyRoles(build(bg, hue), C.roles).palette;
}
export function apply() {
  const d = root();
  if (!active()) { for (const v of Object.values(VARS)) d.style.removeProperty(v); lastSig = ''; paintUi(); return; }
  const p = palette();
  d.style.setProperty('--bar', p.bar); d.style.setProperty('--bar-track', p.barTrack);
  lastSig = readBg() + '|' + JSON.stringify(C); paintUi();
}
async function save() { apply(); try { await DB.kvSet(KEY, C); } catch (e) { /* l'app reste utilisable sans enregistrement */ } }
export async function load(toast) {
  toastFn = toast || null;
  try { C = clean(await DB.kvGet(KEY)); } catch (e) { C = clean(null); }
  if (!obs && typeof MutationObserver !== 'undefined') {
    // Le thème ou le mode change : on recalcule seulement si le fond a vraiment changé (sans boucle avec nos propres variables).
    obs = new MutationObserver(() => { if (active() && readBg() + '|' + JSON.stringify(C) !== lastSig) apply(); });
    obs.observe(root(), { attributes: true, attributeFilter: ['data-theme', 'data-accent', 'style', 'class'] });
  }
  apply();
}

export function html() {
  const p = palette();
  return `<div class="setrow" id="barcol"><span class="lb">Couleur des barres de progression</span>
    <p class="desc">Suggestion automatique à partir du fond actuel, toujours lisible (clair, sombre, tous les thèmes). Choisis un préréglage, une couleur libre, ou laisse « Auto ».</p>
    <div class="pb bcprev" aria-hidden="true"><i style="--p:.62"></i></div>
    <div class="bcrow"><button type="button" class="btn" id="bcsug">Suggérer</button><button type="button" class="btn" id="bcauto">Auto (défaut)</button>
      <label class="bcpick">Barre <input type="color" id="bcbar" value="${esc(p.bar.toLowerCase())}" aria-label="Couleur de la barre"></label>
      <label class="bcpick">Piste <input type="color" id="bctrack" value="${esc(p.barTrack.toLowerCase())}" aria-label="Couleur de la piste de la barre"></label></div>
    <p class="mut bcname" id="bcname" aria-live="polite"></p>
    <div class="bcgrid" id="bcgrid" role="group" aria-label="Préréglages de couleurs">${PRESETS.map(x => { const q = build(readBg(), x.hue); return `<button type="button" class="bcp" data-p="${x.id}" aria-pressed="${C.preset === x.id}" title="${esc(x.name)}"><span class="bcsw"><i style="background:${q.barTrack}"></i><i style="background:${q.bar}"></i></span><span>${esc(x.name)}</span></button>`; }).join('')}</div></div>`;
}
function paintUi() {
  const g = document.getElementById('bcgrid'); if (!g) return;
  const p = palette(), bg = readBg();
  g.querySelectorAll('.bcp').forEach(b => { b.setAttribute('aria-pressed', String(C.preset === b.dataset.p)); const x = PRESETS.find(y => y.id === b.dataset.p), q = build(bg, x.hue), s = b.querySelectorAll('.bcsw i'); s[0].style.background = q.barTrack; s[1].style.background = q.bar; });
  const a = document.getElementById('bcbar'), t = document.getElementById('bctrack'); if (a) a.value = p.bar.toLowerCase(); if (t) t.value = p.barTrack.toLowerCase();
  const n = document.getElementById('bcname'); if (n) n.textContent = Object.keys(C.roles).length ? 'Couleurs personnalisées' : C.preset ? 'Préréglage : ' + PRESETS.find(y => y.id === C.preset).name : C.hue != null ? 'Suggestion : ' + HARMONIES[C.step].name : 'Automatique (couleur d\'accent du thème)';
}
export function bind(v) {
  const q = s => v.querySelector(s); if (!q('#barcol')) return;
  paintUi();
  q('#bcsug').onclick = async () => { const next = active() && C.hue != null && !C.preset ? (C.step + 1) % HARMONIES.length : 0, s = suggest(readBg(), readAcc())[next]; C = { hue: toHsl(s.acc)[0], preset: null, roles: {}, step: next }; await save(); };
  q('#bcauto').onclick = async () => { C = clean(null); await save(); if (toastFn) toastFn('Couleur des barres : automatique'); };
  q('#bcgrid').onclick = async e => { const b = e.target.closest('.bcp'); if (!b) return; const x = PRESETS.find(y => y.id === b.dataset.p); C = { hue: x.hue, preset: x.id, roles: {}, step: C.step }; await save(); };
  q('#bcbar').oninput = async e => { C = { ...C, preset: null, roles: { ...C.roles, bar: e.target.value.toUpperCase() } }; await save(); };
  q('#bctrack').oninput = async e => { C = { ...C, preset: null, roles: { ...C.roles, barTrack: e.target.value.toUpperCase() } }; await save(); };
}
