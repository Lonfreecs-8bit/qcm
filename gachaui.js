// Écran Gacha (#/gacha) : machine à capsules, chances et garanties affichées, tirage gratuit du jour, échange d'éclats, historique.
// La logique (chances, garanties, résultat fixé à l'avance) est dans gacha.js ; ici seulement l'affichage et l'ordre des écritures :
// d'abord les pièces et les objets (shop.js), ensuite l'enregistrement du tirage : si l'app s'arrête entre les deux, le joueur n'y perd jamais.
import * as G from './gacha.js';
import * as Cat from './catalog.js';
import * as T from './themes.js';
import * as FX from './fx.js';
import * as Doudou from './doudou.js';

let C = null, Shop = null;
const K = { banner: 'standard', busy: false };
export const init = (ctx, shop) => { C = ctx; Shop = shop; };
const pct = x => (x * 100 < 1 ? (x * 100).toFixed(1) : String(Math.round(x * 1000) / 10)).replace('.', ',') + ' %';
const owned = () => new Set(Cat.ITEMS.filter(x => Shop.ownsReal(x.id)).map(x => x.id));
const chests = () => C.S.chests || [];

/* ---------- aperçu d'un objet tiré ---------- */
export function previewHTML(it) {
  const { esc, ic } = C;
  if (it.kind === 'acc') return `<canvas class="accprev gp" width="40" height="40" data-acc="${it.id}" aria-label="${esc(it.name)}"></canvas>`;
  if (it.kind === 'frame') return `<span class="pfp ini frm-${it.id.slice(3)}" style="--s:72px;--c:var(--acc)">Aa</span>`;
  if (it.kind === 'title') return `<span class="ptitle big">${esc(it.name)}</span>`;
  if (it.kind === 'theme') { const t = T.byId(it.id), p = (t && t.dark) || { bg: '#222', s1: '#333', acc: '#8cf', tx: '#fff' }, g = (t && t.layers || []).find(l => l.t === 'grad'); return `<div class="th-mock gpth" style="--b:${p.bg};--s:${p.s1};--a:${p.acc};--t:${p.tx}">${g ? `<span class="th-g" style="background:linear-gradient(${g.ang}deg,${g.c.join(',')})"></span>` : ''}<i></i><b></b><u></u></div>`; }
  if (it.kind === 'fx') return `<div class="fxprev gp" style="--c1:${it.colors[0]};--c2:${it.colors[1] || it.colors[0]};--c3:${it.colors[2] || it.colors[0]}"><i></i><i></i><i></i><i></i><i></i></div>`;
  return ic(it.kind === 'sound' ? 'bell' : 'sparkle', { size: 44 });
}
const drawAcc = root => root.querySelectorAll('canvas[data-acc]').forEach(cv => { const a = Cat.find(cv.dataset.acc); if (a) Doudou.draw(cv.getContext('2d'), { stage: Math.max(2, Doudou.stageOf(C.level().n)), equip: { [a.slot]: a.id }, mood: 'happy', t: 1.2 }); });

/* ---------- révélation ---------- */
function reveal(rec, fresh) {
  const { esc, ic } = C, old = document.getElementById('gachaov'); if (old) old.remove();
  const items = rec.res.map(id => Cat.find(id)), isNew = new Set(fresh), seen = new Set(), flags = items.map(it => { const n = isNew.has(it.id) && !seen.has(it.id); seen.add(it.id); return n; });
  const best = items.reduce((b, it) => (Cat.rankOf(it.tier) > Cat.rankOf(b.tier) ? it : b), items[0]), col = Cat.RARITY_COLOR[best.tier], reduced = C.reduced();
  const el = document.createElement('div'); el.id = 'gachaov'; el.className = 'gachaov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Ouverture des capsules');
  el.innerHTML = `<div class="gov-card"><div class="gov-machine shake" id="gov-m" style="--col:${col}"><span class="gov-cap"></span></div><h2 id="gov-t">Tirage en cours…</h2><div class="gov-grid ${items.length > 1 ? 'ten' : ''}" id="gov-g" aria-live="polite"></div>
    <div class="row" style="gap:10px;justify-content:center"><button type="button" class="btn" id="gov-skip" hidden>Tout révéler</button><button type="button" class="btn pri big" id="gov-ok" hidden>Super !</button></div></div>`;
  document.body.appendChild(el);
  el.tabIndex = -1; el.focus({ preventScroll: true }); // le focus quitte « Tirer » : Entrée ne relance pas un tirage payant derrière
  const $ = s => el.querySelector(s), grid = $('#gov-g'); let opened = 0;
  // Équiper tout de suite l'objet gagné (thème, accessoire du doudou, cadre, titre, effet, son). Un objet déjà équipé peut être retiré (retour au réglage par défaut).
  const EQ = ['theme', 'acc', 'frame', 'title', 'fx', 'sound'], canEq = it => EQ.includes(it.kind), eqOn = it => { try { return !!Shop.isEquipped(it); } catch (e) { return false; } };
  const eqBtn = (it, i) => { const on = eqOn(it); return `<button type="button" class="btn gov-eq${on ? ' pri' : ''}" data-eq="${i}" aria-pressed="${on}">${on ? 'Équipé' : 'Équiper'}</button>`; };
  const syncEq = () => grid.querySelectorAll('[data-eq]').forEach(b => { const on = eqOn(items[+b.dataset.eq]); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'Équipé' : 'Équiper'; b.classList.toggle('pri', on); b.disabled = false; });
  grid.addEventListener('click', async e => {
    const b = e.target.closest('[data-eq]'); if (!b || b.disabled) return; e.stopPropagation();
    const it = items[+b.dataset.eq], was = eqOn(it); b.disabled = true;
    try { await Shop.equipItem(it, true); } catch (err) { console.error(err); C.toast('Impossible d\'équiper pour le moment : réessaie depuis la Boutique.'); syncEq(); return; }
    syncEq();
    if (!was && eqOn(it)) { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); FX.chime('badge'); const slot = b.closest('.gov-it'); if (slot) FX.burstFrom(slot, { n: 14, colors: [Cat.RARITY_COLOR[it.tier], '#FFFFFF'] }); C.toast(`« ${it.name} » équipé`); }
    else if (was) C.toast(`« ${it.name} » retiré`);
  });
  const done = () => { $('#gov-t').textContent = items.length > 1 ? 'Tirage terminé' : (flags[0] ? 'Nouveau !' : 'Doublon'); $('#gov-skip').hidden = true; const ok = $('#gov-ok'); ok.hidden = false; ok.focus(); if (rec.dup) $('#gov-t').insertAdjacentHTML('afterend', `<p class="gov-dup num">${ic('sparkle', { size: 16 })} +${rec.dup} éclat${rec.dup > 1 ? 's' : ''} grâce aux doublons</p>`); };
  const open = i => {
    const slot0 = grid.children[i]; if (!slot0 || slot0.dataset.open) return; const slot = document.createElement('div'); slot0.replaceWith(slot); slot.dataset.open = '1'; const it = items[i], r = Cat.RARITY_COLOR[it.tier], hi = Cat.rankOf(it.tier) >= 3;
    slot.className = `gov-it ${it.tier} ${flags[i] ? 'new' : 'dup'} open`; slot.style.setProperty('--col', r);
    slot.innerHTML = `<div class="gov-pv">${previewHTML(it)}</div><b>${esc(it.name)}</b><small><span class="tier ${{ common: 'c', rare: 'r', epic: 'e', legend: 'l', mythic: 'm' }[it.tier]}">${Cat.RARITY_NAME[it.tier]}</span> ${flags[i] ? '<span class="tag gnew">NOUVEAU</span>' : `<span class="tag gnew dupt">+${Cat.SHARDS_GAIN[it.tier]} éclats</span>`}</small>${canEq(it) ? eqBtn(it, i) : ''}`;
    drawAcc(slot); FX.burstFrom(slot, { n: hi ? 50 : 18, colors: [r, '#FFFFFF'] }); FX.chime(Cat.rankOf(it.tier) >= 3 ? 'level' : Cat.rankOf(it.tier) >= 2 ? 'badge' : 'perfect'); if (hi) FX.buzz(30);
    if (++opened === items.length) done();
  };
  const build = () => {
    $('#gov-m').classList.remove('shake'); $('#gov-m').classList.add('pop');
    setTimeout(() => { const m = $('#gov-m'); if (m) m.style.display = 'none'; }, reduced ? 0 : 350);
    items.forEach((it, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'gov-it closed'; b.style.setProperty('--col', Cat.RARITY_COLOR[it.tier]); b.setAttribute('aria-label', `Capsule ${i + 1} sur ${items.length}`); b.innerHTML = '<span class="gov-cap"></span>'; b.onclick = () => open(i); grid.appendChild(b); });
    $('#gov-t').textContent = items.length > 1 ? 'Touche chaque capsule' : 'Touche la capsule';
    if (items.length > 1) { const sk = $('#gov-skip'); sk.hidden = false; sk.onclick = () => items.forEach((_, i) => open(i)); } else setTimeout(() => open(0), reduced ? 0 : 500);
  };
  setTimeout(build, reduced ? 0 : 900);
  const close = () => { el.remove(); document.removeEventListener('keydown', onKey, true); if (C.currentRoute() === 'gacha') view(); };
  const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); if (opened === items.length) close(); else items.forEach((_, i) => open(i)); } };
  document.addEventListener('keydown', onKey, true); $('#gov-ok').onclick = close;
}

/* ---------- tirer ---------- */
async function pull(n, free = false) {
  if (K.busy) return; K.busy = true;
  try {
    const have = owned(), cost = free ? 0 : G.COST[n], w = Shop.wallet();
    if (!free && Shop.adminLevel() !== 2 && w.balance < cost) { C.toast(`Il te manque ${cost - w.balance} pièce${cost - w.balance > 1 ? 's' : ''}.`); return; }
    if (free) { const f = G.freeReady(chests(), await C.answeredToday()); if (!f.ok) { C.toast(f.why === 'taken' ? 'Tirage gratuit déjà pris aujourd\'hui.' : `Encore ${f.missing} QCM aujourd'hui pour ton tirage gratuit.`); return; } }
    const id = G.newPullId(), rec = G.planPull({ id, n, banner: K.banner, history: chests(), owned: have, now: Date.now(), cost, free });
    if (!rec) return;
    const fresh = G.newItems(rec, have), r = await Shop.commitPull({ pid: G.pullPurchaseId(id), cost, items: fresh });
    if (!r.ok) { C.toast(r.reason === 'coins' ? 'Pas assez de pièces.' : 'Tirage impossible : rien n\'a été débité.'); return; }
    try { await C.saveChests([rec]); } catch (e) { console.error(e); C.toast('Tirage fait, mais son historique n\'a pas pu être enregistré.'); }
    reveal(rec, fresh);
  } finally { K.busy = false; }
}
async function redeem(item) {
  if (K.busy) return; K.busy = true;
  try {
    const r = G.planRedeem({ item, history: chests(), owned: owned(), now: Date.now() }); if (!r.ok) return C.toast(r.why === 'shards' ? `Il te manque ${r.missing} éclats.` : r.why === 'owned' ? 'Déjà à toi.' : 'Échange impossible.');
    if (!(await Shop.grantMany([item]))) return C.toast('Échange impossible : rien n\'a été débité.');
    await C.saveChests([r.rec]); reveal({ res: [item], dup: 0 }, [item]); // même révélation que le tirage : bouton Équiper compris
  } finally { K.busy = false; }
}

/* ---------- écran ---------- */
export async function view() {
  const box = document.getElementById('view'); if (!box) return;
  const { esc, ic } = C, now = Date.now(), hist = chests(), w = Shop.wallet(), sh = G.shards(hist), up = G.untilPity(hist), feat = G.featured(now), adm = Shop.adminLevel() === 2;
  const free = G.freeReady(hist, await C.answeredToday(), now), p = G.probs({ epic: 0, legend: 0, mythic: 0 }), have = owned(), total = G.pullCount(hist);
  if (!box.isConnected || C.currentRoute() !== 'gacha') return;
  const can = n => adm || w.balance >= G.COST[n];
  const redeemList = Cat.gachaPool().filter(x => !have.has(x.id)).sort((a, b) => (Cat.rankOf(b.tier) - Cat.rankOf(a.tier)) || (a.name < b.name ? -1 : 1));
  const last = G.pulls(hist).slice(-8).reverse();
  box.innerHTML = `<div class="page wide"><h1>Gacha</h1><p class="sub">Des capsules à tirer avec les pièces gagnées en révisant. Aucune pièce ne s'achète avec de l'argent réel.</p>
    <section class="grp"><div class="pad2 wallet"><span class="coinbig">${ic('coin', { size: 34, w: 2 })}</span><div class="grow"><b class="num">${adm ? '∞' : w.balance.toLocaleString('fr-FR')} pièce${w.balance > 1 ? 's' : ''}</b><small class="num">${sh} éclat${sh > 1 ? 's' : ''} · ${total} tirage${total > 1 ? 's' : ''}${adm ? ' · <b class="acc">passe-droit total : tirages gratuits</b>' : ''}</small></div></div></section>
    <div class="row" style="gap:10px;margin:12px 0;flex-wrap:wrap">${C.seg('gbn', [['standard', 'Standard'], ['weekly', 'Objet de la semaine']], K.banner, '', 'Bannière')}</div>
    <section class="grp gmachine"><div class="pad2"><div class="gm-top"><div class="gm-art" aria-hidden="true"><span class="gm-ball a"></span><span class="gm-ball b"></span><span class="gm-ball c"></span><span class="gm-ball d"></span></div>
      <div class="grow">${K.banner === 'weekly' && feat ? `<p style="margin:0 0 6px"><b>${esc(feat.name)}</b> <span class="tier ${{ epic: 'e', legend: 'l' }[feat.tier]}">${Cat.RARITY_NAME[feat.tier]}</span><br><span class="mut">Une chance sur deux de sortir quand la capsule est de sa rareté (${esc(Cat.SERIES[feat.series] || '')}).</span></p>` : '<p class="mut" style="margin:0 0 6px">Thèmes animés, accessoires, pelages, cadres, titres, effets et sons.</p>'}
        <div class="row" style="gap:10px;flex-wrap:wrap"><button type="button" class="btn pri big brk" data-pull="1" ${can(1) ? '' : 'disabled'}>${ic('capsule', { size: 20 })}Tirer · ${adm ? 'gratuit' : `<span class="num">${G.COST[1]}</span> ${ic('coin', { size: 16 })}`}</button>
        <button type="button" class="btn pri big brk" data-pull="10" ${can(10) ? '' : 'disabled'}>${ic('capsule', { size: 20 })}×10 · ${adm ? 'gratuit' : `<span class="num">${G.COST[10]}</span> ${ic('coin', { size: 16 })}`}</button>
        <button type="button" class="btn big brk" data-free ${free.ok ? '' : 'disabled'}>${ic('gift', { size: 20 })}${free.ok ? 'Tirage gratuit du jour' : free.why === 'taken' ? 'Gratuit : demain' : `Gratuit : encore ${free.missing} QCM`}</button></div>
        <p class="mut" style="margin:8px 0 0">Dix tirages : au moins un rare. Le tirage gratuit s'ouvre après ${G.FREE_MIN_ANSWERS} QCM répondus dans la journée.</p></div></div></div></section>
    <div class="sech"><h2>Chances et garanties</h2></div><section class="grp"><div class="pad2"><div class="tbl st">${Object.keys(Cat.RARITY_NAME).map(r => `<div class="tr"><span><span class="dot" style="background:${Cat.RARITY_COLOR[r]}"></span> ${Cat.RARITY_NAME[r]}</span><span class="r num">${pct(p[r])}</span></div>`).join('')}</div>
      <div class="pity"><div><span>Épique garanti dans</span><b class="num">${up.epic} tirage${up.epic > 1 ? 's' : ''}</b><div class="pb"><i style="--p:${(1 - up.epic / G.PITY.epic).toFixed(3)}"></i></div></div>
        <div><span>Légendaire garanti dans</span><b class="num">${up.legend} tirage${up.legend > 1 ? 's' : ''}</b><div class="pb"><i style="--p:${(1 - up.legend / G.PITY.legend).toFixed(3)}"></i></div></div>
        <div><span>Mythique garanti dans</span><b class="num">${up.mythic} tirage${up.mythic > 1 ? 's' : ''}</b><div class="pb"><i style="--p:${(1 - up.mythic / G.PITY.mythic).toFixed(3)}"></i></div></div></div>
      <p class="mut" style="margin:10px 0 0">Les chances de légendaire augmentent dès le ${G.PITY.soft + 1}<sup>e</sup> tirage sans légendaire. Un doublon donne des éclats (${Object.keys(Cat.SHARDS_GAIN).map(r => `${Cat.RARITY_NAME[r].toLowerCase()} ${Cat.SHARDS_GAIN[r]}`).join(', ')}) : rien n'est jamais perdu.</p></div></section>
    <div class="sech"><h2>Éclats</h2><span class="mut num">${sh} éclat${sh > 1 ? 's' : ''}</span></div>
    <section class="grp"><div class="pad2"><p class="mut" style="margin-top:0">Échange tes éclats contre l'objet que tu veux : ${Object.keys(Cat.SHARDS_COST).map(r => `${Cat.RARITY_NAME[r].toLowerCase()} ${Cat.SHARDS_COST[r]}`).join(', ')}.</p>
      <details class="note2"><summary>Voir les objets échangeables (${redeemList.length})</summary><div class="rdm">${redeemList.map(x => { const c = Cat.SHARDS_COST[x.tier], ok = sh >= c; return `<div class="rdi"><span class="dot" style="background:${Cat.RARITY_COLOR[x.tier]}"></span><span class="grow">${esc(x.name)} <small class="mut">${esc(Cat.KINDS[x.kind])}</small></span><button type="button" class="btn" data-redeem="${x.id}" ${ok ? '' : 'disabled'}>${c} éclats</button></div>`; }).join('') || '<p class="mut">Tu as tout !</p>'}</div></details></div></section>
    ${last.length ? `<div class="sech"><h2>Derniers tirages</h2></div><section class="grp"><div class="pad2 ghist">${last.map(rc => `<div class="gh"><span class="mut num">${new Date(rc.ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span><span class="gh-d">${rc.res.map(id => { const it = Cat.find(id); return it ? `<i title="${esc(it.name)}" style="background:${Cat.RARITY_COLOR[it.tier]}"></i>` : ''; }).join('')}</span><span class="mut">${rc.n === 10 ? '×10' : '×1'}${rc.free ? ' · gratuit' : ''}</span></div>`).join('')}</div></section>` : ''}</div>`;
  C.bindSeg(box.querySelector('#gbn'), v => { K.banner = v; view(); });
  setTimeout(() => C.tour && C.tour('gacha'), 500); // visite guidée : une seule fois
  box.onclick = e => { if (document.body.dataset.route !== 'gacha') return; const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.pull) pull(+b.dataset.pull); else if ('free' in b.dataset) pull(1, true); else if (b.dataset.redeem) redeem(b.dataset.redeem); };
}
