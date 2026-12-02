// Couleurs de l'interface : barres de progression et couleurs d'état. Suggestion automatique, préréglages (fournis et personnels) et choix libre
// (Réglages → Apparence). Tout est recalculé sur le fond et la carte actuels : une couleur choisie reste donc lisible en clair, en sombre et sur tous les thèmes.
import * as DB from './db.js';
import { suggest, build, toHsl, PRESETS, HARMONIES, COLOR_ROLES, ALL_VARS, cleanColors, cleanPresets, colorsActive, colorVars, cleanHex } from './suggest.js';
import { isHex } from './themes.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let C = cleanColors(null), MINE = [], lastSig = '', obs = null, toastFn = null;

const root = () => document.documentElement;
const rgbToHex = s => { const m = String(s).match(/\d+(\.\d+)?/g); return m && m.length >= 3 ? '#' + m.slice(0, 3).map(v => Math.round(+v).toString(16).padStart(2, '0')).join('').toUpperCase() : null; };
const cssHex = name => { const v = getComputedStyle(root()).getPropertyValue(name).trim(); return isHex(v) ? v.toUpperCase() : null; };
export const readBg = () => cssHex('--bg') || rgbToHex(getComputedStyle(document.body).backgroundColor) || cleanHex(null);
const readCard = () => cssHex('--s1'), readAcc = () => cssHex('--acc') || '#6FD3FF';
const compute = () => colorVars(C, readBg(), readCard(), readAcc());
const sig = () => readBg() + '|' + readCard() + '|' + readAcc() + '|' + JSON.stringify(C) + '|' + ['--bar', '--bar-track', '--combo', '--ok', '--ko', '--wa'].map(v => root().style.getPropertyValue(v)).join(',');

// Auto : on retire seulement les variables posées par nous (celles du thème, posées par shop.js, sont rétablies quand on cède la place).
let mine = [], restore = null;
export const setRestore = fn => { restore = fn; };
export function apply() {
  const d = root(), want = colorsActive(C) ? compute().vars : {};
  const dropped = mine.filter(k => !(k in want));
  for (const k of mine) d.style.removeProperty(k);
  if (dropped.length && restore) restore(); // un rôle repasse en auto : le thème reprend sa valeur
  for (const [k, val] of Object.entries(want)) d.style.setProperty(k, val);
  mine = Object.keys(want); lastSig = sig(); paintUi();
}
async function commit() { C = { ...C, ts: Date.now() }; apply(); try { await DB.kvSet('barColors', C); } catch (e) { /* l'app reste utilisable sans enregistrement */ } }
async function saveMine() { try { await DB.kvSet('barPresets', MINE); } catch (e) { /* idem */ } }
export async function load(toast) {
  toastFn = toast || null;
  try { C = cleanColors(await DB.kvGet('barColors')); MINE = cleanPresets(await DB.kvGet('barPresets')); } catch (e) { C = cleanColors(null); MINE = []; }
  if (!obs && typeof MutationObserver !== 'undefined') {
    // Le thème, le mode ou l'accent changent : on recalcule seulement si quelque chose a vraiment changé (sans boucle avec nos propres variables).
    obs = new MutationObserver(() => { if (colorsActive(C) && sig() !== lastSig) apply(); });
    obs.observe(root(), { attributes: true, attributeFilter: ['data-theme', 'data-accent', 'style', 'class'] });
  }
  apply();
}
export const state = () => ({ colors: C, mine: MINE });

const roleVal = id => { const p = compute(); const k = { bar: '--bar', barTrack: '--bar-track', combo: '--combo', ok: '--ok', ko: '--ko', wa: '--wa' }[id]; return (colorsActive(C) && p.vars[k]) || cssHex(k) || p.palette[id] || '#808080'; };
const label = () => Object.keys(C.roles).length ? 'Couleurs personnalisées' : C.preset ? 'Préréglage : ' + (PRESETS.find(y => y.id === C.preset) || {}).name : C.hue != null ? 'Suggestion : ' + HARMONIES[C.step].name : "Automatique (couleurs du thème)";
const swatch = (hue, bg, card) => { const q = build(bg, hue, { card }); return `<span class="bcsw"><i style="background:${q.barTrack}"></i><i style="background:${q.bar}"></i></span>`; };

export function html() {
  const bg = readBg(), card = readCard();
  return `<div class="setrow" id="barcol"><span class="lb">Couleurs des barres et des réponses</span>
    <p class="desc">Suggestion automatique à partir du fond actuel, toujours lisible (clair, sombre, tous les thèmes). Choisis un préréglage, une couleur libre, ou laisse « Auto ».</p>
    <div class="pb bcprev" aria-hidden="true"><i style="--p:.62"></i></div>
    <div class="bcstate" aria-hidden="true"><span class="bcdot ok">Bonne réponse</span><span class="bcdot ko">Erreur</span><span class="bcdot wa">Attention</span></div>
    <div class="bcrow"><button type="button" class="btn" id="bcsug">Suggérer</button><button type="button" class="btn" id="bcauto">Tout remettre en auto</button></div>
    <p class="mut bcname" id="bcname" aria-live="polite"></p>
    <div class="bcroles">${COLOR_ROLES.map(r => `<div class="bcr"><label for="bc-${r.id}">${esc(r.name)}</label><input type="color" id="bc-${r.id}" data-role="${r.id}" value="${roleVal(r.id).toLowerCase()}" aria-label="${esc(r.name)}"><button type="button" class="linkbtn bcreset" data-reset="${r.id}" aria-label="Remettre ${esc(r.name)} en automatique">Auto</button></div>`).join('')}</div>
    <div class="bcgrid" id="bcgrid" role="group" aria-label="Préréglages de couleurs">${PRESETS.map(x => `<button type="button" class="bcp" data-p="${x.id}" aria-pressed="${C.preset === x.id}" title="${esc(x.name)}">${swatch(x.hue, bg, card)}<span>${esc(x.name)}</span></button>`).join('')}</div>
    <div class="bcmine"><span class="lb">Mes réglages</span>
      <div class="bcsave"><input type="text" id="bcnm" maxlength="24" placeholder="Nom du réglage" aria-label="Nom du réglage à enregistrer" autocomplete="off"><button type="button" class="btn" id="bcsv">Enregistrer</button></div>
      <div class="bclist" id="bclist">${mineHtml()}</div></div></div>`;
}
function mineHtml() {
  return MINE.length ? MINE.map(m => `<div class="bcm"><button type="button" class="bcp" data-m="${m.id}" title="Appliquer « ${esc(m.name)} »">${m.hue != null ? swatch(m.hue, readBg(), readCard()) : '<span class="bcsw"><i></i><i></i></span>'}<span>${esc(m.name)}</span></button><button type="button" class="linkbtn" data-del="${m.id}" aria-label="Supprimer ${esc(m.name)}">Supprimer</button></div>`).join('') : '<p class="mut bcnone">Aucun réglage enregistré. Règle tes couleurs puis donne-leur un nom.</p>';
}
function paintUi() {
  const g = document.getElementById('bcgrid'); if (!g) return;
  const bg = readBg(), card = readCard();
  g.querySelectorAll('.bcp').forEach(b => { b.setAttribute('aria-pressed', String(C.preset === b.dataset.p)); const x = PRESETS.find(y => y.id === b.dataset.p), q = build(bg, x.hue, { card }), s = b.querySelectorAll('.bcsw i'); s[0].style.background = q.barTrack; s[1].style.background = q.bar; });
  document.querySelectorAll('#barcol [data-role]').forEach(i => { i.value = roleVal(i.dataset.role).toLowerCase(); });
  document.querySelectorAll('#barcol [data-reset]').forEach(b => { b.hidden = !C.roles[b.dataset.reset]; });
  const n = document.getElementById('bcname'); if (n) n.textContent = label();
}
export function bind(v) {
  const q = s => v.querySelector(s); if (!q('#barcol')) return;
  const say = m => { if (toastFn) toastFn(m); };
  paintUi();
  q('#bcsug').onclick = async () => { const next = C.hue != null && !C.preset && !Object.keys(C.roles).length ? (C.step + 1) % HARMONIES.length : 0, s = suggest(readBg(), readAcc())[next]; C = { ...C, hue: toHsl(s.acc)[0], preset: null, roles: {}, step: next }; await commit(); };
  q('#bcauto').onclick = async () => { C = cleanColors(null); await commit(); say('Couleurs : automatiques'); };
  q('#bcgrid').onclick = async e => { const b = e.target.closest('.bcp'); if (!b) return; const x = PRESETS.find(y => y.id === b.dataset.p); C = { ...C, hue: x.hue, preset: x.id, roles: {} }; await commit(); };
  v.querySelectorAll('#barcol [data-role]').forEach(i => { i.oninput = async e => { C = { ...C, preset: null, hue: C.hue, roles: { ...C.roles, [i.dataset.role]: e.target.value.toUpperCase() } }; await commit(); }; });
  v.querySelectorAll('#barcol [data-reset]').forEach(b => { b.onclick = async () => { const r = { ...C.roles }; delete r[b.dataset.reset]; C = { ...C, roles: r }; await commit(); }; });
  const list = q('#bclist'), nm = q('#bcnm');
  const redraw = () => { list.innerHTML = mineHtml(); };
  q('#bcsv').onclick = async () => {
    if (!colorsActive(C)) return say('Règle d\'abord tes couleurs (Suggérer, un préréglage ou une couleur libre).');
    if (MINE.length >= 12) return say('12 réglages au plus : supprime-en un.');
    const name = nm.value.replace(/[<>]/g, '').trim().slice(0, 24) || 'Mon réglage ' + (MINE.length + 1);
    MINE = [...MINE, { id: 'u-' + Math.random().toString(36).slice(2, 10), name, hue: C.hue, roles: { ...C.roles } }]; nm.value = ''; await saveMine(); redraw(); say('Réglage enregistré');
  };
  list.onclick = async e => {
    const d = e.target.closest('[data-del]'), a = e.target.closest('[data-m]');
    if (d) { MINE = MINE.filter(m => m.id !== d.dataset.del); await saveMine(); redraw(); say('Réglage supprimé'); }
    else if (a) { const m = MINE.find(x => x.id === a.dataset.m); if (!m) return; C = { ...C, hue: m.hue, preset: null, roles: { ...m.roles } }; await commit(); say('« ' + m.name + ' » appliqué'); }
  };
}
