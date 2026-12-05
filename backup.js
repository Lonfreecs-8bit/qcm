// Sauvegarde complète : construction du fichier, validation, et plan d'import (fusion ou remplacement).
// Fonctions pures : elles produisent une liste d'opérations pour DB.transact, sans rien écrire elles-mêmes.
import { replayState } from './analytics.js';
import { validateBase } from './validate.js';
import { mergePurchases, mergeCustom } from './themes.js';
import { mergeNote } from './study.js';
import { mergeReports, validateList } from './reports.js';
import { mergeChests, validChests } from './loot.js';
import { cleanColors, cleanPresets, colorsActive } from './suggest.js';
import { merge as mergePlaytime } from './playtime.js';

export const BACKUP_VERSION = 4; // 3 : achats de la boutique et thèmes perso ; 4 : Vrai/Faux, quêtes, focus, Doudou, planning, vitrine

export function buildBackup({ attempts, state, notes, settings, lastExam, sessions, pending, items, meta, purchases = [], customThemes = [], tf = [], questsDone = [], focusLog = [], doudou = null, plan = null, pipe = null, showcase = null, profile = null, reports = [], chests = [], barColors = null, barPresets = [], playtime = [], includeBase = true, now = Date.now() }) {
  const doc = {
    kind: 'qcm-backup', schemaVersion: BACKUP_VERSION, app: 'qcm-trainer', ts: now, settings, lastExam: lastExam || null,
    attempts, state, notes, sessions, purchases, customThemes, tf, questsDone, focusLog, doudou, plan, pipe, showcase, profile, reports, chests, barColors, barPresets, playtime,
    corrections: items.filter(i => i.ksrc === 'claude').map(i => ({ id: i.id, key: i.key })),
  };
  if (pending && pending.endAt && !pending.race) doc.examSession = { ...pending, pausedAt: undefined, leftMs: Math.max(0, pending.endAt - (pending.pausedAt || now)) };
  if (includeBase) { doc.items = items; doc.meta = meta || null; }
  return doc;
}

export function validateBackup(doc) {
  if (!doc || doc.kind !== 'qcm-backup' || ![1, 2, 3, 4].includes(doc.schemaVersion)) return { ok: false, errors: ['Ce n\'est pas une sauvegarde de cette app.'] };
  if (!Array.isArray(doc.attempts)) return { ok: false, errors: ['Sauvegarde sans historique.'] };
  if (doc.reports != null && !validateList(doc.reports)) return { ok: false, errors: ['Sauvegarde invalide : "reports" doit être une liste de signalements.'] };
  if (doc.chests != null && !validChests(doc.chests)) return { ok: false, errors: ['Sauvegarde invalide : "chests" doit être une liste de coffres.'] };
  for (const k of ['state', 'notes', 'corrections', 'sessions', 'items', 'purchases', 'customThemes', 'tf', 'questsDone', 'focusLog', 'playtime']) if (doc[k] != null && !Array.isArray(doc[k])) return { ok: false, errors: [`Sauvegarde invalide : "${k}" doit être une liste.`] };
  if (doc.attempts.some(a => !a || typeof a.itemId !== 'string' || typeof a.ts !== 'number' || typeof a.score !== 'number')) return { ok: false, errors: ['Sauvegarde invalide : une réponse est incomplète.'] };
  if ((doc.state || []).some(s => !s || typeof s.id !== 'string') || (doc.notes || []).some(n => !n || typeof n.id !== 'string')) return { ok: false, errors: ['Sauvegarde invalide : entrée sans identifiant.'] };
  if ((doc.sessions || []).some(s => !s || typeof s.id !== 'string' || !Array.isArray(s.ids) || !Array.isArray(s.ans))) return { ok: false, errors: ['Sauvegarde invalide : une session est incomplète.'] };
  const le = doc.lastExam;
  if (le != null && (typeof le !== 'object' || ['score', 'max', 'ts'].some(k => typeof le[k] !== 'number' || !isFinite(le[k])))) return { ok: false, errors: ['Sauvegarde invalide : "lastExam" est incomplet.'] };
  const st = doc.settings;
  if (st != null && (typeof st !== 'object' || Array.isArray(st) || (st.examDate != null && !/^\d{4}-\d\d-\d\d$/.test(st.examDate)))) return { ok: false, errors: ['Sauvegarde invalide : "settings" est incorrect.'] };
  return { ok: true, errors: [] };
}

// Ce que contient le fichier, pour l'aperçu avant import.
export function describeBackup(doc) {
  const att = doc.attempts.length, ts = doc.attempts.map(a => a.ts);
  return {
    attempts: att, sessions: (doc.sessions || []).length, notes: (doc.notes || []).length, items: (doc.items || []).length,
    exam: doc.examSession ? 1 : 0, purchases: (doc.purchases || []).length, customThemes: (doc.customThemes || []).length, first: att ? Math.min(...ts) : null, last: att ? Math.max(...ts) : null, ts: doc.ts || null, version: doc.schemaVersion,
  };
}

const akey = a => `${a.itemId}|${a.ts}`;
// Garde la version de la session qui a le plus avancé (puis la plus récente).
const better = (a, b) => ((b.status === 'done') - (a.status === 'done')) || ((b.answered || 0) - (a.answered || 0)) || ((b.updatedTs || 0) - (a.updatedTs || 0));

// local : { attempts, notes: Map, sessions: [], settings, meta, lastExam, pending, byId: Map, examDate }
// mode : 'merge' (ajoute ce qui manque, ne supprime rien) | 'replace' (remplace la progression par celle du fichier)
export function planImport(doc, local, mode, now = Date.now()) {
  const ops = [], sum = { attempts: 0, sessions: 0, notes: 0, items: 0, corrections: 0, purchases: 0, customThemes: 0 };
  const merge = mode === 'merge';
  const sessKey = id => 'sess:' + id;

  // 1. Base de QCM : on ajoute seulement les QCM absents (on n'écrase jamais un QCM existant).
  if (doc.items && doc.items.length) {
    const r = validateBase({ kind: 'qcm-base', schemaVersion: 1, items: doc.items });
    for (const it of r.items) if (!local.byId.has(it.id)) { ops.push({ store: 'items', put: it }); sum.items++; }
    if (doc.meta && !local.meta) ops.push({ store: 'kv', put: doc.meta, key: 'meta' });
  }

  // 2. Réponses et répétition espacée.
  let attempts;
  if (merge) {
    const seen = new Set(local.attempts.map(akey)), add = [];
    for (const a of doc.attempts) { const k = akey(a); if (!seen.has(k)) { seen.add(k); add.push(a); } }
    add.forEach(a => ops.push({ store: 'attempts', put: a })); sum.attempts = add.length;
    attempts = local.attempts.concat(add);
    ops.push({ store: 'state', clear: true }); replayState(attempts, local.examDate, local.retention).forEach(s => ops.push({ store: 'state', put: s }));
  } else {
    ops.push({ store: 'attempts', clear: true }); doc.attempts.forEach(a => ops.push({ store: 'attempts', put: a })); sum.attempts = doc.attempts.length;
    ops.push({ store: 'state', clear: true });
    (doc.state && doc.state.length && doc.state.every(x => x && x.s > 0) ? doc.state : replayState(doc.attempts, local.examDate, local.retention)).forEach(s => ops.push({ store: 'state', put: s }));
  }

  // 3. Notes de page.
  if (merge) { for (const n of doc.notes || []) { if (!n || typeof n.id !== 'string') continue; const cur = local.notes.get(n.id), m = mergeNote(cur, n); if (JSON.stringify(m) !== JSON.stringify(cur)) { ops.push({ store: 'notes', put: m }); sum.notes++; } } }
  else { ops.push({ store: 'notes', clear: true }); (doc.notes || []).forEach(n => { ops.push({ store: 'notes', put: n }); sum.notes++; }); }

  // 4. Historique des sessions.
  const localById = new Map(local.sessions.map(s => [s.id, s]));
  for (const s of doc.sessions || []) {
    const mine = localById.get(s.id);
    if (!merge || !mine || better(mine, s) > 0) { ops.push({ store: 'kv', put: { ...s, kind: 'session' }, key: sessKey(s.id) }); if (!mine) sum.sessions++; }
  }
  if (!merge) { const inDoc = new Set((doc.sessions || []).map(s => s.id)); local.sessions.forEach(s => { if (!inDoc.has(s.id)) ops.push({ store: 'kv', del: sessKey(s.id) }); }); }

  // 5. Divers.
  if (doc.lastExam && (!merge || !local.lastExam || doc.lastExam.ts > local.lastExam.ts)) ops.push({ store: 'kv', put: doc.lastExam, key: 'lastExam' });
  if (!merge && doc.settings) ops.push({ store: 'kv', put: doc.settings, key: 'settings' });
  const have = id => local.byId.get(id) || (doc.items || []).find(i => i.id === id);
  for (const c of doc.corrections || []) {
    const it = have(c.id); if (!it || !Array.isArray(c.key)) continue;
    if (Array.isArray(it.key) && it.ksrc !== 'claude') continue; // jamais écraser un corrigé du Tutorat
    ops.push({ store: 'items', put: { ...it, key: c.key, ksrc: 'claude' } }); sum.corrections++;
  }
  if (doc.examSession && doc.examSession.leftMs > 0 && !doc.examSession.race && !local.pending) {
    const { leftMs, ...rest } = doc.examSession;
    ops.push({ store: 'kv', put: { ...rest, endAt: now + leftMs }, key: 'examSession' }); sum.exam = 1;
  }
  // 6. Boutique : les achats et les thèmes perso sont toujours réunis (même en « Remplacer ») : un thème payé n'est jamais perdu,
  // et un thème acheté sur les deux appareils n'est compté qu'une fois.
  const lp = local.purchases || [], lc = local.customThemes || [];
  if ((doc.purchases || []).length) { const m = mergePurchases(lp, doc.purchases); sum.purchases = m.length - mergePurchases(lp).length; if (sum.purchases) ops.push({ store: 'kv', put: m, key: 'purchases' }); }
  if ((doc.customThemes || []).length) {
    const before = mergeCustom(lc), m = mergeCustom(lc, doc.customThemes);
    sum.customThemes = m.length - before.length;
    if (JSON.stringify(m) !== JSON.stringify(before)) ops.push({ store: 'kv', put: m, key: 'customThemes' });
  }
  // 7. Version 4 : cartes Vrai/Faux, quêtes, focus (réunis), Doudou, planning, vitrine (la version la plus récente gagne).
  const tk = t => `${t.itemId}|${t.l}|${t.ts}`, lt = new Set((local.tf || []).map(tk));
  const newTf = (doc.tf || []).filter(t => t && typeof t.itemId === 'string' && typeof t.ts === 'number' && !lt.has(tk(t)));
  if (!merge && doc.tf) { ops.push({ store: 'tf', clear: true }); [...(local.tf || []), ...newTf].forEach(t => ops.push({ store: 'tf', put: t })); }
  else newTf.forEach(t => ops.push({ store: 'tf', put: t }));
  sum.tf = newTf.length;
  const uni = (a, b, k) => { const m = new Map(); for (const x of [...(a || []), ...(b || [])]) if (x && !m.has(k(x))) m.set(k(x), x); return [...m.values()]; };
  if ((doc.questsDone || []).length) { const m = uni(local.questsDone, doc.questsDone, q => q.id); if (m.length !== (local.questsDone || []).length) ops.push({ store: 'kv', put: m, key: 'questsDone' }); }
  if ((doc.focusLog || []).length) { const m = uni(local.focusLog, doc.focusLog, f => f.start + '|' + f.end); if (m.length !== (local.focusLog || []).length) ops.push({ store: 'kv', put: m.sort((x, y) => x.end - y.end), key: 'focusLog' }); }
  if ((doc.reports || []).length) { const m = mergeReports(local.reports, doc.reports); if (JSON.stringify(m) !== JSON.stringify(local.reports || [])) ops.push({ store: 'kv', put: m, key: 'reports' }); } // jamais effacés, même en « Remplacer »
  if ((doc.chests || []).length) { const m = mergeChests(local.chests, doc.chests); if (JSON.stringify(m) !== JSON.stringify(local.chests || [])) ops.push({ store: 'kv', put: m, key: 'chests' }); } // coffres ouverts, gels utilisés, boss vaincus : jamais perdus
  if ((doc.playtime || []).length) { const m = mergePlaytime(local.playtime, doc.playtime); if (JSON.stringify(m) !== JSON.stringify(mergePlaytime(local.playtime))) ops.push({ store: 'kv', put: m, key: 'playtime' }); } // temps de jeu : réuni, jamais perdu
  const newer = (a, b) => b && (!a || (b.ts || 0) > (a.ts || 0));
  if (newer(local.doudou, doc.doudou)) ops.push({ store: 'kv', put: doc.doudou, key: 'doudou' });
  if (newer(local.plan, doc.plan)) ops.push({ store: 'kv', put: doc.plan, key: 'plan' });
  if (newer(local.pipe, doc.pipe)) ops.push({ store: 'kv', put: doc.pipe, key: 'pipe' });
  if (doc.profile && typeof doc.profile === 'object' && newer(local.profile, doc.profile)) ops.push({ store: 'kv', put: doc.profile, key: 'profile' });
  if (doc.showcase && Array.isArray(doc.showcase.ids) && newer(local.showcase, doc.showcase)) { ops.push({ store: 'kv', put: doc.showcase.ids.slice(0, 3), key: 'showcase' }); ops.push({ store: 'kv', put: doc.showcase.ts, key: 'showcaseTs' }); }
  if (doc.barColors && typeof doc.barColors === 'object') { const c = cleanColors(doc.barColors); if (colorsActive(c) && c.ts > ((local.barColors && local.barColors.ts) || 0)) ops.push({ store: 'kv', put: c, key: 'barColors' }); }
  if (Array.isArray(doc.barPresets) && doc.barPresets.length) { const have = cleanPresets(local.barPresets), ids = new Set(have.map(p => p.id)), m = cleanPresets([...have, ...cleanPresets(doc.barPresets).filter(p => !ids.has(p.id))]); if (m.length !== have.length) ops.push({ store: 'kv', put: m, key: 'barPresets' }); }
  return { ops, sum };
}
