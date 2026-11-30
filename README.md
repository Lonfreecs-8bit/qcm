# QCM Pro !

Application web installable (PWA) pour s'entraîner aux QCM d'anatomie (UE5, LAS 1), sur iPad et PC. Elle fonctionne hors-ligne et, par défaut, ne dépend d'aucun serveur : toutes les données restent sur l'appareil. Un **mode en ligne facultatif** (groupes, progression partagée, course d'examen blanc) peut être activé ensuite.

> Ce dépôt contient **uniquement le code**. Les QCM, les annales et le contenu du TutAnat n'y figurent pas (ils appartiennent à leurs auteurs). La base de QCM s'importe depuis l'app.

## Fonctionnalités

- **Séance du jour** : QCM à revoir (répétition espacée) + nouveaux QCM. Le quota est calculé pour tout couvrir avant la date d'examen, et les révisions sont plafonnées à la veille de l'examen.
- **Entraînement en 3 étapes** : (1) entraînements **recommandés** lancés en un toucher (erreurs « sûr de moi », chapitre le plus faible, bloc à découvrir, révision express) et « comme la dernière fois » ; (2) **bibliothèque** de blocs et de chapitres avec recherche (« genou », « 22 ») et sélection multiple, chaque carte montrant la progression et la médaille de maîtrise ; (3) options en pastilles (quels QCM, source, nombre).
- **Écrans sans défilement** (iPad et PC) : Accueil, Entraînement, question, examen et bilan tiennent dans l'écran ; le texte d'une question longue se resserre automatiquement, et seules certaines listes défilent dans leur carte. Sur téléphone, défilement normal.
- **Récompenses** : chaque réponse rapporte de l'XP (10 × la note, + 5 pour un QCM parfait), qui fait monter de niveau (avec un titre). 16 **badges** à débloquer (sans-faute, séries, examens, chapitre en or, courses…) et une **maîtrise par chapitre** Bronze / Argent / Or. Tout est recalculé à partir des réponses : rien de plus à sauvegarder. Onglet Stats → Récompenses.
- **Boutique de thèmes** (Stats → Boutique) : des **pièces** se gagnent en révisant (1 pièce pour 10 XP, primes de badges, de séries de 3, 7 et 30 jours, d'examens blancs et de maîtrise Bronze / Argent / Or des chapitres) et s'échangent contre des thèmes. **18 thèmes** : Classique (gratuit, avec ses 7 accents), **6 palettes** (Océan, Bloc opératoire, Papier, Nuit violette, Sakura, Café) et **11 thèmes animés** : Respiration, Aurore, Ciel barbe à papa, Prairie et Forêt au crépuscule (en pixel art), ECG (s'accélère pendant tes séries), Constellation (réagit au doigt), Abysses, et 3 **légendaires** qui demandent aussi un badge : **Pixel Doudou** (un petit cœur qui dort, cligne des yeux et saute de joie à chaque QCM parfait), **Anatomie vivante** et **Major** (boutons qui brillent, pluie d'or). Chaque thème a une version sombre et une version claire, et son contraste est vérifié automatiquement. **Aperçu de 15 s** avant d'acheter. **Éditeur de thèmes** (à débloquer) : fond, accent, animation d'un thème possédé, intensité, et **ton image en fond** (réduite automatiquement, option « pixeliser », flou), gardée sur l'appareil. Le fond est atténué et ralenti pendant une question ou un examen, et coupé en « Animations réduites ». Les pièces ne sont jamais stockées (elles se recalculent comme l'XP) : seul ce qui est acheté est enregistré, et le solde ne descend jamais sous 0. Les achats et les thèmes perso suivent la sauvegarde (fusion sans double débit, jamais effacés, même en « Remplacer »). Le thème actif reste propre à chaque appareil (Réglages → Apparence). Un champ **Code** (Réglages → Apparence) débloque tous les thèmes sur l'appareil où il est saisi, sans toucher aux pièces ; seule son empreinte SHA-256 figure dans le code.
- **Intro d'ouverture** (motion design, jouée à chaque lancement) : au choix dans Réglages → Ouverture. **Flip** (montage de tes QCM qui accélère, lettres A à E, impact du logo), **Pulse** (cœur 3D de particules qui bat, ECG, arrêt, choc, le mot « QCM » se forme en particules), **Concours** (chrono 45:00 géant, 36 cartes mélangées, éventail, tourbillon, A à E qui tombent), **Aléatoire** ou **Aucune**. Durée complète (~8 s) ou courte (~3 s). Écran **« Toucher pour majorer »** désactivable (le toucher lance l'intro avec le son dès le début). **Son hybride** désactivable : sans l'écran d'attente, l'intro démarre muette, un 1er toucher allume le son (il arrive pile sur l'impact), un 2e toucher passe l'intro. « Passer », `Échap` ou un toucher sautent à l'impact du logo, puis à l'accueil. Contenu personnel (tes chapitres, tes énoncés, ton J-X, ta série), couleur d'accent suivie, logo qui se pose dans la barre latérale. Tout est dessiné et synthétisé en direct (canvas, WebGL, WebAudio) : aucun fichier vidéo ou son, fonctionne hors-ligne. « Animations réduites » : simple fondu du logo. Bouton « Aperçu » dans Réglages et commande dans la palette.
- **Glisser entre les écrans** (tactile) : un glissement du doigt vers la gauche ou la droite passe à l'écran suivant ou précédent du menu. Sans effet pendant une question, depuis un champ ou un sélecteur, ou depuis le bord de l'écran (geste « retour » de Safari). Désactivable dans Réglages.
- **Bonne réponse satisfaisante** : éclats, petit son (réglable dans Réglages → Sons), « +15 XP » qui s'envole, bannière de niveau et de badge.
- **Examen blanc** : 36 QCM en 45 min, répartis comme au concours. Le chrono reste juste si l'app est fermée, et l'examen peut être repris. Les questions laissées sans réponse comptent dans la note mais n'entrent pas dans le carnet d'erreurs.
- **Correction détaillée** : verdict par proposition (coché, oublié, coché à tort), justification quand elle existe, errata signalés.
- **Repère TutAnat** : chaque QCM indique son chapitre et ses pages. Une page exacte personnelle peut être ajoutée.
- **Carnet d'erreurs** : classé par chapitre, avec un filtre « sûr de moi » pour les erreurs commises avec certitude.
- **Statistiques** (onglet Stats) : réponses, note moyenne, QCM parfaits, série et record, temps médian, erreurs « sûr mais faux », courbe d'activité (jour ou semaine), détail par bloc et par chapitre (toucher un chapitre lance un entraînement dessus), fiabilité de la certitude, répartition en répétition espacée, historique des examens blancs, QCM les plus difficiles, export CSV. Filtres par période et par mode.
- **Historique des sessions** (Stats → Historique) : toutes les séances, entraînements et examens, filtrables par statut et par mode. On peut rouvrir le bilan d'une session terminée, **reprendre** une session en pause, en supprimer une ou plusieurs (option : retirer aussi leurs réponses de la progression, la répétition espacée est alors recalculée).
- **Reprise automatique** : un entraînement est sauvegardé à chaque réponse. Fenêtre fermée ou app quittée = session en pause, proposée sur l'accueil. Un examen solo repris après fermeture récupère le temps restant (le temps passé hors de l'app n'est pas décompté) ; une course suit toujours l'horloge du serveur.
- **Sauvegarde complète** : l'export contient réponses, répétition espacée, notes de page, historique des sessions, corrections, achats de la boutique, thèmes perso (avec leur image dans l'export complet seulement) et (au choix) la base de QCM. L'import propose **Fusionner** (ajoute ce qui manque, sans rien supprimer : idéal iPad + PC, refaire une fusion ne duplique rien) ou **Remplacer**. Les anciennes sauvegardes restent lisibles.
- **Groupe (mode en ligne, facultatif)** : code de groupe, carte Groupe sur l'accueil (qui a révisé aujourd'hui, ta place de la semaine), **défi de la semaine** commun, classement (aujourd'hui, 7 jours, total, niveau), tableau chapitres × membres, détail par personne, **course rapide** (10 QCM, 10 min) et **course d'examen blanc** en direct. Voir « Mode en ligne » plus bas.
- **Apparence** (Réglages) : thème Auto / Sombre / Clair, 7 couleurs d'accent (glace par défaut, bleu, violet pastel, rose, vert, ambre, graphite), navigation Auto / Latérale / Horizontale, animations Auto / Complètes / Réduites, sons Activés / Désactivés. Ces choix sont propres à chaque appareil et ne font pas partie de la sauvegarde.
- **Clavier** : `⌘`/`Ctrl` + `K` palette de commandes, `?` aide, `⌘`/`Ctrl` + `1` à `7` pour changer d'écran (ou `G` puis `H T E C S G R`), `A` à `E` pour cocher, `1` `2` `3` pour la certitude, `↵` valider / suivant, `←` `→` en examen, `P` pour la page, `Échap` pour quitter.

## Barème

Une « faute » est une proposition mal cochée (cochée à tort ou oubliée).

| Fautes | Note |
|---|---|
| 0 | 1 |
| 1 | 0,5 |
| 2 | 0,2 |
| 3 ou plus | 0 |

## Installation

1. Ouvrir l'adresse du site dans **Safari** (iPad) ou **Chrome / Edge** (PC).
2. iPad : Partager → **Sur l'écran d'accueil**. PC : bouton **Installer** dans la barre d'adresse.
3. Dans l'app, appuyer sur **Choisir le fichier** et sélectionner `qcm-base.json`.

## Format de la base (`qcm-base.json`)

Le fichier est validé à l'import, avec des erreurs lisibles (QCM et champ fautifs).

```json
{
  "kind": "qcm-base",
  "schemaVersion": 1,
  "blocks": { "mi": "Membre inférieur" },
  "tut": { "chapters": [{ "n": 22, "name": "Genou", "p": [505, 522] }] },
  "items": [
    {
      "id": "ann2024-ue5-q01",
      "src": "annales",
      "exam": "Annales UE5 2024",
      "n": 1,
      "q": "Énoncé…",
      "p": { "A": "…", "B": "…", "C": "…", "D": "…", "E": "…" },
      "key": ["A", "C"],
      "blk": "mi",
      "tut": { "ch": 22, "name": "Genou", "p": [505, 522], "conf": "base" }
    }
  ]
}
```

- `key` : lettres exactes. S'il vaut `null`, le QCM est chargé mais non noté.
- `exam` (facultatif) : répartition de l'examen blanc par bloc, par exemple `"exam": { "mi": 8, "ms": 6, "sens": 4 }`. Sans ce champ, la répartition par défaut du code (36 QCM) s'applique.
- Les corrections peuvent s'ajouter plus tard depuis Réglages (JSON ou JSONL avec `id` et `bonnes_reponses_claude`). Un corrigé du Tutorat n'est jamais écrasé.
- Les QCM dont l'énoncé repose sur un schéma sont exclus de la notation.

## Données et sauvegarde

- Stockage : IndexedDB, sur l'appareil. L'iPad et le PC **ne partagent rien** : exporter d'un côté (Réglages), puis importer en « Fusionner » de l'autre.
- Supprimer l'icône de l'écran d'accueil ou vider les données de Safari efface la progression : exporter régulièrement (l'app le rappelle après 7 jours).

## Structure du dépôt

| Fichier | Rôle |
|---|---|
| `index.html`, `style.css` | Interface |
| `app.js` | Écrans, navigation, réglages, clavier |
| `train.js` | Écran Entraînement en étapes (recommandé, bibliothèque, options) |
| `recommend.js` | Entraînements recommandés |
| `gamify.js` | XP, niveaux, maîtrise par chapitre, badges |
| `themes.js` | Catalogue des thèmes, pièces, achats, fusion, contraste, thèmes perso, code |
| `bgfx.js` | Fonds animés (canvas, pixel art, scènes douces et détaillées) |
| `shop.js` | Boutique, aperçu, achat, éditeur de thèmes, thème actif, réglages |
| `fx.js` | Effets de récompense (éclats, son, « +XP ») |
| `palette.js` | Palette de commandes et aide des raccourcis |
| `icons.js`, `motion.js`, `stats.js` | Icônes, animations, série de jours |
| `analytics.js` | Calculs des statistiques, CSV, reconstruction de la répétition espacée |
| `history.js` | Écran Stats : vue d'ensemble et historique des sessions |
| `backup.js` | Fichier de sauvegarde, validation, plan d'import (fusion / remplacement) |
| `fonts/` | Police Inter (3 graisses, sous-ensemble latin) |
| `db.js` | Stockage IndexedDB |
| `scoring.js` | Barème |
| `scheduler.js` | Répétition espacée et plafond d'examen |
| `select.js` | Construction des séances et de l'examen |
| `validate.js` | Validation des imports |
| `sw.js`, `manifest.json`, icônes | Mode hors-ligne et installation |
| `tests/`, `package.json` | Tests des fonctions pures (`npm test`, Node 20+), inutiles pour utiliser l'app |

## Mise à jour

1. Remplacer les fichiers modifiés sur GitHub (Add file → Upload files).
2. Ouvrir l'app, puis la fermer et la rouvrir : la nouvelle version est téléchargée en arrière-plan au premier lancement et affichée au suivant.
3. À chaque mise à jour du code, changer la version du cache dans `sw.js` (actuellement `qcm-trainer-v9`) : le téléchargement des fichiers devient alors atomique (tout ou rien), donc jamais de mélange entre anciens et nouveaux fichiers si la connexion coupe en route.

La progression n'est pas touchée par une mise à jour.

## Limites connues

- Les chapitres du TutAnat sont estimés par mots-clés pour une partie des QCM (indiqué « chapitre estimé » dans l'app).
- Les examens blancs sans corrigé ne sont pas notés tant qu'ils ne sont pas corrigés.
- Testé sur un écran de la taille d'un iPad et en hors-ligne, mais pas sur appareil réel.


## Mode en ligne (facultatif)

Sans configuration, l'onglet **Groupe** explique comment l'activer et le reste de l'app ne change pas. Une fois activé, l'app reste **hors-ligne d'abord** : IndexedDB reste la source de vérité, tes réponses sont mises en file d'attente et partent dès que la connexion revient.

### Ce qui est envoyé

Pour chaque réponse : l'identifiant du QCM, la note, le bloc, le numéro de chapitre, le mode et la date. **Jamais le texte des QCM ni des annales.** Chaque membre choisit de partager « Tout » (notes par chapitre) ou « Activité » seulement (nombre de QCM et série).

### Mise en place (une seule fois, environ 10 minutes)

1. Créer un projet gratuit sur [supabase.com](https://supabase.com).
2. Ouvrir **SQL Editor**, coller le contenu de `supabase/schema.sql`, cliquer **Run** (le script peut être relancé sans risque).
3. Dans **Project Settings > API**, copier l'adresse du projet (*Project URL*) et la clé publique (*anon* ou *publishable*).
4. Les coller dans `config.js` (`url` et `key`), puis pousser le dépôt. Ne jamais y mettre la clé `service_role` ni `secret`.
5. Sur chaque appareil, ouvrir l'app, aller dans **Groupe**, puis créer un groupe (un seul membre) ou le rejoindre avec le code à 6 caractères (ou le lien d'invitation).

**Déjà installé avant la version 4 ?** Relancer une fois `supabase/schema.sql` dans le SQL Editor : il ajoute l'XP des membres (classement « Niveau ») et le décompte du défi de la semaine. Sans cette mise à jour, tout fonctionne, mais l'XP des autres membres s'affiche « — » et le défi compte les 7 derniers jours.

Pour que tout le monde voie les mêmes QCM dans une course, chacun doit avoir importé **le même `qcm-base.json`**.

### Course d'examen blanc

Un membre lance une course (**rapide** : 10 QCM en 10 minutes, répartis comme l'examen ; ou **examen blanc** complet), les autres la rejoignent depuis l'onglet Groupe ou l'accueil, puis l'organisateur démarre pour tous : compte à rebours de 10 s à l'horloge du serveur, mêmes QCM, même durée. Pendant l'épreuve, chacun voit la **progression** des autres (questions répondues) mais pas leurs notes. Les notes apparaissent une fois qu'on a fini soi-même. Si la connexion tombe en cours de route, l'épreuve continue et la note part à la reconnexion (jusqu'à 24 h après).

### Limites à connaître

- Pas de compte : chaque appareil a une clé personnelle (onglet Groupe, « Utiliser un autre appareil » pour relier le PC et l'iPad). Ne pas la partager.
- Le code du groupe est la seule barrière d'entrée : le partager seulement avec la promo.
- Les notes de course sont calculées par chaque appareil (le serveur ne connaît pas les corrigés) : prévu pour un usage entre amis.
- Les données sont rafraîchies par interrogation du serveur toutes les 3 secondes (course) ou 24 secondes (classement), sans connexion permanente, ce qui est plus fiable sur iPad.
