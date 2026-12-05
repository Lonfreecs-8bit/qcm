import test from 'node:test';
import assert from 'node:assert/strict';
import { PAGES, ALL, TIPS, TOURS, ROUTE_PAGE, WHY, search, pickTip, answerHTML, find, pageOf } from '../guide.js';
import * as G from '../gacha.js';
import { RULES } from '../market.js';
import { LIMITS } from '../themev2.js';
import { CHEST_MIN, DAILY_CAP, FREEZE_PRICE, FREEZE_MAX_STOCK, BOSS } from '../loot.js';
import { EVENTS } from '../events.js';

const ROUTES = /^(home|train|exam|errors|stats|rewards|shop|gacha|doudou|profile|group|plan|pipe(\/\d+)?|boss|tf|guide(\/[a-z0-9-]+)?|settings(\/(donnees|signal|avance))?)$/;
test('guide : identifiants uniques, pages complètes, boutons vers des écrans qui existent', () => {
  assert.ok(PAGES.length >= 7); assert.ok(ALL.length >= 50, 'une vraie FAQ');
  assert.equal(new Set(ALL.map(x => x.id)).size, ALL.length); assert.equal(new Set(PAGES.map(p => p.id)).size, PAGES.length);
  for (const p of PAGES) { assert.ok(p.title && p.blurb && p.icon && p.items.length >= 4, p.id); }
  for (const it of ALL) { assert.ok(it.q.endsWith('?') || it.q.length > 6, it.id); assert.ok(it.a.length > 40, it.id); for (const a of it.act || []) { assert.match(a.go, ROUTES, `${it.id} → ${a.go}`); assert.ok(a.label, it.id); } }
  for (const t of TIPS) if (t.go) assert.match(t.go, ROUTES, t.id);
  for (const [r, pg] of Object.entries(ROUTE_PAGE)) assert.ok(pageOf(pg), `${r} → ${pg}`);
  for (const [k, q] of Object.entries(WHY)) assert.ok(find(q), `${k} → ${q}`);
});
test('guide : les chiffres sont ceux du code (aucune dérive possible)', () => {
  const t = id => find(id).a;
  assert.match(t('gacha'), new RegExp(`${G.COST[1]} pièces`)); assert.match(t('gacha'), new RegExp(`${G.COST[10]}`)); assert.match(t('gacha'), /commun 60 %/); assert.match(t('gacha'), /légendaire 2,5 %/);
  assert.match(t('pity'), new RegExp(`${G.PITY.epic}ᵉ`)); assert.match(t('pity'), new RegExp(`${G.PITY.legend}ᵉ`)); assert.match(t('pity'), new RegExp(`${G.PITY.mythic}ᵉ`));
  assert.match(t('free'), new RegExp(String(G.FREE_MIN_ANSWERS)));
  assert.match(t('marche'), new RegExp(`${RULES.sellerAnswers} QCM`)); assert.match(t('marche'), new RegExp(`${RULES.minPrice} à ${RULES.maxPrice}`)); assert.match(t('marche'), new RegExp(`${RULES.maxItems}`)); assert.match(t('marche'), new RegExp(`${RULES.delayHours} h`));
  assert.match(t('achat'), new RegExp(String(RULES.refundMs / 60000))); assert.match(t('gains'), new RegExp(String(RULES.cap)));
  assert.match(t('studio'), new RegExp(`${LIMITS.layers} couches`)); assert.match(t('studio'), new RegExp(`${LIMITS.maxW}×${LIMITS.maxH}`));
  assert.match(t('coffres'), new RegExp(`${CHEST_MIN} QCM`)); assert.match(t('coffres'), new RegExp(`${DAILY_CAP} coffres`));
  assert.match(t('serie'), new RegExp(`${FREEZE_PRICE} pièces`)); assert.match(t('serie'), new RegExp(`${FREEZE_MAX_STOCK} en réserve`));
  assert.match(t('boss'), new RegExp(`${BOSS.n} QCM`)); assert.match(t('boss'), new RegExp(`${BOSS.hp} points`));
  const ev = EVENTS.noel; for (const s of ev.steps) assert.ok(t('noel').toLowerCase().includes(s.title.toLowerCase()), s.title);
  assert.match(t('deal'), new RegExp(`${G.DEAL.n} objets`));
});
test('guide : jamais de code secret dans le contenu', () => {
  const all = JSON.stringify([PAGES, TIPS, TOURS]); assert.ok(!/ADMIN\s*\d/i.test(all)); assert.ok(!/[0-9a-f]{64}/i.test(all));
});
test('recherche : synonymes, accents, fautes légères, plusieurs mots', () => {
  const top = q => search(q, 3).map(x => x.id);
  assert.ok(top('thème disparu').includes('perdu')); assert.ok(top('theme disparu').includes('perdu'), 'sans accent');
  assert.equal(top('gacha')[0], 'gacha'); assert.ok(top('capsule').includes('gacha')); assert.ok(top('chances').some(i => ['gacha', 'pity'].includes(i)));
  assert.ok(top('gel de série').includes('serie')); assert.ok(top('argent').includes('pieces')); assert.ok(top('sauvgarde').includes('backup'), 'faute de frappe');
  assert.ok(top('relier ipad mac').includes('sync')); assert.ok(top('vendre un thème').includes('marche')); assert.ok(top('noel').includes('noel')); assert.ok(top('doublon').includes('eclats'));
  assert.deepEqual(search('', 5), []); assert.deepEqual(search('zzzzqqqq', 5), []);
});
test('astuces : adaptées à ce que tu as fait, stables sur la journée, sans répétition immédiate', () => {
  const none = pickTip({}, 5, []), again = pickTip({}, 5, []); assert.equal(none.id, again.id);
  assert.ok(TIPS.every(t => t.text.length > 20 && t.text.length < 140));
  const withFree = pickTip({ freeReady: true }, 0, TIPS.filter(t => t.id !== 't-free').map(t => t.id)); assert.equal(withFree.id, 't-free', 'seule astuce restante');
  assert.ok(![...Array(20).keys()].map(d => pickTip({ focus: 4, tf: 3, boss: 2, sync: true, pulls: 5, editor: true }, d, []).id).some(id => ['t-focus', 't-vf', 't-boss', 't-sync', 't-pull', 't-studio'].includes(id)), 'pas d\'astuce sur ce que tu connais déjà');
  const seen = TIPS.slice(0, -1).map(t => t.id); assert.ok(pickTip({ errors: 1, streak: 5, freeReady: true, event: true, editor: false, customThemes: 0 }, 1, seen)); // jamais null tant qu'il en reste
});
test('réponses : tout est échappé, seul le gras et les paragraphes passent', () => {
  assert.equal(answerHTML('a **b** <script>x</script>\nc'), '<p>a <b>b</b> &lt;script&gt;x&lt;/script&gt;</p><p>c</p>');
  for (const it of ALL) assert.ok(!/<script|onerror=/i.test(answerHTML(it.a)));
});
test('visites guidées : chaque étape a un sélecteur et un texte', () => {
  for (const [n, steps] of Object.entries(TOURS)) { assert.ok(steps.length >= 2, n); for (const s of steps) { assert.ok(s.sel && s.text, n); assert.ok(s.text.length < 160, n); } }
});
