# QCM Trainer

Application web installable (PWA) pour s'entraîner aux QCM d'anatomie (UE5, LAS 1), sur iPad et PC. Elle fonctionne hors-ligne et ne dépend d'aucun serveur : toutes les données restent sur l'appareil.

> Ce dépôt contient **uniquement le code**. Les QCM, les annales et le contenu du TutAnat n'y figurent pas (ils appartiennent à leurs auteurs). La base de QCM s'importe depuis l'app.

## Fonctionnalités

- **Séance du jour** : QCM à revoir (répétition espacée) + nouveaux QCM. Le quota est calculé pour tout couvrir avant la date d'examen, et les révisions sont plafonnées à la veille de l'examen.
- **Entraînement ciblé** : filtres par bloc, chapitre du TutAnat, source (annales / examens blancs), QCM non vus, ou erreurs seulement.
- **Examen blanc** : 36 QCM en 45 min, répartis comme au concours. Le chrono reste juste si l'app est fermée, et l'examen peut être repris. Les questions laissées sans réponse comptent dans la note mais n'entrent pas dans le carnet d'erreurs.
- **Correction détaillée** : verdict par proposition (coché, oublié, coché à tort), justification quand elle existe, errata signalés.
- **Repère TutAnat** : chaque QCM indique son chapitre et ses pages. Une page exacte personnelle peut être ajoutée.
- **Carnet d'erreurs** : classé par chapitre, avec un filtre « sûr de moi » pour les erreurs commises avec certitude.
- **Sauvegarde** : export / import de la progression (JSON).
- **Apparence** (Réglages) : thème Auto / Sombre / Clair, 7 couleurs d'accent (glace par défaut, bleu, violet pastel, rose, vert, ambre, graphite), navigation Auto / Latérale / Horizontale, animations Auto / Complètes / Réduites. Ces choix sont propres à chaque appareil et ne font pas partie de la sauvegarde.
- **Clavier** : `⌘`/`Ctrl` + `K` palette de commandes, `?` aide, `⌘`/`Ctrl` + `1` à `5` pour changer d'écran (ou `G` puis `H T E C R`), `A` à `E` pour cocher, `1` `2` `3` pour la certitude, `↵` valider / suivant, `←` `→` en examen, `P` pour la page, `Échap` pour quitter.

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

- Stockage : IndexedDB, sur l'appareil. L'iPad et le PC **ne partagent rien** : utiliser Réglages → Exporter / Importer pour les synchroniser.
- Supprimer l'icône de l'écran d'accueil ou vider les données de Safari efface la progression : exporter régulièrement (l'app le rappelle après 7 jours).

## Structure du dépôt

| Fichier | Rôle |
|---|---|
| `index.html`, `style.css` | Interface |
| `app.js` | Écrans, navigation, réglages, clavier |
| `palette.js` | Palette de commandes et aide des raccourcis |
| `icons.js`, `motion.js`, `stats.js` | Icônes, animations, série de jours |
| `fonts/` | Police Inter (3 graisses, sous-ensemble latin) |
| `db.js` | Stockage IndexedDB |
| `scoring.js` | Barème |
| `scheduler.js` | Répétition espacée et plafond d'examen |
| `select.js` | Construction des séances et de l'examen |
| `validate.js` | Validation des imports |
| `sw.js`, `manifest.json`, icônes | Mode hors-ligne et installation |

## Mise à jour

1. Remplacer les fichiers modifiés sur GitHub (Add file → Upload files).
2. Ouvrir l'app, puis la fermer et la rouvrir : la nouvelle version est téléchargée en arrière-plan au premier lancement et affichée au suivant.
3. Seulement si des fichiers ont été ajoutés ou retirés : changer la version du cache dans `sw.js` (`qcm-trainer-v2` → `qcm-trainer-v3`, etc.).

La progression n'est pas touchée par une mise à jour.

## Limites connues

- Les chapitres du TutAnat sont estimés par mots-clés pour une partie des QCM (indiqué « chapitre estimé » dans l'app).
- Les examens blancs sans corrigé ne sont pas notés tant qu'ils ne sont pas corrigés.
- Testé sur un écran de la taille d'un iPad et en hors-ligne, mais pas sur appareil réel.
