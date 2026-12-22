// Page « Administration et aide » (#/admin). Tous les membres : leur journal, leurs demandes d'aide, le changement de clé.
// Administrateurs : membres (exclure, renommer, récupération d'appareil), demandes, modération des thèmes, journal, co-administrateur.
// Garde-fous visibles : chaque action est inscrite au journal, lisible par la personne concernée ; l'administrateur ne voit jamais
// les réponses ni les sauvegardes d'un membre (la synchro est chiffrée de bout en bout) et ne peut pas agir « comme » lui.
import * as Market from './market.js';

let C = null; // contexte : { $, esc, ic, seg, bindSeg, toast, go, cloud: { me, rotateToken, rescueUse } }
export const init = ctx => { C = ctx; };
const A = { tab: 'account', state: null, code: null };
const fmtD = t => new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const err = e => C.toast((e && e.offline ? 'Pas de connexion : réessaie.' : e && e.message) || 'Erreur.');
const logLine = l => `${C.esc(l.actor || '')} : ${C.esc(Market.ACTION_TEXT[l.action] || l.action)}${l.detail ? ' · ' + C.esc(l.detail) : ''}`;
const dialog = (title, body, onOk, okLabel = 'Valider') => new Promise(res => {
  const old = document.getElementById('admdlg'); if (old) old.remove();
  const el = document.createElement('div'); el.id = 'admdlg'; el.className = 'focusov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); document.body.appendChild(el);
  el.innerHTML = `<div class="fo-card"><h3>${title}</h3>${body}<p class="koc" id="ad-err" role="alert" hidden></p><div class="row" style="gap:10px;margin-top:14px"><button type="button" class="btn pri" id="ad-ok">${okLabel}</button><button type="button" class="btn" id="ad-no">Annuler</button></div></div>`;
  const close = () => { el.remove(); res(); }; el.querySelector('#ad-no').onclick = close; el.onclick = e => { if (e.target === el) close(); };
  el.querySelector('#ad-ok').onclick = async () => { const b = el.querySelector('#ad-ok'), er = el.querySelector('#ad-err'); b.disabled = true; try { await onOk(el); close(); } catch (e) { b.disabled = false; er.textContent = (e && e.message) || 'Erreur.'; er.hidden = false; } };
});

export async function view() {
  const { $, esc, ic } = C, v = $('#view');
  if (!C.cloud.me()) { v.innerHTML = `<div class="page"><h1>Administration</h1><section class="grp"><div class="pad2"><p class="mut">Rejoins un groupe en ligne (écran Groupe) pour accéder à l'administration et à l'aide.</p><a class="btn pri" href="#/group">Aller au groupe</a></div></section></div>`; return; }
  if (!Market.enabled()) { v.innerHTML = `<div class="page"><h1>Administration</h1><section class="grp"><div class="pad2"><p class="mut">Le serveur de ton groupe n'a pas encore la mise à jour (administration, marché de thèmes). Exécute à nouveau le fichier <b>supabase/schema.sql</b> dans Supabase (SQL Editor, Run) : il peut être relancé sans risque. Puis reviens ici.</p><button type="button" class="btn" id="ad-retry">Réessayer</button></div></section></div>`; const rt = $('#ad-retry'); if (rt) rt.onclick = async () => { try { Market.setReady(await C.cloud.serverV7()); } catch (e) { /* hors ligne */ } view(); }; return; }
  v.innerHTML = `<div class="page wide"><h1>Administration et aide</h1><p class="sub">Chargement…</p></div>`;
  try { A.state = await Market.api.state(); } catch (e) { v.innerHTML = `<div class="page"><h1>Administration</h1><section class="grp"><div class="pad2"><p class="koc">${esc(/PGRST202|Could not find|qcm_admin/.test(String(e.code)) ? "Le serveur du groupe n'a pas la mise à jour d'administration : exécute à nouveau supabase/schema.sql dans Supabase." : (e.message || 'Erreur'))}</p></div></section></div>`; return; }
  const adm = A.state.admin, tabs = [['account', 'Mon compte'], ...(adm ? [['members', 'Membres'], ['help', `Demandes${A.state.open_help ? ' (' + A.state.open_help + ')' : ''}`], ['market', `Thèmes${A.state.to_review ? ' (' + A.state.to_review + ')' : ''}`], ['log', 'Journal'], ['admins', 'Administrateurs']] : [])];
  if (!tabs.some(t => t[0] === A.tab)) A.tab = 'account';
  v.innerHTML = `<div class="page wide"><h1>Administration et aide</h1><p class="sub">${adm ? (A.state.role === 'owner' ? 'Tu es propriétaire de ce groupe.' : 'Tu es co-administrateur de ce groupe.') : 'Ton espace dans le groupe : journal, demandes, clé.'}</p>
    <div class="sthead">${C.seg('ad-tab', tabs, A.tab, '', 'Section')}</div><div id="ad-body"></div></div>`;
  C.bindSeg($('#ad-tab'), t => { A.tab = t; view(); });
  const body = $('#ad-body');
  ({ account, members, help, market, log, admins })[A.tab](body);
}

/* ---------- Mon compte (tous les membres) ---------- */
async function account(box) {
  const { esc, ic } = C, st = A.state;
  const [my, hp] = await Promise.all([Market.api.myLog().catch(() => ({ log: [] })), Market.api.helpMine().catch(() => ({ help: [] }))]);
  box.innerHTML = `${st.can_claim ? `<section class="grp"><div class="ghead"><span>${ic('shield', { size: 18 })} Administration du groupe</span></div><div class="setrow"><p class="desc">Tu es le créateur de ce groupe et il n'a pas encore d'administrateur. Réclame l'administration : tu pourras exclure des membres, renommer, modérer les thèmes et répondre aux demandes d'aide.</p><button type="button" class="btn pri big" id="ac-claim">Réclamer l'administration</button></div></section>` : ''}
    ${st.rescue ? `<section class="grp"><div class="ghead"><span>${ic('lock', { size: 18 })} Code de récupération en cours</span></div><div class="setrow"><p class="desc"><b>${esc(st.rescue.by)}</b> a créé un code de récupération à ton nom : il permet de rattacher un nouvel appareil à ta place dans le groupe, à partir du ${esc(fmtD(st.rescue.ready_ms))}. Si tu n'as rien demandé, annule-le tout de suite.</p><button type="button" class="btn ko" id="ac-rcancel">Annuler ce code</button></div></section>` : ''}
    <section class="grp"><div class="ghead"><span>Demander de l'aide à l'administrateur</span></div><div class="setrow"><p class="desc">Changer ton pseudo, retirer un de tes thèmes, faire rembourser un achat, revenir dans le groupe… L'administrateur traite la demande et te répond ici.</p>
      <select id="ac-kind">${Market.HELP_KINDS.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select><textarea id="ac-body" rows="3" maxlength="300" placeholder="Explique ce dont tu as besoin (300 caractères)" style="margin-top:8px"></textarea>
      <button type="button" class="btn pri" id="ac-send" style="margin-top:8px">Envoyer la demande</button>
      ${hp.help.length ? `<ul class="ddjournal" style="margin-top:14px">${hp.help.map(h => `<li><span class="num mut">${esc(fmtD(h.at_ms))}</span> ${esc(Market.HELP_KINDS.find(k => k[0] === h.kind)?.[1] || h.kind)} : ${esc(h.body)} <b class="${h.status === 'done' ? 'okc' : h.status === 'declined' ? 'koc' : 'mut'}">${h.status === 'open' ? '· en attente' : h.status === 'done' ? '· traitée' : '· refusée'}</b>${h.note ? ` <i>« ${esc(h.note)} »</i>` : ''}</li>`).join('')}</ul>` : ''}</div></section>
    <section class="grp"><div class="ghead"><span>Journal : ce que le groupe a fait me concernant</span></div><div class="setrow">${my.log.length ? `<ul class="ddjournal">${my.log.map(l => `<li><span class="num mut">${esc(fmtD(l.at_ms))}</span> ${logLine(l)}</li>`).join('')}</ul>` : '<p class="mut" style="margin:0">Rien à signaler. Toute action d\'un administrateur te concernant apparaîtrait ici.</p>'}</div></section>
    <section class="grp"><div class="ghead"><span>${ic('lock', { size: 18 })} Ma clé personnelle</span></div><div class="setrow"><p class="desc">Ta clé est ce qui prouve que tu es toi dans le groupe (Groupe → clé). Si elle a été divulguée (par exemple collée dans une conversation), change-la : l'ancienne cesse de fonctionner tout de suite. Note ensuite la nouvelle.</p><button type="button" class="btn" id="ac-rotate">Changer ma clé</button>
      <p class="desc" style="margin-top:14px">Un administrateur t'a donné un code de co-administrateur ?</p><div class="row" style="gap:8px"><input id="ac-code" type="text" maxlength="14" placeholder="Code" autocapitalize="characters" style="max-width:200px"><button type="button" class="btn" id="ac-use">Devenir co-administrateur</button></div></div></section>`;
  const $ = s => box.querySelector(s);
  const claim = $('#ac-claim'); if (claim) claim.onclick = async () => { try { await Market.api.claim(); C.toast('Tu es administrateur du groupe'); view(); } catch (e) { err(e); } };
  const rc = $('#ac-rcancel'); if (rc) rc.onclick = async () => { try { await Market.api.rescueCancel(); C.toast('Code annulé'); view(); } catch (e) { err(e); } };
  $('#ac-send').onclick = async () => { try { await Market.api.helpCreate($('#ac-kind').value, $('#ac-body').value); C.toast('Demande envoyée'); view(); } catch (e) { err(e); } };
  $('#ac-use').onclick = async () => { try { await Market.api.inviteUse($('#ac-code').value); C.toast('Tu es co-administrateur'); view(); } catch (e) { err(e); } };
  let armed = false; $('#ac-rotate').onclick = async ev => { if (!armed) { armed = true; ev.target.textContent = 'Appuie encore pour confirmer'; return; } try { await C.cloud.rotateToken(); C.toast('Clé changée : note la nouvelle (Groupe → clé)'); view(); } catch (e) { err(e); } };
}

/* ---------- Membres ---------- */
async function members(box) {
  const { esc, ic } = C; let r; try { r = await Market.api.members(); } catch (e) { return err(e); }
  const owner = A.state.role === 'owner', me = C.cloud.me().member;
  box.innerHTML = `<section class="grp"><div class="ghead"><span>Membres</span><span class="num">${r.members.length}</span></div>${r.members.map(m => `<div class="setrow"><div class="row between" style="gap:10px;flex-wrap:wrap"><span><b>${esc(m.pseudo)}</b>${m.role ? ` <span class="tag on">${m.role === 'owner' ? 'Propriétaire' : 'Admin'}</span>` : ''}${m.rescue ? ' <span class="tag">récupération en cours</span>' : ''}<br><small class="mut num">${m.answers} réponses · ${m.items} thème(s) · vu ${esc(fmtD(m.last_seen_ms))}</small></span>
      <span class="row" style="gap:6px;flex-wrap:wrap">${m.id !== me ? `<button type="button" class="chip2" data-ren="${esc(m.id)}" data-ps="${esc(m.pseudo)}">Renommer</button><button type="button" class="chip2" data-res="${esc(m.id)}" data-ps="${esc(m.pseudo)}">Code de récupération</button>${m.role !== 'owner' && (m.role !== 'admin' || owner) ? `<button type="button" class="chip2" data-kick="${esc(m.id)}" data-ps="${esc(m.pseudo)}" style="color:var(--ko)">Exclure</button>` : ''}` : ''}${owner && m.role === 'admin' ? `<button type="button" class="chip2" data-revoke="${esc(m.id)}">Retirer admin</button>` : ''}</span></div></div>`).join('')}</section>
    ${r.bans.length ? `<section class="grp"><div class="ghead"><span>Exclus</span><span class="num">${r.bans.length}</span></div>${r.bans.map(b => `<div class="setrow row between" style="gap:10px"><span><b>${esc(b.pseudo)}</b> <small class="mut">${esc(fmtD(b.at_ms))}${b.reason ? ' · ' + esc(b.reason) : ''}</small></span><button type="button" class="chip2" data-unban="${b.id}">Lever le bannissement</button></div>`).join('')}</section>` : ''}
    <section class="grp"><div class="setrow"><span class="lb">Code du groupe</span><p class="desc">Si le code a trop circulé, change-le : l'ancien cesse de marcher tout de suite. Les membres actuels restent dans le groupe.</p><button type="button" class="btn" data-code="1">Changer le code</button></div></section>
    <p class="mut" style="font-size:15px">Tu ne vois ni les réponses détaillées, ni les sauvegardes, ni la clé d'un membre : la synchro est chiffrée de bout en bout. Chaque action ci-dessus est inscrite au journal, que la personne concernée peut lire.</p>`;
  box.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ren) await dialog('Renommer ' + esc(b.dataset.ps), `<label class="lb2" for="ad-ps">Nouveau pseudo</label><input id="ad-ps" type="text" maxlength="24" value="${esc(b.dataset.ps)}"><label class="lb2" for="ad-why" style="margin-top:8px">Raison (visible par la personne)</label><input id="ad-why" type="text" maxlength="100">`, async el => { await Market.api.rename(b.dataset.ren, el.querySelector('#ad-ps').value, el.querySelector('#ad-why').value); C.toast('Pseudo modifié'); });
    else if (b.dataset.kick) await dialog('Exclure ' + esc(b.dataset.ps), `<p class="mut">Sa clé est bannie du groupe, son pseudo est libéré et ses thèmes en vente sont retirés. Le code du groupe change : l'ancien lien d'invitation ne marche plus, pour personne. Les autres membres n'ont rien à faire.</p><label class="lb2" for="ad-why">Raison (visible par la personne)</label><input id="ad-why" type="text" maxlength="100">`, async el => { const r2 = await Market.api.kick(b.dataset.kick, el.querySelector('#ad-why').value); C.toast(r2.code ? `Membre exclu. Nouveau code du groupe : ${r2.code}` : 'Membre exclu'); }, 'Exclure');
    else if (b.dataset.res) await dialog('Code de récupération pour ' + esc(b.dataset.ps), `<p class="mut">Pour un membre qui a perdu son appareil. Le code ne marche qu'après 24 heures ; la personne est prévenue et peut l'annuler. Donne-le-lui en main propre.</p>`, async el => { const r2 = await Market.api.rescueCreate(b.dataset.res); alertCode(r2); }, 'Créer le code');
    else if (b.dataset.code) await dialog('Changer le code du groupe', '<p class="mut">Les liens d\'invitation déjà envoyés ne marcheront plus.</p>', async () => { const r2 = await Market.api.rotateCode(); C.toast(`Nouveau code : ${r2.code}`); }, 'Changer');
    else if (b.dataset.unban) { try { await Market.api.unban(+b.dataset.unban); C.toast('Bannissement levé'); } catch (er) { return err(er); } }
    else if (b.dataset.revoke) { try { await Market.api.revoke(b.dataset.revoke); C.toast('Retiré des administrateurs'); } catch (er) { return err(er); } }
    else return;
    members(box);
  };
}
function alertCode(r) {
  const el = document.createElement('div'); el.className = 'focusov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Code de récupération'); el.innerHTML = `<div class="fo-card"><h3>Code de récupération</h3><p class="mut">À donner à la personne. Il ne sera plus affiché.</p><p class="num" style="font-size:30px;letter-spacing:.12em;text-align:center;margin:14px 0">${C.esc(r.code)}</p><p class="mut">Utilisable à partir du ${C.esc(fmtD(r.ready_ms))}.</p><button type="button" class="btn pri" id="cd-ok">Fermer</button></div>`;
  document.body.appendChild(el); el.querySelector('#cd-ok').onclick = () => el.remove();
}

/* ---------- Demandes d'aide ---------- */
async function help(box) {
  const { esc } = C; let r; try { r = await Market.api.helpList(); } catch (e) { return err(e); }
  box.innerHTML = `<section class="grp"><div class="ghead"><span>Demandes d'aide</span><span class="num">${r.help.filter(h => h.status === 'open').length} en attente</span></div>${r.help.length ? r.help.map(h => `<div class="setrow"><div class="row between" style="gap:10px;flex-wrap:wrap"><span><b>${esc(h.pseudo)}</b> · ${esc(Market.HELP_KINDS.find(k => k[0] === h.kind)?.[1] || h.kind)} <small class="mut">${esc(fmtD(h.at_ms))}</small><br>${esc(h.body)}${h.note ? `<br><i class="mut">« ${esc(h.note)} »</i>` : ''}</span>
      ${h.status === 'open' ? `<span class="row" style="gap:6px"><button type="button" class="btn pri" data-done="${h.id}">Traitée</button><button type="button" class="btn" data-no="${h.id}">Refuser</button></span>` : `<b class="${h.status === 'done' ? 'okc' : 'koc'}">${h.status === 'done' ? 'Traitée' : 'Refusée'}</b>`}</div></div>`).join('') : '<div class="setrow"><p class="mut" style="margin:0">Aucune demande.</p></div>'}</section>
    <p class="mut" style="font-size:15px">« Traitée » signifie que tu as fait l'action (renommer, exclure, rembourser…) depuis les autres onglets ; la personne voit ta note.</p>`;
  box.onclick = async e => { const b = e.target.closest('button'); if (!b || !(b.dataset.done || b.dataset.no)) return; const id = +(b.dataset.done || b.dataset.no), st = b.dataset.done ? 'done' : 'declined';
    await dialog(st === 'done' ? 'Marquer comme traitée' : 'Refuser la demande', `<label class="lb2" for="ad-note">Note pour la personne (facultatif)</label><input id="ad-note" type="text" maxlength="200">`, async el => { await Market.api.helpResolve(id, st, el.querySelector('#ad-note').value); }); help(box); };
}

/* ---------- Modération des thèmes ---------- */
async function market(box) {
  const { esc } = C; let r; try { r = await Market.api.adminMarket(); } catch (e) { return err(e); }
  box.innerHTML = `<section class="grp"><div class="ghead"><span>Thèmes à examiner</span><span class="num">${r.items.length}</span></div>${r.items.length ? r.items.map(i => `<div class="setrow"><div class="row" style="gap:12px;align-items:flex-start;flex-wrap:wrap">${i.thumb ? `<img class="mkthumb" style="width:160px" src="${esc(i.thumb)}" alt="">` : ''}<div class="grow"><b>${esc(i.name)}</b> <span class="tag">${i.status === 'hidden' ? 'masqué' : 'en attente'}</span><br><small class="mut">par ${esc(i.seller)} · ${i.price} pièces · ${i.sales} vente(s)</small>
      ${i.reports.length ? `<ul class="issues">${i.reports.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn pri" data-set="${esc(i.id)}:live">${i.status === 'hidden' ? 'Rétablir' : 'Valider maintenant'}</button><button type="button" class="btn" data-set="${esc(i.id)}:hidden">Masquer</button><button type="button" class="btn ko" data-set="${esc(i.id)}:removed">Retirer…</button></div></div></div></div>`).join('') : '<div class="setrow"><p class="mut" style="margin:0">Rien à examiner. Les thèmes deviennent visibles 24 h après leur publication ; deux signalements les masquent.</p></div>'}</section>`;
  box.onclick = async e => { const b = e.target.closest('button'); if (!b || !b.dataset.set) return; const [id, st] = b.dataset.set.split(':');
    if (st === 'removed') await dialog('Retirer ce thème', `<label class="lb2" for="ad-note">Raison (visible dans le journal)</label><input id="ad-note" type="text" maxlength="200"><label class="chk" style="margin-top:10px"><input type="checkbox" id="ad-refund" checked> Rembourser les acheteurs (la part du vendeur est reprise)</label>`, async el => { const x = await Market.api.adminMarketSet(id, st, el.querySelector('#ad-note').value, el.querySelector('#ad-refund').checked); C.toast(x.refunded ? `Retiré, ${x.refunded} vente(s) remboursée(s)` : 'Retiré'); }, 'Retirer');
    else { try { await Market.api.adminMarketSet(id, st); C.toast(st === 'live' ? 'Thème en ligne' : 'Thème masqué'); } catch (er) { return err(er); } }
    market(box); };
}

/* ---------- Journal ---------- */
async function log(box) {
  const { esc } = C; let r; try { r = await Market.api.log(); } catch (e) { return err(e); }
  box.innerHTML = `<section class="grp"><div class="ghead"><span>Journal des actions</span><span class="num">${r.log.length}</span></div><div class="setrow">${r.log.length ? `<ul class="ddjournal">${r.log.map(l => `<li><span class="num mut">${esc(fmtD(l.at_ms))}</span> ${logLine(l)}${l.target ? ` <small class="mut">→ ${esc(l.target)}</small>` : ''}</li>`).join('')}</ul>` : '<p class="mut" style="margin:0">Aucune action pour le moment.</p>'}</div></section>`;
}

/* ---------- Administrateurs ---------- */
async function admins(box) {
  const owner = A.state.role === 'owner';
  box.innerHTML = `<section class="grp"><div class="ghead"><span>Co-administrateur</span></div><div class="setrow"><p class="desc">${owner ? "Pour donner l'administration à une personne de confiance (par exemple une amie), crée un code à usage unique valable 7 jours et donne-le-lui en main propre : elle le saisit dans « Mon compte ». Un nouveau code remplace le précédent. Tu restes seul propriétaire : tu peux retirer un co-administrateur à tout moment (onglet Membres)." : "Seul le propriétaire peut nommer un co-administrateur."}</p>
    ${owner ? '<button type="button" class="btn pri" id="ad-inv">Créer un code de co-administrateur</button>' : ''}<div id="ad-invbox"></div></div></section>
    <section class="grp"><div class="ghead"><span>Ce que les administrateurs peuvent (et ne peuvent pas) faire</span></div><div class="setrow"><ul class="ddjournal"><li>✓ Exclure, renommer, libérer un pseudo, rattacher un nouvel appareil (avec délai de 24 h et alerte à la personne).</li><li>✓ Valider, masquer ou retirer des thèmes en vente, avec remboursement.</li><li>✗ Lire les réponses détaillées, les notes, les sauvegardes ou la clé d'un membre.</li><li>✗ Agir « comme » un membre ou modifier ses pièces gagnées en révisant.</li><li>✓ Tout est inscrit au journal, lisible par la personne concernée.</li></ul></div></section>`;
  const b = box.querySelector('#ad-inv'); if (b) b.onclick = async () => { try { const r = await Market.api.inviteCreate(); box.querySelector('#ad-invbox').innerHTML = `<p class="num" style="font-size:28px;letter-spacing:.12em;margin:14px 0 4px">${C.esc(r.code)}</p><p class="mut">Valable jusqu'au ${C.esc(fmtD(r.expires_ms))}. Il ne sera plus affiché : note-le maintenant.</p>`; } catch (e) { err(e); } };
}
