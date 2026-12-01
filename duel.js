// Groupe : ligue de la semaine (paliers d'XP, podium de la semaine passée) et duels asynchrones (mêmes 10 QCM, 48 h pour jouer).
// Nécessite le serveur à jour (supabase/schema.sql v5) ; sinon un message explique comment le mettre à jour.
import * as Cloud from './cloud.js';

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
  const left = d => { const h = Math.max(0, Math.round((d.expires_ms - Date.now()) / 3600e3)); return h ? `${h} h restantes` : 'moins d\'une heure'; };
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
