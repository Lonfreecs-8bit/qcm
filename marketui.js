// Interface du marché de thèmes du groupe : onglet « Groupe » de la Boutique, aperçu, achat, remboursement, mes ventes, publication.
// Le serveur décide de tout (prix imposé, part du vendeur, budget) ; cet écran affiche et demande.
import * as Market from './market.js';
import { perfLevel } from './themev2.js';

let C = null; // contexte : { esc, ic, seg, bindSeg, toast, T (themes.js), shop: { previewCustom, endPreview, addMarketTheme, removeMarketTheme, syncMarket, useSkin, owned(id), gains(records), applyPrefs }, go }
export const init = ctx => { C = ctx; };
const M = { sort: 'new', data: null, mine: null, state: null, busy: false, armed: null };
const fmtD = t => new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const errMsg = e => (e && e.offline ? 'Pas de connexion : réessaie.' : e && e.message) || 'Erreur.';

/* ---------- miniature d'un thème (160 × 90, JPEG léger) ---------- */
export async function thumbOf(theme) {
  const W = 160, H = 90, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), pal = C.T.paletteOf(theme).dark;
  g.fillStyle = pal.bg; g.fillRect(0, 0, W, H);
  const draw = async l => {
    g.save(); g.globalAlpha = l.op / 100; g.globalCompositeOperation = ({ normal: 'source-over', screen: 'screen', multiply: 'multiply', overlay: 'overlay', lighten: 'lighten', 'soft-light': 'soft-light' })[l.blend] || 'source-over';
    if (l.t === 'solid') { g.fillStyle = l.c; g.fillRect(0, 0, W, H); }
    else if (l.t === 'grad') { const a = (l.ang - 90) * Math.PI / 180, gr = g.createLinearGradient(W / 2 - Math.cos(a) * W / 2, H / 2 - Math.sin(a) * H / 2, W / 2 + Math.cos(a) * W / 2, H / 2 + Math.sin(a) * H / 2); l.c.forEach((col, i) => gr.addColorStop(i / (l.c.length - 1), col)); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    else if (l.t === 'pix') { const { rleDecode } = await import('./themev2.js'), ix = rleDecode(l.fr[0], l.w * l.h), tmp = document.createElement('canvas'); tmp.width = l.w; tmp.height = l.h; const tg = tmp.getContext('2d'), im = tg.createImageData(l.w, l.h);
      l.pal.forEach((col, i) => { if (!col) return; const n = parseInt(col.slice(1), 16); for (let p = 0; p < ix.length; p++) if (ix[p] === i) { im.data[p * 4] = (n >> 16) & 255; im.data[p * 4 + 1] = (n >> 8) & 255; im.data[p * 4 + 2] = n & 255; im.data[p * 4 + 3] = 255; } }); tg.putImageData(im, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(tmp, 0, 0, W, H); }
    else if (l.t === 'img') { try { const im = new Image(); im.src = l.src; await im.decode(); g.drawImage(im, 0, 0, W, H); } catch (e) { /* image illisible : ignorée dans la miniature */ } }
    else if (l.t === 'part') { g.fillStyle = l.c[0]; for (let i = 0; i < Math.min(40, l.n); i++) g.fillRect((i * 37) % W, (i * 53) % H, l.sz, l.sz); }
    else if (l.t === 'fx' && l.k === 'vignette') { const gr = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.65); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, l.c + '99'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    g.restore();
  };
  if (theme.image) { try { const im = new Image(); im.src = theme.image; await im.decode(); g.drawImage(im, 0, 0, W, H); } catch (e) { /* ignorée */ } }
  for (const l of theme.layers || []) await draw(l);
  g.fillStyle = pal.s1 + 'E6'; g.fillRect(W * 0.08, H * 0.55, W * 0.84, H * 0.34); g.fillStyle = pal.tx; g.fillRect(W * 0.13, H * 0.63, W * 0.34, 3); g.fillStyle = pal.mut; g.fillRect(W * 0.13, H * 0.74, W * 0.5, 2); g.fillStyle = pal.acc; g.fillRect(W * 0.66, H * 0.64, W * 0.2, H * 0.17);
  for (let q = 0.7; q >= 0.3; q -= 0.1) { const u = c.toDataURL('image/jpeg', q); if (u.length <= 15000) return u; }
  return c.toDataURL('image/jpeg', 0.25);
}

/* ---------- publication ---------- */
export async function publish(theme, review) {
  const { esc, ic } = C, st = M.state || await Market.api.state().catch(() => null);
  const old = document.getElementById('mkpub'); if (old) old.remove();
  const el = document.createElement('div'); el.id = 'mkpub'; el.className = 'focusov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); document.body.appendChild(el);
  let mine = null; try { mine = await Market.api.mine(); } catch (e) { /* hors connexion : on continue sans le détail des gains */ }
  const wk = mine ? mine.budget.week_gain : 0;
  el.innerHTML = `<div class="fo-card"><h3>${ic('coin', { size: 20 })} Vendre « ${esc(theme.name)} »</h3>
    <p class="mut">Prix imposé : <b class="num">${review.bd.price} pièces</b>. ${esc(Market.gainText(review.bd.price, wk))}</p>
    <label class="lb2" for="mk-n">Nom affiché dans le marché</label><input id="mk-n" type="text" maxlength="40" value="${esc(theme.name)}">
    <ul class="mut" style="font-size:15px;margin:12px 0 0;padding-left:20px"><li>Visible par les membres 24 h après la publication, sauf validation rapide d'un administrateur.</li><li>Les acheteurs peuvent te signaler un contenu inapproprié ; un thème signalé deux fois est masqué.</li><li>Tu gardes ton thème ; une fois vendu, une modification crée une nouvelle version.</li></ul>
    <p class="koc" id="mk-err" role="alert" hidden></p><div class="row" style="gap:10px;margin-top:16px"><button type="button" class="btn pri big" id="mk-go">Mettre en vente</button><button type="button" class="btn big" id="mk-no">Annuler</button></div></div>`;
  const close = () => el.remove(); el.onclick = e => { if (e.target === el) close(); }; el.querySelector('#mk-no').onclick = close;
  el.querySelector('#mk-go').onclick = async () => {
    const b = el.querySelector('#mk-go'), er = el.querySelector('#mk-err'); b.disabled = true; er.hidden = true;
    try {
      const name = el.querySelector('#mk-n').value.trim() || theme.name, thumb = await thumbOf(theme); let r;
      try { r = await Market.api.publish(name, theme, thumb); }
      catch (e1) { // serveur pas encore mis à jour (palette claire propre) : on retente sans elle, le mode clair sera calculé automatiquement
        if (theme.lt && /bad_theme/.test(String((e1 && (e1.message || e1.code)) || e1))) { const { lt, ...rest } = theme; r = await Market.api.publish(name, rest, thumb); C.toast('Serveur pas à jour : le mode clair sera calculé automatiquement (voir la documentation, mise à jour v9).'); } else throw e1;
      }
      close(); C.toast(`Thème mis en vente à ${r.price} pièces : visible dans le groupe le ${fmtD(r.live_ms)}.`);
    } catch (e) { b.disabled = false; er.textContent = errMsg(e); er.hidden = false; }
  };
};
export const available = () => ({ ok: Market.enabled(), reason: 'Rejoins un groupe en ligne (écran Groupe) pour vendre tes thèmes.' });

/* ---------- l'onglet « Groupe » de la Boutique ---------- */
async function load() {
  const [list, mine, state] = await Promise.all([Market.api.list(M.sort), Market.api.mine(), Market.api.state().catch(() => null)]);
  M.data = list; M.mine = mine; M.state = state; C.shop.syncMarket(mine.bought || [], mine.sales || []);
}
const itemCard = it => {
  const { esc, ic } = C, owned = it.bought || C.shop.owned(it.id), lvl = perfLevel(it.perf || 0);
  const status = it.mine ? ({ pending: 'En attente de mise en ligne', live: 'En vente', hidden: 'Masqué (signalements)', removed: 'Retiré' })[it.status] || it.status : '';
  return `<article class="thc mkcard" data-i="${esc(it.id)}">${it.thumb ? `<img class="mkthumb" src="${esc(it.thumb)}" alt="Aperçu de ${esc(it.name)}">` : '<div class="mkthumb"></div>'}
    <div class="thb"><div class="thh"><b>${esc(it.name)}</b><span class="tier">${esc(it.price)} ${ic('coin', { size: 13 })}</span></div>
    <p class="mut" style="margin:2px 0 6px">par ${esc(it.seller)} · ${it.sales} vente${it.sales > 1 ? 's' : ''} · ${esc(lvl)}${status ? ` · <b>${esc(status)}</b>` : ''}</p>
    <div class="tha">${it.mine ? `${it.status !== 'removed' ? `<button type="button" class="btn" data-rm="${esc(it.id)}">Retirer</button>` : ''}<button type="button" class="btn ico" data-pv="${esc(it.id)}" aria-label="Aperçu" title="Aperçu 15 s">${ic('eye', { size: 20 })}</button>`
      : owned ? `<button type="button" class="btn pri" data-use="${esc(it.id)}">Utiliser</button>` : `<button type="button" class="btn pri" data-buy="${esc(it.id)}" data-price="${it.price}">${ic('coin', { size: 18 })}<span class="num">${it.price}</span></button><button type="button" class="btn ico" data-pv="${esc(it.id)}" aria-label="Aperçu" title="Aperçu 15 s">${ic('eye', { size: 20 })}</button><button type="button" class="btn ico" data-rep="${esc(it.id)}" aria-label="Signaler" title="Signaler">${ic('flag', { size: 18 })}</button>`}</div></div></article>`;
};
export async function render(box, hooks) {
  const { esc, ic } = C;
  box.innerHTML = `<section class="grp"><div class="pad2 wallet"><span class="coinbig">${ic('group', { size: 34, w: 2 })}</span><div class="grow"><b>Marché du groupe</b><small class="mut">Chargement…</small></div>${hooks.tabs}</div></section>`;
  const bindTabs = () => hooks.bindTabs(box);
  bindTabs(); M.armed = null;
  const mark = box.firstElementChild, stale = () => !mark || !mark.isConnected; // #shop est partagé : si un autre onglet l'a repris entre-temps, on n'écrit plus dedans
  try { await load(); } catch (e) { if (stale()) return; box.innerHTML = `<section class="grp"><div class="pad2 wallet"><span class="coinbig">${ic('group', { size: 34, w: 2 })}</span><div class="grow"><b>Marché du groupe</b></div>${hooks.tabs}</div><section class="grp"><div class="pad2"><p class="koc">${esc(/PGRST202|Could not find|qcm_market/.test(String(e.code)) ? 'Le serveur du groupe n\'a pas la mise à jour du marché : exécute à nouveau supabase/schema.sql dans Supabase.' : errMsg(e))}</p></div></section>`; return bindTabs(); }
  if (stale()) return;
  const b = M.data.budget, mine = M.mine, st = M.state || {}, wk = Math.min(100, Math.round(100 * (b.week_gain || 0) / b.week_cap));
  const myItems = M.data.items.filter(i => i.mine), others = M.data.items.filter(i => !i.mine), recent = (mine.bought || []).filter(x => x.refund_until_ms > M.data.now);
  box.innerHTML = `<section class="grp"><div class="pad2 wallet"><span class="coinbig">${ic('group', { size: 34, w: 2 })}</span><div class="grow"><b class="num">Budget de marché : ${b.budget} pièces</b>
      <small class="num">XP ÷ 10 : ${b.earned} · gains de ventes : ${b.gains} · achats : ${b.spent}</small></div>${hooks.tabs}</div>
    <div class="pad2" style="border-top:1px solid var(--line)"><p class="mut" style="margin:0 0 8px">Ton budget se calcule d'après tes réponses synchronisées avec le groupe : c'est lui qui fait foi pour acheter, même si ton solde local est plus élevé (primes de badges…).${M.data.ready ? '' : ` <b>${esc(Market.errorText('buyer_not_ready'))}</b>`}</p>
      <div class="row between" style="gap:8px"><span class="lb2" style="margin:0">Gains de ventes cette semaine</span><span class="num">${b.week_gain} / ${b.week_cap}</span></div><div class="perfbar"><i class="${wk < 80 ? 'ok' : 'mid'}" style="--p:${wk / 100}"></i></div>
      ${st.admin ? `<div class="row" style="gap:10px;margin-top:12px"><button type="button" class="btn" data-go="admin">Administration${st.to_review ? ` · ${st.to_review} thème(s) à examiner` : ''}</button></div>` : ''}</div></section>
    <div class="sech"><h2>Thèmes des membres</h2>${C.seg('mk-sort', [['new', 'Nouveautés'], ['popular', 'Populaires'], ['cheap', 'Prix ↑'], ['dear', 'Prix ↓']], M.sort, '', 'Tri')}</div>
    <div class="shopgrid">${others.length ? others.map(itemCard).join('') : '<p class="mut" style="grid-column:1/-1">Aucun thème en vente pour le moment. Crée le tien dans l\'éditeur (onglet « Prix et vente »).</p>'}</div>
    ${recent.length ? `<div class="sech"><h2>Remboursement possible</h2><span class="mut">10 minutes après l'achat</span></div><section class="grp">${recent.map(x => `<div class="setrow row between" style="gap:10px"><span><b>${esc(x.name)}</b> <small class="mut num">${x.price} pièces · encore <span data-left="${x.refund_until_ms}">${mmss(x.refund_until_ms - M.data.now)}</span></small></span><button type="button" class="btn" data-refund="${esc(x.sale)}">Me rembourser</button></div>`).join('')}</section>` : ''}
    <div class="sech"><h2>Mes thèmes en vente</h2><span class="mut num">${myItems.filter(i => i.status !== 'removed').length} / ${Market.RULES.maxItems}</span></div>
    <div class="shopgrid">${myItems.length ? myItems.map(itemCard).join('') : '<p class="mut" style="grid-column:1/-1">Tu n\'as rien mis en vente.</p>'}</div>
    ${(mine.sales || []).length ? `<div class="sech"><h2>Mes ventes</h2></div><section class="grp">${mine.sales.slice(0, 15).map(s => `<div class="setrow row between" style="gap:10px"><span><b>${esc(s.item)}</b> <small class="mut">acheté par ${esc(s.buyer)} · ${esc(fmtD(s.at_ms))}${s.refunded ? ' · remboursé' : ''}</small></span><b class="num ${s.refunded ? 'mut' : 'okc'}">${s.refunded ? '—' : '+' + s.gain}</b></div>`).join('')}</section>` : ''}`;
  bindTabs();
  C.bindSeg(box.querySelector('#mk-sort'), s => { M.sort = s; render(box, hooks); });
  const left = box.querySelectorAll('[data-left]'); if (left.length) { const t0 = Date.now(), base = M.data.now; const tm = setInterval(() => { if (!left[0].isConnected) return clearInterval(tm); left.forEach(s => { const ms = +s.dataset.left - (base + Date.now() - t0); s.textContent = mmss(ms); if (ms <= 0) { clearInterval(tm); render(box, hooks); } }); }, 1000); }
  box.onclick = async e => {
    const bt = e.target.closest('button'); if (!bt || bt.disabled) return;
    try {
      if (bt.dataset.go) return C.go(bt.dataset.go);
      if (bt.dataset.pv) { const r = await Market.api.get(bt.dataset.pv); return C.shop.previewCustom({ ...r.data, id: Market.shortId(r.id), name: r.name }, { name: r.name, price: r.price, owned: !!r.owned, onBuy: () => buy(box, hooks, r.id) }); }
      if (bt.dataset.buy) { if (M.armed !== bt.dataset.buy) { M.armed = bt.dataset.buy; bt.innerHTML = 'Confirmer l\'achat ?'; setTimeout(() => { if (M.armed === bt.dataset.buy) { M.armed = null; if (bt.isConnected) bt.innerHTML = `${ic('coin', { size: 18 })}<span class="num">${bt.dataset.price}</span>`; } }, 3500); return; } M.armed = null; return buy(box, hooks, bt.dataset.buy); }
      if (bt.dataset.use) { const id = Market.shortId(bt.dataset.use); C.shop.endPreview(false); return C.shop.useSkin(id); }
      if (bt.dataset.rm) { if (M.armed !== bt.dataset.rm) { M.armed = bt.dataset.rm; bt.textContent = 'Confirmer le retrait ?'; return; } M.armed = null; await Market.api.unpublish(bt.dataset.rm); C.toast('Thème retiré de la vente'); return render(box, hooks); }
      if (bt.dataset.rep) return reportDialog(bt.dataset.rep, box, hooks);
      if (bt.dataset.refund) { const r = await Market.api.refund(bt.dataset.refund); C.shop.removeMarketTheme(Market.shortId(r.item)); C.toast('Achat remboursé'); return render(box, hooks); }
    } catch (err) { C.toast(errMsg(err)); }
  };
}
async function buy(box, hooks, id) {
  if (M.busy) return; M.busy = true;
  try {
    const r = await Market.api.buy(id), sid = Market.shortId(r.item);
    await C.shop.addMarketTheme({ id: sid, item: r.item, sale: r.sale, name: r.name, price: r.price, ts: Date.now(), data: { ...r.data, id: sid, name: r.name } });
    C.shop.endPreview(false); C.toast(`« ${r.name} » acheté ${r.price} pièces. Remboursable pendant 10 minutes.`); await render(box, hooks);
  } catch (e) { C.toast(errMsg(e)); } finally { M.busy = false; }
}
function reportDialog(id, box, hooks) {
  const { esc } = C, old = document.getElementById('mkrep'); if (old) old.remove();
  const el = document.createElement('div'); el.id = 'mkrep'; el.className = 'focusov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); document.body.appendChild(el);
  const reasons = ['Contenu inapproprié', "Copie d'un autre thème", 'Illisible ou gênant', 'Autre'];
  el.innerHTML = `<div class="fo-card"><h3>${C.ic('flag', { size: 20 })} Signaler ce thème</h3><div class="rchips" id="rp-r">${reasons.map((r, i) => `<button type="button" class="chip2 ${i === 0 ? 'on' : ''}" data-r="${esc(r)}">${esc(r)}</button>`).join('')}</div>
    <p class="mut" style="font-size:15px">Deux signalements de membres différents masquent le thème jusqu'à la décision d'un administrateur.</p><div class="row" style="gap:10px;margin-top:12px"><button type="button" class="btn pri" id="rp-go">Signaler</button><button type="button" class="btn" id="rp-no">Annuler</button></div></div>`;
  let reason = reasons[0]; el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { reason = b.dataset.r; el.querySelectorAll('[data-r]').forEach(x => x.classList.toggle('on', x === b)); });
  el.querySelector('#rp-no').onclick = () => el.remove(); el.onclick = ev => { if (ev.target === el) el.remove(); };
  el.querySelector('#rp-go').onclick = async () => { try { const r = await Market.api.report(id, reason); el.remove(); C.toast(r.hidden ? 'Merci : le thème est masqué en attendant un administrateur.' : 'Signalement envoyé'); render(box, hooks); } catch (e) { C.toast(errMsg(e)); } };
}
