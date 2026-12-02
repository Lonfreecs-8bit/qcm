# v10 : état d'avancement (mis à jour le 2026-12-02 à 07:56)

Règle de la mission : 0 bug, 0 friction. Tests avant chaque push (`npm test`, et `QCM_PG=1` avec une base locale pour le SQL).

## Fait
- [x] **Palette automatique, logique pure** : `suggest.js` + `tests/suggest.test.js` (10 tests, plus de 15 000 vérifications de contraste : fonds extrêmes, invalides, gris moyen, balayage teinte × luminosité, 2000 fonds aléatoires × 7 harmonies). Rôles : accent, barre de progression, piste, barre terminée, combo, ok, ko, attention. 24 préréglages (`PRESETS`), sombres et clairs.

## À faire (dans cet ordre)
1. **Brancher `suggest.js` dans l'interface** : variables CSS `--bar`, `--bar-track`, `--bar-done`, `--combo` (`cssVars()`), à utiliser dans `.pb i` et `.prog i` (style.css, lignes ~165 et ~211) avec repli sur `--acc` ; écran de personnalisation par rôle (sélecteur de couleur + « Auto » par rôle) ; bouton « Suggérer » depuis le fond de l'éditeur ; galerie des préréglages ; stockage dans le profil (nettoyer à la lecture avec `isHex`). Tests : les préréglages passent par `checkPalette`/`derive` sans problème.
2. **Équiper directement** un objet gagné (gacha, coffre, achat, marché) : bouton « Équiper » sur l'écran de résultat (gachaui.js, shopx.js), animation de transition, aucun saut d'affichage ; accessoires et thèmes ; test de non-régression de l'état équipé.
3. **Codes d'erreur** : `errors.js` avec table `E-AAA-NNN` (réseau, synchro, stockage, serveur à mettre à jour, import, thème refusé), message clair + code copiable, journal des 20 dernières erreurs dans Réglages → Avancé ; tests de la table (codes uniques, jamais de donnée personnelle dans le message).
4. **Combos japonais** : `combo.js` pur + sons synthétisés (Web Audio, aucun fichier). Logique : paliers fixes visibles (3, 5, 10, 20, 50), renforcement variable léger (récompense bonus à un palier tiré de façon pseudo-aléatoire, plafonnée, jamais payante), gamme pentatonique japonaise (Hirajoshi/In) qui monte avec la série, fin de série « presque » adoucie (gel de série existant), option « sons » et « réduire les animations » respectées, volume borné. Pas de mécanisme de culpabilisation ni de perte forcée. Tests : paliers, plafond de récompense, déterminisme avec graine.
5. **Revue finale** : micro-détails d'affichage (téléphone 360 px, iPad, mode clair et sombre), accessibilité (focus, contraste, `prefers-reduced-motion`), service worker (`sw.js` : ajouter les nouveaux fichiers au cache et monter la version), README (section v10).

## PRIORITÉ après les ajouts 1 à 4 : diagnostic et correction de « Synchronisation impossible pour le moment »
Signalé le 2026-12-02 : la synchro du compte échoue depuis environ 1 h (message de `app.js` ligne ~1586, qui vient de `Cloud.sync()` dans `cloud.js`).
Constat de la session de 07:56 : `sync()` avale l'erreur (`ST.lastError = e.code || 'erreur'`) et l'interface n'affiche qu'un message générique, donc la cause est invisible. Le réseau de la session de développement bloque `*.supabase.co` : le serveur en ligne n'a pas pu être testé.
Hypothèses, de la plus probable à la moins probable :
1. Projet Supabase gratuit **mis en pause** (inactivité) ou hors quota : toute requête échoue (`offline` / 5xx).
2. Clé personnelle de l'appareil refusée (`auth`, `ST.authLost`), par exemple après une rotation ou un bannissement.
3. Serveur pas à jour : `supabase/schema.sql` v9 non relancé (une fonction manquante renvoie PGRST202).
4. Bug côté app : un envoi `qcm_push_events` rejeté (événement mal formé) bloque tout le lot, car le curseur n'avance pas et l'échec se répète à l'infini ; vérifier aussi `flushRace()` et `serverV5()`.
Constat de l'utilisateur à 08:34 (capture du tableau de bord Supabase) : projet **Healthy**, donc pas en pause (hypothèse 1 écartée). Mais **Postgres : 49 requêtes dont 29 en erreur sur la dernière heure**, donc le serveur répond et rejette une grande partie des appels de l'app. Priorité aux hypothèses 3 et 4 : lire les logs Postgres (l'utilisateur doit envoyer le message d'erreur exact), relire chaque RPC appelée par `cloud.js`, `sync.js`, `profile.js`, `duel.js` et comparer leurs paramètres à `supabase/schema.sql` ; chercher un appel dont la signature ne correspond pas au serveur déployé.
À faire : (a) afficher le **vrai code d'erreur** (lien avec la fonctionnalité 2), la dernière réussite et le nombre d'envois en attente dans Réglages ; (b) faire la différence entre hors-ligne, serveur en pause, clé refusée, serveur ancien et lot rejeté ; (c) isoler un événement fautif au lieu de bloquer tout le lot (envoi par moitiés) ; (d) tests avec un faux `fetch` pour chaque cause ; (e) dire à l'utilisateur ce qu'il doit vérifier dans Supabase (état du projet, bouton Restore).

### Cause trouvée (logs Supabase fournis à 08:4x) et correctif poussé
Les logs montrent `qcm_sync_put` / `qcm_sync_get` en HTTP 500 avec `57014 canceling statement due to statement timeout`, depuis ~06:37 : le délai de 3 s du rôle `anon` coupe la copie chiffrée (plusieurs Mo : historique, thèmes avec images depuis la levée des limites ADMIN200). Correctif : `set statement_timeout = '90s'` sur ces deux fonctions (`supabase/schema.sql`) + code `timeout` lisible dans `sync.js`. **L'utilisateur doit relancer `supabase/schema.sql` dans le SQL Editor** pour que ça agisse. Testé sur PostgreSQL 16 avec un rôle `anon` limité à 1 s et une copie de 8 Mo : passe.
**Confirmé par l'utilisateur à ~09:00 : après avoir relancé schema.sql, la synchro fonctionne (« c'est good »).** À faire à 09:10 : plus besoin de revalider la synchro ; réduire la taille de la copie (compresser avant chiffrement avec `CompressionStream`, versionner le format pour rester lisible par les anciens appareils ; ne pas synchroniser deux fois les images de thèmes) ; test unitaire de `errorText('timeout')`.

## Reprise
Lire ce fichier, lancer `npm test`, puis traiter la première case non cochée. Pousser après chaque case (branche `claude/sleepy-faraday-vuvrbi`).
