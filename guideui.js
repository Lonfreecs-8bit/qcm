// Écran Guide (#/guide, #/guide/<page ou question>) : recherche, astuces, pages, FAQ en accordéon avec boutons qui amènent au bon endroit,
// et visites guidées (bulles qui pointent des éléments, rejouables). Le contenu est dans guide.js.
import * as Guide from './guide.js';

let C = null;
export const init = ctx => { C = ctx; };
const TOUR_KEY = id => 'qcm-tour-' + id;
const seen = id => { try { return localStorage.getItem(TOUR_KEY(id)) === '1'; } catch (e) { return false; } };
const mark = id => { try { localStorage.setItem(TOUR_KEY(id), '1'); } catch (e) { /* ignoré */ } };

/* ---------- une question ---------- */
function qaHTML(it, open) {
  const { esc, ic } = C;
  return `<details class="gq" id="g-${it.id}" ${open ? 'open' : ''}><summary>${esc(it.q)}</summary><div class="ga">${Guide.answerHTML(it.a)}
    <div class="row gacts">${(it.act || []).map(a => `<button type="button" class="btn pri" data-go="${esc(a.go)}">${esc(a.label)}</button>`).join('')}<button type="button" class="btn ico" data-copy="${it.id}" aria-label="Copier le lien de cette réponse" title="Copier le lien">${ic('tag', { size: 18 })}</button></div></div></details>`;
}
const resultsHTML = (list, q) => { const { esc } = C; return list.length ? `<div class="gres">${list.map(it => `<button type="button" class="gr" data-open="${it.id}"><b>${esc(it.q)}</b><small class="mut">${esc(it.pageTitle)}</small></button>`).join('')}</div>`
  : `<p class="mut">Aucune réponse pour « ${esc(q)} ». Essaie un autre mot (« gacha », « thème », « synchro »…).</p>`; };
const missHTML = () => `<div class="gmiss"><p class="mut" style="margin:0">Ça ne répond pas à ta question ?</p><button type="button" class="btn" data-go="settings/signal">${C.ic('flag', { size: 18 })}Poser la question ou signaler un problème</button></div>`;

/* ---------- écran ---------- */
export function view(arg) {
  const box = document.getElementById('view'); if (!box) return;
  const { esc, ic } = C, item = arg && Guide.find(arg), page = item ? Guide.pageOf(item.page) : arg && Guide.pageOf(arg);
  const tip = Guide.pickTip(C.tipCtx ? C.tipCtx() : {}, Math.floor(Date.now() / 864e5), []);
  const pageCard = p => `<a class="gpage" href="#/guide/${p.id}"><span class="gpi">${ic(p.icon, { size: 28 })}</span><div><b>${esc(p.title)}</b><small class="mut">${esc(p.blurb)}</small></div></a>`;
  let body;
  if (page) body = `<p><a href="#/guide">← Tout le guide</a></p><div class="sech"><h2>${esc(page.title)}</h2><span class="mut">${esc(page.blurb)}</span></div><div class="gqs">${page.items.map(it => qaHTML(it, item && item.id === it.id)).join('')}</div>${missHTML()}`;
  else body = `${tip ? `<section class="grp gtip"><div class="pad2">${ic('sparkle', { size: 22 })}<div class="grow"><b>Astuce</b><p style="margin:2px 0 0">${esc(tip.text)}</p></div>${tip.go ? `<button type="button" class="btn" data-go="${esc(tip.go)}">En savoir plus</button>` : ''}</div></section>` : ''}
    <div class="gpages">${Guide.PAGES.map(pageCard).join('')}</div>
    <div class="sech"><h2>Questions fréquentes</h2></div><div class="gqs">${Guide.ALL.filter(x => x.pop).map(it => qaHTML(it, false)).join('')}</div>
    <div class="sech"><h2>Visites guidées</h2><span class="mut">Quelques bulles qui montrent où tout se trouve</span></div>
    <div class="row" style="gap:10px;flex-wrap:wrap"><button type="button" class="btn" data-tour="shop">Boutique</button><button type="button" class="btn" data-tour="gacha">Gacha</button><button type="button" class="btn" data-tour="studio">Studio de thèmes</button><button type="button" class="btn" data-keys>${ic('keyboard', { size: 18 })}Raccourcis clavier</button></div>${missHTML()}`;
  box.innerHTML = `<div class="page wide guide"><h1>Guide</h1><p class="sub">Tout comprendre de l'app : fonctionnement, astuces et questions fréquentes.</p>
    <div class="gsearch">${ic('search', { size: 20 })}<input id="gq" type="search" autocomplete="off" spellcheck="false" placeholder="Cherche : « thème disparu », « gacha », « gel de série »…" aria-label="Chercher dans le guide"></div>
    <div id="gres" aria-live="polite"></div><div id="gbody">${body}</div></div>`;
  const input = box.querySelector('#gq'), res = box.querySelector('#gres'), main = box.querySelector('#gbody');
  input.oninput = () => { const q = input.value.trim(); if (!q) { res.innerHTML = ''; main.hidden = false; return; } main.hidden = true; res.innerHTML = resultsHTML(Guide.search(q), q) + missHTML(); };
  box.onclick = async e => {
    if (!input.isConnected) return; // #view est permanent : hors du Guide, ce gestionnaire ne doit plus rien intercepter
    const go = e.target.closest('[data-go]'), op = e.target.closest('[data-open]'), cp = e.target.closest('[data-copy]'), tr = e.target.closest('[data-tour]'), ky = e.target.closest('[data-keys]');
    if (go) C.go(go.dataset.go); else if (op) C.go('guide/' + op.dataset.open);
    else if (cp) { const url = location.href.split('#')[0] + '#/guide/' + cp.dataset.copy; try { await navigator.clipboard.writeText(url); C.toast('Lien copié'); } catch (err) { C.toast(url); } }
    else if (tr) { const t = tr.dataset.tour; C.go(t === 'studio' ? 'shop' : t); setTimeout(() => runTour(t, true), 500); } else if (ky && C.openKeys) C.openKeys();
  };
  if (item) setTimeout(() => { const el = document.getElementById('g-' + item.id); if (el) el.scrollIntoView({ block: 'center' }); }, 60);
}

/* ---------- visites guidées ---------- */
export function runTour(name, force = false) {
  const steps = (Guide.TOURS[name] || []).filter(s => document.querySelector(s.sel)); if (!steps.length || (!force && seen(name))) return;
  mark(name); let i = 0; const old = document.getElementById('tour'); if (old) old.remove();
  const el = document.createElement('div'); el.id = 'tour'; el.className = 'tour'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Visite guidée'); document.body.appendChild(el);
  const end = () => { el.remove(); window.removeEventListener('resize', draw); document.removeEventListener('keydown', onKey, true); };
  const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } else if (e.key === 'Enter' && !(e.target.closest && e.target.closest('#tour button'))) { e.preventDefault(); e.stopPropagation(); next(); } };
  const next = () => { if (++i >= steps.length) end(); else draw(); };
  function draw() {
    const s = steps[i], t = document.querySelector(s.sel); if (!t) return end(); t.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = t.getBoundingClientRect(), pad = 6, below = r.bottom + 190 < innerHeight;
    el.innerHTML = `<i class="spot" style="left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px"></i>
      <div class="tip" style="left:${Math.max(12, Math.min(innerWidth - 332, r.left))}px;${below ? `top:${r.bottom + 14}px` : `bottom:${innerHeight - r.top + 14}px`}"><p>${C.esc(s.text)}</p><div class="row" style="gap:8px;justify-content:space-between"><small class="mut num">${i + 1} / ${steps.length}</small><span class="row" style="gap:8px"><button type="button" class="btn" data-skip>Passer</button><button type="button" class="btn pri" data-next>${i + 1 === steps.length ? 'Terminer' : 'Suivant'}</button></span></div></div>`;
    el.querySelector('[data-skip]').onclick = end; const nb = el.querySelector('[data-next]'); nb.onclick = next; nb.focus();
  }
  window.addEventListener('resize', draw); document.addEventListener('keydown', onKey, true); draw();
}
