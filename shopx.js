// Boutique, écrans du catalogue : Vedette (événement, capsules, boutique du jour, objet de la semaine), Doudou, Profil, Effets, Collection.
// Les thèmes gardent leur écran dans shop.js. Ce module ne stocke rien : il lit la possession et déclenche achats et équipements via les fonctions de shop.js (hooks).
import * as Cat from './catalog.js';
import * as G from './gacha.js';
import * as Ev from './events.js';
import * as Doudou from './doudou.js';
import * as FX from './fx.js';
import * as BG from './bgfx.js';
import * as T from './themes.js';

let H = null; // { C, owns, wallet, admin, buy(id, price), use(item), isOn(item), stage(), eventState(), chests(), restoreFx(), render() }
export const init = h => { H = h; };
const TC = { common: 'c', rare: 'r', epic: 'e', legend: 'l', mythic: 'm', classic: 'k' };
export const TABS = [['feat', 'Vedette'], ['themes', 'Thèmes'], ['doudou', 'Doudou'], ['profile', 'Profil'], ['fx', 'Effets'], ['coll', 'Collection']];
const tag = it => `<span class="tier ${TC[it.tier] || ''}">${Cat.RARITY_NAME[it.tier] || it.tier}</span>`;
const coin = (n, size = 16) => `${H.C.ic('coin', { size })}<span class="num">${n}</span>`;

/* ---------- aperçu d'un objet ---------- */
// Aperçu d'un objet (partagé avec l'écran du gacha). Thème : maquette aux couleurs du mode actuel, avec le dégradé de sa première couche.
export function preview(it) {
  const { esc } = H.C;
  if (it.kind === 'theme') { const t = T.byId(it.id), p = t && (H.C.isLight() ? t.light : t.dark); if (!p) return '<div class="itmv"></div>'; const g = (t.layers || []).find(l => l.t === 'grad'); return `<div class="itmv thv"><div class="th-mock" style="--b:${p.bg};--s:${p.s1};--a:${p.acc};--t:${p.tx}">${g ? `<span class="th-g" style="background:linear-gradient(${g.ang}deg,${g.c.join(',')})"></span>` : ''}<i></i><b></b><u></u></div></div>`; }
  if (it.kind === 'acc') return `<div class="itmv"><canvas class="accprev" width="40" height="40" data-acc="${it.id}" aria-label="${esc(it.name)}"></canvas></div>`;
  if (it.kind === 'frame') return `<div class="itmv"><span class="pfp ini frm-${it.id.slice(3)}" style="--s:64px;--c:var(--acc)">Aa</span></div>`;
  if (it.kind === 'title') return `<div class="itmv"><span class="ptitle big">${esc(it.name)}</span></div>`;
  if (it.kind === 'fx') return `<div class="itmv fxprev" style="--c1:${it.colors[0]};--c2:${it.colors[1] || it.colors[0]};--c3:${it.colors[2] || it.colors[0]}"><i></i><i></i><i></i><i></i><i></i></div>`;
  if (it.kind === 'sound') return `<div class="itmv">${H.C.ic('bell', { size: 36 })}</div>`;
  return `<div class="itmv"></div>`;
}
// Action : posséder (équiper / retirer), acheter, ou savoir comment l'obtenir.
function action(it, price) {
  const { ic } = H.C;
  if (H.owns(it.id)) { const on = H.isOn(it); return `<button type="button" class="btn ${on ? 'pri' : ''}" data-use="${it.id}" aria-pressed="${on}">${on ? 'Équipé' : 'Équiper'}</button>`; }
  if (it.src === 'event') return `<span class="tag">${ic('lock', { size: 14 })} Événement</span>`;
  if (it.src === 'gacha') return `<a class="btn" href="#/gacha">${ic('capsule', { size: 16 })}Gacha</a>`;
  const p = price ?? it.price, w = H.wallet(), can = H.admin() === 2 || w.balance >= p;
  return `<button type="button" class="btn pri" data-buy="${it.id}" data-price="${p}" ${can ? '' : 'disabled'}>${price != null && price < it.price ? `<s class="was num">${it.price}</s>` : ''}${coin(p)}</button>`;
}
function card(it, { price = null } = {}) {
  const { esc } = H.C, own = H.owns(it.id);
  const extra = it.kind === 'fx' || it.kind === 'sound' ? `<button type="button" class="btn ico" data-try="${it.id}" aria-label="${it.kind === 'fx' ? 'Essayer' : 'Écouter'} ${esc(it.name)}" title="${it.kind === 'fx' ? 'Essayer' : 'Écouter'}">${H.C.ic(it.kind === 'fx' ? 'sparkle' : 'bell', { size: 20 })}</button>` : '';
  return `<article class="thc itm ${TC[it.tier] || ''} ${own ? 'own' : ''}" data-t="${it.id}">${preview(it)}<div class="thb"><div class="thh"><b>${esc(it.name)}</b>${tag(it)}</div>
    <small class="mut">${esc(Cat.SERIES[it.series] || '')}${it.slot ? ' · ' + esc((Cat.SLOTS.find(s => s[0] === it.slot) || [0, ''])[1]) : ''}</small><div class="tha">${action(it, price)}${extra}</div></div></article>`;
}

/* ---------- Vedette ---------- */
function eventHTML(ev, st) {
  const { esc, ic } = H.C, done = st.steps.filter(s => s.claimed).length;
  const left = st.open ? `<span class="tag evleft">${st.left} jour${st.left > 1 ? 's' : ''} restant${st.left > 1 ? 's' : ''}</span>` : '<span class="tag">Terminé</span>';
  return `<section class="grp evt"><div class="evthead"><canvas class="evtcv" data-scene="xmas" aria-hidden="true"></canvas><div class="evttx"><h2>${esc(ev.name)} ${left}</h2><p class="mut">${esc(ev.blurb)}</p></div></div>
    <div class="pad2"><div class="evtsteps">${st.steps.map(s => `<div class="qrow ${s.claimed ? 'ok' : ''}"><span class="grow">${esc(s.title)}${s.reward.map(id => { const it = Cat.find(id); return it ? ` <small class="mut">→ ${esc(it.name)}</small>` : ''; }).join('')}</span><span class="num mut">${s.claimed ? ic('check', { size: 16 }) : `${s.v}/${s.goal}`}</span><div class="pb"><i style="--p:${(s.v / s.goal).toFixed(3)}"></i></div></div>`).join('')}</div>
      <p style="margin:12px 0 0" class="${st.finaleClaimed ? 'okc' : 'mut'}">${st.finaleClaimed ? `${ic('check', { size: 16 })} Lot complet débloqué : thème, cadre, titre, effet et sons de Noël. Il reste à toi pour toujours (édition ${ev.edition}).` : `Les trois étapes réunies débloquent le thème <b>Noël kawaii</b> animé, un cadre, un titre, un effet et des sons de Noël. ${done}/3.`}</p>
      ${st.finaleClaimed ? `<div class="row" style="gap:10px;margin-top:10px"><button type="button" class="btn pri" data-use="th-noel">${H.isOn(Cat.find('th-noel')) ? 'Thème actif' : 'Utiliser le thème'}</button></div>` : ''}</div></section>`;
}
async function feat(box, h) {
  const { ic, esc } = H.C, now = Date.now(), deals = G.dailyDeals(now), f = G.featured(now), ms = G.msToMidnight(now), hh = Math.floor(ms / 36e5), mm = Math.floor(ms % 36e5 / 6e4);
  const free = G.freeReady(H.chests(), await H.answeredToday(), now), sh = G.shards(H.chests());
  let evh = ''; for (const ev of Ev.list()) { const st = await H.eventState(ev); if (st.open || st.steps.some(s => s.claimed)) evh += eventHTML(ev, st); }
  box.innerHTML = `<div class="sthead" style="margin-bottom:12px">${h.tabs}</div>${H.walletHTML()}${evh}
    <section class="grp"><div class="pad2 gachapromo"><span class="gpic">${ic('capsule', { size: 38 })}</span><div class="grow"><b>Capsules surprise</b><p class="mut" style="margin:2px 0 0">${G.COST[1]} pièces le tirage, ${G.COST[10]} les dix. Chances affichées, garanties, doublons changés en éclats${sh ? ` (tu as <b class="num">${sh}</b> éclats)` : ''}.</p>
      ${free.ok ? `<p class="okc" style="margin:4px 0 0">${ic('gift', { size: 15 })} Ton tirage gratuit du jour est prêt.</p>` : free.why === 'answers' ? `<p class="mut" style="margin:4px 0 0">Tirage gratuit du jour : encore ${free.missing} QCM à répondre.</p>` : ''}</div>
      <a class="btn pri big brk" href="#/gacha">${ic('capsule', { size: 20 })}Ouvrir</a></div></section>
    <div class="sech"><h2>Boutique du jour</h2><span class="mut num">Renouvelée dans ${hh} h ${String(mm).padStart(2, '0')}</span></div>
    <div class="shopgrid">${deals.map(d => card(Cat.find(d.id), { price: d.price })).join('')}</div>
    ${f ? `<div class="sech"><h2>Objet de la semaine</h2><span class="mut">Plus de chances dans les capsules, bannière « semaine »</span></div><div class="shopgrid">${card(f)}</div>` : ''}`;
  box.querySelectorAll('canvas[data-scene]').forEach(cv => BG.thumb(cv, cv.dataset.scene, H.C.isLight() ? 'day' : 'night', null, { cw: 16, ch: 9, w: 220 }));
}

/* ---------- listes par type ---------- */
const FILT = [['all', 'Tous'], ['own', 'Possédés'], ['buy', 'À acheter'], ['lock', 'Capsules et événements']];
const shown = (it, f) => f === 'all' || (f === 'own' ? H.owns(it.id) : f === 'buy' ? !H.owns(it.id) && it.src === 'shop' : !H.owns(it.id) && it.src !== 'shop');
const chips = f => `<div class="chips" role="group" aria-label="Filtre">${FILT.map(([k, l]) => `<button type="button" class="chip2 ${f === k ? 'on' : ''}" data-filt="${k}" aria-pressed="${f === k}">${l}</button>`).join('')}</div>`;
const sortItems = list => list.slice().sort((a, b) => (Cat.rankOf(a.tier) - Cat.rankOf(b.tier)) || ((a.price || 9e9) - (b.price || 9e9)));
function listTab(box, h, kinds, state, intro) {
  const f = state.f || 'all', { ic } = H.C;
  const sections = kinds.map(([kind, label, slot]) => { const items = sortItems(Cat.ITEMS.filter(x => x.kind === kind && (!slot || x.slot === slot) && shown(x, f))); return items.length ? `<div class="sech"><h2>${label}</h2><span class="mut num">${items.filter(x => H.owns(x.id)).length} / ${Cat.ITEMS.filter(x => x.kind === kind && (!slot || x.slot === slot)).length}</span></div><div class="shopgrid">${items.map(x => card(x)).join('')}</div>` : ''; }).join('');
  box.innerHTML = `<div class="sthead" style="margin-bottom:12px">${h.tabs}</div>${H.walletHTML()}${intro || ''}${chips(f)}${sections || '<p class="mut">Rien ici pour ce filtre.</p>'}`;
  box.querySelectorAll('[data-filt]').forEach(b => b.onclick = () => { state.f = b.dataset.filt; H.render(); });
}
const ST = { doudou: {}, profile: {}, fx: {} };
function doudou(box, h) { listTab(box, h, Cat.SLOTS.map(([s, l]) => ['acc', l, s]), ST.doudou, `<p class="mut">Survole ou touche un objet pour le voir sur Doudou. Équipe-le ici ou dans <a href="#/doudou">son espace</a>.</p>`); }
function profile(box, h) { listTab(box, h, [['frame', 'Cadres de photo'], ['title', 'Titres']], ST.profile, `<p class="mut">Ton cadre et ton titre s'affichent sur ton profil, et ceux de ton groupe les voient.</p>`); }
function fxTab(box, h) { listTab(box, h, [['fx', 'Effets de célébration'], ['sound', 'Packs de sons']], ST.fx, `<p class="mut">Touche l'icône pour essayer : l'effet joue tout de suite, sans rien acheter.</p>`); }

/* ---------- Collection : un album par série ---------- */
// have : fonction de possession (par défaut celle de l'écran, code compris ; le bonus de série utilise la possession réelle).
export const seriesStats = (have = id => H.owns(id)) => Object.keys(Cat.SERIES).map(id => { const items = Cat.bySeries(id), own = items.filter(x => have(x.id)); return { id, name: Cat.SERIES[id], total: items.length, own: own.length, items }; }).filter(s => s.total);
// Bonus de série : 200 pièces par série complète (recalculé depuis la possession : rien à stocker, rien à perdre).
export const SERIES_BONUS = 200;
function coll(box, h) {
  const { esc, ic } = H.C, ss = seriesStats(), all = Cat.ITEMS.length, own = Cat.ITEMS.filter(x => H.owns(x.id)).length;
  box.innerHTML = `<div class="sthead" style="margin-bottom:12px">${h.tabs}</div>${H.walletHTML()}
    <section class="grp"><div class="pad2"><b class="num">${own} / ${all}</b> objets · <span class="mut">${Math.round(own / all * 100)} % de la collection</span><div class="pb big" style="margin-top:8px"><i style="--p:${(own / all).toFixed(3)}"></i></div>
      <p class="mut" style="margin:10px 0 0">Complète une série pour gagner <b class="num">${SERIES_BONUS}</b> pièces.</p></div></section>
    ${ss.map(s => { const done = s.own === s.total; return `<details class="note2 album ${done ? 'done' : ''}"><summary><b>${esc(s.name)}</b> <span class="num mut">${s.own} / ${s.total}</span>${done ? ` <span class="tag gnew">${ic('check', { size: 14 })} +${SERIES_BONUS}</span>` : ''}<div class="pb"><i style="--p:${(s.own / s.total).toFixed(3)}"></i></div></summary>
      <div class="albumgrid">${sortItems(s.items).map(x => `<div class="alb ${TC[x.tier] || ''} ${H.owns(x.id) ? 'got' : ''}" title="${esc(x.name)}"><span class="num">${H.owns(x.id) ? '✓' : '?'}</span><small>${H.owns(x.id) || x.src === 'shop' ? esc(x.name) : x.src === 'event' ? 'Événement' : 'Capsules'}</small></div>`).join('')}</div></details>`; }).join('')}`;
}

/* ---------- affichage et clics ---------- */
export async function render(box, tab, h) {
  if (tab === 'feat') await feat(box, h); else if (tab === 'doudou') doudou(box, h); else if (tab === 'profile') profile(box, h); else if (tab === 'fx') fxTab(box, h); else coll(box, h);
  h.bindTabs(box);
  const stage = Math.max(2, H.stage());
  box.querySelectorAll('canvas[data-acc]').forEach(cv => { const a = Cat.find(cv.dataset.acc); if (a) Doudou.draw(cv.getContext('2d'), { stage, equip: { [a.slot]: a.id }, mood: 'happy', t: 1.2 }); });
  box.onclick = async e => {
    const buy = e.target.closest('[data-buy]'), use = e.target.closest('[data-use]'), tr = e.target.closest('[data-try]');
    if (buy && !buy.disabled) { buy.disabled = true; const ok = await H.buy(buy.dataset.buy, +buy.dataset.price); if (!ok) buy.disabled = false; else H.render(); }
    else if (use) { await H.use(Cat.find(use.dataset.use)); H.render(); }
    else if (tr) { const it = Cat.find(tr.dataset.try); if (it.kind === 'fx') { FX.setStyle(it.id); FX.burstFrom(tr, { n: 40 }); } else { FX.setPack(it.id); FX.chime('perfect'); setTimeout(() => FX.chime('level'), 450); } setTimeout(() => H.restoreFx(), 1400); }
  };
}
