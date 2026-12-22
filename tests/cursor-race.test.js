import test from 'node:test';
import assert from 'node:assert/strict';
import * as DB from '../db.js';
import * as Cloud from '../cloud.js';
test('curseur reculé pendant un envoi : l\'ancienne réponse part quand même au groupe', async () => {
  Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
  await DB.open(); await DB.kvSet('cloud', { token: 't'.repeat(32), member: 'm', pseudo: 'moi', code: 'ABCDEF', name: 'G', share: 'all' });
  await DB.kvSet('syncCursor', 5000); await DB.put('attempts', { itemId: 'new', ts: 6000, score: 1, fautes: 0 });
  const sent = []; let first = true;
  globalThis.fetch = async (u, o) => { const b = JSON.parse(o.body || '{}');
    if (/push_events/.test(u)) { sent.push(...b.p_events.map(e => e.i)); if (first) { first = false; await DB.put('attempts', { itemId: 'old', ts: 1000, score: 1, fautes: 0 }); await Cloud.rewindCursor(1000); } }
    return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ ok: true, n: 1 }) }; };
  await Cloud.init(); await Cloud.sync(); await Cloud.sync(); assert.ok(sent.includes('old'), sent.join()); assert.equal(await DB.kvGet('syncCursor'), 6000);
});
