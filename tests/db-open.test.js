import test from 'node:test';
import assert from 'node:assert/strict';
let k = 0; const fresh = () => import('../db.js?' + k++); // module neuf à chaque test : open() ne sert qu'une fois par page
const conn = () => ({ closed: false, close() { this.closed = true; } });
const idb = plan => { let n = 0; globalThis.indexedDB = { open() { const r = {}, step = plan[Math.min(n++, plan.length - 1)]; setTimeout(() => step(r), 0); return r; }, count: () => n }; return globalThis.indexedDB; };
const ok = c => r => { r.result = c; r.onsuccess(); }, ko = r => { r.error = { name: 'UnknownError' }; r.onerror(); };
test('échec passager : nouvel essai, le stockage normal est utilisé', async () => { const DB = await fresh(); const i = idb([ko, ok(conn())]); assert.equal(await DB.open(), 'indexeddb'); assert.equal(i.count(), 2); assert.equal(DB.openError(), ''); });
test('« blocked » n\'est pas un échec', async () => { const DB = await fresh(); idb([r => { if (r.onblocked) r.onblocked(); ok(conn())(r); }]); assert.equal(await DB.open(), 'indexeddb'); });
test('échec durable : mode mémoire après 3 essais, raison connue', async () => { const DB = await fresh(); const i = idb([ko]); assert.equal(await DB.open(), 'memoire'); assert.equal(i.count(), 3); assert.equal(DB.openError(), 'UnknownError'); });
test('base fermée en cours d\'usage : l\'app est prévenue et reste utilisable', async () => { const DB = await fresh(); 
  const c = conn(); let lost = 0; idb([ok(c)]); await DB.open(() => lost++); c.onversionchange(); assert.equal(c.closed, true); assert.equal(lost, 1); assert.equal(DB.openError(), 'closed'); assert.equal(DB.storageMode(), 'memoire'); await DB.kvSet('a', 1); assert.equal(await DB.kvGet('a'), 1);
});
test('après une fermeture, load() ne bascule pas en douce sur l\'ancienne base ; une seule connexion par page', async () => {
  const DB = await fresh(), c = conn(), i = idb([ok(c)]); await DB.open(); await DB.open(); assert.equal(i.count(), 1);
  c.onversionchange(); assert.equal(await DB.open(), 'memoire'); assert.equal(i.count(), 1);
});
