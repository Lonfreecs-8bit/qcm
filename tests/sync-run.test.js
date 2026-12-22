import test from 'node:test';
import assert from 'node:assert/strict';
import * as Sync from '../sync.js';
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
const KEY = { items: 'id', state: 'id', notes: 'id' };
function device(attempts) {
  const st = { attempts: attempts.slice(), tf: [], notes: new Map(), kv: new Map(), state: new Map(), items: new Map() }, calls = [];
  const DB = { kvGet: async k => st.kv.get(k), kvSet: async (k, v) => { st.kv.set(k, v); }, getAll: async s => (Array.isArray(st[s]) ? st[s].slice() : [...st[s].values()]), sessAll: async () => [...st.kv.values()].filter(v => v && v.kind === 'session'),
    transact: async ops => { for (const o of ops) { const s = st[o.store]; if (o.clear) Array.isArray(s) ? (s.length = 0) : s.clear(); else if (o.del !== undefined) s.delete(o.del); else if (Array.isArray(s)) s.push(o.put); else s.set(o.key ?? o.put[KEY[o.store]], o.put); } } };
  return { st, DB, calls };
}
function server() { let box = null; return { puts: 0, rpc: async function (f, a) { if (f === 'qcm_sync_get') return box || { rev: 0 }; if (a.p_rev !== (box ? box.rev : 0)) return { ok: false }; box = { rev: a.p_rev + 1, blob: a.p_blob }; this.puts++; return { ok: true, rev: box.rev }; } }; }
const use = async (d, srv, code) => { await Sync.disable().catch(() => {}); Sync.init({ DB: d.DB, rpc: (f, a) => srv.rpc(f, a), afterSync: async x => { d.calls.push(x); } }); return Sync.enable(code); };
test('deux appareils : tout arrive des deux côtés, un seul exemplaire', async () => {
  const srv = server(), code = Sync.newCode(), ipad = device([{ itemId: 'a', ts: 1, score: 1 }]), mac = device([{ itemId: 'b', ts: 5, score: 0 }, { itemId: 'a', ts: 1, score: 1 }]);
  assert.equal((await use(ipad, srv, code)).ok, true); assert.equal(srv.puts, 1);
  assert.equal((await use(mac, srv, code)).ok, true); assert.equal((await use(ipad, srv, code)).ok, true);
  for (const d of [ipad, mac]) assert.deepEqual(d.st.attempts.map(a => a.itemId).sort(), ['a', 'b']);
  assert.deepEqual(ipad.calls.at(-1), { attemptsChanged: true, oldestTs: 5 });
});
test('réponse donnée pendant la synchro : conservée', async () => {
  const srv = server(), code = Sync.newCode(), mac = device([{ itemId: 'b', ts: 5, score: 0 }]), ipad = device([{ itemId: 'a', ts: 1, score: 1 }]);
  await use(mac, srv, code); const get = ipad.DB.sessAll; ipad.DB.sessAll = async () => { if (!ipad.st.attempts.some(a => a.itemId === 'live')) ipad.st.attempts.push({ itemId: 'live', ts: 9, score: 1 }); return get(); };
  assert.equal((await use(ipad, srv, code)).ok, true); assert.deepEqual(ipad.st.attempts.map(a => a.itemId).sort(), ['a', 'b', 'live']);
});
test('carte Vrai/Faux donnée pendant la synchro : conservée', async () => {
  const srv = server(), code = Sync.newCode(), mac = device([]), ipad = device([]); mac.st.tf.push({ itemId: 'b', l: 'A', ts: 5, ok: true });
  await use(mac, srv, code); const get = ipad.DB.getAll; let n = 0;
  ipad.DB.getAll = async s => { const r = await get(s); if (s === 'tf' && !n++) ipad.st.tf.push({ itemId: 'live', l: 'B', ts: 9, ok: false }); return r; };
  assert.equal((await use(ipad, srv, code)).ok, true); assert.deepEqual(ipad.st.tf.map(t => t.itemId).sort(), ['b', 'live']);
});
