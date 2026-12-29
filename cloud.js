// Mode en ligne : identité de l'appareil, appels au serveur, synchronisation hors-ligne des réponses, état de la course.
// Principe : IndexedDB reste la source de vérité. Le serveur ne reçoit que des événements « réponse » (id du QCM, note, chapitre),
// jamais le texte des QCM. Sans connexion, rien ne change : les réponses attendent et partent dès que le réseau revient.
import * as Errors from './errors.js';
import * as DB from './db.js';
import { CLOUD } from './config.js';
import { toSend } from './playtime.js';

export const enabled = () => !!(CLOUD && CLOUD.url && CLOUD.key);

export class CloudError extends Error {
  constructor(code, status = 0, offline = false) { super(code); this.code = code; this.status = status; this.offline = offline; }
}

let ident = null;            // { token, member, pseudo, code, name, share } une fois dans un groupe
let lookup = () => null;     // id de QCM -> { blk, ch }
let offset = 0, bestRtt = Infinity, bestAt = 0;
const ST = { online: true, syncing: false, lastSync: 0, lastError: null, pending: 0, authLost: false };
const subs = new Set();
export const status = () => ({ ...ST, joined: !!ident });
export const subscribe = f => { subs.add(f); return () => subs.delete(f); };
const emit = () => subs.forEach(f => { try { f(status()); } catch (e) { /* un abonné défaillant ne doit pas bloquer les autres */ } });

export const me = () => ident;
export const serverNow = () => Date.now() + offset;
export const clockOffset = () => offset;

/* ---------- appels au serveur ---------- */
export async function rpc(fn, args = {}, timeout = 8000) {
  if (!enabled()) throw new CloudError('not_configured');
  const headers = { 'Content-Type': 'application/json', apikey: CLOUD.key };
  if (/^eyJ/.test(CLOUD.key)) headers.Authorization = 'Bearer ' + CLOUD.key; // anciennes clés « anon » (JWT) ; les clés « publishable » n'en ont pas besoin
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), timeout);
  const sent = Date.now(), t0 = performance.now();
  let res;
  try {
    res = await fetch(`${CLOUD.url.replace(/\/+$/, '')}/rest/v1/rpc/${fn}`, { method: 'POST', headers, body: JSON.stringify(args), signal: ctl.signal });
  } catch (e) {
    if (e && e.name === 'AbortError') throw new CloudError('E-NET-TIMEOUT', 0, true); // un délai dépassé (serveur lent) n'est pas « hors-ligne », mais se réessaie pareil
    if (ST.online) { ST.online = false; emit(); }
    throw new CloudError('offline', 0, true);
  } finally { clearTimeout(tm); }
  const rtt = performance.now() - t0;
  let body = null; try { body = await res.json(); } catch (e) { /* corps vide ou illisible */ }
  if (!res.ok) {
    const code = (body && (body.message || body.code)) || 'http_' + res.status;
    const down = res.status >= 500;
    if (down && ST.online) { ST.online = false; emit(); }
    if (code === 'auth') { ST.authLost = true; emit(); }
    throw new CloudError(code, res.status, down);
  }
  if (!ST.online) { ST.online = true; emit(); }
  if (body && typeof body.now === 'number') noteServerTime(body.now, sent, rtt);
  return body;
}
// Décalage entre l'horloge du serveur et celle de l'appareil : on garde la mesure au plus petit temps d'aller-retour.
function noteServerTime(serverMs, sent, rtt) {
  if (rtt <= bestRtt || Date.now() - bestAt > 60000) { offset = Math.round(serverMs - (sent + rtt / 2)); bestRtt = rtt; bestAt = Date.now(); }
}
export function call(fn, args = {}, timeout) {
  if (!ident) return Promise.reject(new CloudError('no_group'));
  return rpc(fn, { p_token: ident.token, ...args }, timeout);
}

/* ---------- identité ---------- */
const genToken = () => { const b = new Uint8Array(16); crypto.getRandomValues(b); return [...b].map(x => x.toString(16).padStart(2, '0')).join(''); };
export const normToken = t => String(t || '').toLowerCase().replace(/[^0-9a-f]/g, '');
export const showToken = t => (t || '').replace(/(.{4})/g, '$1 ').trim();
export const deviceToken = async () => { let t = await DB.kvGet('cloudToken'); if (!t) { t = genToken(); await DB.kvSet('cloudToken', t); } return t; };

export async function init(lookupFn) {
  lookup = lookupFn || lookup;
  ident = (await DB.kvGet('cloud')) || null;
  ST.lastSync = (await DB.kvGet('lastSync')) || 0;
  ptShareV = (await DB.kvGet('ptShare')) !== false;
  if (ident) ST.pending = await countPending();
}
async function setIdent(r, token) {
  ident = { token, member: r.member, pseudo: r.pseudo, code: r.code, name: r.name, share: r.share };
  ST.authLost = false;
  await DB.kvSet('cloud', ident); await DB.kvSet('cloudToken', token); await DB.kvSet('cloudPseudo', r.pseudo);
  await DB.kvSet('syncCursor', 0); await DB.kvDel('groupCache');
  for (const k of ['syncCursorTF', 'showcaseSent', 'profileSentTs', 'ptSent', 'ptShareSent', 'groupPtCache']) await DB.kvDel(k); v8 = null; // nouveau groupe : tout est à renvoyer
  ST.pending = await countPending(); emit();
  return ident;
}
export async function createGroup(name, pseudo) {
  const token = await deviceToken();
  return setIdent(await rpc('qcm_create_group', { p_name: name, p_pseudo: pseudo, p_token: token }), token);
}
// tokenOpt : clé d'un autre appareil de la même personne (pour fusionner les deux appareils sous un seul membre).
export async function joinGroup(code, pseudo, tokenOpt) {
  const token = normToken(tokenOpt) || await deviceToken();
  if (token.length < 16) throw new CloudError('auth');
  return setIdent(await rpc('qcm_join_group', { p_code: code, p_pseudo: pseudo, p_token: token }), token);
}
async function forget() {
  ident = null; ST.pending = 0; ST.authLost = false;
  for (const k of ['cloud', 'groupCache', 'syncCursor', 'syncCursorTF', 'showcaseSent', 'profileSentTs', 'racePending', 'pendingClear', 'ptSent', 'ptShareSent', 'groupPtCache']) await DB.kvDel(k);
  emit();
}
export async function leaveGroup() { await call('qcm_leave_group'); await forget(); }
export const forgetLocal = forget; // quitter sans le serveur (groupe supprimé, appareil expulsé)
export async function setProfile({ pseudo = null, share = null }) {
  await call('qcm_set_profile', { p_pseudo: pseudo, p_share: share });
  if (pseudo) ident.pseudo = pseudo.trim(); if (share) ident.share = share;
  await DB.kvSet('cloud', ident); if (pseudo) await DB.kvSet('cloudPseudo', ident.pseudo); emit();
}

/* ---------- synchronisation des réponses ---------- */
const toEvent = a => { const m = lookup(a.itemId) || {}; return { i: a.itemId, b: m.blk || null, c: m.ch || 0, s: a.score, f: a.fautes || 0, m: a.mode || 'train', t: a.ts }; };
async function countPending() {
  const cur = (await DB.kvGet('syncCursor')) || 0;
  return (await DB.getAll('attempts')).filter(a => a.ts > cur).length;
}
let timer = 0;
export function scheduleSync(delay = 3000) { if (!ident) return; clearTimeout(timer); timer = setTimeout(() => { sync(); }, delay); }
export function noteAnswer() { if (!ident) return; ST.pending++; emit(); scheduleSync(); }

// Serveur à jour (v5 : ligue, duels, synchro chiffrée, cartes Vrai/Faux) ? Vérifié une fois par session.
let v5 = null;
export async function serverV5() {
  if (v5 !== null) return v5;
  if (!ident) return false;
  try { await call('qcm_league', { p_tz: 0 }); v5 = true; } catch (e) { if (e.offline) return false; v5 = !/qcm_league|PGRST202|Could not find|does not exist/i.test(String(e.code || e.message)); }
  return v5;
}
// Serveur v6 (profils, chemin parcouru) ?
let v6 = null;
export async function serverV6() {
  if (v6 !== null) return v6;
  if (!ident) return false;
  try { await call('qcm_profile_revs'); v6 = true; } catch (e) { if (e.offline) return false; v6 = !/qcm_profile_revs|PGRST202|Could not find|does not exist/i.test(String(e.code || e.message)); }
  return v6;
}
// Serveur v7 (administration, marché de thèmes) ?
let v7 = null;
export async function serverV7() {
  if (v7 !== null) return v7;
  if (!ident) return false;
  try { await call('qcm_admin_state'); v7 = true; } catch (e) { if (e.offline) return false; v7 = !/qcm_admin_state|PGRST202|Could not find|does not exist/i.test(String(e.code || e.message)); }
  return v7;
}
// Changer sa clé personnelle (si elle a été divulguée) : l'ancienne cesse de fonctionner aussitôt sur le serveur.
export async function rotateToken() {
  if (!ident) throw new CloudError('no_group');
  const nw = genToken(); await rpc('qcm_rotate_token', { p_old: ident.token, p_new: nw });
  ident = { ...ident, token: nw }; await DB.kvSet('cloud', ident); await DB.kvSet('cloudToken', nw); emit(); return nw;
}
// Retrouver sa place avec un code de récupération donné par un administrateur (nouvel appareil).
export async function rescueUse(code) { const token = genToken(); return setIdent(await rpc('qcm_rescue_use', { p_code: String(code || '').trim(), p_new_token: token }), token); }
const toTF = t => { const m = lookup(t.itemId) || {}; return { i: `${t.itemId}|${t.l}`.slice(0, 80), b: m.blk || null, c: m.ch || 0, s: t.ok ? 1 : 0, f: t.ok ? 0 : 1, m: 'tf', t: t.ts }; };
let cursorGen = 0; // change quand le curseur est déplacé de l'extérieur : un envoi en cours ne doit alors plus l'écrire
export async function sync() {
  if (!enabled() || !ident || ST.syncing) return false;
  ST.syncing = true; emit(); const gen = cursorGen;
  try {
    if (await DB.kvGet('pendingClear')) { await call('qcm_clear_events'); await DB.kvDel('pendingClear'); await DB.kvSet('syncCursor', 0); }
    let cursor = (await DB.kvGet('syncCursor')) || 0;
    const todo = (await DB.getAll('attempts')).filter(a => a.ts >= cursor).sort((a, b) => a.ts - b.ts);
    for (let i = 0; i < todo.length; i += 400) {
      const chunk = todo.slice(i, i + 400);
      await call('qcm_push_events', { p_events: chunk.map(toEvent) }, 20000); if (gen !== cursorGen) return false;
      cursor = chunk[chunk.length - 1].ts; await DB.kvSet('syncCursor', cursor); // l'envoi est idempotent : rejouer la dernière ligne est sans risque
    }
    // cartes Vrai/Faux : seulement vers un serveur à jour (sinon elles compteraient comme des QCM)
    if (await serverV5()) {
      let tc = (await DB.kvGet('syncCursorTF')) || 0;
      const tf = (await DB.getAll('tf')).filter(t => t.ts >= tc).sort((a, b) => a.ts - b.ts);
      for (let i = 0; i < tf.length; i += 400) { const chunk = tf.slice(i, i + 400); await call('qcm_push_events', { p_events: chunk.map(toTF) }, 20000); if (gen !== cursorGen) return false; tc = chunk[chunk.length - 1].ts; await DB.kvSet('syncCursorTF', tc); }
      const sc = await DB.kvGet('showcase'), sent = await DB.kvGet('showcaseSent');
      if (Array.isArray(sc) && JSON.stringify(sc) !== JSON.stringify(sent)) { await call('qcm_set_showcase', { p_ids: sc.slice(0, 3) }); await DB.kvSet('showcaseSent', sc); }
    }
    try { await pushPlaytime(); } catch (e) { if (e.offline) throw e; console.error(e); } // le temps de jeu ne bloque jamais la synchro des réponses
    await flushRace();
    ST.lastSync = Date.now(); ST.lastError = null; await DB.kvSet('lastSync', ST.lastSync);
    ST.pending = await countPending();
    return true;
  } catch (e) { ST.lastError = e.code || 'erreur'; if (!e.offline) Errors.log(Errors.classify(e, 'CLD'), 'groupe'); return false; }
  finally { ST.syncing = false; emit(); if (gen !== cursorGen) scheduleSync(500); }
}
// Des réponses plus anciennes que le curseur viennent d'arriver (synchro entre appareils) : on recule jusqu'à elles.
export async function rewindCursor(ts) {
  if (!ident || !Number.isFinite(ts)) return; cursorGen++;
  for (const k of ['syncCursor', 'syncCursorTF']) { const c = (await DB.kvGet(k)) || 0; if (ts < c) await DB.kvSet(k, ts); }
  ST.pending = await countPending(); emit(); scheduleSync(1500);
}
// À appeler quand l'historique local change autrement qu'en répondant (import de sauvegarde) : on renverra tout (sans doublons côté serveur).
export async function resetCursor() { cursorGen++; await DB.kvDel('ptSent'); await DB.kvSet('syncCursor', 0); await DB.kvSet('syncCursorTF', 0); ST.pending = await countPending(); emit(); scheduleSync(500); }
// Effacement de la progression locale : on efface aussi les réponses du membre côté serveur (réessayé plus tard si hors-ligne).
export async function afterLocalReset() {
  if (!ident) return; cursorGen++;
  await DB.kvSet('syncCursor', 0); await DB.kvSet('syncCursorTF', 0); await DB.kvDel('ptSent'); ST.pending = 0;
  try { await call('qcm_clear_events'); } catch (e) { await DB.kvSet('pendingClear', true); }
  emit();
}

// Serveur v8 (temps de jeu) ?
let v8 = null;
export async function serverV8() {
  if (v8 !== null) return v8;
  if (!ident) return false;
  try { await rpc('qcm_server_v8'); v8 = true; } catch (e) { if (e.offline) return false; v8 = !/qcm_server_v8|PGRST202|Could not find|does not exist/i.test(String(e.code || e.message)); }
  return v8;
}

/* ---------- temps de jeu ---------- */
// Partage au groupe (activé par défaut). Le choix est gardé sur l'appareil et renvoyé au serveur à la prochaine synchro.
let ptShareV = true;
export const ptShare = () => ptShareV;
export async function setPtShare(on) { ptShareV = !!on; await DB.kvSet('ptShare', ptShareV); await DB.kvDel('ptShareSent'); scheduleSync(300); }
async function pushPlaytime() {
  if (!(await serverV8())) return;
  const recs = (await DB.kvGet('playtime')) || [], sent = (await DB.kvGet('ptSent')) || {}, rows = toSend(recs, sent);
  const shareSent = await DB.kvGet('ptShareSent'), share = shareSent === ptShareV ? null : ptShareV;
  if (!rows.length && share === null) return;
  for (let i = 0; i < Math.max(rows.length, 1); i += 400) {
    const chunk = rows.slice(i, i + 400);
    await call('qcm_push_playtime', { p_rows: chunk, p_share: i === 0 ? share : null }, 15000);
    for (const r of chunk) sent[r.d + '|' + r.k] = r.ms;
    await DB.kvSet('ptSent', sent);
  }
  if (share !== null) await DB.kvSet('ptShareSent', share);
}
export async function fetchPlaytime() {
  if (!(await serverV8())) return null;
  const r = await call('qcm_group_playtime', { p_tz: -new Date().getTimezoneOffset() }, 12000);
  try { await DB.kvSet('groupPtCache', { at: Date.now(), data: r }); } catch (e) { /* cache facultatif */ }
  return r;
}
export const cachedPlaytime = async () => (await DB.kvGet('groupPtCache')) || null;

/* ---------- statistiques du groupe (avec copie locale pour consultation hors-ligne) ---------- */
export async function fetchStats() {
  const gs = await call('qcm_group_stats', { p_tz: -new Date().getTimezoneOffset() }, 12000);
  if (ident && gs.group && gs.group.code && gs.group.code !== ident.code) { ident = { ...ident, code: gs.group.code }; await DB.kvSet('cloud', ident); emit(); } // code renouvelé par un administrateur
  try { await DB.kvSet('groupCache', { at: Date.now(), data: gs }); } catch (e) { /* cache facultatif */ }
  return gs;
}
export const cachedStats = async () => (await DB.kvGet('groupCache')) || null;

/* ---------- course ---------- */
let prog = { timer: 0, race: null, answered: 0 };
export function raceProgress(race, answered) {
  if (!ident) return;
  prog.race = race; prog.answered = answered;
  if (prog.timer) return;
  prog.timer = setTimeout(async () => { prog.timer = 0; try { await call('qcm_race_progress', { p_race: prog.race, p_answered: prog.answered }, 6000); } catch (e) { /* hors-ligne : la note finale suffira */ } }, 2500);
}
// La note finale est d'abord mise de côté localement, puis envoyée : si la connexion tombe, elle partira à la reconnexion.
export async function raceFinish(p) {
  if (!ident) return null;
  clearTimeout(prog.timer); prog.timer = 0;
  await DB.kvSet('racePending', p);
  return flushRace();
}
let flushing = null;
export function flushRace() { return flushing || (flushing = doFlushRace().finally(() => { flushing = null; })); } // un seul envoi à la fois
async function doFlushRace() {
  const p = await DB.kvGet('racePending'); if (!p || !ident) return null;
  try {
    const r = await call('qcm_race_finish', { p_race: p.race, p_score: p.score, p_answered: p.answered, p_elapsed_ms: p.elapsed }, 10000);
    await DB.kvDel('racePending'); return r;
  } catch (e) {
    if (e.status >= 400 && e.status < 500) await DB.kvDel('racePending'); // refus définitif du serveur (course fermée, inconnue, appareil exclu…) : inutile de réessayer
    // hors-ligne ou serveur indisponible : on garde la note et on réessaiera
    return null;
  }
}
