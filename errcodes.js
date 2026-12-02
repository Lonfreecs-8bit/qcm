// Codes d'erreur : chaque problème technique reçoit un code court et STABLE (même cause = même code), à donner pour le corriger vite.
// Format : E-<DOMAINE>-<NNN> pour les causes connues (catalogue), E-<DOMAINE>-X<4 car.> pour une erreur inattendue (empreinte du message nettoyé).
// Module PUR (aucun accès au DOM), testé dans tests/errcodes.test.js.
export const DOMAINS = { GAC: 'Gacha', SHP: 'Boutique', EQP: 'Équipement', DB: 'Stockage', SYN: 'Synchronisation', NET: 'Réseau', THM: 'Thèmes et couleurs', CMB: 'Combos', SND: 'Sons', RTE: 'Navigation', JS: 'Script' };
export const CATALOG = {
  'E-GAC-001': 'Tirage : pièces insuffisantes', 'E-GAC-002': 'Tirage : écriture impossible (rien débité)', 'E-GAC-003': 'Tirage : historique non enregistré', 'E-GAC-004': 'Tirage gratuit indisponible',
  'E-GAC-005': 'Échange d\'éclats impossible', 'E-EQP-001': 'Équiper : objet introuvable ou non possédé', 'E-EQP-002': 'Équiper : enregistrement impossible', 'E-SHP-001': 'Achat impossible',
  'E-DB-001': 'Stockage local indisponible ou plein', 'E-DB-002': 'Lecture du stockage impossible', 'E-SYN-001': 'Synchronisation impossible', 'E-NET-001': 'Réseau indisponible',
  'E-THM-001': 'Couleur invalide ignorée', 'E-THM-002': 'Personnalisation non enregistrée', 'E-CMB-001': 'Combo : son indisponible', 'E-SND-001': 'Audio bloqué par le navigateur',
};
const RULES = [ // [motif dans « domaine + message », code] : le premier qui correspond gagne
  [/quota|storage.*(full|plein)|QuotaExceeded/i, 'E-DB-001'], [/indexeddb|idb|transaction|kv(get|set)/i, 'E-DB-002'], [/failed to fetch|networkerror|load failed|offline|hors ligne/i, 'E-NET-001'],
  [/sync|supabase|cloud/i, 'E-SYN-001'], [/audiocontext|autoplay|NotAllowedError.*(play|audio)/i, 'E-SND-001'], [/couleur|color|hex|palette/i, 'E-THM-001'],
];
export function hash4(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36).toUpperCase().padStart(4, '0').slice(-4); }
// Retire ce qui varie d'une fois sur l'autre (nombres, identifiants, chemins) pour que deux occurrences de la même erreur aient le même code.
export const normalize = msg => String(msg == null ? '' : msg).toLowerCase().replace(/https?:\/\/\S+/g, '').replace(/[0-9a-f]{8,}/g, '').replace(/\d+/g, '#').replace(/\s+/g, ' ').trim().slice(0, 160);
export function domainOf(where = '') { const w = String(where).toLowerCase(); const m = [['gacha', 'GAC'], ['shop', 'SHP'], ['theme', 'THM'], ['palette', 'THM'], ['combo', 'CMB'], ['fx.js', 'SND'], ['sync', 'SYN'], ['cloud', 'SYN'], ['db.js', 'DB']].find(([k]) => w.includes(k)); return m ? m[1] : 'JS'; }
export function codeFor(msg, where = '') {
  const dom = domainOf(where), probe = `${dom} ${msg || ''}`; for (const [re, c] of RULES) if (re.test(probe)) return c;
  return `E-${dom}-X${hash4(normalize(msg))}`;
}
export const describe = code => CATALOG[code] || (/^E-[A-Z]+-X[0-9A-Z]{4}$/.test(code) ? 'Erreur inattendue (envoie ce code pour qu\'on la retrouve dans le journal)' : 'Code inconnu');
export const isCode = s => /^E-[A-Z]{2,3}-(\d{3}|X[0-9A-Z]{4})$/.test(String(s));
// Phrase pour un toast : le message pour l'utilisateur, puis le code entre parenthèses.
export const withCode = (text, code) => `${String(text).replace(/[.\s]+$/, '')}. (${code})`;
