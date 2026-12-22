// Validation des fichiers importés, avec erreurs lisibles.
import { LETTERS } from './scoring.js';

// Champs affichés ou utilisés comme clés : type imposé. Un numéro de chapitre est un entier, jamais du texte (il finit dans du HTML).
const chNum = v => { const n = typeof v === 'string' && /^\d{1,3}$/.test(v.trim()) ? +v : v; return Number.isInteger(n) && n > 0 && n < 1000 ? n : null; };
const txt = (v, max) => (v == null ? v : String(v).slice(0, max));
export function cleanItem(it) {
  const o = { ...it };
  if (it.tut != null) { if (typeof it.tut !== 'object' || Array.isArray(it.tut)) delete o.tut; else { o.tut = { ...it.tut, name: txt(it.tut.name, 200) || '' }; const c = chNum(it.tut.ch); if (c) o.tut.ch = c; else delete o.tut.ch; } }
  for (const k of ['blk', 'src', 'exam']) if (o[k] != null) o[k] = txt(o[k], 120);
  if (o.n != null && typeof o.n !== 'number') o.n = txt(o.n, 12);
  if (o.flags != null && !Array.isArray(o.flags)) delete o.flags;
  return o;
}
export const cleanChapters = list => (Array.isArray(list) ? list : []).map(c => (c && typeof c === 'object' && chNum(c.n) ? { ...c, n: chNum(c.n), name: txt(c.name, 200) || '' } : null)).filter(Boolean);
export const cleanBlocks = b => (b && typeof b === 'object' && !Array.isArray(b) ? Object.fromEntries(Object.entries(b).filter(([k]) => /^[\p{L}\p{N}_ -]{1,32}$/u.test(k)).map(([k, v]) => [k, txt(v, 120)])) : {});

export function validateBase(doc) {
  const errors = [];
  if (!doc || typeof doc !== 'object') return { ok: false, errors: ['Le fichier n\'est pas un objet JSON.'], items: [] };
  if (doc.kind !== 'qcm-base') errors.push('Champ "kind" attendu : "qcm-base".');
  if (doc.schemaVersion !== 1) errors.push(`schemaVersion ${doc.schemaVersion} non pris en charge (attendu : 1).`);
  if (!Array.isArray(doc.items)) { errors.push('Champ "items" manquant.'); return { ok: false, errors, items: [] }; }
  if (doc.exam != null && (typeof doc.exam !== 'object' || Array.isArray(doc.exam) || !Object.values(doc.exam).length
    || Object.values(doc.exam).some(n => !Number.isInteger(n) || n < 1))) errors.push('Champ "exam" invalide : attendu { "bloc": nombre entier ≥ 1, … }.');
  const seen = new Set(), items = [];
  doc.items.forEach((it, i) => {
    const where = `QCM n°${i + 1}${it && it.id ? ' (' + it.id + ')' : ''}`;
    const bad = m => errors.push(`${where} : ${m}`);
    if (!it || typeof it.id !== 'string' || !it.id) return bad('identifiant manquant.');
    if (seen.has(it.id)) return bad('identifiant en double.');
    if (typeof it.q !== 'string' || !it.q) return bad('énoncé manquant.');
    if (!it.p || LETTERS.some(l => typeof it.p[l] !== 'string')) return bad('il faut 5 propositions A à E.');
    if (it.key != null && (!Array.isArray(it.key) || it.key.some(l => !LETTERS.includes(l)))) return bad('"key" doit être une liste de lettres A–E.');
    seen.add(it.id); items.push(cleanItem(it));
  });
  return { ok: errors.length === 0, errors, items };
}

// Corrections : liste ou JSONL de {id, bonnes_reponses_claude:[...]} (ou {id,key:[...]})
export function parseCorrections(text) {
  const out = [], errors = [];
  let rows;
  try { const j = JSON.parse(text); rows = Array.isArray(j) ? j : [j]; }
  catch { rows = text.split(/\r?\n/).filter(l => l.trim()).map((l, i) => { try { return JSON.parse(l); } catch { errors.push(`Ligne ${i + 1} illisible.`); return null; } }); }
  rows.forEach((r, i) => {
    if (!r) return;
    const key = r.bonnes_reponses_claude || r.key;
    if (!r.id || !Array.isArray(key) || key.some(l => !LETTERS.includes(l))) errors.push(`Correction n°${i + 1} invalide (id ou lettres).`);
    else out.push({ id: r.id, key, just: r.correction_claude || null });
  });
  return { ok: errors.length === 0, errors, corrections: out };
}

export function validateBackup(doc) {
  if (!doc || doc.kind !== 'qcm-backup' || doc.schemaVersion !== 1) return { ok: false, errors: ['Ce n\'est pas une sauvegarde de cette app.'] };
  if (!Array.isArray(doc.attempts)) return { ok: false, errors: ['Sauvegarde sans historique.'] };
  for (const k of ['state', 'notes', 'corrections']) if (doc[k] != null && !Array.isArray(doc[k])) return { ok: false, errors: [`Sauvegarde invalide : "${k}" doit être une liste.`] };
  if ((doc.state || []).some(s => !s || typeof s.id !== 'string') || (doc.notes || []).some(n => !n || typeof n.id !== 'string')) return { ok: false, errors: ['Sauvegarde invalide : entrée sans identifiant.'] };
  return { ok: true, errors: [] };
}
