import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPdf, winAnsi, wrap, textWidth } from '../pdf.js';

const op = (l, ok) => ({ l, text: 'Le nerf médian passe dans le canal carpien « œdème » — ✓ ’test’', ok, mark: ok ? 'attendue' : '' });
const item = i => ({ meta: 'TutAnat Ch16 · QCM ' + i, q: 'Parmi les propositions suivantes concernant le canal carpien, laquelle (lesquelles) passe(nt) dans le canal ?', ops: ['A', 'B', 'C', 'D', 'E'].map((l, k) => op(l, k % 2 === 0)), notes: ['Ma note : à revoir'] });
const doc = n => ({ title: "Carnet d'erreurs", sub: n + ' QCM', groups: [{ name: 'Ch16, Vaisseaux et nerfs', items: Array.from({ length: n }, (_, i) => item(i + 1)) }] });
const str = b => Buffer.from(b).toString('latin1');

test('le PDF a une en-tête, une table xref exacte et un EOF', () => {
  const s = str(buildPdf(doc(3)));
  assert.match(s, /^%PDF-1\.4/); assert.match(s, /%%EOF\n$/);
  const sx = +s.match(/startxref\n(\d+)/)[1]; assert.equal(s.slice(sx, sx + 4), 'xref');
  const offs = [...s.slice(sx).matchAll(/(\d{10}) 00000 n/g)].map(m => +m[1]);
  offs.forEach((o, i) => assert.ok(s.slice(o).startsWith(`${i + 1} 0 obj`), 'objet ' + (i + 1)));
});
test('beaucoup de QCM : plusieurs pages, numérotées', () => {
  const s = str(buildPdf(doc(40))), n = (s.match(/\/Type \/Page /g) || []).length;
  assert.ok(n > 3); assert.match(s, new RegExp(`/Count ${n}`)); assert.ok(s.includes(`(${n} / ${n})`));
});
test('accents français en WinAnsi, caractères inconnus remplacés', () => {
  assert.equal(winAnsi('é à ç œ ’ « » — ✓ 😀').length > 0, true);
  assert.equal(winAnsi('œ’—').charCodeAt(0), 0x9c); assert.equal(winAnsi('é').charCodeAt(0), 0xe9); assert.equal(winAnsi('✓'), 'v'); assert.equal(winAnsi('😀'), '?');
});
test('le retour à la ligne respecte la largeur', () => {
  const L = wrap('Une proposition assez longue pour devoir passer sur plusieurs lignes dans la page A4 '.repeat(3), 10, 200);
  assert.ok(L.length > 3); L.forEach(l => assert.ok(textWidth(l, 10) <= 200 + 0.01));
  assert.ok(wrap('x'.repeat(200), 10, 100).every(l => textWidth(l, 10) <= 100));
});
test('un carnet vide ne plante pas', () => { assert.ok(buildPdf({ title: 'Vide', groups: [] }).length > 200); });
