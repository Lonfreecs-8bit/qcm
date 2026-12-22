// Stockage : IndexedDB (stores : items, attempts, state, notes, kv). Repli en mémoire si indisponible.
const NAME = 'qcm-trainer', VERSION = 2; // 2 : réponses du mode Vrai/Faux (store « tf »)
const STORES = { items: { keyPath: 'id' }, attempts: { autoIncrement: true }, state: { keyPath: 'id' }, notes: { keyPath: 'id' }, kv: {}, tf: { autoIncrement: true } };

let db = null, mem = null;
export const storageMode = () => (db ? 'indexeddb' : 'memoire');

let why = '', onLost = null;
export const openError = () => why;
const wait = ms => new Promise(r => setTimeout(r, ms));
function openOnce() {
  return new Promise((res, rej) => {
    let late = false; const r = indexedDB.open(NAME, VERSION);
    const tm = setTimeout(() => { late = true; rej(new Error('timeout')); }, 4000); // « blocked » n'est pas une erreur : l'autre onglet va fermer la base
    r.onupgradeneeded = () => { for (const [n, o] of Object.entries(STORES)) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, o); };
    r.onsuccess = () => { clearTimeout(tm); if (late) return r.result.close(); res(r.result); };
    r.onerror = () => { clearTimeout(tm); rej(r.error); };
  });
}
const toMemory = e => { why = String((e && (e.name !== 'Error' && e.name || e.message)) || e); db = null; mem = { items: new Map(), attempts: [], state: new Map(), notes: new Map(), kv: new Map(), tf: [] }; };
// lost : prévenu si la base se ferme en cours d'utilisation (Safari, mise à jour dans un autre onglet).
export async function open(lost) {
  if (db || mem) return storageMode(); // une seule ouverture par page : après une fermeture, on reste en mémoire jusqu'au rechargement
  onLost = lost || onLost; why = '';
  for (let i = 0; ; i++) {
    try { db = await openOnce(); break; } catch (e) { if (i >= 2) { toMemory(e); return storageMode(); } await wait(300 * (i + 1)); }
  }
  const conn = db, gone = () => { toMemory(new Error('closed')); if (onLost) onLost(); };
  db.onversionchange = () => { conn.close(); gone(); }; db.onclose = gone;
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
  return storageMode();
}

const tx = (store, mode = 'readonly') => db.transaction(store, mode).objectStore(store);
const wrap = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

export async function getAll(store) {
  if (!db) return Array.isArray(mem[store]) ? mem[store].slice() : [...mem[store].values()];
  return wrap(tx(store).getAll());
}
export async function get(store, key) {
  if (!db) return mem[store].get(key);
  return wrap(tx(store).get(key));
}
export async function put(store, val, key) {
  if (!db) { if (Array.isArray(mem[store])) mem[store].push(val); else mem[store].set(key !== undefined ? key : val.id, val); return; }
  const s = tx(store, 'readwrite'); return wrap(key !== undefined ? s.put(val, key) : s.put(val));
}
export async function putMany(store, vals) {
  if (!db) { for (const v of vals) await put(store, v); return; }
  await new Promise((res, rej) => {
    const t = db.transaction(store, 'readwrite'), s = t.objectStore(store);
    vals.forEach(v => s.put(v)); t.oncomplete = res; t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
}
export async function clear(store) {
  if (!db) { if (Array.isArray(mem[store])) mem[store] = []; else mem[store].clear(); return; }
  return wrap(tx(store, 'readwrite').clear());
}
export async function del(store, key) {
  if (!db) { mem[store].delete(key); return; }
  return wrap(tx(store, 'readwrite').delete(key));
}
// Exécute une liste d'opérations dans UNE transaction : tout est écrit, ou rien (en cas d'erreur, l'ancien état reste intact).
// ops : { store, clear: true } | { store, put: valeur, key?: clé } | { store, del: clé }
export async function transact(ops) {
  if (!ops.length) return;
  if (!db) { for (const o of ops) { if (o.clear) await clear(o.store); else if (o.del !== undefined) await del(o.store, o.del); else await put(o.store, o.put, o.key); } return; }
  const names = [...new Set(ops.map(o => o.store))];
  await new Promise((res, rej) => {
    const t = db.transaction(names, 'readwrite');
    t.oncomplete = res; t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('transaction annulée'));
    for (const o of ops) {
      const s = t.objectStore(o.store);
      if (o.clear) s.clear(); else if (o.del !== undefined) s.delete(o.del); else if (o.key !== undefined) s.put(o.put, o.key); else s.put(o.put);
    }
  });
}
export const kvGet = k => get('kv', k);
export const kvSet = (k, v) => put('kv', v, k);
export const kvDel = k => del('kv', k);

// Sessions (historique) : stockées dans « kv » sous la clé « sess:<id> » (aucune migration de la base nécessaire).
export const SESS = 'sess:';
export const sessAll = async () => (await getAll('kv')).filter(v => v && v.kind === 'session' && typeof v.id === 'string');
export const sessPut = rec => put('kv', rec, SESS + rec.id);
export const sessDel = id => del('kv', SESS + id);

// Supprime les réponses (store « attempts ») qui vérifient pred(réponse). Renvoie le nombre supprimé.
export async function deleteAttemptsWhere(pred) {
  if (!db) { const n = mem.attempts.length; mem.attempts = mem.attempts.filter(a => !pred(a)); return n - mem.attempts.length; }
  return new Promise((res, rej) => {
    const t = db.transaction('attempts', 'readwrite'), s = t.objectStore('attempts'); let n = 0;
    s.openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; if (pred(c.value)) { c.delete(); n++; } c.continue(); };
    t.oncomplete = () => res(n); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('transaction annulée'));
  });
}
