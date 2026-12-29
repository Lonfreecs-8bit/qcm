import test from 'node:test';
import assert from 'node:assert/strict';
import * as Sync from '../sync.js';
import { setLift } from '../themes.js';
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
const KEY = { items: 'id', state: 'id', notes: 'id' };
function device(attempts) {
  const st = { attempts: attempts.slice(), tf: [], notes: new Map(), kv: new Map(), state: new Map(), items: new Map() }, calls = [];
  const DB = { kvGet: async k => st.kv.get(k), kvSet: async (k, v) => { st.kv.set(k, v); }, getAll: async s => (Array.isArray(st[s]) ? st[s].slice() : [...st[s].values()]), sessAll: async () => [...st.kv.values()].filter(v => v && v.kind === 'session'),
    transact: async ops => { for (const o of ops) { const s = st[o.store]; if (o.clear) Array.isArray(s) ? (s.length = 0) : s.clear(); else if (o.del !== undefined) s.delete(o.del); else if (Array.isArray(s)) s.push(o.put); else s.set(o.key ?? o.put[KEY[o.store]], o.put); } } };
  return { st, DB, calls };
}
function server() { const boxes = new Map(); return { puts: 0, boxes, log: [], rpc: async function (f, a) { const box = boxes.get(a.p_box); this.log.push([f, a.p_box]);
  if (f === 'qcm_sync_delete') return boxes.delete(a.p_box); if (f === 'qcm_sync_get') return box || { rev: 0 }; if (a.p_rev !== (box ? box.rev : 0)) return { ok: false }; boxes.set(a.p_box, { rev: a.p_rev + 1, blob: a.p_blob }); this.puts++; return { ok: true, rev: a.p_rev + 1 }; } }; }
const use = async (d, srv, code) => { await Sync.disable().catch(() => {}); Sync.init({ DB: d.DB, rpc: (f, a) => srv.rpc(f, a), items: () => [...d.st.items.values()], onRestored: () => { d.restored = true; }, afterSync: async x => { d.calls.push(x); } }); return Sync.enable(code); };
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

/* ---------- thèmes perso : copie à part (images lourdes), transférée seulement quand un thème change ---------- */
const theme = (id, name, updatedTs) => ({ id, name, bg: '#102030', acc: '#ffcc00', updatedTs }), names = d => (d.st.kv.get('customThemes') || []).map(t => t.name).sort();
test('thèmes : ils arrivent des deux côtés, puis une simple réponse ne les transfère plus', async () => {
  const srv = server(), code = Sync.newCode(), { box } = await Sync.deriveKeys(code), a = device([]), b = device([]);
  a.st.kv.set('customThemes', [theme('c-aaaa', 'A', 1)]); b.st.kv.set('customThemes', [theme('c-bbbb', 'B', 1)]);
  for (const d of [a, b, a]) assert.equal((await use(d, srv, code)).ok, true);
  for (const d of [a, b]) assert.deepEqual(names(d), ['A', 'B']);
  assert.equal(srv.boxes.size, 2); const themeBox = [...srv.boxes.keys()].find(x => x !== box); srv.log = []; b.st.attempts.push({ itemId: 'x', ts: 9, score: 1 });
  for (const d of [b, a]) assert.equal((await use(d, srv, code)).ok, true);
  assert.equal(a.st.attempts.length, 1); assert.ok(srv.log.every(([, x]) => x !== themeBox), 'aucun transfert des thèmes');
  b.st.kv.set('customThemes', [theme('c-aaaa', 'A2', 5), theme('c-bbbb', 'B', 1)]); for (const d of [b, a]) assert.equal((await use(d, srv, code)).ok, true);
  assert.deepEqual(names(a), ['A2', 'B']);
  await Sync.eraseRemote(); assert.equal(srv.boxes.size, 0);
});
test('thèmes : une copie écrite par une ancienne version de l\'app est reprise sans rien perdre', async () => {
  const srv = server(), code = Sync.newCode(), k = await Sync.deriveKeys(code), a = device([]), b = device([]);
  const old = async themes => { const d = device([{ itemId: 'v', ts: 2, score: 1 }]); d.st.kv.set('customThemes', themes); Sync.init({ DB: d.DB }); srv.boxes.set(k.box, { rev: (srv.boxes.get(k.box) || { rev: 0 }).rev + 1, blob: await Sync.seal(await Sync.snapshot(), k.key) }); };
  a.st.kv.set('customThemes', [theme('c-aaaa', 'A', 1)]); await old([theme('c-oldd', 'Ancien', 1)]);
  for (const d of [a, b]) { assert.equal((await use(d, srv, code)).ok, true); assert.deepEqual(names(d), ['A', 'Ancien']); }
  const main = await Sync.open(srv.boxes.get(k.box).blob, k.key); assert.deepEqual(main.customThemes, []); assert.equal(main.attempts.length, 1);
  await old([theme('c-oldd', 'Ancien 2', 3)]); // l'autre appareil n'est toujours pas à jour et réécrit l'ancien format
  for (const d of [a, b]) { assert.equal((await use(d, srv, code)).ok, true); assert.deepEqual(names(d), ['A', 'Ancien 2']); }
});
test('thèmes : deux appareils écrivent en même temps, aucun thème perdu', async () => {
  const srv = server(), code = Sync.newCode(), k = await Sync.deriveKeys(code), a = device([]), b = device([]);
  a.st.kv.set('customThemes', [theme('c-aaaa', 'A', 1)]); b.st.kv.set('customThemes', [theme('c-bbbb', 'B', 1)]); await use(b, srv, code);
  a.st.kv.set('customThemes', [theme('c-aaaa', 'A', 1)]); const rpc = srv.rpc; let once = true;
  srv.rpc = async function (f, x) { if (once && f === 'qcm_sync_put' && x.p_box !== k.box) { once = false; const t = srv.boxes.get(x.p_box); srv.boxes.set(x.p_box, { rev: t.rev + 1, blob: await Sync.seal([theme('c-bbbb', 'B', 1), theme('c-cccc', 'C', 1)], k.key) }); } return rpc.call(this, f, x); };
  assert.equal((await use(a, srv, code)).ok, true); assert.equal(once, false); assert.deepEqual(names(a), ['A', 'B', 'C']);
});

/* ---------- un seul code pour tout récupérer sur un appareil neuf ---------- */
const qcm = (id, key, ksrc) => ({ id, q: 'Q ' + id, p: {}, key, ...(ksrc ? { ksrc } : {}) }), fill = (d, its) => its.forEach(i => d.st.items.set(i.id, i));
const PREFS = { theme: 'light', skin: 'c-aaaa' }, ME = { token: 'tok', member: 'm1', pseudo: 'Moi', code: 'ABCDEF', name: 'G', share: 'all' };
function tablet() {
  const d = device([{ itemId: 'q1', ts: 1, score: 1 }]); fill(d, [qcm('q1', ['A']), qcm('q2', null)]);
  for (const [k, v] of Object.entries({ prefs: PREFS, cloud: ME, cloudToken: 'tok', meta: { chapters: [{ n: 1, name: 'Un' }] }, unlockAll: 2, raceWins: ['r1'], customThemes: [{ ...theme('c-aaaa', 'Lourd', 1), image: 'data:image/jpeg;base64,' + 'A'.repeat(2.4e6) }] })) d.st.kv.set(k, v);
  return d;
}
test('appareil neuf : base, groupe, préférences, accès et thèmes lourds reviennent avec le code', async () => {
  const srv = server(), code = Sync.newCode(), a = tablet(), b = device([]); b.st.kv.set('prefs', { theme: 'dark' }); b.st.kv.set('badgesSeen', []);
  assert.equal((await use(a, srv, code)).ok, true); assert.ok(!a.restored); setLift(false); // l'appareil neuf n'a pas l'accès qui autorise les grosses images
  assert.equal((await use(b, srv, code)).ok, true); assert.equal(b.restored, true);
  assert.deepEqual([...b.st.items.values()], [...a.st.items.values()]); assert.equal(b.st.attempts.length, 1);
  for (const k of ['prefs', 'cloud', 'cloudToken', 'meta', 'unlockAll', 'raceWins', 'customThemes']) assert.deepEqual(b.st.kv.get(k), a.st.kv.get(k), k);
  b.restored = false; srv.puts = 0; await Sync.syncNow(); await Sync.syncNow(); assert.equal(srv.puts, 0); assert.equal(b.restored, false, 'récupération une seule fois'); setLift(false);
});
test('appareil déjà utilisé : ses propres réglages et sa base ne sont pas écrasés, seul ce qui manque arrive', async () => {
  const srv = server(), code = Sync.newCode(), a = tablet(), b = device([{ itemId: 'z', ts: 3, score: 0 }]); fill(b, [qcm('q2', ['B'], 'claude'), qcm('q9', ['C'])]); b.st.kv.set('prefs', { theme: 'dark' });
  await use(a, srv, code); assert.equal((await use(b, srv, code)).ok, true);
  assert.deepEqual(b.st.kv.get('prefs'), { theme: 'dark' }); assert.deepEqual(b.st.kv.get('cloud'), ME); assert.deepEqual([...b.st.items.keys()], ['q2', 'q9']);
  const c = device([]); await use(c, srv, code); assert.deepEqual([...c.st.items.keys()], ['q1', 'q2', 'q9']); assert.equal(c.st.items.get('q2').ksrc, 'claude'); assert.deepEqual(c.st.kv.get('prefs'), PREFS);
  setLift(false);
});
test('préférence changée ou groupe quitté : la copie suit, sans aller-retour entre appareils', async () => {
  const srv = server(), code = Sync.newCode(), a = tablet(); await use(a, srv, code);
  a.st.kv.set('prefs', { theme: 'dark' }); a.st.kv.delete('cloud'); await Sync.syncNow(); srv.puts = 0; await Sync.syncNow(); assert.equal(srv.puts, 0);
  const c = device([]); await use(c, srv, code); assert.deepEqual(c.st.kv.get('prefs'), { theme: 'dark' }); assert.equal(c.st.kv.get('cloud'), undefined); setLift(false);
});
test('récupération coupée en route : elle se termine à la synchro suivante', async () => {
  const srv = server(), code = Sync.newCode(), a = tablet(), b = device([]); await use(a, srv, code); setLift(false);
  const rpc = srv.rpc; let n = 0; srv.rpc = async function (f, x) { if (++n === 3) throw Object.assign(new Error('E-NET-TIMEOUT'), { code: 'E-NET-TIMEOUT' }); return rpc.call(this, f, x); };
  assert.equal((await use(b, srv, code)).ok, false); assert.ok(!b.restored);
  assert.equal((await Sync.syncNow()).ok, true); assert.equal(b.restored, true); assert.equal(b.st.items.size, 2); assert.deepEqual(b.st.kv.get('prefs'), PREFS); setLift(false);
});

test('appareil relié avant la mise à jour : il reçoit le groupe, même envoyé plus tard, et un groupe quitté ici ne revient pas', async () => {
  const srv = server(), code = Sync.newCode(), pc = device([{ itemId: 'z', ts: 3, score: 0 }]); fill(pc, [qcm('q9', ['C'])]); pc.st.kv.set('prefs', { theme: 'dark' }); pc.st.kv.set('cloudToken', 'vieux');
  await use(pc, srv, code); const st = pc.st.kv.get('syncState'); delete st.restore; pc.restored = false; // déjà relié, et la tablette n'a encore rien envoyé
  const a = tablet(); await use(a, srv, code); setLift(false);
  const back = async d => { d.st.kv.set('syncState', { ...d.st.kv.get('syncState'), on: true, code }); /* use() l'avait désactivée */ Sync.init({ DB: d.DB, rpc: (f, x) => srv.rpc(f, x), items: () => [...d.st.items.values()], onRestored: () => { d.restored = true; }, afterSync: async () => {} }); return Sync.syncNow(); };
  assert.equal((await back(pc)).ok, true); assert.deepEqual(pc.st.kv.get('cloud'), ME); assert.equal(pc.st.kv.get('cloudToken'), 'tok'); assert.equal(pc.restored, true); assert.deepEqual(pc.st.kv.get('prefs'), { theme: 'dark' });
  pc.restored = false; pc.st.kv.delete('cloud'); await back(pc); await back(a); await back(pc); await back(pc);
  assert.equal(pc.st.kv.get('cloud'), undefined); assert.equal(pc.restored, false); assert.deepEqual(a.st.kv.get('cloud'), ME); setLift(false);
});
