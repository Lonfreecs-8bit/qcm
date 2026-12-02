// Écran « Couleurs » (Réglages) et application des jetons de couleur personnalisés sur <html>.
// Logique pure : colortokens.js (stockage, import / export, modèles) et colorlab.js (palettes, contrastes). Ici : DOM seulement.
import * as K from './colortokens.js';
import * as L from './colorlab.js';
import { withCode, describe } from './errcodes.js';

let C = null, store = K.migrate(null).store, mode = null, saveT = 0, applied = new Set(), host = null, sugg = null, status = '';
const LS = 'qcm-colors', LSV = 'qcm-colorvars';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function init(ctx) {
  C = ctx;
  try { const raw = localStorage.getItem(LS); if (raw) store = K.migrate(raw).store; } catch (e) { /* stockage local indisponible */ }
  if (C.DB && C.DB.kvGet) C.DB.kvGet('colors').then(r => { if (r && !hasAny(store)) { store = K.migrate(r).store; apply(C.isLight()); rerender(); } }).catch(() => {});
}
const hasAny = s => K.hasOverrides(s, 'dark') || K.hasOverrides(s, 'light') || s.presets.length > 0;
export const getStore = () => store;

/* ---------- application sur <html> (avant puis après le thème de la boutique, qui efface et repose ses propres variables) ---------- */
export function clear() { const d = document.documentElement; for (const k of applied) d.style.removeProperty(k); applied = new Set(); }
export function apply(light) {
  if (typeof document === 'undefined') return undefined;
  const d = document.documentElement, vars = K.cssVars(store, light ? 'light' : 'dark'); clear();
  for (const [k, v] of Object.entries(vars)) { d.style.setProperty(k, v); applied.add(k); }
  return vars['--bg'];
}
function persist(immediate) {
  clearTimeout(saveT);
  const run = () => {
    try { localStorage.setItem(LS, JSON.stringify(store)); localStorage.setItem(LSV, JSON.stringify({ dark: K.cssVars(store, 'dark'), light: K.cssVars(store, 'light') })); }
    catch (e) { C.toast(withCode('Personnalisation non enregistrée sur cet appareil', 'E-THM-002')); }
    try { C.DB && C.DB.kvSet && C.DB.kvSet('colors', store).catch(() => {}); } catch (e) { /* ignoré */ }
  };
  if (immediate) run(); else saveT = setTimeout(run, 350);
}
const edMode = () => mode || (C.isLight() ? 'light' : 'dark');
let raf = 0;
// Pendant un glissé de sélecteur : on repose seulement les variables (une fois par image). Ailleurs (modèle, remise à zéro, import) : application complète des réglages.
function live(full) {
  if (full) { cancelAnimationFrame(raf); raf = 0; C.applyPrefs(); return; }
  if (!raf) raf = requestAnimationFrame(() => { raf = 0; const bg = apply(C.isLight()); const m = document.querySelector('meta[name=theme-color]'); if (m && bg) m.content = bg; });
}
function commit(next, full = false) { store = next; persist(full); live(full); }
const say = t => { status = t; const el = host && host.querySelector('#cl-status'); if (el) el.textContent = t; };

/* ---------- valeurs actuelles (résolues par le navigateur) ---------- */
function currentTokens() {
  const cs = getComputedStyle(document.documentElement), out = {};
  for (const t of K.TOKENS) { const v = L.normHex(cs.getPropertyValue(t.css).trim()); if (v) out[t.id] = v; }
  return out;
}
const swatches = (t, keys = ['bg', 's1', 'acc', 'ok', 'ko', 'wa']) => `<span class="cl-sw" aria-hidden="true">${keys.map(k => `<i style="background:${esc(t[k])}"></i>`).join('')}</span>`;

/* ---------- écran ---------- */
export function mount(el) { host = el; sugg = null; rerender(); }
function rerender() {
  if (!host || !host.isConnected) return;
  const focusId = host.contains(document.activeElement) ? document.activeElement.id : '', sy = window.scrollY;
  const m = edMode(), cur = currentTokens(), eff = K.effective(store, m), chk = L.checkTokens(cur);
  const failFor = id => chk.failures.filter(f => f.a === id || f.b === id);
  const groups = K.GROUPS.map(([g, title]) => `<section class="grp"><div class="ghead"><span>${esc(title)}</span><span>${m === 'light' ? 'mode clair' : 'mode sombre'}</span></div>${K.TOKENS.filter(t => t.group === g).map(t => {
    const v = eff[t.id] || cur[t.id] || '#000000', f = failFor(t.id);
    return `<div class="setrow cl-row" data-id="${t.id}"><label class="lb" for="cl-${t.id}">${esc(t.label)}</label>
      <div class="cl-ctl"><input type="color" id="cl-${t.id}" value="${esc(v.toLowerCase())}" aria-label="${esc(t.label)} : sélecteur de couleur"><input type="text" class="cl-hex" value="${esc(v)}" maxlength="9" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${esc(t.label)} : code couleur"><button type="button" class="btn cl-reset" data-reset="${t.id}" ${eff[t.id] ? '' : 'disabled'} aria-label="Réinitialiser ${esc(t.label)}">Réinitialiser</button></div>
      ${f.length ? `<p class="cl-warn" role="note">Contraste ${f[0].ratio.toString().replace('.', ',')} : 1 avec ${esc(K.byId(f[0].a === t.id ? f[0].b : f[0].a).label.toLowerCase())}, cible ${String(f[0].target).replace('.', ',')} : 1.</p>` : ''}</div>`;
  }).join('')}</section>`).join('');
  const presets = K.listPresets(store), suggBase = sugg || { color: cur.bg || '#0D0F12', role: 'bg' };
  host.innerHTML = `<section class="grp"><div class="ghead"><span>Couleurs</span><span>propre à cet appareil</span></div>
    <div class="setrow"><span class="lb">Mode modifié</span><p class="desc">Les couleurs se règlent séparément pour le mode sombre et le mode clair.</p>${C.seg('cl-mode', [['dark', 'Sombre'], ['light', 'Clair']], m, '', 'Mode modifié')}</div>
    <div class="setrow cl-prev" aria-label="Aperçu en direct"><span class="lb">Aperçu en direct</span><div class="cl-card"><div class="pb"><i style="--p:.62"></i></div><div class="cl-line"><span class="badge ok">Juste</span><span class="badge ko">Faux</span><span class="badge wa">Attention</span><span class="xpg">+15 XP</span><button type="button" class="btn pri" tabindex="-1">Bouton</button></div></div></div>
    <p class="sr-only" id="cl-status" role="status" aria-live="polite">${esc(status)}</p></section>
    <section class="grp"><div class="ghead"><span>Modèles</span><span>${presets.length} modèles</span></div><div class="cl-grid">${presets.map(p => `<div class="cl-pre" data-id="${esc(p.id)}"><div class="cl-pt">${swatches(p.tokens)}<b>${esc(p.name)}</b><small>${p.mode === 'light' ? 'clair' : 'sombre'}${p.user ? ' · à toi' : ''}</small></div>
      <div class="cl-btns"><button type="button" class="btn pri" data-act="use">Appliquer</button><button type="button" class="btn" data-act="dup" aria-label="Dupliquer ${esc(p.name)}">Dupliquer</button>${p.user ? `<button type="button" class="btn" data-act="ren" aria-label="Renommer ${esc(p.name)}">Renommer</button><button type="button" class="btn" data-act="del" aria-label="Supprimer ${esc(p.name)}">Supprimer</button>` : ''}</div></div>`).join('')}</div>
      <div class="setrow"><button type="button" class="btn big block" id="cl-save">Enregistrer mes couleurs actuelles comme modèle</button></div></section>
    <section class="grp"><div class="ghead"><span>Suggestions de palette</span><span>choisis un fond ou un accent</span></div>
      <div class="setrow"><div class="cl-ctl"><input type="color" id="cl-sc" value="${esc(String(L.normHex(suggBase.color) || '#0d0f12').toLowerCase())}" aria-label="Couleur de départ : sélecteur"><input type="text" class="cl-hex" id="cl-sh" value="${esc(L.normHex(suggBase.color) || '#0D0F12')}" maxlength="9" autocomplete="off" aria-label="Couleur de départ : code"></div>
        ${C.seg('cl-role', [['bg', 'C\'est le fond'], ['accent', 'C\'est l\'accent']], suggBase.role, '', 'Rôle de la couleur de départ')}<button type="button" class="btn pri big block" id="cl-go">Proposer 6 palettes</button><div id="cl-sug" class="cl-grid"></div></div></section>
    ${groups}
    <section class="grp"><div class="ghead"><span>Sauvegarde et remise à zéro</span><span></span></div><div class="setrow cl-io"><button type="button" class="btn big block" id="cl-exp">Exporter (fichier JSON)</button><label class="btn big block" for="cl-imp" role="button" tabindex="0" id="cl-impl">Importer un fichier JSON</label><input type="file" id="cl-imp" accept=".json,application/json" hidden>
      <button type="button" class="btn big block" id="cl-rm" ${K.hasOverrides(store, m) ? '' : 'disabled'}>Tout réinitialiser (mode ${m === 'light' ? 'clair' : 'sombre'})</button><button type="button" class="btn big block" id="cl-rall" ${hasAny({ ...store, presets: [] }) ? '' : 'disabled'}>Tout réinitialiser (les deux modes)</button></div></section>`;
  bind(); if (sugg && sugg.list) drawSugg();
  if (focusId) { const f = host.querySelector('#' + CSS.escape(focusId)); if (f) f.focus({ preventScroll: true }); }
  window.scrollTo(0, sy);
}
function bind() {
  const q = s => host.querySelector(s);
  C.bindSeg(q('#cl-mode'), v => { mode = v; rerender(); });
  C.bindSeg(q('#cl-role'), v => { sugg = { ...(sugg || {}), color: q('#cl-sh').value, role: v }; });
  host.querySelectorAll('.cl-row').forEach(row => {
    const id = row.dataset.id, pick = row.querySelector('input[type=color]'), hex = row.querySelector('.cl-hex');
    const set = v => { const r = K.setToken(store, edMode(), id, v); if (r.error) { hex.setAttribute('aria-invalid', 'true'); hex.classList.add('bad'); say(withCode(`« ${v} » n'est pas une couleur valide`, r.error)); return false; } hex.removeAttribute('aria-invalid'); hex.classList.remove('bad'); commit(r.store); return true; };
    pick.oninput = () => { hex.value = pick.value.toUpperCase(); hex.classList.remove('bad'); set(pick.value); };
    pick.onchange = () => rerender();
    hex.onchange = () => { const h = L.normHex(hex.value.trim().replace(/^(?=[0-9a-f]{3,8}$)/i, '#')); if (set(hex.value.trim().replace(/^(?=[0-9a-f]{3,8}$)/i, '#'))) { hex.value = h; pick.value = h.toLowerCase(); rerender(); } };
    hex.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); hex.onchange(); } };
    row.querySelector('.cl-reset').onclick = () => { commit(K.resetToken(store, edMode(), id), true); say(`${K.byId(id).label} réinitialisée`); rerender(); };
  });
  host.querySelectorAll('.cl-pre').forEach(card => card.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const id = card.dataset.id, p = K.findPreset(store, id); if (!p) return;
    if (b.dataset.act === 'use') useTokens(p.tokens, p.mode, p.name);
    else if (b.dataset.act === 'dup') { const r = K.duplicatePreset(store, id, Date.now()); if (r.error) return say(withCode('Copie impossible', r.error)); commit(r.store, true); say(`« ${r.preset.name} » ajouté`); rerender(); }
    else if (b.dataset.act === 'ren') { const n = prompt('Nouveau nom du modèle', p.name); if (n === null) return; const r = K.renamePreset(store, id, n); if (r.error) return say(withCode('Nom invalide', r.error)); commit(r.store, true); rerender(); }
    else if (b.dataset.act === 'del') { if (!confirm(`Supprimer le modèle « ${p.name} » ?`)) return; commit(K.deletePreset(store, id), true); say('Modèle supprimé'); rerender(); }
  }));
  q('#cl-save').onclick = () => {
    const n = prompt('Nom du modèle', 'Mes couleurs'); if (n === null) return; const cur = currentTokens(), t = {}; for (const k of L.PALETTE_KEYS) if (cur[k]) t[k] = cur[k];
    const r = K.savePreset(store, n, edMode(), t, Date.now()); if (r.error) return say(withCode(r.why === 'trop de modèles' ? 'Trop de modèles (30 au plus)' : 'Nom ou couleurs invalides', r.error)); commit(r.store, true); say(`Modèle « ${r.preset.name} » enregistré`); rerender();
  };
  const sc = q('#cl-sc'), sh = q('#cl-sh'); sc.oninput = () => { sh.value = sc.value.toUpperCase(); };
  sh.onchange = () => { const h = L.normHex(sh.value.trim().replace(/^(?=[0-9a-f]{3,8}$)/i, '#')); if (!h) { sh.classList.add('bad'); sh.setAttribute('aria-invalid', 'true'); say(withCode('Couleur de départ invalide : une palette par défaut sera proposée', 'E-THM-001')); } else { sh.classList.remove('bad'); sh.removeAttribute('aria-invalid'); sh.value = h; sc.value = h.toLowerCase(); } };
  q('#cl-go').onclick = () => { const role = host.querySelector('#cl-role [aria-checked="true"]')?.dataset.v || 'bg', color = sh.value.trim().replace(/^(?=[0-9a-f]{3,8}$)/i, '#'); sugg = { color, role, list: L.suggest(color, { role }) }; drawSugg(); say('6 palettes proposées'); };
  q('#cl-exp').onclick = () => { C.download('couleurs-qcm.json', K.exportJSON(store), 'application/json'); say('Fichier exporté'); };
  const imp = q('#cl-imp'), lab = q('#cl-impl'); lab.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); imp.click(); } };
  imp.onchange = async () => {
    const f = imp.files && imp.files[0]; imp.value = ''; if (!f) return;
    if (f.size > K.MAX_JSON) return say(withCode('Fichier trop volumineux', 'E-THM-002'));
    let txt = ''; try { txt = await f.text(); } catch (e) { return say(withCode('Lecture du fichier impossible', 'E-THM-002')); }
    const r = K.importJSON(txt, store); if (r.error) return say(withCode('Fichier de couleurs illisible ou vide : rien n\'a été modifié', r.error));
    commit(r.store, true); say(r.rejected.length ? `Importé. ${r.rejected.length} couleur${r.rejected.length > 1 ? 's' : ''} invalide${r.rejected.length > 1 ? 's' : ''} ignorée${r.rejected.length > 1 ? 's' : ''} (E-THM-001) : ${r.rejected.slice(0, 3).map(x => x.id).join(', ')}` : 'Couleurs importées'); rerender();
  };
  q('#cl-rm').onclick = () => { commit(K.resetAll(store, edMode()), true); say('Couleurs réinitialisées'); rerender(); };
  q('#cl-rall').onclick = () => { commit(K.resetAll(store), true); say('Toutes les couleurs sont réinitialisées'); rerender(); };
}
function useTokens(tokens, m, name) {
  const r = K.applyTokens(store, m, tokens); mode = m;
  if (C.S.prefs.theme !== m) C.setPref('theme', m); // l'aperçu doit montrer ce que tu as choisi : le mode du modèle est activé
  commit(r.store, true); say(`« ${name} » appliqué (mode ${m === 'light' ? 'clair' : 'sombre'})`); rerender();
}
function drawSugg() {
  const box = host.querySelector('#cl-sug'); if (!box || !sugg || !sugg.list) return;
  box.innerHTML = sugg.list.map((p, i) => `<div class="cl-pre" data-i="${i}"><div class="cl-pt">${swatches(p.tokens, ['bg', 's1', 'acc', 'xp', 'ok', 'ko', 'wa'])}<b>${esc(L.HARMONY_LABELS[p.harmony])}</b><small>note ${String(p.score).replace('.', ',')} / 100 · ${p.mode === 'light' ? 'clair' : 'sombre'} · contraste ${L.contrast(p.tokens.tx, p.tokens.bg).toFixed(1).replace('.', ',')} : 1${p.cvd.needsIcons ? ' · icônes ✓ ✗ conservées (daltonisme)' : ''}</small></div><div class="cl-btns"><button type="button" class="btn pri" data-use="${i}">Appliquer</button></div></div>`).join('');
  box.onclick = e => { const b = e.target.closest('[data-use]'); if (!b) return; const p = sugg.list[+b.dataset.use]; if (p) useTokens(p.tokens, p.mode, L.HARMONY_LABELS[p.harmony]); };
}
export const describeCode = describe;
