import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as C from '../colorlab.js';
import { allPresets, PRESET_DEFS, presetTokens } from '../colorpresets.js';
import * as K from '../colortokens.js';
import { isCode } from '../errcodes.js';

// PRNG à graine fixe (mulberry32) : les tests de propriété sont reproductibles.
const rng = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const randHex = r => '#' + Array.from({ length: 6 }, () => '0123456789ABCDEF'[Math.floor(r() * 16)]).join('');
const HEX = /^#[0-9A-F]{6}$/;

test('analyse : hex 3/4/6/8 chiffres, noms, rgb(), hsl(), transparent', () => {
  assert.equal(C.normHex('#fff'), '#FFFFFF'); assert.equal(C.normHex('#f00f'), '#FF0000'); assert.equal(C.normHex('ABCDEF'), '#ABCDEF');
  assert.equal(C.normHex('#FF000080', '#000000'), '#800000'); assert.equal(C.normHex('#FFFFFF80'), '#FFFFFF');
  assert.equal(C.normHex('navy'), '#000080'); assert.equal(C.normHex(' Red '), '#FF0000');
  assert.equal(C.normHex('rgb(10, 20, 30)'), '#0A141E'); assert.equal(C.normHex('hsl(0 100% 50%)'), '#FF0000');
  assert.equal(C.normHex('transparent'), null); assert.equal(C.normHex('#00000000'), null);
  for (const bad of ['', '#12', '#12345', '#1234567', 'zzz', null, undefined, 42, {}, 'rgb(1,2)', '#GGGGGG', 'x'.repeat(100)]) assert.equal(C.normHex(bad), null, String(bad));
});
test('conversions sRGB ↔ OKLab ↔ OKLCH : aller-retour < 1e-3 sur 3000 couleurs', () => {
  const r = rng(1);
  for (let i = 0; i < 3000; i++) {
    const c = { r: Math.floor(r() * 256), g: Math.floor(r() * 256), b: Math.floor(r() * 256) };
    const lab = C.rgbToLab(c), back = C.labToRgb(lab);
    assert.ok(Math.abs(back.r - c.r) < 1e-3 && Math.abs(back.g - c.g) < 1e-3 && Math.abs(back.b - c.b) < 1e-3, JSON.stringify(c));
    const l2 = C.lchToLab(C.labToLch(lab)); assert.ok(Math.abs(l2.L - lab.L) < 1e-9 && Math.abs(l2.a - lab.a) < 1e-6 && Math.abs(l2.b - lab.b) < 1e-6);
  }
  assert.equal(C.lchToHex(C.hexToLch('#336699')), '#336699');
});
test('valeurs de référence : blanc, noir, gris pur (teinte indéfinie)', () => {
  const w = C.rgbToLab({ r: 255, g: 255, b: 255 }); assert.ok(Math.abs(w.L - 1) < 1e-3 && Math.abs(w.a) < 1e-3 && Math.abs(w.b) < 1e-3);
  assert.equal(C.hexToLch('#808080').achromatic, true); assert.equal(C.hexToLch('#000').h, 0);
  assert.ok(Math.abs(C.contrast('#000', '#fff') - 21) < 1e-9); assert.equal(C.contrast('#777', '#777'), 1);
});
test('gamut : toute sortie est un hex valide, même pour L, C, h absurdes', () => {
  const r = rng(2);
  for (let i = 0; i < 3000; i++) assert.match(C.lchToHex({ L: r() * 1.6 - 0.3, C: r() * 0.8, h: r() * 1000 - 300 }), HEX);
  for (const v of [NaN, Infinity, -Infinity, undefined]) assert.match(C.lchToHex({ L: v, C: v, h: v }), HEX);
});
test('contraste : ensureContrast atteint toujours la cible (4,5 / 3) sur 3000 couples aléatoires, sans dériver la teinte', () => {
  const r = rng(3);
  for (let i = 0; i < 3000; i++) {
    const fg = randHex(r), bg = randHex(r), target = r() < 0.5 ? 4.5 : 3;
    const out = C.ensureContrast(fg, bg, target);
    assert.match(out, HEX); assert.ok(C.contrast(out, bg) >= target, `${fg} sur ${bg} → ${out} (${C.contrast(out, bg)})`);
    const a = C.hexToLch(fg), b = C.hexToLch(out);
    if (out !== fg && a.C > 0.05 && b.C > 0.05 && a.L > 0.1 && a.L < 0.9 && b.L > 0.15 && b.L < 0.9) { const d = Math.abs(((a.h - b.h + 540) % 360) - 180); assert.ok(d < 12, `teinte dérivée ${fg} → ${out} (${d})`); }
  }
  assert.equal(C.ensureContrast('#222', '#fff', 4.5), '#222222'); // déjà bon : inchangé
});
test('contraste multi-fonds et cible 7 : meilleur effort, jamais d\'exception', () => {
  const out = C.ensureContrast('#888', ['#000', '#fff'], 4.5); assert.match(out, HEX);
  assert.match(C.ensureContrast('#7f7f7f', '#7f7f7f', 7), HEX);
});
test('daltonisme : simulation stable, gris inchangés, écart ΔE', () => {
  for (const k of ['protan', 'deutan', 'tritan']) { const g = C.hexToLch(C.simulate('#808080', k)); assert.ok(g.C < 0.02, k); assert.match(C.simulate('#FF0000', k), HEX); }
  assert.equal(C.simulate('#123456', 'inconnu'), '#123456');
  assert.ok(C.deltaE('#000', '#fff') > 90); assert.equal(C.deltaE('#123456', '#123456'), 0);
  assert.ok(C.minPairDE(['#FF0000', '#00FF00']) < C.minPairDE(['#FF0000', '#0000FF']) + 100);
});
test('palette : 3000 entrées aléatoires → jamais d\'exception, contrastes toujours tenus, aucune valeur NaN ni hors gamut', () => {
  const r = rng(4), inputs = [];
  for (let i = 0; i < 1500; i++) inputs.push(randHex(r));
  inputs.push('#000', '#fff', '#808080', '#ff0000', '#00ff00', '#0000ff', '#ffff00', 'transparent', '', 'n\'importe quoi', null, undefined, 12, {}, '#12345678', '#0f08', 'navy', 'rgb(300,0,0)', '#7f7f7f', '#010101', '#fefefe', '#7f7f80');
  for (const inp of inputs) for (const role of ['bg', 'accent']) {
    const lvl = r() < 0.2 ? 'aaa' : 'aa', mode = ['auto', 'dark', 'light'][Math.floor(r() * 3)], p = C.generatePalette(inp, { role, mode, level: lvl, harmony: Object.keys(C.HARMONIES)[Math.floor(r() * 6)], vivid: r() * 1.5, oled: r() < 0.2 });
    assert.deepEqual(Object.keys(p.tokens), C.PALETTE_KEYS);
    for (const k of C.PALETTE_KEYS) assert.match(p.tokens[k], HEX, `${inp} ${k}`);
    assert.ok(p.checks.ok, `${inp} ${role} ${mode} ${lvl}: ${JSON.stringify(p.checks.failures)}`);
    assert.ok(Number.isFinite(p.cvd.minDeltaE)); assert.ok(p.mode === 'dark' || p.mode === 'light');
  }
});
test('palette : déterministe (même entrée = même sortie) et valeurs invalides = palette par défaut valide', () => {
  const a = C.generatePalette('#336699', { harmony: 'triade' }), b = C.generatePalette('#336699', { harmony: 'triade' });
  assert.deepEqual(a, b); assert.deepEqual(C.suggest('#a1b2c3'), C.suggest('#a1b2c3'));
  const bad = C.generatePalette('pas une couleur'); assert.equal(bad.valid, false); assert.ok(bad.checks.ok);
  assert.deepEqual(C.generatePalette('transparent').tokens, C.generatePalette(null).tokens);
  assert.ok(C.generatePalette('#12345678').valid); // alpha composé sur blanc
});
test('cas limites : fond très clair, très sombre, gris pur, saturé', () => {
  for (const [c, mode] of [['#FFFFFF', 'light'], ['#000000', 'dark'], ['#808080', null], ['#FF00FF', null], ['#00FF00', null], ['#7F7F7F', null]]) {
    const p = C.generatePalette(c, { role: 'bg' }); assert.ok(p.checks.ok, c); if (mode) assert.equal(p.mode, mode, c);
  }
  const grey = C.generatePalette('#808080', { role: 'accent' }); assert.ok(grey.checks.ok); // teinte indéfinie : accent neutre, pas de NaN
  for (const v of Object.values(grey.tokens)) assert.match(v, HEX);
  assert.equal(C.generatePalette('#000000', { oled: true }).tokens.bg, '#000000');
});
test('barre de progression : remplissage / piste ≥ 3 : 1 (≥ 4,5 : 1 en AAA) pour 1000 fonds', () => {
  const r = rng(5);
  for (let i = 0; i < 1000; i++) { const lvl = i % 5 === 0 ? 'aaa' : 'aa', p = C.generatePalette(randHex(r), { level: lvl }); assert.ok(C.contrast(p.tokens['bar-fill'], p.tokens['bar-track']) >= (lvl === 'aaa' ? 4.5 : 3)); }
});
test('succès / erreur / attention : jamais deux à la fois indiscernables en daltonisme (ΔE ≥ 8) ou alors icône demandée', () => {
  const r = rng(6);
  for (let i = 0; i < 600; i++) { const p = C.generatePalette(randHex(r), { mode: i % 2 ? 'light' : 'dark' }); const m = C.minPairDE([p.tokens.ok, p.tokens.ko, p.tokens.wa]); if (m < C.CVD_MIN_DE) assert.equal(p.cvd.needsIcons, true); else assert.equal(p.cvd.needsIcons, false); }
});
test('suggest : 6 variantes classées par score décroissant, toutes valides', () => {
  for (const inp of ['#336699', '#fff', '#000', 'rouge', '#808080']) { const v = C.suggest(inp); assert.equal(v.length, 6); assert.equal(new Set(v.map(x => x.harmony)).size, 6);
    for (let i = 1; i < v.length; i++) assert.ok(v[i - 1].score >= v[i].score); for (const x of v) { assert.ok(x.checks.ok); assert.ok(x.score >= 0 && x.score <= 100); } }
});
test('checkTokens : détecte un contraste insuffisant et un jeton manquant', () => {
  const t = { ...C.generatePalette('#0D0F12').tokens }; assert.equal(C.checkTokens(t).ok, true);
  t.tx = t.bg; const c = C.checkTokens(t); assert.equal(c.ok, false); assert.ok(c.failures.some(f => f.a === 'tx'));
  assert.equal(C.checkTokens({}).ok, false);
});

/* ---------- modèles ---------- */
test('modèles : au moins 24, identifiants uniques, noms uniques', () => {
  assert.ok(PRESET_DEFS.length >= 24); assert.equal(new Set(PRESET_DEFS.map(p => p.id)).size, PRESET_DEFS.length); assert.equal(new Set(PRESET_DEFS.map(p => p.name)).size, PRESET_DEFS.length);
  assert.ok(PRESET_DEFS.some(p => p.mode === 'dark') && PRESET_DEFS.some(p => p.mode === 'light'));
});
test('chaque modèle tient TOUS les contrastes cibles (AA, ou AAA pour « contraste élevé »)', () => {
  for (const p of allPresets()) {
    assert.deepEqual(Object.keys(p.tokens), C.PALETTE_KEYS, p.id);
    const chk = C.checkTokens(p.tokens, p.level); assert.ok(chk.ok, `${p.id} : ${JSON.stringify(chk.failures)}`);
    for (const v of Object.values(p.tokens)) assert.match(v, HEX);
    const dark = C.luminance(p.tokens.bg) < 0.4; assert.equal(dark, p.mode === 'dark', `${p.id} : mode ${p.mode} incohérent avec le fond`);
  }
  for (const id of ['contraste-nuit', 'contraste-jour']) { const p = presetTokens(id); assert.equal(p.level, 'aaa'); assert.ok(C.contrast(p.tokens.tx, p.tokens.bg) >= 7); }
});
test('modèles daltonien-friendly : succès / erreur / attention distinguables', () => { for (const id of ['dalto-nuit', 'dalto-jour']) assert.equal(presetTokens(id).cvd.needsIcons, false, id); });
test('modèles : couleurs attendues (OLED = noir pur, sumi sobre, présence de sakura, forêt, océan, désert, pastel, néon, sépia)', () => {
  assert.equal(presetTokens('oled-ambre').tokens.bg, '#000000');
  for (const k of ['sakura', 'sumi', 'foret', 'ocean', 'desert', 'pastel', 'neon', 'sepia', 'minimal', 'oled', 'dalto', 'contraste']) assert.ok(PRESET_DEFS.some(p => p.id.includes(k)), k);
  assert.equal(presetTokens('inconnu'), null);
});

/* ---------- jetons et stockage ---------- */
test('jetons : chaque jeton généré existe, chaque variable CSS est définie dans style.css', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  for (const k of C.PALETTE_KEYS) assert.ok(K.isToken(k), k);
  const defined = new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map(m => m[1]));
  for (const t of K.TOKENS) assert.ok(defined.has(t.css), `variable ${t.css} non définie dans style.css`);
  assert.equal(new Set(K.TOKEN_IDS).size, K.TOKEN_IDS.length);
  for (const t of K.TOKENS) assert.ok(K.GROUPS.some(g => g[0] === t.group), t.id);
});
test('CSS : toute variable référencée par var(--x) est définie (style.css ou posée par un script)', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  const defined = new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map(m => m[1]));
  const js = readdirSync(new URL('../', import.meta.url)).filter(f => f.endsWith('.js')).map(f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')).join('\n');
  const used = new Set([...css.matchAll(/var\((--[a-z0-9-]+)/g)].map(m => m[1])), missing = [...used].filter(v => !defined.has(v) && !js.includes(v));
  assert.deepEqual(missing, [], 'variables CSS non définies : ' + missing.join(', '));
});
test('stockage : valeurs invalides rejetées avec un code d\'errcodes (E-THM-001 / E-THM-002)', () => {
  let s = K.migrate(null).store; assert.equal(s.v, K.STORE_VERSION);
  for (const bad of ['rouge vif', '#12', '', null, 12, 'transparent', 'rgba(0,0,0,.5)', '#00000080']) { const r = K.setToken(s, 'dark', 'acc', bad); assert.equal(r.error, 'E-THM-001', String(bad)); assert.ok(isCode(r.error)); assert.deepEqual(r.store, s); }
  assert.equal(K.setToken(s, 'dark', 'nimporte', '#fff').error, 'E-THM-001');
  const ok = K.setToken(s, 'dark', 'acc', 'navy'); assert.equal(ok.error, null); assert.equal(ok.store.dark.acc, '#000080'); assert.equal(s.dark.acc, undefined, 'immuable');
  assert.deepEqual(K.cssVars(ok.store, 'dark'), { '--acc': '#000080' }); assert.deepEqual(K.cssVars(ok.store, 'light'), {});
  assert.equal(K.resetToken(ok.store, 'dark', 'acc').dark.acc, undefined); assert.deepEqual(K.resetAll(ok.store).dark, {});
});
test('migration : v0 à plat, v1 {tokens}, v2, texte JSON, ancien format, futur, corrompu', () => {
  assert.deepEqual(K.migrate({ acc: '#FF0000', bg: '#000' }).store.light, { acc: '#FF0000', bg: '#000000' });
  const v1 = K.migrate({ v: 1, tokens: { tx: '#fff', ko: 'zzz' } }); assert.equal(v1.from, 1); assert.deepEqual(v1.store.dark, { tx: '#FFFFFF' }); assert.equal(v1.rejected[0].code, 'E-THM-001');
  const v2 = K.migrate(JSON.stringify({ v: 2, dark: { acc: '#123456' }, light: { acc: 'x' }, presets: [{ id: 'u1', name: ' Mon  thème ', mode: 'light', tokens: { bg: '#fff' }, ts: 5 }] }));
  assert.deepEqual(v2.store.dark, { acc: '#123456' }); assert.deepEqual(v2.store.light, {}); assert.equal(v2.store.presets[0].name, 'Mon thème');
  const fut = K.migrate({ v: 99, dark: { acc: '#111111' }, nouveau: 1 }); assert.equal(fut.store.v, K.STORE_VERSION); assert.equal(fut.store.dark.acc, '#111111');
  for (const junk of [null, undefined, 'pas du json', '[1,2]', 12, [], '{"v":2,"dark":5}']) { const m = K.migrate(junk); assert.equal(m.store.v, 2); assert.deepEqual(m.store.dark, {}); }
  const again = K.migrate(JSON.parse(JSON.stringify(v2.store))); assert.deepEqual(again.store, v2.store); // idempotent
});
test('modèles personnels : enregistrer, renommer, dupliquer, supprimer, limites', () => {
  let s = K.migrate(null).store;
  assert.equal(K.savePreset(s, '   ', 'dark', { bg: '#000' }, 1).error, 'E-THM-002'); assert.equal(K.savePreset(s, 'x', 'dark', {}, 1).error, 'E-THM-002'); assert.equal(K.savePreset(s, 'x', 'dark', { bg: 'nope' }, 1).error, 'E-THM-002');
  const a = K.savePreset(s, 'Mon thème', 'light', { bg: '#fff', acc: '#123' }, 100); assert.equal(a.error, null); s = a.store; assert.equal(s.presets.length, 1);
  const d = K.duplicatePreset(s, a.preset.id, 100); s = d.store; assert.equal(s.presets.length, 2); assert.notEqual(d.preset.id, a.preset.id); assert.match(d.preset.name, /copie/);
  const dd = K.duplicatePreset(s, 'sepia', 200); s = dd.store; assert.equal(dd.preset.mode, 'light'); assert.equal(Object.keys(dd.preset.tokens).length, C.PALETTE_KEYS.length);
  assert.equal(K.renamePreset(s, a.preset.id, '').error, 'E-THM-002'); s = K.renamePreset(s, a.preset.id, '<b>Nouveau</b>').store; assert.equal(s.presets[0].name, 'bNouveau/b');
  assert.equal(K.renamePreset(s, 'inconnu', 'x').error, 'E-THM-002');
  s = K.deletePreset(s, a.preset.id); assert.equal(s.presets.length, 2); assert.equal(K.listPresets(s).length, PRESET_DEFS.length + 2);
  let big = K.migrate(null).store; for (let i = 0; i < 40; i++) big = K.savePreset(big, 'p' + i, 'dark', { bg: '#000' }, i).store; assert.equal(big.presets.length, K.MAX_USER_PRESETS);
  assert.equal(new Set(big.presets.map(p => p.id)).size, big.presets.length);
});
test('import / export JSON : aller-retour, couleurs invalides écartées avec code, fichier illisible refusé', () => {
  let s = K.setToken(K.migrate(null).store, 'dark', 'bar-fill', '#FFAA00').store; s = K.savePreset(s, 'Test', 'dark', { bg: '#101010' }, 7).store;
  const txt = K.exportJSON(s), back = K.importJSON(txt); assert.equal(back.error, null); assert.deepEqual(back.store.dark, s.dark); assert.equal(back.store.presets[0].name, 'Test');
  const part = K.importJSON(JSON.stringify({ v: 2, dark: { acc: '#FF0000', tx: 'rose bonbon', zzz: '#fff' } })); assert.equal(part.error, null); assert.deepEqual(part.store.dark, { acc: '#FF0000' });
  assert.equal(part.rejected.length, 2); for (const r of part.rejected) assert.ok(isCode(r.code));
  for (const bad of ['', '   ', 'pas du json', '[]', '"x"', '{}', JSON.stringify({ v: 2, dark: { acc: 'nope' } }), 'x'.repeat(K.MAX_JSON + 1), null, 5]) { const r = K.importJSON(bad, s); assert.equal(r.error, 'E-THM-002', String(bad).slice(0, 20)); assert.deepEqual(r.store, s, 'rien n\'est modifié'); }
  const twice = K.importJSON(txt, back.store); assert.equal(new Set(twice.store.presets.map(p => p.id)).size, twice.store.presets.length);
});
test('appliquer un jeu de jetons remplace la personnalisation du mode, et rejette les invalides', () => {
  const p = presetTokens('sepia'), r = K.applyTokens(K.migrate(null).store, 'light', { ...p.tokens, acc: 'nope' }); assert.equal(r.rejected.length, 1); assert.equal(r.store.light.bg, p.tokens.bg); assert.deepEqual(r.store.dark, {});
});
test('palette suggérée → jetons applicables : chaque variante passe par le stockage sans perte', () => {
  for (const v of C.suggest('#2255aa')) { const r = K.applyTokens(K.migrate(null).store, v.mode, v.tokens); assert.equal(r.rejected.length, 0); assert.deepEqual(r.store[v.mode], v.tokens); }
});

/* ---------- hors-ligne : service worker ---------- */
test('sw.js : chaque fichier listé existe, et chaque module JS de l\'app y figure (sinon l\'app plante hors-ligne)', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), list = [...sw.slice(sw.indexOf('const FILES')).split(']')[0].matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './');
  for (const f of list) assert.ok(readdirSync(new URL('../', import.meta.url)).includes(f.split('/')[0]), `fichier absent : ${f}`);
  const mods = readdirSync(new URL('../', import.meta.url)).filter(f => f.endsWith('.js') && !['sw.js'].includes(f));
  for (const m of mods) assert.ok(list.includes(m), `${m} manque dans FILES de sw.js`);
  assert.equal(new Set(list).size, list.length, 'doublon dans FILES');
  assert.match(sw, /CACHE = 'qcm-trainer-v(\d+)'/);
});
test('index.html : copie locale des couleurs lue au démarrage (pas de flash), valeurs filtrées', () => {
  const h = readFileSync(new URL('../index.html', import.meta.url), 'utf8'); assert.ok(h.includes("qcm-colorvars")); assert.ok(/\^#\[0-9a-f\]\{6\}\$/.test(h));
});
