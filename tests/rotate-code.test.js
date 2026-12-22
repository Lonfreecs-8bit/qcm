import test from 'node:test';
import assert from 'node:assert/strict';
import * as DB from '../db.js';
import * as Cloud from '../cloud.js';
test('fetchStats : le nouveau code du groupe remplace l\'ancien sur l\'appareil', async () => {
  await DB.open(); await DB.kvSet('cloud', { token: 't'.repeat(32), member: 'm', pseudo: 'moi', code: 'ABCDEF', name: 'G', share: 'all' });
  Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true }); globalThis.addEventListener ||= () => {}; globalThis.document ||= { addEventListener() {}, visibilityState: 'hidden' };
  globalThis.fetch = async () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ group: { name: 'G', code: 'NEWCDE' }, me: 'm', members: [], races: [], now: Date.now() }) });
  await Cloud.init();
  await Cloud.fetchStats(); assert.equal(Cloud.me().code, 'NEWCDE'); const c = await DB.kvGet('cloud'); assert.equal(c.code, 'NEWCDE'); assert.equal(c.token, 't'.repeat(32));
});
