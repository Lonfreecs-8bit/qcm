// Catalogue des objets cosmétiques : thèmes, accessoires de Doudou, pelages, cadres de photo, titres, effets de célébration, packs de sons.
// Données pures (aucun import, aucun DOM) : themes.js en tire les palettes, doudou.js les dessins, fx.js les effets, gacha.js les tirages.
// Les pièces ne s'achètent jamais avec de l'argent réel : elles se gagnent en révisant. Chaque objet a une provenance (src) :
//   'shop'  : en vente contre des pièces (et aussi dans les capsules du gacha) ;
//   'gacha' : uniquement dans les capsules (ou contre des éclats) ;
//   'event' : limité dans le temps, gagné par une quête (voir events.js).

export const RARITY = ['common', 'rare', 'epic', 'legend', 'mythic'];
export const RARITY_NAME = { common: 'Commun', rare: 'Rare', epic: 'Épique', legend: 'Légendaire', mythic: 'Mythique' };
export const RARITY_COLOR = { common: '#8FA3B8', rare: '#4FA8FF', epic: '#B77BFF', legend: '#FFB84A', mythic: '#FF5FA8' };
export const rankOf = t => Math.max(0, RARITY.indexOf(t));
// Éclats : un doublon tiré au gacha rapporte des éclats, échangeables contre n'importe quel objet (jamais perdu).
export const SHARDS_GAIN = { common: 5, rare: 15, epic: 50, legend: 150, mythic: 400 };
export const SHARDS_COST = { common: 40, rare: 120, epic: 400, legend: 1200, mythic: 3000 };

export const KINDS = { theme: 'Thèmes', acc: 'Doudou', frame: 'Cadres', title: 'Titres', fx: 'Effets', sound: 'Sons' };
export const SERIES = {
  kawaii: 'Kawaii', nature: 'Nature', cosmos: 'Cosmos', neon: 'Néon', hopital: 'Hôpital', retro: 'Rétro', pastel: 'Pastel', precieux: 'Précieux', noel: 'Noël', magie: 'Magie', sucre: 'Sucreries', classe: 'Classe',
};
// Emplacements de Doudou. 'skin' = pelage, 'aura' = effet animé autour de lui, 'back' = dos (dessiné derrière).
export const SLOTS = [['head', 'Tête'], ['eyes', 'Yeux'], ['neck', 'Cou'], ['hand', 'Main'], ['back', 'Dos'], ['aura', 'Aura'], ['skin', 'Pelage']];

/* ---------- briques pour décrire une couche de thème (validées ensuite par themev2.cleanLayer) ---------- */
const G = (c, ang = 160, anim = 0, extra = {}) => ({ t: 'grad', c, ang, anim, ...extra });
const PA = (k, n, sz, c, wind = 0, extra = {}) => ({ t: 'part', k, n, sz, c, wind, ...extra });
const FX = (k, c = '#000000', p = 50, extra = {}) => ({ t: 'fx', k, c, p, ...extra });
const T = (id, name, tier, price, series, bg, acc, ltbg, ltacc, layers, desc, extra = {}) =>
  ({ id: 'th-' + id, kind: 'theme', name, tier, price, series, src: price ? 'shop' : 'gacha', bg, acc, lt: { bg: ltbg, acc: ltacc }, layers, desc, ...extra });

/* ---------- thèmes (palette claire ET sombre choisies à la main : lt = graine du mode clair) ---------- */
export const THEME_ITEMS = [
  // Noël kawaii : thème animé en pixel art, limité dans le temps, gagné par la quête de Noël (voir events.js).
  T('noel', 'Noël kawaii', 'legend', 0, 'noel', '#2A1130', '#FF7EB6', '#FFEAF3', '#C42A6E', [PA('snow', 26, 3, ['#FFFFFF', '#FFE3F0'], 6, { op: 75 })], 'Village enneigé pastel : guirlandes, cadeaux, bonhomme de neige et Doudou en bonnet.', { src: 'event', scene: 'xmas', event: 'noel' }),
  // communs : couleurs douces, sans animation
  T('menthe', 'Menthe', 'common', 120, 'pastel', '#0E1F1C', '#5FE0B8', '#E4F8F1', '#0C7C5A', [], 'Vert menthe, frais et calme.'),
  T('cerise', 'Cerise', 'common', 120, 'sucre', '#220E14', '#FF5A7E', '#FFE8EE', '#B3173F', [], 'Rouge cerise sur fond bordeaux.'),
  T('ardoise', 'Ardoise', 'common', 100, 'classe', '#14181E', '#9AB4D0', '#EDF0F4', '#3C5A7A', [], 'Gris ardoise, sobre et lisible.'),
  T('sable', 'Sable chaud', 'common', 120, 'nature', '#1D1710', '#EBB971', '#FBF2E1', '#9A5E12', [], 'Dunes dorées et ciel d\'été.'),
  T('lavande', 'Lavande', 'common', 140, 'pastel', '#17122A', '#C3A8FF', '#F1EBFF', '#6A41C8', [], 'Champs de lavande au crépuscule.'),
  T('labo', 'Laboratoire', 'common', 140, 'hopital', '#08181C', '#4DD8D0', '#E6F8F7', '#0B7771', [], 'Turquoise stérile et surfaces propres.'),
  T('bambou', 'Bambou', 'common', 150, 'nature', '#0F1A12', '#8FD66B', '#EAF6E1', '#3E7A1C', [G(['#0F1A12', '#16281A'], 180, 0, { op: 60 })], 'Vert bambou, tout en douceur.'),
  T('ocre', 'Ocre', 'common', 150, 'classe', '#1C130C', '#E0903A', '#FAEEDD', '#94500A', [], 'Terre cuite et lumière de fin de journée.'),
  T('framboise', 'Framboise', 'common', 160, 'sucre', '#1F0C1C', '#FF6FD2', '#FFE7F8', '#B0198C', [], 'Rose framboise et prune.'),
  T('indigo', 'Indigo', 'common', 160, 'classe', '#0A0F24', '#6F8BFF', '#E8ECFF', '#2B43B8', [], 'Bleu nuit profond, accent électrique.'),
  // rares : une couche animée discrète
  T('chewing', 'Chewing-gum', 'rare', 380, 'kawaii', '#2A1030', '#FF7EC8', '#FFE3F3', '#C42A86', [PA('bubbles', 26, 4, ['#FF9ED6', '#FFD1EA'], 6, { op: 70 })], 'Des bulles roses qui montent doucement.'),
  T('cerisiers', 'Cerisiers', 'rare', 420, 'nature', '#1E1018', '#FFA6C9', '#FFEAF2', '#B8326E', [PA('petals', 36, 4, ['#FFB7D5', '#FFDDEB'], 24, { op: 85 })], 'Des pétales de cerisier qui tombent en tourbillonnant.'),
  T('automne', 'Feuilles d\'automne', 'rare', 420, 'nature', '#1E120A', '#F29A3C', '#FBEEDC', '#A04F0A', [PA('petals', 30, 5, ['#E8742A', '#F2B23C', '#B8431A'], -18, { op: 85 })], 'Feuilles orange portées par le vent.'),
  T('pluie', 'Pluie sur la vitre', 'rare', 450, 'nature', '#0A1118', '#7FC4FF', '#EAF2F8', '#1F5E96', [PA('rain', 70, 2, ['#9FD2FF'], -6, { op: 55 }), FX('vignette', '#000000', 55)], 'Il pleut dehors, tu révises au chaud.'),
  T('comete', 'Comète', 'rare', 480, 'cosmos', '#070A1C', '#9CB6FF', '#EEF1FF', '#3045C0', [PA('sparks', 28, 3, ['#BFD0FF', '#FFFFFF'], 30, { op: 80 })], 'Des traînées d\'étincelles dans la nuit.'),
  T('neon', 'Néon', 'rare', 520, 'neon', '#0B0614', '#FF2BD6', '#F8E6FF', '#A00F8A', [FX('scan', '#FF2BD6', 22, { op: 70 }), FX('vignette', '#000000', 50)], 'Tubes néon et lignes de balayage.', { shape: { r: 1, bw: 2, sh: 2, gl: 0 } }),
  T('matrix', 'Code vert', 'rare', 520, 'neon', '#040D07', '#39F08A', '#E2F8EA', '#0B7A3E', [PA('rain', 90, 2, ['#39F08A'], 0, { op: 50 }), FX('scan', '#39F08A', 18)], 'Pluie de code, façon terminal.', { type: { h: 'system', b: 'system', w: 700 } }),
  T('urgences', 'Urgences', 'rare', 520, 'hopital', '#16090B', '#FF4D5E', '#FFEBED', '#B3182A', [G(['#16090B', '#2A0D12'], 160, 1, { op: 70, spd: 140 }), FX('vignette', '#000000', 45)], 'Fond qui pulse doucement : garde ton calme.'),
  T('gameboy', 'Console verte', 'rare', 540, 'retro', '#0F1A0C', '#9BCF5A', '#E5F0D2', '#3A6A12', [FX('scan', '#9BCF5A', 14, { op: 60 })], 'Quatre nuances de vert, pixels bien nets.', { shape: { r: 0, bw: 3, sh: 0, gl: 0 }, type: { h: 'system', b: 'system', w: 800 } }),
  T('nuages', 'Nuage doux', 'rare', 480, 'kawaii', '#101A2E', '#9FD0FF', '#EBF4FF', '#2F6CB5', [G(['#16253F', '#1D3358'], 180, 1, { op: 75, spd: 60 }), PA('snow', 18, 5, ['#FFFFFF'], 4, { op: 55 })], 'Ciel de dentelle et flocons de coton.'),
  // épiques : plusieurs couches, réagissent aux réponses
  T('licorne', 'Licorne', 'epic', 1000, 'kawaii', '#1A1030', '#FF8FE0', '#FFF0FB', '#B8329A', [G(['#2A1452', '#4A1E5E', '#16385C', '#3A1850'], 120, 1, { op: 80, spd: 70 }), PA('sparks', 34, 3, ['#FFD1F0', '#C8F0FF', '#FFFFFF'], 10, { react: 'answer' })], 'Dégradé arc-en-ciel pastel et étincelles qui réagissent à tes réussites.', { shape: { r: 3, bw: 1, sh: 1, gl: 1 } }),
  T('orage', 'Orage', 'epic', 1100, 'nature', '#070B12', '#8CB4FF', '#E9EEF7', '#2F4C94', [PA('rain', 110, 2, ['#8CB4FF'], -14, { op: 60, react: 'streak' }), FX('noise', '#FFFFFF', 12, { op: 40 }), FX('vignette', '#000000', 65)], 'Pluie battante : la tension monte avec ta série.', { shape: { r: 1, bw: 1, sh: 2, gl: 0 } }),
  T('nebuleuse', 'Nébuleuse', 'epic', 1200, 'cosmos', '#08061C', '#B58CFF', '#F0EAFF', '#5B33C0', [G(['#14083A', '#2A0F5C', '#0A1E4A'], 140, 1, { op: 90, spd: 50 }), PA('stars', 60, 2, ['#FFFFFF', '#CFC2FF'], 3, { react: 'pointer' })], 'Nuages cosmiques et étoiles qui suivent ton doigt.', { shape: { r: 2, bw: 1, sh: 2, gl: 1 } }),
  T('synthwave', 'Synthwave', 'epic', 1300, 'neon', '#0E0724', '#FF3DB8', '#FFE9F7', '#B0126F', [G(['#1A0B3E', '#4A0F5E', '#FF3DB8'], 0, 1, { op: 70, spd: 70 }), PA('stars', 50, 2, ['#FFFFFF', '#7AF0FF'], 0, { zone: 'top' }), FX('scan', '#7AF0FF', 20)], 'Soleil rétro, grille et étoiles : années 80.', { shape: { r: 1, bw: 2, sh: 2, gl: 0 } }),
  T('radio', 'Radiographie', 'epic', 1300, 'hopital', '#03101A', '#9FE8FF', '#E8F8FF', '#0F6E91', [G(['#03101A', '#0A2535'], 180, 0, { op: 90 }), FX('noise', '#9FE8FF', 14, { op: 45 }), FX('scan', '#9FE8FF', 16)], 'Négatif de cliché, pour les yeux fatigués.', { type: { h: 'system', b: null, w: 700 } }),
  T('arcade', 'Arcade', 'epic', 1400, 'retro', '#0C0A1E', '#FFD23F', '#FFF6D8', '#9A6A00', [PA('stars', 40, 3, ['#FFD23F', '#FF5A7E', '#4DD8FF'], 0, { react: 'answer' }), FX('scan', '#FFD23F', 20)], 'Pixels clignotants et bonus à chaque bonne réponse.', { shape: { r: 0, bw: 3, sh: 0, gl: 0 }, type: { h: 'system', b: 'system', w: 800 } }),
  T('tarte', 'Tarte aux fruits', 'epic', 1100, 'sucre', '#241014', '#FF8F6B', '#FFEDE4', '#B5441F', [PA('petals', 24, 4, ['#FF8F6B', '#FFD27A', '#FF5A7E'], 12, { op: 80 }), G(['#2A1218', '#3A1A1C'], 170, 1, { op: 60 })], 'Fruits rouges et caramel tiède.'),
  // légendaires et mythiques : uniquement dans les capsules
  T('galaxie', 'Galaxie', 'legend', 0, 'cosmos', '#05030F', '#C79BFF', '#F3EBFF', '#6A36C8', [G(['#0B0630', '#26115A', '#0A2A5A', '#3A0F58'], 130, 1, { op: 95, spd: 45 }), PA('stars', 90, 2, ['#FFFFFF', '#CFB8FF', '#8FD0FF'], 2, { react: 'streak' }), PA('sparks', 20, 3, ['#FFFFFF'], 18, { react: 'answer' })], 'Une galaxie entière derrière tes QCM.', { shape: { r: 3, bw: 1, sh: 2, gl: 2 } }),
  T('eclipse', 'Éclipse', 'legend', 0, 'precieux', '#070506', '#FFC857', '#FFF4DA', '#8E5E00', [G(['#070506', '#1C1208', '#3A2208'], 200, 1, { op: 90, spd: 40 }), FX('aurora', '#FFC857', 55, { op: 70 }), FX('vignette', '#000000', 70)], 'Couronne d\'or autour d\'un soleil noir.', { shape: { r: 2, bw: 1, sh: 3, gl: 1 } }),
  T('orrose', 'Or rose', 'legend', 0, 'precieux', '#1A0E10', '#F5B7A8', '#FFF0EB', '#B0503C', [G(['#1A0E10', '#34181C'], 150, 1, { op: 80 }), PA('sparks', 30, 3, ['#FFD9CF', '#F5B7A8', '#FFFFFF'], 8, { react: 'answer' })], 'Reflets rosés et paillettes dorées.', { shape: { r: 3, bw: 1, sh: 2, gl: 1 } }),
  T('opale', 'Opale', 'mythic', 0, 'precieux', '#0B1020', '#7FF0E0', '#EAFBF8', '#0E7A70', [G(['#1A2A5A', '#3A1E6A', '#0E5A5A', '#5A2A58'], 45, 1, { op: 90, spd: 80 }), PA('sparks', 40, 3, ['#FFFFFF', '#BFFFF4', '#FFC8F0'], 12, { react: 'answer' }), FX('aurora', '#7FF0E0', 45, { op: 60 })], 'Reflets nacrés qui changent à chaque instant.', { shape: { r: 3, bw: 1, sh: 2, gl: 3 } }),
  T('cristal', 'Cristal', 'mythic', 0, 'precieux', '#07131C', '#B8F0FF', '#EAFAFF', '#1B7A99', [G(['#0A2230', '#123A52', '#0A2A3E'], 100, 1, { op: 90, spd: 60 }), PA('snow', 40, 3, ['#FFFFFF', '#B8F0FF'], 6, { react: 'pointer' }), FX('vignette', '#001018', 50)], 'Facettes de glace et lumière diffractée.', { shape: { r: 3, bw: 1, sh: 3, gl: 3 } }),
  T('arcenciel', 'Arc-en-ciel', 'mythic', 0, 'kawaii', '#14102A', '#FF9ADF', '#FFF2FB', '#B02E94', [G(['#FF5A7E', '#FFB84A', '#7BE070', '#4DB8FF', '#B77BFF'], 90, 1, { op: 55, spd: 90 }), PA('sparks', 36, 3, ['#FFFFFF'], 10, { react: 'answer' }), PA('bubbles', 14, 5, ['#FFFFFF'], 4, { op: 40 })], 'Toutes les couleurs, tout le temps.', { shape: { r: 3, bw: 1, sh: 1, gl: 2 } }),
];

/* ---------- accessoires de Doudou : petits dessins en pixels (une lettre = une couleur de pal, « . » = transparent) ---------- */
// Ancrages : head = au-dessus de la tête (centré), eyes = entre les yeux, neck = sous le visage, hand = à côté du bras droit, back = derrière le corps.
const A = (id, name, slot, tier, price, series, spr, pal, extra = {}) => ({ id: 'acc-' + id, kind: 'acc', name, slot, tier, price, series, src: price ? 'shop' : 'gacha', spr, pal, ...extra });
export const ACC_ITEMS = [
  // tête
  A('toque', 'Toque de chef', 'head', 'common', 110, 'classe', ['.aaa.', 'aaaaa', 'aaaaa', 'bbbbb'], { a: '#FFFFFF', b: '#D6DEE8' }),
  A('noeudrose', 'Nœud rose', 'head', 'common', 100, 'kawaii', ['aa.aa', 'aabaa', 'aa.aa'], { a: '#FF8FC0', b: '#D6407F' }, { oy: 0, ox: 2 }),
  A('antennes', 'Antennes', 'head', 'common', 120, 'retro', ['a...a', '.a.a.', '.b.b.', '.b.b.'], { a: '#FFD23F', b: '#4A4A5A' }),
  A('chat', 'Oreilles de chat', 'head', 'rare', 340, 'kawaii', ['a...a', 'aa.aa', 'abaab', 'aaaaa'], { a: '#3A3A4A', b: '#FFB3D1' }),
  A('lapin', 'Oreilles de lapin', 'head', 'rare', 360, 'kawaii', ['.a...a.', 'aba.aba', 'aba.aba', 'aba.aba', 'aaa.aaa'], { a: '#FFFFFF', b: '#FFC1DA' }),
  A('cornes', 'Cornes de petit diable', 'head', 'rare', 340, 'magie', ['a...a', 'aa.aa', '.a.a.'], { a: '#E5484D', b: '#9A1F28' }),
  A('lauriers', 'Couronne de lauriers', 'head', 'rare', 420, 'classe', ['a.....a', 'aa...aa', '.aaaaa.'], { a: '#5FB35A', b: '#3E8A3A' }),
  A('fleurs', 'Couronne de fleurs', 'head', 'rare', 380, 'pastel', ['p.y.p.w', 'ggggggg'], { p: '#FF8FC0', y: '#FFD23F', w: '#FFFFFF', g: '#5FB35A' }),
  A('frontale', 'Lampe frontale', 'head', 'rare', 360, 'hopital', ['.yyy.', 'bbbbb', 'bbbbb'], { y: '#FFF3A0', b: '#4A5568' }),
  A('magicien', 'Chapeau de magicien', 'head', 'epic', 800, 'magie', ['...a...', '..aba..', '..aaa..', '.aabaa.', 'aaaaaaa', 'ccccccc'], { a: '#5B3CC4', b: '#FFD23F', c: '#3A2488' }, { oy: 0 }),
  A('aureole', 'Auréole', 'head', 'epic', 900, 'magie', ['.aaaaa.', 'a.....a', '.aaaaa.'], { a: '#FFE680' }, { oy: 1, glow: '#FFE680' }),
  A('pompom', 'Bonnet à pompon rayé', 'head', 'common', 150, 'classe', ['...w...', '.aaaaa.', 'aabbaab', 'aaaaaaa'], { a: '#E5484D', b: '#FFFFFF', w: '#FFFFFF' }),
  // yeux
  A('dodo', 'Masque de sommeil', 'eyes', 'common', 110, 'pastel', ['aaaaaaaaaa', 'aabaaaabaa'], { a: '#6C7BFF', b: '#FFFFFF' }),
  A('troisd', 'Lunettes 3D', 'eyes', 'common', 130, 'retro', ['rrr....ccc', 'rrr....ccc'], { r: '#FF4D5E', c: '#4DD8FF' }),
  A('coeur', 'Lunettes cœur', 'eyes', 'rare', 380, 'kawaii', ['p.p', 'ppp', '.p.'], { p: '#FF4D8F' }, { perEye: 1 }),
  A('etoiles', 'Lunettes étoiles', 'eyes', 'epic', 800, 'magie', ['.y.', 'yyy', '.y.'], { y: '#FFD23F' }, { perEye: 1 }),
  // cou
  A('foulard', 'Foulard rose', 'neck', 'common', 110, 'kawaii', ['aaaaaaa', '.aaaaa.', '...a...'], { a: '#FF8FC0' }),
  A('cravate', 'Cravate', 'neck', 'common', 120, 'classe', ['.a.', 'aba', '.b.', '.b.', '.a.'], { a: '#3E8EF7', b: '#2B6CD0' }),
  A('clochette', 'Clochette', 'neck', 'common', 130, 'kawaii', ['rrrrr', '.ggg.', '.gyg.', '..g..'], { r: '#E5484D', g: '#F2B23C', y: '#FFE680' }),
  A('perles', 'Collier de perles', 'neck', 'rare', 360, 'precieux', ['w.w.w.w', '.w.w.w.'], { w: '#F6F0FF' }),
  A('medaillon', 'Médaillon cœur', 'neck', 'rare', 380, 'precieux', ['.y.y.', 'y.p.y', '..p..'], { y: '#F2C23B', p: '#FF4D8F' }),
  // main
  A('glace', 'Glace', 'hand', 'common', 120, 'sucre', ['.pp.', 'pppp', 'pwpp', '.bb.', '.b..', '.b..'], { p: '#FF8FC0', w: '#FFFFFF', b: '#D9A066' }),
  A('sucette', 'Sucette', 'hand', 'common', 120, 'sucre', ['.rr.', 'rwwr', 'rwwr', '.rr.', '.w..', '.w..'], { r: '#FF4D8F', w: '#FFFFFF' }),
  A('carnet', 'Carnet de notes', 'hand', 'common', 130, 'classe', ['bbbbb', 'bwwwb', 'bwlwb', 'bwwwb', 'bbbbb'], { b: '#3A5BA0', w: '#FFFFFF', l: '#9AB4D0' }),
  A('bubble', 'Thé aux perles', 'hand', 'rare', 360, 'sucre', ['.s.', 'ccc', 'cmc', 'cmc', 'ppp', '.p.'], { s: '#FF8FC0', c: '#F4E6D0', m: '#6B4226', p: '#3A2A20' }),
  A('lanterne', 'Lanterne', 'hand', 'rare', 380, 'magie', ['.rr.', 'yyyy', 'yoyy', 'yyyy', '.rr.'], { r: '#9A1F28', y: '#FFB84A', o: '#FFE680' }, { glow: '#FFB84A' }),
  A('baguette', 'Baguette magique', 'hand', 'epic', 850, 'magie', ['..y.', '.yyy', '..y.', '.b..', 'b...', 'b...'], { y: '#FFE680', b: '#6A4A2A' }, { glow: '#FFE680' }),
  A('trophee', 'Trophée', 'hand', 'epic', 900, 'precieux', ['y.yy.y', 'yyyyyy', '.yyyy.', '..yy..', '..yy..', '.yyyy.'], { y: '#F2C23B' }),
  // dos
  A('sac', 'Sac à dos', 'back', 'common', 150, 'classe', ['.bbbb.', 'bbbbbb', 'bddddb', 'bddddb', 'bbbbbb'], { b: '#3A5BA0', d: '#2B4478' }, { w: 6, oy: 0.45 }),
  A('hero', 'Cape de héros', 'back', 'rare', 420, 'magie', ['.rrrrrrr.', 'rrrrrrrrr', 'rrrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.'], { r: '#E5484D' }, { oy: 0.4 }),
  A('ailes-papillon', 'Ailes de papillon', 'back', 'epic', 1000, 'kawaii', ['aa.........aa', 'aaa.......aaa', 'aaaa.....aaaa', 'abaa.....aaba', 'aaa.......aaa', '.aa.......aa.'], { a: '#8FD0FF', b: '#FFFFFF' }, { oy: 0.1, flap: 1 }),
  A('demon', 'Ailes de petit démon', 'back', 'epic', 1000, 'magie', ['a....a.....a....a', 'aa..aaa...aaa..aa', '.aaaaaaa.aaaaaaa.', '..aaaaa...aaaaa..', '...aaa.....aaa...'], { a: '#7A1F3A' }, { oy: 0.1, flap: 1 }),
  A('ange', 'Ailes d\'ange', 'back', 'legend', 0, 'precieux', ['.....aa.....aa.....', '...aaaa.....aaaa...', '.aaaaaaa...aaaaaaa.', 'aaabbaaa...aaabbaaa', '.aaaaaa.....aaaaaa.', '..aaaa.......aaaa..'], { a: '#FFFFFF', b: '#DCE8FF' }, { oy: 0.1, flap: 1, glow: '#FFFFFF' }),
  // auras (particules autour de Doudou : a = type de motif)
  A('etincelles', 'Étincelles', 'aura', 'rare', 400, 'magie', null, { c: ['#FFE680', '#FFFFFF'] }, { aura: 'sparkle' }),
  A('musique', 'Notes de musique', 'aura', 'rare', 420, 'pastel', null, { c: ['#8FD0FF', '#FF8FC0'] }, { aura: 'notes' }),
  A('coeurs', 'Cœurs flottants', 'aura', 'epic', 900, 'kawaii', null, { c: ['#FF4D8F', '#FFB3D1'] }, { aura: 'hearts' }),
  A('poussiere', 'Poussière d\'étoiles', 'aura', 'epic', 1000, 'cosmos', null, { c: ['#CFC2FF', '#FFFFFF', '#8FD0FF'] }, { aura: 'stars' }),
  A('sakura', 'Pétales de sakura', 'aura', 'epic', 1000, 'nature', null, { c: ['#FFB7D5', '#FFDDEB'] }, { aura: 'petals' }),
  A('flammes', 'Flammes douces', 'aura', 'legend', 0, 'magie', null, { c: ['#FF8F3C', '#FFD23F', '#FF4D5E'] }, { aura: 'fire' }),
  // pelages : { body, hi } remplacent les couleurs du corps (anim = changement de teinte au cours du temps)
  A('p-menthe', 'Pelage menthe', 'skin', 'common', 200, 'pastel', null, { body: '#5FE0B8', hi: '#B8F5E0' }),
  A('p-bleu', 'Pelage bleu', 'skin', 'common', 200, 'classe', null, { body: '#4F9BFF', hi: '#A8CEFF' }),
  A('p-bonbon', 'Pelage bonbon', 'skin', 'common', 220, 'sucre', null, { body: '#FF8FC0', hi: '#FFC7E0' }),
  A('p-reglisse', 'Pelage réglisse', 'skin', 'rare', 500, 'classe', null, { body: '#3A3A4A', hi: '#6C6C84' }),
  A('p-or', 'Doudou d\'or', 'skin', 'legend', 0, 'precieux', null, { body: '#F2C23B', hi: '#FFF1B0' }),
  A('p-galaxie', 'Doudou galaxie', 'skin', 'legend', 0, 'cosmos', null, { body: '#3A1F8A', hi: '#B58CFF' }),
  A('p-glitch', 'Doudou glitch', 'skin', 'epic', 1100, 'neon', null, { body: '#FF2BD6', hi: '#4DF0FF' }, { anim: 'glitch' }),
  A('p-arc', 'Doudou arc-en-ciel', 'skin', 'mythic', 0, 'kawaii', null, { body: '#FF5A7E', hi: '#FFFFFF' }, { anim: 'rainbow' }),
  // Noël (événement : voir events.js)
  A('bonnet-noel', 'Bonnet de Père Noël', 'head', 'epic', 0, 'noel', ['....ww', '...rrw', '..rrr.', '.rrrr.', 'rrrrrr', 'wwwwww'], { r: '#E5484D', w: '#FFFFFF' }, { src: 'event', oy: 0 }),
  A('sucre-orge', 'Écharpe sucre d\'orge', 'neck', 'epic', 0, 'noel', ['rwrwrwr', '.rwrwr.', '...r...', '...w...'], { r: '#E5484D', w: '#FFFFFF' }, { src: 'event' }),
  A('flocons', 'Flocons', 'aura', 'epic', 0, 'noel', null, { c: ['#FFFFFF', '#CFE8FF'] }, { aura: 'snow', src: 'event' }),
];

/* ---------- cadres de photo de profil (rendus en CSS : classe .frm-<id>) ---------- */
const F = (id, name, tier, price, series, extra = {}) => ({ id: 'fr-' + id, kind: 'frame', name, tier, price, series, src: price ? 'shop' : 'gacha', ...extra });
export const FRAME_ITEMS = [
  F('argent', 'Cadre argent', 'common', 150, 'classe'), F('or', 'Cadre or', 'rare', 400, 'precieux'), F('rose', 'Cadre rose', 'common', 150, 'kawaii'),
  F('pixel', 'Cadre pixel', 'rare', 380, 'retro'), F('fleurs', 'Cadre fleuri', 'rare', 420, 'nature'), F('neon', 'Cadre néon', 'epic', 900, 'neon'),
  F('coeurs', 'Cadre cœurs', 'rare', 420, 'kawaii'), F('glace', 'Cadre de glace', 'epic', 950, 'nature'), F('feu', 'Cadre de feu', 'epic', 1000, 'magie'),
  F('etoiles', 'Cadre étoilé', 'epic', 1000, 'cosmos'), F('arc', 'Cadre arc-en-ciel', 'legend', 0, 'kawaii'), F('diamant', 'Cadre diamant', 'mythic', 0, 'precieux'),
  F('noel', 'Cadre de Noël', 'epic', 0, 'noel', { src: 'event' }),
];

/* ---------- titres affichés sous ton nom ---------- */
const TT = (id, name, tier, price, series, extra = {}) => ({ id: 'ti-' + id, kind: 'title', name, tier, price, series, src: price ? 'shop' : 'gacha', ...extra });
export const TITLE_ITEMS = [
  TT('petit', 'Petit major', 'common', 100, 'classe'), TT('insomnie', 'Insomniaque', 'common', 100, 'classe'), TT('cafe', 'Accro au café', 'common', 120, 'sucre'),
  TT('ninja', 'Ninja des QCM', 'rare', 300, 'retro'), TT('coeur', 'Cœur d\'or', 'rare', 320, 'precieux'), TT('croix', 'Futur docteur', 'rare', 350, 'hopital'),
  TT('etoile', 'Étoile montante', 'rare', 380, 'cosmos'), TT('maitre', 'Maître des chapitres', 'epic', 800, 'classe'), TT('legende', 'Légende de l\'amphi', 'epic', 900, 'precieux'),
  TT('sniper', 'Sniper à 36/36', 'epic', 950, 'retro'), TT('dragon', 'Dompteur de dragons', 'legend', 0, 'magie'), TT('major', 'Major absolu', 'legend', 0, 'precieux'),
  TT('chaton', 'Chaton studieux', 'common', 110, 'kawaii'), TT('noel', 'Lutin de Noël', 'epic', 0, 'noel', { src: 'event' }), TT('mythe', 'Mythe vivant', 'mythic', 0, 'precieux'),
];

/* ---------- effets de célébration (éclats à chaque bonne réponse, coffres, niveaux) ---------- */
const E = (id, name, tier, price, series, colors, shape, extra = {}) => ({ id: 'fx-' + id, kind: 'fx', name, tier, price, series, src: price ? 'shop' : 'gacha', colors, shape, ...extra });
export const FX_ITEMS = [
  E('confettis', 'Confettis', 'common', 150, 'classe', ['#FF5A7E', '#FFD23F', '#4DB8FF', '#7BE070'], 'square'),
  E('coeurs', 'Pluie de cœurs', 'rare', 380, 'kawaii', ['#FF4D8F', '#FFB3D1', '#FFFFFF'], 'heart'),
  E('sakura', 'Pétales de sakura', 'rare', 400, 'nature', ['#FFB7D5', '#FFDDEB', '#FFFFFF'], 'petal'),
  E('etoiles', 'Étoiles filantes', 'rare', 420, 'cosmos', ['#FFE680', '#FFFFFF', '#8FD0FF'], 'star'),
  E('pixels', 'Pixels', 'rare', 400, 'retro', ['#39F08A', '#FFD23F', '#FF5A7E', '#4DB8FF'], 'square', { big: 1 }),
  E('neige', 'Flocons', 'epic', 800, 'nature', ['#FFFFFF', '#CFE8FF', '#9FD0FF'], 'star'),
  E('feu', 'Feu d\'artifice', 'epic', 900, 'magie', ['#FF4D5E', '#FFD23F', '#FF8F3C', '#FFFFFF'], 'star', { n: 1.4 }),
  E('arc', 'Arc-en-ciel', 'legend', 0, 'kawaii', ['#FF5A7E', '#FFB84A', '#FFE680', '#7BE070', '#4DB8FF', '#B77BFF'], 'heart', { n: 1.3 }),
  E('noel', 'Étoiles de Noël', 'epic', 0, 'noel', ['#FF4D5E', '#FFFFFF', '#7BE070', '#FFD23F'], 'star', { src: 'event' }),
];

/* ---------- packs de sons (synthétisés, aucun fichier) ---------- */
const S = (id, name, tier, price, series, wave, mul, extra = {}) => ({ id: 'so-' + id, kind: 'sound', name, tier, price, series, src: price ? 'shop' : 'gacha', wave, mul, ...extra });
export const SOUND_ITEMS = [
  S('8bit', 'Console 8 bits', 'common', 180, 'retro', 'square', 1), S('kawaii', 'Boîte à musique', 'rare', 380, 'kawaii', 'triangle', 2),
  S('cristal', 'Cristal', 'rare', 400, 'precieux', 'sine', 1.5), S('ecg', 'Bip d\'ECG', 'rare', 380, 'hopital', 'sine', 3, { short: 1 }),
  S('basse', 'Basse profonde', 'epic', 800, 'neon', 'sawtooth', 0.5), S('noel', 'Grelots de Noël', 'epic', 0, 'noel', 'triangle', 2.5, { src: 'event' }),
];

export const ITEMS = [...THEME_ITEMS, ...ACC_ITEMS, ...FRAME_ITEMS, ...TITLE_ITEMS, ...FX_ITEMS, ...SOUND_ITEMS];
export const byId = id => ITEMS.find(x => x.id === id) || null;
const IDX = new Map(ITEMS.map(x => [x.id, x]));
export const find = id => IDX.get(id) || null;
// Objets qu'on peut tirer au gacha : tout sauf les objets d'événement. Les objets « shop » y figurent aussi (un doublon donne des éclats).
export const gachaPool = () => ITEMS.filter(x => x.src !== 'event');
export const ofKind = k => ITEMS.filter(x => x.kind === k);
export const bySeries = s => ITEMS.filter(x => x.series === s);
