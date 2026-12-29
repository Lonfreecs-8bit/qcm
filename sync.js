// Synchro iPad ↔ Mac chiffrée de bout en bout.
// Un code de synchro (20 caractères) est saisi sur chaque appareil. Il ne quitte jamais l'appareil : on en tire, par PBKDF2,
// une clé AES-GCM, un identifiant de boîte anonyme et un jeton d'écriture. Le serveur ne voit que l'identifiant et des données illisibles.
// Chaque synchro : on récupère la dernière version, on la fusionne avec la nôtre (sans doublon, sans rien perdre), et on renvoie le résultat.
// Les thèmes perso (images de plusieurs Mo) ont leur propre copie, transférée seulement quand un thème change ; la copie principale n'en garde que la signature (themeSig).
// Un appareil neuf récupère tout avec le même code : la base de QCM et les thèmes du marché ont aussi leur copie à part, et les réglages de l'appareil (DEV) voyagent dans la copie principale.
// Les suppressions sont mémorisées (« pierres tombales ») pour qu'une session supprimée sur un appareil ne revienne pas depuis l'autre.
import { mergePurchases, mergeCustom, setLift, levelOf } from './themes.js';
import { mergeOwned } from './market.js';
import { mergeNote } from './study.js';
import * as Errors from './errors.js';
import { mergeReports } from './reports.js';
import { mergeChests } from './loot.js';
import { merge as mergePlaytime } from './playtime.js';

const ALPHA = 'ABCDEFGHJKMNPQRSTVWXYZ23456789'; // 30 caractères, sans I L O U 0 1
export const normCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
export const validCode = s => { const c = normCode(s); return c.length === 20 && [...c].every(ch => ALPHA.includes(ch)); };
export const showCode = s => normCode(s).replace(/(.{4})(?=.)/g, '$1-');
export function newCode() { const b = new Uint8Array(20); crypto.getRandomValues(b); return [...b].map(x => ALPHA[x % 30]).join(''); }

/* ---------- clés ---------- */
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
export async function deriveKeys(code) {
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode('qcm-pro:' + normCode(code)), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('qcm-pro-sync-v1'), iterations: 150000 }, raw, 768));
  const key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return { key, box: hex(bits.slice(32, 64)), auth: hex(bits.slice(64, 96)) };
}
/* ---------- chiffrement (et compression quand le navigateur sait le faire) ---------- */
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function gz(u8, dir) {
  const S = dir ? CompressionStream : DecompressionStream, st = new Blob([u8]).stream().pipeThrough(new S('gzip'));
  return new Uint8Array(await new Response(st).arrayBuffer());
}
export async function seal(obj, key) {
  let data = new TextEncoder().encode(JSON.stringify(obj)), z = 0;
  if (typeof CompressionStream !== 'undefined') { data = await gz(data, true); z = 1; }
  const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data));
  const out = new Uint8Array(2 + 12 + ct.length); out[0] = 1; out[1] = z; out.set(iv, 2); out.set(ct, 14);
  return b64(out);
}
export async function open(blob, key) {
  const u8 = unb64(blob); if (u8[0] !== 1) throw new Error('version');
  let data = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8.slice(2, 14) }, key, u8.slice(14)));
  if (u8[1] === 1) data = await gz(data, false);
  return JSON.parse(new TextDecoder().decode(data));
}

/* ---------- fusion (pure, testée) ---------- */
const akey = a => `${a.itemId}|${a.ts}`, tkey = t => `${t.itemId}|${t.l}|${t.ts}`;
const better = (a, b) => ((b.status === 'done') - (a.status === 'done')) || ((b.answered || 0) - (a.answered || 0)) || ((b.updatedTs || 0) - (a.updatedTs || 0));
const latest = (a, b) => (!a ? b : !b ? a : (b.ts || 0) > (a.ts || 0) ? b : a);
const union = (a = [], b = [], k) => { const m = new Map(); for (const x of [...a, ...b]) if (x && !m.has(k(x))) m.set(k(x), x); return [...m.values()]; };
export function merge(A, B) {
  A = A || {}; B = B || {};
  const tomb = { sessions: [...new Set([...(A.tomb?.sessions || []), ...(B.tomb?.sessions || [])])], attempts: [...new Set([...(A.tomb?.attempts || []), ...(B.tomb?.attempts || [])])], resetTs: Math.max(A.tomb?.resetTs || 0, B.tomb?.resetTs || 0) };
  const ds = new Set(tomb.sessions), da = new Set(tomb.attempts), alive = ts => !(tomb.resetTs && ts < tomb.resetTs);
  const attempts = union(A.attempts, B.attempts, akey).filter(a => !da.has(akey(a)) && alive(a.ts)).sort((x, y) => x.ts - y.ts);
  const sm = new Map(); for (const s of [...(A.sessions || []), ...(B.sessions || [])]) { if (!s || ds.has(s.id) || !alive(s.createdTs || s.updatedTs || 0)) continue; const o = sm.get(s.id); if (!o || better(o, s) > 0) sm.set(s.id, s); }
  const nm = new Map(); for (const n of [...(A.notes || []), ...(B.notes || [])]) if (n && n.id) nm.set(n.id, mergeNote(nm.get(n.id), n));
  return {
    v: 1, ts: Math.max(A.ts || 0, B.ts || 0), tomb, attempts, sessions: [...sm.values()], notes: [...nm.values()],
    tf: union(A.tf, B.tf, tkey).filter(t => alive(t.ts)), purchases: mergePurchases(A.purchases || [], B.purchases || []), customThemes: mergeCustom(A.customThemes || [], B.customThemes || []),
    questsDone: union(A.questsDone, B.questsDone, q => q.id), focusLog: union(A.focusLog, B.focusLog, f => f.start + '|' + f.end).sort((x, y) => x.end - y.end), reports: mergeReports(A.reports, B.reports), chests: mergeChests(A.chests, B.chests), playtime: mergePlaytime(A.playtime, B.playtime, tomb.resetTs),
    doudou: latest(A.doudou, B.doudou), plan: latest(A.plan, B.plan), pipe: latest(A.pipe, B.pipe), profile: latest(A.profile, B.profile), showcase: latest(A.showcase, B.showcase), settings: latest(A.settings, B.settings), barColors: latest(A.barColors, B.barColors),
    lastExam: (A.lastExam && B.lastExam) ? (A.lastExam.ts >= B.lastExam.ts ? A.lastExam : B.lastExam) : (A.lastExam || B.lastExam || null),
  };
}
// Empreinte légère pour savoir si deux instantanés diffèrent (évite un envoi inutile).
export const digest = s => [s.attempts.length, s.sessions.length, s.notes.length, s.tf.length, s.purchases.length, s.customThemes.length, s.questsDone.length, s.focusLog.length, (s.reports || []).length, (s.reports || []).reduce((t, x) => t + (x.u || 0), 0), (s.chests || []).length, (s.chests || []).reduce((t, x) => t + (x.open || 0) + (x.n || 0), 0), (s.playtime || []).length, (s.playtime || []).reduce((t, x) => t + (x.ms || 0), 0),
  s.tomb.sessions.length, s.tomb.attempts.length, s.tomb.resetTs, s.attempts.length ? s.attempts[s.attempts.length - 1].ts : 0,
  s.sessions.reduce((t, x) => t + (x.updatedTs || 0) + (x.answered || 0), 0), s.notes.reduce((t, x) => t + (x.ts || 0), 0), s.customThemes.reduce((t, x) => t + (x.updatedTs || 0), 0),
  s.doudou && s.doudou.ts, s.plan && s.plan.ts, s.pipe && s.pipe.ts, s.profile && s.profile.ts, s.showcase && s.showcase.ts, s.settings && s.settings.ts, s.barColors && s.barColors.ts, s.lastExam && s.lastExam.ts].join(',');

/* ---------- branchement sur l'app ---------- */
let C = null;
export const init = ctx => { C = ctx; Z.st = Z.keys = null; };
const Z = { st: null, keys: null, running: null, timer: 0 };
export async function state() { if (!Z.st) Z.st = (await C.DB.kvGet('syncState')) || { on: false }; return Z.st; }
async function saveState(p) { Z.st = { ...(await state()), ...p }; await C.DB.kvSet('syncState', Z.st); C.onState && C.onState(Z.st); }
const sha = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
async function keys() { const st = await state(); if (!st.on || !st.code) return null; if (!Z.keys || Z.keys.code !== st.code) { const d = await deriveKeys(st.code); Z.keys = { code: st.code, ...d, themeBox: await sha(d.box + ':themes'), baseBox: await sha(d.box + ':base') }; } return Z.keys; }
const themeSig = l => l.map(t => t.id + ':' + t.updatedTs).sort().join();
export async function enable(code) { if (!validCode(code)) throw new Error('code'); Z.keys = null; await saveState({ on: true, code: normCode(code), rev: 0, last: 0, themeSize: 0, restore: true, reload: false, dev: null, baseSig: null, error: null }); return syncNow(true); }
export async function disable() { Z.keys = null; await saveState({ on: false, code: null, rev: 0, error: null }); }
export async function eraseRemote() { const k = await keys(); if (!k) return; for (const b of [k.box, k.themeBox, k.baseBox]) await C.rpc('qcm_sync_delete', { p_box: b, p_auth: k.auth }); await saveState({ rev: 0 }); }
// Suppressions à propager.
export async function tomb(patch) {
  const t = (await C.DB.kvGet('syncTomb')) || { sessions: [], attempts: [], resetTs: 0 };
  if (patch.sessions) t.sessions = [...new Set([...t.sessions, ...patch.sessions])];
  if (patch.attempts) t.attempts = [...new Set([...t.attempts, ...patch.attempts])];
  if (patch.resetTs) t.resetTs = Math.max(t.resetTs || 0, patch.resetTs);
  await C.DB.kvSet('syncTomb', t);
}
export async function snapshot() {
  const DB = C.DB, kv = k => DB.kvGet(k);
  const settings = (await kv('settings')) || {}, showcase = await kv('showcase');
  return {
    v: 1, ts: Date.now(), tomb: (await kv('syncTomb')) || { sessions: [], attempts: [], resetTs: 0 },
    attempts: await DB.getAll('attempts'), sessions: await DB.sessAll(), notes: await DB.getAll('notes'), tf: await DB.getAll('tf'),
    purchases: (await kv('purchases')) || [], customThemes: (await kv('customThemes')) || [], questsDone: (await kv('questsDone')) || [], focusLog: (await kv('focusLog')) || [], reports: (await kv('reports')) || [], chests: (await kv('chests')) || [], playtime: (await kv('playtime')) || [],
    doudou: (await kv('doudou')) || null, plan: (await kv('plan')) || null, pipe: (await kv('pipe')) || null, profile: (await kv('profile')) || null, showcase: showcase ? { ids: showcase, ts: (await kv('showcaseTs')) || 0 } : null,
    settings: { examDate: settings.examDate, retention: settings.retention, ts: settings.ts || 0 }, barColors: (await kv('barColors')) || null, lastExam: (await kv('lastExam')) || null,
  };
}
// Écrit dans la base locale ce que la fusion apporte (en une transaction), puis recharge l'app si besoin.
async function apply(local, merged) {
  const ops = [], kvp = (key, val) => ops.push({ store: 'kv', put: val, key });
  const la = new Set(local.attempts.map(akey)), ma = new Set(merged.attempts.map(akey));
  let changed = false, attemptsChanged = false;
  // Une réponse donnée pendant la synchro (après la lecture de « local ») ne doit pas être effacée par la réécriture ci-dessous.
  for (const a of await C.DB.getAll('attempts')) if (!la.has(akey(a)) && !ma.has(akey(a))) { merged.attempts.push(a); ma.add(akey(a)); }
  if (merged.attempts.length !== local.attempts.length || merged.attempts.some(a => !la.has(akey(a))) || local.attempts.some(a => !ma.has(akey(a)))) {
    ops.push({ store: 'attempts', clear: true }); merged.attempts.forEach(a => ops.push({ store: 'attempts', put: a })); attemptsChanged = changed = true;
  }
  const lt = new Set(local.tf.map(tkey)), mt = new Set(merged.tf.map(tkey));
  for (const t of await C.DB.getAll('tf')) if (!lt.has(tkey(t)) && !mt.has(tkey(t))) merged.tf.push(t);
  if (merged.tf.length !== local.tf.length || merged.tf.some(t => !lt.has(tkey(t)))) { ops.push({ store: 'tf', clear: true }); merged.tf.forEach(t => ops.push({ store: 'tf', put: t })); changed = true; }
  const ls = new Map(local.sessions.map(s => [s.id, s])), ms = new Set(merged.sessions.map(s => s.id));
  for (const s of merged.sessions) { const o = ls.get(s.id); if (!o || JSON.stringify(o) !== JSON.stringify(s)) { kvp('sess:' + s.id, { ...s, kind: 'session' }); changed = true; } }
  for (const s of local.sessions) if (!ms.has(s.id)) { ops.push({ store: 'kv', del: 'sess:' + s.id }); changed = true; }
  const ln = new Map(local.notes.map(n => [n.id, n])); for (const n of merged.notes) if (JSON.stringify(ln.get(n.id)) !== JSON.stringify(n)) { ops.push({ store: 'notes', put: n }); changed = true; }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const [k, v] of [['purchases', merged.purchases], ['customThemes', merged.customThemes], ['questsDone', merged.questsDone], ['focusLog', merged.focusLog], ['reports', merged.reports || []], ['chests', merged.chests || []], ['playtime', merged.playtime || []]]) if (!same(local[k], v)) { kvp(k, v); changed = true; }
  if (merged.doudou && !same(local.doudou, merged.doudou)) { kvp('doudou', merged.doudou); changed = true; }
  if (merged.plan && !same(local.plan, merged.plan)) { kvp('plan', merged.plan); changed = true; }
  if (merged.pipe && !same(local.pipe, merged.pipe)) { kvp('pipe', merged.pipe); changed = true; }
  if (merged.profile && !same(local.profile, merged.profile)) { kvp('profile', merged.profile); changed = true; }
  if (merged.showcase && !same(local.showcase, merged.showcase)) { kvp('showcase', merged.showcase.ids); kvp('showcaseTs', merged.showcase.ts); changed = true; }
  if (merged.settings && merged.settings.ts > (local.settings.ts || 0)) { const cur = (await C.DB.kvGet('settings')) || {}; kvp('settings', { ...cur, examDate: merged.settings.examDate || cur.examDate, retention: merged.settings.retention || cur.retention, ts: merged.settings.ts }); changed = true; }
  if (merged.barColors && !same(local.barColors, merged.barColors)) { kvp('barColors', merged.barColors); changed = true; }
  if (merged.lastExam && !same(local.lastExam, merged.lastExam)) { kvp('lastExam', merged.lastExam); changed = true; }
  if (!same(local.tomb, merged.tomb)) kvp('syncTomb', merged.tomb);
  if (!ops.length) return false;
  await C.DB.transact(ops);
  // Plus ancienne réponse reçue de l'autre appareil : le curseur du groupe doit revenir jusque-là pour l'envoyer aussi.
  const got = [...merged.attempts.filter(a => !la.has(akey(a))), ...merged.tf.filter(t => !lt.has(tkey(t)))].map(x => x.ts);
  if (changed) await C.afterSync({ attemptsChanged, oldestTs: got.length ? got.reduce((m, t) => Math.min(m, t), Infinity) : null });
  return changed;
}
// Réglages propres à l'appareil : copiés en entier sur un appareil neuf quand on entre le code ; ailleurs, seulement ce qui manque et n'a pas été retiré ici.
const DEV = ['prefs', 'cloud', 'cloudToken', 'cloudPseudo', 'ptShare', 'barPresets', 'unlockAll', 'combo', 'marketGains', 'raceWins', 'duelWins', 'leagueBest', 'badgesSeen', 'questsGen'];
const js = JSON.stringify;
async function readDev() { const o = {}; for (const k of DEV) { const v = await C.DB.kvGet(k); if (v != null) o[k] = v; } return o; }
async function restoreDev(dev, first, prev) {
  const DB = C.DB, own = await readDev(), fresh = first && !(await DB.getAll('attempts')).length && !(await DB.getAll('items')).length;
  const todo = DEV.filter(k => dev[k] != null && (fresh || (own[k] == null && !(prev && prev[k] != null))) && js(dev[k]) !== js(own[k]));
  for (const k of todo) await DB.kvSet(k, dev[k]);
  if (todo.includes('prefs')) try { localStorage.removeItem('qcm-prefs'); } catch (e) { /* stockage local indisponible */ } // sinon il passerait avant les préférences récupérées
  if (todo.includes('cloud')) { await DB.kvSet('cloudToken', dev.cloud.token); for (const k of ['syncCursor', 'syncCursorTF']) await DB.kvSet(k, 0); } // même identité que le groupe récupéré
  setLift(levelOf(await DB.kvGet('unlockAll')) === 2); // avant la fusion des thèmes : sans cet accès, leurs grosses images seraient retirées
  if (todo.length) await saveState({ reload: true });
}
// Base de QCM et thèmes du marché : envoyés quand ils changent ici, téléchargés seulement par un appareil sans base.
const HASH = { items: null, h: '' };
const rank = i => (!Array.isArray(i.key) ? 0 : i.ksrc === 'claude' ? 1 : 2); // un corrigé du Tutorat n'est jamais écrasé
async function syncBase(k) {
  const DB = C.DB; let items = C.items(); if (!items.length) items = await DB.getAll('items');
  const meta = (await DB.kvGet('meta')) || null, owned = mergeOwned((await DB.kvGet('marketOwned')) || []);
  if (HASH.items !== items) { HASH.h = await sha(js(items)); HASH.items = items; }
  const sig = await sha(js([HASH.h, meta, owned.map(x => [x.id, !!x.data])]));
  if (items.length && sig === (await state()).baseSig) return;
  const r = (await C.rpc('qcm_sync_get', { p_box: k.baseBox, p_auth: k.auth }, 20000)) || {}, there = r.blob ? await open(r.blob, k.key) : null;
  if (!items.length) {
    if (!there) return;
    await DB.transact([...there.items.map(put => ({ store: 'items', put })), { store: 'kv', key: 'meta', put: there.meta }, { store: 'kv', key: 'marketOwned', put: mergeOwned(owned, there.owned) }]);
    return saveState({ reload: true });
  }
  const m = new Map(((there && there.items) || []).map(i => [i.id, i]));
  for (const i of items) if (!m.has(i.id) || rank(i) >= rank(m.get(i.id))) m.set(i.id, i);
  const doc = { items: [...m.values()].sort((a, b) => a.id.localeCompare(b.id)), meta: there && there.meta && there.items.length > items.length ? there.meta : meta, owned: mergeOwned((there && there.owned) || [], owned) };
  if (js(doc) !== js(there)) {
    const blob = await seal(doc, k.key); if (blob.length > LIMIT_CHARS) throw new Error('too_big');
    const w = await C.rpc('qcm_sync_put', { p_box: k.baseBox, p_auth: k.auth, p_rev: r.rev || 0, p_blob: blob }, 30000);
    if (!w || !w.ok) return; // un autre appareil vient d'écrire : on refera l'union à la prochaine synchro
  }
  await saveState({ baseSig: sig });
}
// Une synchro complète. Renvoie { ok, changed } ; les erreurs sont gardées dans l'état (affichées dans Réglages).
export function syncNow(first = false) { return Z.running || (Z.running = run(first).finally(() => { Z.running = null; })); }
async function run(first) {
  const st = await state(); if (!st.on) return { ok: false };
  if (!navigator.onLine) { await saveState({ error: 'offline' }); return { ok: false }; }
  try {
    const k = await keys(), r = await syncMain(k); if (!r.ok) return r;
    await syncBase(k);
    const { reload } = await state(); await saveState({ restore: false, reload: false }); if (reload) C.onRestored();
    return r;
  } catch (e) {
    const code = e.message === 'too_big' ? 'too_big' : /statement timeout|57014/i.test(String(e.message || e.code || '')) ? 'timeout' : /qcm_sync_(get|put)|function .* does not exist|PGRST202|404/i.test(String(e.message || e.code || '')) ? 'server_old' : e.message === 'auth' || e.code === 'auth' ? 'auth' : /decrypt|OperationError/i.test(String(e.name || e.message)) ? 'key' : (e.code || 'erreur');
    if (code !== 'offline') Errors.log(Errors.fromSyncState(code), code === 'erreur' ? `sync ${e.name} ${e.message}` : 'sync'); // cause réelle gardée dans le journal : une faute de code ne doit plus se cacher derrière « erreur »
    await saveState({ error: code }); return { ok: false, error: code };
  }
}
async function syncMain(k) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const remote = await C.rpc('qcm_sync_get', { p_box: k.box, p_auth: k.auth }, 20000);
    const main = remote && remote.blob ? await open(remote.blob, k.key) : null, sigIn = (main && main.themeSig) || '', legacy = (main && main.customThemes) || []; // legacy : thèmes écrits par une version de l'app d'avant la copie à part
    const { restore, dev: prev } = await state(); if (main && main.dev) await restoreDev(main.dev, restore, prev);
    const own = await readDev(), theirDev = (main && main.dev) || {}, dev = prev && main && main.dev ? { ...theirDev } : { ...own, ...theirDev }; // déjà échangé : ce qui manque à la copie a été retiré ailleurs, on ne le remet pas
    if (prev) for (const x of DEV) if (js(own[x]) !== js(prev[x])) dev[x] = own[x]; // seul ce qui a changé ici remplace la copie : deux appareils réglés différemment ne se répondent pas sans fin
    let local = await snapshot(), tr = null, there = []; // lu après le déchiffrement (long), pour ne rien manquer de ce qui est fait entre-temps
    if (themeSig(mergeCustom(local.customThemes, legacy)) !== sigIn) {
      tr = (await C.rpc('qcm_sync_get', { p_box: k.themeBox, p_auth: k.auth }, 20000)) || {};
      if (tr.blob) { there = await open(tr.blob, k.key); await saveState({ themeSize: tr.blob.length }); }
      local = await snapshot();
    }
    const theirs = { ...main, customThemes: tr ? mergeCustom(there, legacy) : local.customThemes };
    const merged = merge(local, theirs), sig = themeSig(merged.customThemes);
    const changed = await apply(local, merged);
    if (tr && sig !== themeSig(there)) { // avant la copie principale : sa signature ne doit jamais annoncer des thèmes pas encore envoyés
      const tb = await seal(merged.customThemes, k.key);
      if (tb.length > LIMIT_CHARS) { await saveState({ size: tb.length }); throw new Error('too_big'); }
      const r = await C.rpc('qcm_sync_put', { p_box: k.themeBox, p_auth: k.auth, p_rev: tr.rev || 0, p_blob: tb }, 30000);
      if (!r || !r.ok) continue;
      await saveState({ themeSize: tb.length });
    }
    if (main && sig === sigIn && DEV.every(x => js(dev[x]) === js(theirDev[x])) && digest(merge(theirs, merged)) === digest(theirs) && digest(theirs) === digest(merged)) { await saveState({ rev: remote.rev, last: Date.now(), error: null, dev: own }); return { ok: true, changed }; }
    const blob = await seal({ ...merged, customThemes: [], themeSig: sig, dev }, k.key);
    if (blob.length > LIMIT_CHARS) { await saveState({ size: blob.length }); throw new Error('too_big'); } // inutile d'envoyer : le serveur refuserait (16 Mo)
    const r = await C.rpc('qcm_sync_put', { p_box: k.box, p_auth: k.auth, p_rev: remote ? remote.rev || 0 : 0, p_blob: blob }, 30000);
    if (r && r.ok) { await saveState({ rev: r.rev, last: Date.now(), error: null, dev: own, size: Math.max(blob.length, (await state()).themeSize || 0) }); return { ok: true, changed }; }
    // quelqu'un a écrit entre-temps : on recommence avec la nouvelle version
  }
  await saveState({ error: 'busy' }); return { ok: false };
}
export function schedule(ms = 20000) { clearTimeout(Z.timer); Z.timer = setTimeout(() => { state().then(st => { if (st.on) syncNow(); }); }, ms); }
// Test de connexion : lit une boîte qui n'existe pas (aucune écriture, aucune donnée) et mesure le temps de réponse.
export async function ping() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, code: 'E-NET-OFFLINE' };
  const box = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join(''), t0 = Date.now();
  try { await C.rpc('qcm_sync_get', { p_box: box, p_auth: box.slice(0, 40) }, 15000); return { ok: true, ms: Date.now() - t0 }; }
  catch (e) { const code = Errors.classify(e, 'SYN'); Errors.log(code, 'test'); return { ok: false, code }; }
}
// Le serveur refuse au-delà de 16 000 000 caractères ; on s'arrête un peu avant.
export const LIMIT_CHARS = 15500000;
export const sizeText = n => !n ? '' : n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} Ko` : `${(n / 1048576).toFixed(1).replace('.', ',')} Mo`;
export const errorText = e => { const c = Errors.fromSyncState(e); return c ? Errors.text(c) : ''; };
