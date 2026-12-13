# Pipelines sur mesure par chapitre

Les consignes de chaque chapitre vivent dans `pipeline-data.js` (objet `CURATED`, clé = numéro du chapitre).
Un chapitre absent de `CURATED` garde le modèle générique (notions calculées depuis la base de QCM).

## Rédiger un chapitre
Source : le PDF `ChNN - Titre.pdf` du TutAnat 2026-2027 (pages = « x/N » en haut de chaque page du PDF du chapitre).

- `of` : nombre de pages du chapitre (N).
- `parts` : les grandes parties dans l'ordre du cours, avec leurs pages (`'3-8'`). Signaler le hors-programme dans le titre.
- `blank` : `what` = ce qu'il faut écrire de mémoire, concret et comptable ; `max` = nombre d'éléments à compter.
- `recall` : tableau de rappel adapté au type de chapitre :
  - muscles : Terminaison / Innervation / Action ;
  - ostéologie : Repères / Rapports / Piège ;
  - vaisseaux et nerfs : Origine / Trajet / Branches ou territoire ;
  - organes et systèmes : Situation ou limites / Contenu ou rôle / Piège.
  10 lignes au plus (les structures les plus tombées).
- `tut` : nombre de QCM de fin de chapitre du TutAnat (au-delà de 24, l'app coupe en deux séances).
- `traps` : pièges réellement tombés, chacun avec ce qui est faux ET ce qui est juste, et son numéro (`QCM 3C`), tirés de la correction du TutAnat et de l'encadré « notions récurrentes ».
- `mnemos` : les moyens mnémotechniques du TutAnat (ne pas en inventer).

`tests/pipeline.test.js` vérifie le format (pages dans le chapitre, chaque piège cite son QCM).
L'app répartit ensuite les étapes sur plusieurs jours pour ne jamais dépasser 90 min par jour.

## État
Les 26 chapitres ont un pipeline sur mesure.
- Rédigés à la main (`pipeline-data.js`) : Ch2, Ch10.
- Extraits du TutAnat par script (`pipeline-data-auto.js`) : tous les autres. Un piège n'est gardé que si la lettre de l'item est sur la ligne de correction et que l'item et la correction partagent au moins deux mots.
Pour affiner un chapitre, copier son entrée de `AUTO` dans `CURATED` et la réécrire (CURATED est prioritaire).

## QCM du TutAnat dans l'app (source « TutAnat »)

- Les QCM de fin de chapitre du TutAnat s'importent comme une base (Réglages → importer la base, format `qcm-base`). Chaque QCM a `src: 'tutanat'`, `exam: 'TutAnat ChNN'` et un `ref` affiché dans le détail (« TutAnat Ch16 · QCM 7 · p.xxx »).
- Ils n'entrent pas dans « QCM tombés », les notions prioritaires, l'étape Annales/Examens blancs, la séance du jour avant l'étape, ni la simulation de concours.
- Étape 5 du pipeline : si le chapitre a des QCM TutAnat, elle se lance dans l'app (20 QCM tirés, 90 s chacun, seuil 16/20) et la note revient seule dans le pipeline. Sinon, elle reste à saisir à la main.
- Le fichier de QCM n'est pas dans le dépôt (public) : le TutAnat est protégé (© Tutorats Santé Sorbonne Université).
- Carnet d'erreurs : « Télécharger le PDF » (pdf.js) crée un vrai fichier ; « Imprimer » garde `window.print()`, qui ne fait rien sur iPad en PWA installée.
