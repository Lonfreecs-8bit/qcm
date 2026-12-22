// Marché de thèmes du groupe : règles pures (miroir exact de supabase/schema.sql), erreurs lisibles, appels au serveur et état local.
// Le SERVEUR décide de tout (prix imposé, part du vendeur, budget de l'acheteur) ; ces fonctions servent à l'affichage et aux tests
// (tests/market.test.js compare ces règles à celles du SQL sur une vraie base).

export const RULES = { share: 0.5, tier1: 150, cap: 300, pairMax: 2, pairDays: 30, weekDays: 7, buyerHours: 72, buyerAnswers: 150, buyerDays: 3, buyerWindow: 14,
  sellerAnswers: 100, maxItems: 5, refundMs: 600000, delayHours: 24, minPrice: 50, maxPrice: 600 };

// Part du vendeur pour une vente de `price` pièces. weekGain : ce qu'il a déjà gagné sur 7 jours glissants ; pairSales : ventes au même acheteur sur 30 jours.
// 50 % du prix jusqu'à 150 pièces gagnées dans la semaine, puis 25 % jusqu'à 300, puis rien. La moitié du prix au moins est détruite.
export function sellerGain(price, weekGain = 0, pairSales = 0) {
  if (pairSales >= RULES.pairMax || weekGain >= RULES.cap) return 0;
  const half = Math.floor(price / 2), full = Math.min(half, Math.max(0, RULES.tier1 - weekGain)), rest = half - full;
  return Math.min(full + Math.floor(rest / 2), RULES.cap - weekGain);
}
export const burned = (price, gain) => price - gain;
// Explication courte de ce que le créateur touchera (affichée avant de publier).
export function gainText(price, weekGain = 0) {
  const g = sellerGain(price, weekGain, 0), left = Math.max(0, RULES.cap - weekGain);
  if (!left) return `Tu as atteint le plafond de ${RULES.cap} pièces cette semaine : tes ventes ne rapportent plus rien jusqu'à la semaine prochaine.`;
  return `Chaque vente te rapporte environ ${g} pièces (la moitié du prix, dégressive au-delà de ${RULES.tier1} pièces gagnées par semaine). Il te reste ${left} pièces à gagner cette semaine.`;
}
// Le vendeur est-il en droit de publier ? (indications ; le serveur recontrôle)
export const sellerReady = answers => answers >= RULES.sellerAnswers;
export const buyerReady = ({ hours = 0, answers = 0, days = 0 } = {}) => hours >= RULES.buyerHours && answers >= RULES.buyerAnswers && days >= RULES.buyerDays;

const ERR = {
  forbidden: "Cette action est réservée aux administrateurs du groupe.", cannot_claim: "Tu ne peux pas réclamer l'administration : le groupe a déjà un propriétaire, ou tu n'en es pas le créateur.",
  bad_code: 'Code invalide, déjà utilisé ou expiré.', not_ready: "Ce code de récupération n'est pas encore utilisable (délai de 24 heures).", token_in_use: 'Cette clé est déjà utilisée.', banned: 'Tu as été exclu de ce groupe.',
  not_found: 'Introuvable (peut-être déjà supprimé).', self: 'Tu ne peux pas faire ça sur toi-même.', pseudo_taken: 'Ce pseudo est déjà pris dans le groupe.', bad_pseudo: 'Pseudo invalide (1 à 24 caractères).',
  bad_name: 'Nom invalide (1 à 40 caractères).', bad_theme: 'Thème refusé par le serveur : il ne respecte pas le format (limites dépassées ou données invalides).', bad_thumb: 'Miniature invalide.',
  too_big: 'Thème trop volumineux (1,5 Mo au plus, images 800 Ko au plus).', too_heavy: 'Thème trop lourd pour être vendu : allège-le (particules, grille du pixel art, couches).',
  not_eligible: `Il faut avoir répondu à au moins ${RULES.sellerAnswers} QCM (synchronisés avec le groupe) pour vendre un thème.`, too_many: `Tu as déjà ${RULES.maxItems} thèmes en vente (ou 3 demandes ouvertes).`,
  rate_limited: 'Un seul thème par jour : réessaie demain.', duplicate: 'Ce thème (ou une de ses images) est déjà en vente dans le groupe.',
  not_available: "Ce thème n'est pas disponible (nouveau, masqué ou retiré).", own_item: 'Tu ne peux pas faire ça avec ton propre thème.', already_owned: 'Tu possèdes déjà ce thème.',
  buyer_not_ready: `Pour acheter, il faut être dans le groupe depuis ${RULES.buyerHours} h, avoir ${RULES.buyerAnswers} réponses et 3 jours actifs sur 14 : c'est ce qui empêche les faux comptes.`,
  budget: "Ton budget de marché est insuffisant. Il se calcule d'après tes réponses synchronisées avec le groupe (XP ÷ 10), plus tes ventes, moins tes achats.",
  too_late: 'Le remboursement n\'est possible que pendant 10 minutes.', bad_status: 'Statut invalide.', bad_kind: 'Type de demande invalide.', bad_text: 'Texte invalide (1 à 300 caractères).', auth: 'Appareil non reconnu : rejoins à nouveau le groupe.',
};
export const errorText = code => ERR[code] || (code ? `Erreur (${code}).` : 'Erreur inconnue.');
export const ACTION_TEXT = { claim: 'a réclamé l\'administration', invite: 'a créé un code de co-administrateur', admin_added: 'est devenu co-administrateur', admin_removed: 'a été retiré des administrateurs', kick: 'a été exclu', code: 'code du groupe renouvelé', unban: 'bannissement levé',
  rename: 'pseudo modifié', rescue: 'code de récupération créé', rescue_cancel: 'code de récupération annulé', rescue_used: 'nouvel appareil rattaché', rotate: 'clé changée', help_done: 'demande traitée', help_declined: 'demande refusée',
  market_live: 'thème validé', market_hidden: 'thème masqué', market_removed: 'thème retiré' };
export const HELP_KINDS = [['rename', 'Changer mon pseudo'], ['remove_item', 'Retirer un de mes thèmes'], ['refund', 'Faire rembourser un achat'], ['unban', 'Demander à revenir'], ['other', 'Autre demande']];

/* ---------- appel au serveur (cloud.js) ---------- */
let C = null; // contexte : { rpc, me() (identité du groupe), call(fn, args) }
export const init = ctx => { C = ctx; };
let ready = false; // le serveur a-t-il la mise à jour v7 ?
export const setReady = v => { ready = !!v; };
export const enabled = () => !!(ready && C && C.enabled && C.enabled() && C.me && C.me());
async function call(fn, args) {
  try { return await C.call(fn, args); } catch (e) { const code = (e && (e.code || e.message)) || ''; const err = new Error(errorText(String(code).replace(/^.*?:\s*/, ''))); err.code = String(code); throw err; }
}
export const api = {
  state: () => call('qcm_admin_state'), claim: () => call('qcm_admin_claim'), inviteCreate: () => call('qcm_admin_invite_create'), inviteUse: code => call('qcm_admin_invite_use', { p_code: code }),
  revoke: id => call('qcm_admin_revoke', { p_member: id }), members: () => call('qcm_admin_members'), rotateCode: () => call('qcm_admin_rotate_code'), kick: (id, reason) => call('qcm_admin_kick', { p_member: id, p_reason: reason || null }), unban: id => call('qcm_admin_unban', { p_ban: id }),
  rename: (id, pseudo, reason) => call('qcm_admin_rename', { p_member: id, p_pseudo: pseudo, p_reason: reason || null }), rescueCreate: id => call('qcm_admin_rescue_create', { p_member: id }), rescueCancel: () => call('qcm_rescue_cancel'),
  log: () => call('qcm_admin_log', { p_limit: 100 }), myLog: () => call('qcm_my_admin_log'), helpCreate: (kind, body) => call('qcm_help_create', { p_kind: kind, p_body: body }), helpMine: () => call('qcm_help_mine'),
  helpList: () => call('qcm_admin_help'), helpResolve: (id, status, note) => call('qcm_admin_help_resolve', { p_id: id, p_status: status, p_note: note || null }),
  list: (sort = 'new', offset = 0) => call('qcm_market_list', { p_sort: sort, p_offset: offset }), get: id => call('qcm_market_get', { p_id: id }), buy: id => call('qcm_market_buy', { p_id: id }), refund: sale => call('qcm_market_refund', { p_sale: sale }),
  publish: (name, data, thumb) => call('qcm_market_publish', { p_name: name, p_data: data, p_thumb: thumb || null }), unpublish: id => call('qcm_market_unpublish', { p_id: id }), mine: () => call('qcm_market_mine'),
  report: (id, reason) => call('qcm_market_report', { p_id: id, p_reason: reason }), adminMarket: () => call('qcm_admin_market'), adminMarketSet: (id, status, note, refund) => call('qcm_admin_market_set', { p_id: id, p_status: status, p_note: note || null, p_refund: !!refund }),
};

/* ---------- état local : thèmes achetés, gains ---------- */
// Les thèmes achetés restent sur l'appareil (kv « marketOwned » : [{ id: 'm-xxxxxxxx', item, sale, name, price, ts, data }]) ; les pièces dépensées sont des achats
// ordinaires (id « m-… », prix figé) ; les gains de ventes sont comptés comme des primes (« marketGains »).
export const shortId = itemId => 'm-' + String(itemId).replace(/-/g, '').slice(0, 8);
export function mergeOwned(a = [], b = []) {
  const m = new Map(); for (const x of [...a, ...b]) { if (!x || typeof x.id !== 'string' || !/^m-[0-9a-f]{8}$/.test(x.id)) continue; const o = m.get(x.id); if (!o || (!o.data && x.data) || ((x.ts || 0) < (o.ts || 0) && x.data)) m.set(x.id, { ...(o || {}), ...x, data: x.data || (o && o.data) }); }
  return [...m.values()].sort((p, q) => (p.ts || 0) - (q.ts || 0));
}
// Gains de ventes à compter dans le solde : seules les ventes non remboursées, une fois chacune.
export const gainRecords = sales => (sales || []).filter(s => s && !s.refunded && s.gain > 0).map(s => ({ id: 'ms:' + s.id, reward: s.gain }));
