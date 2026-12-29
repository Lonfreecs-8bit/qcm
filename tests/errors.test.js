import test from 'node:test';
import assert from 'node:assert/strict';
import { TABLE, known, describe, text, classify, fromSyncState, sanitize, pushLog, report, MAX_LOG } from '../errors.js';

test('table : codes au bon format, message et piste de réparation pour chacun', () => {
  for (const [k, v] of Object.entries(TABLE)) { assert.match(k, /^E-[A-Z]{2,3}-[A-Z0-9]{2,8}$/, k); assert.equal(v.length, 2); assert.ok(v[0].length > 8 && v[1].length > 8, k); assert.ok(!/[<>]/.test(v[0] + v[1]), k); }
  assert.equal(describe('nimporte quoi').code, 'E-GEN-UNKNOWN'); assert.match(text('E-SYN-57014'), /\[E-SYN-57014\]$/); assert.equal(known('toString'), false); assert.equal(known('E-DB-MEM'), true);
});
test('classify : les erreurs réelles de l\'app donnent le bon code', () => {
  const cases = [[{ offline: true }, 'SYN', 'E-NET-OFFLINE'], [new TypeError('Failed to fetch'), 'GEN', 'E-NET-OFFLINE'], [{ message: 'canceling statement due to statement timeout' }, 'SYN', 'E-SYN-57014'], [{ code: '57014' }, 'CLD', 'E-SRV-57014'],
    [{ code: 'qcm_sync_put' }, 'SYN', 'E-SRV-OLD'], [{ message: 'Could not find the function public.qcm_league' }, 'CLD', 'E-SRV-OLD'], ['auth', 'SYN', 'E-SYN-AUTH'], ['server_full', 'SYN', 'E-SYN-FULL'], [{ code: 'rate_limited' }, 'SYN', 'E-SYN-RATE'], [{ code: 'auth' }, 'CLD', 'E-CLD-AUTH'], [{ name: 'OperationError' }, 'SYN', 'E-SYN-KEY'],
    [{ code: 'http_503', status: 503 }, 'GEN', 'E-NET-5XX'], [{ name: 'AbortError' }, 'GEN', 'E-NET-TIMEOUT'], [{ name: 'QuotaExceededError' }, 'DB', 'E-DB-QUOTA'], [new Error('x'), 'DB', 'E-DB-WRITE'], [new Error('x'), 'IMP', 'E-IMP-FORMAT'], [new Error('x'), 'THM', 'E-THM-REFUSED'], [new Error('too_big'), 'SYN', 'E-SYN-BIG'], [null, 'GEN', 'E-GEN-UNKNOWN'], [undefined, 'SYN', 'E-SYN-UNKNOWN']];
  for (const [e, d, want] of cases) assert.equal(classify(e, d), want, JSON.stringify(e) + ' ' + d);
});
test('fromSyncState : tous les états de sync.js ont un code connu', () => {
  for (const v of ['too_big', 'offline', 'server_old', 'auth', 'key', 'busy', 'disabled', 'timeout', 'server_full', 'rate_limited', 'erreur', 'http_500', 'E-SYN-57014']) assert.ok(known(fromSyncState(v)), v);
  assert.equal(fromSyncState(null), null); assert.equal(fromSyncState('timeout'), 'E-SYN-57014'); assert.equal(fromSyncState('server_full'), 'E-SYN-FULL'); assert.equal(fromSyncState('rate_limited'), 'E-SYN-RATE');
});
test('sanitize : aucune adresse, clé, courriel ni identifiant long dans le journal', () => {
  const dirty = 'échec https://abc.supabase.co/rest/v1/rpc/x?apikey=sb_publishable_EyHt7B-2ml7FeD59lQEQLw_4dNR5Jyx mail a.b@c.fr token 0123456789abcdef0123456789abcdef <script>';
  const c = sanitize(dirty, 200); assert.ok(!/supabase|@|0123456789abcdef|sb_publishable|<|>/.test(c), c); assert.ok(sanitize('x'.repeat(500)).length <= 80); assert.equal(sanitize(null), '');
});
test('pushLog : répétition regroupée, 20 au plus, entrées invalides écartées', () => {
  let l = []; const t = 1e12;
  l = pushLog(l, 'E-NET-OFFLINE', 'sync', t); l = pushLog(l, 'E-NET-OFFLINE', 'sync', t + 1000); assert.equal(l.length, 1); assert.equal(l[0].n, 2);
  l = pushLog(l, 'E-NET-OFFLINE', 'sync', t + 120000); assert.equal(l.length, 2);
  for (let i = 0; i < 40; i++) l = pushLog(l, i % 2 ? 'E-APP-JS' : 'E-DB-WRITE', 'c' + i, t + 1e6 + i * 1e5); assert.equal(l.length, MAX_LOG);
  assert.equal(pushLog('x', 'E-FAUX', 'a', 5)[0].code, 'E-GEN-UNKNOWN'); assert.equal(pushLog([{ code: 'E-FAUX', ts: 1 }, null, { code: 'E-APP-JS', ts: NaN }], 'E-APP-JS', '', 9).length, 1);
});
test('report : lisible, sans donnée personnelle', () => {
  const l = pushLog([], 'E-SYN-57014', 'put https://x.supabase.co/a', 1700000000000), r = report(l, { version: 'v21', ua: 'Mozilla/5.0 (iPad)', now: 1700000001000 });
  assert.match(r, /E-SYN-57014/); assert.ok(!/supabase/.test(r)); assert.match(report([], {}), /Aucune erreur/);
});
test('serveur trop lent : « trop de temps à répondre », pas « Hors-ligne » (mais toujours à réessayer)', async () => {
  const { rpc } = await import('../cloud.js'), real = globalThis.fetch;
  const fail = async name => { globalThis.fetch = async () => { throw Object.assign(new Error('x'), { name }); }; return rpc('f').catch(e => e); };
  try {
    const slow = await fail('AbortError'); assert.equal(classify(slow, 'SYN'), 'E-NET-TIMEOUT'); assert.equal(fromSyncState(slow.code), 'E-NET-TIMEOUT'); assert.equal(slow.offline, true);
    assert.equal(classify(await fail('TypeError'), 'SYN'), 'E-NET-OFFLINE');
  } finally { globalThis.fetch = real; }
});
