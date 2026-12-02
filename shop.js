// Boutique de thèmes : solde de pièces, achats, aperçu de 15 s, thème actif, éditeur de thèmes perso, code personnel.
// Les achats et les thèmes perso suivent la sauvegarde ; le thème actif et le code restent propres à chaque appareil.
import * as T from './themes.js';
import * as BG from './bgfx.js';
import * as Layers from './layers.js';
import * as Studio from './studio.js';
import * as Market from './market.js';
import * as MarketUI from './marketui.js';

let C = null; // contexte fourni par app.js
const K = {
  loaded: false, purchases: [], custom: [], unlockAll: false,
  preview: null, pvEnd: 0, pvTimer: 0,   // aperçu en cours : { id } ou { custom } (éditeur)
  editing: null, filter: 'all', busy: false, applied: '',
};
const VAR_KEYS = [...Object.keys(T.cssVars(T.THEMES[1].dark, 'dark')), '--acc-dk'];
const PREVIEW_S = 15;
export const init = ctx => {
  C = ctx; Studio.init({ esc: ctx.esc, ic: ctx.ic, seg: ctx.seg, bindSeg: ctx.bindSeg, toast: ctx.toast, T, market: null });
  if (ctx.cloud) {
    Market.init(ctx.cloud);
    MarketUI.init({ esc: ctx.esc, ic: ctx.ic, seg: ctx.seg, bindSeg: ctx.bindSeg, toast: ctx.toast, T, go: ctx.go, shop: { previewCustom, endPreview, addMarketTheme, removeMarketTheme, syncMarket, useSkin, owned: itemId => K.purchases.some(p => p.id === Market.shortId(itemId)) } });
    Studio.setMarket({ available: () => Market.enabled(), reason: () => 'Rejoins un groupe en ligne (écran Groupe) pour vendre tes thèmes.', publish: (t, r) => MarketUI.publish(t, r) });
  }
};

/* ---------- données ---------- */
export async function load() {
  K.purchases = T.mergePurchases(await C.DB.kvGet('purchases') || []);
  K.custom = T.mergeCustom(await C.DB.kvGet('customThemes') || []);
  K.marketMeta = Market.mergeOwned((await C.DB.kvGet('marketOwned')) || []); K.marketGains = (await C.DB.kvGet('marketGains')) || []; rebuildMarket();
  K.unlockAll = !!(await C.DB.kvGet('unlockAll'));
  K.loaded = true;
}
export const backupData = (withImages = true) => ({ purchases: K.purchases, customThemes: withImages ? K.custom : K.custom.map(c => ({ ...c, image: null })) });
export const localData = () => ({ purchases: K.purchases, customThemes: K.custom });
const owns = id => T.owns(id, K.purchases, K.unlockAll);
export const ownsItem = owns;
export const canBuyItem = id => { const w = wallet(); return T.canBuy(id, { purchases: K.purchases, earned: w.earned, badges: w.badges }); };
export function wallet() {
  const r = C.rewards(), e = T.coinsEarned({ xp: C.S.xp, badges: r.badges, best: C.bestStreak(), sessions: C.S.sessions, m: r.m, quests: C.quests ? C.quests() : [] });
  return { earned: e.total, parts: e.parts, spent: T.spent(K.purchases), balance: T.balance(e.total, K.purchases), badges: r.badges };
}

/* ---------- application du thème ---------- */
const resolve = id => T.resolveSkin(id, { purchases: K.purchases, unlockAll: K.unlockAll, custom: K.custom, market: K.market || [] });
/* ---------- thèmes achetés au marché du groupe ---------- */
function rebuildMarket() { K.market = (K.marketMeta || []).map(x => T.cleanCustom({ ...(x.data || {}), id: x.id, name: x.name })).filter(Boolean); }
export const marketGains = () => K.marketGains || [];
async function saveMarket() { try { await C.DB.kvSet('marketOwned', K.marketMeta); await C.DB.kvSet('purchases', K.purchases); await C.DB.kvSet('marketGains', K.marketGains || []); } catch (e) { console.error(e); } rebuildMarket(); }
export async function addMarketTheme(rec) {
  if (!K.purchases.some(p => p.id === rec.id)) K.purchases = [...K.purchases, { id: rec.id, price: rec.price, ts: rec.ts }];
  K.marketMeta = Market.mergeOwned(K.marketMeta, [rec]); await saveMarket(); C.onPurchase && C.onPurchase();
}
export async function removeMarketTheme(id) {
  K.purchases = K.purchases.filter(p => p.id !== id); K.marketMeta = (K.marketMeta || []).filter(x => x.id !== id); await saveMarket();
  if (C.S.prefs.skin === id) await C.setPref('skin', 'classic'); C.applyPrefs(); C.onPurchase && C.onPurchase();
}
// Réconcilie l'état local avec le serveur (achats remboursés, nouvel appareil) : bought = achats non remboursés, sales = mes ventes.
export async function syncMarket(bought, sales) {
  K.marketGains = Market.gainRecords(sales); const ids = new Set(bought.map(b => Market.shortId(b.item)));
  K.purchases = K.purchases.filter(p => !T.isMarketId(p.id) || ids.has(p.id));
  for (const b of bought) { const id = Market.shortId(b.item); if (!K.purchases.some(p => p.id === id)) K.purchases = [...K.purchases, { id, price: b.price, ts: b.at_ms }]; }
  K.marketMeta = (K.marketMeta || []).filter(x => ids.has(x.id));
  await saveMarket();
  const missing = bought.filter(b => !(K.marketMeta || []).some(x => x.id === Market.shortId(b.item) && x.data)).slice(0, 4);
  for (const b of missing) { try { const r = await Market.api.get(b.item), id = Market.shortId(b.item); K.marketMeta = Market.mergeOwned(K.marketMeta, [{ id, item: b.item, sale: b.sale, name: b.name, price: b.price, ts: b.at_ms, data: { ...r.data, id, name: b.name } }]); } catch (e) { /* récupération au prochain passage */ } }
  if (missing.length) await saveMarket();
  C.applyPrefs(); C.onPurchase && C.onPurchase();
}
// Aperçu de 15 s d'un thème du groupe (données reçues du serveur) ; onBuy lance l'achat.
export function previewCustom(c, o) {
  endPreview(false); K.preview = { custom: c }; K.pvEnd = Date.now() + PREVIEW_S * 1000; C.applyPrefs();
  const draw = () => {
    const left = Math.max(0, Math.ceil((K.pvEnd - Date.now()) / 1000)); if (!left) return endPreview();
    const b = banner(`<span class="pv-t">${C.ic('eye', { size: 20 })}<span>Aperçu : <b>${C.esc(o.name)}</b></span><span class="num pv-s">${left} s</span></span>
      <span class="pv-a">${o.owned ? '' : `<button type="button" class="btn pri" data-pv="buy">${C.ic('coin', { size: 18 })}<span class="num">${o.price}</span></button>`}<button type="button" class="btn" data-pv="end">Fermer</button></span>`);
    b.onclick = e => { const a = e.target.closest('[data-pv]'); if (!a) return; if (a.dataset.pv === 'end') endPreview(); else { endPreview(false); o.onBuy(); } };
  };
  draw(); K.pvTimer = setInterval(draw, 500);
}
function resolvePreview() {
  const p = K.preview; if (!p) return undefined;
  if (p.custom) { const c = T.cleanCustom(p.custom); if (!c) return null; const d = T.paletteOf(c); return { id: c.id, dark: d.dark, light: d.light, ...T.extrasOf(c), scene: c.scene, intensity: c.intensity / 100, image: c.image, poster: c.poster, blur: c.blur, fx: null }; }
  const t = T.THEMES.find(x => x.id === p.id); if (!t) return null;
  return t.dark ? { id: t.id, dark: t.dark, light: t.light, scene: t.scene || null, intensity: 1, image: null, blur: 0, fx: t.fx || null } : null;
}
const varsOf = (sk, mode) => ({ ...T.cssVars(sk[mode], mode), '--acc-dk': sk.dark.acc });
// Appelée par applyPrefs. Renvoie la couleur de fond à donner à la barre d'état, ou null (thème Classique).
export function apply(prefs, light, reduced) {
  if (!K.loaded) return undefined; // au démarrage : on garde ce que index.html a déjà appliqué, sans clignotement
  const d = document.documentElement, pv = resolvePreview(), sk = pv !== undefined ? pv : resolve(prefs.skin);
  const mode = light ? 'light' : 'dark';
  if (!sk) {
    VAR_KEYS.forEach(k => d.style.removeProperty(k)); delete d.dataset.skin; delete d.dataset.anim; delete d.dataset.fx;
    BG.set(null); Layers.set(null); Layers.applyStyle(null, null); if (!K.preview) store(null); return null;
  }
  const v = varsOf(sk, mode); for (const k of VAR_KEYS) d.style.setProperty(k, v[k]);
  d.dataset.skin = sk.id; if (sk.fx) d.dataset.fx = sk.fx; else delete d.dataset.fx;
  const anim = !!(sk.scene || sk.image || (sk.layers && sk.layers.length)); d.toggleAttribute('data-anim', anim);
  Layers.set(sk.layers || null, { reduced: !!reduced }); Layers.applyStyle(sk.shape || null, sk.type || null);
  BG.set(sk.scene || sk.image ? { scene: sk.scene, image: sk.image, poster: sk.poster, blur: sk.blur, intensity: sk.intensity, mode: light ? 'day' : 'night', pal: sk[mode], reduced: !!reduced } : null);
  if (!K.preview) store(sk, anim);
  return sk[mode].bg;
}
// Copie locale pour index.html (application avant le premier affichage).
function store(sk, anim) {
  try {
    if (!sk) localStorage.removeItem('qcm-skin');
    else localStorage.setItem('qcm-skin', JSON.stringify({ id: sk.id, anim, fx: sk.fx || '', vars: { dark: varsOf(sk, 'dark'), light: varsOf(sk, 'light') } }));
  } catch (e) { /* stockage local indisponible : sans conséquence */ }
}
// Après chargement ou import : un thème qui n'est plus possédé (ou supprimé) revient à Classique.
export function validate() { const s = C.S.prefs.skin; if (s && T.isMarketId(s) && K.purchases.some(p => p.id === s) && !resolve(s)) return; /* données à récupérer auprès du groupe */ if (s && s !== 'classic' && !resolve(s)) C.setPref('skin', 'classic'); }
export const isClassic = () => { const s = C.S.prefs.skin; return !s || s === 'classic' || !resolve(s); };

/* ---------- aperçu ---------- */
function banner(html) {
  let b = document.getElementById('pvbar');
  if (!html) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'pvbar'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
  b.innerHTML = html; return b;
}
export function startPreview(id) {
  const t = T.byId(id); if (!t || !t.dark) return;
  endPreview(false); K.preview = { id }; K.pvEnd = Date.now() + PREVIEW_S * 1000; C.applyPrefs();
  const draw = () => {
    const left = Math.max(0, Math.ceil((K.pvEnd - Date.now()) / 1000));
    if (!left) return endPreview();
    const b = banner(`<span class="pv-t">${C.ic('eye', { size: 20 })}<span>Aperçu : <b>${C.esc(t.name)}</b></span><span class="num pv-s">${left} s</span></span>
      <span class="pv-a">${owns(id) ? `<button type="button" class="btn pri" data-pv="use">Utiliser</button>` : `<button type="button" class="btn pri" data-pv="buy">${C.ic('coin', { size: 18 })}<span class="num">${t.price}</span></button>`}<button type="button" class="btn" data-pv="end">Annuler</button></span>`);
    b.onclick = e => { const a = e.target.closest('[data-pv]'); if (!a) return; if (a.dataset.pv === 'end') endPreview(); else if (a.dataset.pv === 'use') { endPreview(false); useSkin(id); } else purchase(id, true); };
  };
  draw(); K.pvTimer = setInterval(draw, 500);
}
export function endPreview(reapply = true) {
  clearInterval(K.pvTimer); K.pvTimer = 0;
  const was = !!K.preview; K.preview = null; banner(null);
  if (was && reapply) { C.applyPrefs(); if (C.currentRoute() === 'shop' && document.getElementById('shop')) renderShop(); }
}
// Aperçu interrompu : début d'une question ou d'un examen, app en arrière-plan, sortie de l'éditeur.
export function onRoute(view) {
  if (view === 'q') endPreview();
  if (K.editing && view !== 'shop') { K.editing = null; endPreview(); }
  BG.setDim(view === 'q'); Layers.setDim(view === 'q');
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden && K.preview && !K.editing) endPreview(); });

/* ---------- achat et thème actif ---------- */
export async function useSkin(id) {
  if (id !== 'classic' && !resolve(id)) return C.toast('Ce thème n\'est pas encore débloqué.');
  await C.setPref('skin', id); C.toast(id === 'classic' ? 'Thème Classique' : `Thème « ${nameOf(id)} » appliqué`);
  if (C.currentRoute() === 'shop' && document.getElementById('shop')) renderShop();
}
const nameOf = id => (id.startsWith('c-') ? (K.custom.find(c => c.id === id) || {}).name : T.isMarketId(id) ? ((K.marketMeta || []).find(c => c.id === id) || {}).name : (T.byId(id) || {}).name) || 'Thème';
export const buyItem = id => purchase(id);
export const freezesBought = () => K.purchases.filter(p => T.isFreezeId(p.id)).length;
// Gel de série : achat avec des pièces (au plus FREEZE_MAX en réserve, vérifié par l'appelant). Renvoie true si acheté.
export async function buyFreeze() {
  if (K.busy) return false; K.busy = true;
  try {
    const id = 'freeze-' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36).padStart(2, '0'), w = wallet(), r = T.canBuy(id, { purchases: K.purchases, earned: w.earned, badges: w.badges });
    if (!r.ok) { C.toast(r.reason === 'coins' ? `Il te manque ${r.missing} pièce${r.missing > 1 ? 's' : ''}.` : 'Achat impossible.'); return false; }
    const next = T.buy(id, K.purchases);
    try { await C.DB.kvSet('purchases', next); } catch (e) { console.error(e); C.toast("Achat impossible : rien n'a été débité."); return false; }
    K.purchases = next; C.onPurchase && C.onPurchase(); return true;
  } finally { K.busy = false; }
}
// Objet offert (coffre) : ajouté aux achats pour 0 pièce, une seule fois.
export async function grantItem(id) {
  if (!T.byId(id) || T.owns(id, K.purchases)) return false;
  const next = [...K.purchases, { id, price: 0, ts: Date.now() }];
  try { await C.DB.kvSet('purchases', next); } catch (e) { console.error(e); return false; }
  K.purchases = next; C.onPurchase && C.onPurchase(); return true;
}
async function purchase(id, fromPreview = false) {
  if (K.busy) return false; K.busy = true;
  try {
    const w = wallet(), r = T.canBuy(id, { purchases: K.purchases, earned: w.earned, badges: w.badges });
    if (!r.ok) { C.toast(r.reason === 'coins' ? `Il te manque ${r.missing} pièce${r.missing > 1 ? 's' : ''}.` : r.reason === 'badge' ? 'Il faut d\'abord obtenir le badge demandé.' : r.reason === 'owned' ? 'Déjà débloqué.' : 'Achat impossible.'); return false; }
    const next = T.buy(id, K.purchases);
    try { await C.DB.kvSet('purchases', next); } catch (e) { console.error(e); C.toast('Achat impossible : rien n\'a été débité.'); return false; }
    K.purchases = next; C.onPurchase && C.onPurchase();
    const t = T.byId(id);
    if (id.startsWith('acc-')) { C.celebrate(`Accessoire : ${t.name}`, 'Doudou le porte tout de suite.', 'badge'); return true; }
    C.celebrate(`Débloqué : ${t.name}`, id === 'editor' ? 'Crée ton premier thème dans la boutique.' : 'Appliqué tout de suite. À changer dans Réglages → Apparence.', 'badge');
    if (fromPreview) endPreview(false);
    if (id !== 'editor') await C.setPref('skin', id); else C.applyPrefs();
    if (C.currentRoute() === 'shop' && document.getElementById('shop')) renderShop();
    return true;
  } finally { K.busy = false; }
}

/* ---------- code personnel ---------- */
const WAIT_KEY = 'qcm-code-wait';
async function tryCode(input) {
  let w = { n: 0, until: 0 }; try { w = JSON.parse(localStorage.getItem(WAIT_KEY) || '{"n":0,"until":0}'); } catch (e) { /* ignoré */ }
  if (Date.now() < w.until) return C.toast(`Réessaie dans ${Math.ceil((w.until - Date.now()) / 1000)} s.`);
  let ok = false;
  try { ok = await T.checkCode(input); } catch (e) { return C.toast('Code indisponible sur cette connexion (il faut l\'adresse https de l\'app).'); }
  if (!ok) {
    w.n++; if (w.n >= 5) { w = { n: 0, until: Date.now() + 30000 }; }
    try { localStorage.setItem(WAIT_KEY, JSON.stringify(w)); } catch (e) { /* ignoré */ }
    return C.toast('Code invalide.');
  }
  try { localStorage.removeItem(WAIT_KEY); } catch (e) { /* ignoré */ }
  K.unlockAll = true; await C.DB.kvSet('unlockAll', true);
  C.celebrate('Code accepté', 'Tous les thèmes sont débloqués sur cet appareil.', 'level'); C.applyPrefs();
  return true;
}
async function disableCode() {
  K.unlockAll = false; await C.DB.kvDel('unlockAll'); validate(); C.applyPrefs(); C.toast('Code désactivé : la boutique revient à la normale.');
}

/* ---------- miniatures ---------- */
const mode = () => (C.isLight() ? 'light' : 'dark');
function thumbHTML(t, m) {
  if (t.id === 'classic') return `<div class="th-mock" style="--b:${m === 'light' ? '#F6F7F9' : '#0D0F12'};--s:${m === 'light' ? '#FFFFFF' : '#14171C'};--a:${m === 'light' ? '#08678C' : '#6FD3FF'};--t:${m === 'light' ? '#14171C' : '#E7E9ED'}"><i></i><b></b><u></u></div>`;
  if (t.id === 'editor') return `<div class="th-mock th-ed">${C.ic('palette', { size: 40 })}</div>`;
  const p = t[m];
  return `<div class="th-mock" style="--b:${p.bg};--s:${p.s1};--a:${p.acc};--t:${p.tx}">${t.scene ? `<canvas data-scene="${t.scene}" data-id="${t.id}"></canvas>` : ''}<i></i><b></b><u></u></div>`;
}
function drawThumbs(root) {
  const m = mode();
  root.querySelectorAll('canvas[data-scene]').forEach(cv => { const t = T.byId(cv.dataset.id); BG.thumb(cv, cv.dataset.scene, m === 'light' ? 'day' : 'night', t ? t[m] : null); });
}

/* ---------- écran Boutique (menu Boutique) ---------- */
const FILTERS = [['all', 'Tous'], ['static', 'Non animés'], ['anim', 'Animés'], ['legend', 'Légendaires']];
const TIER_CLS = { common: 'c', rare: 'r', epic: 'e', legend: 'l', classic: 'k' };
export function view(box) { box.innerHTML = '<div id="shop"></div>'; renderShop(); }
function renderShop() {
  const box = document.getElementById('shop'); if (!box) return;
  if (K.editing) return renderEditor(box);
  const grp = Market.enabled(), tabs = grp ? C.seg('shtab', [['themes', 'Thèmes'], ['group', 'Groupe']], K.tab || 'themes', '', 'Boutique') : '', bindTabs = b => { const t = b.querySelector('#shtab'); if (t) C.bindSeg(t, v => { K.tab = v; renderShop(); }); };
  if (grp && K.tab === 'group') { MarketUI.render(box, { tabs, bindTabs }); return; }
  const { esc, ic } = C, w = wallet(), m = mode(), cur = C.S.prefs.skin || 'classic', pv = K.preview && K.preview.id;
  const list = T.THEMES.filter(t => K.filter === 'all' || (K.filter === 'static' && !t.scene) || (K.filter === 'anim' && t.scene) || (K.filter === 'legend' && t.tier === 'legend'));
  const badgeName = id => (w.badges.find(b => b.id === id) || {}).name || id;
  const card = t => {
    const own = owns(t.id), active = (cur === t.id && !K.preview) || (t.id === 'classic' && isClassic() && !K.preview), r = own ? null : T.canBuy(t.id, { purchases: K.purchases, earned: w.earned, badges: w.badges });
    const need = t.badge && !own && r && r.reason === 'badge';
    let act = '';
    if (t.id === 'editor') act = own ? `<button type="button" class="btn pri" data-new>${ic('plus', { size: 18 })}Créer un thème</button>` : `<button type="button" class="btn pri" data-buy="editor" ${r.ok ? '' : 'disabled'}>${ic('coin', { size: 18 })}<span class="num">${t.price}</span></button>`;
    else if (active) act = '<span class="tag on">Actif</span>';
    else if (own) act = `<button type="button" class="btn pri" data-use="${t.id}">Utiliser</button>`;
    else act = `<button type="button" class="btn pri" data-buy="${t.id}" ${r.ok ? '' : 'disabled'}>${ic('coin', { size: 18 })}<span class="num">${t.price}</span></button>`;
    const pvb = t.dark && !active ? `<button type="button" class="btn ico" data-pv="${t.id}" aria-label="Aperçu de ${esc(t.name)}" title="Aperçu 15 s">${ic('eye', { size: 20 })}</button>` : '';
    const hint = need ? `${ic('lock', { size: 15 })} Badge « ${esc(badgeName(t.badge))} » requis` : !own && r && r.reason === 'coins' ? `Encore ${r.missing} pièce${r.missing > 1 ? 's' : ''}` : '';
    return `<article class="thc ${active ? 'act' : ''} ${pv === t.id ? 'pv' : ''}" data-t="${t.id}">${thumbHTML(t, m)}
      <div class="thb"><div class="thh"><b>${esc(t.name)}</b><span class="tier ${TIER_CLS[t.tier] || ''}">${t.id === 'editor' ? 'Outil' : T.TIERS[t.tier]}${t.scene ? ' · animé' : ''}</span></div>
      <p>${esc(t.desc)}</p>${hint ? `<small class="hint">${hint}</small>` : ''}
      <div class="tha">${act}${pvb}</div></div></article>`;
  };
  const showEditor = K.filter === 'all' || K.filter === 'static';
  box.innerHTML = `<section class="grp"><div class="pad2 wallet">
      <span class="coinbig">${ic('coin', { size: 34, w: 2 })}</span><div class="grow"><b class="num">${w.balance.toLocaleString('fr-FR')} pièce${w.balance > 1 ? 's' : ''}</b>
      <small class="num">${w.earned.toLocaleString('fr-FR')} gagnées · ${w.spent.toLocaleString('fr-FR')} dépensées${K.unlockAll ? ' · <b class="acc">tout débloqué sur cet appareil</b>' : ''}</small></div></div>
      <details class="note2 coins-why"><summary>D'où viennent mes pièces ?</summary>
        <div class="tbl st"><div class="tr"><span>Réponses (1 pièce pour 10 XP)</span><span class="r num">${w.parts.answers}</span></div><div class="tr"><span>Badges</span><span class="r num">${w.parts.badges}</span></div>
        <div class="tr"><span>Séries de jours (3, 7, 30)</span><span class="r num">${w.parts.streak}</span></div><div class="tr"><span>Examens blancs et courses</span><span class="r num">${w.parts.exams}</span></div>
        <div class="tr"><span>Maîtrise des chapitres (Bronze, Argent, Or)</span><span class="r num">${w.parts.mastery}</span></div><div class="tr"><span>Quêtes réussies</span><span class="r num">${w.parts.quests || 0}</span></div></div>
        <p class="mut">Les pièces se recalculent à partir de ta progression. Un thème acheté reste à toi, même si tu supprimes des sessions plus tard (le solde ne descend jamais sous 0).</p></details></section>
    <div class="sech"><h2>Thèmes</h2>${C.seg('shf', FILTERS, K.filter, '', 'Filtre')}</div>
    <div class="shopgrid">${list.map(card).join('')}${showEditor ? card({ ...T.EDITOR, tier: 'tool' }) : ''}</div>
    ${owns('editor') ? `<div class="sech"><h2>Mes thèmes</h2><button type="button" class="btn" data-new>${ic('plus', { size: 18 })}Créer</button></div>
      <div class="shopgrid">${K.custom.map(c => { const d = T.derive(c.bg, c.acc), p = d[m], act = cur === c.id && !K.preview;
        return `<article class="thc ${act ? 'act' : ''}"><div class="th-mock" style="--b:${p.bg};--s:${p.s1};--a:${p.acc};--t:${p.tx}${c.image ? `;background-image:url('${c.image}');background-size:cover` : ''}">${c.scene && !c.image ? `<canvas data-scene="${c.scene}"></canvas>` : ''}<i></i><b></b><u></u></div>
          <div class="thb"><div class="thh"><b>${esc(c.name)}</b><span class="tier k">Perso</span></div>
          <div class="tha">${act ? '<span class="tag on">Actif</span>' : `<button type="button" class="btn pri" data-use="${c.id}">Utiliser</button>`}<button type="button" class="btn" data-edit="${c.id}">Modifier</button></div></div></article>`; }).join('') || '<p class="mut">Aucun thème perso pour l\'instant.</p>'}</div>` : ''}`;
  C.bindSeg(document.getElementById('shf'), f => { K.filter = f; renderShop(); });
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.buy) purchase(b.dataset.buy);
    else if (b.dataset.use) { endPreview(false); useSkin(b.dataset.use); }
    else if (b.dataset.pv) startPreview(b.dataset.pv);
    else if (b.hasAttribute('data-new')) openEditor(null);
    else if (b.dataset.edit) openEditor(b.dataset.edit);
  };
  if (grp) { box.insertAdjacentHTML('afterbegin', `<div class="sthead" style="margin-bottom:12px">${tabs}</div>`); bindTabs(box); }
  drawThumbs(box);
}

/* ---------- éditeur de thèmes perso ---------- */
const newId = () => 'c-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
function openEditor(id) {
  if (!owns('editor')) return;
  endPreview(false);
  const base = id ? K.custom.find(c => c.id === id) : null;
  K.editing = { ...(base || { id: newId(), name: 'Mon thème', bg: '#1A1030', acc: '#FF8FC8', scene: null, intensity: 70, image: null, blur: 0 }), isNew: !base, pixel: false };
  K.preview = { custom: K.editing }; C.applyPrefs(); renderShop();
}
function closeEditor() { Studio.stopPlay(); Studio.resetState(); K.editing = null; endPreview(); renderShop(); }
const asDataURL = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
// Couleurs d'une image réduite à 48 × 48 (pour proposer des palettes).
function samplePixels(src, w0, h0) {
  const c = document.createElement('canvas'), k = 48 / Math.max(w0, h0); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data, out = []; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) out.push([d[i], d[i + 1], d[i + 2]]); return out;
}
async function readImage(file, pixel, cap = 1.4e6) {
  // GIF (ou WebP) animé : gardé tel quel s'il fait moins de 4 Mo, avec une image fixe pour « animations réduites »
  if (/^image\/(gif|webp)$/.test(file.type) && file.size <= 4e6 && !pixel) {
    const url = await asDataURL(file), im = new Image(); im.src = url; await im.decode();
    const c = document.createElement('canvas'), k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight)); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    let q = 0.8, poster = c.toDataURL('image/jpeg', q); while (poster.length > 6e5 && q > 0.3) { q -= 0.15; poster = c.toDataURL('image/jpeg', q); }
    if (file.type === 'image/gif' || url.length < 6e6) return { image: url, poster, pixels: samplePixels(im, im.naturalWidth, im.naturalHeight), animated: true };
  }
  return readStill(file, pixel, cap);
}
async function readStill(file, pixel, cap = 1.4e6) {
  // On décode d'abord avec un élément <img> : il applique l'orientation EXIF des photos d'iPad (portrait / paysage) sur tous les navigateurs,
  // ce qui n'est pas garanti avec createImageBitmap sur Safari. createImageBitmap ne sert que de secours.
  let bmp, w0, h0; const objUrl = URL.createObjectURL(file);
  try { const im = new Image(); im.src = objUrl; await im.decode(); bmp = im; w0 = im.naturalWidth; h0 = im.naturalHeight; }
  catch (e) { bmp = await createImageBitmap(file); w0 = bmp.width; h0 = bmp.height; }
  finally { URL.revokeObjectURL(objUrl); }
  if (!w0 || !h0) throw new Error('image vide');
  const fit = (max) => { const k = Math.min(1, max / Math.max(w0, h0)); return [Math.max(1, Math.round(w0 * k)), Math.max(1, Math.round(h0 * k))]; };
  const out = document.createElement('canvas');
  if (pixel) {
    const [sw, sh] = fit(180), small = document.createElement('canvas'); small.width = sw; small.height = sh; small.getContext('2d').drawImage(bmp, 0, 0, sw, sh);
    const [w, h] = fit(1440); out.width = w; out.height = h; const g = out.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, w, h);
  } else { const [w, h] = fit(1600); out.width = w; out.height = h; out.getContext('2d').drawImage(bmp, 0, 0, w, h); }
  let q = 0.85, url = out.toDataURL('image/jpeg', q);
  while (url.length > cap && q > 0.3) { q -= 0.1; url = out.toDataURL('image/jpeg', q); }
  while (url.length > cap && out.width > 480) { const k = 0.8, c2 = document.createElement('canvas'); c2.width = Math.round(out.width * k); c2.height = Math.round(out.height * k); c2.getContext('2d').drawImage(out, 0, 0, c2.width, c2.height); out.width = c2.width; out.height = c2.height; out.getContext('2d').drawImage(c2, 0, 0); url = out.toDataURL('image/jpeg', 0.7); }
  if (url.length > 2.1e6) throw new Error('image trop lourde');
  return { image: url, poster: null, pixels: samplePixels(out, out.width, out.height), animated: false };
}
function renderBase(box, top) {
  const { esc, ic } = C, e = K.editing, d = T.derive(e.bg, e.acc);
  const scenes = T.SCENES.filter(s => owns(s.from));
  box.innerHTML = `<section class="grp"><div class="ghead"><span>${e.isNew ? 'Nouveau thème' : 'Modifier le thème'}</span><span>aperçu en direct</span></div>
    <div class="setrow"><label class="lb" for="ce-n">Nom</label><input id="ce-n" type="text" maxlength="40" value="${esc(e.name)}"></div>
    <div class="setrow"><span class="lb">Couleurs</span><p class="desc">Le fond et l'accent. La version claire et la version sombre sont calculées pour rester lisibles.</p>
      <div class="cpick"><label><input id="ce-bg" type="color" value="${esc(e.bg)}"><span>Fond</span></label><label><input id="ce-acc" type="color" value="${esc(e.acc)}"><span>Accent</span></label></div>
      ${d.fixed ? `<p class="alert">L'accent a été ajusté pour que le texte reste lisible.</p>` : ''}
      ${e.suggest && e.suggest.length ? `<p class="lb2" style="margin-top:14px">Palettes assorties à ton image</p><div class="sugs">${e.suggest.map((p, i) => `<button type="button" class="sug ${p.bg === e.bg && p.acc === e.acc ? 'on' : ''}" data-sug="${i}" style="--b:${p.bg};--a:${p.acc}" aria-label="Palette ${i + 1}"><i></i><u></u></button>`).join('')}</div>` : ''}</div>
    <div class="setrow"><label class="lb" for="ce-sc">Animation</label><p class="desc">${scenes.length ? 'Les animations des thèmes que tu possèdes.' : 'Débloque un thème animé pour pouvoir utiliser son animation ici.'}</p>
      <select id="ce-sc" ${e.image ? 'disabled' : ''}><option value="">Aucune</option>${scenes.map(s => `<option value="${s.scene}" ${e.scene === s.scene ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
    <div class="setrow"><span class="lb">Fond perso (ton image)</span><p class="desc">Une photo ou un GIF animé (4 Mo au plus) de ton iPad ou de ton Mac. Il reste sur tes appareils (sauvegardes complètes, synchro chiffrée). Les photos sont réduites automatiquement ; un GIF garde son animation, et une image fixe le remplace en « animations réduites ».</p>
      <div class="row" style="gap:10px;flex-wrap:wrap"><button type="button" class="btn" id="ce-img">${ic('upload', { size: 18 })}${e.image ? 'Changer d\'image' : 'Choisir une image'}</button>${e.image ? '<button type="button" class="btn" id="ce-noimg">Retirer</button>' : ''}
      <label class="chk"><input type="checkbox" id="ce-px" ${e.pixel ? 'checked' : ''}> Pixeliser</label></div><input id="ce-file" type="file" accept="image/*,image/gif" hidden>
      ${e.image ? `<label class="lb2" for="ce-bl">Flou : <span class="num">${e.blur}</span></label><input id="ce-bl" type="range" min="0" max="20" value="${e.blur}">` : ''}</div>
    <div class="setrow"><label class="lb" for="ce-in">Intensité du fond : <span class="num">${e.intensity} %</span></label><p class="desc">Plus bas, le fond est plus discret derrière les questions.</p><input id="ce-in" type="range" min="10" max="100" step="5" value="${e.intensity}"></div></section>`;
  const $ = s => box.querySelector(s), live = () => { K.preview = { custom: e }; C.applyPrefs(); };
  $('#ce-n').oninput = ev => { e.name = ev.target.value; };
  $('#ce-bg').oninput = ev => { e.bg = ev.target.value.toUpperCase(); live(); };
  $('#ce-acc').oninput = ev => { e.acc = ev.target.value.toUpperCase(); live(); };
  $('#ce-bg').onchange = $('#ce-acc').onchange = () => top();
  $('#ce-sc').onchange = ev => { e.scene = ev.target.value || null; live(); };
  $('#ce-in').oninput = ev => { e.intensity = +ev.target.value; ev.target.previousElementSibling.previousElementSibling.querySelector('span').textContent = e.intensity + ' %'; live(); };
  const bl = $('#ce-bl'); if (bl) bl.oninput = ev => { e.blur = +ev.target.value; bl.previousElementSibling.querySelector('span').textContent = e.blur; live(); };
  $('#ce-px').onchange = ev => { e.pixel = ev.target.checked; };
  $('#ce-img').onclick = () => $('#ce-file').click();
  $('#ce-file').onchange = async ev => {
    const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
    try { const r = await readImage(f, e.pixel); e.image = r.image; e.poster = r.poster; e.scene = null; e.suggest = T.suggestPalettes(r.pixels); live(); top(); C.toast(r.animated ? 'GIF animé ajouté : choisis une palette assortie' : 'Image ajoutée : choisis une palette assortie'); }
    catch (err) { console.error(err); C.toast('Image illisible ou trop lourde.'); }
  };
  const noimg = $('#ce-noimg'); if (noimg) noimg.onclick = () => { e.image = null; e.poster = null; e.suggest = null; live(); top(); };
  box.querySelectorAll('[data-sug]').forEach(b => b.onclick = () => { const p = e.suggest[+b.dataset.sug]; e.bg = p.bg; e.acc = p.acc; live(); top(); });
}

/* ---------- Studio : images de couche, import de pixel art, fichier de thème ---------- */
async function pickLayerImage(e, idx, hooks) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*,image/gif'; inp.onchange = async () => {
    const f = inp.files[0]; if (!f) { if (e.layers && e.layers[idx] && e.layers[idx].t === 'img' && !e.layers[idx].src) { e.layers.splice(idx, 1); if (!e.layers.length) e.layers = null; hooks.goto('layers'); } return; }
    try {
      const r = await readImage(f, false, 8e5); if (!e.layers || !e.layers[idx]) return;
      e.layers[idx].src = r.image; if (r.image.length > 8e5) C.toast('Image lourde : utilisable pour toi, mais trop volumineuse pour la vente (800 Ko au plus).');
      hooks.live(); hooks.goto('layers');
    } catch (err) { console.error(err); C.toast('Image illisible ou trop lourde.'); }
  }; inp.click();
}
function importPixel(e, idx, hooks) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*,image/gif'; inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    try { const r = await Studio.readImages(f); Studio.importDialog(r, L => Studio.applyImported(e, idx, L, hooks)); } catch (err) { console.error(err); C.toast('Image ou GIF illisible.'); }
  }; inp.click();
}
function exportTheme(theme) {
  const blob = new Blob([JSON.stringify({ kind: 'qcm-theme', v: 2, theme: { ...theme, id: undefined } })], { type: 'application/json' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'theme-' + String(theme.name || 'perso').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30) + '.qcmtheme.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function importTheme(e, hooks) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json'; inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    try {
      const doc = JSON.parse(await f.text()); if (!doc || doc.kind !== 'qcm-theme' || !doc.theme) throw new Error('format');
      const c = T.cleanCustom({ ...doc.theme, id: e.id, updatedTs: Date.now() }); if (!c) throw new Error('thème invalide');
      Object.keys(e).forEach(k => { if (!['id', 'isNew', '_tab'].includes(k)) delete e[k]; }); Object.assign(e, c, { _tab: 'price' }); hooks.live(); hooks.goto('price'); C.toast('Thème importé');
    } catch (err) { console.error(err); C.toast('Fichier de thème invalide.'); }
  }; inp.click();
}

function renderEditor(box) {
  const { esc, ic } = C, e = K.editing, tab = e._tab || 'base', top = () => renderEditor(box);
  box.innerHTML = `<section class="grp"><div class="ghead"><span>${e.isNew ? 'Nouveau thème' : 'Modifier le thème'}</span><span>aperçu en direct</span></div>
    <div class="setrow"><label class="lb" for="ce-n">Nom</label><input id="ce-n" type="text" maxlength="40" value="${esc(e.name)}"></div>
    <div class="setrow" style="padding-top:0"><div class="edtabs">${Studio.TABS.map(([k, l]) => `<button type="button" class="chip2 ${k === tab ? 'on' : ''}" data-edtab="${k}" aria-pressed="${k === tab}">${l}</button>`).join('')}</div></div></section>
    <div id="ed-pane"></div>
    <section class="grp"><div class="setrow edacts"><button type="button" class="btn pri big" id="ce-save">Enregistrer et utiliser</button><button type="button" class="btn big" id="ce-cancel">Annuler</button>${e.isNew ? '' : '<button type="button" class="btn ko big" id="ce-del">Supprimer ce thème</button>'}</div></section>`;
  const $ = s => box.querySelector(s), pane = $('#ed-pane');
  $('#ce-n').oninput = ev => { e.name = ev.target.value; };
  box.querySelectorAll('[data-edtab]').forEach(b => b.onclick = () => { e._tab = b.dataset.edtab; top(); });
  const live = () => { K.preview = { custom: K.editing }; C.applyPrefs(); };
  const hooks = { live, goto: t => { e._tab = t; top(); }, pickImage: idx => pickLayerImage(e, idx, hooks), importPixel: idx => importPixel(e, idx, hooks), exportTheme: exportTheme, importTheme: () => importTheme(e, hooks) };
  if (tab === 'base') renderBase(pane, top); else Studio.renderTab(pane, e, tab, hooks);
  $('#ce-cancel').onclick = closeEditor;
  let armed = false;
  const del = $('#ce-del'); if (del) del.onclick = async () => {
    if (!armed) { armed = true; del.textContent = 'Appuie encore pour supprimer'; return; }
    const next = K.custom.filter(c => c.id !== e.id);
    try { await C.DB.kvSet('customThemes', next); } catch (err) { console.error(err); return C.toast('Suppression impossible.'); }
    K.custom = next; if (C.S.prefs.skin === e.id) await C.setPref('skin', 'classic'); closeEditor(); C.toast('Thème supprimé');
  };
  $('#ce-save').onclick = async () => {
    const c = T.cleanCustom({ ...Studio.strip(e), name: e.name.trim() || 'Mon thème', updatedTs: Date.now() }); if (!c) return C.toast('Thème invalide (image trop lourde ?).');
    const next = T.mergeCustom(K.custom.filter(x => x.id !== c.id), [c]);
    try { await C.DB.kvSet('customThemes', next); } catch (err) { console.error(err); return C.toast('Enregistrement impossible (stockage plein ?).'); }
    K.custom = next; K.editing = null; K.preview = null; await C.setPref('skin', c.id); C.toast(`Thème « ${c.name} » enregistré`); renderShop();
  };
}

/* ---------- Réglages → Apparence ---------- */
export function settingsHTML() {
  const { esc, ic } = C, cur = isClassic() ? 'classic' : C.S.prefs.skin, m = mode();
  const mine = [...T.THEMES.filter(t => owns(t.id)), ...(owns('editor') ? K.custom.map(c => ({ id: c.id, name: c.name, custom: c })) : [])];
  const sw = t => { const p = t.custom ? T.derive(t.custom.bg, t.custom.acc)[m] : t[m]; return p ? `--b:${p.bg};--a:${p.acc}` : `--b:${m === 'light' ? '#F6F7F9' : '#0D0F12'};--a:${m === 'light' ? '#08678C' : '#6FD3FF'}`; };
  return `<div class="setrow"><span class="lb">Thème</span><p class="desc">Tes thèmes débloqués. D'autres t'attendent dans la boutique, à acheter avec les pièces gagnées en révisant.</p>
      <div class="skins" role="radiogroup" aria-label="Thème">${mine.map(t => `<button type="button" class="skn brk" role="radio" aria-checked="${cur === t.id}" data-skin="${esc(t.id)}" style="${sw(t)}"><i></i><span>${esc(t.name)}</span></button>`).join('')}</div>
      <button type="button" class="btn block big" id="goshop" style="margin-top:12px">${ic('coin')}Boutique de thèmes<span class="grow"></span><span class="num mut">${wallet().balance} pièces</span></button></div>`;
}
export function codeHTML() {
  const { ic } = C;
  return `<div class="setrow"><label class="lb" for="ucode">Code</label>${K.unlockAll
    ? `<p class="desc">Tous les thèmes de la boutique sont débloqués sur cet appareil. Tes pièces et tes achats ne changent pas.</p><button type="button" class="btn block big" id="ucode-off">Désactiver le code</button>`
    : `<p class="desc">Un code donne accès à des thèmes sur cet appareil.</p><div class="row" style="gap:10px"><input id="ucode" type="password" autocomplete="off" autocapitalize="characters" spellcheck="false" class="grow" placeholder="Code"><button type="button" class="btn" id="ucode-go">${ic('check', { size: 18 })}Valider</button></div>`}</div>`;
}
export function bindSettings(root, rerender) {
  const box = root.querySelector('.skins');
  if (box) {
    box.addEventListener('click', e => { const b = e.target.closest('.skn'); if (!b) return; box.querySelectorAll('.skn').forEach(x => x.setAttribute('aria-checked', String(x === b))); useSkin(b.dataset.skin).then(rerender); });
    box.addEventListener('keydown', e => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; const bs = [...box.querySelectorAll('.skn')], i = bs.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); bs[(i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length].focus(); });
  }
  const gs = root.querySelector('#goshop'); if (gs) gs.onclick = () => C.go('shop');
  const inp = root.querySelector('#ucode'), go = root.querySelector('#ucode-go');
  if (inp && go) { const run = async () => { const v = inp.value; inp.value = ''; if (v.trim() && await tryCode(v) === true) rerender(); }; go.onclick = run; inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); run(); } }; }
  const offb = root.querySelector('#ucode-off'); if (offb) offb.onclick = async () => { await disableCode(); rerender(); };
}

/* ---------- palette de commandes ---------- */
export function commands() {
  const c = [{ label: 'Ouvrir la boutique de thèmes', icon: 'coin', words: 'theme pieces acheter debloquer magasin', run: () => C.go('shop') }];
  c.push({ label: 'Entrer un code', icon: 'lock', words: 'code debloquer', run: () => { C.go('settings/avance'); setTimeout(() => { const i = document.getElementById('ucode'); if (i) i.focus(); }, 60); } });
  for (const t of T.THEMES) if (owns(t.id)) c.push({ label: `Thème : ${t.name}`, icon: 'palette', words: 'apparence couleur fond', run: () => useSkin(t.id) });
  if (owns('editor')) for (const k of K.custom) c.push({ label: `Thème : ${k.name}`, icon: 'palette', words: 'apparence perso', run: () => useSkin(k.id) });
  return c;
}
