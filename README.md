# QCM Pro !

Application web installable (PWA) pour s'entraîner aux QCM d'anatomie (UE5, LAS 1), sur iPad et PC. Elle fonctionne hors-ligne et, par défaut, ne dépend d'aucun serveur : toutes les données restent sur l'appareil. Un **mode en ligne facultatif** (groupes, progression partagée, course d'examen blanc) peut être activé ensuite.

> Ce dépôt contient **uniquement le code**. Les QCM, les annales et le contenu du TutAnat n'y figurent pas (ils appartiennent à leurs auteurs). La base de QCM s'importe depuis l'app.

## Fonctionnalités

- **Séance du jour** : QCM à revoir (répétition espacée) + nouveaux QCM. Le quota est calculé pour tout couvrir avant la date d'examen, et les révisions sont plafonnées à la veille de l'examen.
- **Entraînement en 3 étapes** : (1) entraînements **recommandés** lancés en un toucher (erreurs « sûr de moi », chapitre le plus faible, bloc à découvrir, révision express) et « comme la dernière fois » ; (2) **bibliothèque** de blocs et de chapitres avec recherche (« genou », « 22 ») et sélection multiple, chaque carte montrant la progression et la médaille de maîtrise ; (3) options en pastilles (quels QCM, source, nombre).
- **Studio de thèmes** (Boutique → Créer un thème, avec l'éditeur débloqué) : un thème est un ensemble de **couches** (jusqu'à 6) au-dessus du fond : dégradés (animés), couleurs, images et GIF, **pixel art dessiné dans l'éditeur** (grille de 16×9 à 192×108, 16 couleurs au plus, jusqu'à 24 images animées, papier calque, symétrie, outils crayon, gomme, seau, ligne, rectangle, ovale, pipette, annuler/refaire), particules (étoiles, pluie, neige, pétales, lucioles, bulles, étincelles, braises) et effets (vagues, bruit, lignes de balayage, vignette, aurore). Chaque couche a sa transparence, sa vitesse, son flou, son mode de fusion, sa zone et peut **réagir** aux bonnes réponses, à la série, au doigt ou à l'humeur de Doudou. S'y ajoutent une **palette complète** (13 couleurs, sombre et clair, avec contrôle de lisibilité et correction automatique), les **formes** (coins, traits, ombres, effet verre) et les **polices**. Import d'une photo ou d'un **GIF animé** (décodé et réduit en pixel art), 5 modèles de départ, export et import d'un thème en fichier. Les thèmes sont des données validées strictement : jamais de code exécuté. Les animations passent par la boucle unique et respectent la cadence choisie.
- **Temps de jeu** : seul le temps **actif** compte (app au premier plan, un geste dans les 90 dernières secondes). Dans **Stats**, visible par toi seul : aujourd'hui, semaine (depuis lundi), mois (calendaire) et total, une courbe sur la période choisie, la moyenne par jour actif, le record et la répartition par mode. Les jours d'avant la mesure sont estimés d'après tes réponses (barres pâles). Le temps passe d'un appareil à l'autre par la synchro chiffrée et les sauvegardes, sans être compté deux fois. En mode en ligne, l'écran **Groupe** montre le temps de chacun (même découpage), et tu peux le masquer au groupe (Groupe → Mon temps de jeu).
- **Marché de thèmes du groupe** (Boutique → onglet Groupe, mode en ligne) : tu peux vendre tes thèmes aux membres de ton groupe. Le **prix est imposé** par le contenu (couches, pixel art, images, particules, performance) : 50 à 600 pièces, le détail s'affiche dans l'éditeur (onglet « Prix et vente »), un thème lourd vaut 15 % de moins. Tu touches la moitié du prix au plus (l'autre moitié est détruite : le marché ne crée jamais de pièces), dégressivement (50 % jusqu'à 150 pièces gagnées sur 7 jours, 25 % jusqu'à 300, puis rien), et seuls les 2 premiers achats d'un même acheteur en 30 jours rapportent. Garde-fous : acheteur « réel » (72 h dans le groupe, 150 réponses, 3 jours actifs sur 14), vendeur de 100 réponses, 5 thèmes et 1 publication par jour au plus, budget d'achat vérifié par le serveur (XP ÷ 10 + gains − achats), copies refusées, scènes de la boutique non vendables, thème visible 24 h après publication (ou validation d'un administrateur), signalement (2 membres masquent un thème), remboursement pendant 10 minutes, contrôle de lisibilité et de clignotement avant la vente. Les images et GIF vendus pèsent 800 Ko au plus.
- **Administration du groupe** (Groupe → Administration et aide) : le créateur du groupe **réclame l'administration** depuis son appareil (aucun code n'est nécessaire : seul le premier membre le peut) et peut nommer un **co-administrateur** par un code à usage unique de 7 jours. Les administrateurs peuvent exclure (clé bannie, pseudo libéré), renommer, créer un **code de récupération** pour un membre qui a perdu son appareil (utilisable après 24 h, la personne est prévenue et peut l'annuler), traiter les **demandes d'aide**, modérer les thèmes, lire le journal. Tout est inscrit dans un **journal lisible par la personne concernée**. Un administrateur ne peut ni lire les réponses ou les sauvegardes d'un membre (synchro chiffrée de bout en bout), ni agir « comme » lui. Chaque membre peut **changer sa clé** (si elle a été divulguée) et envoyer des demandes d'aide.
- **Animations fluides à 30, 60 ou 120 images par seconde** (Réglages → Animations) : une seule boucle d'animation pour toute l'app (fond animé, Doudou, son espace), qui détecte la fréquence de l'écran (120 Hz sur iPad Pro ProMotion), calcule les mouvements sur le temps réel (même vitesse à toutes les cadences), se met en pause quand l'app est cachée, baisse d'un cran si l'appareil saccade et remonte quand tout redevient fluide. Réglages : cadence (Auto, 120, 60, 30, Arrêt), style (Équilibré, Très animé, Sobre), comportement pendant les questions et examens (Sobre, Comme ailleurs, Aucune), transitions d'écran (glissé dans le sens du menu) et leur vitesse, micro-interactions (boutons qui s'enfoncent, listes en cascade), raideur des ressorts, intensité du fond animé, économie de batterie, adaptation automatique, compteur d'images à l'écran. « Animations réduites » reste prioritaire.
- **Doudou a une personnalité** : un cerveau (fonctions pures, testées) perçoit tes données (chapitre fragile, chapitre qui stagne ou qui décolle, erreurs « sûr de moi », absences, heure habituelle, série en danger, J-X, couverture de la base, coffres, boss prêts…), ressent 3 besoins (énergie, humeur, curiosité, qui baissent doucement sans jamais punir : au pire il s'endort) et 7 émotions, et choisit parmi plus de 250 phrases celle qui convient, avec un ton adapté (tendre après un échec, taquin après un record, sérieux près du concours, malicieux en balade). Ses bulles peuvent proposer une action à toucher (10 QCM sur ton chapitre fragile, revoir tes erreurs, sauver la série…) ; il propose moins ce que tu ignores et plus ce que tu suis, ne se répète pas, et note ses remarques dans « Ce que Doudou a remarqué ». 5 traits (régularité, audace, curiosité, persévérance, vitesse) évoluent sur 28 jours ; dès le stade 3, tu choisis sa **voie** parmi tes 3 traits dominants (Petit major, Chrono, Explorateur, Roc, Éclair) : un emblème s'affiche et son caractère s'en ressent. Réglages : bavardage (Bavard, Normal, Discret, Muet), où il parle (accueil, bilans, questions, ailleurs), messages cliquables.
- **Boutique en onglets et gros catalogue** (menu Boutique) : Vedette, Thèmes, Doudou, Profil, Effets, Collection (+ Groupe en ligne). Plus de **120 objets** en 5 raretés (commun, rare, épique, légendaire, mythique) et 12 séries (Kawaii, Néon, Hôpital, Cosmos…) : 34 thèmes dont une vingtaine animés (couches), 50 accessoires de Doudou (tête, yeux, cou, main, dos, aura animée, pelage), 13 cadres de photo animés, 15 titres, 9 effets de célébration, 6 packs de sons. **Boutique du jour** (6 objets à prix réduit, renouvelés à minuit), **objet de la semaine**, **collection par séries** (200 pièces de bonus par série complète). Tout s'obtient avec des pièces gagnées en révisant : jamais d'argent réel.
- **Gacha** (menu Gacha, `gacha.js`) : capsules à 100 pièces (900 les dix, au moins un rare). **Chances affichées** : commun 60 %, rare 28 %, épique 9 %, légendaire 2,5 %, mythique 0,5 %. **Garanties** : épique au plus tard au 10ᵉ tirage, légendaire au 60ᵉ (chances croissantes dès le 46ᵉ), mythique au 200ᵉ. Le résultat est fixé par l'identifiant du tirage (aucune relance possible). Un doublon donne des **éclats**, échangeables contre l'objet de son choix. Un **tirage gratuit par jour** après 10 QCM répondus. Bannière « objet de la semaine » (une chance sur deux de sortir à sa rareté). Les tirages sont rangés avec les coffres (synchro, sauvegarde).
- **Noël kawaii** (événement, `events.js`) : du 1ᵉʳ décembre au 6 janvier, trois missions simples (20 QCM, 20 cartes Vrai/Faux, une quête du jour) donnent chacune un objet (bonnet, écharpe sucre d'orge, flocons) puis, réunies, le thème animé en pixel art (village enneigé, sapin dont la guirlande s'allume à chaque bonne réponse, cadeaux, bonhomme de neige, Doudou en bonnet), un cadre, un titre, un effet et des sons. Les étapes se réclament toutes seules. Après la fin, on ne peut plus l'obtenir mais on le garde.
- **Guide et FAQ** (menu Guide, `guide.js`) : 7 pages, une cinquantaine de questions avec recherche tolérante (accents, fautes, synonymes), boutons qui amènent au bon endroit, lien direct vers chaque réponse (`#/guide/<question>`), bouton « ? » en haut de chaque écran, astuce du jour (masquable) et visites guidées rejouables. Les chiffres sont lus dans le code : la FAQ ne contredit pas l'app.
- **Éditeur de thèmes sans frictions** : palette **sombre et claire** propres à chaque thème (les palettes proposées d'après une image sont des paires calibrées dans les deux modes), aperçu forcé clair ou sombre, annuler / rétablir, brouillon enregistré tout seul, « Enregistrer » sans quitter, « Dupliquer », « Partir d'un thème que je possède », barre d'actions toujours visible.
- **Passe-droit ADMIN200** (Réglages → Avancé → Accès) : sur l'appareil, pièces et tirages illimités, tout le catalogue, limites de quantité levées (coffres par jour, réserve de gels). Les limites de **taille** des images et des GIF (fond perso, images de couches, GIF importés en pixel art, contrôles avant la vente) sautent aussi ; les limites de **format** (6 couches, types d'image acceptés) restent en place. Les thèmes achetés au marché ne sont jamais rognés à l'affichage. Côté serveur, les **administrateurs du groupe** n'ont plus la limite d'un thème par jour, ni celle des 5 en vente, ni le minimum de QCM pour vendre, ni les limites de taille et de poids d'un thème publié (relancer `supabase/schema.sql`). Seule l'empreinte SHA-256 des codes est dans le dépôt.
- **Menu et Réglages repensés** : le menu regroupe *Réviser* (Accueil, Entraîner, Examen, Carnet, Stats) et *Moi* (Récompenses, Boutique, Doudou, Profil, Groupe), puis Réglages ; sur téléphone et en portrait, 4 onglets et une feuille **Plus**. Raccourcis `⌘`/`Ctrl` + `1` à `9` et `0`, ou `G` puis `H T E C S M B D P G R`. Les **Réglages sont en onglets** (Général, Apparence, Animations, Lecture, Doudou, Focus, Sons et ouverture, Synchro et sauvegarde, Signalements, Avancé), avec une **recherche** (« police », « sons »…) qui fouille tous les onglets ; l'onglet ouvert se retient et figure dans l'adresse (`#/settings/doudou`).
- **Glisser Doudou et la mini-fenêtre Focus** au doigt, à l'Apple Pencil ou à la souris (clavier : `Alt` + flèches) : appui long ou glisser direct, aimantation aux bords (Doudou) ou aux coins (Focus), inertie avec rebonds ou gravité, position mémorisée globale ou par écran, jamais posés sur l'autre, bouton « Remettre à sa place ». Doudou peut rester **par-dessus tout**, être masqué pendant les questions ou les examens, faire des **promenades** autonomes, rire quand on le secoue. La mini-fenêtre Focus a 3 tailles, 4 niveaux de transparence, et se masque au choix pendant les questions ou les examens. Chaque comportement se règle (Réglages → Doudou, Focus).
- **Signalements** : un **drapeau** sur chaque QCM (question, correction, et en petit sur chaque carte des listes : Carnet, Mes QCM, recherche, bilans) pour signaler un énoncé faux, une correction fausse, une mauvaise page TutAnat, un doublon ou une typo, avec les propositions concernées, une note et un croquis au stylet ; le contexte (chapitre, ta réponse, la correction, l'écran) est joint tout seul. Filtre « Signalés » dans Mes QCM. Réglages → Signalements : formulaire de bug (type, gravité, étapes, capture ou croquis, informations techniques et 20 dernières erreurs JavaScript en option), liste avec statuts (à vérifier, confirmé, faux positif, corrigé) et **export JSON compact** (voir plus bas). Rien ne part en ligne ; les signalements suivent la sauvegarde et la synchro.
- **Coffres à récompense variable** : après une séance d'au moins 5 QCM (3 coffres par jour au plus), un coffre bronze, argent ou or tombe. Le contenu (pièces, gel de série, parfois un accessoire de Doudou) est tiré une fois pour toutes : pas de relance. Un bon travail donne un peu plus de chance, et une garantie assure un coffre argent au moins tous les 5 coffres et un or au moins tous les 16. Ouverture animée ; les coffres en attente se retrouvent dans Récompenses et sur l'accueil.
- **Série protégée** : des **gels de série** (offerts à 7, 14, 30, 60 et 100 jours de série, dans les coffres, ou achetés 150 pièces, 3 en réserve au plus) se consomment tout seuls quand tu manques 1 ou 2 jours après une série d'au moins 3 jours. Quand ta série se joue ce soir, l'accueil et le menu te le disent (« 1 QCM suffit »).
- **Boss de chapitre** (Entraîner, Récompenses, ⌘K) : 10 QCM du chapitre du plus simple au plus redoutable (3 phases), un boss à 7 points de vie, 3 cœurs. Un QCM parfait retire 1 PV, un QCM presque juste ½ ; un QCM raté coûte un cœur et revient une fois. Victoire : un coffre (or la première fois, argent ensuite) et la mention « vaincu » du chapitre. Un combat ne se reprend pas s'il est quitté.
- **Écrans sans défilement** (iPad et PC) : Accueil, Entraînement, question, examen et bilan tiennent dans l'écran ; le texte d'une question longue se resserre automatiquement, et seules certaines listes défilent dans leur carte. Sur téléphone, défilement normal.
- **Récompenses** : chaque réponse rapporte de l'XP (10 × la note, + 5 pour un QCM parfait), qui fait monter de niveau (avec un titre). 16 **badges** à débloquer (sans-faute, séries, examens, chapitre en or, courses…) et une **maîtrise par chapitre** Bronze / Argent / Or. Tout est recalculé à partir des réponses : rien de plus à sauvegarder. Onglet Stats → Récompenses.
- **Boutique de thèmes** (menu Boutique) : des **pièces** se gagnent en révisant (1 pièce pour 10 XP, primes de badges, de séries de 3, 7 et 30 jours, d'examens blancs et de maîtrise Bronze / Argent / Or des chapitres) et s'échangent contre des thèmes. **18 thèmes** : Classique (gratuit, avec ses 7 accents), **6 palettes** (Océan, Bloc opératoire, Papier, Nuit violette, Sakura, Café) et **11 thèmes animés** : Respiration, Aurore, Ciel barbe à papa, Prairie et Forêt au crépuscule (en pixel art), ECG (s'accélère pendant tes séries), Constellation (réagit au doigt), Abysses, et 3 **légendaires** qui demandent aussi un badge : **Pixel Doudou** (un petit cœur qui dort, cligne des yeux et saute de joie à chaque QCM parfait), **Anatomie vivante** et **Major** (boutons qui brillent, pluie d'or). Chaque thème a une version sombre et une version claire, et son contraste est vérifié automatiquement. **Aperçu de 15 s** avant d'acheter. **Éditeur de thèmes** (à débloquer) : fond, accent, animation d'un thème possédé, intensité, et **ton image en fond** (réduite automatiquement, option « pixeliser », flou), gardée sur l'appareil. Le fond est atténué et ralenti pendant une question ou un examen, et coupé en « Animations réduites ». Les pièces ne sont jamais stockées (elles se recalculent comme l'XP) : seul ce qui est acheté est enregistré, et le solde ne descend jamais sous 0. Les achats et les thèmes perso suivent la sauvegarde (fusion sans double débit, jamais effacés, même en « Remplacer »). Le thème actif reste propre à chaque appareil (Réglages → Apparence). Un champ **Code** (Réglages → Apparence) débloque tous les thèmes sur l'appareil où il est saisi, sans toucher aux pièces ; seule son empreinte SHA-256 figure dans le code.
- **Pendant la question** : **barrer** une proposition (appui long, clic droit ou `Maj` + lettre), **surligner** des mots (`H`), **brouillon** au stylet (`W`) : stylo sensible à la pression de l'Apple Pencil, surligneur, gomme, 3 couleurs, annuler ; effacé à la question suivante sauf s'il est « gardé » avec le QCM. Le doigt continue de cocher (option « dessiner au doigt » dans Réglages).
- **Lecture** (Réglages → Lecture) : 6 polices embarquées (Inter, Atkinson Hyperlegible, OpenDyslexic, Lexend, Literata, police du système), 5 tailles, 3 interlignes, pour les questions ou toute l'app.
- **Répétition espacée FSRS** : chaque QCM a une stabilité et une difficulté ; il revient quand ta probabilité de t'en souvenir tombe à la **rétention visée** (90 % par défaut, réglable). Ton historique est rejoué au premier lancement. Rétention estimée dans Stats.
- **Vrai / Faux éclair** (Entraîner) : chaque proposition devient une carte à glisser (à droite vrai, à gauche faux ; `V`/`F` ou flèches). 2 XP par bonne carte, sans toucher la répétition espacée.
- **Pièges récurrents** (Carnet → Pièges) : les propositions ratées au moins 2 fois (cochées à tort ou oubliées), jusqu'à 3 réussites de suite ; entraînement en Vrai/Faux ou en QCM complets.
- **Recherche plein texte** (Entraîner, `⌘K`) : dans tous les énoncés et propositions, accents ignorés, mots surlignés, filtres, entraînement sur les résultats.
- **QCM jumeaux** : après une erreur, 3 QCM sur la même notion, ajoutables à la fin de la séance.
- **Mes QCM** (Carnet) : favori, « à demander au tuteur », étiquettes et note perso sur chaque QCM ; filtres, export CSV, impression.
- **Simulation concours** (Examen) : grille de réponses façon feuille de concours, retour en arrière interdit au choix, chrono discret, plein écran, sans Doudou, fond animé ni son ; sorties de l'app comptées et temps par question au bilan.
- **Planning** (accueil) : chapitres du TutAnat répartis jusqu'au concours, 2 semaines de révision générale à la fin, recalé chaque jour (avance ou retard), jours de repos, chapitres « vus en cours » ou sautés ; la séance du jour pioche d'abord dans le chapitre prévu.
- **Prévision de note** (Stats) : 2 000 concours simulés à partir de tes résultats récents par bloc ; médiane et fourchette à 80 %.
- **Impression / PDF** du carnet d'erreurs et de « Mes QCM » (énoncé, bonne réponse, ta réponse, pages).
- **Détail des sessions** (accueil, historique) : origine, chapitres couverts, progression, note provisoire, temps passé et liste des questions.
- **Quêtes** : 3 par jour et 3 par semaine, avec des pièces à la clé (et un bonus si tout est fait).
- **Doudou** : un petit cœur compagnon (dessin original) qui grandit en 6 stades avec ton niveau, porte des accessoires achetés avec tes pièces, change d'humeur, parle et réagit à tes réponses. Son espace : menu Doudou. Réglages : partout, accueil et bilans, ou masqué ; jamais en examen.
- **Badges** : 37 badges dont 9 secrets, avec barre de progression ; une **vitrine** de 3 badges sur l'accueil et dans le groupe.
- **Mode focus** : minuteur travail / pause (25 / 5 par défaut, réglable), sans son d'ambiance, journal des sessions.
- **Pastille sur l'icône** : le nombre de QCM à revoir sur l'icône de l'app installée (Réglages ; iPadOS demande l'autorisation des notifications, aucune n'est envoyée).
- **Synchro iPad ↔ Mac chiffrée de bout en bout** (Réglages) : un code de 20 caractères, saisi sur chaque appareil (ou envoyé par lien), sert de clé ; le serveur ne voit qu'un identifiant anonyme et des données illisibles. Fusion automatique sans doublon (à l'ouverture, après tes réponses, toutes les 5 minutes), suppressions propagées. Le même code récupère tout sur un appareil neuf : base de QCM, progression, thèmes, réglages et groupe. La base de QCM part donc en ligne, chiffrée, dans sa propre copie, renvoyée seulement quand elle change.
- **Menu masquable** : bouton dans la barre latérale, glissement vers le bas sur le bandeau du bas, ou `⌘`/`Ctrl` + `\` ; un petit bouton (ou un glissement depuis le bord) le rappelle.
- **Accueil « Lanceur »** (Réglages → Apparence → Accueil) : une grille de grandes tuiles colorées aux icônes animées (Séance, Entraîner, Vrai/Faux, Examen, Carnet, Planning, Quêtes, Doudou, Groupe, Boutique, Stats, Focus, Recherche, Réglages).
- **Thème perso** : une **photo ou un GIF animé** en fond (4 Mo au plus, image fixe en « animations réduites ») et des **palettes assorties** proposées d'après les couleurs de l'image.
- **Profil** (Groupe → Mon profil) : photo (image, GIF, dessin ou ton Doudou), bannière (image, GIF ou dégradé), couleur, statut (texte + emoji, GIF ou dessin), éditeur de dessin intégré ; visible par ton groupe sous forme de cartes.
- **Chemin parcouru du groupe** : volets Jour, Semaine (7 jours), Mois (30 jours) et Tout, avec QCM, sans-faute, XP, cartes Vrai/Faux, jours actifs, chapitres couverts, courbe d'activité et classement de la période.
- **Ligue et duels** (Groupe) : ligue personnelle de la semaine (Bronze → Diamant selon ton XP), podium de la semaine passée ; duels asynchrones sur les mêmes 10 QCM (48 h pour jouer, scores révélés quand les deux ont fini).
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

## Export des signalements (`qcmpro-reports`, version 1)

Réglages → Signalements → Exporter produit un fichier JSON compact (ou `.json.gz`) : un en-tête commun, puis des enregistrements à clés courtes ; les croquis sont rangés à part dans `sk`.

```json
{ "kind": "qcmpro-reports", "v": 1, "at": "2026-12-01T10:00:00.000Z",
  "env": { "app": "8", "ua": "…", "vp": [1366, 1024], "dpr": 2, "lang": "fr-FR", "tz": "Europe/Paris", "route": "settings", "standalone": true, "store": "indexeddb", "items": 1536, "attempts": 4210, "fps": 120 },
  "n": 2,
  "r": [
    { "i": "rmx5…", "k": "q", "t": 1796167402431, "u": 1796167402431, "s": "o",
      "q": "T18", "w": ["correction"], "p": ["B"], "n": "la bonne réponse est B (TutAnat p. 12)",
      "c": { "scr": "q", "ch": 1, "b": "ms", "src": "annales", "y": ["A"], "ok": ["D"] }, "sk": "k1" },
    { "i": "rmx5…", "k": "b", "t": 1796167500000, "u": 1796167500000, "s": "o", "cat": "bug", "sev": "gênant",
      "d": "Le bouton Valider reste grisé", "st": "1. … 2. …", "env": { "…": "…" }, "e": [{ "t": 1, "o": "error", "m": "…", "w": "app.js:12" }] }
  ],
  "sk": { "k1": "data:image/png;base64,…" } }
```

`k` : `q` (QCM) ou `b` (bug) · `s` : `o` à vérifier, `c` confirmé, `f` faux positif, `x` corrigé · `w` motifs : `enonce`, `correction`, `page`, `doublon`, `typo`, `autre` · `p` propositions concernées · `c` contexte (`y` ta réponse, `ok` la correction, `ch` chapitre, `b` bloc, `scr` écran) · `e` erreurs JavaScript jointes. Par défaut seul l'identifiant du QCM figure dans l'export (option « Avec l'énoncé » : champ `qt`).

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
| `study.js` | Barrer, surligner, brouillon au stylet, notes du QCM |
| `fsrs.js` | Algorithme de répétition espacée FSRS |
| `learn.js`, `traps.js`, `search.js` | Vrai/Faux, pièges récurrents, recherche plein texte, QCM jumeaux, Mes QCM |
| `plan.js`, `predict.js`, `print.js` | Planning, prévision de note, impression |
| `quests.js`, `doudou.js`, `focus.js` | Quêtes, compagnon Doudou, mode focus |
| `drag.js` | Glisser-déposer des éléments flottants (doigt, stylet, souris) : cadrage, aimantation, inertie, ressort, position mémorisée |
| `reports.js` | Signalements (drapeau sur les QCM, bugs, journal d'erreurs), export JSON compact, fusion |
| `themev2.js`, `pixel.js`, `gifdec.js`, `layers.js`, `studio.js` | Studio de thèmes : format v2 (validation, prix imposé), pixel art, décodeur de GIF, rendu des couches, éditeur |
| `market.js`, `marketui.js`, `admin.js` | Marché de thèmes (règles, appels serveur, interface) et administration du groupe |
| `anim.js` | Moteur d'animation : boucle unique, cadence, détection de l'écran, adaptation, batterie, compteur d'images |
| `doudou-brain.js`, `doudou-lines.js` | Cerveau de Doudou (perception, besoins, émotions, traits, choix du message, mémoire) et sa banque de phrases |
| `loot.js` | Coffres à récompense variable, gels de série, moteur du boss de chapitre (fonctions pures) |
| `catalog.js`, `gacha.js`, `events.js` | Catalogue des objets (données pures), gacha (chances, garanties, éclats, boutique du jour), événements limités (Noël) |
| `shopx.js`, `gachaui.js` | Onglets du catalogue dans la boutique, écran du gacha (machine à capsules) |
| `guide.js`, `guideui.js` | Guide et FAQ (contenu, recherche, astuces) et écran du guide, visites guidées |
| `examguard.js` | Met en pause l'examen en cours quand un duel ou une course démarre, et le rend ensuite (fonctions pures) |
| `sync.js`, `duel.js` | Synchro chiffrée, ligue, duels, membres et chemin parcouru |
| `profile.js` | Profil : photo, bannière, statut, éditeur de dessin, cartes du groupe |
| `fx.js` | Effets de récompense (éclats, son, « +XP ») |
| `palette.js` | Palette de commandes et aide des raccourcis |
| `icons.js`, `motion.js`, `stats.js` | Icônes, animations, série de jours |
| `analytics.js` | Calculs des statistiques, CSV, reconstruction de la répétition espacée |
| `history.js` | Écran Stats : vue d'ensemble et historique des sessions |
| `backup.js` | Fichier de sauvegarde, validation, plan d'import (fusion / remplacement) |
| `fonts/` | Inter, Atkinson Hyperlegible, OpenDyslexic, Lexend et Literata (sous-ensemble latin, licence SIL OFL : voir `fonts/LICENSE-*.txt`) |
| `db.js` | Stockage IndexedDB |
| `scoring.js` | Barème |
| `scheduler.js` | Répétition espacée et plafond d'examen |
| `select.js` | Construction des séances et de l'examen |
| `validate.js` | Validation des imports |
| `sw.js`, `manifest.json`, icônes | Mode hors-ligne et installation |
| `tests/`, `package.json` | Tests des fonctions pures (`npm test`, Node 20+), inutiles pour utiliser l'app |

## Nouveautés de la v10

- **Couleurs** (Réglages, Apparence) : couleur des barres de progression, de la piste, du combo et des réponses (bonne, erreur, attention). Le bouton « Suggérer » propose 7 harmonies à partir du fond actuel, 24 préréglages sont fournis, et tu peux enregistrer jusqu'à 12 réglages à toi. Chaque couleur est recalculée sur le fond et la carte du moment : barre et piste restent lisibles (3:1 au moins), en clair comme en sombre, sur tous les thèmes. Les réglages suivent la synchro et la sauvegarde. Code : `suggest.js` (calcul), `colorui.js` (écran).
- **Éditeur de thèmes** : l'onglet Palette propose maintenant des suggestions automatiques (7 harmonies calculées d'après le fond, 24 modèles prêts à l'emploi, « Compléter les couleurs manquantes ») et trois couleurs de plus par thème et par mode : barre de progression, piste de la barre, combo. L'onglet Fond propose aussi les harmonies pour l'accent. Tout reste lisible dans les deux modes. Ces couleurs font partie du thème : elles voyagent avec lui (synchro, sauvegarde, marché). Pour **mettre en vente** un thème qui les utilise, relance `supabase/schema.sql` (le serveur doit connaître les nouvelles clés `bar`, `bt`, `cb`).
- **Gacha** : chaque objet révélé a un bouton « Équiper » (thème, accessoire du doudou, cadre, titre, effet, son) ; un second appui le retire.
- **Codes d'erreur** : chaque erreur technique a un code `E-…` avec un message et une piste de réparation (par exemple `E-SYN-57014` : le serveur a coupé la synchro). Réglages, Avancé : journal des 20 dernières erreurs (sans aucune donnée personnelle), bouton « Copier le rapport ». Code : `errors.js`.
- **Combos japonais** : à partir de 2 réponses parfaites de suite, une pastille avec une jauge vers le prochain palier (3, 5, 10, 20, 35, 50 : 良 優 秀 極 神 天), un tampon de kanji aux paliers et des sons synthétisés (koto, taiko, clochettes sur une gamme japonaise). Une erreur totale consomme d'abord la « garde » (une au plus, gagnée aux paliers) ; une réponse partielle laisse la chaîne telle quelle ; la fin d'une chaîne est annoncée sans blâme. Les éclats « fortune » sont décoratifs (aucun gain). Pas de combo à l'examen blanc. Réglages, Sons et ouverture, Combos. Code : `combo.js` (logique), `comboui.js` (affichage et sons).
- **Petits plus** : bandeau « Nouvelle version installée, Recharger » (plus besoin de rouvrir l'app deux fois) ; Réglages, Synchro : bouton « Tester la connexion » (temps de réponse et code d'erreur, rien n'est modifié) ; les combos prennent le pack de sons et l'effet équipés, Doudou réagit aux paliers, les cartes Vrai/Faux alimentent aussi la chaîne, le bilan de séance affiche la plus longue chaîne (et le record) ; l'échange d'éclats utilise la révélation avec le bouton Équiper ; l'aperçu de palette de l'éditeur montre la barre et le combo.
- **Synchro** : la copie en ligne affiche sa taille dans Réglages ; elle n'est plus envoyée au-delà de 15 Mo (code `E-SYN-BIG`).

### Serveur du groupe (v11) : à relancer une fois

**Exécute à nouveau `supabase/schema.sql`** dans le SQL Editor (relançable sans risque, l'ancienne version de l'app continue de marcher avec).

- **Plafonds** : 300 Mo pour toutes les copies de synchro, et des limites par connexion et par jour (nouvelles copies, groupes, entrées dans un groupe). Elles se règlent sans toucher au code, par exemple `update qcm_limits set sync_total = 400000000;`. L'adresse IP n'est jamais enregistrée, seulement une empreinte effacée après deux jours.
- **À vérifier juste après** : ajoute une réponse, synchronise, puis lance `select kind, left(who, 8), used from qcm_quota;`. Une ligne `bytes` avec une empreinte doit apparaître, et l'empreinte doit changer depuis un autre réseau (4G). Table vide : seuls les plafonds globaux protègent.
- **Exclusion** : exclure quelqu'un renouvelle le code du groupe, l'ancien lien d'invitation cesse de marcher. Les autres membres n'ont rien à faire. Le code se change aussi à la main dans Administration, Membres.

### Serveur du groupe (v10) : à relancer une fois

La synchro chiffrée pouvait échouer avec `57014 canceling statement due to statement timeout` : Supabase coupe par défaut les requêtes du rôle anonyme au bout de 3 secondes, trop court pour une copie de plusieurs Mo. **Exécute à nouveau `supabase/schema.sql`** dans le SQL Editor (le script peut être relancé sans risque) : les deux fonctions de synchro ont maintenant leur propre délai de 90 secondes.

## Mise à jour du serveur du groupe (v8 : temps de jeu)

Pour voir le temps de jeu des membres dans l'écran Groupe, **exécute à nouveau `supabase/schema.sql`** (SQL Editor, New query, coller, Run ; relançable sans risque). Il ajoute la table `qcm_playtime` (un total par membre, appareil et jour : aucun horaire, aucun détail de séance) et les fonctions `qcm_push_playtime` et `qcm_group_playtime`. Tant que ce n'est pas fait, le temps de jeu reste disponible dans tes Stats et l'écran Groupe ne l'affiche pas.

## Mise à jour du serveur du groupe (v9)

La v9 ajoute au serveur la **palette claire propre d'un thème** (clé `lt` : fond et accent du mode clair) et retire aux **administrateurs du groupe** les limites de quantité à la vente (un thème par jour, 5 en vente, minimum de QCM). Exécute à nouveau `supabase/schema.sql` comme pour la v7. Tant que le serveur n'est pas à jour, l'app retente la mise en vente sans la palette claire (le mode clair est alors calculé automatiquement).

## Mise à jour du serveur du groupe (v7)

Le marché de thèmes et l'administration demandent une mise à jour du serveur : **exécute à nouveau `supabase/schema.sql`** dans Supabase (SQL Editor, New query, coller, Run). Il peut être relancé sans risque. Tant que ce n'est pas fait, l'app fonctionne comme avant et l'écran Administration l'indique.

Les tests du SQL tournent sur une vraie base PostgreSQL (rôles `anon` et `authenticated` à créer en test), après avoir chargé le schéma : `QCM_PG=1 PGHOST=… PGDATABASE=… npm test`. Sans `QCM_PG`, ils sont ignorés.

## Mise à jour

1. Remplacer les fichiers modifiés sur GitHub (Add file → Upload files).
2. Ouvrir l'app, puis la fermer et la rouvrir : la nouvelle version est téléchargée en arrière-plan au premier lancement et affichée au suivant.
3. À chaque mise à jour du code, changer la version du cache dans `sw.js` (actuellement `qcm-trainer-v32`) : le téléchargement des fichiers devient alors atomique (tout ou rien), donc jamais de mélange entre anciens et nouveaux fichiers si la connexion coupe en route.

La progression n'est pas touchée par une mise à jour.

## Limites connues

- Les chapitres du TutAnat sont estimés par mots-clés pour une partie des QCM (indiqué « chapitre estimé » dans l'app).
- Les examens blancs sans corrigé ne sont pas notés tant qu'ils ne sont pas corrigés.
- Testé sur un écran de la taille d'un iPad et en hors-ligne, mais pas sur appareil réel.


## Mode en ligne (facultatif)

Sans configuration, l'onglet **Groupe** explique comment l'activer et le reste de l'app ne change pas. Une fois activé, l'app reste **hors-ligne d'abord** : IndexedDB reste la source de vérité, tes réponses sont mises en file d'attente et partent dès que la connexion revient.

### Ce qui est envoyé

Pour chaque réponse : l'identifiant du QCM, la note, le bloc, le numéro de chapitre, le mode et la date (et, à partir de la version 5, pour chaque carte Vrai/Faux : l'identifiant, la lettre et juste/faux ; les 3 badges de ta vitrine). **Jamais le texte des QCM ni des annales.** La synchro iPad ↔ Mac, elle, n'envoie que des données chiffrées sur l'appareil (base de QCM comprise). Chaque membre choisit de partager « Tout » (notes par chapitre) ou « Activité » seulement (nombre de QCM et série).

### Mise en place (une seule fois, environ 10 minutes)

1. Créer un projet gratuit sur [supabase.com](https://supabase.com).
2. Ouvrir **SQL Editor**, coller le contenu de `supabase/schema.sql`, cliquer **Run** (le script peut être relancé sans risque).
3. Dans **Project Settings > API**, copier l'adresse du projet (*Project URL*) et la clé publique (*anon* ou *publishable*).
4. Les coller dans `config.js` (`url` et `key`), puis pousser le dépôt. Ne jamais y mettre la clé `service_role` ni `secret`.
5. Sur chaque appareil, ouvrir l'app, aller dans **Groupe**, puis créer un groupe (un seul membre) ou le rejoindre avec le code à 6 caractères (ou le lien d'invitation).

**Mise à jour pour la version 6 (profils et chemin parcouru du groupe)** : relancer une fois `supabase/schema.sql`. Sans elle, les sections Membres et Chemin parcouru affichent « relance schema.sql ».

**Mise à jour pour la version 5 (synchro chiffrée, ligue, duels, vitrine, Vrai/Faux dans l'XP du groupe)** : relancer une fois `supabase/schema.sql` dans le SQL Editor (le script peut être relancé sans risque). Sans cette mise à jour, l'app fonctionne, mais la synchro, la ligue et les duels affichent « Mets à jour le serveur », et les cartes Vrai/Faux ne sont pas envoyées.

**Déjà installé avant la version 4 ?** Relancer une fois `supabase/schema.sql` dans le SQL Editor : il ajoute l'XP des membres (classement « Niveau ») et le décompte du défi de la semaine. Sans cette mise à jour, tout fonctionne, mais l'XP des autres membres s'affiche « — » et le défi compte les 7 derniers jours.

Pour que tout le monde voie les mêmes QCM dans une course, chacun doit avoir importé **le même `qcm-base.json`**.

### Course d'examen blanc

Un membre lance une course (**rapide** : 10 QCM en 10 minutes, répartis comme l'examen ; ou **examen blanc** complet), les autres la rejoignent depuis l'onglet Groupe ou l'accueil, puis l'organisateur démarre pour tous : compte à rebours de 10 s à l'horloge du serveur, mêmes QCM, même durée. Pendant l'épreuve, chacun voit la **progression** des autres (questions répondues) mais pas leurs notes. Les notes apparaissent une fois qu'on a fini soi-même. Si la connexion tombe en cours de route, l'épreuve continue et la note part à la reconnexion (jusqu'à 24 h après).

### Limites à connaître

- Pas de compte : chaque appareil a une clé personnelle (onglet Groupe, « Utiliser un autre appareil » pour relier le PC et l'iPad). Ne pas la partager.
- Le code du groupe est la seule barrière d'entrée : le partager seulement avec la promo.
- Les notes de course sont calculées par chaque appareil (le serveur ne connaît pas les corrigés) : prévu pour un usage entre amis.
- Les données sont rafraîchies par interrogation du serveur toutes les 3 secondes (course) ou 24 secondes (classement), sans connexion permanente, ce qui est plus fiable sur iPad.
