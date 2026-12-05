// Studio de thèmes : l'éditeur étendu. Onglets : Fond (dans shop.js), Palette, Style, Couches, Pixel art, Prix et publication.
// Le thème édité (e) est un objet v2 (themev2.js) modifié sur place ; live() l'applique tout de suite à l'app entière.
import * as V from './themev2.js';
import { suggest as harmonies, build as buildPal, toHsl, PRESETS, HARMONIES } from './suggest.js';
import * as PX from './pixel.js';
import { decodeGif } from './gifdec.js';

let C = null; // contexte : { esc, ic, seg, bindSeg, toast, T (themes.js), market (facultatif : { canSell, publish }) }
export const init = ctx => { C = ctx; };
export const setMarket = m => { if (C) C.market = m; };
export const TABS = [['base', 'Fond'], ['palette', 'Palette'], ['style', 'Style'], ['layers', 'Couches'], ['pixel', 'Pixel art'], ['price', 'Prix et vente']];
const ST = { layer: 0, tool: 'pen', color: 1, mirror: 0, frame: 0, onion: true, zoom: 0, history: [], redo: [], playing: 0, grid: true, sel: null, tab: 'base' };
export const setMode = m => { ST.pmode = m; };
export const resetState = () => Object.assign(ST, { layer: 0, tool: 'pen', color: 1, mirror: 0, frame: 0, history: [], redo: [], playing: 0, sel: null });
let liveT = 0;
const liveSoon = (hooks, ms = 140) => { clearTimeout(liveT); liveT = setTimeout(() => hooks.live(), ms); };
const row = (label, desc, inner) => `<div class="setrow"><span class="lb">${label}</span>${desc ? `<p class="desc">${desc}</p>` : ''}${inner}</div>`;
const num = (id, label, v, min, max, suffix = '') => `<label class="lb2" for="${id}">${label} : <span class="num" id="${id}-v">${v}${suffix}</span></label><input id="${id}" type="range" min="${min}" max="${max}" value="${v}">`;
const chip = (cls, attrs, label) => `<button type="button" class="chip2 ${cls}" ${attrs}>${label}</button>`;

/* ================= palette ================= */
const KEYS = [['bg', 'Fond'], ['s1', 'Carte'], ['s2', 'Bouton'], ['line', 'Trait'], ['line2', 'Trait fort'], ['tx', 'Texte'], ['mut', 'Texte discret'], ['dim', 'Texte très discret'], ['acc', 'Accent'], ['on', 'Texte sur accent'], ['ok', 'Réussite'], ['wa', 'Alerte'], ['ko', 'Erreur'], ['bar', 'Barre de progression'], ['bt', 'Piste de la barre'], ['cb', 'Combo']];
function paletteTab(pane, e, hooks) {
  const { esc, ic } = C, mode = ST.pmode || 'dark', pal = C.T.paletteOf(e)[mode], ov = (e.ov && e.ov[mode]) || {}, st = C.T.STATUS ? C.T.STATUS[mode] : {};
  const val = k => pal[k] || (k === 'bar' || k === 'cb' ? pal.acc : k === 'bt' ? pal.line : st[k]) || '#000000', pp = { ...pal, ok: val('ok'), wa: val('wa'), ko: val('ko') };
  const hz = harmonies(pal.bg, pal.acc), sw = q => `<span class="bcsw"><i style="background:${q.barTrack}"></i><i style="background:${q.bar}"></i></span>`;
  const issues = C.T.checkPalette(pp, mode);
  pane.innerHTML = `<section class="grp"><div class="ghead"><span>Palette complète</span>${C.seg('pe-mode', [['dark', 'Sombre'], ['light', 'Clair']], mode, '', 'Mode')}</div>
    <div class="setrow"><span class="lb">Suggestions automatiques</span><p class="desc">À partir du fond actuel (mode ${mode === 'dark' ? 'sombre' : 'clair'}) : choisis une harmonie et tout est recalculé (accent, barre de progression, piste, combo, réussite, alerte, erreur), toujours lisible. Tu peux ensuite retoucher chaque couleur.</p>
      <div class="bcgrid" id="pe-harm" role="group" aria-label="Harmonies de couleurs">${hz.map((h, i) => `<button type="button" class="bcp" data-harm="${i}" title="${esc(h.name)}">${sw(h)}<span>${esc(h.name)}</span></button>`).join('')}</div>
      <div class="row" style="gap:10px;margin:10px 0"><button type="button" class="btn" id="pe-complete">${ic('bolt', { size: 18 })}Compléter les couleurs manquantes</button></div>
      <span class="lb">Modèles</span><p class="desc" style="margin-top:4px">Un modèle règle le fond et toutes les couleurs, dans les deux modes. Tu peux ensuite tout retoucher.</p>
      <div class="bcgrid" id="pe-pre" role="group" aria-label="Modèles de palettes">${PRESETS.map(x => `<button type="button" class="bcp" data-pre="${x.id}" title="${esc(x.name)}">${sw(x)}<span>${esc(x.name)}</span></button>`).join('')}</div></div>
    <div class="setrow"><p class="desc">Chaque couleur est calculée d'après le fond et l'accent, mais tu peux la retoucher (un point indique les couleurs que tu as modifiées). Un thème n'est mis en vente que si les deux modes restent lisibles.</p>
      <div class="palgrid">${KEYS.map(([k, l]) => `<label class="palc ${ov[k] ? 'mod' : ''}"><input type="color" data-k="${k}" value="${esc(val(k))}"><span>${l}</span>${ov[k] ? `<button type="button" class="chip2" data-reset="${k}" aria-label="Rétablir ${esc(l)}">↺</button>` : ''}</label>`).join('')}</div>
      <div class="row" style="gap:10px;margin-top:12px"><button type="button" class="btn" id="pe-reset">Tout rétablir (${mode === 'dark' ? 'sombre' : 'clair'})</button></div></div>
    <div class="setrow"><span class="lb">Aperçu</span><div class="palprev" id="pe-prev" style="${prevVars(pp)}"><div class="pp-card"><b>Titre de carte</b><p>Texte courant, <span class="pp-mut">texte discret</span> et <span class="pp-dim">très discret</span>.</p><div class="row" style="gap:8px"><span class="pp-btn">Bouton</span><span class="pp-acc">Principal</span><span class="pp-ok">Réussi</span><span class="pp-wa">Alerte</span><span class="pp-ko">Erreur</span></div><div class="pp-bar"><i></i></div><span class="pp-combo"><b>良</b> ×7</span></div></div></div>
    <div class="setrow"><span class="lb">Lisibilité (${mode === 'dark' ? 'sombre' : 'clair'})</span>${issues.length ? `<ul class="issues">${issues.map(i => `<li>${esc(i)}</li>`).join('')}</ul><button type="button" class="btn" id="pe-fix">${ic('bolt', { size: 18 })}Corriger automatiquement</button>` : '<p class="okc" style="margin:0">Tout est lisible.</p>'}</div></section>`;
  const redo = msg => { hooks.live(); paletteTab(pane, e, hooks); if (msg) C.toast(msg); };
  pane.querySelectorAll('[data-harm]').forEach(b => b.onclick = () => { const h = HARMONIES[+b.dataset.harm], hue = toHsl(pal.acc)[0] + h.off; fillRoles(e, mode, hue, true); redo(`Harmonie « ${h.name} » appliquée (${mode === 'dark' ? 'sombre' : 'clair'})`); });
  pane.querySelector('#pe-complete').onclick = () => { for (const m of ['dark', 'light']) fillRoles(e, m, toHsl(C.T.paletteOf(e)[m].acc)[0], false, true); redo('Couleurs manquantes complétées'); };
  pane.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => { const x = PRESETS.find(y => y.id === b.dataset.pre); applyPreset(e, x); redo(`Modèle « ${x.name} » appliqué`); });
  C.bindSeg(pane.querySelector('#pe-mode'), m => { ST.pmode = m; if (hooks.previewMode) hooks.previewMode(m); else paletteTab(pane, e, hooks); });
  pane.querySelectorAll('input[type=color][data-k]').forEach(inp => { inp.oninput = () => { e.ov = e.ov || {}; (e.ov[mode] ||= {})[inp.dataset.k] = inp.value.toUpperCase(); liveSoon(hooks); const pv = pane.querySelector('#pe-prev'); if (pv) pv.style.cssText = prevVars2(C.T.paletteOf(e)[mode], mode); }; inp.onchange = () => paletteTab(pane, e, hooks); });
  pane.querySelectorAll('[data-reset]').forEach(b => b.onclick = e2 => { e2.preventDefault(); delete e.ov[mode][b.dataset.reset]; if (!Object.keys(e.ov[mode]).length) delete e.ov[mode]; if (!Object.keys(e.ov).length) e.ov = null; hooks.live(); paletteTab(pane, e, hooks); });
  pane.querySelector('#pe-reset').onclick = () => { if (e.ov) { delete e.ov[mode]; if (!Object.keys(e.ov).length) e.ov = null; } hooks.live(); paletteTab(pane, e, hooks); };
  const fix = pane.querySelector('#pe-fix'); if (fix) fix.onclick = () => { autoFix(e, mode); hooks.live(); paletteTab(pane, e, hooks); C.toast('Couleurs ajustées pour rester lisibles'); };
}
function prevVars2(p, mode) { const st = (C.T.STATUS || {})[mode] || {}; return `--b:${p.bg};--s1:${p.s1};--s2:${p.s2};--l:${p.line};--tx:${p.tx};--mu:${p.mut};--di:${p.dim};--ac:${p.acc};--on:${p.on};--ok:${p.ok || st.ok};--wa:${p.wa || st.wa};--ko:${p.ko || st.ko};--bar:${p.bar || p.acc};--bt:${p.bt || p.line};--cb:${p.cb || p.acc}`; }
function prevVars(p) { return prevVars2(p, ST.pmode || 'dark'); }
// Règle, pour un mode, les couleurs d'après une teinte : accent (si demandé), barre, piste, combo, réussite, alerte, erreur. Tout est calculé sur le fond et la carte réels du thème.
export function fillRoles(e, mode, hue, withAcc, onlyMissing = false) {
  const pal = C.T.paletteOf(e)[mode], b = buildPal(pal.bg, hue, { card: pal.s1 }), cur = (e.ov && e.ov[mode]) || {};
  const set = (k, v) => { if (onlyMissing && cur[k]) return; e.ov = e.ov || {}; (e.ov[mode] ||= {})[k] = v; };
  if (withAcc) { set('acc', b.acc); set('on', b.on); }
  set('bar', b.bar); set('bt', b.barTrack); set('cb', b.combo); set('ok', b.ok); set('wa', b.wa); set('ko', b.ko);
  autoFix(e, mode);
}
// Modèle : fond et accent du thème (les deux modes sont recalculés) puis toutes les couleurs d'état.
export function applyPreset(e, x) {
  e.bg = x.bg; e.lt = null; e.ov = null; e.acc = buildPal(x.bg, x.hue).acc;
  for (const m of ['dark', 'light']) fillRoles(e, m, x.hue, false);
}
// Corrige les paires illisibles en éclaircissant ou assombrissant la couleur retouchée.
export function autoFix(e, mode) {
  const T = C.T, p = { ...T.paletteOf(e)[mode] }, st = T.STATUS[mode], set = (k, v) => { e.ov = e.ov || {}; (e.ov[mode] ||= {})[k] = v; p[k] = v; };
  const ensure = (k, bg, min, to) => { if (T.contrast(p[k] || st[k], bg) < min) set(k, T.ensureContrast(p[k] || st[k], bg, min, to)); };
  const dark = mode === 'dark', fg = dark ? '#FFFFFF' : '#000000';
  ensure('tx', p.bg, 4.5, fg); ensure('tx', p.s1, 4.5, fg); ensure('tx', p.s2, 4.5, fg); ensure('mut', p.s1, 4.5, fg); ensure('mut', p.bg, 4.5, fg);
  ensure('acc', p.s1, 3, fg); if (T.contrast(p.on, p.acc) < 4.5) set('on', T.contrast('#000000', p.acc) >= T.contrast('#FFFFFF', p.acc) ? '#000000' : '#FFFFFF');
  for (const k of ['ok', 'ko', 'wa']) ensure(k, p.s1, 3, fg);
  if (p.bar) { ensure('bar', p.s1, 3, fg); if (p.bt && T.contrast(p.bar, p.bt) < 3) set('bt', T.ensureContrast(p.bt, p.bar, 3, dark ? '#000000' : '#FFFFFF')); if (p.bt && T.contrast(p.bar, p.bt) < 3) set('bar', T.ensureContrast(p.bar, p.bt, 3, fg)); }
  if (p.cb) ensure('cb', p.s1, 3, fg);
}

/* ================= style ================= */
const FONT_NAMES = { inter: 'Inter', atkinson: 'Atkinson', dyslexic: 'OpenDyslexic', lexend: 'Lexend', serif: 'Literata', system: 'Système' };
function styleTab(pane, e, hooks) {
  const sh = e.shape || V.DEFAULT_SHAPE, ty = e.type || { h: null, b: null, w: 0 };
  const opts = (id, o, cur, label) => C.seg(id, o, String(cur), '', label);
  pane.innerHTML = `<section class="grp"><div class="ghead"><span>Formes</span><span>coins, traits, ombres, verre</span></div>
    ${row('Coins', 'Du carré aux formes très arrondies.', opts('st-r', [['0', 'Carrés'], ['1', 'Légers'], ['2', 'Normaux'], ['3', 'Ronds']], sh.r, 'Coins'))}
    ${row('Épaisseur des traits', '', opts('st-bw', [['1', 'Fins'], ['2', 'Moyens'], ['3', 'Épais']], sh.bw, 'Traits'))}
    ${row('Ombres', '', opts('st-sh', [['0', 'Aucune'], ['1', 'Normales'], ['2', 'Marquées'], ['3', 'Profondes']], sh.sh, 'Ombres'))}
    ${row('Effet verre', 'Cartes translucides sur le fond du thème (très joli avec des couches).', opts('st-gl', [['0', 'Aucun'], ['1', 'Léger'], ['2', 'Moyen'], ['3', 'Fort']], sh.gl, 'Verre'))}</section>
    <section class="grp"><div class="ghead"><span>Polices</span><span>celles de l'app (aucune police importée)</span></div>
    ${row('Titres', '', `<select id="st-h"><option value="">Comme l'app</option>${V.FONT_IDS.map(f => `<option value="${f}" ${ty.h === f ? 'selected' : ''}>${FONT_NAMES[f]}</option>`).join('')}</select>`)}
    ${row('Texte', '', `<select id="st-b"><option value="">Comme l'app</option>${V.FONT_IDS.map(f => `<option value="${f}" ${ty.b === f ? 'selected' : ''}>${FONT_NAMES[f]}</option>`).join('')}</select>`)}
    ${row('Graisse des titres', '', opts('st-w', [['0', 'Normale'], ['500', 'Moyenne'], ['700', 'Grasse'], ['800', 'Très grasse']], ty.w || 0, 'Graisse'))}</section>`;
  const setShape = (k, v) => { const s = { ...(e.shape || V.DEFAULT_SHAPE), [k]: +v }; e.shape = JSON.stringify(s) === JSON.stringify(V.DEFAULT_SHAPE) ? null : s; hooks.live(); };
  for (const k of ['r', 'bw', 'sh', 'gl']) C.bindSeg(pane.querySelector('#st-' + k), v => setShape(k, v));
  const setType = (k, v) => { const t = { h: null, b: null, w: 0, ...(e.type || {}), [k]: k === 'w' ? +v : v || null }; e.type = t.h || t.b || t.w ? t : null; hooks.live(); };
  pane.querySelector('#st-h').onchange = ev => setType('h', ev.target.value); pane.querySelector('#st-b').onchange = ev => setType('b', ev.target.value); C.bindSeg(pane.querySelector('#st-w'), v => setType('w', v));
}

/* ================= couches ================= */
const TYPE_NAMES = { grad: 'Dégradé', solid: 'Couleur unie', img: 'Image ou GIF', pix: 'Pixel art', part: 'Particules', fx: 'Effet' };
const PART_NAMES = { stars: 'Étoiles', rain: 'Pluie', snow: 'Neige', petals: 'Pétales', fireflies: 'Lucioles', bubbles: 'Bulles', sparks: 'Étincelles', embers: 'Braises' };
const FX_NAMES = { waves: 'Vagues', noise: 'Bruit', scan: 'Lignes de balayage', vignette: 'Vignette', aurora: 'Aurore' };
const BLEND_NAMES = { normal: 'Normal', screen: 'Éclaircir (écran)', multiply: 'Assombrir (multiplier)', overlay: 'Superposer', lighten: 'Plus clair', 'soft-light': 'Lumière douce' };
const REACT_NAMES = { none: 'Aucune', answer: 'Bonnes réponses', streak: 'Série de jours', pointer: 'Doigt', mood: 'Humeur de Doudou' };
const ZONE_NAMES = { all: 'Tout l\'écran', top: 'Moitié haute', bottom: 'Moitié basse' };
const newLayer = t => ({ t, op: 100, spd: 100, blur: 0, blend: 'normal', zone: 'all', react: 'none', dx: 0, dy: 0,
  ...({ grad: { c: ['#1B1030', '#0B0A1E'], ang: 180, anim: 0 }, solid: { c: '#101820' }, img: { src: '', fit: 'cover', pix: 0 }, part: { k: 'stars', n: 40, sz: 2, c: ['#FFFFFF'], wind: 0 }, fx: { k: 'vignette', c: '#000000', p: 50 } }[t] || {}) });
function layersTab(pane, e, hooks) {
  const { esc, ic } = C, L = e.layers || [], cur = Math.min(ST.layer, L.length - 1), l = L[cur];
  pane.innerHTML = `<section class="grp"><div class="ghead"><span>Couches</span><span class="num">${L.length} / ${V.LIMITS.layers}</span></div>
    <div class="setrow"><p class="desc">Les couches s'empilent au-dessus du fond (la première est en bas). Chacune a sa transparence, sa vitesse, sa zone, et peut réagir à tes réponses.</p>
      <div class="layerlist">${L.length ? L.map((x, i) => `<div class="lyr ${i === cur ? 'on' : ''}" data-i="${i}" role="button" tabindex="0"><b>${esc(TYPE_NAMES[x.t])}${x.t === 'part' ? ' · ' + PART_NAMES[x.k] : x.t === 'fx' ? ' · ' + FX_NAMES[x.k] : ''}</b><span class="grow"></span><button type="button" class="chip2" data-mv="${i}:-1" aria-label="Descendre">↓</button><button type="button" class="chip2" data-mv="${i}:1" aria-label="Monter">↑</button><button type="button" class="chip2" data-dup="${i}" aria-label="Dupliquer">⧉</button><button type="button" class="chip2" data-rm="${i}" aria-label="Supprimer">✕</button></div>`).reverse().join('') : '<p class="mut" style="margin:0">Aucune couche. Ajoute-en une ou pars d\'un modèle.</p>'}</div>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:12px">${V.LAYER_TYPES.map(t => `<button type="button" class="btn" data-add="${t}" ${L.length >= V.LIMITS.layers ? 'disabled' : ''}>${ic('plus', { size: 16 })}${TYPE_NAMES[t]}</button>`).join('')}</div>
      <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap"><select id="ly-tpl" aria-label="Modèle de départ"><option value="">Partir d'un modèle…</option>${V.TEMPLATES.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></div></div></section>
    ${l ? `<section class="grp"><div class="ghead"><span>${esc(TYPE_NAMES[l.t])}</span><span>réglages de la couche</span></div>${layerForm(l)}</section>` : ''}`;
  const redo = () => { hooks.live(); layersTab(pane, e, hooks); };
  pane.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { if ((e.layers || []).length >= V.LIMITS.layers) return; (e.layers ||= []).push(newLayer(b.dataset.add)); ST.layer = e.layers.length - 1; if (b.dataset.add === 'pix') { e.layers[ST.layer] = blankPix(); ST.frame = 0; ST.history = []; hooks.goto('pixel'); return hooks.live(); } if (b.dataset.add === 'img') { hooks.pickImage(ST.layer); return; } redo(); });
  pane.querySelectorAll('.lyr').forEach(el => { el.onclick = ev => { if (ev.target.closest('button')) return; ST.layer = +el.dataset.i; layersTab(pane, e, hooks); }; el.onkeydown = ev => { if (ev.target === el && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); el.click(); } }; });
  pane.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { const [i, d] = b.dataset.mv.split(':').map(Number), j = i + d; if (j < 0 || j >= e.layers.length) return; [e.layers[i], e.layers[j]] = [e.layers[j], e.layers[i]]; ST.layer = j; redo(); });
  pane.querySelectorAll('[data-dup]').forEach(b => b.onclick = () => { if (e.layers.length >= V.LIMITS.layers) return C.toast('6 couches au plus.'); e.layers.splice(+b.dataset.dup + 1, 0, JSON.parse(JSON.stringify(e.layers[+b.dataset.dup]))); ST.layer = +b.dataset.dup + 1; redo(); });
  pane.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { e.layers.splice(+b.dataset.rm, 1); if (!e.layers.length) e.layers = null; ST.layer = Math.max(0, ST.layer - 1); redo(); });
  pane.querySelector('#ly-tpl').onchange = ev => { const t = V.TEMPLATES.find(x => x.id === ev.target.value); if (!t) return; const copy = JSON.parse(JSON.stringify(t)); e.bg = copy.bg; e.acc = copy.acc; e.layers = copy.layers.map(V.cleanLayer).filter(Boolean); e.shape = copy.shape || null; e.ov = null; e.name = e.name === 'Mon thème' ? t.name : e.name; ST.layer = 0; redo(); C.toast('Modèle appliqué : modifie-le à ta guise'); };
  if (l) bindLayerForm(pane, e, l, hooks);
}
function selectOf(id, label, map, cur) { return `<label class="lb2" for="${id}">${label}</label><select id="${id}">${Object.entries(map).map(([k, n]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`; }
function layerForm(l) {
  const { esc } = C; let spec = '';
  if (l.t === 'grad') spec = `<div class="cpick" id="lf-stops">${l.c.map((c, i) => `<label><input type="color" data-stop="${i}" value="${esc(c)}"><span>Teinte ${i + 1}</span></label>`).join('')}</div><div class="row" style="gap:8px;margin:8px 0">${l.c.length < 4 ? '<button type="button" class="btn" id="lf-addstop">+ Teinte</button>' : ''}${l.c.length > 2 ? '<button type="button" class="btn" id="lf-rmstop">− Teinte</button>' : ''}</div>${num('lf-ang', 'Angle', l.ang, 0, 359, '°')}<label class="chk"><input type="checkbox" id="lf-anim" ${l.anim ? 'checked' : ''}> Dégradé qui se déplace lentement</label>`;
  else if (l.t === 'solid') spec = `<div class="cpick"><label><input type="color" id="lf-c" value="${esc(l.c)}"><span>Couleur</span></label></div>`;
  else if (l.t === 'img') spec = `<div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn" id="lf-img">${l.src ? 'Changer l\'image' : 'Choisir une image ou un GIF'}</button></div>${selectOf('lf-fit', 'Ajustement', { cover: 'Remplir', contain: 'Tout afficher', tile: 'Répéter' }, l.fit)}<label class="chk"><input type="checkbox" id="lf-pix" ${l.pix ? 'checked' : ''}> Pixels nets (sans lissage)</label>`;
  else if (l.t === 'pix') spec = `<p class="desc">${l.w} × ${l.h} pixels, ${l.fr.length} image${l.fr.length > 1 ? 's' : ''}.</p><div class="row" style="gap:8px"><button type="button" class="btn pri" id="lf-edit">Ouvrir l'éditeur de pixel art</button></div>${selectOf('lf-scale', 'Ajustement', { cover: 'Remplir', contain: 'Tout afficher' }, l.scale)}${num('lf-fps', 'Vitesse d\'animation', l.fps, 1, 12, ' img/s')}`;
  else if (l.t === 'part') spec = `${selectOf('lf-k', 'Type', PART_NAMES, l.k)}${num('lf-n', 'Quantité', l.n, 1, V.LIMITS.particles)}${num('lf-sz', 'Taille', l.sz, 1, 8, ' px')}${num('lf-wind', 'Vent', l.wind, -100, 100)}<div class="cpick">${l.c.map((c, i) => `<label><input type="color" data-pc="${i}" value="${esc(c)}"><span>Couleur ${i + 1}</span></label>`).join('')}</div><div class="row" style="gap:8px;margin:8px 0">${l.c.length < 3 ? '<button type="button" class="btn" id="lf-addpc">+ Couleur</button>' : ''}${l.c.length > 1 ? '<button type="button" class="btn" id="lf-rmpc">− Couleur</button>' : ''}</div>`;
  else if (l.t === 'fx') spec = `${selectOf('lf-k', 'Effet', FX_NAMES, l.k)}<div class="cpick"><label><input type="color" id="lf-c" value="${esc(l.c)}"><span>Couleur</span></label></div>${num('lf-p', 'Intensité', l.p, 0, 100, ' %')}`;
  return `<div class="setrow">${spec}</div><div class="setrow">${num('lf-op', 'Transparence (opacité)', l.op, 0, 100, ' %')}${l.t === 'solid' ? '' : num('lf-spd', 'Vitesse', l.spd, 0, 300, ' %')}${num('lf-blur', 'Flou', l.blur, 0, 20, ' px')}${selectOf('lf-blend', 'Fusion avec le dessous', BLEND_NAMES, l.blend)}${selectOf('lf-zone', 'Zone', ZONE_NAMES, l.zone)}${selectOf('lf-react', 'Réagit à', REACT_NAMES, l.react)}${['grad', 'img', 'pix'].includes(l.t) ? `${num('lf-dx', 'Dérive horizontale', l.dx, -50, 50)}${num('lf-dy', 'Dérive verticale', l.dy, -50, 50)}` : ''}</div>`;
}
function bindLayerForm(pane, e, l, hooks) {
  const $ = s => pane.querySelector(s);
  const range = (id, k, fmt = v => v) => { const el = $('#' + id); if (!el) return; el.oninput = () => { l[k] = +el.value; const o = $('#' + id + '-v'); if (o) o.textContent = fmt(el.value); liveSoon(hooks); }; };
  const sel = (id, k) => { const el = $('#' + id); if (el) el.onchange = () => { l[k] = el.value; hooks.live(); if (id === 'lf-k') layersTab(pane, e, hooks); }; };
  range('lf-op', 'op', v => v + ' %'); range('lf-spd', 'spd', v => v + ' %'); range('lf-blur', 'blur', v => v + ' px'); range('lf-dx', 'dx'); range('lf-dy', 'dy'); range('lf-ang', 'ang', v => v + '°'); range('lf-n', 'n'); range('lf-sz', 'sz', v => v + ' px'); range('lf-wind', 'wind'); range('lf-p', 'p', v => v + ' %'); range('lf-fps', 'fps', v => v + ' img/s');
  sel('lf-blend', 'blend'); sel('lf-zone', 'zone'); sel('lf-react', 'react'); sel('lf-fit', 'fit'); sel('lf-scale', 'scale'); sel('lf-k', 'k');
  const c = $('#lf-c'); if (c) c.oninput = () => { l.c = c.value.toUpperCase(); liveSoon(hooks); };
  pane.querySelectorAll('[data-stop]').forEach(i => i.oninput = () => { l.c[+i.dataset.stop] = i.value.toUpperCase(); liveSoon(hooks); });
  pane.querySelectorAll('[data-pc]').forEach(i => i.oninput = () => { l.c[+i.dataset.pc] = i.value.toUpperCase(); liveSoon(hooks); });
  const redo = () => { hooks.live(); layersTab(pane, e, hooks); };
  const a = $('#lf-addstop'); if (a) a.onclick = () => { l.c.push(l.c[l.c.length - 1]); redo(); }; const r = $('#lf-rmstop'); if (r) r.onclick = () => { l.c.pop(); redo(); };
  const a2 = $('#lf-addpc'); if (a2) a2.onclick = () => { l.c.push('#FFFFFF'); redo(); }; const r2 = $('#lf-rmpc'); if (r2) r2.onclick = () => { l.c.pop(); redo(); };
  const an = $('#lf-anim'); if (an) an.onchange = () => { l.anim = an.checked ? 1 : 0; hooks.live(); }; const px = $('#lf-pix'); if (px) px.onchange = () => { l.pix = px.checked ? 1 : 0; hooks.live(); };
  const im = $('#lf-img'); if (im) im.onclick = () => hooks.pickImage(ST.layer);
  const ed = $('#lf-edit'); if (ed) ed.onclick = () => { ST.frame = 0; ST.history = []; ST.redo = []; hooks.goto('pixel'); };
}
export const blankPix = () => ({ ...newLayer('pix'), t: 'pix', w: 64, h: 36, pal: [null, '#FFFFFF', '#FF5C86', '#6FD3FF', '#FFE08A', '#1B1030'], fr: [V.rleEncode(PX.blank(64, 36, 0))], fps: 6, scale: 'cover' });

/* ================= pixel art ================= */
const TOOLS = [['pen', 'Crayon', 'train'], ['erase', 'Gomme', 'eraser'], ['fill', 'Seau', 'palette'], ['line', 'Ligne', 'move'], ['rect', 'Rectangle', 'exam'], ['ellipse', 'Ovale', 'target'], ['pick', 'Pipette', 'eye']];
const SIZES = [[64, 36], [96, 54], [128, 72], [160, 90], [192, 108]];
function frames(l) { return l._fr || (l._fr = l.fr.map(f => V.rleDecode(f, l.w * l.h) || PX.blank(l.w, l.h))); }
const commit = (l, hooks, soon = true) => { l.fr = l._fr.map(V.rleEncode); if (soon) liveSoon(hooks, 250); };
const snap = l => { ST.history.push({ fr: frames(l).map(f => f.slice()), w: l.w, h: l.h, pal: l.pal.slice(), cur: ST.frame }); if (ST.history.length > 20) ST.history.shift(); ST.redo = []; };
function pixelTab(pane, e, hooks) {
  const { esc, ic } = C, l = (e.layers || [])[ST.layer];
  if (!l || l.t !== 'pix') {
    pane.innerHTML = `<section class="grp"><div class="ghead"><span>Pixel art</span></div><div class="setrow"><p class="desc">Dessine une scène en pixel art, ou importe une photo ou un GIF animé : l'éditeur le réduit à une grille et à 16 couleurs au plus.</p>
      <div class="row" style="gap:10px;flex-wrap:wrap"><button type="button" class="btn pri" id="px-new" ${(e.layers || []).length >= V.LIMITS.layers ? 'disabled' : ''}>${ic('plus', { size: 18 })}Nouveau pixel art</button><button type="button" class="btn" id="px-imp" ${(e.layers || []).length >= V.LIMITS.layers ? 'disabled' : ''}>${ic('upload', { size: 18 })}Importer une photo ou un GIF</button></div>
      ${(e.layers || []).some(x => x.t === 'pix') ? `<p class="lb2" style="margin-top:14px">Ou modifie un pixel art existant :</p><div class="row" style="gap:8px;flex-wrap:wrap">${e.layers.map((x, i) => (x.t === 'pix' ? `<button type="button" class="btn" data-open="${i}">Couche ${i + 1} (${x.w}×${x.h})</button>` : '')).join('')}</div>` : ''}</div></section>`;
    const nb = pane.querySelector('#px-new'); if (nb) nb.onclick = () => { (e.layers ||= []).push(blankPix()); ST.layer = e.layers.length - 1; ST.frame = 0; ST.history = []; hooks.live(); pixelTab(pane, e, hooks); };
    const ib = pane.querySelector('#px-imp'); if (ib) ib.onclick = () => hooks.importPixel(-1);
    pane.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { ST.layer = +b.dataset.open; ST.frame = 0; ST.history = []; pixelTab(pane, e, hooks); });
    return;
  }
  const fr = frames(l); ST.frame = Math.min(ST.frame, fr.length - 1); ST.color = Math.min(ST.color, l.pal.length - 1);
  const scale = Math.max(2, Math.min(12, Math.floor(Math.min(760, (pane.clientWidth || 760) - 40) / l.w)));
  pane.innerHTML = `<section class="grp"><div class="ghead"><span>Pixel art · couche ${ST.layer + 1}</span><span class="num">${l.w} × ${l.h} · ${fr.length} / ${V.LIMITS.frames} images</span></div>
    <div class="setrow pxbar"><div class="row" style="gap:6px;flex-wrap:wrap">${TOOLS.map(([k, n, i]) => `<button type="button" class="chip2 ${ST.tool === k ? 'on' : ''}" data-tool="${k}" aria-pressed="${ST.tool === k}" title="${n}">${ic(i, { size: 16 })}${n}</button>`).join('')}
      <span class="sep"></span><button type="button" class="chip2" id="px-undo" ${ST.history.length ? '' : 'disabled'}>↶ Annuler</button><button type="button" class="chip2" id="px-redo" ${ST.redo.length ? '' : 'disabled'}>↷ Refaire</button>
      <span class="sep"></span>${chip(ST.mirror & 1 ? 'on' : '', 'id="px-mh"', '⇋ Symétrie H')}${chip(ST.mirror & 2 ? 'on' : '', 'id="px-mv"', '⇅ Symétrie V')}${chip(ST.onion ? 'on' : '', 'id="px-onion"', 'Papier calque')}${chip(ST.grid ? 'on' : '', 'id="px-grid"', 'Grille')}</div></div>
    <div class="setrow pxwrap"><div class="pxstage"><canvas id="px-cv" width="${l.w}" height="${l.h}" style="width:${l.w * scale}px;height:${l.h * scale}px" aria-label="Zone de dessin"></canvas></div>
      <div class="pxside"><span class="lb2">Palette</span><div class="pxpal">${l.pal.map((c, i) => `<button type="button" class="pxs ${i === ST.color ? 'on' : ''} ${c ? '' : 'tr'}" data-c="${i}" style="${c ? `background:${esc(c)}` : ''}" aria-label="Couleur ${i + 1}${c ? '' : ' (transparent)'}" aria-pressed="${i === ST.color}"></button>`).join('')}${l.pal.length < V.LIMITS.pal ? '<button type="button" class="pxs add" id="px-addc" aria-label="Ajouter une couleur">+</button>' : ''}</div>
        <div class="row" style="gap:8px;margin-top:8px">${l.pal[ST.color] ? `<label class="cpick"><input type="color" id="px-col" value="${esc(l.pal[ST.color])}"></label>` : '<span class="mut" style="font-size:14px">Transparent</span>'}${l.pal.indexOf(null) < 0 && l.pal.length < V.LIMITS.pal ? '<button type="button" class="chip2" id="px-addtr">+ Transparent</button>' : ''}</div>
        <span class="lb2" style="margin-top:14px">Grille</span><select id="px-size">${SIZES.map(([w, h]) => `<option value="${w}x${h}" ${w === l.w && h === l.h ? 'selected' : ''}>${w} × ${h}</option>`).join('')}${SIZES.some(([w, h]) => w === l.w && h === l.h) ? '' : `<option selected>${l.w} × ${l.h}</option>`}</select>
        <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:10px"><button type="button" class="chip2" id="px-fh">↔ Retourner</button><button type="button" class="chip2" id="px-fv">↕ Retourner</button><button type="button" class="chip2" id="px-sl">← Décaler</button><button type="button" class="chip2" id="px-sr">→ Décaler</button><button type="button" class="chip2" id="px-clr">Vider l'image</button></div>
        <div class="row" style="gap:8px;margin-top:12px"><button type="button" class="btn" id="px-imp">${ic('upload', { size: 16 })}Importer</button><button type="button" class="btn pri" id="px-done">Terminé</button></div></div></div>
    <div class="setrow"><div class="row between" style="gap:8px;flex-wrap:wrap"><span class="lb2" style="margin:0">Images de l'animation</span><div class="row" style="gap:6px;align-items:center"><button type="button" class="chip2" id="px-play">${ST.playing ? '❚❚ Pause' : '▶ Lecture'}</button><label class="lb2" for="px-fps" style="margin:0">Vitesse : <span class="num" id="px-fps-v">${l.fps} img/s</span></label><input id="px-fps" type="range" min="1" max="12" value="${l.fps}" style="width:120px"></div></div>
      <div class="timeline">${fr.map((_, i) => `<button type="button" class="tf ${i === ST.frame ? 'on' : ''}" data-f="${i}" aria-label="Image ${i + 1}"><canvas width="${Math.min(64, l.w)}" height="${Math.round(Math.min(64, l.w) * l.h / l.w)}"></canvas><small class="num">${i + 1}</small></button>`).join('')}</div>
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px"><button type="button" class="chip2" id="px-fadd" ${fr.length >= V.LIMITS.frames ? 'disabled' : ''}>+ Image vide</button><button type="button" class="chip2" id="px-fdup" ${fr.length >= V.LIMITS.frames ? 'disabled' : ''}>⧉ Dupliquer</button><button type="button" class="chip2" id="px-fdel" ${fr.length < 2 ? 'disabled' : ''}>✕ Supprimer</button><button type="button" class="chip2" id="px-fl" ${ST.frame < 1 ? 'disabled' : ''}>← Déplacer</button><button type="button" class="chip2" id="px-fr" ${ST.frame >= fr.length - 1 ? 'disabled' : ''}>→ Déplacer</button></div></div></section>`;
  bindPixel(pane, e, l, hooks, scale);
}
function bindPixel(pane, e, l, hooks, scale) {
  const $ = s => pane.querySelector(s), cv = $('#px-cv'), g = cv.getContext('2d'), fr = frames(l), redraw = (over = null) => {
    const cur = fr[ST.frame], onion = ST.onion && ST.frame > 0 ? fr[ST.frame - 1] : null;
    // fond en damier pour voir la transparence
    g.clearRect(0, 0, l.w, l.h); const im = new ImageData(PX.toRGBA(cur, l.pal, l.w, l.h, onion), l.w, l.h); g.putImageData(im, 0, 0);
    if (over) { g.fillStyle = ST.color && l.pal[ST.color] ? l.pal[ST.color] : 'rgba(255,255,255,.6)'; for (const [x, y] of over) g.fillRect(x, y, 1, 1); }
    thumbs();
  };
  const thumbs = () => pane.querySelectorAll('.tf').forEach((b, i) => { const c = b.querySelector('canvas'), cg = c.getContext('2d'), tmp = document.createElement('canvas'); tmp.width = l.w; tmp.height = l.h; tmp.getContext('2d').putImageData(new ImageData(PX.toRGBA(fr[i], l.pal, l.w, l.h), l.w, l.h), 0, 0); cg.clearRect(0, 0, c.width, c.height); cg.imageSmoothingEnabled = false; cg.drawImage(tmp, 0, 0, c.width, c.height); });
  redraw();
  const grid = () => { cv.classList.toggle('grid', ST.grid && scale >= 6); cv.style.setProperty('--gs', scale + 'px'); }; grid();
  const pos = ev => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(l.w - 1, Math.floor((ev.clientX - r.left) / r.width * l.w))), Math.max(0, Math.min(l.h - 1, Math.floor((ev.clientY - r.top) / r.height * l.h)))]; };
  const eraseIx = () => { let i = l.pal.indexOf(null); if (i < 0) { if (l.pal.length >= V.LIMITS.pal) return -1; l.pal.push(null); i = l.pal.length - 1; } return i; };
  let down = null, last = null, shape = null;
  const apply = (x, y) => {
    const cur = fr[ST.frame], c = ST.tool === 'erase' ? eraseIx() : ST.color;
    if (c < 0) { C.toast('Palette pleine : retire une couleur pour pouvoir gommer.'); return; } // sans case transparente, gommer peindrait la 1re couleur
    if (ST.tool === 'pen' || ST.tool === 'erase') { if (last) PX.line(cur, l.w, l.h, last[0], last[1], x, y, c, ST.mirror); else PX.put(cur, l.w, l.h, x, y, c, ST.mirror); last = [x, y]; redraw(); }
  };
  cv.onpointerdown = ev => {
    ev.preventDefault(); cv.setPointerCapture(ev.pointerId); const [x, y] = pos(ev); stopPlay(pane);
    if (ST.tool === 'pick') { ST.color = fr[ST.frame][y * l.w + x]; ST.tool = 'pen'; return pixelTab(pane, e, hooks); }
    snap(l); down = [x, y]; last = null;
    if (ST.tool === 'fill') { PX.fill(fr[ST.frame], l.w, l.h, x, y, ST.color); if (ST.mirror) { /* la symétrie ne s'applique pas au seau */ } commit(l, hooks); redraw(); down = null; return; }
    if (ST.tool === 'pen' || ST.tool === 'erase') apply(x, y);
  };
  cv.onpointermove = ev => {
    if (!down) return; const [x, y] = pos(ev);
    if (ST.tool === 'pen' || ST.tool === 'erase') return apply(x, y);
    const t = PX.blank(l.w, l.h, 255); const f = ST.tool === 'line' ? PX.line : ST.tool === 'rect' ? (a, w, h, x0, y0, x1, y1, c, m) => PX.rect(a, w, h, x0, y0, x1, y1, c, false, m) : (a, w, h, x0, y0, x1, y1, c, m) => PX.ellipse(a, w, h, x0, y0, x1, y1, c, false, m);
    f(t, l.w, l.h, down[0], down[1], x, y, 1, ST.mirror); shape = []; for (let i = 0; i < t.length; i++) if (t[i] === 1) shape.push([i % l.w, Math.floor(i / l.w)]); redraw(shape);
  };
  const up = ev => {
    if (!down) return; const [x, y] = pos(ev), cur = fr[ST.frame];
    if (['line', 'rect', 'ellipse'].includes(ST.tool)) { const c = ST.color; if (ST.tool === 'line') PX.line(cur, l.w, l.h, down[0], down[1], x, y, c, ST.mirror); else if (ST.tool === 'rect') PX.rect(cur, l.w, l.h, down[0], down[1], x, y, c, false, ST.mirror); else PX.ellipse(cur, l.w, l.h, down[0], down[1], x, y, c, false, ST.mirror); }
    down = null; last = null; shape = null; commit(l, hooks); redraw(); pane.querySelector('#px-undo').disabled = !ST.history.length; pane.querySelector('#px-redo').disabled = true;
  };
  cv.onpointerup = up; cv.onpointercancel = up;
  const again = () => pixelTab(pane, e, hooks), edit = (fn, soon = true) => { snap(l); fn(); commit(l, hooks, soon); again(); };
  pane.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => { ST.tool = b.dataset.tool; again(); });
  pane.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { ST.color = +b.dataset.c; if (ST.tool === 'erase') ST.tool = 'pen'; again(); });
  $('#px-undo').onclick = () => { const s = ST.history.pop(); if (!s) return; ST.redo.push({ fr: fr.map(f => f.slice()), w: l.w, h: l.h, pal: l.pal.slice(), cur: ST.frame }); restore(l, s); commit(l, hooks); again(); };
  $('#px-redo').onclick = () => { const s = ST.redo.pop(); if (!s) return; ST.history.push({ fr: fr.map(f => f.slice()), w: l.w, h: l.h, pal: l.pal.slice(), cur: ST.frame }); restore(l, s); commit(l, hooks); again(); };
  $('#px-mh').onclick = () => { ST.mirror ^= 1; again(); }; $('#px-mv').onclick = () => { ST.mirror ^= 2; again(); }; $('#px-onion').onclick = () => { ST.onion = !ST.onion; again(); }; $('#px-grid').onclick = () => { ST.grid = !ST.grid; again(); };
  const ac = $('#px-addc'); if (ac) ac.onclick = () => { snap(l); l.pal.push('#' + Math.floor(Math.random() * 0xFFFFFF).toString(16).padStart(6, '0').toUpperCase()); ST.color = l.pal.length - 1; commit(l, hooks); again(); };
  const col = $('#px-col'); if (col) { col.oninput = () => { l.pal[ST.color] = col.value.toUpperCase(); redraw(); liveSoon(hooks, 250); }; col.onchange = again; }
  const at = $('#px-addtr'); if (at) at.onclick = () => { l.pal.push(null); ST.color = l.pal.length - 1; again(); };
  $('#px-size').onchange = ev => { const [w, h] = ev.target.value.split('x').map(Number); if (w === l.w && h === l.h) return; edit(() => { l._fr = fr.map(f => PX.resize(f, l.w, l.h, w, h, Math.max(0, l.pal.indexOf(null)))); l.w = w; l.h = h; }); };
  $('#px-fh').onclick = () => edit(() => { fr[ST.frame] = PX.flip(fr[ST.frame], l.w, l.h, true); }); $('#px-fv').onclick = () => edit(() => { fr[ST.frame] = PX.flip(fr[ST.frame], l.w, l.h, false); });
  $('#px-sl').onclick = () => edit(() => { fr[ST.frame] = PX.shift(fr[ST.frame], l.w, l.h, -1, 0); }); $('#px-sr').onclick = () => edit(() => { fr[ST.frame] = PX.shift(fr[ST.frame], l.w, l.h, 1, 0); });
  $('#px-clr').onclick = () => edit(() => { fr[ST.frame] = PX.blank(l.w, l.h, Math.max(0, l.pal.indexOf(null))); });
  $('#px-imp').onclick = () => hooks.importPixel(ST.layer);
  $('#px-done').onclick = () => { stopPlay(pane); commit(l, hooks, false); hooks.live(); hooks.goto('layers'); };
  pane.querySelectorAll('.tf').forEach(b => b.onclick = () => { ST.frame = +b.dataset.f; again(); });
  $('#px-fadd').onclick = () => edit(() => { fr.splice(ST.frame + 1, 0, PX.blank(l.w, l.h, Math.max(0, l.pal.indexOf(null)))); ST.frame++; });
  $('#px-fdup').onclick = () => edit(() => { fr.splice(ST.frame + 1, 0, fr[ST.frame].slice()); ST.frame++; });
  $('#px-fdel').onclick = () => edit(() => { fr.splice(ST.frame, 1); ST.frame = Math.max(0, ST.frame - 1); });
  $('#px-fl').onclick = () => edit(() => { [fr[ST.frame - 1], fr[ST.frame]] = [fr[ST.frame], fr[ST.frame - 1]]; ST.frame--; }); $('#px-fr').onclick = () => edit(() => { [fr[ST.frame + 1], fr[ST.frame]] = [fr[ST.frame], fr[ST.frame + 1]]; ST.frame++; });
  const fps = $('#px-fps'); fps.oninput = () => { l.fps = +fps.value; $('#px-fps-v').textContent = l.fps + ' img/s'; if (ST.playing) { stopPlay(pane); startPlay(pane, l, redraw); } liveSoon(hooks); };
  $('#px-play').onclick = () => { if (ST.playing) { stopPlay(pane); $('#px-play').textContent = '▶ Lecture'; } else { startPlay(pane, l, redraw); $('#px-play').textContent = '❚❚ Pause'; } };
}
function restore(l, s) { l._fr = s.fr.map(f => f.slice()); l.w = s.w; l.h = s.h; l.pal = s.pal.slice(); ST.frame = Math.min(s.cur, l._fr.length - 1); }
function startPlay(pane, l, redraw) { const fr = frames(l); const save = ST.frame; ST.playing = setInterval(() => { ST.frame = (ST.frame + 1) % fr.length; redraw(); }, 1000 / l.fps); ST.playFrom = save; }
export function stopPlay() { if (ST.playing) { clearInterval(ST.playing); ST.playing = 0; } }

/* ================= import (photo, GIF) ================= */
// Lit une image ou un GIF animé et renvoie des images RGBA + leur taille. Un GIF de plus de 24 images est échantillonné régulièrement.
export async function readImages(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
    const g = decodeGif(buf, C.T.LIFT.on), n = g.frames.length, step = Math.max(1, Math.ceil(n / V.LIMITS.frames)), pick = g.frames.filter((_, i) => i % step === 0).slice(0, V.LIMITS.frames);
    const avg = pick.reduce((a, f) => a + f.delay, 0) / pick.length * step;
    return { images: pick.map(f => f.rgba), w: g.w, h: g.h, fps: Math.max(1, Math.min(12, Math.round(1000 / Math.max(80, avg)))) };
  }
  const url = URL.createObjectURL(file), im = new Image(); im.src = url; try { await im.decode(); } finally { URL.revokeObjectURL(url); }
  const k = Math.min(1, 640 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c.width, c.height);
  return { images: [g.getImageData(0, 0, c.width, c.height).data], w: c.width, h: c.height, fps: 6 };
}
export function importDialog(r, cb) {
  const { ic } = C, old = document.getElementById('pximp'); if (old) old.remove();
  const el = document.createElement('div'); el.id = 'pximp'; el.className = 'focusov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  let long = 96, colors = 16;
  const make = () => PX.layerFromImages(r.images, r.w, r.h, { long, colors, fps: r.fps });
  el.innerHTML = `<div class="fo-card"><h3>${ic('upload', { size: 20 })} Importer en pixel art</h3><p class="mut">${r.images.length} image${r.images.length > 1 ? 's' : ''} détectée${r.images.length > 1 ? 's' : ''} (${r.w} × ${r.h}).</p>
    <span class="lb2">Taille de la grille</span>${C.seg('imp-size', [['64', 'Petite'], ['96', 'Moyenne'], ['128', 'Grande'], ['192', 'Très grande']], '96', '', 'Taille')}
    <span class="lb2" style="margin-top:12px">Couleurs</span>${C.seg('imp-col', [['4', '4'], ['8', '8'], ['12', '12'], ['16', '16']], '16', '', 'Couleurs')}
    <div class="pxprev"><canvas id="imp-cv"></canvas></div><div class="row" style="gap:10px;margin-top:14px"><button type="button" class="btn pri" id="imp-ok">Importer</button><button type="button" class="btn" id="imp-no">Annuler</button></div></div>`;
  document.body.appendChild(el);
  const show = () => { const L = make(), cv = el.querySelector('#imp-cv'), f = V.rleDecode(L.fr[0], L.w * L.h); cv.width = L.w; cv.height = L.h; cv.style.width = Math.min(360, L.w * 4) + 'px'; cv.getContext('2d').putImageData(new ImageData(PX.toRGBA(f, L.pal, L.w, L.h, null, 255), L.w, L.h), 0, 0); };
  show(); C.bindSeg(el.querySelector('#imp-size'), v => { long = +v; show(); }); C.bindSeg(el.querySelector('#imp-col'), v => { colors = +v; show(); });
  el.querySelector('#imp-no').onclick = () => el.remove(); el.onclick = ev => { if (ev.target === el) el.remove(); };
  el.querySelector('#imp-ok').onclick = () => { const L = make(); el.remove(); cb(L); };
}
export function applyImported(e, idx, L, hooks) {
  const layers = (e.layers ||= []); if (idx >= 0 && layers[idx] && layers[idx].t === 'pix') { const o = layers[idx]; layers[idx] = { ...L, op: o.op, blend: o.blend, zone: o.zone, react: o.react }; ST.layer = idx; } else { if (layers.length >= V.LIMITS.layers) return C.toast('6 couches au plus.'); layers.push(L); ST.layer = layers.length - 1; }
  ST.frame = 0; ST.history = []; ST.redo = []; hooks.live(); hooks.goto('pixel');
}

/* ================= prix, contrôles, export ================= */
export function review(e) {
  const T = C.T, c = T.cleanCustom({ ...e, name: e.name || 'Thème', id: e.id && /^[cm]-/.test(e.id) ? e.id : 'c-studio' }); if (!c) return { ok: false, problems: ['Thème invalide.'], theme: null };
  const bd = V.priceBreakdown(c), flash = V.flashCheck(c), pal = T.paletteOf(c), problems = [];
  for (const m of ['dark', 'light']) { const p = { ...pal[m] }, st = T.STATUS[m]; p.ok = p.ok || st.ok; p.wa = p.wa || st.wa; p.ko = p.ko || st.ko; const iss = T.checkPalette(p, m); if (iss.length) problems.push(`Lisibilité en mode ${m === 'dark' ? 'sombre' : 'clair'} : ${iss.length} paire(s) trop peu contrastée(s).`); }
  for (const r of flash.reasons) problems.push(r + ' Baisse la vitesse ou rapproche les luminosités.');
  const lifted = T.LIFT.on; // ADMIN200 : le serveur n'impose ni taille ni coût maximum aux administrateurs du groupe
  if (bd.profile.perf >= V.PERF.max && !lifted) problems.push('Thème trop lourd : réduis les particules, la grille du pixel art ou le nombre de couches.');
  const size = V.bytesOf(c); if (size > V.LIMITS.total && !lifted) problems.push('Thème trop volumineux (' + Math.round(size / 1024) + ' Ko, 1 500 Ko au plus).');
  if (bd.profile.imgKb > 800 && !lifted) problems.push('Images trop lourdes pour la vente (800 Ko au plus).');
  if (c.scene) problems.push('Les scènes animées intégrées viennent des thèmes de la boutique et ne peuvent pas être vendues : retire-la (onglet Fond) et utilise des couches, du pixel art ou des particules.');
  return { ok: !problems.length, problems, bd, flash, size, perf: bd.profile.perf, theme: c };
}
function priceTab(pane, e, hooks) {
  const { esc, ic } = C, r = review(e);
  if (!r.theme) { pane.innerHTML = '<section class="grp"><div class="setrow"><p class="koc">Thème invalide.</p></div></section>'; return; }
  const lvl = V.perfLevel(r.perf), mk = C.market;
  pane.innerHTML = `<section class="grp"><div class="ghead"><span>Prix imposé</span><span class="num">${r.bd.price} pièces</span></div>
    <div class="setrow"><p class="desc">Le prix dépend uniquement du contenu du thème : pas de négociation, pour que tout le groupe reste à armes égales. Tu touches 50 % du prix à chaque vente (le reste est détruit), dans la limite de 300 pièces par semaine.</p>
      <table class="pricetbl">${r.bd.lines.map(([l, v]) => `<tr><td>${esc(l)}</td><td class="num r">${v > 0 ? '+' : ''}${v}</td></tr>`).join('')}<tr class="tot"><td>Total (arrondi à 10, entre 50 et 600)</td><td class="num r">${r.bd.price}</td></tr></table></div>
    <div class="setrow"><span class="lb">Performance</span><div class="perfbar" role="img" aria-label="Coût de performance ${r.perf} sur ${V.PERF.max}"><i style="--p:${Math.min(1, r.perf / V.PERF.max).toFixed(2)}" class="${lvl === 'léger' ? 'ok' : lvl === 'moyen' ? 'mid' : 'bad'}"></i></div><p class="mut" style="margin:6px 0 0">${esc(lvl[0].toUpperCase() + lvl.slice(1))} (${r.perf} / ${V.PERF.max}).${r.perf >= V.PERF.heavy ? ' Un thème lourd vaut 15 % de moins et peut ralentir les appareils modestes.' : ''}</p></div>
    <div class="setrow"><span class="lb">Contrôles avant la vente</span>${r.problems.length ? `<ul class="issues">${r.problems.map(p => `<li>${esc(p)}</li>`).join('')}</ul>${r.problems.some(p => /^Lisibilité/.test(p)) ? `<button type="button" class="btn" id="pr-fix">${ic('bolt', { size: 18 })}Corriger la lisibilité</button>` : ''}` : '<p class="okc" style="margin:0">Tout est bon : lisible, sans clignotement, poids correct.</p>'}<p class="mut" style="margin:8px 0 0;font-size:15px">Poids : ${Math.round(r.size / 1024)} Ko · ${r.theme.layers ? r.theme.layers.length : 0} couche(s)</p></div>
    <div class="setrow"><span class="lb">Vendre au groupe</span>${mk && mk.available() ? `<p class="desc">Ton thème est proposé aux membres de ton groupe. Les images et GIF sont compressés automatiquement (800 Ko au plus). Un thème nouvellement publié devient visible 24 h plus tard, sauf validation de l'administrateur.</p><button type="button" class="btn pri big" id="pr-sell" ${r.ok ? '' : 'disabled'}>${ic('coin', { size: 18 })}Mettre en vente pour ${r.bd.price} pièces</button>` : `<p class="desc">${mk ? mk.reason() : 'Le marché du groupe n\'est pas disponible.'}</p>`}</div></section>
    <section class="grp"><div class="ghead"><span>Fichier</span><span>sauvegarde et partage</span></div><div class="setrow"><p class="desc">Exporte ton thème dans un fichier (images et pixel art compris), ou importes-en un reçu d'un ami.</p><div class="row" style="gap:10px;flex-wrap:wrap"><button type="button" class="btn" id="pr-exp">${ic('download', { size: 18 })}Exporter le thème</button><button type="button" class="btn" id="pr-imp">${ic('upload', { size: 18 })}Importer un thème</button></div></div></section>`;
  const fx = pane.querySelector('#pr-fix'); if (fx) fx.onclick = () => { autoFix(e, 'dark'); autoFix(e, 'light'); hooks.live(); priceTab(pane, e, hooks); C.toast('Couleurs ajustées'); };
  const se = pane.querySelector('#pr-sell'); if (se) se.onclick = () => mk.publish(r.theme, r);
  pane.querySelector('#pr-exp').onclick = () => hooks.exportTheme(r.theme); pane.querySelector('#pr-imp').onclick = () => hooks.importTheme();
}

/* ================= entrée ================= */
export function renderTab(pane, e, tab, hooks) {
  stopPlay(); ST.tab = tab;
  if (tab === 'palette') return paletteTab(pane, e, hooks);
  if (tab === 'style') return styleTab(pane, e, hooks);
  if (tab === 'layers') return layersTab(pane, e, hooks);
  if (tab === 'pixel') return pixelTab(pane, e, hooks);
  if (tab === 'price') return priceTab(pane, e, hooks);
}
// Nettoie l'état temporaire (images décodées) avant d'enregistrer : seuls les champs du format v2 restent.
export function strip(e) { const o = { ...e }; if (o.layers) o.layers = o.layers.map(l => { const { _fr, ...r } = l; return r; }); delete o.suggest; delete o._tab; delete o._dirty; delete o._restored; delete o._sugBusy; delete o._draftTs; return o; }
