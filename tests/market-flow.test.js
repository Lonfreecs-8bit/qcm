// Scénarios complets du serveur (administration + marché) sur une vraie base PostgreSQL. Ignorés si QCM_PG n'est pas défini.
// Lancer : $PGDATABASE contient le schéma ; chaque exécution repart d'une base vide (tables vidées).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cleanCustom } from '../themes.js';
import { price, rleEncode } from '../themev2.js';
import { sellerGain } from '../market.js';

const RUN = !!process.env.QCM_PG;
const run = sql => { const r = spawnSync('psql', ['-X', '-q', '-A', '-t', '-F', '\t', '-v', 'ON_ERROR_STOP=1', '-f', '-'], { input: sql, encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error(r.stderr || 'psql'); return r.stdout.trim(); };
const tok = c => c.repeat(32).slice(0, 32);
const T = { A: tok('a'), B: tok('b'), C: tok('c'), D: tok('d'), E: tok('e'), N: tok('9') };
const J = o => '$j$' + JSON.stringify(o) + '$j$::jsonb';
// Appelle une fonction du serveur : renvoie l'objet JSON, ou { err: 'code' } si elle lève une exception.
const call = (fn, ...args) => {
  const a = args.map(x => (x === null ? 'null' : typeof x === 'object' ? J(x) : typeof x === 'number' ? String(x) : typeof x === 'boolean' ? String(x) : `'${String(x).replace(/'/g, "''")}'`)).join(', ');
  const out = run(`select _t($q$select ${fn}(${a})::text$q$);`);
  if (out.startsWith('ERR:')) return { err: out.slice(4) };
  return out && out !== 'null' ? JSON.parse(out) : null;
};
const sql = q => run(q);
const events = (who, n, daysSpread = 5, score = 1) => sql(`insert into qcm_events (member_id, item_id, ts, blk, ch, score, fautes, mode) select (select id from qcm_members where token_hash = sha256(convert_to('${T[who]}', 'UTF8'))), 'Q' || g, (extract(epoch from now()) * 1000)::bigint - (g % ${daysSpread}) * 86400000 - g * 1000, 'mi', 1, ${score}, 0, 'train' from generate_series(1, ${n}) g;`);
const age = (who, hours) => sql(`update qcm_members set joined_at = now() - interval '${hours} hours' where token_hash = sha256(convert_to('${T[who]}', 'UTF8'));`);
const L = o => ({ op: 100, spd: 100, blur: 0, blend: 'normal', zone: 'all', react: 'none', dx: 0, dy: 0, ...o });
const theme = (seed, extra = {}) => cleanCustom({ id: 'c-flow' + seed, name: 'Thème ' + seed, bg: '#' + (0x101820 + seed * 4099).toString(16).padStart(6, '0'), acc: '#FF8A3C', intensity: 70, scene: null, image: null, poster: null, blur: 0, ...extra });
const withMedia = n => theme(n, { layers: [L({ t: 'pix', w: 32, h: 18, pal: [null, '#FFFFFF', '#FF5C86'], fr: [rleEncode(Uint8Array.from({ length: 576 }, (_, i) => (i * n) % 3 === 0 ? 1 : 2))], fps: 6, scale: 'cover' }), L({ t: 'part', k: 'stars', n: 50, sz: 2, c: ['#FFFFFF'], wind: 0, react: 'answer' })] });

test('administration + marché de bout en bout', { skip: !RUN }, () => {
  sql(`truncate qcm_groups cascade; truncate qcm_bans, qcm_invites restart identity cascade;
       create or replace function _t(q text) returns text language plpgsql as $f$ declare r text; begin execute q into r; return coalesce(r, 'null'); exception when others then return 'ERR:' || sqlerrm; end $f$;`);
  // groupe : A (créateur), B, C, D, E (rejoignent) ; N (tout nouveau)
  const g = call('qcm_create_group', 'Promo', 'Alice', T.A); assert.equal(g.pseudo, 'Alice');
  for (const [k, p] of [['B', 'Bob'], ['C', 'Chloé'], ['D', 'Dan'], ['E', 'Eve']]) { sql(`select pg_sleep(0.01)`); assert.ok(call('qcm_join_group', g.code, p, T[k]).member); }
  // ---- administration
  assert.deepEqual(call('qcm_admin_state', T.B), { admin: false, role: null, owner_exists: false, can_claim: false, rescue: null, open_help: null, to_review: null });
  assert.equal(call('qcm_admin_claim', T.B).err, 'cannot_claim', 'seul le créateur peut réclamer');
  assert.equal(call('qcm_admin_claim', T.A).role, 'owner'); assert.equal(call('qcm_admin_claim', T.A).err, 'cannot_claim');
  assert.equal(call('qcm_admin_members', T.B).err, 'forbidden'); assert.equal(call('qcm_admin_invite_create', T.B).err, 'forbidden');
  const inv = call('qcm_admin_invite_create', T.A); assert.match(inv.code, /^[A-Z0-9]{12}$/);
  assert.equal(call('qcm_admin_invite_use', T.B, 'FAUXCODE0000').err, 'bad_code'); assert.equal(call('qcm_admin_invite_use', T.B, inv.code).role, 'admin'); assert.equal(call('qcm_admin_invite_use', T.C, inv.code).err, 'bad_code', 'usage unique');
  assert.equal(call('qcm_admin_kick', T.B, call('qcm_admin_members', T.A).members.find(m => m.pseudo === 'Alice').id, 'test').err, 'forbidden', 'un co-admin ne peut pas exclure le propriétaire');
  const mem = Object.fromEntries(call('qcm_admin_members', T.A).members.map(m => [m.pseudo, m]));
  assert.equal(call('qcm_admin_kick', T.A, mem.Alice.id).err, 'self'); assert.equal(call('qcm_admin_kick', T.A, mem.Bob.id).ok, true, 'le propriétaire peut exclure un co-admin');
  assert.equal(call('qcm_admin_state', T.B).err, 'auth', 'le membre exclu n\'existe plus'); assert.equal(call('qcm_join_group', g.code, 'Bob', T.B).err, 'group_not_found', 'l\'ancien code ne marche plus');
  g.code = call('qcm_group_stats', T.A).group.code; assert.equal(call('qcm_join_group', g.code, 'Bob', T.B).err, 'banned');
  assert.equal(call('qcm_admin_members', T.A).bans.length, 1);
  const ban = call('qcm_admin_members', T.A).bans[0]; assert.equal(call('qcm_admin_unban', T.A, ban.id).ok, true); assert.ok(call('qcm_join_group', g.code, 'Bob', T.B).member, 'revenir après levée du bannissement');
  assert.equal(call('qcm_admin_rename', T.A, mem.Dan.id, 'Daniel', 'à sa demande').ok, true); assert.equal(call('qcm_admin_rename', T.A, mem.Dan.id, 'Alice').err, 'pseudo_taken');
  // récupération d'un appareil perdu : code créé par l'admin, utilisable seulement après 24 h, annulable par la personne
  const resc = call('qcm_admin_rescue_create', T.A, mem.Eve.id); assert.equal(call('qcm_rescue_use', resc.code, tok('f')).err, 'not_ready');
  assert.ok(call('qcm_admin_state', T.E).rescue, 'la personne concernée est prévenue');
  assert.equal(call('qcm_rescue_cancel', T.E).cancelled, 1); assert.equal(call('qcm_rescue_use', resc.code, tok('f')).err, 'bad_code');
  const resc2 = call('qcm_admin_rescue_create', T.A, mem.Eve.id); sql(`update qcm_invites set ready_at = now() - interval '1 minute' where used_at is null and kind = 'rescue';`);
  assert.equal(call('qcm_rescue_use', resc2.code, T.A).err, 'token_in_use'); const back = call('qcm_rescue_use', resc2.code, tok('f')); assert.equal(back.pseudo, 'Eve'); assert.equal(call('qcm_admin_state', T.E).err, 'auth', "l'ancienne clé ne marche plus"); T.E = tok('f');
  assert.equal(call('qcm_rotate_token', T.E, T.A).err, 'token_in_use'); assert.equal(call('qcm_rotate_token', T.E, tok('1')).ok, true); T.E = tok('1'); assert.equal(call('qcm_rotate_token', tok('f'), tok('2')).err, 'auth');
  // demandes d'aide
  for (let i = 0; i < 3; i++) assert.ok(call('qcm_help_create', T.C, 'other', 'Demande ' + i).ok); assert.equal(call('qcm_help_create', T.C, 'other', 'une de trop').err, 'too_many'); assert.equal(call('qcm_help_create', T.C, 'hack', 'x').err, 'bad_kind');
  const hl = call('qcm_admin_help', T.A).help; assert.equal(hl.length, 3); assert.equal(call('qcm_admin_help_resolve', T.A, hl[0].id, 'done', 'fait').ok, true); assert.equal(call('qcm_help_mine', T.C).help.filter(h => h.status === 'done').length, 1);
  // journal : l'administrateur voit tout, la personne concernée voit ce qui la concerne
  assert.ok(call('qcm_admin_log', T.A).log.length >= 8); const mine = call('qcm_my_admin_log', T.E).log; assert.ok(mine.some(l => l.action === 'rescue_used') && mine.every(l => l.actor)); assert.ok(!mine.some(l => l.action === 'kick'));
  assert.equal(call('qcm_admin_log', T.C).err, 'forbidden');

  // ---- marché : prix imposé et publication
  events('A', 400); events('C', 400); events('D', 400); events('E', 400); events('B', 60); // Bob : pas assez pour vendre ; Nina : nouvelle
  age('A', 500); age('C', 500); age('D', 500); age('E', 500);
  const t1 = withMedia(3), p1 = price(t1);
  assert.equal(call('qcm_market_publish', T.B, 'Trop tôt', t1, null).err, 'not_eligible');
  assert.equal(call('qcm_market_publish', T.C, 'Bad', { ...t1, script: 1 }, null).err, 'bad_theme');
  assert.equal(call('qcm_market_publish', T.C, 'Avec scène', { ...t1, scene: 'aurore' }, null).err, 'bad_theme', 'les scènes de la boutique ne se revendent pas');
  const pub = call('qcm_market_publish', T.C, 'Constellation', t1, null); assert.equal(pub.price, p1, 'le serveur impose le prix calculé par l\'app');
  assert.equal(call('qcm_market_publish', T.C, 'Encore', withMedia(5), null).err, 'rate_limited'); assert.equal(call('qcm_market_publish', T.D, 'Copie', { ...t1, bg: '#101010' }, null).err, 'duplicate', 'images identiques refusées');
  assert.equal(call('qcm_market_publish', T.D, 'Doublon exact', t1, null).err, 'duplicate');
  // visibilité : en attente 24 h
  assert.equal(call('qcm_market_list', T.D).items.length, 0); assert.equal(call('qcm_market_list', T.C).items[0].status, 'pending'); assert.equal(call('qcm_market_buy', T.D, pub.id).err, 'not_available');
  sql(`update qcm_market_items set live_at = now() - interval '1 minute';`);
  assert.equal(call('qcm_market_list', T.D).items.length, 1); assert.equal(call('qcm_market_buy', T.C, pub.id).err, 'own_item'); assert.equal(call('qcm_market_buy', T.B, pub.id).err, 'buyer_not_ready');
  // achat : budget, part du vendeur, remboursement
  const budgetD = call('qcm_market_list', T.D).budget; assert.ok(budgetD.budget >= p1, 'Dan a de quoi payer');
  const buy = call('qcm_market_buy', T.D, pub.id); assert.equal(buy.price, p1); assert.equal(buy.gain, sellerGain(p1, 0, 0), 'part du vendeur = règle commune SQL/JS'); assert.ok(buy.gain <= p1 / 2); assert.equal(buy.data.layers.length, 2);
  assert.equal(call('qcm_market_buy', T.D, pub.id).err, 'already_owned'); assert.equal(call('qcm_market_list', T.D).budget.spent, p1);
  assert.equal(call('qcm_market_refund', T.D, buy.sale).ok, true); assert.equal(call('qcm_market_list', T.D).budget.spent, 0); assert.equal(call('qcm_market_mine', T.C).budget.gains, 0, 'part reprise au vendeur');
  const buy2 = call('qcm_market_buy', T.D, pub.id); sql(`update qcm_market_sales set refund_until_ms = refund_until_ms - 700000 where id = '${buy2.sale}';`); assert.equal(call('qcm_market_refund', T.D, buy2.sale).err, 'too_late');
  assert.equal(call('qcm_market_get', T.D, pub.id).owned, true); assert.equal(call('qcm_market_mine', T.D).bought.length, 1);
  // budget insuffisant : Eve n'a presque pas d'XP
  sql(`delete from qcm_events where member_id = (select id from qcm_members where token_hash = sha256(convert_to('${T.E}', 'UTF8'))) and ts < (extract(epoch from now()) * 1000)::bigint - 100000;`); events('E', 160, 5, 0.1);
  const eb = call('qcm_market_list', T.E).budget.budget; if (eb < p1) assert.equal(call('qcm_market_buy', T.E, pub.id).err, 'budget');
  // plafond hebdomadaire : le vendeur ne gagne jamais plus de 300 pièces sur 7 jours, ni plus de la moitié du prix
  sql(`insert into qcm_market_sales (group_id, item_id, item_name, buyer_id, buyer_pseudo, seller_id, seller_pseudo, price, seller_gain, at_ms, refund_until_ms)
       select i.group_id, i.id, i.name, null, 'fantôme', i.seller_id, i.seller_pseudo, 300, 140, (extract(epoch from now()) * 1000)::bigint - 1000, 0 from qcm_market_items i limit 1;`);
  assert.equal(call('qcm_market_mine', T.C).budget.week_gain, 140 + 0 + buy2.gain);
  sql(`select 1`); const t2 = withMedia(7), pub2 = (sql(`update qcm_market_items set created_at = now() - interval '2 days';`), call('qcm_market_publish', T.C, 'Deuxième', t2, null)); sql(`update qcm_market_items set live_at = now() - interval '1 minute';`);
  const wk = call('qcm_market_mine', T.C).budget.week_gain, buy3 = call('qcm_market_buy', T.D, pub2.id); assert.equal(buy3.gain, sellerGain(pub2.price, wk, 0)); assert.ok(wk + buy3.gain <= 300);
  assert.ok(Number(sql(`select count(*) from qcm_market_sales where seller_gain > price / 2`)) === 0, 'jamais plus de la moitié du prix');
  // signalements : 2 membres différents masquent le thème ; l'administrateur tranche
  assert.equal(call('qcm_market_report', T.C, pub.id, 'x').err, 'own_item'); assert.equal(call('qcm_market_report', T.D, pub.id, 'contenu choquant').hidden, false); assert.equal(call('qcm_market_report', T.D, pub.id, 'encore').hidden, false, 'même membre : un seul signalement compte');
  assert.equal(call('qcm_market_report', T.E, pub.id, 'choquant aussi').hidden, true); assert.equal(call('qcm_market_list', T.E).items.filter(i => i.id === pub.id).length, 0); assert.equal(call('qcm_market_list', T.C).items.find(i => i.id === pub.id).status, 'hidden');
  assert.equal(call('qcm_admin_market', T.D).err, 'forbidden'); const am = call('qcm_admin_market', T.A).items; assert.ok(am.find(i => i.id === pub.id).reports.length === 2);
  assert.equal(call('qcm_admin_market_set', T.A, pub.id, 'removed', 'contenu inapproprié', true).refunded, 2, 'les deux ventes de ce thème sont remboursées'); assert.equal(call('qcm_market_list', T.D).budget.spent, pub2.price, 'achat remboursé');
  assert.equal(call('qcm_market_get', T.D, pub.id).err, 'not_found', 'plus d\'accès au thème remboursé'); assert.ok(call('qcm_admin_log', T.A).log.some(l => l.action === 'market_removed'));
  // exclusion d'un vendeur : ses thèmes sont retirés, les acheteurs gardent les leurs
  const c = mem.Chloé; assert.equal(call('qcm_admin_kick', T.A, c.id, 'abus').ok, true); assert.equal(Number(sql(`select count(*) from qcm_market_items where status <> 'removed'`)), 0);
  assert.equal(call('qcm_market_get', T.D, pub2.id).owned, true, 'l\'acheteur garde son thème même si le vendeur est exclu');
  // retrait volontaire
  assert.equal(call('qcm_market_unpublish', T.D, pub2.id).err, 'not_found');
  // ---- administrateur du groupe : pas de limite de quantité (un thème par jour, éligibilité, 5 en vente) ; le format reste contrôlé pour tous
  assert.equal(call('qcm_admin_state', T.A).role, 'owner');
  const ta1 = call('qcm_market_publish', T.A, 'Admin 1', theme(21), null), ta2 = call('qcm_market_publish', T.A, 'Admin 2', theme(22), null);
  assert.ok(ta1.id && ta2.id, "un administrateur publie plusieurs thèmes le même jour");
  assert.equal(call('qcm_market_publish', T.A, 'Format', { ...theme(23), script: 1 }, null).err, 'bad_theme', 'le format reste contrôlé pour les administrateurs aussi');
  assert.ok(call('qcm_market_publish', T.E, 'Membre 1', theme(24), null).id); assert.equal(call('qcm_market_publish', T.E, 'Membre 2', theme(29), null).err, 'rate_limited', "un simple membre garde la limite d'un thème par jour");
  // palette claire propre (lt) : acceptée si valide, refusée sinon
  assert.ok(call('qcm_market_publish', T.A, 'Avec clair', { ...theme(25), lt: { bg: '#FFF1E0', acc: '#B04A00' } }, null).id, 'palette claire propre acceptée');
  assert.equal(call('qcm_market_publish', T.A, 'lt mauvais', { ...theme(26), lt: { bg: 'rouge', acc: '#B04A00' } }, null).err, 'bad_theme');
  assert.equal(call('qcm_market_publish', T.A, 'lt extra', { ...theme(27), lt: { bg: '#FFF1E0', acc: '#B04A00', x: 1 } }, null).err, 'bad_theme');
  assert.equal(call('qcm_market_publish', T.A, 'lt type', { ...theme(28), lt: 'clair' }, null).err, 'bad_theme');
  // taille : un administrateur publie un thème énorme (image de 3 Mo, couche image de 3 Mo) ; un simple membre est refusé ; le format reste contrôlé
  const huge = n => ({ ...theme(n), image: 'data:image/gif;base64,' + 'R'.repeat(3e6), layers: [L({ t: 'img', src: 'data:image/png;base64,' + 'A'.repeat(3e6), fit: 'cover' })] });
  assert.ok(call('qcm_market_publish', T.A, 'Énorme', huge(40), null).id, 'un administrateur publie sans limite de taille');
  assert.equal(call('qcm_market_publish', T.A, 'Format', { ...huge(41), image: 'data:text/html;base64,AAAA' }, null).err, 'bad_theme', 'le format reste contrôlé');
  sql(`update qcm_market_items set created_at = now() - interval '2 days' where seller_id = (select id from qcm_members where token_hash = sha256(convert_to('${T.E}', 'UTF8')));`);
  assert.ok(['bad_theme', 'too_big'].includes(call('qcm_market_publish', T.E, 'Énorme membre', huge(42), null).err), 'un simple membre garde la limite de taille');
});

test('le schéma peut être relancé sans risque', { skip: !RUN }, () => {
  const r = spawnSync('psql', ['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-f', new URL('../supabase/schema.sql', import.meta.url).pathname], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});
