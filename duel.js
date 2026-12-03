// Groupe : ligue de la semaine (paliers d'XP, podium de la semaine passée) et duels asynchrones (mêmes 10 QCM, 48 h pour jouer).
// Nécessite le serveur à jour (supabase/schema.sql v5) ; sinon un message explique comment le mettre à jour.
import * as Cloud from './cloud.js';
import * as Profile from './profile.js';

let C = null;
export const init = ctx => { C = ctx; };
export const TIERS = [{ id: 'bronze', name: 'Bronze', xp: 0, c: '#C88A5A' }, { id: 'argent', name: 'Argent', xp: 300, c: '#A9B4C2' }, { id: 'or', name: 'Or', xp: 700, c: '#E0A92A' }, { id: 'platine', name: 'Platine', xp: 1200, c: '#6FD3FF' }, { id: 'diamant', name: 'Diamant', xp: 2000, c: '#B79BFF' }];
export const tierOf = xp => { let k = 0; TIERS.forEach((t, i) => { if (xp >= t.xp) k = i; }); return k; };
const L = { league: null, duels: null, at: 0 };
const tz = () => -new Date().getTimezoneOffset();
const oldMsg = '<p class="mut" style="margin:0">Pour la ligue et les duels, le serveur doit être mis à jour : relance <b>supabase/schema.sql</b> dans Supabase (SQL Editor > Run). Tout le reste fonctionne déjà.</p>';
async function fetchAll(force = false) {
  if (!force && Date.now() - L.at < 20000 && L.league) return true;
  if (!(await Cloud.serverV5())) return false;
  const [lg, du] = await Promise.all([Cloud.call('qcm_league', { p_tz: tz() }), Cloud.call('qcm_duel_list')]);
  L.league = lg; L.duels = du; L.at = Date.now();
  // meilleur palier atteint (badge « Diamant ») et duels gagnés (badge « Duelliste »)
  const me = lg.members.find(m => m.id === lg.me);
  if (me) { const best = Math.max(tierOf(me.xp_week), tierOf(me.xp_last)) + 1; if (best > (C.S.leagueBest || 0)) { C.S.leagueBest = best; await C.DB.kvSet('leagueBest', best); C.onBadges && C.onBadges(); } }
  const wins = du.duels.filter(d => d.over && d.mine.done && (d.theirs.score == null || d.mine.score > d.theirs.score)).length;
  if (wins > (C.S.duelWins || 0)) { C.S.duelWins = wins; await C.DB.kvSet('duelWins', wins); C.onBadges && C.onBadges(); }
  return true;
}
/* ---------- membres : cartes de profil ---------- */
const v6msg = '<p class="mut" style="margin:0">Pour les profils et le chemin parcouru, relance <b>supabase/schema.sql</b> dans Supabase (SQL Editor > Run).</p>';
export async function renderPeople() {
  const el = C.$('#g-people'); if (!el) return; const { esc, ic } = C;
  el.innerHTML = `<div class="ghead"><span>${ic('group', { size: 18 })} Membres</span><a href="#/profile">Mon profil</a></div><div class="pad2"><p class="mut">…</p></div>`;
  let cards = {}, ok = true;
  try { ok = await Cloud.serverV6(); if (ok) { await Profile.pushNow(); cards = await Profile.members(); } } catch (e) { el.querySelector('.pad2').innerHTML = `<p class="mut">${e.offline ? 'Hors-ligne.' : 'Profils indisponibles pour le moment.'}</p>`; return; }
  if (!el.isConnected) return; if (!ok) { el.querySelector('.pad2').innerHTML = v6msg; return; }
  const ms = (L.league && L.league.members) || [];
  let names = ms; if (!names.length) { try { names = (await Cloud.call('qcm_league', { p_tz: tz() })).members; } catch (e) { names = []; } }
  const me = Cloud.me();
  el.querySelector('.pad2').innerHTML = `<div class="people">${names.map(m => { const c = cards[m.id] || Profile.clean({}); return `<button type="button" class="person" data-id="${m.id}"><span class="pban" style="${Profile.bannerStyle(c)}"></span>${Profile.avatarHTML(c, 52, c.name || m.pseudo)}<b>${esc(c.name || m.pseudo)}</b>${c.name && c.name !== m.pseudo ? `<small class="mut">${esc(m.pseudo)}</small>` : ''}${Profile.statusHTML(c)}</button>`; }).join('') || '<p class="mut">Personne pour l\'instant.</p>'}</div>`;
  el.querySelectorAll('.person').forEach(b => b.onclick = () => { const m = names.find(x => x.id === b.dataset.id), c = cards[m.id] || Profile.clean({}); const k = tierOf(m.xp_week || 0); Profile.openCard(c, c.name || m.pseudo, `<small class="mut">${esc(m.pseudo)} · ligue ${TIERS[k].name} · ${m.xp_week || 0} XP cette semaine</small>${(m.showcase || []).length ? `<span class="row wrap" style="gap:6px;margin-top:6px">${m.showcase.map(id => `<span class="scb">${ic('trophy', { size: 14 })}<small>${esc(C.badgeName(id))}</small></span>`).join('')}</span>` : ''}`); });
  void me;
}
/* ---------- chemin parcouru du groupe ---------- */
const JR = { p: 'week' };
export async function renderJourney() {
  const el = C.$('#g-journey'); if (!el) return; const { esc, ic } = C;
  el.innerHTML = `<div class="ghead"><span>${ic('map', { size: 18 })} Chemin parcouru</span><span>${C.seg('jrp', [['day', 'Jour'], ['week', 'Semaine'], ['month', 'Mois'], ['all', 'Tout']], JR.p, '', 'Période')}</span></div><div class="pad2" id="jrbody"><p class="mut">…</p></div>`;
  C.bindSeg(C.$('#jrp'), p => { JR.p = p; renderJourney(); });
  let j; try { if (!(await Cloud.serverV6())) { C.$('#jrbody').innerHTML = v6msg; return; } j = await Cloud.call('qcm_group_journey', { p_tz: tz(), p_period: JR.p }, 20000); } catch (e) { const b = C.$('#jrbody'); if (b) b.innerHTML = `<p class="mut">${e.offline ? 'Hors-ligne.' : 'Indisponible pour le moment.'}</p>`; return; }
  const body = C.$('#jrbody'); if (!body) return;
  const g = j.group, tl = j.timeline || [], max = Math.max(1, ...tl.map(x => x.n)), W = 640, H = 120, bw = W / Math.max(1, tl.length);
  const lbl = k => { const d = new Date(k); return JR.p === 'day' ? d.getHours() + ' h' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };
  body.innerHTML = `<div class="jrstats">${[['QCM', g.n], ['Sans-faute', g.perfect], ['XP', g.xp], ['Cartes V/F', g.tf], ['Jours actifs', g.days], ['Chapitres', g.chapters]].map(([l, n]) => `<div><b class="num">${(n || 0).toLocaleString('fr-FR')}</b><small>${l}</small></div>`).join('')}</div>
    ${tl.length ? `<svg viewBox="0 0 ${W} ${H + 18}" class="jrchart" role="img" aria-label="Activité du groupe">${tl.map((x, i) => { const h = Math.round(x.n / max * H); return `<rect x="${(i * bw + bw * 0.15).toFixed(1)}" y="${H - h}" width="${(bw * 0.7).toFixed(1)}" height="${Math.max(h, x.n ? 2 : 0)}" rx="3"><title>${esc(lbl(x.k))} : ${x.n} QCM</title></rect>`; }).join('')}
      <text x="0" y="${H + 14}">${esc(lbl(tl[0].k))}</text><text x="${W}" y="${H + 14}" text-anchor="end">${esc(lbl(tl[tl.length - 1].k))}</text></svg>` : ''}
    <div class="tbl st" style="margin-top:10px">${(j.members || []).map((m, i) => `<div class="tr lgrow"><span><b>${i + 1}. ${esc(m.pseudo)}</b> <small class="mut num">${m.perfect} sans-faute · ${m.days} j</small></span><span class="r num">${m.n} QCM · ${m.xp} XP</span></div>`).join('')}</div>`;
}
export async function render() {
  const lgEl = C.$('#g-league'), duEl = C.$('#g-duels'); if (!lgEl || !duEl) return;
  const { esc, ic } = C;
  lgEl.innerHTML = `<div class="ghead"><span>${ic('shield', { size: 18 })} Ligue de la semaine</span></div><div class="pad2"><p class="mut">…</p></div>`;
  duEl.innerHTML = `<div class="ghead"><span>${ic('duel', { size: 18 })} Duels</span></div><div class="pad2"><p class="mut">…</p></div>`;
  let ok = false; try { ok = await fetchAll(true); } catch (e) { lgEl.querySelector('.pad2').innerHTML = `<p class="mut">${e.offline ? 'Hors-ligne : la ligue s\'affichera au retour du réseau.' : 'Ligue indisponible pour le moment.'}</p>`; duEl.querySelector('.pad2').innerHTML = ''; return; }
  if (!lgEl.isConnected) return;
  if (!ok) { lgEl.querySelector('.pad2').innerHTML = oldMsg; duEl.querySelector('.pad2').innerHTML = oldMsg; return; }
  const lg = L.league, me = lg.members.find(m => m.id === lg.me) || { xp_week: 0 }, t = tierOf(me.xp_week), nx = TIERS[t + 1];
  const podium = lg.members.filter(m => m.xp_last > 0).sort((a, b) => b.xp_last - a.xp_last).slice(0, 3);
  const badge = x => { const k = tierOf(x); return `<span class="lgb" style="--c:${TIERS[k].c}" title="Ligue ${TIERS[k].name}">${ic('shield', { size: 14 })}${TIERS[k].name}</span>`; };
  lgEl.querySelector('.pad2').innerHTML = `<div class="lgme"><span class="lgbig" style="--c:${TIERS[t].c}">${ic('shield', { size: 30 })}</span><div class="grow"><b>Ligue ${TIERS[t].name}</b>
      <small class="num">${me.xp_week} XP cette semaine${nx ? ` · ${nx.xp - me.xp_week} XP pour ${nx.name}` : ' · palier maximal !'}</small>${nx ? `<div class="lvbar"><i style="--p:${Math.min(1, (me.xp_week - TIERS[t].xp) / (nx.xp - TIERS[t].xp)).toFixed(3)}"></i></div>` : ''}</div></div>
    <p class="mut" style="font-size:15px">Paliers d'XP de la semaine (lundi → dimanche) : ${TIERS.map(x => `${x.name} ${x.xp}`).join(' · ')}. Remise à zéro chaque lundi.</p>
    ${podium.length ? `<p style="margin-top:10px"><b>Podium de la semaine dernière</b> : ${podium.map((m, i) => `${['🥇', '🥈', '🥉'][i]} ${esc(m.pseudo)} (${m.xp_last} XP)`).join(' · ')}</p>` : ''}
    <div class="tbl st" style="margin-top:8px">${lg.members.map((m, i) => `<div class="tr lgrow ${m.id === lg.me ? 'me' : ''}"><span><b>${i + 1}. ${esc(m.pseudo)}</b> ${badge(m.xp_week)} ${(m.showcase || []).map(id => `<span class="lgtro" title="${esc(C.badgeName(id))}">${ic('trophy', { size: 14 })}</span>`).join('')}</span><span class="r num">${m.xp_week} XP</span></div>`).join('')}</div>`;
  drawDuels(duEl);
}
function drawDuels(el) {
  const { esc, ic } = C, lg = L.league, du = L.duels.duels, others = lg.members.filter(m => m.id !== lg.me);
  const status = d => {
    if (d.declined) return ['Refusé', ''];
    if (!d.over) return d.mine.done ? [`En attente de ${esc(d.opponent)}`, ''] : [d.me_a ? 'À jouer' : `${esc(d.opponent)} te défie`, 'wa'];
    if (!d.mine.done) return ['Expiré', ''];
    if (d.theirs.score == null) return ['Gagné (adversaire absent)', 'ok'];
    return d.mine.score > d.theirs.score ? ['Gagné', 'ok'] : d.mine.score < d.theirs.score ? ['Perdu', 'ko'] : (d.mine.elapsed || 0) <= (d.theirs.elapsed || 0) ? ['Égalité, plus rapide', 'ok'] : ['Égalité', 'wa'];
  };
  const left = d => { const h = Math.max(0, Math.round((d.expires_ms - Date.now()) / 3600e3)); return h ? `${h} h restante${h > 1 ? 's' : ''}` : 'moins d\'une heure'; };
  el.querySelector('.pad2').innerHTML = `${others.length ? `<div class="row" style="gap:10px;flex-wrap:wrap"><select id="duto" aria-label="Adversaire" style="width:auto;min-width:160px">${others.map(m => `<option value="${m.id}">${esc(m.pseudo)}</option>`).join('')}</select>
      <button type="button" class="btn pri" id="dunew">${ic('duel', { size: 18 })}Défier (10 QCM, 10 min)</button></div>` : '<p class="mut">Invite quelqu\'un dans le groupe pour lancer un duel.</p>'}
    <p class="mut" style="font-size:15px;margin:10px 0">Mêmes 10 QCM pour les deux, 10 minutes chacun, à jouer dans les 48 h. Les scores sont révélés quand les deux ont fini. Il faut la même base de QCM.</p>
    ${du.length ? `<div class="dulist">${du.map(d => { const [st, cls] = status(d); return `<div class="durow"><span class="grow"><b>${esc(d.opponent || '?')}</b><small class="num">${new Date(d.created_ms).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}${d.over ? (d.mine.done && d.theirs.score != null ? ` · ${C.fmt(d.mine.score)} – ${C.fmt(d.theirs.score)}` : d.mine.done ? ` · ${C.fmt(d.mine.score)}` : '') : ' · ' + left(d)}</small></span>
      <span class="badge ${cls}">${st}</span>${!d.over && !d.mine.done ? `<button type="button" class="btn pri" data-play="${d.id}">Jouer</button>${!d.me_a ? `<button type="button" class="btn" data-decline="${d.id}">Refuser</button>` : ''}` : ''}</div>`; }).join('')}</div>` : '<p class="mut">Aucun duel pour l\'instant.</p>'}`;
  const nb = el.querySelector('#dunew');
  if (nb) nb.onclick = async () => {
    nb.disabled = true;
    try { const ids = C.pickIds(10); if (ids.length < 3) throw new Error('base'); await Cloud.call('qcm_duel_create', { p_to: el.querySelector('#duto').value, p_ids: ids, p_duration: 10 }); C.toast('Défi envoyé !'); await render(); }
    catch (e) { C.toast(e.code === 'too_many' ? 'Tu as déjà 5 défis en attente.' : e.offline ? 'Hors-ligne : réessaie plus tard.' : 'Défi impossible pour le moment.'); nb.disabled = false; }
  };
  el.querySelectorAll('[data-play]').forEach(b => b.onclick = () => { const d = du.find(x => x.id === b.dataset.play); if (d) C.startDuel(d); });
  el.querySelectorAll('[data-decline]').forEach(b => b.onclick = async () => { try { await Cloud.call('qcm_duel_decline', { p_duel: b.dataset.decline }); await render(); } catch (e) { C.toast('Impossible pour le moment.'); } });
}
// Fin de partie : envoi du score (gardé de côté si hors-ligne, renvoyé à la prochaine synchro).
export async function finish(duelId, score, elapsed) {
  const pend = (await C.DB.kvGet('duelPending')) || [];
  pend.push({ id: duelId, score, elapsed }); await C.DB.kvSet('duelPending', pend);
  return flush();
}
export async function flush() {
  const pend = (await C.DB.kvGet('duelPending')) || []; if (!pend.length) return true;
  const left = [];
  for (const p of pend) { try { await Cloud.call('qcm_duel_finish', { p_duel: p.id, p_score: p.score, p_elapsed: p.elapsed }); } catch (e) { if (e.offline) left.push(p); } }
  await C.DB.kvSet('duelPending', left); L.at = 0;
  return !left.length;
}
// Accueil : « X t'a défié » (une requête par affichage de l'accueil).
export async function homePill(el) {
  if (!el || !Cloud.me()) return;
  try { await fetchAll(true); } catch (e) { return; } // toujours frais : un défi peut arriver à tout moment
  if (!L.duels || !el.isConnected) return;
  const todo = L.duels.duels.filter(d => !d.over && !d.mine.done);
  if (!todo.length) return;
  el.insertAdjacentHTML('beforeend', `<a class="pill wa" href="#/group">${C.ic('duel', { size: 18 })}${todo.length === 1 ? `Duel : ${C.esc(todo[0].opponent || '?')}` : `${todo.length} duels à jouer`}</a>`);
}
