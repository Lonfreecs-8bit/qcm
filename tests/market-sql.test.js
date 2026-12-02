// Tests du SQL (supabase/schema.sql) sur une vraie base PostgreSQL. Ignorés si QCM_PG n'est pas défini.
// Lancer : QCM_PG=1 PGHOST=/tmp PGPORT=5544 PGUSER=postgres PGDATABASE=qcm node --test tests/market-sql.test.js (après avoir chargé le schéma dans la base).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cleanCustom } from '../themes.js';
import { profile, priceBreakdown, rleEncode } from '../themev2.js';

const RUN = !!process.env.QCM_PG;
const psql = sql => { const r = spawnSync('psql', ['-X', '-q', '-A', '-t', '-F', '\t', '-v', 'ON_ERROR_STOP=1', '-f', '-'], { input: sql, encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error(r.stderr || 'psql'); return r.stdout; };
const lit = o => '$j$' + JSON.stringify(o) + '$j$::jsonb';
const rnd = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (r, a) => a[Math.floor(r() * a.length)];
const b64 = (r, n) => 'A'.repeat(n);
function randomTheme(r, i) {
  const hex = () => '#' + Math.floor(r() * 0xFFFFFF).toString(16).padStart(6, '0'), layers = [];
  for (let k = 0, n = Math.floor(r() * 7); k < n; k++) {
    const t = pick(r, ['grad', 'solid', 'img', 'pix', 'part', 'fx']), common = { t, op: 100, spd: 100, blur: 0, blend: 'normal', zone: 'all', react: pick(r, ['none', 'none', 'answer', 'streak', 'pointer', 'mood']), dx: 0, dy: 0 };
    if (t === 'grad') layers.push({ ...common, c: [hex(), hex(), hex()].slice(0, 2 + Math.floor(r() * 2)), ang: Math.floor(r() * 360), anim: 0 });
    else if (t === 'solid') layers.push({ ...common, c: hex() });
    else if (t === 'img') layers.push({ ...common, src: (r() < 0.5 ? 'data:image/gif;base64,' : 'data:image/jpeg;base64,') + b64(r, 400 + Math.floor(r() * 90000)), fit: 'cover', pix: 0 });
    else if (t === 'part') layers.push({ ...common, k: pick(r, ['stars', 'rain', 'snow', 'petals']), n: 1 + Math.floor(r() * 150), sz: 2, c: [hex()], wind: 0 });
    else if (t === 'fx') layers.push({ ...common, k: pick(r, ['waves', 'noise', 'scan', 'vignette', 'aurora']), c: hex(), p: Math.floor(r() * 101) });
    else { const w = 16 + Math.floor(r() * 177), h = 9 + Math.floor(r() * 100), f = 1 + Math.floor(r() * 24); layers.push({ ...common, w, h, pal: [null, hex(), hex()], fr: Array.from({ length: f }, () => rleEncode(Uint8Array.from({ length: w * h }, (_, q) => ((q * 7 + Math.floor(r() * 3)) % 3 === 0 ? 1 : 0)))), fps: 1 + Math.floor(r() * 12), scale: 'cover' }); }
  }
  const base = { id: 'c-fixt' + i, name: 'T' + i, bg: hex(), acc: hex(), intensity: 70, scene: r() < 0.3 ? 'aurore' : null, image: r() < 0.3 ? (r() < 0.5 ? 'data:image/gif;base64,' : 'data:image/png;base64,') + b64(r, 300 + Math.floor(r() * 50000)) : null, poster: null, blur: 0 };
  if (layers.length) base.layers = layers;
  if (r() < 0.4) base.shape = { r: Math.floor(r() * 4), bw: 1 + Math.floor(r() * 3), sh: Math.floor(r() * 4), gl: Math.floor(r() * 4) };
  if (r() < 0.4) base.type = { h: pick(r, ['inter', 'serif', null]), b: pick(r, ['lexend', null]), w: pick(r, [0, 500, 800]) };
  if (r() < 0.5) base.ov = { dark: { bg: hex(), acc: hex(), tx: hex(), ...(r() < 0.5 ? { bar: hex(), bt: hex(), cb: hex() } : {}) }, ...(r() < 0.5 ? { light: { acc: hex(), ...(r() < 0.5 ? { bar: hex() } : {}) } } : {}) };
  return cleanCustom(base);
}

test('SQL = JS : mêmes profils, mêmes coûts de performance, mêmes prix sur 150 thèmes aléatoires', { skip: !RUN }, () => {
  const r = rnd(20261202), themes = Array.from({ length: 150 }, (_, i) => randomTheme(r, i));
  const out = psql(themes.map((t, i) => `select ${i}, coalesce(_qcm_theme_problem(${lit(t)}), 'ok'), _qcm_theme_profile(${lit(t)})::text, _qcm_theme_price(_qcm_theme_profile(${lit(t)}));`).join('\n')).trim().split('\n');
  assert.equal(out.length, 150);
  let heavy = 0; const priced = new Set();
  out.forEach(line => {
    const [i, prob, prof, price] = line.split('\t'), t = themes[+i], js = profile(t), sql = JSON.parse(prof);
    assert.equal(prob, 'ok', `thème ${i} refusé par le serveur : ${prob}`);
    for (const k of Object.keys(js)) assert.equal(sql[k], js[k], `thème ${i}, ${k} : SQL ${sql[k]} / JS ${js[k]}`);
    assert.equal(+price, priceBreakdown(t).price, `thème ${i} : prix SQL ${price} / JS ${priceBreakdown(t).price}`);
    if (js.perf >= 60) heavy++; priced.add(+price);
  });
  assert.ok(heavy >= 5, 'des thèmes lourds sont testés (' + heavy + ')'); assert.ok(priced.size >= 12, 'prix variés : ' + priced.size);
});

test('SQL : thèmes invalides ou piégés refusés', { skip: !RUN }, () => {
  const ok = { bg: '#101820', acc: '#FF8A3C', intensity: 70, blur: 0 }, L = o => ({ op: 100, spd: 100, blur: 0, blend: 'normal', zone: 'all', react: 'none', dx: 0, dy: 0, ...o });
  const bad = [
    ['clé inconnue', { ...ok, script: 'alert(1)' }], ['couleur', { ...ok, bg: 'red' }], ['intensité', { ...ok, intensity: 500 }], ['image svg', { ...ok, image: 'data:image/svg+xml;base64,AAAA' }], ['image distante', { ...ok, image: 'https://evil.example/x.png' }],
    ['7 couches', { ...ok, layers: Array.from({ length: 7 }, () => L({ t: 'solid', c: '#000000' })) }], ['couche inconnue', { ...ok, layers: [L({ t: 'js' })] }], ['fusion inconnue', { ...ok, layers: [L({ t: 'solid', blend: 'hack', c: '#000000' })] }],
    ['pixel art : mauvaise longueur', { ...ok, layers: [L({ t: 'pix', w: 16, h: 9, pal: ['#000000'], fr: ['g10'], fps: 6, scale: 'cover' })] }],
    ['pixel art : indice hors palette', { ...ok, layers: [L({ t: 'pix', w: 16, h: 9, pal: ['#000000'], fr: ['h144'], fps: 6, scale: 'cover' })] }],
    ['pixel art : 25 images', { ...ok, layers: [L({ t: 'pix', w: 16, h: 9, pal: ['#000000'], fr: Array(25).fill('g144'), fps: 6, scale: 'cover' })] }],
    ['police inconnue', { ...ok, type: { h: 'comic', b: null, w: 0 } }], ['forme hors limites', { ...ok, shape: { r: 9, bw: 1, sh: 1, gl: 0 } }], ['palette : clé inconnue', { ...ok, ov: { dark: { evil: '#000000' } } }], ['palette : mode inconnu', { ...ok, ov: { neon: { bg: '#000000' } } }],
    ['particules : trop', { ...ok, layers: [L({ t: 'part', k: 'stars', n: 999, sz: 2, c: ['#FFFFFF'], wind: 0 })] }],
  ];
  const out = psql(bad.map(([n, t], i) => `select ${i}, coalesce(_qcm_theme_problem(${lit(t)}), 'ACCEPTÉ');`).join('\n')).trim().split('\n');
  out.forEach(l => { const [i, p] = l.split('\t'); assert.notEqual(p, 'ACCEPTÉ', 'devrait être refusé : ' + bad[+i][0]); });
  assert.equal(psql(`select coalesce(_qcm_theme_problem(${lit(ok)}), 'ok');`).trim(), 'ok');
});
