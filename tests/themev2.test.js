import test from 'node:test';
import assert from 'node:assert/strict';
import { rleEncode, rleDecode, cleanLayer, cleanShape, cleanType, cleanOverrides, cleanExtras, profile, priceBreakdown, price, perfLevel, flashCount, flashCheck, fingerprint, LIMITS, TEMPLATES, DEFAULT_SHAPE } from '../themev2.js';
import { cleanCustom, paletteOf, resolveSkin, mergePurchases, isMarketId, byId } from '../themes.js';

const pixLayer = (w, h, frames, fps = 6, over = {}) => ({ t: 'pix', w, h, pal: ['#000000', '#FFFFFF', null], fr: Array.from({ length: frames }, (_, i) => rleEncode(Uint8Array.from({ length: w * h }, (_, k) => (i % 2 ? k % 2 : 0)))), fps, ...over });
const base = { id: 'c-test1', name: 'T', bg: '#101820', acc: '#FF8A3C', intensity: 70 };

test('pixel art : aller-retour, texte invalide ou de mauvaise taille refusé', () => {
  const ix = Uint8Array.from([0, 0, 0, 1, 1, 15, 15, 15, 15, 2]); const s = rleEncode(ix);
  assert.equal(s, 'g3h2v4i1'); assert.deepEqual([...rleDecode(s, 10)], [...ix]);
  for (const bad of ['', 'g3h', 'x3', 'g0', 'g3h2v4i2', 'g3h2v4', 'G3', null, 12]) assert.equal(rleDecode(bad, 10), null, String(bad));
  const big = new Uint8Array(192 * 108); big.fill(3); assert.equal(rleEncode(big), 'j20736'); assert.equal(rleDecode('j20736', 192 * 108).length, 20736);
});
test('couches : chaque type est borné et normalisé, le reste est écarté', () => {
  assert.equal(cleanLayer({ t: 'js', code: 'alert(1)' }), null); assert.equal(cleanLayer(null), null);
  const g = cleanLayer({ t: 'grad', c: ['#112233', 'zzz', '#445566', '#778899', '#AABBCC', '#DDEEFF'], ang: 999, op: 500, blend: 'hack', zone: 'x' });
  assert.equal(g.c.length, 4); assert.equal(g.ang, 359); assert.equal(g.op, 100); assert.equal(g.blend, 'normal'); assert.equal(g.zone, 'all'); assert.equal(cleanLayer({ t: 'grad', c: ['#112233'] }), null);
  const p = cleanLayer({ t: 'part', k: 'meteors', n: 9999, sz: 99, c: [], wind: -999 }); assert.deepEqual([p.k, p.n, p.sz, p.c, p.wind], ['stars', LIMITS.particles, 8, ['#FFFFFF'], -100]);
  assert.equal(cleanLayer({ t: 'img', src: 'https://evil.example/x.png' }), null); assert.equal(cleanLayer({ t: 'img', src: 'data:image/svg+xml;base64,AAAA' }), null);
  assert.ok(cleanLayer({ t: 'img', src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' }));
  assert.ok(cleanLayer(pixLayer(32, 18, 3))); assert.equal(cleanLayer(pixLayer(8, 18, 1)), null, 'grille trop petite'); assert.equal(cleanLayer(pixLayer(32, 18, 1, 6, { fr: ['g5'] })), null, 'longueur fausse');
  assert.equal(cleanLayer(pixLayer(32, 18, 1, 6, { pal: ['#000000'], fr: [rleEncode(new Uint8Array(32 * 18).fill(1))] })), null, 'indice hors palette');
  assert.equal(cleanLayer(pixLayer(32, 18, LIMITS.frames + 8)).fr.length, LIMITS.frames);
  assert.equal(cleanLayer({ t: 'fx', k: 'laser', c: 'red', p: 500 }).p, 100);
});
test('extras : 6 couches au plus, formes par défaut non gardées, polices et palette filtrées', () => {
  const e = cleanExtras({ layers: Array.from({ length: 9 }, () => ({ t: 'solid', c: '#112233' })), shape: DEFAULT_SHAPE, type: { h: 'comic', b: 'inter', w: 650 }, ov: { dark: { bg: '#101010', evil: '#FFFFFF', tx: 'nope' }, light: {} } });
  assert.equal(e.layers.length, LIMITS.layers); assert.equal(e.shape, undefined); assert.deepEqual(e.type, { h: null, b: 'inter', w: 0 }); assert.deepEqual(e.ov, { dark: { bg: '#101010' } });
  assert.deepEqual(cleanExtras({}), {}); assert.deepEqual(cleanShape({ r: 3, bw: 9, sh: -4, gl: 2 }), { r: 3, bw: 3, sh: 0, gl: 2 });
  assert.equal(cleanType({ h: 'x' }), null); assert.equal(cleanOverrides({ dark: { bg: 'x' } }), null);
});
test('thème perso : v1 inchangé, v2 conservé, palette retouchée, thème du groupe utilisable seulement s\'il est acheté', () => {
  const v1 = cleanCustom(base); assert.equal(v1.layers, undefined); assert.equal(v1.shape, undefined);
  const v2 = cleanCustom({ ...base, layers: [{ t: 'solid', c: '#000000' }], ov: { dark: { acc: '#00FF88' } }, shape: { r: 0 } });
  assert.equal(v2.layers.length, 1); assert.equal(paletteOf(v2).dark.acc, '#00FF88'); assert.notEqual(paletteOf(v1).dark.acc, '#00FF88'); assert.equal(v2.shape.r, 0);
  const m = cleanCustom({ ...base, id: 'm-0a1b2c3d' }); assert.ok(m); assert.equal(cleanCustom({ ...base, id: 'm-zz' }), null); assert.ok(isMarketId('m-0a1b2c3d'));
  assert.equal(resolveSkin('m-0a1b2c3d', { market: [m], purchases: [] }), null);
  const sk = resolveSkin('m-0a1b2c3d', { market: [m], purchases: [{ id: 'm-0a1b2c3d', price: 100, ts: 1 }] }); assert.ok(sk && sk.dark && sk.light);
  assert.equal(mergePurchases([{ id: 'm-0a1b2c3d', price: 100, ts: 5 }], [{ id: 'm-0a1b2c3d', price: 100, ts: 2 }])[0].ts, 2); assert.equal(byId('m-0a1b2c3d').price, 0);
  const custom = cleanCustom({ ...base, layers: [{ t: 'part', k: 'snow', n: 20 }] }); const r = resolveSkin('c-test1', { custom: [custom], purchases: [{ id: 'editor', price: 800, ts: 1 }] }); assert.equal(r.layers[0].k, 'snow');
});
test('prix imposé : exemples chiffrés, bornes 50 à 600, multiple de 10, détail cohérent', () => {
  assert.equal(price(base), 50); const b = priceBreakdown({ ...base, layers: [{ t: 'solid', c: '#000000' }, { t: 'solid', c: '#111111' }] }); assert.equal(b.sum, 40 + 28); assert.equal(b.price, 70);
  const rich = cleanCustom({ ...base, scene: null, layers: [cleanLayer(pixLayer(96, 54, 12, 8)), { t: 'part', k: 'sparks', n: 100, react: 'answer' }, { t: 'fx', k: 'aurora' }, { t: 'grad', c: ['#000000', '#FFFFFF'] }], shape: { r: 3 }, type: { h: 'lexend' }, ov: { dark: { bg: '#000000', tx: '#FFFFFF' } } });
  const r = priceBreakdown(rich); assert.equal(r.price % 10, 0); assert.ok(r.price >= 50 && r.price <= 600); assert.equal(r.lines.reduce((a, l) => a + l[1], 0), r.sum);
  const max = priceBreakdown({ ...base, layers: Array.from({ length: 6 }, () => cleanLayer(pixLayer(192, 108, 24, 12))), scene: 'x', image: 'data:image/gif;base64,' + 'A'.repeat(2e6), shape: { r: 3 }, type: { h: 'lexend' } }); assert.ok(max.price <= 600 && max.price >= 300); assert.ok(max.lines.some(l => /lourd/.test(l[0])));
  const heavy = { ...base, layers: [cleanLayer(pixLayer(192, 108, 24, 12)), cleanLayer({ t: 'part', n: 150 }), cleanLayer({ t: 'part', n: 150 })] }, hp = priceBreakdown(heavy);
  assert.ok(hp.profile.perf >= 60); assert.ok(hp.lines.some(l => /lourd/.test(l[0]))); assert.equal(perfLevel(10), 'léger'); assert.equal(perfLevel(65), 'lourd'); assert.equal(perfLevel(120), 'trop lourd');
  assert.ok(price({ ...base, layers: [cleanLayer({ t: 'part', n: 10 })] }) <= price({ ...base, layers: [cleanLayer({ t: 'part', n: 10 }), cleanLayer({ t: 'part', n: 10 })] }), 'plus de contenu : jamais moins cher');
});
test('profil : comptes entiers (base de la comparaison avec le SQL)', () => {
  const p = profile(cleanCustom({ ...base, image: 'data:image/gif;base64,' + 'A'.repeat(4096), layers: [cleanLayer(pixLayer(32, 18, 2, 6)), { t: 'part', n: 12, react: 'streak' }, { t: 'fx', k: 'scan' }] }));
  assert.deepEqual([p.L, p.img, p.gif, p.imgKb, p.pixCells, p.pixAnim, p.partN, p.fx, p.react], [3, 1, 1, 3, 32 * 18 * 2, 1, 12, 1, 1]);
});
test('photosensibilité : clignotement trop rapide refusé', () => {
  assert.equal(flashCount([0.1, 0.9, 0.1, 0.9], 250), 3); assert.equal(flashCount([0.1], 100), 0);
  const flick = pixLayer(32, 18, 6, 12, { pal: ['#000000', '#FFFFFF'], fr: Array.from({ length: 6 }, (_, i) => rleEncode(new Uint8Array(32 * 18).fill(i % 2))) });
  assert.equal(flashCheck({ layers: [cleanLayer(flick)] }).ok, false);
  const calm = pixLayer(32, 18, 6, 2, { pal: ['#202020', '#2A2A2A'], fr: Array.from({ length: 6 }, (_, i) => rleEncode(new Uint8Array(32 * 18).fill(i % 2))) });
  assert.equal(flashCheck({ layers: [cleanLayer(calm)] }).ok, true); assert.equal(flashCheck({ layers: [cleanLayer({ t: 'fx', k: 'noise', p: 100, op: 100 })] }).ok, false); assert.equal(flashCheck({}).ok, true);
});
test('empreinte : stable, insensible au nom, sensible au contenu', () => {
  const a = cleanCustom({ ...base, layers: [cleanLayer(pixLayer(32, 18, 2))] }); assert.equal(fingerprint(a), fingerprint({ ...a, name: 'Autre nom', id: 'c-autre', updatedTs: 9 }));
  assert.notEqual(fingerprint(a), fingerprint({ ...a, acc: '#00FF00' })); assert.notEqual(fingerprint(a), fingerprint({ ...a, layers: [cleanLayer(pixLayer(32, 18, 3))] })); assert.match(fingerprint(a), /^[0-9a-f]{16}$/);
});
test('modèles de départ : tous valides, lisibles et à un prix raisonnable', () => {
  for (const t of TEMPLATES) { const c = cleanCustom({ ...t, id: 'c-' + t.id.slice(4) + 'x', intensity: 70 }); assert.ok(c, t.id); assert.equal(c.layers.length, t.layers.length, t.id); assert.ok(flashCheck(c).ok, t.id); const p = price(c); assert.ok(p >= 50 && p <= 300, t.id + ' ' + p); }
});
