// Jetons de couleur personnalisables : liste, stockage versionné (migré), import / export JSON validé, modèles personnels.
// Module PUR (aucun DOM) : l'écran « Couleurs » (colorui.js) et l'application des variables CSS passent par ici.
import { normHex, PALETTE_KEYS, parseColor } from './colorlab.js';
import { PRESET_DEFS, presetTokens } from './colorpresets.js';

export const STORE_VERSION = 2, MAX_USER_PRESETS = 30, MAX_NAME = 40, MAX_JSON = 65536;
export const GROUPS = [['surf', 'Surfaces et traits'], ['text', 'Textes'], ['acc', 'Accent et progression'], ['sem', 'Réussite, erreur, attention'], ['combo', 'Combos et récompenses']];
const L = (id, label, group, extra = {}) => ({ id, css: '--' + id, label, group, ...extra });
export const TOKENS = [
  L('bg', 'Fond', 'surf'), L('s1', 'Cartes', 'surf'), L('s2', 'Cartes en relief', 'surf'), L('line', 'Traits fins', 'surf'), L('line2', 'Traits marqués', 'surf'),
  L('tx', 'Texte', 'text'), L('mut', 'Texte secondaire', 'text'), L('dim', 'Texte discret', 'text'),
  L('acc', 'Accent (boutons, liens)', 'acc'), L('on-acc', 'Texte sur l\'accent', 'acc'), L('bar-fill', 'Barres de progression : remplissage', 'acc', { fallback: 'acc' }), L('bar-track', 'Barres de progression : piste', 'acc', { fallback: 'line' }),
  L('xp', 'Points d\'expérience', 'acc', { fallback: 'acc' }), L('gauge', 'Jauges circulaires', 'acc', { fallback: 'acc' }),
  L('ok', 'Réussite', 'sem'), L('ok-bg', 'Réussite : fond', 'sem'), L('ok-line', 'Réussite : trait', 'sem'), L('ko', 'Erreur', 'sem'), L('ko-bg', 'Erreur : fond', 'sem'), L('ko-line', 'Erreur : trait', 'sem'),
  L('wa', 'Attention', 'sem'), L('wa-bg', 'Attention : fond', 'sem'), L('wa-line', 'Attention : trait', 'sem'),
  L('combo', 'Combo : kanji et lueur', 'combo', { fallback: 'wa' }), L('hanko', 'Combo : tampon hanko', 'combo', { fallback: 'ko' }), L('sakura', 'Combo : pétales', 'combo', { fallback: 'acc' }),
];
export const TOKEN_IDS = TOKENS.map(t => t.id);
export const byId = id => TOKENS.find(t => t.id === id) || null;
export const isToken = id => typeof id === 'string' && TOKEN_IDS.includes(id);
for (const k of PALETTE_KEYS) if (!isToken(k)) throw new Error('jeton manquant : ' + k);

// Un jeton est une couleur pleine : la transparence est refusée.
const opaque = v => { if (typeof v !== 'string') return null; const c = parseColor(v); return c && c.a >= 1 ? normHex(v) : null; };
const empty = () => ({ v: STORE_VERSION, dark: {}, light: {}, presets: [] });
const cleanMap = (m, rejected, mode) => {
  const out = {}; if (!m || typeof m !== 'object' || Array.isArray(m)) return out;
  for (const [k, v] of Object.entries(m)) {
    if (!isToken(k)) { if (rejected) rejected.push({ id: k, mode, value: String(v).slice(0, 40), code: 'E-THM-001', why: 'jeton inconnu' }); continue; }
    const h = opaque(v);
    if (h) out[k] = h; else if (rejected) rejected.push({ id: k, mode, value: String(v).slice(0, 40), code: 'E-THM-001' });
  }
  return out;
};
const cleanName = n => (typeof n === 'string' ? n.replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME) : '');
function cleanPresets(list, rejected) {
  const out = [], seen = new Set();
  for (const p of Array.isArray(list) ? list : []) {
    if (out.length >= MAX_USER_PRESETS) break;
    if (!p || typeof p !== 'object') continue;
    const name = cleanName(p.name), mode = p.mode === 'light' ? 'light' : 'dark', tokens = cleanMap(p.tokens, rejected, mode);
    let id = typeof p.id === 'string' && /^u[a-z0-9]{1,16}$/.test(p.id) ? p.id : null;
    if (!name || !Object.keys(tokens).length) continue;
    if (!id || seen.has(id)) id = nextId([...out], 0);
    seen.add(id); out.push({ id, name, mode, tokens, ts: Number.isFinite(+p.ts) ? Math.max(0, Math.floor(+p.ts)) : 0 });
  }
  return out;
}
function nextId(presets, now) { let n = Math.max(0, Math.floor(now)).toString(36), id = 'u' + n.slice(-10); let k = 0; while (presets.some(p => p.id === id)) id = 'u' + n.slice(-8) + (++k).toString(36); return id; }

// Migration : accepte tout (null, texte JSON, ancien format) et renvoie TOUJOURS un stockage v2 valide.
//  v0/v1 (sans « v » ou v = 1) : { tokens: {...} } ou table à plat { jeton: '#hex' } appliquée aux deux modes.
export function migrate(raw) {
  let r = raw; if (typeof r === 'string') { try { r = JSON.parse(r); } catch (e) { return { store: empty(), from: null, rejected: [] }; } }
  const rejected = [];
  if (!r || typeof r !== 'object' || Array.isArray(r)) return { store: empty(), from: null, rejected };
  const from = Number.isInteger(r.v) ? r.v : 0;
  if (from > STORE_VERSION) { // venu d'une version plus récente : on garde ce qu'on comprend
    return { store: { ...empty(), dark: cleanMap(r.dark, rejected, 'dark'), light: cleanMap(r.light, rejected, 'light'), presets: cleanPresets(r.presets, rejected) }, from, rejected };
  }
  if (from >= 2) return { store: { v: STORE_VERSION, dark: cleanMap(r.dark, rejected, 'dark'), light: cleanMap(r.light, rejected, 'light'), presets: cleanPresets(r.presets, rejected) }, from, rejected };
  const flat = r.tokens && typeof r.tokens === 'object' ? r.tokens : Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'v'));
  const m = cleanMap(flat, rejected, 'dark');
  return { store: { v: STORE_VERSION, dark: { ...m }, light: { ...m }, presets: [] }, from, rejected };
}

export const effective = (store, mode) => ({ ...(store[mode === 'light' ? 'light' : 'dark'] || {}) });
export const hasOverrides = (store, mode) => Object.keys(effective(store, mode)).length > 0;
export function setToken(store, mode, id, value) {
  if (!isToken(id)) return { store, error: 'E-THM-001' };
  const h = opaque(value); if (!h) return { store, error: 'E-THM-001' };
  const m = mode === 'light' ? 'light' : 'dark'; if (store[m][id] === h) return { store, error: null };
  return { store: { ...store, [m]: { ...store[m], [id]: h } }, error: null };
}
export function resetToken(store, mode, id) { const m = mode === 'light' ? 'light' : 'dark'; if (!(id in store[m])) return store; const c = { ...store[m] }; delete c[id]; return { ...store, [m]: c }; }
export const resetAll = (store, mode) => (mode ? { ...store, [mode === 'light' ? 'light' : 'dark']: {} } : { ...store, dark: {}, light: {} });
// Applique un jeu complet de jetons (modèle ou palette suggérée) : remplace la personnalisation du mode.
export function applyTokens(store, mode, tokens) { const rej = []; const m = cleanMap(tokens, rej, mode); return { store: { ...store, [mode === 'light' ? 'light' : 'dark']: m }, rejected: rej }; }

/* ---------- modèles personnels ---------- */
export function savePreset(store, name, mode, tokens, now = 0) {
  const n = cleanName(name); if (!n) return { store, error: 'E-THM-002', why: 'nom vide' };
  if (store.presets.length >= MAX_USER_PRESETS) return { store, error: 'E-THM-002', why: 'trop de modèles' };
  const t = cleanMap(tokens, null, mode); if (!Object.keys(t).length) return { store, error: 'E-THM-002', why: 'aucune couleur' };
  const p = { id: nextId(store.presets, now), name: n, mode: mode === 'light' ? 'light' : 'dark', tokens: t, ts: Math.max(0, Math.floor(now)) };
  return { store: { ...store, presets: [...store.presets, p] }, preset: p, error: null };
}
export function renamePreset(store, id, name) { const n = cleanName(name); if (!n) return { store, error: 'E-THM-002' }; if (!store.presets.some(p => p.id === id)) return { store, error: 'E-THM-002' }; return { store: { ...store, presets: store.presets.map(p => (p.id === id ? { ...p, name: n } : p)) }, error: null }; }
export function deletePreset(store, id) { return { ...store, presets: store.presets.filter(p => p.id !== id) }; }
export function duplicatePreset(store, id, now = 0) {
  const p = store.presets.find(x => x.id === id) || (() => { const b = presetTokens(id); return b ? { name: b.name, mode: b.mode, tokens: b.tokens } : null; })();
  if (!p) return { store, error: 'E-THM-002' };
  return savePreset(store, cleanName(p.name + ' (copie)') || 'Copie', p.mode, p.tokens, now);
}
export const findPreset = (store, id) => store.presets.find(p => p.id === id) || presetTokens(id);
export const listPresets = store => [...PRESET_DEFS.map(d => presetTokens(d.id)), ...store.presets.map(p => ({ ...p, user: true }))];

/* ---------- import / export JSON ---------- */
export function exportJSON(store) { return JSON.stringify({ app: 'qcm-couleurs', v: STORE_VERSION, dark: store.dark, light: store.light, presets: store.presets }, null, 1); }
// Renvoie { store, rejected, error }. Les couleurs invalides sont écartées une à une (code E-THM-001) ; un fichier illisible ou sans rien d'utilisable est refusé en bloc (E-THM-002).
export function importJSON(text, current = empty()) {
  if (typeof text !== 'string' || !text.trim() || text.length > MAX_JSON) return { store: current, rejected: [], error: 'E-THM-002' };
  let raw; try { raw = JSON.parse(text); } catch (e) { return { store: current, rejected: [], error: 'E-THM-002' }; }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { store: current, rejected: [], error: 'E-THM-002' };
  const { store, rejected } = migrate(raw), used = Object.keys(store.dark).length + Object.keys(store.light).length + store.presets.length;
  if (!used) return { store: current, rejected, error: 'E-THM-002' };
  const presets = [...current.presets]; for (const p of store.presets) { const q = { ...p }; if (presets.some(x => x.id === q.id)) q.id = nextId(presets, q.ts || 0); if (presets.length < MAX_USER_PRESETS) presets.push(q); }
  return { store: { v: STORE_VERSION, dark: store.dark, light: store.light, presets }, rejected, error: null };
}

/* ---------- application ---------- */
// Table { '--bg': '#…' } à poser sur <html> pour le mode donné. Les jetons non personnalisés ne sont pas listés (le CSS garde ses valeurs).
export function cssVars(store, mode) { const out = {}; for (const [k, v] of Object.entries(effective(store, mode))) out[byId(k).css] = v; return out; }
export const cssNames = () => TOKENS.map(t => t.css);
// Pastille de décision (accessibilité) : couleur lisible (noir ou blanc) pour écrire sur une couleur donnée.
export const readableOn = hex => { const c = parseColor(hex) || { r: 0, g: 0, b: 0 }; return (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) > 150 ? '#000000' : '#FFFFFF'; };
