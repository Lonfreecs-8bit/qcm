// Codes d'erreur : E-<DOMAINE>-<DÉTAIL>. Un message clair, une piste de réparation et un code à copier pour trouver vite l'origine d'un souci.
// Jamais de donnée personnelle dans un code ni dans le journal : ni clé, ni code de synchro, ni adresse, ni contenu de QCM.
export const TABLE = {
  'E-NET-OFFLINE': ['Hors-ligne.', 'Vérifie ta connexion : l\'app réessaiera toute seule au retour du réseau.'],
  'E-NET-TIMEOUT': ['Le réseau a mis trop de temps à répondre.', 'Réessaie dans un moment, de préférence sur une meilleure connexion.'],
  'E-NET-5XX': ['Le serveur est indisponible pour le moment.', 'Ouvre le projet Supabase : s\'il est en pause, clique sur « Restore project », puis réessaie.'],
  'E-SRV-57014': ['Le serveur a coupé la requête (trop longue).', 'Relance supabase/schema.sql dans Supabase (SQL Editor, New query, Run), puis réessaie.'],
  'E-SRV-OLD': ['Le serveur doit être mis à jour.', 'Relance supabase/schema.sql dans Supabase (SQL Editor, New query, Run).'],
  'E-SRV-OFF': ['Le mode en ligne n\'est pas configuré.', 'Renseigne l\'adresse et la clé publique du projet dans config.js.'],
  'E-SYN-AUTH': ['Ce code ne correspond pas à la copie en ligne.', 'Vérifie le code de synchro (20 caractères) sur l\'autre appareil.'],
  'E-SYN-KEY': ['Impossible de déchiffrer la copie en ligne avec ce code.', 'Saisis le même code que sur l\'autre appareil ; sinon désactive la synchro et recrée-la.'],
  'E-SYN-BUSY': ['L\'autre appareil écrit en même temps.', 'Nouvel essai automatique bientôt ; sinon relance la synchro.'],
  'E-SYN-57014': ['La copie en ligne est trop lourde ou le serveur trop lent : requête coupée.', 'Relance supabase/schema.sql dans Supabase (SQL Editor, New query, Run), puis réessaie.'],
  'E-SYN-BIG': ['La copie en ligne est trop grosse (limite 16 Mo).', 'Supprime d\'anciennes images ou GIF de thèmes personnels, ou désactive la synchro des gros thèmes, puis réessaie.'],
  'E-SYN-FULL': ['Le serveur de synchro est plein.', 'Tes données restent sur cet appareil. Préviens la personne qui gère le serveur Supabase.'],
  'E-SYN-RATE': ['Trop de créations depuis cette connexion aujourd\'hui.', 'Réessaie demain, ou depuis un autre réseau.'],
  'E-SYN-OFF': ['La synchro n\'est pas activée.', 'Réglages, Synchro et sauvegarde : active-la avec un code.'],
  'E-SYN-UNKNOWN': ['La synchro a échoué pour une raison inconnue.', 'Copie le rapport d\'erreurs (Réglages, Avancé) et envoie-le pour qu\'on regarde.'],
  'E-CLD-AUTH': ['Ta clé personnelle n\'est plus reconnue par le groupe.', 'Rejoins à nouveau le groupe, ou utilise un code de récupération donné par un administrateur.'],
  'E-DB-QUOTA': ['Plus de place sur cet appareil.', 'Libère de l\'espace (exporte une sauvegarde, supprime d\'anciennes images de thèmes) puis réessaie.'],
  'E-DB-WRITE': ['L\'enregistrement sur cet appareil a échoué.', 'Réessaie ; si ça continue, exporte une sauvegarde et recharge l\'app.'],
  'E-DB-MEM': ['Le stockage du navigateur est bloqué : rien n\'est enregistré.', 'Quitte la navigation privée, ferme les autres onglets de l\'app, puis recharge.'],
  'E-IMP-FORMAT': ['Ce fichier n\'a pas le bon format.', 'Utilise un fichier exporté par l\'app (JSON de sauvegarde ou de base de QCM).'],
  'E-THM-REFUSED': ['Ce thème a été refusé.', 'Réduis le nombre de couches ou le poids des images, puis réessaie.'],
  'E-APP-JS': ['Une erreur inattendue s\'est produite dans l\'app.', 'Recharge l\'app ; si elle revient, copie le rapport d\'erreurs (Réglages, Avancé).'],
  'E-APP-PROMISE': ['Une opération en arrière-plan a échoué.', 'Recharge l\'app ; si elle revient, copie le rapport d\'erreurs (Réglages, Avancé).'],
  'E-GEN-UNKNOWN': ['Une erreur inconnue s\'est produite.', 'Copie le rapport d\'erreurs (Réglages, Avancé) pour la retrouver.'],
};
export const known = code => Object.prototype.hasOwnProperty.call(TABLE, code);
export function describe(code) { const k = known(code) ? code : 'E-GEN-UNKNOWN', [msg, fix] = TABLE[k]; return { code: k, msg, fix }; }
export const text = code => { const d = describe(code); return `${d.msg} [${d.code}]`; };

// Cherche le code qui correspond à une erreur (objet, texte ou code serveur). Le domaine précise le contexte (SYN synchro, CLD groupe, DB, IMP import, THM thème).
export function classify(e, domain = 'GEN') {
  const s = String(e == null ? '' : (e.code || e.message || e.name || e)), n = e && Number(e.status);
  if (e && known(e.code)) return e.code;
  if (e && e.offline === true || /offline|failed to fetch|networkerror|load failed/i.test(s)) return 'E-NET-OFFLINE';
  if (/statement timeout|57014/i.test(s)) return domain === 'SYN' ? 'E-SYN-57014' : 'E-SRV-57014';
  if (/too_big/i.test(s)) return 'E-SYN-BIG';
  if (/server_full/i.test(s)) return 'E-SYN-FULL';
  if (/rate_limited/i.test(s)) return 'E-SYN-RATE';
  if (/not_configured|disabled/i.test(s)) return domain === 'SYN' ? 'E-SYN-OFF' : 'E-SRV-OFF';
  if (/abort|timed? ?out|timeout/i.test(s)) return 'E-NET-TIMEOUT';
  if (/qcm_sync_|PGRST202|could not find|does not exist|server_old/i.test(s)) return 'E-SRV-OLD';
  if (/^auth$/i.test(s) || /\bauth\b/i.test(s) && domain !== 'GEN') return domain === 'SYN' ? 'E-SYN-AUTH' : 'E-CLD-AUTH';
  if (/decrypt|operationerror|^key$/i.test(s)) return 'E-SYN-KEY';
  if (/^busy$/i.test(s)) return 'E-SYN-BUSY';
  if (/quota/i.test(s)) return 'E-DB-QUOTA';
  if (n >= 500 || /^http_5\d\d$/.test(s)) return 'E-NET-5XX';
  if (domain === 'DB') return 'E-DB-WRITE';
  if (domain === 'IMP') return 'E-IMP-FORMAT';
  if (domain === 'THM') return 'E-THM-REFUSED';
  return domain === 'SYN' ? 'E-SYN-UNKNOWN' : 'E-GEN-UNKNOWN';
}
// Le champ « error » de l'état de la synchro (sync.js) vers un code.
export const fromSyncState = v => !v ? null : v === 'offline' ? 'E-NET-OFFLINE' : v === 'server_old' ? 'E-SRV-OLD' : v === 'auth' ? 'E-SYN-AUTH' : v === 'key' ? 'E-SYN-KEY' : v === 'busy' ? 'E-SYN-BUSY' : v === 'disabled' ? 'E-SYN-OFF' : v === 'timeout' ? 'E-SYN-57014' : v === 'server_full' ? 'E-SYN-FULL' : v === 'rate_limited' ? 'E-SYN-RATE' : v === 'too_big' ? 'E-SYN-BIG' : known(v) ? v : classify(v, 'SYN');

// Nettoyage du contexte avant journalisation : adresses, clés, courriels et longues suites de caractères disparaissent.
export function sanitize(s, max = 80) {
  return String(s == null ? '' : s).replace(/https?:\/\/\S+/gi, '[url]').replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[mail]').replace(/\b[0-9a-f]{16,}\b/gi, '[id]').replace(/[A-Za-z0-9+/=_-]{24,}/g, '[…]').replace(/[<>"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}
export const MAX_LOG = 20;
export const pushLog = (list, code, ctx = '', now = Date.now()) => {
  const l = Array.isArray(list) ? list.filter(x => x && known(x.code) && Number.isFinite(x.ts)) : [], last = l[l.length - 1], c = known(code) ? code : 'E-GEN-UNKNOWN', t = sanitize(ctx);
  if (last && last.code === c && last.ctx === t && now - last.ts < 60000) return [...l.slice(0, -1), { ...last, n: (last.n || 1) + 1, ts: now }]; // même erreur répétée : une seule ligne
  return [...l, { code: c, ctx: t, ts: now, n: 1 }].slice(-MAX_LOG);
};
export const report = (list, { version = '', ua = '', now = Date.now() } = {}) =>
  `Rapport d'erreurs QCM ${sanitize(version, 20)} · ${new Date(now).toISOString()}\n` + (list && list.length ? list.slice().reverse().map(x => `${new Date(x.ts).toISOString()}  ${x.code}${x.n > 1 ? ' ×' + x.n : ''}${x.ctx ? '  ' + x.ctx : ''}`).join('\n') : 'Aucune erreur enregistrée.') + (ua ? '\n' + sanitize(ua, 120) : '');

/* ---------- journal sur l'appareil (kv « errlog ») ---------- */
let DBref = null, LOG = [];
export async function init(DB) { DBref = DB; try { const v = await DB.kvGet('errlog'); LOG = Array.isArray(v) ? v.filter(x => x && known(x.code) && Number.isFinite(x.ts)).slice(-MAX_LOG) : []; } catch (e) { LOG = []; } }
export const entries = () => LOG.slice();
export async function log(code, ctx = '') {
  LOG = pushLog(LOG, code, ctx);
  if (DBref) { try { await DBref.kvSet('errlog', LOG); } catch (e) { /* le journal ne doit jamais provoquer d'erreur lui-même */ } }
  return code;
}
export async function clear() { LOG = []; if (DBref) { try { await DBref.kvSet('errlog', []); } catch (e) { /* idem */ } } }
