// Stockage : IndexedDB (stores : items, attempts, state, notes, kv). Repli en mémoire si indisponible.
const NAME = 'qcm-trainer', VERSION = 1;
const STORES = { items: { keyPath: 'id' }, attempts: { autoIncrement: true }, state: { keyPath: 'id' }, notes: { keyPath: 'id' }, kv: {} };

let db = null, mem = null;
export const storageMode = () => (db ? 'indexeddb' : 'memoire');

export async function open() {
  try {
    db = await new Promise((res, rej) => {
      const r = indexedDB.open(NAME, VERSION);
      r.onupgradeneeded = () => { for (const [n, o] of Object.entries(STORES)) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, o); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked'));
    });
    try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
  } catch (e) {
    db = null; mem = { items: new Map(), attempts: [], state: new Map(), notes: new Map(), kv: new Map() };
  }
  return storageMode();
}

const tx = (store, mode = 'readonly') => db.transaction(store, mode).objectStore(store);
const wrap = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

export async function getAll(store) {
  if (!db) return store === 'attempts' ? mem.attempts.slice() : [...mem[store].values()];
  return wrap(tx(store).getAll());
}
export async function get(store, key) {
  if (!db) return mem[store].get(key);
  return wrap(tx(store).get(key));
}
export async function put(store, val, key) {
  if (!db) { if (store === 'attempts') mem.attempts.push(val); else mem[store].set(key !== undefined ? key : val.id, val); return; }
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
  if (!db) { if (store === 'attempts') mem.attempts = []; else mem[store].clear(); return; }
  return wrap(tx(store, 'readwrite').clear());
}
export async function del(store, key) {
  if (!db) { mem[store].delete(key); return; }
  return wrap(tx(store, 'readwrite').delete(key));
}
export const kvGet = k => get('kv', k);
export const kvSet = (k, v) => put('kv', v, k);
export const kvDel = k => del('kv', k);
