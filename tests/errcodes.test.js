import test from 'node:test';
import assert from 'node:assert/strict';
import { codeFor, describe, isCode, normalize, withCode, CATALOG, DOMAINS } from '../errcodes.js';
import { pushError, errors } from '../reports.js';

test('même cause = même code, même avec des nombres ou identifiants différents', () => {
  assert.equal(codeFor('Cannot read properties of undefined (reading id) at 12', 'gachaui.js:41'), codeFor('Cannot read properties of undefined (reading id) at 99', 'gachaui.js:77'));
  assert.equal(normalize('Erreur 404 https://x.y/z?a=1 abcdef0123456789'), 'erreur #');
});
test('causes connues : codes du catalogue, domaines reconnus', () => {
  assert.equal(codeFor('QuotaExceededError', 'db.js:3'), 'E-DB-001'); assert.equal(codeFor('Failed to fetch', 'sync.js:9'), 'E-NET-001'); assert.equal(codeFor('couleur invalide', 'palette.js:1'), 'E-THM-001');
  for (const c of Object.keys(CATALOG)) { assert.ok(isCode(c), c); assert.ok(DOMAINS[c.split('-')[1]], c); assert.ok(describe(c).length > 5); }
});
test('erreur inattendue : code X + 4 caractères, stable, valide', () => {
  const c = codeFor('truc bizarre', 'gachaui.js:1'); assert.match(c, /^E-GAC-X[0-9A-Z]{4}$/); assert.equal(c, codeFor('truc bizarre', 'gachaui.js:9')); assert.ok(isCode(c));
  assert.notEqual(codeFor('truc bizarre', 'x.js'), codeFor('autre chose', 'x.js')); assert.equal(codeFor(undefined, undefined).startsWith('E-JS-X'), true); assert.equal(describe('E-ZZ-1'), 'Code inconnu');
});
test('toast avec code, et le journal range le code de chaque erreur', () => {
  assert.equal(withCode('Tirage impossible. ', 'E-GAC-002'), 'Tirage impossible. (E-GAC-002)');
  const e = pushError('error', 'boom 1', 'shop.js:2'); assert.ok(isCode(e.c)); assert.ok(errors().some(x => x.c === e.c));
});
