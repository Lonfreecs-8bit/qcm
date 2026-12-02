import test from 'node:test';
import assert from 'node:assert/strict';
import { suggest, build, applyRoles, cssVars, PRESETS, ROLES, fitHue, toHsl, fromHsl, cleanHex } from '../suggest.js';
import { contrast, isHex, hexRgb, mix } from '../themes.js';

const rnd = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hex = r => '#' + Math.floor(r() * 0xFFFFFF).toString(16).padStart(6, '0');
const EXTREMES = ['#000000', '#FFFFFF', '#777777', '#7F7F7F', '#808080', '#767676', '#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#00FFFF', '#FF00FF', '#2E2E2E', '#D0D0D0', 'zzz', '', null, undefined, '#abc', 42];

function check(p, label) {
  for (const k of ['bg', 'card', 'acc', 'bar', 'barTrack', 'barDone', 'combo', 'ok', 'ko', 'wa', 'on']) assert.ok(isHex(p[k]), `${label} : ${k} invalide (${p[k]})`);
  const m = (a, b, min, what) => assert.ok(contrast(a, b) >= min - 0.01, `${label} : ${what} ${contrast(a, b).toFixed(2)} < ${min} (bg ${p.bg})`);
  m(p.acc, p.card, 3, 'accent/carte'); m(p.bar, p.card, 3, 'barre/carte'); m(p.bar, p.barTrack, 3, 'barre/piste'); m(p.barDone, p.card, 3, 'barre finie/carte');
  m(p.combo, p.card, 3, 'combo/carte'); m(p.ok, p.card, 3, 'ok/carte'); m(p.ko, p.card, 3, 'ko/carte'); m(p.wa, p.card, 3, 'wa/carte'); m(p.on, p.acc, 4.5, 'bouton');
}

test('conversions HSL ↔ hex : aller-retour stable', () => {
  const r = rnd(1); for (let i = 0; i < 500; i++) { const h = hex(r).toUpperCase(), [a, b, c] = toHsl(h), back = fromHsl(a, b, c); hexRgb(h).forEach((v, k) => assert.ok(Math.abs(v - hexRgb(back)[k]) <= 1, `${h} → ${back}`)); }
});
test('fonds extrêmes ou invalides : toutes les propositions restent lisibles', () => {
  for (const bg of EXTREMES) { const s = suggest(bg); assert.equal(s.length, 7); s.forEach(p => check(p, String(bg) + '/' + p.id)); }
});
test('2000 fonds aléatoires × 7 harmonies : zéro contraste raté', () => {
  const r = rnd(20261202); for (let i = 0; i < 2000; i++) suggest(hex(r), r() < 0.3 ? hex(r) : undefined).forEach(p => check(p, 'rand' + i + '/' + p.id));
});
test('balayage régulier de la luminosité (gris) et de la teinte', () => {
  for (let v = 0; v <= 255; v += 3) { const g = '#' + v.toString(16).padStart(2, '0').repeat(3); suggest(g).forEach(p => check(p, g + '/' + p.id)); }
  for (let h = 0; h < 360; h += 7) for (const l of [0.04, 0.2, 0.5, 0.8, 0.96]) check(build(fromHsl(h, 0.9, l), h + 90), `h${h}l${l}`);
});
test('déterministe : même fond, même résultat', () => assert.deepEqual(suggest('#123456', '#FF8800'), suggest('#123456', '#FF8800')));
test('fitHue atteint toujours le contraste demandé', () => { const r = rnd(7); for (let i = 0; i < 500; i++) { const bg = hex(r), c = fitHue(r() * 360, bg, 3); assert.ok(contrast(c, bg) >= 3 - 0.01, bg + ' ' + c); } });
test('préréglages : tous valides, noms et ids uniques, au moins 20, sombres et clairs', () => {
  assert.ok(PRESETS.length >= 20); assert.equal(new Set(PRESETS.map(p => p.id)).size, PRESETS.length); assert.equal(new Set(PRESETS.map(p => p.name)).size, PRESETS.length);
  PRESETS.forEach(p => check(p, p.id)); assert.ok(PRESETS.some(p => p.dark) && PRESETS.some(p => !p.dark));
});
test('personnalisation : valeur invalide ignorée, barre illisible corrigée, variables CSS propres', () => {
  const base = build('#0E1624', 205);
  const { palette, warn } = applyRoles(base, { bar: '#0E1624', acc: 'rouge', combo: '#ff00aa', ko: null });
  assert.ok(contrast(palette.bar, palette.barTrack) >= 3 - 0.01); assert.equal(palette.combo, '#FF00AA'); assert.equal(palette.acc, base.acc); assert.ok(warn.length >= 2);
  const v = cssVars(palette); assert.ok(Object.values(v).every(isHex)); assert.equal(v['--combo'], '#FF00AA'); assert.ok(v['--bar'] && v['--bar-track'] && v['--on-acc']);
  assert.ok(contrast(applyRoles(base, { acc: '#0F1725' }).palette.acc, base.card) >= 3 - 0.01);
});
test('tous les rôles sont couverts par des variables CSS', () => { const v = cssVars(build('#101010', 10)); for (const r of ROLES) assert.ok(Object.keys(v).length >= ROLES.length, r.id); });
test('cleanHex', () => { assert.equal(cleanHex('#abcdef'), '#ABCDEF'); assert.equal(cleanHex('x'), '#14171C'); assert.equal(mix('#000000', '#FFFFFF', 0.5), '#808080'); });
