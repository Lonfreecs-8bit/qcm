import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestPalettes, derive, checkPalette, cleanCustom } from '../themes.js';
import { clean, LIMITS } from '../profile.js';

test('palettes proposées d\'après une image : couleurs de l\'image, toujours lisibles', () => {
  const px = []; for (let i = 0; i < 300; i++) px.push([20, 30, 60]); for (let i = 0; i < 80; i++) px.push([250, 120, 180]); for (let i = 0; i < 40; i++) px.push([240, 240, 230]);
  const s = suggestPalettes(px); assert.ok(s.length >= 3 && s.length <= 5);
  assert.ok(s.some(p => p.acc.toUpperCase() === '#FA78B4')); // le rose vif de l'image devient un accent
  for (const p of s) { const d = derive(p.bg, p.acc); assert.deepEqual(checkPalette(d.dark, 'dark'), []); assert.deepEqual(checkPalette(d.light, 'light'), []); }
  assert.deepEqual(suggestPalettes([]), []);
});

test('thème perso : GIF animé accepté (plus lourd), image fixe pour animations réduites', () => {
  const gif = 'data:image/gif;base64,' + 'R'.repeat(3e6), jpg = 'data:image/jpeg;base64,' + 'A'.repeat(3e6);
  assert.equal(cleanCustom({ id: 'c-abcd', image: gif }).image, gif);
  assert.equal(cleanCustom({ id: 'c-abcd', image: jpg }).image, null); // une photo reste limitée
  assert.equal(cleanCustom({ id: 'c-abcd', poster: 'data:image/jpeg;base64,AAAA' }).poster, 'data:image/jpeg;base64,AAAA');
  assert.equal(cleanCustom({ id: 'c-abcd', poster: 'javascript:x' }).poster, null);
});

test('profil : nettoyage des valeurs venues d\'un fichier ou du serveur', () => {
  const p = clean({ name: 'x'.repeat(40), color: 'red', pfp: 'javascript:alert(1)', banner: 'data:image/png;base64,' + 'A'.repeat(LIMITS.banner + 10), grad: ['#000000'], status: { kind: 'hack', text: 'y'.repeat(200), emoji: '🔥🔥🔥🔥🔥', img: 'data:image/gif;base64,AAA' } });
  assert.equal(p.name.length, 24); assert.equal(p.color, '#6FD3FF'); assert.equal(p.pfp, null); assert.equal(p.banner, null); assert.equal(p.grad.length, 2);
  assert.equal(p.status.kind, 'text'); assert.equal(p.status.text.length, 80); assert.equal(p.status.img, 'data:image/gif;base64,AAA');
});
