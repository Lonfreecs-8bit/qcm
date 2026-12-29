// Guide et FAQ : contenu (données pures, sans DOM), recherche tolérante, astuces. L'affichage est dans guideui.js.
// Les chiffres (prix, chances, plafonds, limites) sont LUS dans le code : la FAQ ne peut pas contredire l'app après un changement d'équilibrage.
import { CHEST_MIN, DAILY_CAP, BOSS, FREEZE_MAX_STOCK, FREEZE_PRICE, MILESTONES } from './loot.js';
import * as G from './gacha.js';
import { RARITY_NAME, SHARDS_GAIN, SHARDS_COST, ITEMS } from './catalog.js';
import { EVENTS } from './events.js';
import { RULES } from './market.js';
import { LIMITS } from './themev2.js';
import { BONUS } from './quests.js';
import { COINS } from './themes.js';
import { norm } from './search.js';

const nice = n => String(n).replace('.', ',');
const odds = Object.keys(RARITY_NAME).map(r => `${RARITY_NAME[r].toLowerCase()} ${nice(G.BASE_ODDS[r])} %`).join(', ');
const ev = EVENTS.noel, mil = MILESTONES.map(m => m[0]).join(', ');

// Page : { id, title, icon, blurb, items: [{ id, q, a, tags, act?: [{ label, go }], pop? }] }. Dans « a » : **gras**, retour à la ligne = nouveau paragraphe.
export const PAGES = [
  { id: 'start', title: 'Bien démarrer', icon: 'home', blurb: 'La séance du jour, la répétition espacée, ton premier examen blanc.', items: [
    { id: 'seance', pop: 1, q: 'Que contient la « Séance du jour » ?', tags: 'revoir quota nouveaux quotidien journee', act: [{ label: 'Lancer la séance', go: 'home' }],
      a: 'Deux choses mélangées : les QCM **à revoir** (ceux dont tu risques d\'avoir oublié la réponse) et des **nouveaux** QCM. Le nombre de nouveaux est calculé pour que tu aies tout vu avant la date d\'examen.\nTerminer la séance du jour suffit pour avancer au bon rythme : le reste est du bonus.' },
    { id: 'fsrs', q: 'Comment l\'app décide-t-elle quand un QCM revient ?', tags: 'repetition espacee fsrs memoire retention oubli algorithme',
      a: 'Avec la **répétition espacée FSRS** : chaque QCM a une stabilité et une difficulté. Il revient quand ta probabilité de t\'en souvenir tombe à la **rétention visée** (90 % par défaut, réglable dans Réglages).\nUne erreur ramène le QCM dès le lendemain ; un QCM réussi revient de plus en plus tard.' },
    { id: 'confiance', pop: 1, q: 'À quoi sert « sûr de moi » quand je réponds ?', tags: 'confiance certitude hesitation erreur sur',
      a: 'À repérer tes **fausses certitudes**. Une erreur faite en étant sûr de toi est la plus utile à revoir : l\'app la met en avant (Carnet → filtre « sûr de moi », entraînement recommandé).' },
    { id: 'exam', q: 'Comment fonctionne l\'examen blanc ?', tags: 'examen blanc simulation concours chrono 36 45', act: [{ label: 'Ouvrir Examen', go: 'exam' }],
      a: '**36 QCM en 45 minutes**, répartis par bloc comme au concours. Le chrono reste juste même si tu fermes l\'app, et l\'examen peut être repris.\nLa **simulation concours** ajoute une grille de réponses façon feuille de concours et interdit le retour en arrière si tu le souhaites.' },
    { id: 'carnet', q: 'Où retrouver mes erreurs ?', tags: 'carnet erreurs faute rater revoir', act: [{ label: 'Ouvrir le Carnet', go: 'errors' }],
      a: 'Dans le **Carnet** : tes erreurs classées par chapitre, avec un filtre « sûr de moi », tes QCM favoris, tes notes et les **pièges récurrents** (propositions ratées au moins 2 fois).' },
    { id: 'install', q: 'Comment installer l\'app sur iPad ou Mac ?', tags: 'installer ipad mac ordinateur ecran accueil pwa safari chrome hors ligne',
      a: 'Sur **iPad** : ouvre l\'adresse dans Safari, touche Partager puis « Sur l\'écran d\'accueil ». Sur **Mac ou PC** : dans Chrome ou Edge, l\'icône d\'installation de la barre d\'adresse.\nEnsuite l\'app marche **hors-ligne** : tes données restent sur l\'appareil.' },
    { id: 'shortcuts', q: 'Quels sont les raccourcis utiles ?', tags: 'clavier raccourci palette commande touche',
      a: '**⌘/Ctrl + K** ouvre la palette : elle lance n\'importe quelle action (« gacha », « thème », « focus »…). **?** affiche la liste des raccourcis. **⌘/Ctrl + 1 à 7** change d\'écran. Pendant une question : **A à E** pour cocher, **Entrée** pour valider.' },
  ] },
  { id: 'revise', title: 'Réviser efficacement', icon: 'train', blurb: 'Planning, quêtes, séries, boss, Vrai/Faux, statistiques.', items: [
    { id: 'pipe', q: 'Comment marche le Pipeline ?', tags: 'pipeline etapes methode chapitre seuil j0 j+2 j+7 rappel anki', act: [{ label: 'Ouvrir le pipeline', go: 'pipe' }],
      a: 'Chaque chapitre devient une suite d\'étapes fermées : carte blanche, lecture ciblée unique, rappel actif, Anki, QCM du TutAnat à J0, puis annales à **J+2** et examens blancs ciblés à **J+7**. Chaque étape a sa durée, ses pages et un seuil de **80 %** : en dessous, tu la refais. Les scores des étapes QCM s\'enregistrent seuls. Les QCM réservés à ces étapes ne sortent pas dans la séance du jour avant leur date.' },
    { id: 'plan', q: 'À quoi sert le Planning ?', tags: 'planning calendrier concours chapitres jour retard', act: [{ label: 'Voir le planning', go: 'plan' }],
      a: 'Il répartit les chapitres du TutAnat jour par jour jusqu\'au concours, avec **2 semaines de révision générale** à la fin. Il se recale chaque jour si tu avances ou si tu prends du retard. Tu peux poser des jours de repos ou marquer un chapitre « vu en cours ».' },
    { id: 'quetes', q: 'Comment marchent les quêtes ?', tags: 'quete mission jour semaine bonus pieces', act: [{ label: 'Voir les quêtes', go: 'rewards' }],
      a: `**3 quêtes par jour** et **3 par semaine**, avec des pièces à la clé. Si tu fais toutes celles du jour tu gagnes un bonus de **${BONUS.d} pièces**, et **${BONUS.w}** pour toute la semaine.\nElles se calculent sur ce que tu fais déjà : rien à lancer.` },
    { id: 'serie', pop: 1, q: 'Qu\'est-ce que la série, et les gels de série ?', tags: 'serie streak gel glace protege jours consecutifs',
      a: `La **série** compte tes jours de révision consécutifs. Un **gel de série** la protège : il se consomme tout seul si tu manques 1 ou 2 jours après une série d'au moins 3 jours.\nTu en reçois à ${mil} jours de série et dans certains coffres, ou tu en achètes à **${FREEZE_PRICE} pièces** (${FREEZE_MAX_STOCK} en réserve au plus). L'accueil te prévient quand ta série se joue le soir même.` },
    { id: 'boss', q: 'C\'est quoi un boss de chapitre ?', tags: 'boss combat chapitre pv coeurs defi', act: [{ label: 'Affronter un boss', go: 'boss' }],
      a: `**${BOSS.n} QCM** du chapitre, du plus simple au plus redoutable, face à un boss de **${BOSS.hp} points de vie** avec **${BOSS.hearts} cœurs**. Un QCM parfait retire 1 PV, un QCM presque juste ½ ; un QCM raté coûte un cœur et revient une fois.\nLa première victoire de chaque chapitre donne un coffre or.` },
    { id: 'vf', q: 'Comment marche le Vrai/Faux éclair ?', tags: 'vrai faux cartes glisser rapide', act: [{ label: 'Jouer', go: 'tf' }],
      a: 'Chaque proposition devient une **carte** : glisse à droite pour « vrai », à gauche pour « faux » (ou touches **V** et **F**). Une bonne carte donne 2 XP et ne touche pas ta répétition espacée : c\'est un échauffement.' },
    { id: 'focus', q: 'À quoi sert le mode Focus ?', tags: 'focus pomodoro minuteur pause travail concentration', act: [{ label: 'Lancer un Focus', go: 'home' }],
      a: 'Un minuteur **travail / pause** (25 / 5 minutes par défaut, réglable) dans une mini-fenêtre que tu peux glisser où tu veux. Il garde un journal de tes sessions, et certaines quêtes les comptent.' },
    { id: 'stats', q: 'Que montrent les statistiques et la prévision de note ?', tags: 'stats statistiques prevision note courbe median fourchette', act: [{ label: 'Ouvrir Stats', go: 'stats' }],
      a: 'Réponses, note moyenne, QCM parfaits, série, temps médian, erreurs « sûr mais faux », courbe d\'activité et maîtrise par chapitre (Bronze, Argent, Or).\nLa **prévision de note** simule 2 000 concours à partir de tes résultats récents par bloc : tu vois la médiane et une fourchette à 80 %.' },
    { id: 'question', q: 'Que puis-je faire pendant une question ?', tags: 'barrer surligner brouillon stylet pencil proposition drapeau signaler',
      a: '**Barrer** une proposition (appui long, clic droit ou Maj + lettre), **surligner** des mots (**H**), prendre un **brouillon** au stylet (**W**). Un **drapeau** sur chaque QCM permet de signaler un énoncé ou une correction faux.' },
  ] },
  { id: 'rewards', title: 'Récompenses et économie', icon: 'coin', blurb: 'Pièces, coffres, gacha, éclats, collection, événements.', items: [
    { id: 'pieces', pop: 1, q: 'D\'où viennent mes pièces ?', tags: 'pieces argent monnaie gagner xp gains', act: [{ label: 'Ouvrir la boutique', go: 'shop' }],
      a: `Uniquement de ton travail : **1 pièce pour ${COINS.perXp} XP**, plus des primes de badges, de séries de jours, d'examens blancs, de maîtrise des chapitres, de quêtes et de coffres. Rien ne s'achète avec de l'argent réel.\nLe solde se recalcule à partir de ta progression et ne descend jamais sous 0.` },
    { id: 'coffres', q: 'Quand est-ce que je reçois un coffre ?', tags: 'coffre bronze argent or recompense variable', act: [{ label: 'Voir mes coffres', go: 'rewards' }],
      a: `Après une séance d'au moins **${CHEST_MIN} QCM**, dans la limite de **${DAILY_CAP} coffres par jour**. Le contenu (pièces, parfois un gel, parfois un accessoire) est fixé d'avance : pas de relance. Une garantie évite la malchance : un argent au moins tous les 5 coffres, un or au moins tous les 16.` },
    { id: 'gacha', pop: 1, q: 'Comment marche le gacha ?', tags: 'gacha capsule tirage loot chance', act: [{ label: 'Ouvrir le gacha', go: 'gacha' }],
      a: `Une capsule coûte **${G.COST[1]} pièces**, dix coûtent **${G.COST[10]}**. Chances annoncées : ${odds}.\nLe résultat est fixé par l'identifiant du tirage : fermer l'app avant la révélation ne permet jamais de « relancer ». Les pièces dépensées ne viennent que de tes révisions.` },
    { id: 'pity', q: 'Y a-t-il des garanties au gacha ?', tags: 'garantie pity malchance epique legendaire mythique',
      a: `Oui. Un **épique** au plus tard au ${G.PITY.epic}ᵉ tirage, un **légendaire** au plus tard au ${G.PITY.legend}ᵉ (les chances montent dès le ${G.PITY.soft + 1}ᵉ), un **mythique** au ${G.PITY.mythic}ᵉ. Une dizaine de tirages donne au moins un rare. Tes compteurs s'affichent sur l'écran du gacha.` },
    { id: 'free', q: 'Comment avoir le tirage gratuit du jour ?', tags: 'gratuit quotidien tirage jour offert', act: [{ label: 'Ouvrir le gacha', go: 'gacha' }],
      a: `Réponds à **${G.FREE_MIN_ANSWERS} QCM** dans la journée : un tirage gratuit s'ouvre, une fois par jour. Il compte pour les garanties comme les autres.` },
    { id: 'eclats', q: 'Que deviennent les doublons ? Les éclats ?', tags: 'doublon eclat echanger duplicata',
      a: `Un doublon n'est jamais perdu : il donne des **éclats** (${Object.keys(SHARDS_GAIN).map(r => `${RARITY_NAME[r].toLowerCase()} ${SHARDS_GAIN[r]}`).join(', ')}). Tu les échanges contre l'objet de ton choix (${Object.keys(SHARDS_COST).map(r => `${RARITY_NAME[r].toLowerCase()} ${SHARDS_COST[r]}`).join(', ')}), sauf les objets d'événement.` },
    { id: 'deal', q: 'Qu\'est-ce que la « boutique du jour » ?', tags: 'promotion remise solde jour boutique vedette', act: [{ label: 'Voir la vedette', go: 'shop' }],
      a: `${G.DEAL.n} objets en **promotion** (20 à 30 % de moins), les mêmes pour tout le monde, renouvelés à minuit. La bannière « objet de la semaine » du gacha met aussi un objet en avant.` },
    { id: 'collection', q: 'À quoi sert la collection ?', tags: 'collection serie album bonus complet',
      a: `Chaque objet appartient à une **série** (Kawaii, Néon, Hôpital, Cosmos…). L'onglet Collection montre ton avancement. Une série complète rapporte **200 pièces** de bonus, une fois pour toutes. Le catalogue compte ${ITEMS.length} objets.` },
    { id: 'noel', pop: 1, q: 'Comment débloquer le thème Noël kawaii ?', tags: 'noel kawaii evenement limite quete theme christmas',
      a: `C'est une quête simple, ouverte du **1ᵉʳ décembre au 6 janvier** : ${ev.steps.map(s => s.title.toLowerCase()).join(', ')}. Chaque étape te donne un objet de Noël tout de suite, et les trois réunies débloquent le thème animé, un cadre, un titre, un effet et des sons.\nÇa compte depuis le 1ᵉʳ décembre : tu es peut-être déjà en avance. Après la fin, on ne peut plus l'obtenir, mais ceux qui l'ont le gardent.` , act: [{ label: 'Voir la quête', go: 'shop' }] },
    { id: 'badges', q: 'Les badges, les niveaux, l\'XP ?', tags: 'badge niveau xp titre secret vitrine',
      a: 'Chaque réponse rapporte de l\'**XP** (10 × la note, + 5 pour un QCM parfait). L\'XP fait monter ton **niveau**. Les **badges** (dont des secrets) récompensent des exploits : sans-faute, séries, examens, chapitre en or… Trois d\'entre eux peuvent aller dans ta vitrine.' },
  ] },
  { id: 'custom', title: 'Personnaliser', icon: 'palette', blurb: 'Thèmes, Studio, Doudou, profil, effets.', items: [
    { id: 'themes', q: 'Comment changer de thème ?', tags: 'theme apparence couleur fond changer clair sombre', act: [{ label: 'Voir les thèmes', go: 'shop' }],
      a: 'Boutique → onglet **Thèmes** : touche l\'œil pour un **aperçu de 15 secondes**, puis achète. Tes thèmes débloqués se choisissent aussi dans Réglages → Apparence. Chaque thème a une version **sombre** et une version **claire** : elles suivent ton réglage (Auto, Sombre ou Clair).' },
    { id: 'studio', pop: 1, q: 'Comment créer mon propre thème ?', tags: 'studio editeur creer theme perso couches pixel art', act: [{ label: 'Ouvrir la boutique', go: 'shop' }],
      a: `Débloque l'**Éditeur de thèmes**, puis « Créer un thème ». Onglets : Fond, Palette, Style, Couches, Pixel art, Prix et vente.\nUn thème peut avoir jusqu'à **${LIMITS.layers} couches** (dégradés, images ou GIF, pixel art de ${LIMITS.minGrid}×9 à ${LIMITS.maxW}×${LIMITS.maxH} avec ${LIMITS.pal} couleurs, particules, effets). Tout se voit en direct sur l'app entière.` },
    { id: 'palette2', q: 'Pourquoi ma palette est-elle différente en mode clair et sombre ?', tags: 'palette clair sombre image suggestion couleurs mode eclairage',
      a: 'Quand tu ajoutes une image de fond, l\'éditeur propose des **palettes assorties avec une version sombre ET une version claire**, calibrées toutes les deux : tu peux changer de mode sans perdre un thème bien réglé. Dans l\'onglet Fond, bascule « Sombre / Clair » pour retoucher chaque mode séparément ; « Clair calculé » revient au calcul automatique.' },
    { id: 'lisible', q: 'Que veut dire « l\'accent a été ajusté » ?', tags: 'lisibilite contraste accent ajuste illisible',
      a: 'L\'app garantit que le texte reste lisible (contraste suffisant). Si ta couleur d\'accent ne le permet pas, elle est légèrement éclaircie ou assombrie, et l\'app te prévient. L\'onglet Palette liste les paires à problème et propose « Corriger automatiquement ».' },
    { id: 'gif', q: 'Puis-je mettre ma photo ou un GIF en fond ?', tags: 'image photo gif fond personnalise poids mo',
      a: 'Oui : une photo ou un **GIF animé de 4 Mo au plus**. Les photos sont réduites automatiquement ; un GIF garde son animation, et une image fixe le remplace quand tu actives « animations réduites ». L\'image reste sur tes appareils (sauvegarde complète, synchro chiffrée).' },
    { id: 'doudou', q: 'Que fait Doudou ?', tags: 'doudou compagnon coeur accessoire humeur grandit', act: [{ label: 'Voir Doudou', go: 'doudou' }],
      a: 'Un petit cœur compagnon qui **grandit en 6 stades** avec ton niveau, change d\'humeur selon tes révisions, parle et réagit à tes réponses. Tu l\'habilles d\'accessoires (tête, yeux, cou, main, dos), d\'une aura animée et d\'un pelage. Réglages : partout, accueil et bilans, ou masqué. Par défaut il reste caché pendant un examen blanc (réglable), et toujours pendant une simulation concours.' },
    { id: 'drag', q: 'Je peux déplacer Doudou et le Focus ?', tags: 'glisser deplacer doudou focus position aimant',
      a: 'Oui : appui long (ou glisser direct selon le réglage) puis déplace-le au doigt, à l\'Apple Pencil ou à la souris. Il s\'aimante aux bords, rebondit avec de l\'inertie et mémorise sa position.' },
    { id: 'profil', q: 'Comment personnaliser mon profil ?', tags: 'profil photo banniere statut cadre titre pseudo', act: [{ label: 'Ouvrir mon profil', go: 'profile' }],
      a: 'Photo (image, GIF, dessin ou ton Doudou), bannière, couleur et statut. Les **cadres** et **titres** de la boutique (onglet Profil) s\'affichent autour de ta photo et sous ton nom, et ton groupe les voit.' },
    { id: 'effets', q: 'Les effets et les sons, c\'est quoi ?', tags: 'effet celebration confettis son pack bruit', act: [{ label: 'Voir les effets', go: 'shop' }],
      a: 'Boutique → onglet **Effets** : la forme des éclats à chaque bonne réponse (confettis, cœurs, sakura…) et le style des sons (8 bits, boîte à musique…). Touche l\'icône pour **essayer avant d\'acheter**. Les sons se coupent dans Réglages → Sons.' },
    { id: 'anim', q: 'L\'app est saccadée ou chauffe : que faire ?', tags: 'animation fluide fps lent batterie saccade performance reduit',
      a: 'Réglages → **Animations** : cadence Auto, 120, 60, 30 ou Arrêt, adaptation automatique si ça saccade, économie de batterie. « Animations réduites » remplace les fonds animés par une image fixe. Dans l\'éditeur, l\'onglet Prix indique le coût de performance de ton thème.' },
  ] },
  { id: 'group', title: 'Le groupe', icon: 'group', blurb: 'Rejoindre, classement, courses, marché de thèmes, administration.', items: [
    { id: 'rejoindre', q: 'Comment rejoindre un groupe ?', tags: 'groupe rejoindre code en ligne inviter', act: [{ label: 'Ouvrir Groupe', go: 'group' }],
      a: 'Le mode en ligne est **facultatif**. Dans Groupe, entre le code de ton groupe. Ce qui est partagé : ta progression, ton profil, et rien d\'autre ; tes données de révision restent sur ton appareil.' },
    { id: 'classement', q: 'Comment marchent le classement et la ligue ?', tags: 'classement ligue bronze diamant xp semaine duel course',
      a: 'Une **ligue** personnelle par semaine (Bronze → Diamant selon ton XP) et un podium de la semaine passée. Tu peux aussi défier un membre en **duel** (mêmes 10 questions, en différé) ou lancer une **course d\'examen blanc**.' },
    { id: 'marche', pop: 1, q: 'Comment vendre un thème au groupe ?', tags: 'marche vendre theme publier prix groupe vente', act: [{ label: 'Ouvrir la boutique', go: 'shop' }],
      a: `Boutique → onglet **Groupe**, ou « Prix et vente » dans l'éditeur. Il faut avoir répondu à **${RULES.sellerAnswers} QCM**. Le **prix est imposé** par le contenu du thème (${RULES.minPrice} à ${RULES.maxPrice} pièces). Un thème passe en vente après **${RULES.delayHours} h** de vérification, et tu peux en avoir **${RULES.maxItems}** en vente au plus.` },
    { id: 'unparjour', q: 'Pourquoi « un seul thème par jour » ?', tags: 'limite jour vente un seul rate limite publier',
      a: `Pour éviter le spam : le serveur n'accepte qu'**un nouveau thème par jour et par membre**. C'est vérifié côté serveur, pas dans l'app. Les administrateurs du groupe n'ont pas cette limite pour pouvoir créer du contenu pour le groupe.` },
    { id: 'achat', q: 'Puis-je me faire rembourser un thème acheté ?', tags: 'rembourser remboursement achat marche annuler',
      a: `Oui, dans les **${Math.round(RULES.refundMs / 60000)} minutes** qui suivent l'achat, depuis la fiche du thème. Le vendeur ne garde alors rien.` },
    { id: 'gains', q: 'Combien gagne le vendeur ?', tags: 'gain vendeur part plafond pieces vente',
      a: `Le vendeur reçoit **${Math.round(RULES.share * 100)} %** du prix, avec un plafond de **${RULES.cap} pièces par semaine** (${RULES.tier1} au taux plein, puis une part réduite). Ces gains s'ajoutent à ton solde de pièces.` },
    { id: 'admin', q: 'C\'est quoi l\'administration du groupe ?', tags: 'admin administrateur moderation exclure coadmin journal',
      a: 'Le créateur du groupe **réclame l\'administration** depuis son appareil et peut nommer un co-administrateur par un code à usage unique de 7 jours. Les administrateurs voient les demandes d\'aide, examinent les thèmes, et peuvent exclure un membre ; chaque action est inscrite au journal.' },
  ] },
  { id: 'data', title: 'Données et appareils', icon: 'sync', blurb: 'Synchro, sauvegarde, import de QCM, signalements, dépannage.', items: [
    { id: 'sync', pop: 1, q: 'Comment relier mon iPad et mon Mac ?', tags: 'synchro synchroniser appareil ipad mac code chiffre lien', act: [{ label: 'Ouvrir la synchro', go: 'settings/donnees' }],
      a: 'Réglages → **Synchro et sauvegarde** : un code de 20 caractères, saisi sur chaque appareil (ou envoyé par lien), sert de **clé de chiffrement** : le serveur ne voit que des données chiffrées. Un appareil neuf récupère **tout** avec ce code : base de QCM, progression, thèmes, réglages et groupe.' },
    { id: 'perdu', q: 'J\'ai perdu mes thèmes ou mes achats', tags: 'perdu disparu achat theme recuperer sauvegarde restaurer',
      a: 'Tes achats et thèmes sont dans la **sauvegarde** et la **synchro**. Sur un nouvel appareil : relie-le avec ton code de synchro, ou importe ta sauvegarde (Réglages → Synchro et sauvegarde → Importer). Les thèmes achetés au marché du groupe se récupèrent aussi en ouvrant l\'onglet Groupe de la boutique.' },
    { id: 'backup', q: 'Comment faire une sauvegarde ?', tags: 'sauvegarde exporter importer json fichier', act: [{ label: 'Sauvegarde', go: 'settings/donnees' }],
      a: 'Réglages → Synchro et sauvegarde → **Exporter** : un fichier contient réponses, répétition espacée, sessions, achats, thèmes perso, tirages, coffres et réglages. **Importer** fusionne sans rien écraser. Fais-en une de temps en temps.' },
    { id: 'base', q: 'Comment ajouter ou corriger des QCM ?', tags: 'import base qcm json corriger correction ajouter',
      a: 'Réglages → Synchro et sauvegarde → **Importer une base de QCM** (fichier JSON). Les corrections s\'ajoutent plus tard (JSON ou JSONL). Un corrigé du Tutorat n\'est jamais écrasé. Les QCM dont l\'énoncé repose sur un schéma ne sont pas notés.' },
    { id: 'signal', q: 'Comment signaler une erreur dans un QCM ou un bug ?', tags: 'signaler bug erreur drapeau faute correction probleme', act: [{ label: 'Signaler', go: 'settings/signal' }],
      a: 'Touche le **drapeau** sur le QCM (énoncé faux, correction fausse, mauvaise page, doublon, typo). Pour un bug de l\'app : Réglages → **Signalements**. Un export compact te permet d\'envoyer tes signalements d\'un coup.' },
    { id: 'horsligne', q: 'Est-ce que ça marche sans internet ?', tags: 'hors ligne internet connexion reseau wifi',
      a: 'Oui, **tout** marche hors-ligne, sauf ce qui est par nature en ligne : groupe, marché, course d\'examen et synchro. Le tirage du gacha et la boutique fonctionnent sans connexion.' },
    { id: 'code', q: 'À quoi sert « Entrer un code » ?', tags: 'code debloquer reglages avance acces',
      a: 'Réglages → Avancé → Accès : un code personnel peut donner un accès particulier sur cet appareil (et sur un appareil neuf relié avec ton code de synchro). Il ne change ni tes pièces ni tes achats enregistrés.' },
  ] },
  { id: 'keys', title: 'Raccourcis et gestes', icon: 'keyboard', blurb: 'Clavier, palette de commandes, tactile, Apple Pencil.', items: [
    { id: 'k-palette', q: 'La palette de commandes', tags: 'palette commandes cmd k ctrl recherche action',
      a: '**⌘/Ctrl + K** : tape quelques lettres et lance l\'action (« séance », « gacha », « thème », « focus », « sauvegarde »…). C\'est le chemin le plus rapide pour tout.' },
    { id: 'k-nav', q: 'Changer d\'écran au clavier', tags: 'clavier ecran navigation raccourci',
      a: '**⌘/Ctrl + 1 à 7** pour Accueil, Entraîner, Examen, Carnet, Stats, Groupe, Réglages ; **8, 9, 0** pour Récompenses, Boutique, Doudou. Ou **G** puis une lettre (H, T, E, C, S, G, R…).' },
    { id: 'k-touch', q: 'Gestes tactiles', tags: 'geste tactile glisser swipe ipad menu masquer',
      a: 'Glisse vers la gauche ou la droite pour passer à l\'écran suivant ou précédent (sans effet pendant une question). Glisse vers le bas sur le bandeau du bas pour **masquer le menu** ; un petit bouton le rappelle.' },
    { id: 'k-q', q: 'Pendant une question', tags: 'question touche cocher valider barrer brouillon',
      a: '**A à E** coche une proposition, **Entrée** valide, **Maj + lettre** barre, **H** surligne, **W** ouvre le brouillon. En Vrai/Faux : **V** et **F** ou les flèches.' },
  ] },
];

/* ---------- astuces (une à la fois sur l'accueil, et de temps en temps dans la bouche de Doudou) ---------- */
// ctx : { focus, tf, boss, errors, streak, freeReady, editor, customThemes, sync, pulls, event } (tous facultatifs)
export const TIPS = [
  { id: 't-palette', text: 'Appuie sur ⌘/Ctrl + K : la palette lance n\'importe quelle action en quelques lettres.', go: 'guide/k-palette' },
  { id: 't-sure', when: c => c.errors > 0, text: 'Indique « sûr de moi » : tes fausses certitudes sont les erreurs les plus utiles à revoir.', go: 'guide/confiance' },
  { id: 't-focus', when: c => !c.focus, text: 'Essaie une session Focus (25 min de travail, 5 de pause) : elle compte pour certaines quêtes.', go: 'guide/focus' },
  { id: 't-vf', when: c => !c.tf, text: 'Le Vrai/Faux éclair est un super échauffement : glisse les cartes à droite ou à gauche.', go: 'guide/vf' },
  { id: 't-boss', when: c => !c.boss, text: 'Défie un boss de chapitre : 10 QCM, 3 cœurs, et un coffre or à la première victoire.', go: 'guide/boss' },
  { id: 't-freeze', when: c => c.streak >= 3, text: 'Ta série est protégée : un gel se consomme tout seul si tu manques un ou deux jours.', go: 'guide/serie' },
  { id: 't-free', when: c => c.freeReady, text: 'Ton tirage gratuit du jour t\'attend au gacha.', go: 'gacha' },
  { id: 't-pull', when: c => !c.pulls, text: 'Au gacha, les doublons deviennent des éclats : rien n\'est jamais perdu.', go: 'guide/eclats' },
  { id: 't-palette2', when: c => c.editor, text: 'Dans l\'éditeur, une image de fond propose des palettes avec une version claire ET sombre.', go: 'guide/palette2' },
  { id: 't-studio', when: c => !c.editor, text: 'L\'Éditeur de thèmes te laisse créer tes propres thèmes : couleurs, couches, pixel art.', go: 'guide/studio' },
  { id: 't-sync', when: c => !c.sync, text: 'Relie tes appareils avec la synchro chiffrée : tes achats et tes thèmes te suivent.', go: 'guide/sync' },
  { id: 't-backup', text: 'Pense à exporter une sauvegarde de temps en temps (Réglages → Synchro et sauvegarde).', go: 'guide/backup' },
  { id: 't-coll', text: 'Compléter une série de la collection rapporte 200 pièces de bonus.', go: 'guide/collection' },
  { id: 't-noel', when: c => c.event, text: 'Noël kawaii : trois missions rapides pour débloquer le thème animé avant le 6 janvier.', go: 'guide/noel' },
  { id: 't-cross', text: 'Appui long sur une proposition pour la barrer : tu vois mieux ce qu\'il reste.', go: 'guide/question' },
  { id: 't-flag', text: 'Une correction te semble fausse ? Le drapeau sur le QCM la signale en deux touches.', go: 'guide/signal' },
  { id: 't-plan', text: 'Le Planning se recale tout seul chaque jour : un jour de retard ne casse rien.', go: 'guide/plan' },
  { id: 't-drag', text: 'Tu peux glisser Doudou et la mini-fenêtre Focus où tu veux.', go: 'guide/drag' },
  { id: 't-exam', text: 'Un examen blanc par semaine, c\'est le meilleur entraînement au chrono.', go: 'guide/exam' },
  { id: 't-deal', text: 'La boutique du jour change à minuit : 6 objets à prix réduit.', go: 'guide/deal' },
];
// Une astuce adaptée : celle du jour parmi celles qui s'appliquent (stable sur la journée, sans répéter les récentes).
export function pickTip(ctx = {}, day = 0, seen = []) {
  const ok = TIPS.filter(t => !t.when || t.when(ctx)), fresh = ok.filter(t => !seen.includes(t.id)), pool = fresh.length ? fresh : ok;
  return pool.length ? pool[Math.abs(day) % pool.length] : null;
}

/* ---------- visites guidées (3 ou 4 bulles qui pointent des éléments, rejouables) ---------- */
export const TOURS = {
  gacha: [
    { sel: '.gmachine', text: 'Ici tu tires des capsules avec tes pièces. Un tirage coûte 100 pièces, dix en coûtent 900.' },
    { sel: '[data-free]', text: 'Un tirage gratuit par jour, après 10 QCM répondus.' },
    { sel: '.pity', text: 'Les garanties : un épique au plus tard au 10ᵉ tirage, un légendaire au 60ᵉ. Rien n\'est caché.' },
  ],
  studio: [
    { sel: '.edtabs', text: 'Les onglets : Fond, Palette, Style, Couches, Pixel art, Prix et vente.' },
    { sel: '#ce-save', text: 'Enregistre quand tu veux : « Enregistrer » garde l\'éditeur ouvert, « Enregistrer et utiliser » l\'applique.' },
  ],
  shop: [
    { sel: '#shtab', text: 'La boutique est rangée par onglets : Vedette, Thèmes, Doudou, Profil, Effets, Collection.' },
    { sel: '.shopgrid', text: 'Touche l\'œil d\'un thème pour un aperçu de 15 secondes avant d\'acheter.' },
  ],
};
export const ROUTE_PAGE = { home: 'start', train: 'revise', exam: 'revise', errors: 'revise', stats: 'revise', plan: 'revise', boss: 'revise', rewards: 'rewards', shop: 'rewards', gacha: 'rewards', doudou: 'custom', profile: 'custom', group: 'group', admin: 'group', settings: 'data', tf: 'revise' };

/* ---------- recherche tolérante : accents et fautes légères ignorés, synonymes, mots du titre plus lourds ---------- */
const SYN = { argent: 'pieces', sous: 'pieces', monnaie: 'pieces', gagner: 'pieces', capsule: 'gacha', tirage: 'gacha', loot: 'gacha', boite: 'gacha', ipad: 'appareil synchro', mac: 'appareil synchro', ordinateur: 'appareil synchro', telephone: 'appareil',
  disparu: 'perdu sauvegarde', disparus: 'perdu sauvegarde', effacer: 'perdu', save: 'sauvegarde', backup: 'sauvegarde', fond: 'theme image', couleur: 'theme palette', couleurs: 'theme palette', creer: 'studio editeur', personnaliser: 'theme studio',
  ami: 'groupe', amis: 'groupe', classe: 'groupe', pote: 'groupe', ennuyeux: 'focus', pomodoro: 'focus', chrono: 'examen focus', note: 'stats prevision', score: 'stats', gel: 'serie', glace: 'serie', bug: 'signaler', probleme: 'signaler', lent: 'animation', lag: 'animation', vitesse: 'animation',
  noel: 'noel evenement', christmas: 'noel', evenement: 'noel', sapin: 'noel', doublons: 'doublon eclat', pity: 'garantie', chance: 'gacha garantie', chances: 'gacha garantie', probabilite: 'gacha garantie' };
const words = s => norm(s).split(/[^a-z0-9]+/).filter(w => w.length > 1);
function lev1(a, b) { // distance de Levenshtein ≤ 1 ?
  if (a === b) return true; if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, d = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false; if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; } }
  return d + (a.length - i) + (b.length - j) <= 1;
}
export const ALL = PAGES.flatMap(p => p.items.map(it => ({ ...it, page: p.id, pageTitle: p.title })));
const INDEX = ALL.map(it => ({ it, q: words(it.q), tags: words(it.tags || ''), a: words(it.a.replace(/\*\*/g, '')) }));
export function search(query, limit = 8) {
  const raw = words(query); if (!raw.length) return [];
  const qs = raw.flatMap(w => [w, ...(SYN[w] ? words(SYN[w]) : [])]);
  const score = (ws, w) => { let best = 0; for (const x of ws) { if (x === w) { best = 1; break; } if (w.length >= 3 && (x.startsWith(w) || (x.length >= 4 && w.startsWith(x)))) best = Math.max(best, 0.7); else if (w.length >= 5 && lev1(x, w)) best = Math.max(best, 0.6); } return best; };
  const out = [];
  for (const e of INDEX) {
    let s = 0, hit = 0; for (const w of qs) { const a = score(e.q, w) * 4 + score(e.tags, w) * 3 + score(e.a, w) * 1; if (a > 0) hit++; s += a; }
    if (hit && hit >= Math.min(raw.length, 2) - (raw.length > 2 ? 1 : 0)) out.push({ it: e.it, s: s + (e.it.pop ? 0.3 : 0) });
  }
  return out.sort((a, b) => b.s - a.s).slice(0, limit).map(x => x.it);
}
export const find = id => ALL.find(x => x.id === id) || null;
export const pageOf = id => PAGES.find(p => p.id === id) || null;
// Réponse en HTML sûr : tout est échappé, seul **gras** et les paragraphes deviennent des balises.
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const answerHTML = a => a.split('\n').map(p => `<p>${esc(p).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')}</p>`).join('');
// Questions qui expliquent un message de blocage de l'app : « Pourquoi ? » mène à la bonne réponse.
export const WHY = { rate_limited: 'unparjour', not_eligible: 'marche', too_many: 'marche', 'freeze-full': 'serie', 'chest-cap': 'coffres', coins: 'pieces', badge: 'badges', gacha: 'gacha', event: 'noel' };
