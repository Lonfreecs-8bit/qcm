import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeGif } from '../gifdec.js';
import { downscale, gridFor, medianCut, quantize, layerFromImages, blank, put, line, rect, ellipse, fill, shift, replaceIndex, flip, resize, toRGBA, rgbOf, decodeFrames } from '../pixel.js';
import { cleanLayer } from '../themev2.js';

const ANIM = 'R0lGODlhCAAGAIEAAP8AAAAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQACgAAACwAAAAACAAGAAAIDgABCBxIsKDBgwgTDgwIACH5BAEUAAEALAAAAAAIAAYAgQD/AAAAAAAAAAAAAAgOAAEIHEiwoMGDCBMODAgAIfkEAR4AAQAsAAAAAAgABgCBAAD/AAAAAAAAAAAACA4AAQgcSLCgwYMIEw4MCAA7', RAND = 'R0lGODdhJQAdAIEAAAAAAP///8gyMjLIMiwAAAAAJQAdAEAI/wADBBAwAACAAQIEDlgoMEBBAAEACJC4sOJAgw4HOjR4MOJEgwg/RjSYEKLCkAgLDjg5ciFBjCoLCjy48uJHAQQJDkSZsCRDhBI74jwYlCFOh0AnJkQ4UuPQpThTElQ5k+HBoTuXMoWp9GVEplELev1o9arEpRRNKkUqUeNJrQmz4px7FGLPlA7R0pyI9CLHvCXnIl1IUe5EoCvT3jULkSPRqzZdHvVKdKPKjhHdxm3b9iFJpUBJKuTo82xd0RBXhpY5+K7qkGyrot4rUuzhqQOHhixpsnFq3TNzgkyttqHJmB4bawTqMSPFqTrX8h1Ks6hHwiDrzvUcdXLuqBh7Lpv/nDF504cyS7d9ubk4zeuXc1ZU2zHxXKJiQWb8WZWh5qyR1XQXUmHJZFRRZnWnVIINvXRcTTUJdF9F3ckEU3lfUYWYRbbJl9lREaaW2WdkOYZRZVAhxp5lOrHWm10KLTXSX2QllpJYhPEVXmU74ajRVYTFCBZcJTYElm8xgTUiXmcxlxJmjt0m2XENDaYYha85ldtMHZ0YEk0BAQA7', RAND_PX = [1,1,2,3,0,0,3,2,1,1,3,3,3,1,1,1,3,0,0,1,0,2,0,2,3,3,3,3,3,1,2,0,0,1,3,1,2,3,2,3,3,2,3,1,2,0,2,1,2,0,1,2,2,0,0,3,3,0,2,0,3,1,0,2,3,3,0,0,0,3,2,2,1,0,2,0,0,0,0,1,3,2,2,1,0,2,2,2,1,3,3,3,3,0,2,3,1,2,3,2,2,2,0,3,2,0,3,1,0,2,3,2,2,2,3,0,0,0,2,2,3,2,2,1,2,1,2,2,2,2,3,0,0,1,2,1,2,1,2,1,3,0,0,2,2,1,3,1,0,2,1,3,2,1,0,0,1,2,1,2,2,0,2,1,3,2,2,3,2,3,2,3,3,0,3,1,1,0,3,3,1,0,3,2,2,1,0,2,0,1,0,0,1,3,0,0,3,0,1,2,1,0,3,0,0,2,1,2,3,0,2,1,1,0,0,1,1,2,1,0,3,3,0,2,1,2,3,0,3,2,0,0,1,0,0,0,0,3,0,0,3,2,1,2,0,2,3,3,2,2,2,1,2,3,0,1,0,3,0,1,0,2,3,3,0,3,0,2,3,2,3,3,3,0,1,1,2,0,3,1,3,1,0,2,2,2,0,3,0,3,0,2,0,0,3,1,1,3,0,0,0,3,1,0,2,0,0,0,3,2,2,0,0,1,0,0,0,2,1,0,1,1,1,3,3,2,2,3,2,3,0,3,1,3,1,3,3,1,3,1,1,0,3,3,3,1,1,2,1,1,2,1,2,3,2,1,2,0,2,3,3,1,1,2,1,2,3,1,3,3,1,3,0,3,0,3,0,3,1,1,0,1,2,1,1,2,1,1,0,2,1,0,2,1,3,0,0,0,0,2,2,0,2,3,2,0,0,2,2,3,3,3,0,1,3,3,1,2,0,2,0,3,0,3,2,0,2,2,3,2,2,0,2,0,3,2,0,2,1,1,1,2,3,0,0,1,2,3,2,1,3,3,2,1,0,0,1,3,2,0,2,2,3,0,1,0,3,2,1,2,2,3,3,0,2,3,0,1,2,0,0,0,1,1,3,3,1,1,3,1,1,1,1,2,2,2,0,3,3,3,2,2,3,2,3,0,1,0,0,1,3,1,3,1,1,1,0,3,0,2,1,1,3,0,0,0,2,1,0,3,0,2,2,2,2,1,0,0,0,2,1,0,1,3,1,3,2,0,0,3,0,1,1,3,3,3,0,3,1,3,2,0,3,3,3,3,1,3,0,2,2,2,3,2,3,1,0,1,2,2,1,3,1,1,1,0,1,3,1,0,1,0,1,3,3,1,0,0,3,3,2,3,0,0,1,3,0,3,3,0,1,1,0,3,3,1,1,2,0,2,0,0,2,2,3,2,3,1,2,0,2,2,2,0,0,3,0,0,0,0,0,0,1,0,3,0,1,2,1,3,2,3,2,0,3,2,3,0,2,1,3,0,3,2,3,1,3,2,1,2,3,3,1,3,3,2,2,1,3,3,0,1,1,0,3,0,0,2,1,0,0,3,3,2,2,0,0,1,3,0,2,2,0,3,0,1,1,0,1,1,0,0,1,2,1,1,3,2,1,3,1,0,0,0,0,0,1,2,0,0,3,3,1,0,3,2,3,3,0,2,3,3,1,0,0,3,2,0,2,2,1,3,0,2,3,0,1,1,2,0,2,1,3,3,0,2,1,2,1,1,1,3,3,2,1,3,3,3,3,0,2,0,1,0,0,1,2,0,3,0,1,1,2,3,3,0,2,3,1,2,1,0,3,2,3,3,0,1,1,3,2,3,2,1,3,2,3,3,1,2,2,2,0,3,2,2,2,1,0,0,1,1,0,1,0,0,1,3,2,2,0,3,1,1,0,2,3,2,0,0,3,2,2,1,3,3,2,2,0,0,3,0,1,1,1,3,2,1,2,0,1,0,0,3,0,3,3,3,2,1,2,1,0,1,0,3,2,3,3,2,2,3,2,1,2,1,0,3,3,1,3,2,0,2,0,3,1,2,2,0,3,0,2,0,3,3,1,2,2,1,3,3,2,0,2,1,0,2,2,3,2,0,1,3,2,3,0,3,1,1,0,0,0,0,2,0,3,2,3,3,2,2,0,1,1,3,1,1,1,1,3,3,0,1,3,0,1,1,2,1,1,1,0,1,1,3,0,3,3,1,0,2,0,1,0,1,2,1,3,2,0,1,0,2,1,3,1,0,2,3,0,2,3,0,2,3,3,3,2,3,1,3,3,1,2,1,2,1,2,2,1,1,0,0,3,1,0,0,1,0,3,2,2,0,3,3,2,1,1,2,3,2,2,2,2,2,2,2,2,1,0,1,2,1,2,3,2,3,1,3,2,1,3,0,0,3,3,2,0,1,3,3,1];
const bytes = b64 => Uint8Array.from(Buffer.from(b64, 'base64'));

test('GIF : images, durées et couleurs décodées', () => {
  const g = decodeGif(bytes(ANIM)); assert.deepEqual([g.w, g.h, g.frames.length], [8, 6, 3]); assert.deepEqual(g.frames.map(f => f.delay), [100, 200, 300]);
  assert.deepEqual([...g.frames[0].rgba.slice(0, 4)], [255, 0, 0, 255]); assert.deepEqual([...g.frames[1].rgba.slice(0, 4)], [0, 255, 0, 255]); assert.deepEqual([...g.frames[2].rgba.slice(0, 4)], [0, 0, 255, 255]);
});
test('GIF : décompression LZW exacte sur un motif aléatoire', () => {
  const g = decodeGif(bytes(RAND)), pal = [[0, 0, 0], [255, 255, 255], [200, 50, 50], [50, 200, 50]];
  assert.deepEqual([g.w, g.h], [37, 29]); const f = g.frames[0].rgba;
  for (let i = 0; i < 37 * 29; i++) assert.deepEqual([f[i * 4], f[i * 4 + 1], f[i * 4 + 2]], pal[RAND_PX[i]], 'pixel ' + i);
});
test('GIF : fichier invalide refusé proprement', () => {
  assert.throws(() => decodeGif(new Uint8Array([1, 2, 3])), /GIF/); assert.throws(() => decodeGif(bytes(ANIM).slice(0, 12)), /GIF|vide/); assert.throws(() => decodeGif(new Uint8Array(Buffer.from('GIF89a'))), /GIF/);
});
const solid = (w, h, r, g, b, a = 255) => { const o = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) o.set([r, g, b, a], i * 4); return o; };
test('réduction : moyenne par zones, dimensions de grille bornées', () => {
  const src = new Uint8ClampedArray(4 * 4 * 4); for (let i = 0; i < 16; i++) src.set(i % 2 ? [255, 255, 255, 255] : [0, 0, 0, 255], i * 4);
  const d = downscale(src, 4, 4, 2, 2); assert.ok(d[0] > 100 && d[0] < 160, 'gris moyen'); assert.deepEqual(gridFor(1920, 1080, 96), [96, 54]); assert.deepEqual(gridFor(100, 100, 400), [192, 108]); assert.deepEqual(gridFor(10, 10, 4), [16, 9]);
});
test('palette : au plus 16 couleurs, transparence conservée, couleurs franches préservées', () => {
  const cols = Array.from({ length: 500 }, (_, i) => [i % 256, (i * 7) % 256, (i * 13) % 256]); assert.ok(medianCut(cols, 16).length <= 16); assert.deepEqual(medianCut([], 4), []);
  const a = solid(4, 4, 255, 0, 0), b = solid(4, 4, 0, 0, 255); a.set([0, 0, 0, 0], 0); const q = quantize([a, b], 4, 4, 16);
  assert.equal(q.pal[0], null); assert.equal(q.frames[0][0], 0); assert.ok(q.pal.includes('#FF0000') && q.pal.includes('#0000FF')); assert.equal(q.pal[q.frames[1][5]], '#0000FF');
});
test('import : une photo et un GIF deviennent des couches valides', () => {
  const g = decodeGif(bytes(ANIM)), L = layerFromImages(g.frames.map(f => f.rgba), g.w, g.h, { long: 32, fps: 5 });
  assert.equal(L.t, 'pix'); assert.equal(L.fr.length, 3); assert.ok(cleanLayer(L), 'couche valide'); assert.equal(L.fps, 5); assert.ok(L.pal.length <= 16);
  const [f0, f1] = decodeFrames(L); assert.notDeepEqual([...f0], [...f1]);
  const big = layerFromImages([solid(300, 200, 10, 20, 30)], 300, 200, { long: 500 }); assert.ok(big.w <= 192 && big.h <= 108);
});
test('outils : crayon et symétrie, ligne, rectangle, ellipse, seau, décalage, retournement', () => {
  const w = 10, h = 8, ix = blank(w, h); put(ix, w, h, 2, 1, 5, 1); assert.equal(ix[1 * w + 2], 5); assert.equal(ix[1 * w + 7], 5); put(ix, w, h, -3, 99, 1); assert.equal(ix.filter(v => v).length, 2);
  const l = blank(w, h); line(l, w, h, 0, 0, 9, 7, 2); assert.equal(l[0], 2); assert.equal(l[7 * w + 9], 2); assert.ok(l.filter(v => v).length >= 10);
  const r = blank(w, h); rect(r, w, h, 1, 1, 4, 3, 3, true); assert.equal(r.filter(v => v === 3).length, 12); const ro = blank(w, h); rect(ro, w, h, 1, 1, 4, 3, 3); assert.equal(ro.filter(v => v === 3).length, 10);
  const e = blank(w, h); ellipse(e, w, h, 1, 1, 8, 6, 4, true); assert.ok(e[3 * w + 4] === 4 && e[0] === 0);
  const f = blank(w, h); rect(f, w, h, 2, 2, 5, 5, 1); assert.equal(fill(f, w, h, 3, 3, 9), 4); assert.equal(f[3 * w + 3], 9); assert.equal(fill(f, w, h, 0, 0, 7), w * h - 16 + 0 - 0 > 0 ? f.filter(v => v === 7).length : 0); assert.equal(fill(f, w, h, 99, 99, 1), 0);
  const s = blank(4, 2); s[0] = 7; assert.equal(shift(s, 4, 2, 1, 0)[1], 7); assert.equal(shift(s, 4, 2, -1, 0)[3], 7); assert.equal(shift(s, 4, 2, -1, 0, false).filter(v => v).length, 0);
  const t = blank(3, 1); t[0] = 1; t[2] = 2; assert.deepEqual([...flip(t, 3, 1)], [2, 0, 1]); assert.equal(replaceIndex(t, 1, 3), 1); assert.equal(t[0], 3);
  const z = resize(Uint8Array.from([1, 2, 3, 4]), 2, 2, 3, 3, 9); assert.deepEqual([...z], [1, 2, 9, 3, 4, 9, 9, 9, 9]);
});
test('affichage : indices -> RGBA, transparence et papier calque', () => {
  const rgba = toRGBA(Uint8Array.from([0, 1, 2]), [null, '#FF0000', '#00FF00'], 3, 1); assert.equal(rgba[3], 0); assert.deepEqual([...rgba.slice(4, 8)], [255, 0, 0, 255]); assert.deepEqual(rgbOf('#00FF00'), [0, 255, 0]);
  const on = toRGBA(Uint8Array.from([0]), [null, '#FF0000'], 1, 1, Uint8Array.from([1])); assert.equal(on[3], 70); assert.deepEqual([...on.slice(0, 3)], [255, 0, 0]);
});
