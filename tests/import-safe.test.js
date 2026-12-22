import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { validateBase, cleanChapters, cleanBlocks } from '../validate.js';
const it = tut => ({ id: 'q', q: 'x', p: { A: '', B: '', C: '', D: '', E: '' }, key: ['A'], tut });
const ch = tut => validateBase({ kind: 'qcm-base', schemaVersion: 1, items: [it(tut)] }).items[0].tut;
test('chapitre : entier, sinon retiré ; le QCM reste importé', () => {
  assert.equal(ch({ ch: 12, name: 'Genou' }).ch, 12); assert.equal(ch({ ch: '12', name: 'Genou' }).ch, 12);
  for (const bad of ['9"><img src=x onerror=alert(1)>', -1, 1.5, {}, [], 1e9]) assert.equal('ch' in ch({ ch: bad, name: 'x' }), false);
  assert.deepEqual(cleanChapters([{ n: 3, name: 'a' }, { n: '<b>', name: 'b' }, null]).map(c => c.n), [3]); assert.deepEqual(cleanBlocks({ mi: 'Membre inférieur', '"><': 'x' }), { mi: 'Membre inférieur' }); assert.deepEqual(cleanBlocks({ 'épaule 1': 'Épaule' }), { 'épaule 1': 'Épaule' });
});
test('CSP : présente, sans script en ligne libre, empreinte du script à jour', () => {
  const h = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), csp = h.match(/Content-Security-Policy" content="([^"]+)"/)[1], script = h.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.ok(csp.includes(`'sha256-${createHash('sha256').update(script).digest('base64')}'`)); assert.doesNotMatch(csp.match(/script-src[^;]*/)[0], /unsafe/);
});
