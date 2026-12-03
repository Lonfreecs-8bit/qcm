// Boutique de thèmes : catalogue, pièces, achats, contraste et thèmes perso. Fonctions pures (testées dans tests/themes.test.js).
import { cleanExtras, hasV2, LIFT } from './themev2.js';
export { LIFT, setLift } from './themev2.js';
import { THEME_ITEMS, find as catFind, rankOf } from './catalog.js';
// Les pièces ne sont jamais stockées : elles se recalculent à partir de la progression, comme l'XP. Seuls les achats sont enregistrés.

/* ---------- couleurs ---------- */
const clamp01 = x => Math.max(0, Math.min(1, x));
export function hexRgb(h) {
  h = String(h || '').trim().replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return /^[0-9a-f]{6}$/i.test(h) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [0, 0, 0];
}
export const rgbHex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
export const isHex = h => /^#[0-9a-f]{6}$/i.test(String(h || ''));
// Mélange : t = 0 → a, t = 1 → b.
export const mix = (a, b, t) => { const x = hexRgb(a), y = hexRgb(b); return rgbHex(x.map((v, i) => v + (y[i] - v) * t)); };
export function luminance(h) {
  return hexRgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
}
export function contrast(a, b) { const la = luminance(a), lb = luminance(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
// Rapproche c de « toward » jusqu'à atteindre le contraste demandé contre « bg ». Renvoie la couleur la plus proche de c qui passe.
export function ensureContrast(c, bg, min, toward) {
  if (contrast(c, bg) >= min) return c;
  for (let t = 0.04; t <= 1.0001; t += 0.04) { const x = mix(c, toward, clamp01(t)); if (contrast(x, bg) >= min) return x; }
  return toward;
}

/* ---------- couleurs d'état (identiques au thème Classique) ---------- */
export const STATUS = {
  dark: { ok: '#4CC38A', ko: '#F0645C', wa: '#E8B14A' },
  light: { ok: '#187A4F', ko: '#C23A33', wa: '#8A5C08' },
};

/* ---------- catalogue ---------- */
// Palette : fond, surfaces, lignes, textes, accent et texte sur l'accent. Chaque thème a une version sombre et une version claire.
const P = (bg, s1, s2, line, line2, tx, mut, dim, acc, on) => ({ bg, s1, s2, line, line2, tx, mut, dim, acc, on });

export const TIERS = { classic: 'Classique', common: 'Commun', rare: 'Rare', epic: 'Épique', legend: 'Légendaire' };

export const THEMES = [
  { id: 'classic', name: 'Classique', tier: 'classic', price: 0, desc: 'Le thème d\'origine, avec ses 7 couleurs d\'accent.' },
  // non animés
  { id: 'ocean', name: 'Océan', tier: 'common', price: 100, desc: 'Bleu profond et écume.',
    dark: P('#07141F', '#0C1E2C', '#12283A', '#1B3549', '#24445C', '#E4F1F8', '#8FB0C4', '#5D7F94', '#4FD1E8', '#03141A'),
    light: P('#EEF6FA', '#FFFFFF', '#E2EEF5', '#D2E2EC', '#B9CFDC', '#0B2233', '#4A6577', '#8BA3B3', '#0A6E8A', '#FFFFFF') },
  { id: 'bloc', name: 'Bloc opératoire', tier: 'common', price: 100, desc: 'Vert chirurgical, blanc clinique.',
    dark: P('#0A1512', '#0F1F1A', '#152922', '#1E352D', '#284439', '#E3F2EC', '#8DB0A2', '#5D7F72', '#3FD6A4', '#03140E'),
    light: P('#F1F7F4', '#FFFFFF', '#E3EFE9', '#D3E3DB', '#B9D1C5', '#0D241B', '#4B6A5D', '#8AA69A', '#0E7A57', '#FFFFFF') },
  { id: 'papier', name: 'Papier', tier: 'common', price: 150, desc: 'Crème et encre, comme un cahier de cours.',
    dark: P('#1A1714', '#221E1A', '#2A2520', '#362F28', '#443B32', '#F0E8DC', '#B3A694', '#7F7466', '#E8A85A', '#1A1208'),
    light: P('#F7F1E6', '#FFFBF4', '#EFE6D6', '#E2D6C2', '#CFBFA6', '#2B2118', '#6B5A47', '#A8977F', '#9A4B12', '#FFFFFF') },
  { id: 'nuit', name: 'Nuit violette', tier: 'common', price: 150, desc: 'Violet sombre et lilas.',
    dark: P('#110D1C', '#181326', '#201A32', '#2B2342', '#372D54', '#EDE8FA', '#A59BC4', '#6F6690', '#B79BFF', '#140B2A'),
    light: P('#F5F2FC', '#FFFFFF', '#ECE6F8', '#DED6F0', '#C8BCE6', '#1E1533', '#5C5078', '#9A90B5', '#5B3CC4', '#FFFFFF') },
  { id: 'sakura', name: 'Sakura', tier: 'common', price: 200, desc: 'Rose poudré et blanc cassé.',
    dark: P('#1A1016', '#23161E', '#2D1C27', '#3A2532', '#4A2F40', '#F8E9F0', '#C49DB0', '#8A6878', '#FF9CC8', '#2A0A18'),
    light: P('#FCF1F5', '#FFFFFF', '#F7E3EB', '#EFD3DF', '#E3BACB', '#2E1220', '#74485C', '#AE8B9B', '#B4286A', '#FFFFFF') },
  { id: 'cafe', name: 'Café', tier: 'common', price: 200, desc: 'Brun, crème et caramel.',
    dark: P('#15100C', '#1E1712', '#271E17', '#33281F', '#42342A', '#F1E6DA', '#B8A08A', '#82705F', '#D9A066', '#1A0F05'),
    light: P('#F6EFE7', '#FFFCF8', '#EEE3D6', '#E1D2C0', '#CDB8A0', '#2A1C10', '#6E5640', '#A99178', '#8A4E1C', '#FFFFFF') },
  // animés
  { id: 'respiration', name: 'Respiration', tier: 'rare', price: 400, scene: 'breath', desc: 'Un dégradé qui pulse au rythme d\'une respiration calme.',
    dark: P('#0B1018', '#111823', '#17202E', '#212C3D', '#2B384C', '#E6EDF7', '#97A6BD', '#64738A', '#7FB8FF', '#06142A'),
    light: P('#F2F6FB', '#FFFFFF', '#E6EDF6', '#D7E0EC', '#BFCCDD', '#122033', '#4E5E74', '#8E9CB0', '#2456B0', '#FFFFFF') },
  { id: 'aurore', name: 'Aurore', tier: 'rare', price: 450, scene: 'aurora', desc: 'Des voiles d\'aurore boréale qui ondulent.',
    dark: P('#050B12', '#0B1520', '#111E2B', '#1A2A3A', '#233749', '#E5F0F5', '#93AEBE', '#5E7888', '#6BF2C0', '#03140E'),
    light: P('#EEF6F5', '#FFFFFF', '#E1EFEC', '#CFE3DF', '#B3D2CC', '#0E2420', '#46655F', '#86A39D', '#0B7A5C', '#FFFFFF') },
  { id: 'ciel', name: 'Ciel barbe à papa', tier: 'rare', price: 500, scene: 'sky', pixel: true, desc: 'Pixel art : nuages roses et lilas qui dérivent, lune et étoiles.',
    dark: P('#1E1430', '#261A3B', '#2F2148', '#3B2B57', '#4A3768', '#F6E9F8', '#C3A6CF', '#8A7299', '#FF9ED1', '#2A0A1E'),
    light: P('#FBE3EF', '#FFF8FB', '#F9E6F0', '#F0D0E0', '#E4B6CC', '#3A1630', '#7A4767', '#B58AA3', '#C2337E', '#FFFFFF') },
  { id: 'prairie', name: 'Prairie', tier: 'rare', price: 500, scene: 'meadow', pixel: true, desc: 'Pixel art : montagnes bleues, herbe et fleurs qui ondulent.',
    dark: P('#0D1626', '#132034', '#1A2A41', '#233650', '#2D4461', '#E6EEF8', '#98AECA', '#63799A', '#9AD87A', '#0B1A05'),
    light: P('#DDEEF8', '#FBFDFF', '#EAF3F8', '#D4E4EE', '#B9D0DF', '#14283A', '#4A6276', '#8BA0B1', '#2F6E25', '#FFFFFF') },
  { id: 'ecg', name: 'ECG', tier: 'epic', price: 900, scene: 'ecg', desc: 'Un tracé qui défile et s\'accélère pendant tes séries de bonnes réponses.',
    dark: P('#070D0A', '#0C1611', '#111F18', '#1A2C22', '#22392C', '#E2F5EA', '#8DB39C', '#5A7D68', '#39F08A', '#021409'),
    light: P('#F1F8F4', '#FFFFFF', '#E3F0E8', '#D2E4D9', '#B6D2C1', '#0B2416', '#456A55', '#87A493', '#0B7A3E', '#FFFFFF') },
  { id: 'constellation', name: 'Constellation', tier: 'epic', price: 1000, scene: 'stars', desc: 'Des étoiles reliées qui réagissent à ton doigt ou à ta souris.',
    dark: P('#060818', '#0C1024', '#12172F', '#1C223D', '#262E4D', '#E8EBFA', '#9AA2C8', '#636B92', '#8FA8FF', '#070B24'),
    light: P('#F2F3FB', '#FFFFFF', '#E6E8F6', '#D7DAEE', '#BEC3E2', '#141833', '#4E5476', '#8D92B2', '#3446B8', '#FFFFFF') },
  { id: 'foret', name: 'Forêt au crépuscule', tier: 'epic', price: 1200, scene: 'forest', pixel: true, desc: 'Pixel art : lampadaires qui s\'allument et lucioles.',
    dark: P('#0C140F', '#121D16', '#18261D', '#213227', '#2A3F31', '#E8F0E4', '#A2B49A', '#6A7D63', '#F2D16B', '#1A1402'),
    light: P('#EAF2E4', '#FBFDF8', '#E2ECDA', '#D2E0C7', '#B9CDAA', '#18261A', '#4C6248', '#8A9E84', '#3F6E22', '#FFFFFF') },
  { id: 'abysses', name: 'Abysses', tier: 'epic', price: 1300, scene: 'abyss', desc: 'Méduses lumineuses et bulles dans les profondeurs.',
    dark: P('#030A14', '#08131F', '#0D1B2A', '#152638', '#1D3247', '#E3F2FA', '#8CAFC4', '#587A8F', '#6FE7FF', '#021018'),
    light: P('#EAF5FA', '#FFFFFF', '#DDEEF6', '#CCE2EE', '#B0D0E0', '#0A2130', '#436273', '#84A0B0', '#07708F', '#FFFFFF') },
  // légendaires : prix et badge exigé
  { id: 'doudou', name: 'Pixel Doudou', tier: 'legend', price: 1500, scene: 'doudou', pixel: true, badge: 'streak7', fx: 'hearts',
    desc: 'Le ciel rose et Doudou, un petit cœur qui dort, cligne des yeux et saute de joie à chaque QCM parfait.',
    dark: P('#1F1226', '#281832', '#31203D', '#3E2B4C', '#4E375E', '#F8E8F1', '#C8A3BA', '#8E7088', '#FF8FB0', '#2A0814'),
    light: P('#FDE6EE', '#FFF9FB', '#FBE9F0', '#F3D3DF', '#E8B9CA', '#3A1424', '#7D4560', '#B78A9C', '#D6336B', '#FFFFFF') },
  { id: 'anatomie', name: 'Anatomie vivante', tier: 'legend', price: 2000, scene: 'anatomy', badge: 'gold1', fx: 'blood',
    desc: 'Un cœur de particules qui bat, et la circulation qui s\'anime autour.',
    dark: P('#0E0709', '#170D10', '#201216', '#2D191F', '#3B2129', '#F7E6E9', '#C29AA2', '#87666D', '#FF5C6C', '#1F0307'),
    light: P('#FBF0F1', '#FFFFFF', '#F5E2E5', '#EBD0D5', '#DDB4BC', '#2C0F15', '#714550', '#AC8890', '#B3192F', '#FFFFFF') },
  { id: 'major', name: 'Major', tier: 'legend', price: 2500, scene: 'gold', badge: 'exam36', fx: 'gold',
    desc: 'Noir et or, particules dorées, boutons qui brillent et bonne réponse en pluie d\'or.',
    dark: P('#0A0907', '#13110D', '#1B1812', '#2A251A', '#3A3222', '#F5EEDC', '#BFAE88', '#85775A', '#E8C15A', '#1A1202'),
    light: P('#F8F4EA', '#FFFDF7', '#F1EAD8', '#E4D9BF', '#D2C29C', '#241C08', '#66552E', '#A3936C', '#8A6510', '#FFFFFF') },
];
// Accessoires de Doudou (dessins originaux en pixel art, voir doudou.js). slot : head, eyes, neck, hand.
export const ACCESSORIES = [
  { id: 'acc-calot', name: 'Calot de bloc', slot: 'head', price: 120, tier: 'common' },
  { id: 'acc-bandeau', name: 'Bandeau de sport', slot: 'head', price: 100, tier: 'common' },
  { id: 'acc-casquette', name: 'Casquette', slot: 'head', price: 150, tier: 'common' },
  { id: 'acc-bonnet', name: 'Bonnet à pompon', slot: 'head', price: 200, tier: 'rare' },
  { id: 'acc-fleur', name: 'Fleur', slot: 'head', price: 90, tier: 'common' },
  { id: 'acc-couronne', name: 'Couronne de major', slot: 'head', price: 600, tier: 'legend', badge: 'exam36' },
  { id: 'acc-lunettes', name: 'Lunettes rondes', slot: 'eyes', price: 120, tier: 'common' },
  { id: 'acc-soleil', name: 'Lunettes de soleil', slot: 'eyes', price: 180, tier: 'rare' },
  { id: 'acc-loupe', name: 'Monocle', slot: 'eyes', price: 250, tier: 'rare' },
  { id: 'acc-echarpe', name: 'Écharpe', slot: 'neck', price: 140, tier: 'common' },
  { id: 'acc-papillon', name: 'Nœud papillon', slot: 'neck', price: 160, tier: 'common' },
  { id: 'acc-medaille', name: 'Médaille', slot: 'neck', price: 300, tier: 'rare' },
  { id: 'acc-cape', name: 'Cape de doyen', slot: 'neck', price: 500, tier: 'legend', badge: 'streak30' },
  { id: 'acc-cafe', name: 'Tasse de café', slot: 'hand', price: 110, tier: 'common' },
  { id: 'acc-livre', name: 'Livre d\'anatomie', slot: 'hand', price: 150, tier: 'common' },
  { id: 'acc-crayon', name: 'Crayon', slot: 'hand', price: 90, tier: 'common' },
  { id: 'acc-steth', name: 'Stéthoscope doré', slot: 'hand', price: 450, tier: 'legend', badge: 'gold1' },
  { id: 'acc-ballon', name: 'Ballon cœur', slot: 'hand', price: 200, tier: 'rare' },
];
export const EDITOR = { id: 'editor', name: 'Éditeur de thèmes', price: 800, desc: 'Crée autant de thèmes que tu veux : couleurs, animation, et ta propre image en fond.' };
export const SHOP = [...THEMES.filter(t => t.price > 0), EDITOR];
// Capsule du gacha : l'achat d'un tirage s'enregistre comme un achat (identifiant unique, prix = pièces dépensées).
export const isPullId = id => typeof id === 'string' && /^pull-[a-z0-9]{4,16}$/.test(id);
// Thèmes du catalogue : palettes sombre et claire calculées à partir de leurs deux graines (derive garantit la lisibilité).
export const CAT_THEMES = THEME_ITEMS.map(x => { const d = derive(x.bg, x.acc), l = x.lt ? derive(x.lt.bg, x.lt.acc) : d, ex = cleanExtras(x); return { ...x, layers: ex.layers || null, shape: ex.shape || null, type: ex.type || null, dark: d.dark, light: l.light }; });
export const allThemes = () => [...THEMES, ...CAT_THEMES];
// Gel de série : se rachète à volonté (identifiant unique à chaque achat, stock limité côté interface).
export const FREEZE_PRICE = 150;
export const isFreezeId = id => typeof id === 'string' && /^freeze-[a-z0-9]{4,14}$/.test(id);
export const byId = id => THEMES.find(t => t.id === id) || (id === EDITOR.id ? EDITOR : null) || ACCESSORIES.find(a => a.id === id) || (isFreezeId(id) ? { id, name: 'Gel de série', price: FREEZE_PRICE } : null) || (isMarketId(id) ? { id, name: 'Thème du groupe', price: 0 } : null) || (isPullId(id) ? { id, name: 'Tirage', price: 0 } : null) || CAT_THEMES.find(t => t.id === id) || catFind(id);
// Scènes animées utilisables dans un thème perso (une scène se débloque en possédant un thème qui l'utilise).
export const SCENES = THEMES.filter(t => t.scene).map(t => ({ scene: t.scene, from: t.id, name: t.name }));

/* ---------- pièces ---------- */
export const COINS = {
  perXp: 10,                                   // 1 pièce pour 10 XP (sur le total)
  badge: { perfect1: 50, perfect10: 80, perfect100: 250, n100: 60, n500: 150, n1000: 300, streak3: 40, streak7: 80, streak30: 250,
    exam1: 60, exam25: 150, exam36: 300, gold1: 120, silverblk: 150, race1: 50, racewin: 120,
    tf100: 80, tf20row: 120, traps5: 120, focus10: 80, quests10: 80, quests50: 200, doudou3: 100, doudou5: 250, sim25: 150, notes10: 60, duel1: 100, league: 200,
    nightowl: 150, earlybird: 150, comeback: 150, marathon: 250, chapterperfect: 250, polyvalent: 200, sim36: 400, tfperfect: 200, weekend: 150 },
  streak: [[3, 30], [7, 80], [30, 400]],      // [jours, pièces] : palier atteint une fois (meilleure série)
  exam: 40,                                    // par examen blanc complet terminé, + 1 par point au-dessus de 18 / 36
  quickRace: 10,                               // par course rapide terminée
  tier: { bronze: 20, argent: 60, or: 140 },   // cumulé : Bronze 20, Argent +40, Or +80
};
// ctx : { xp, badges: [{ id, got }], best (meilleure série), sessions, m (maîtrise) }
export function coinsEarned({ xp = 0, badges = [], best = 0, sessions = [], m = { ch: {} }, quests = [] } = {}) {
  const parts = { answers: Math.floor(Math.max(0, xp) / COINS.perXp), badges: 0, streak: 0, exams: 0, mastery: 0, quests: 0 };
  const qseen = new Set(); for (const q of quests) if (q && q.id && !qseen.has(q.id)) { qseen.add(q.id); parts.quests += Math.max(0, Math.min(500, +q.reward || 0)); }
  for (const b of badges) if (b.got) parts.badges += COINS.badge[b.id] || 0;
  for (const [d, c] of COINS.streak) if (best >= d) parts.streak += c;
  for (const s of sessions) {
    if (s.mode !== 'exam' || s.status !== 'done' || !s.max) continue;
    if (s.max >= 36) parts.exams += COINS.exam + Math.max(0, Math.round(((s.score || 0) / s.max) * 36) - 18);
    else parts.exams += COINS.quickRace;
  }
  for (const c of Object.values(m.ch || {})) parts.mastery += COINS.tier[c.tier] || 0;
  return { total: parts.answers + parts.badges + parts.streak + parts.exams + parts.mastery + parts.quests, parts };
}
export const spent = purchases => (purchases || []).reduce((t, p) => t + (p.price || 0), 0);
// Le solde ne descend jamais sous 0 : si des réponses sont supprimées après un achat, les gains suivants comblent d'abord le trou.
export const balance = (earned, purchases) => Math.max(0, earned - spent(purchases));

/* ---------- possession et achat ---------- */
export const owns = (id, purchases, unlockAll = false) => id === 'classic' || !!unlockAll || (purchases || []).some(p => p.id === id);
// Renvoie { ok, reason } : reason = 'owned' | 'unknown' | 'badge' | 'coins'.
export function canBuy(id, { purchases = [], earned = 0, badges = [], unlimited = false, price = null } = {}) {
  const t = byId(id);
  if (!t || (!t.price && t.src !== 'gacha' && t.src !== 'event')) return { ok: false, reason: 'unknown' };
  if (owns(id, purchases)) return { ok: false, reason: 'owned' };
  if (t.src === 'event' || t.src === 'gacha') return { ok: false, reason: t.src }; // objets non vendus : capsules ou événement
  if (unlimited) return { ok: true };
  if (t.badge && !badges.some(b => b.id === t.badge && b.got)) return { ok: false, reason: 'badge' };
  const cost = price != null ? Math.max(0, price) : t.price; // price : prix du jour (promotion)
  if (balance(earned, purchases) < cost) return { ok: false, reason: 'coins', missing: cost - balance(earned, purchases) };
  return { ok: true };
}
// Achat : le prix est figé au moment de l'achat (changer un prix plus tard ne touche pas aux achats déjà faits).
export const buy = (id, purchases, now = Date.now(), price = null) => [...(purchases || []), { id, price: price != null ? Math.max(0, price) : byId(id).price, ts: now }];
// Fusion de deux appareils : union par thème, sans double débit (on garde l'achat le plus ancien).
export function mergePurchases(a = [], b = []) {
  const m = new Map();
  for (const p of [...a, ...b]) {
    if (!p || typeof p.id !== 'string' || !byId(p.id)) continue;
    const o = m.get(p.id); if (!o || (p.ts || 0) < (o.ts || 0)) m.set(p.id, { id: p.id, price: Math.max(0, +p.price || 0), ts: +p.ts || 0 });
  }
  return [...m.values()].sort((x, y) => x.ts - y.ts);
}

/* ---------- thèmes perso ---------- */
// À partir d'une couleur de fond et d'un accent, construit une version sombre et une version claire lisibles.
// fixed : l'accent a dû être ajusté pour rester lisible (on prévient l'utilisateur).
export function derive(bgIn, accIn) {
  const bg = isHex(bgIn) ? bgIn : '#14171C', acc = isHex(accIn) ? accIn : '#6FD3FF';
  let fixed = false;
  // sombre
  let dbg = bg; for (let t = 0; luminance(dbg) > 0.025 && t < 1; t += 0.05) dbg = mix(bg, '#05060A', t);
  const ds1 = mix(dbg, '#FFFFFF', 0.045), dtx = mix('#FFFFFF', dbg, 0.08);
  let dacc = ensureContrast(acc, ds1, 3, '#FFFFFF');
  let don = contrast(dacc, '#0A0A0A') >= contrast(dacc, '#FFFFFF') ? mix(dbg, '#000000', 0.6) : '#FFFFFF';
  if (contrast(dacc, don) < 4.5) { dacc = ensureContrast(dacc, '#0A0A0A', 4.6, '#FFFFFF'); don = mix(dbg, '#000000', 0.6); }
  if (contrast(dacc, don) < 4.5) don = '#000000';
  if (dacc !== acc) fixed = true;
  const dark = { bg: dbg, s1: ds1, s2: mix(dbg, '#FFFFFF', 0.085), line: mix(dbg, '#FFFFFF', 0.13), line2: mix(dbg, '#FFFFFF', 0.19),
    tx: dtx, mut: ensureContrast(ensureContrast(mix(dtx, dbg, 0.38), ds1, 4.6, dtx), dbg, 4.6, dtx), dim: mix(dtx, dbg, 0.58), acc: dacc, on: don };
  // clair
  let lbg = bg; for (let t = 0; luminance(lbg) < 0.82 && t < 1; t += 0.05) lbg = mix(bg, '#FFFFFF', t);
  const ls1 = mix(lbg, '#FFFFFF', 0.7), ltx = mix('#0B0B10', bg, 0.12);
  const lacc = ensureContrast(acc, ls1, 4.6, '#000000');
  if (lacc !== acc && !fixed) fixed = contrast(acc, ls1) < 3; // un simple assombrissement pour le mode clair n'est pas signalé
  const light = { bg: lbg, s1: ls1, s2: mix(lbg, ltx, 0.04), line: mix(lbg, ltx, 0.09), line2: mix(lbg, ltx, 0.17),
    tx: ltx, mut: ensureContrast(ensureContrast(mix(ltx, lbg, 0.42), lbg, 4.6, ltx), ls1, 4.6, ltx), dim: mix(ltx, lbg, 0.6), acc: lacc, on: '#FFFFFF' };
  return { dark, light, fixed };
}
// Vérifie qu'une palette reste lisible. Renvoie la liste des problèmes (vide si tout va bien).
export function checkPalette(p, mode) {
  const st = STATUS[mode], out = [];
  const need = (a, b, min, what) => { const c = contrast(a, b); if (c < min) out.push(`${what} : ${c.toFixed(2)} < ${min}`); };
  need(p.tx, p.bg, 4.5, 'texte / fond'); need(p.tx, p.s1, 4.5, 'texte / carte'); need(p.tx, p.s2, 4.5, 'texte / bouton');
  need(p.mut, p.s1, 4.5, 'texte secondaire / carte'); need(p.mut, p.bg, 4.5, 'texte secondaire / fond');
  need(p.on, p.acc, 4.5, 'texte du bouton principal'); need(p.acc, p.s1, 3, 'accent / carte');
  if (p.bar) { need(p.bar, p.s1, 3, 'barre de progression / carte'); if (p.bt) need(p.bar, p.bt, 3, 'barre / piste'); }
  if (p.cb) need(p.cb, p.s1, 3, 'combo / carte');
  need(p.ok || st.ok, p.s1, 3, 'vert / carte'); need(p.ko || st.ko, p.s1, 3, 'rouge / carte'); need(p.wa || st.wa, p.s1, 3, 'ambre / carte');
  return out;
}
// Nettoie un thème perso venu d'un fichier ou du stockage (jamais de valeur inattendue appliquée à l'interface).
export const isMarketId = id => typeof id === 'string' && /^m-[0-9a-f]{8}$/.test(id);
export function cleanCustom(c) {
  if (!c || typeof c.id !== 'string' || !(/^c-[a-z0-9-]{4,40}$/.test(c.id) || isMarketId(c.id))) return null;
  const sceneOk = s => s == null || SCENES.some(x => x.scene === s);
  return {
    id: c.id, name: String(c.name || 'Mon thème').slice(0, 40), bg: isHex(c.bg) ? c.bg.toUpperCase() : '#14171C', acc: isHex(c.acc) ? c.acc.toUpperCase() : '#6FD3FF',
    scene: sceneOk(c.scene) ? c.scene || null : null, intensity: Math.max(10, Math.min(100, Math.round(+c.intensity || 70))),
    image: typeof c.image === 'string' && (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(c.image) && (c.image.length < 2.2e6 || LIFT.on) || /^data:image\/(gif|webp);base64,[A-Za-z0-9+/=]+$/.test(c.image) && (c.image.length < 6e6 || LIFT.on)) ? c.image : null,
    poster: typeof c.poster === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(c.poster) && (c.poster.length < 7e5 || LIFT.on) ? c.poster : null,
    blur: Math.max(0, Math.min(20, Math.round(+c.blur || 0))), updatedTs: +c.updatedTs || 0, ...cleanExtras(c),
  };
}
export function mergeCustom(a = [], b = []) {
  const m = new Map();
  for (const raw of [...a, ...b]) { const c = cleanCustom(raw); if (!c) continue; const o = m.get(c.id); if (!o || c.updatedTs > o.updatedTs || (c.updatedTs === o.updatedTs && c.image && !o.image)) m.set(c.id, c); }
  return [...m.values()].sort((x, y) => x.id.localeCompare(y.id));
}

/* ---------- résolution du thème actif ---------- */
// Renvoie ce que l'interface doit appliquer : { id, dark, light, scene, intensity, image, blur, fx } ou null pour Classique.
// Palette d'un thème perso : dérivée de (fond, accent), puis retouchée couleur par couleur (ov).
export function paletteOf(c) {
  const d = derive(c.bg, c.acc), ov = c.ov || {}, l = c.lt ? derive(c.lt.bg, c.lt.acc) : d; // lt : graine propre au mode clair (sinon dérivé du sombre)
  return { dark: { ...d.dark, ...(ov.dark || {}) }, light: { ...l.light, ...(ov.light || {}) }, fixed: d.fixed || (c.lt ? l.fixed : false) };
}
// Ce qu'un thème perso ajoute au rendu : couches, formes, polices.
export const extrasOf = c => ({ layers: c.layers && c.layers.length ? c.layers : null, shape: c.shape || null, type: c.type || null });
export function resolveSkin(id, { purchases = [], unlockAll = false, custom = [], market = [] } = {}) {
  if (!id || id === 'classic') return null;
  if (isMarketId(id)) {
    if (!(purchases || []).some(p => p.id === id)) return null; // un thème du groupe n'est utilisable que s'il a été acheté
    const c = market.find(x => x.id === id); if (!c) return null;
    const d = paletteOf(c); return { id, dark: d.dark, light: d.light, scene: c.scene, intensity: c.intensity / 100, image: c.image, poster: c.poster, blur: c.blur, fx: null, pixel: false, ...extrasOf(c) };
  }
  if (id.startsWith('c-')) {
    if (!owns('editor', purchases, unlockAll)) return null;
    const c = custom.find(x => x.id === id); if (!c) return null;
    const d = paletteOf(c), sceneOwned = c.scene && THEMES.some(t => t.scene === c.scene && owns(t.id, purchases, unlockAll));
    return { id, dark: d.dark, light: d.light, scene: sceneOwned ? c.scene : null, intensity: c.intensity / 100, image: c.image, poster: c.poster, blur: c.blur, fx: null, pixel: false, ...extrasOf(c) };
  }
  const t = THEMES.find(x => x.id === id) || CAT_THEMES.find(x => x.id === id);
  if (!t || !t.dark || !owns(id, purchases, unlockAll)) return null;
  return { id, dark: t.dark, light: t.light, scene: t.scene || null, intensity: 1, image: null, blur: 0, fx: t.fx || null, pixel: !!t.pixel, ...(t.kind === 'theme' ? extrasOf(t) : {}) };
}
// Variables CSS d'une palette (appliquées en style sur <html>).
export function cssVars(p, mode) {
  const st = STATUS[mode];
  return { '--bg': p.bg, '--s1': p.s1, '--s2': p.s2, '--line': p.line, '--line2': p.line2, '--tx': p.tx, '--mut': p.mut, '--dim': p.dim, '--acc': p.acc, '--on-acc': p.on,
    '--ok': p.ok || st.ok, '--ko': p.ko || st.ko, '--wa': p.wa || st.wa,
    '--bar': p.bar || '', '--bar-track': p.bt || '', '--combo': p.cb || '' }; // vides = retrait de la variable : l'interface retombe sur l'accent et le trait
}

/* ---------- code personnel ---------- */
// Seule l'empreinte SHA-256 du code est dans le dépôt, jamais le code lui-même.
// Niveau 1 (ADMIN100) : tous les thèmes. Niveau 2 (ADMIN200) : passe-droit total sur l'appareil (pièces et tirages illimités, tout le catalogue,
// limites de quantité levées). Les limites de FORMAT (couches, poids des images) restent en place pour que tes thèmes s'affichent partout.
export const CODE_HASH = 'ea6bbc8bfccd3e0c54c5eade9c871dc218a663f5ab5a5e33a545a4dfb0f9e371';
export const CODE_HASH_2 = '3cae377f7b85908eac9ca6243626472fd5b1e2b7a461534e9ecba83e0f1c665c';
export const normCode = s => String(s || '').trim().toUpperCase();
export async function sha256Hex(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export async function codeLevel(s) { const h = await sha256Hex(normCode(s)); return h === CODE_HASH_2 ? 2 : h === CODE_HASH ? 1 : 0; }
export const checkCode = async s => (await codeLevel(s)) > 0;
// Ce qu'a été stocké sur l'appareil (true = ancien code, 1 ou 2) -> niveau 0, 1 ou 2.
export const levelOf = v => (v === 2 || v === '2' ? 2 : v ? 1 : 0);

/* ---------- palettes proposées d'après une image ---------- */
// pixels : [[r, g, b], …] (image réduite). k-moyennes simples, puis combinaisons fond + accent lisibles (derive() garantit le contraste).
const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0; return { s, l }; };
export function suggestPalettes(pixels, n = 5) {
  const px = pixels.filter(p => p && p.length >= 3); if (!px.length) return [];
  const k = Math.min(6, px.length); let cent = Array.from({ length: k }, (_, i) => px[Math.floor((i + 0.5) * px.length / k)].slice(0, 3));
  let lab = new Array(px.length).fill(0);
  for (let it = 0; it < 10; it++) {
    for (let i = 0; i < px.length; i++) { let best = 0, bd = Infinity; for (let j = 0; j < k; j++) { const c = cent[j], d = (px[i][0] - c[0]) ** 2 + (px[i][1] - c[1]) ** 2 + (px[i][2] - c[2]) ** 2; if (d < bd) { bd = d; best = j; } } lab[i] = best; }
    const sum = cent.map(() => [0, 0, 0, 0]); px.forEach((p, i) => { const s2 = sum[lab[i]]; s2[0] += p[0]; s2[1] += p[1]; s2[2] += p[2]; s2[3]++; });
    cent = sum.map((s2, j) => (s2[3] ? [s2[0] / s2[3], s2[1] / s2[3], s2[2] / s2[3]] : cent[j]));
  }
  const cnt = cent.map((_, j) => lab.filter(x => x === j).length);
  const cl = cent.map((c, j) => ({ hex: rgbHex(c), n: cnt[j], ...hsl(c) })).filter(c => c.n).sort((a, b) => b.n - a.n);
  const vivid = cl.slice().sort((a, b) => (b.s * (1 - Math.abs(b.l - 0.55))) - (a.s * (1 - Math.abs(a.l - 0.55))));
  const bgs = [cl[0], cl.slice().sort((a, b) => a.l - b.l)[0], cl[1] || cl[0], cl.slice().sort((a, b) => b.l - a.l)[0]];
  const out = [], seen = new Set();
  for (const bg of bgs) for (const ac of vivid) { if (!bg || ac.hex === bg.hex || contrast(ac.hex, bg.hex) < 1.4) continue; const key = bg.hex + ac.hex; if (seen.has(key)) continue; seen.add(key); out.push({ bg: bg.hex, acc: ac.hex }); break; }
  for (const ac of vivid) { if (out.length >= n) break; const key = '#14171C' + ac.hex; if (!seen.has(key)) { seen.add(key); out.push({ bg: mix(ac.hex, '#0A0A0F', 0.85), acc: ac.hex }); } }
  return out.slice(0, n).map(p => ({ ...p, lt: lightSeed(cl, vivid, p) }));
}
// Graine du mode clair d'une suggestion : fond = couleur la plus claire de l'image (ou la dominante très éclaircie),
// accent = couleur vive de l'image qui contraste assez avec ce fond (derive() l'assombrit au besoin pour rester lisible).
function lightSeed(cl, vivid, p) {
  const lightest = cl.slice().sort((a, b) => b.l - a.l)[0];
  const bg = lightest && lightest.l > 0.62 ? lightest.hex : mix(p.bg, '#FFFFFF', 0.9);
  let acc = p.acc; for (const v of vivid) if (contrast(v.hex, bg) >= 2.2) { acc = v.hex; break; }
  if (contrast(acc, bg) < 1.2) acc = p.acc;
  return { bg, acc };
}
