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

/* ---------- réglages enregistrés : nettoyage, variables, synchro, sauvegarde ---------- */
import { cleanColors, cleanPresets, colorVars, colorsActive, COLOR_ROLES, ALL_VARS } from '../suggest.js';
import { merge, digest } from '../sync.js';
import { buildBackup, validateBackup, planImport } from '../backup.js';

test('cleanColors : valeurs inattendues neutralisées', () => {
  assert.deepEqual(cleanColors(null), { hue: null, preset: null, roles: {}, step: 0, ts: 0 });
  const c = cleanColors({ hue: 725, preset: 'inconnu', roles: { bar: '#ff0000', ok: 'rouge', evil: '#000000', ko: '#12345' }, step: -1, ts: -5 });
  assert.equal(c.hue, 5); assert.equal(c.preset, null); assert.deepEqual(c.roles, { bar: '#FF0000' }); assert.equal(c.step, 6); assert.equal(c.ts, 0);
  assert.equal(cleanColors({ hue: NaN, roles: 5 }).hue, null); assert.equal(cleanColors({ preset: 'sakura' }).preset, 'sakura');
  assert.equal(colorsActive(cleanColors(null)), false); assert.equal(colorsActive(cleanColors({ hue: 0 })), true);
});
test('cleanPresets : identifiants valides, noms propres, 12 au plus, jamais de réglage vide', () => {
  const ok = { id: 'u-abc12345', name: '<b>Mon</b> réglage très très très long nom', hue: 40, roles: { bar: '#00FF00' } };
  const out = cleanPresets([ok, ok, { id: 'x', hue: 1 }, { id: 'u-vide0000', roles: {} }, null, ...Array.from({ length: 20 }, (_, i) => ({ id: 'u-p' + String(i).padStart(6, '0'), hue: i * 10 }))]);
  assert.equal(out.length, 12); assert.ok(out[0].name.length <= 24 && !/[<>]/.test(out[0].name)); assert.equal(new Set(out.map(p => p.id)).size, 12);
  assert.deepEqual(cleanPresets('x'), []);
});
test('colorVars : 1000 réglages aléatoires, états lisibles sur la vraie carte, variables connues seulement', () => {
  const r = rnd(99);
  for (let i = 0; i < 1000; i++) {
    const bg = hex(r), dark = contrast(bg, '#FFFFFF') > contrast(bg, '#000000'), card = mix(bg, dark ? '#FFFFFF' : '#000000', 0.06);
    const c = cleanColors({ hue: r() < 0.5 ? r() * 360 : null, roles: { ...(r() < 0.5 ? { bar: hex(r) } : {}), ...(r() < 0.5 ? { barTrack: hex(r) } : {}), ...(r() < 0.5 ? { combo: hex(r) } : {}), ...(r() < 0.5 ? { ok: hex(r) } : {}), ...(r() < 0.5 ? { ko: hex(r) } : {}), ...(r() < 0.5 ? { wa: hex(r) } : {}) } });
    const { vars } = colorVars(c, bg, card, hex(r));
    for (const [k, v] of Object.entries(vars)) { assert.ok(ALL_VARS.includes(k), k); assert.ok(isHex(v), k + ' ' + v); }
    if (vars['--bar']) { assert.ok(contrast(vars['--bar'], vars['--bar-track']) >= 3 - 0.01, `barre/piste ${bg}`); assert.ok(contrast(vars['--bar'], card) >= 3 - 0.01, `barre/carte ${bg}`); }
    if (vars['--combo']) assert.ok(contrast(vars['--combo'], card) >= 3 - 0.01, `combo ${bg}`);
    for (const k of ['ok', 'ko', 'wa']) if (vars['--' + k]) { assert.ok(contrast(vars['--' + k], card) >= 3 - 0.01, `${k} ${bg}`); assert.ok(isHex(vars['--' + k + '-bg']) && isHex(vars['--' + k + '-line'])); }
    if (!colorsActive(c)) assert.deepEqual(vars, {});
  }
  assert.equal(COLOR_ROLES.length, 6);
});
test('synchro : barColors, le plus récent gagne, absent des deux côtés sans effet', () => {
  const base = { attempts: [], sessions: [], notes: [], tf: [], purchases: [], customThemes: [], questsDone: [], focusLog: [], tomb: { sessions: [], attempts: [], resetTs: 0 } };
  const a = { ...base, barColors: { hue: 10, preset: null, roles: {}, step: 0, ts: 5 } }, b = { ...base, barColors: { hue: 200, preset: null, roles: {}, step: 1, ts: 9 } };
  assert.equal(merge(a, b).barColors.hue, 200); assert.equal(merge(b, a).barColors.hue, 200); assert.equal(merge(base, base).barColors, undefined);
  assert.notEqual(digest(merge(a, a)), digest(merge(b, b)));
});
test('sauvegarde : barColors et réglages enregistrés exportés puis importés proprement', () => {
  const colors = { hue: 40, preset: null, roles: { ok: '#00FF00' }, step: 2, ts: 50 }, mine = [{ id: 'u-abc12345', name: 'Doux', hue: 120, roles: {} }];
  const doc = buildBackup({ attempts: [], state: [], notes: [], settings: {}, sessions: [], items: [], barColors: colors, barPresets: mine, now: 1 });
  assert.ok(validateBackup(doc).ok);
  const local = { attempts: [], notes: new Map(), sessions: [], settings: {}, byId: new Map(), examDate: 20270115, barColors: { ...colors, hue: 5, ts: 10 }, barPresets: [] };
  for (const mode of ['merge', 'replace']) {
    const ops = planImport(doc, local, mode).ops, bc = ops.find(o => o.key === 'barColors'), bp = ops.find(o => o.key === 'barPresets');
    assert.equal(bc.put.hue, 40, mode); assert.equal(bp.put.length, 1, mode);
  }
  const newer = planImport(doc, { ...local, barColors: { ...colors, hue: 5, ts: 99 } }, 'merge').ops.find(o => o.key === 'barColors');
  assert.equal(newer, undefined, 'un réglage local plus récent n\'est pas écrasé');
  const hostile = planImport({ ...doc, barColors: { hue: 'x', roles: { bar: '<script>' }, ts: 1e15 }, barPresets: [{ id: '<x>', name: 5 }] }, local, 'merge').ops;
  assert.equal(hostile.find(o => o.key === 'barPresets'), undefined);
});

/* ---------- éditeur de thèmes : barre, piste, combo dans la palette d'un thème ---------- */
import * as Studio from '../studio.js';
import * as T from '../themes.js';
import { PRESETS as PRE } from '../suggest.js';
Studio.init({ T });
const baseTheme = (bg, acc) => ({ id: 'c-test1234', name: 'Test', bg, acc, intensity: 70, blur: 0 });
function lisible(e) { const out = []; for (const m of ['dark', 'light']) { const p = T.paletteOf(e)[m]; out.push(...T.checkPalette({ ...p, ok: p.ok, wa: p.wa, ko: p.ko }, m).map(x => m + ' ' + x)); } return out; }

test('thème : barre, piste et combo gardés, valeurs invalides jetées, variables CSS prêtes', () => {
  const c = T.cleanCustom({ ...baseTheme('#101820', '#FF8A3C'), ov: { dark: { bar: '#00ff00', bt: '#222222', cb: '#ff00aa', evil: '#000000' }, light: { bar: 'vert', cb: '#112233' } } });
  assert.deepEqual(c.ov.dark, { bar: '#00FF00', bt: '#222222', cb: '#FF00AA' }); assert.deepEqual(c.ov.light, { cb: '#112233' });
  const v = T.cssVars(T.paletteOf(c).dark, 'dark'); assert.equal(v['--bar'], '#00FF00'); assert.equal(v['--bar-track'], '#222222'); assert.equal(v['--combo'], '#FF00AA');
  const none = T.cssVars(T.paletteOf(baseTheme('#101820', '#FF8A3C')).dark, 'dark'); assert.equal(none['--bar'], ''); assert.equal(none['--combo'], '');
  assert.ok(T.checkPalette({ ...T.paletteOf(c).dark, bar: '#101820' }, 'dark').some(x => /barre/.test(x)));
});
test('éditeur : harmonies et modèles donnent un thème lisible dans les deux modes, 7 harmonies × 300 fonds', () => {
  const r = rnd(4242);
  for (let i = 0; i < 300; i++) {
    for (let h = 0; h < 7; h++) {
      const e = baseTheme(hex(r), hex(r)), mode = r() < 0.5 ? 'dark' : 'light', hue = toHsl(T.paletteOf(e)[mode].acc)[0] + [180, 30, -30, 120, -120, 150, 0][h];
      Studio.fillRoles(e, mode, hue, true); const c = T.cleanCustom(e); assert.ok(c, 'thème accepté');
      assert.deepEqual(lisible(c).filter(x => x.startsWith(mode)), [], `fond ${e.bg} mode ${mode} harmonie ${h}`);
    }
  }
});
test('éditeur : 24 modèles appliqués à des thèmes de départ variés, tous lisibles et acceptés', () => {
  const r = rnd(7);
  for (const x of PRE) for (let i = 0; i < 6; i++) { const e = baseTheme(hex(r), hex(r)); e.layers = null; Studio.applyPreset(e, x); const c = T.cleanCustom(e); assert.ok(c, x.id); assert.equal(c.bg, x.bg.toUpperCase()); assert.deepEqual(lisible(c), [], x.id + ' ' + x.bg); assert.ok(c.ov.dark.bar && c.ov.light.bt && c.ov.dark.cb, x.id); }
});
test('éditeur : « compléter » ne touche pas aux couleurs déjà choisies', () => {
  const e = baseTheme('#101820', '#FF8A3C'); e.ov = { dark: { bar: '#00FF00' } };
  Studio.fillRoles(e, 'dark', 30, false, true); assert.equal(e.ov.dark.bar, '#00FF00'); assert.ok(e.ov.dark.bt && e.ov.dark.cb && e.ov.dark.ok);
});
test('profil et prix : les nouvelles clés comptent comme des couleurs retouchées', async () => {
  const V = await import('../themev2.js'), a = T.cleanCustom({ ...baseTheme('#101820', '#FF8A3C') }), b = T.cleanCustom({ ...baseTheme('#101820', '#FF8A3C'), ov: { dark: { bar: '#00FF00', bt: '#222222', cb: '#FF00AA' } } });
  assert.equal(V.profile(b).ov - V.profile(a).ov, 3); assert.ok(V.priceBreakdown(b).price >= V.priceBreakdown(a).price);
});
