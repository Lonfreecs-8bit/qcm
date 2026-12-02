import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, THEME_ITEMS, ACC_ITEMS, SLOTS, RARITY, SHARDS_GAIN, SHARDS_COST, gachaPool, find, KINDS, SERIES } from '../catalog.js';
import { CAT_THEMES, byId, checkPalette, paletteOf, derive, mergePurchases, canBuy, resolveSkin, codeLevel, levelOf, CODE_HASH_2, sha256Hex, suggestPalettes, cleanCustom, owns, isPullId } from '../themes.js';
import { cleanExtras } from '../themev2.js';

test('catalogue : identifiants uniques, types et raretés valides, séries connues', () => {
  assert.equal(new Set(ITEMS.map(x => x.id)).size, ITEMS.length);
  assert.ok(ITEMS.length >= 120, 'un grand catalogue');
  for (const x of ITEMS) { assert.ok(KINDS[x.kind], x.id); assert.ok(RARITY.includes(x.tier), x.id); assert.ok(SERIES[x.series], `${x.id} série ${x.series}`); assert.ok(['shop', 'gacha', 'event'].includes(x.src), x.id); assert.ok(x.name && x.name.length <= 40, x.id); }
  for (const x of ITEMS) assert.equal(x.price > 0, x.src === 'shop', `${x.id} : prix et provenance cohérents`);
  assert.ok(RARITY.every(r => SHARDS_GAIN[r] > 0 && SHARDS_COST[r] > SHARDS_GAIN[r]));
});
test('catalogue : chaque rareté a des objets tirables, jamais d\'objet d\'événement dans les capsules', () => {
  const pool = gachaPool(); for (const r of RARITY) assert.ok(pool.filter(x => x.tier === r).length >= 3, r);
  assert.ok(pool.every(x => x.src !== 'event')); assert.ok(ITEMS.filter(x => x.src === 'event').length >= 8);
});
test('thèmes du catalogue : palettes sombre ET claire lisibles, couches valides', () => {
  assert.ok(CAT_THEMES.length >= 30);
  for (const t of CAT_THEMES) {
    assert.deepEqual(checkPalette(t.dark, 'dark'), [], `${t.id} sombre`); assert.deepEqual(checkPalette(t.light, 'light'), [], `${t.id} clair`);
    const src = THEME_ITEMS.find(x => x.id === t.id), n = (src.layers || []).length; assert.equal((t.layers || []).length, n, `${t.id} : toutes les couches sont valides`);
    assert.equal(byId(t.id).id, t.id);
  }
});
test('accessoires : dessins rectangulaires dont chaque lettre a une couleur, emplacements connus', () => {
  const slots = SLOTS.map(s => s[0]);
  for (const a of ACC_ITEMS) {
    assert.ok(slots.includes(a.slot), a.id);
    if (a.spr) { const w = a.spr[0].length; for (const row of a.spr) { assert.equal(row.length, w, `${a.id} rangée irrégulière`); for (const ch of row) assert.ok(ch === '.' || a.pal[ch], `${a.id} lettre ${ch}`); } }
    else assert.ok(a.slot === 'aura' || a.slot === 'skin', a.id);
    if (a.slot === 'aura') assert.ok(a.aura); if (a.slot === 'skin') assert.ok(a.pal.body && a.pal.hi);
  }
});
test('ADMIN200 : niveaux de code, achats illimités, tout possédé', async () => {
  assert.match(CODE_HASH_2, /^[0-9a-f]{64}$/); assert.equal(await sha256Hex('ADMIN200'), CODE_HASH_2);
  assert.equal(await codeLevel('admin200 '), 2); assert.equal(await codeLevel('ADMIN100'), 1); assert.equal(await codeLevel('autre'), 0);
  assert.equal(levelOf(true), 1); assert.equal(levelOf(2), 2); assert.equal(levelOf(undefined), 0);
  assert.equal(canBuy('th-galaxie', { earned: 0 }).reason, 'gacha'); assert.equal(canBuy('th-noel', { earned: 0 }).reason, 'event');
  assert.equal(canBuy('th-neon', { earned: 0 }).reason, 'coins'); assert.equal(canBuy('th-neon', { earned: 0, unlimited: true }).ok, true);
  assert.ok(owns('th-noel', [], 2));
});
test('achats : capsules et objets du catalogue acceptés à la fusion, inconnus écartés', () => {
  assert.ok(isPullId('pull-abcd12')); assert.ok(!isPullId('pull-'));
  const m = mergePurchases([{ id: 'th-neon', price: 520, ts: 5 }, { id: 'pull-abcd12', price: 100, ts: 6 }, { id: 'inconnu', price: 1, ts: 1 }], [{ id: 'th-neon', price: 0, ts: 2 }]);
  assert.deepEqual(m.map(x => x.id).sort(), ['pull-abcd12', 'th-neon']); assert.equal(m.find(x => x.id === 'th-neon').ts, 2);
});
test('résolution : un thème du catalogue possédé s\'applique avec ses couches', () => {
  assert.equal(resolveSkin('th-pluie', {}), null);
  const sk = resolveSkin('th-pluie', { purchases: [{ id: 'th-pluie' }] }); assert.ok(sk && sk.layers.length >= 2 && sk.dark.bg && sk.light.bg);
  const nl = resolveSkin('th-noel', { unlockAll: 2 }); assert.equal(nl.scene, 'xmas');
});
test('palette claire propre : lt donne un mode clair différent, sans lt rien ne change', () => {
  const base = { bg: '#101A2E', acc: '#9FD0FF' }, a = paletteOf(base), b = paletteOf({ ...base, lt: { bg: '#FFF1E0', acc: '#B04A00' } });
  assert.deepEqual(a.dark, b.dark); assert.notEqual(a.light.bg, b.light.bg); assert.deepEqual(a.light, derive(base.bg, base.acc).light);
  assert.deepEqual(checkPalette(b.light, 'light'), []);
  assert.deepEqual(cleanExtras({ lt: { bg: '#fff1e0', acc: '#b04a00' } }).lt, { bg: '#FFF1E0', acc: '#B04A00' }); assert.equal(cleanExtras({ lt: { bg: 'x', acc: '#b04a00' } }).lt, undefined);
  assert.equal(cleanCustom({ id: 'c-abcd', bg: '#101A2E', acc: '#9FD0FF', lt: { bg: '#FFF1E0', acc: '#B04A00' } }).lt.bg, '#FFF1E0');
});
test('suggestions d\'après une image : paires sombre + clair, chacune lisible dans les deux modes', () => {
  const px = []; for (let i = 0; i < 300; i++) px.push([20, 30, 60]); for (let i = 0; i < 80; i++) px.push([250, 120, 180]); for (let i = 0; i < 60; i++) px.push([245, 240, 225]); for (let i = 0; i < 40; i++) px.push([60, 160, 90]);
  const s = suggestPalettes(px); assert.ok(s.length >= 3);
  for (const p of s) {
    assert.ok(p.lt && /^#[0-9A-F]{6}$/i.test(p.lt.bg) && /^#[0-9A-F]{6}$/i.test(p.lt.acc));
    const pal = paletteOf({ bg: p.bg, acc: p.acc, lt: p.lt }); assert.deepEqual(checkPalette(pal.dark, 'dark'), []); assert.deepEqual(checkPalette(pal.light, 'light'), []);
  }
  assert.ok(s.some(p => p.lt.bg.toUpperCase() !== derive(p.bg, p.acc).light.bg.toUpperCase()), 'au moins une suggestion a un mode clair propre');
});

test('ADMIN200 : les limites de TAILLE des images et GIF sautent, jamais celles de format', async () => {
  const { LIFT, setLift, cleanLayer } = await import('../themev2.js');
  const bigGif = 'data:image/gif;base64,' + 'R'.repeat(9e6), bigJpg = 'data:image/jpeg;base64,' + 'A'.repeat(5e6), bigPoster = 'data:image/jpeg;base64,' + 'A'.repeat(2e6);
  const layer = { t: 'img', src: 'data:image/png;base64,' + 'A'.repeat(6e6), fit: 'cover' };
  assert.equal(LIFT.on, false);
  assert.equal(cleanCustom({ id: 'c-abcd', image: bigGif }).image, null); assert.equal(cleanCustom({ id: 'c-abcd', image: bigJpg }).image, null); assert.equal(cleanLayer(layer), null);
  const was = setLift(true);
  try {
    assert.equal(cleanCustom({ id: 'c-abcd', image: bigGif }).image, bigGif); assert.equal(cleanCustom({ id: 'c-abcd', image: bigJpg }).image, bigJpg); assert.equal(cleanCustom({ id: 'c-abcd', poster: bigPoster }).poster, bigPoster);
    assert.ok(cleanLayer(layer), 'image de couche très lourde acceptée');
    assert.equal(cleanCustom({ id: 'c-abcd', image: 'data:text/html;base64,AAAA' }).image, null, 'le format reste contrôlé');
    assert.equal(cleanLayer({ t: 'img', src: 'javascript:alert(1)', fit: 'cover' }), null); assert.equal(cleanLayer({ ...layer, t: 'inconnu' }), null);
    assert.equal(cleanExtras({ layers: Array.from({ length: 12 }, () => ({ t: 'solid', c: '#112233' })) }).layers.length, 6, 'toujours 6 couches au plus');
  } finally { setLift(was); }
  assert.equal(LIFT.on, false); assert.equal(cleanCustom({ id: 'c-abcd', image: bigGif }).image, null, 'sans le code, de nouveau limité');
});
