// Pipelines extraits automatiquement du TutAnat 2026-2027 (script d'extraction : parties et pages du PDF du chapitre,
// encadré « notions récurrentes », nombre de QCM, pièges = item faux du QCM + sa correction, gardés seulement quand l'association est sûre).
// Les chapitres rédigés à la main dans CURATED (pipeline-data.js) sont prioritaires.
export const AUTO = {
 "1": {
  "auto": true,
  "of": 10,
  "parts": [
   {
    "t": "Cours",
    "p": "1-5"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "6"
   }
  ],
  "blank": {
   "what": "les 11 notions récurrentes au concours de ce chapitre (encadré du TutAnat), une par ligne",
   "max": 11
  },
  "recall": {
   "cols": [
    "Surfaces ou repères",
    "Moyens d'union ou rapports",
    "Piège"
   ]
  },
  "tut": 10,
  "traps": [
   {
    "t": "Faux : « Le sujet a les pouces en direction latérale, tout comme les autres doigts » → les pouces sont en position latérale, mais les autres doigts sont pointés vers le bas",
    "ref": "QCM 1B"
   },
   {
    "t": "Faux : « Il passe par le processus transverse de la septième vertèbre cervicale (C7) » → il passe par le processus épineux de C7. (Cf. Rachis)",
    "ref": "QCM 2B"
   },
   {
    "t": "Faux : « Le poignet est plus proximal que le coude » → le poignet est plus distal que le coude",
    "ref": "QCM 3B"
   },
   {
    "t": "Faux : « Le terme antérieur (dorsal) s’oppose au terme postérieur (ventral) » → attention !! Les parenthèses sont inversées ! Antérieur = ventral et postérieur =",
    "ref": "QCM 5B"
   },
   {
    "t": "Faux : « Dans l’étude fonctionnelle des intestins, on tiendra compte dans nos observations des autres organes participant à la… » → l’anatomie fonctionnelle n’étudie qu’un organe à la fois, sans tenir compte des",
    "ref": "QCM 7C"
   },
   {
    "t": "Faux : « Les membres supérieurs ne sont pas une région anatomique » → ce sont bien une région anatomique",
    "ref": "QCM 8B"
   },
   {
    "t": "Faux : « Il n’existe qu’un seul plan sagittal paramédian (ou parasagittal) » → il existe plusieurs plans sagittaux paramédians mais UN seul plan sagittal médian",
    "ref": "QCM 9B"
   }
  ],
  "mnemos": [],
  "notions": [
   "La position anatomique de référence (+++)",
   "La hanche est la partie proximale du membre inférieure",
   "Sur un plan de coupe frontale de la tête, on peut visualiser les deux oreilles simultanément",
   "Sur une coupe axiale, les orteils du pied droit sont en haut à gauche de la coupe",
   "Les épaules ne sont PAS visibles sur un plan de coupe sagittal médian",
   "Plan FRONTAL (= coronal) : vertical et parallèle à la face ventrale du corps",
   "Plan SAGITTAL : vertical et divisant le corps en deux moitiés gauches et droite",
   "Plan SAGITTAL MÉDIAN = plan de symétrie du corps",
   "Plan AXIAL (= transversal) : horizontal",
   "Et voilà les BG, vous maîtrisez le premier chapitre d’anatomie ! Maintenant que les bases sont posées, vous allez",
   "Mais avant tout, chaud pour un QCM ?"
  ]
 },
 "3": {
  "auto": true,
  "of": 32,
  "parts": [
   {
    "t": "Début du chapitre",
    "p": "1-13"
   },
   {
    "t": "Appareil circulatoire",
    "p": "14-19"
   }
  ],
  "blank": {
   "what": "l'essentiel de chaque partie : Début du chapitre, Appareil circulatoire",
   "max": 6
  },
  "recall": {
   "cols": [
    "Situation",
    "Constitution ou rapports",
    "Piège"
   ]
  },
  "tut": 35,
  "traps": [
   {
    "t": "Faux : « L’appareil circulatoire est composé du cœur, des vaisseaux et des organes qui reçoivent le sang » → l’appareil circulatoire ne contient que le cœur et les vaisseaux, pas les différents",
    "ref": "QCM 1A"
   },
   {
    "t": "Faux : « Le médiastin contient tous les viscères thoraciques » → le médiastin contient tous les viscères thoraciques SAUF les poumons",
    "ref": "QCM 2A"
   },
   {
    "t": "Faux : « Le thorax est limité en haut par le diaphragme » → le thorax est limité en bas par le diaphragme",
    "ref": "QCM 3B"
   },
   {
    "t": "Faux : « Le diaphragme contient une partie tendineuse (périphérie) et une partie musculaire (centre) » → on fait attention aux parenthèses. Le diaphragme contient bien une partie tendineuse",
    "ref": "QCM 5C"
   },
   {
    "t": "Faux : « Le cœur est limité en avant par le sternum et le gril costal et en arrière par le rachis thoracique et le médiastin… » → en arrière par le rachis et le médiastin POSTÉRIEUR",
    "ref": "QCM 8C"
   },
   {
    "t": "Faux : « Les sillons sont les limites intérieures des cavités (atriums et ventricules). Les vaisseaux vascularisant le cœur y… » → sillons = limites extérieures. Le reste de l’item est bon",
    "ref": "QCM 9A"
   },
   {
    "t": "Faux : « L’artère pulmonaire émerge du ventricule gauche et envoie du sang pauvre en oxygène » → l’artère pulmonaire émerge du ventricule droit et envoie du sang pauvre en oxygène",
    "ref": "QCM 10E"
   },
   {
    "t": "Faux : « La séreuse péricardique est la partie extérieure du péricarde » → partie profonde du péricarde",
    "ref": "QCM 11D"
   },
   {
    "t": "Faux : « Les artères coronaires naissent de la portion initiale des artères pulmonaires » → attention, les artères coronaires naissent de l’aorte",
    "ref": "QCM 12B"
   },
   {
    "t": "Faux : « L’endocarde ne recouvre qu’une partie de la surface externe du cœur » → l’endocarde recouvre toute la surface interne des ventricules et des atriums",
    "ref": "QCM 13A"
   },
   {
    "t": "Faux : « La petite circulation permet la réoxygénation du sang grâce à l’aorte » → l’aorte appartient à la grande circulation",
    "ref": "QCM 14B"
   },
   {
    "t": "Faux : « L’ouverture de la valve mitrale permet au sang de passer de l’atrium droit au ventricule droit » → la valve mitrale sépare le ventricule gauche de l’atrium gauche. A droite on a la valve",
    "ref": "QCM 16A"
   },
   {
    "t": "Faux : « Le système cave supplémente le système azygos en cas d’obstruction de ce dernier » → le système cave reçoit le système azygos qui lui est branché en parallèle mais il ne le",
    "ref": "QCM 17A"
   },
   {
    "t": "Faux : « La petite circulation dite « pulmonaire » permet l’hémostase, c’est-à-dire la réoxygénation de sang viables capillaires… » → c’est l'HÉMATOSE, (l’hémostase permet l’arrêt des saignements lorsqu’une brèche",
    "ref": "QCM 18A"
   },
   {
    "t": "Faux : « La petite circulation ou circulation pulmonaire alimente le parenchyme pulmonaire en sang oxygéné » → le parenchyme pulmonaire est oxygéné par la grande circulation",
    "ref": "QCM 19A"
   },
   {
    "t": "Faux : « Le myocarde est en contact direct avec le feuillet pariétal du péricarde » → c’est le feuillet viscéral du péricarde qui est collé au myocarde",
    "ref": "QCM 20E"
   }
  ],
  "mnemos": [
   "Ptit mnémo : “T’es si (T6) belle que j’ai dû prendre la fuite (T8)”",
   "Ptit mnémo : “Tricher (trachée), c’est si (C6) risqué, t’es cinglé ! (T5)”"
  ],
  "notions": []
 },
 "4": {
  "auto": true,
  "of": 33,
  "parts": [
   {
    "t": "Début du chapitre",
    "p": "1-11"
   },
   {
    "t": "Moyens d’union passifs",
    "p": "12-13"
   },
   {
    "t": "Vertèbres cervicales supérieures (C1 et C2)",
    "p": "14-20"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "21"
   }
  ],
  "blank": {
   "what": "les 14 notions récurrentes au concours de ce chapitre (encadré du TutAnat), une par ligne",
   "max": 14
  },
  "recall": {
   "cols": [
    "Surfaces ou repères",
    "Moyens d'union ou rapports",
    "Piège"
   ]
  },
  "tut": 20,
  "traps": [
   {
    "t": "Faux : « On parle de cyphose cervicale et de lordose thoracique » → c’est l’inverse : cyphose thoracique et lordose cervicale",
    "ref": "QCM 1A"
   },
   {
    "t": "Faux : « Le rachis cervical supérieur est composé de C1, C2 et C3 » → uniquement de C1 et C2, C3 appartient au rachis cervical inférieur",
    "ref": "QCM 2B"
   },
   {
    "t": "Faux : « Les lames sont situées entre le corps et les processus transverses » → ce sont les pédicules, les lames relient les pédicules au processus épineux",
    "ref": "QCM 3A"
   },
   {
    "t": "Faux : « Les nerfs rachidiens sortent du rachis par les foramens intravertébraux » → ils sortent par les foramens intervertébraux",
    "ref": "QCM 4E"
   },
   {
    "t": "Faux : « La lordose se définit par une courbure rachidienne à concavité ventrale (antérieure) » → la lordose se définit par une courbure rachidienne à concavité dorsale (postérieure)",
    "ref": "QCM 5A"
   },
   {
    "t": "Faux : « Le corps vertébral, situé en arrière des vertèbres, est accroché à l’arc postérieur par les pédicules » → le corps vertébral, situé en avant des vertèbres, est accroché à l’arc postérieur par les",
    "ref": "QCM 6A"
   },
   {
    "t": "Faux : « Le foramen intervertébral est limité en arrière par le corps vertébral » → le foramen intervertébral est limité en arrière par le massif articulaire",
    "ref": "QCM 7E"
   },
   {
    "t": "Faux : « Les processus articulaires inférieurs regardent en dedans (médialement) » → les processus supérieurs regardent en dedans, les processus inférieurs regardent en",
    "ref": "QCM 8C"
   },
   {
    "t": "Faux : « Le ligament longitudinal postérieur longe la face postérieure des processus épineux » → le ligament longitudinal postérieur est situé à la face postérieure des corps",
    "ref": "QCM 9A"
   },
   {
    "t": "Faux : « Les pédicules sont plus volumineux qu’au niveau lombaire » → ils sont moins volumineux au niveau thoracique qu’au niveau lombaire",
    "ref": "QCM 10A"
   },
   {
    "t": "Faux : « Le sacrum est un os concave en arrière » → le sacrum est concave en avant",
    "ref": "QCM 11A"
   },
   {
    "t": "Faux : « Les lignes transverses correspondent à la fusion des disques intervertébraux » → les lignes transverses correspondent à la fusion des vertèbres",
    "ref": "QCM 12B"
   },
   {
    "t": "Faux : « Le rachis cervical inférieur comprend les vertèbres C2 à C6 » → le rachis cervical inférieur comprend les cinq vertèbres de C3 à C7",
    "ref": "QCM 14A"
   },
   {
    "t": "Faux : « À la face antérieure de l’arc postérieur se trouve une zone cartilagineuse » → a la face postérieure de l’arc antérieur se trouve une zone cartilagineuse",
    "ref": "QCM 15C"
   },
   {
    "t": "Faux : « Les processus articulaires supérieurs de l’axis regardent vers le haut et vers l’avant » → les processus articulaires supérieurs de l’axis regardent vers le haut et vers l’arrière",
    "ref": "QCM 16B"
   },
   {
    "t": "Faux : « L’articulation atlanto-axoïdienne médiane antérieure relie la face antérieure de l’arc antérieur de l’atlas à la face… » → elle relie la face POST de l’arc antérieur de l’atlas à la face ANT du processus",
    "ref": "QCM 17B"
   }
  ],
  "mnemos": [],
  "notions": [
   "Les lordoses (cervicale et lombaire) ont une concavité postérieure",
   "Les zygapophyses (ou processus articulaires) permettent l’articulation entre les vertèbres",
   "Orientation des zygapophyses crâniales selon les vertèbres :",
   "CHAR : cervical, haut, arrière",
   "THARL : thoracique, haut, arrière, latéralement",
   "LARM : lombaire, arrière, médialement",
   "SARM : sacré, arrière, médialement",
   "AXIS : haut, dehors, arrière",
   "Les processus épineux des vertèbres lombaires sont non bifides",
   "Le foramen intervertébral permet la sortie des racines nerveuses",
   "Les ligaments jaunes sont tendus d’une lame à l’autre",
   "La face postérieure du sacrum présente une crête médiane qui correspond à la fusion des",
   "Le hiatus sacral est l’orifice distal du canal sacral",
   "La barre horizontale du ligament cruciforme est le ligament transverse de C1"
  ]
 },
 "5": {
  "auto": true,
  "of": 30,
  "parts": [
   {
    "t": "Cage thoracique",
    "p": "1-3"
   },
   {
    "t": "Muscles de la jonction cervico-thoracique",
    "p": "4-6"
   },
   {
    "t": "Muscles de la paroi du thorax",
    "p": "7-8"
   },
   {
    "t": "Muscles antéro-latéraux de l’abdomen",
    "p": "9-11"
   },
   {
    "t": "La région inguinale",
    "p": "12"
   },
   {
    "t": "Paroi dorsale de l’abdomen",
    "p": "13"
   },
   {
    "t": "Muscle de la respiration",
    "p": "14-17"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "18"
   }
  ],
  "blank": {
   "what": "les 24 notions récurrentes au concours de ce chapitre (encadré du TutAnat), une par ligne",
   "max": 24
  },
  "recall": {
   "cols": [
    "Insertions",
    "Innervation",
    "Action"
   ]
  },
  "tut": 33,
  "traps": [
   {
    "t": "Faux : « La clavicule s’insère sur le corps du sternum » → la clavicule s’insère sur le manubrium sternal",
    "ref": "QCM 4A"
   },
   {
    "t": "Faux : « Le muscle levator scapulae prend son origine au niveau de tous les processus épineux de C1 à C4 » → le muscle levator scapulae prend son origine au niveau de tous les processus",
    "ref": "QCM 9C"
   },
   {
    "t": "Faux : « Une des origines du muscle grand dorsal est au niveau de tous les processus épineux thoraciques » → le muscle grand dorsal prend son origine au niveau de tous les processus épineux",
    "ref": "QCM 10A"
   },
   {
    "t": "Faux : « Le muscle dentelé antérieur se termine en deux faisceaux sur la scapula » → il se termine en trois faisceaux (angle supérieur, bord spinal et pointe distale de la",
    "ref": "QCM 11A"
   },
   {
    "t": "Faux : « Corps vertébraux de T12 à L4 » → corps vertébraux de T12 à L5 (Désolé c’était un peu fourbe mais il faut bien lire jusqu’au",
    "ref": "QCM 14B"
   },
   {
    "t": "Faux : « On a trois muscles intercostaux : le muscle intercostal externe, le muscle intercostal intermédiaire et le muscle… » → les trois muscles intercostaux sont les muscles intercostaux externe, interne et intime",
    "ref": "QCM 15A"
   },
   {
    "t": "Faux : « Le corps du sternum est situé entre T4 et T10 » → entre T4 et T9 ! Rappel : T1 à T4 = manubrium, T4 à T9 = corps du sternum, T9 à T10 =",
    "ref": "QCM 18A"
   },
   {
    "t": "Faux : « Le muscle grand dorsal ne prend pas son origine sur la crête iliaque » → le grand dorsal prend son origine sur la crête iliaque, ainsi que sur les 4 dernières côtes,",
    "ref": "QCM 20A"
   },
   {
    "t": "Faux : « Le muscle ilio-psoas efface la lordose lombaire » → l’ilio-psoas penche le rachis et le bassin en avant, donc il accentue la lordose lombaire",
    "ref": "QCM 27C"
   }
  ],
  "mnemos": [],
  "notions": [
   "Le paquet vasculo-nerveux intercostal chemine dans la concavité inférieure",
   "Le manubrium sternal s’articule avec la côte 1 et 2",
   "Le sternum s’articule avec les cartilages costaux des côtes 3 à 7 et la partie inférieure de la côte 2",
   "La tête de la côte s'emboîte avec les corps vertébraux",
   "Le tubercule costal s’emboîte avec le processus transverse",
   "Les côtes flottantes (11 et 12) n’ont pas de cartilage costal les unissant au sternum",
   "Les muscles rhomboïdes sont adducteurs de la scapula",
   "Le muscle dentelé antérieur attire la scapula en avant et en dehors",
   "Le muscle grand dorsal est adducteur du bras",
   "Le muscle petit pectoral est inspirateur et abaisse le moignon de l’épaule",
   "Le muscle grand pectoral est adducteur du bras",
   "Le grand droit de l’abdomen a pour origine le processus xiphoïde",
   "Le muscle transverse de l’abdomen est expirateur, c’est son seul rôle",
   "Le muscle transverse de l’abdomen a pour origine la face interne des cartilages costaux 7 à 10",
   "Le muscle oblique interne se termine par une aponévrose qui participe à la gaine du muscle grand",
   "Le muscle oblique externe a pour origine la face externe des côtes 6 à 12",
   "Le faisceau musculaire du muscle oblique externe est orienté en bas, en avant et médialement alors",
   "Le muscle oblique externe est rotateur controlatéral",
   "Le muscle oblique externe délimite l’orifice inguinal externe",
   "L’orifice inguinal superficiel est plus proche de la ligne médiane que l’orifice inguinal profond",
   "Le chef psoas du muscle ilio-psoas a pour origine : pour le plan antérieur, le corps de T12 à L5, et pour",
   "Le muscle psoas est rotateur externe, fléchisseur de la hanche, et incline le rachis et le bassin en",
   "Le muscle carré des lombes se termine sur la crête iliaque et incline le rachis et le thorax du même",
   "Chapitre 5 – Parois du tronc"
  ]
 },
 "6": {
  "auto": true,
  "of": 33,
  "parts": [
   {
    "t": "Début du chapitre",
    "p": "1-5"
   },
   {
    "t": "Topographie de l’abdomen",
    "p": "6-7"
   },
   {
    "t": "Estomac",
    "p": "8-10"
   },
   {
    "t": "Gros intes)n",
    "p": "11-14"
   },
   {
    "t": "Glandes annexes",
    "p": "15-20"
   },
   {
    "t": "Vascularisa)on artérielle",
    "p": "21"
   },
   {
    "t": "Vascularisa)on veineuse",
    "p": "22-23"
   }
  ],
  "blank": {
   "what": "l'essentiel de chaque partie : Début du chapitre, Topographie de l’abdomen, Estomac, Gros intes)n, Glandes annexes, Vascularisa)on artérielle, Vascularisa)on veineuse",
   "max": 14
  },
  "recall": {
   "cols": [
    "Situation",
    "Constitution ou rapports",
    "Piège"
   ]
  },
  "tut": 25,
  "traps": [
   {
    "t": "Faux : « La portion thoracique de l’œsophage est située dans la région du médiastin antérieur » → elle est située dans la région du médiastin postérieur",
    "ref": "QCM 4A"
   },
   {
    "t": "Faux : « Le conduit parotidien (de Sténon) s’abouche au niveau de la 2ème molaire Inférieure » → le conduit parotidien s’abouche au niveau de la 2ème molaire SUPERIEURE",
    "ref": "QCM 8B"
   },
   {
    "t": "Faux : « L’œsophage est situé dans la gaine viscérale du cou, en avant de la trachée » → l’œsophage est en arrière de la trachée",
    "ref": "QCM 11B"
   },
   {
    "t": "Faux : « L’estomac est formé de 3 parties : le fundus, le cardia et le pylore » → il y en a 4 – le cardia, le fundus, le corps et enﬁn le pylore",
    "ref": "QCM 12B"
   },
   {
    "t": "Faux : « L’appendice séro-graisseuse est une formation lymphoïde cylindrique et creuse, et est le siège des appendicites » → il s’agit de l’appendice vermiculaire (ou vermiforme) (pas séro-graisseuse). L",
    "ref": "QCM 13B"
   },
   {
    "t": "Faux : « La parotide est palpable en arrière de l’oreille et croise les conduits majeurs (Rivinus et Walther) de la glande… » → pAS DU TOUT, la parotide est palpable en avant de l’oreille et ne croise pas les conduits",
    "ref": "QCM 14A"
   },
   {
    "t": "Faux : « L’artère mésentérique inférieure vascularise le 1/3 gauche du côlon transverse, le côlon descendant, le côlon sigmoïde… » → l’artère mésentérique inférieure vascularise le 1/3 gauche du colon transverse, le",
    "ref": "QCM 15A"
   },
   {
    "t": "Faux : « La portion abdominale est située sur le diaphragme » → elle est située SOUS le diaphragme !",
    "ref": "QCM 17C"
   },
   {
    "t": "Faux : « Les glandes mineures sont dispersées dans la muqueuse buccale et dans œsophage » → seulement dans la muqueuse buccale",
    "ref": "QCM 19A"
   },
   {
    "t": "Faux : « Le pancréas se situe en avant des vertèbres L3 et L4 » → c’est en avant des vertèbres L1 et L2",
    "ref": "QCM 20A"
   },
   {
    "t": "Faux : « La glande sub-maxillaire est la plus volumineuse des glandes salivaires » → la glande salivaire la plus volumineuse est la glande parotide",
    "ref": "QCM 21D"
   },
   {
    "t": "Faux : « La vascularisation du jéjunum, de l’iléon et du caecum est assurée par le tronc cœliaque » → par l’artère mésentérique supérieure. Le tronc cœliaque vascularise le foie, l’estomac",
    "ref": "QCM 22A"
   },
   {
    "t": "Faux : « L’ampoule hépatopancréatique déverse le sécrétions biliaires et pancréatiques au niveau de la paille duodénale majeure… » → d’un, les sécrétions sont déversées dans les papilles duodénales majeure et mineure",
    "ref": "QCM 23E"
   },
   {
    "t": "Faux : « Le cap anal (angle anorectal) sépare l’ampoule rectale de la portion sigmoïde du colon » → le cap anal sépare l’ampoule rectale du canal anal",
    "ref": "QCM 24A"
   },
   {
    "t": "Faux : « Les canaux excréteurs des glandes sublinguales et sous-maxillaires s’ouvrent dans le vestibule de la cavité orale de… » → dans la cavité et non pas dans le vestibule",
    "ref": "QCM 25A"
   }
  ],
  "mnemos": [],
  "notions": []
 },
 "7": {
  "auto": true,
  "of": 18,
  "parts": [
   {
    "t": "Début du chapitre",
    "p": "1"
   },
   {
    "t": "Haut appareil urinaire",
    "p": "2-8"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "9"
   }
  ],
  "blank": {
   "what": "les 12 notions récurrentes au concours de ce chapitre (encadré du TutAnat), une par ligne",
   "max": 12
  },
  "recall": {
   "cols": [
    "Situation",
    "Constitution ou rapports",
    "Piège"
   ]
  },
  "tut": 24,
  "traps": [
   {
    "t": "Faux : « Les reins assurent le stockage des urines » → c’est la vessie qui se charge du stockage des urines",
    "ref": "QCM 1C"
   },
   {
    "t": "Faux : « Les reins sont rétropéritonéaux et sont situés de part de d’autre de l’aorte abdominale et la veine cave supérieure » → entre l’aorte abdominale et la VCI",
    "ref": "QCM 3A"
   },
   {
    "t": "Faux : « La médullaire comprend les pyramides de Ferrein » → la médullaire est formée des pyramides de Malpighi",
    "ref": "QCM 5A"
   },
   {
    "t": "Faux : « La partie pelvienne des uretères est concave en avant et en dehors » → concave en avant et en dedans",
    "ref": "QCM 7E"
   },
   {
    "t": "Faux : « La vessie présente 3 orifices qui limitent le trigone vésical : les méats urétraux & l’orifice urétéral » → orifice urétral & méats urétéraux !",
    "ref": "QCM 9A"
   },
   {
    "t": "Faux : « L’appareil urinaire se situe en arrière et en dessous du péritoine, respectivement dans le pelvis et dans l’abdomen » → la partie de l’appareil urinaire qui se trouve en position rétropéritonéale est",
    "ref": "QCM 13A"
   },
   {
    "t": "Faux : « Ils sécrètent de la vitamine D (fonction endocrine) et ils activent l’EPO (fonction métabolique) » → ils sécrètent de l’EPO (fonction endocrine), et ils activent la vitamine D (fonction",
    "ref": "QCM 15E"
   },
   {
    "t": "Faux : « Ils ont une forme de haricot et présente un bord latéral appelé convexité du rein où l’on retrouve le hile rénal » → c’est à leur bord médial que l’on retrouve le hile rénal",
    "ref": "QCM 16C"
   },
   {
    "t": "Faux : « La vascularisation rénale correspond à 40 % du débit cardiaque, les artères rénales droite et gauche naissent de… » → 20% du débit cardiaque ! Le reste est vrai !",
    "ref": "QCM 18B"
   },
   {
    "t": "Faux : « Les urines sont excrétées par les foramina papillaires et sont ensuite drainées par 3 petits calices » → les petits calices sont au nombre de 8 à 10, comme les lobes ;)",
    "ref": "QCM 19A"
   },
   {
    "t": "Faux : « Les uretères sont des organes contractiles car ils sont composés de cellules musculaires striées » → ce sont des cellules musculaires lisses ! Le reste de la phrase est juste !",
    "ref": "QCM 20B"
   }
  ],
  "mnemos": [],
  "notions": [
   "L’appareil urinaire est EXTRA-PERITONEAL",
   "Les urines sont excrétées par les papilles puis recueillies dans les petits calices. Elles sont ensuite drainées",
   "L’ordre des segments de l’urètre masculin sont à savoir ++ (prostatique, membraneux, périnéal et pénien)",
   "D’ailleurs les glandes de Cowper s’abouchent dans le segment PERINEAL !",
   "La vascularisation rénale est de type TERMINALE. Et le rein est vascularisé par segment",
   "Chez un homme adulte, les reins mesurent 12 cm de haut, 6 cm de large et 3 cm d’épaisseur",
   "L’urètre présente un rétrécissement physiologique en traversant la paroi vésicale pour s’aboucher dans",
   "Il a en moyenne 8 à 10 calices et 3 grands calices !",
   "Chez la femme, le méat urinaire s’ouvre au niveau de la vulve en ARRIERE du clitoris !",
   "Les voies excrétrices sont recouvertes d’un urothélium !",
   "C'est la vessie qui assure la fonction de stockage des urines et non les reins !",
   "Chapitre 7 – Appareil urinaire"
  ]
 },
 "8": {
  "auto": true,
  "of": 54,
  "parts": [
   {
    "t": "Début du chapitre",
    "p": "1-2"
   },
   {
    "t": "La vue",
    "p": "3-18"
   },
   {
    "t": "Le goût",
    "p": "19-37"
   },
   {
    "t": "Thalamus",
    "p": "38"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "39-41"
   }
  ],
  "blank": {
   "what": "les 35 notions récurrentes au concours de ce chapitre (encadré du TutAnat), une par ligne",
   "max": 35
  },
  "recall": {
   "cols": [
    "Situation",
    "Constitution ou rapports",
    "Piège"
   ]
  },
  "tut": 30,
  "traps": [
   {
    "t": "Faux : « La papille, au niveau de l’axe optique, correspond au lieu de convergence des fibres nerveuses formant le nerf optique… » → la papille est décalée par rapport à l’axe optique. Le reste est juste",
    "ref": "QCM 3E"
   },
   {
    "t": "Faux : « Une hémianopsie bitemporale peut être due à une coupure de la bandelette optique » → c’est une hémianopsie latérale homonyme qui peut être due à une coupure",
    "ref": "QCM 5B"
   },
   {
    "t": "Faux : « Les papilles circumvallées sont éloignées du sillon terminal » → elles sont rapprochées du sillon terminal",
    "ref": "QCM 7A"
   },
   {
    "t": "Faux : « Les axones des cellules mitrales traversent la lame criblée de l’ethmoïde et forment le nerf olfactif (I) » → les axones des cellules de Schultze traversent la lame criblée de l’os",
    "ref": "QCM 9B"
   },
   {
    "t": "Faux : « Le tact épicritique est un tact grossier et peu discriminant » → c’est le tact protopathique qui est grossier et peu discriminant. Le tact épicritique",
    "ref": "QCM 13A"
   },
   {
    "t": "Faux : « Le tact est très développé au niveau de la pulpe des doigts : le seuil de discrimination spatiale y est très élevé » → le tact est très développé à cet endroit donc le seuil de discrimination spatiale y est",
    "ref": "QCM 14A"
   },
   {
    "t": "Faux : « Peu importe le tact considéré, le corps cellulaire du protoneurone se situe dans un » → pour le tact facial, le corps cellulaire du protoneurone se situe dans le",
    "ref": "QCM 15E"
   },
   {
    "t": "Faux : « La transition entre les organes et les systèmes nerveux est très similaire selon les organes » → la transition entre les organes et les systèmes nerveux est différente",
    "ref": "QCM 16A"
   },
   {
    "t": "Faux : « L'innervation sensorielle de la face linguale de l'épiglotte se fait par le nerf vague (X) » → innervation sensitive ! Il n’y a pas d’innervation sensorielle dans l’épiglotte",
    "ref": "QCM 18D"
   },
   {
    "t": "Faux : « Les muscles ciliaires du corps ciliaire sont attachés au cristallin grâce aux procès ciliaires » → les muscles ciliaires sont attachés au cristallin grâce aux fibres zonulaires tandis",
    "ref": "QCM 20A"
   },
   {
    "t": "Faux : « La caisse du tympan et les osselets de l’ouïe sont des éléments constitutifs de l’oreille interne » → ils sont constitutifs de l’oreille moyenne",
    "ref": "QCM 21A"
   },
   {
    "t": "Faux : « Le septum orbitaire recouvre la cornée et la protège des traumatismes » → la cornée n’est pas recouverte, le septum orbitaire entoure l’œil",
    "ref": "QCM 22A"
   },
   {
    "t": "Faux : « La choroïde recouvre la cornée et la protège des traumatismes » → la choroïde ne recouvre pas la cornée. Rien ne recouvre la cornée (piège récurrent) !!",
    "ref": "QCM 24A"
   },
   {
    "t": "Faux : « La papille de la rétine est aussi appelée tâche aveugle car elle peut être à l’origine d’une dégénérescence liée à l’âge » → c’est la tâche jaune qui est située sur l’axe optique de l’œil, la papille (ou tâche",
    "ref": "QCM 29B"
   }
  ],
  "mnemos": [],
  "notions": [
   "Le nerf ciliaire court innerve le muscle ciliaire et le muscle sphincter de la pupille",
   "Les larmes sont produites par les glandes lacrymales qui sont situées au niveau de l’angle supéro-latéral",
   "Les muscles permettant d’orienter le regard, de façon synchrone et volontaire, sont innervés par le nerf",
   "culomoteur commun III, à l’exception du droit latéral (nerf abducens VI) et oblique supérieur (nerf",
   "Les deuxièmes neurones des voies optiques sont les cellules ganglionnaires",
   "L’axone du 2ème neurone des voies optiques forme le nerf optique (II)",
   "Une hémianopsie bitemporale est due à une coupure du chiasma optique",
   "Une hémianopsie latérale homonyme est due à une coupure de la bandelette optique ou des radiations",
   "La pointe de la langue perçoit le goût sucré",
   "La partie moyenne de la langue perçoit le salé et l’acide",
   "L’innervation sensorielle des 2/3 antérieurs de la langue est assurée par le nerf VII bis (nerf intermédiaire",
   "L’innervation sensorielle et sensitive du 1/3 postérieur est assurée par le nerf IX (nerf glossopharyngien)",
   "Le cortex gustatif ou aire 43 de Brodmann se situe sur le gyrus post-central",
   "Les cellules de Schultze (cellules sensorielles de l’odorat) se situent au niveau de la tâche jaune",
   "Les filets nerveux olfactifs traversent la lame criblée de l’os ethmoïde et forment le nerf olfactif",
   "Les axones des cellules mitrales forment les bandelettes olfactives à la face inférieure du lobe frontal",
   "Le conduit auditif externe est un axe oblique en avant et en dedans",
   "Le cône lumineux de Politzer est visible en otoscopie dans le quadrant antéro-inférieur du tympan",
   "Les osselets de l’oreille moyenne sont le malléus, l’incus et le stapès",
   "L’oreille moyenne communique avec le nasopharynx par la trompe d’Eustache",
   "Le malléus (ou marteau) est fixé au tympan et transmet les vibrations sonores du tympan vers l’incus (ou",
   "Le corps cellulaire du premier neurone des voies auditives se situe dans le ganglion spiral de Corti",
   "La sensibilité de la face est assurée par les branches V1, V2 et V3 du nerf trijumeau",
   "⅔ antérieurs : cc du nerf",
   "Chapitre 8 – Organes des sens",
   "⅓ postérieur : cc du nerf IX",
   "CC dans noyau gustatif de",
   "CC dans noyau latéro- CC à face interne des",
   "à la base du gyrus postcentral",
   "CC dans le ganglion spinal",
   "Récepteurs sensoriels (sensibles au toucher, à la douleur, à la",
   "Chapitre 8 – Organes des sens",
   "CC dans le noyau latéro-ventral postérieur (NVPL)",
   "Aires 1, 2, 3 = gyrus post-central",
   "Chapitre 8 – Organes des sens"
  ]
 },
 "9": {
  "auto": true,
  "of": 14,
  "parts": [
   {
    "t": "Début du chapitre",
    "p": "1-3"
   },
   {
    "t": "Humérus",
    "p": "4-6"
   },
   {
    "t": "Radius",
    "p": "7-8"
   },
   {
    "t": "Os du carpe",
    "p": "9"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "10"
   }
  ],
  "blank": {
   "what": "les 10 notions récurrentes au concours de ce chapitre (encadré du TutAnat), une par ligne",
   "max": 10
  },
  "recall": {
   "cols": [
    "Surfaces ou repères",
    "Moyens d'union ou rapports",
    "Piège"
   ]
  },
  "tut": 10,
  "traps": [
   {
    "t": "Faux : « Elle relie l’humérus au sternum » → elle relie la cage thoracique (dont le sternum on est d’accord) à la scapula !",
    "ref": "QCM 1B"
   },
   {
    "t": "Faux : « La cavité glénoïdale est orientée en bas, en arrière et latéralement » → en bas, en avant et latéralement, pas en arrière",
    "ref": "QCM 2B"
   },
   {
    "t": "Faux : « L’échancrure spino-glénoïdienne se situe entre le processus coracoïde et le bord supérieur de la scapula » → ça c’est l’incisure suprascapulaire, l’échancrure spino-glénoïdienne se situe entre",
    "ref": "QCM 3B"
   },
   {
    "t": "Faux : « Le col anatomique se situe sous les tubercules » → col chirurgical, le col anatomique se situe entre les tubercules et la tête humérale",
    "ref": "QCM 4B"
   }
  ],
  "mnemos": [
   "o Mnémo : HR (humérus rétroversé)"
  ],
  "notions": [
   "La cavité glénoïdale scapulaire est située à l’angle latéral (supérolatéral)",
   "La tête humérale est rétroversée et regarde en haut, en arrière et en dedans",
   "La joue médiale de la trochlée humérale descend plus bas et est plus large",
   "La circonférence articulaire du radius est plus large médialement et s’articule avec l’incisure",
   "La tête des métacarpiens s’articulent avec la base de la phalange proximale",
   "Le muscle deltoïde se termine à la face antérolatérale de l’humérus, sur la tubérosité",
   "La tête ulnaire n’est pas articulaire avec le carpe",
   "Le capitulum est latéral à la trochlée humérale",
   "La surface articulaire distale du radius est oblique en bas et en avant",
   "Bien retenir les rangées du carpe et avec quels métacarpiens ils s’articulent !"
  ]
 },
 "11": {
  "auto": true,
  "of": 10,
  "parts": [
   {
    "t": "Début du chapitre",
    "p": "1-4"
   },
   {
    "t": "Myologie du bras : loge postérieure",
    "p": "5"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "6"
   }
  ],
  "blank": {
   "what": "les 12 notions récurrentes au concours de ce chapitre (encadré du TutAnat), une par ligne",
   "max": 12
  },
  "recall": {
   "cols": [
    "Insertions",
    "Innervation",
    "Action"
   ]
  },
  "tut": 10,
  "traps": [
   {
    "t": "Faux : « Le chef court du muscle biceps brachial s’insère sur le sommet du processus coronoïde » → processus CORACOïde de la scapula ≠ processus coronoïde de l’ulna",
    "ref": "QCM 2B"
   },
   {
    "t": "Faux : « Le muscle biceps brachial possède une insertion commune avec le muscle brachial » → ici on fait référence au fait que le chef court du muscle biceps brachial et le muscle",
    "ref": "QCM 3D"
   },
   {
    "t": "Faux : « Le chef médial du muscle biceps brachial fusionne avec le chef latéral pour se terminer sur la tubérosité radiale » → le muscle biceps brachial possède un chef long et un chef court, le reste est VRAI",
    "ref": "QCM 6C"
   },
   {
    "t": "Faux : « Le chef long du muscle triceps brachial est en avant des tendons des muscles grand rond et grand dorsal et en arrière… » → c’est l’inverse, en avant du petit rond et en arrière des grand rond et grand dorsal",
    "ref": "QCM 9E"
   }
  ],
  "mnemos": [],
  "notions": [
   "Les notions les plus importantes à maîtriser sont les innervations, les insertions et les",
   "Les muscles coraco-brachial, brachial et biceps brachial sont innervés par le",
   "Insertion proximale du chef long du muscle triceps brachial : le tubercule",
   "Insertions du muscle brachial : humérus et ulna (avec une expansion vers le radius",
   "Le chef court du muscle biceps brachial s’insère sur le processus coracoïde",
   "Le muscle biceps brachial se termine sur la partie postérieure du tubercule radial",
   "Le muscle coraco-brachial est adducteur et fléchisseur du bras sur l’épaule",
   "Le muscle brachial est fléchisseur de l’avant-bras",
   "Inversion des muscles brachial et biceps brachial",
   "Inversion des chefs court et long du biceps brachial",
   "Inversion des muscles brachial et coraco-brachial",
   "Confusion entre les noms des processus : coracoïde, coronoïde, acromial"
  ]
 },
 "12": {
  "auto": true,
  "of": 6,
  "parts": [
   {
    "t": "Arthrologie",
    "p": "1-2"
   },
   {
    "t": "Anatomie fonctionnelle",
    "p": "3"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "4"
   }
  ],
  "blank": {
   "what": "les 7 notions récurrentes au concours de ce chapitre (encadré du TutAnat), une par ligne",
   "max": 7
  },
  "recall": {
   "cols": [
    "Surfaces ou repères",
    "Moyens d'union ou rapports",
    "Piège"
   ]
  },
  "tut": 5,
  "traps": [
   {
    "t": "Faux : « La tubérosité radiale s’articule avec l’incisure radiale de l’ulna » → la circonférence articulaire radiale s’articule avec l’incisure radiale de l’ulna",
    "ref": "QCM 1E"
   },
   {
    "t": "Faux : « Il existe une capsule articulaire englobant l’extrémité distale de l’humérus et les extrémités proximales du radius et… » → imprécis ! L’extrémité distale de l’humérus comprend les épicondyles or la capsule",
    "ref": "QCM 2A"
   },
   {
    "t": "Faux : « Le faisceau moyen du ligament collatéral ulnaire est tendu de l’épicondyle médial à la face médiale du processus… » → vers la face médiale du processus coronoïdien",
    "ref": "QCM 4A"
   },
   {
    "t": "Faux : « L’axe de rotation se situe entre l’incisure trochléaire et la surface cartilagineuse distale du radius. 331 6/ » → elle se situe entre les deux têtes des os de l’avant-bras (tête radiale proximale et tête",
    "ref": "QCM 5E"
   }
  ],
  "mnemos": [],
  "notions": [
   "La circonférence articulaire du radius est articulée avec l’incisure radiale de l’ulna",
   "La capsule articulaire du coude n’englobe pas les épicondyles",
   "Le ligament annulaire maintient l’articulation radio-ulnaire proximale et entoure la",
   "Le ligament carré participe à l’articulation radio-ulnaire proximale et le ligament",
   "Au cours de la pronosupination, la tête radiale tourne dans le ligament annulaire",
   "Des muscles jouent un rôle important dans la pronosupination mais ils seront traités",
   "Egalement, des vaisseaux et nerfs sont présents au niveau du coude et ont des"
  ]
 },
 "13": {
  "auto": true,
  "of": 23,
  "parts": [
   {
    "t": "Début du chapitre",
    "p": "1"
   },
   {
    "t": "Myologie de l’avant-bras : loge antérieure",
    "p": "2-6"
   },
   {
    "t": "Myologie de l’avant-bras : loge postérieure",
    "p": "7-9"
   },
   {
    "t": "Myologie de l’avant-bras : loge latérale",
    "p": "10-11"
   },
   {
    "t": "Appareils fléchisseur et extenseur des doigts",
    "p": "12"
   },
   {
    "t": "Passage des tendons des muscles de l’avant-bras",
    "p": "13"
   },
   {
    "t": "Aspects myologiques de la prono-supination",
    "p": "14-15"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "16"
   }
  ],
  "blank": {
   "what": "les 16 notions récurrentes au concours de ce chapitre (encadré du TutAnat), une par ligne",
   "max": 16
  },
  "recall": {
   "cols": [
    "Insertions",
    "Innervation",
    "Action"
   ]
  },
  "tut": 20,
  "traps": [
   {
    "t": "Faux : « Le muscle long fléchisseur du pouce permet la flexion de la phalange distale sur la phalange moyenne » → le pouce n’a pas de phalange moyenne, seulement une proximale (P1) et une",
    "ref": "QCM 3B"
   },
   {
    "t": "Faux : « Le muscle court extenseur du pouce s’insère sur la base du premier métacarpien » → on confond avec le long abducteur du I, ici le court extenseur du I se termine sur la",
    "ref": "QCM 5A"
   },
   {
    "t": "Faux : « L’extenseur ulnaire du carpe est innervé par le nerf ulnaire » → c’est un piège, il est innervé par le nerf radial mais le fléchisseur ulnaire du carpe lui",
    "ref": "QCM 6D"
   },
   {
    "t": "Faux : « Les muscles court et long extenseurs radiaux du carpe ont une terminaison commune » → long extenseur radial du carpe sur M2, court extenseur radial du carpe sur M3",
    "ref": "QCM 9D"
   },
   {
    "t": "Faux : « Le faisceau superficiel du muscle supinateur contourne le col du radius » → on dit qu’il contourne le radius, c’est tout. C’est le faisceau profond qui contourne le",
    "ref": "QCM 10B"
   },
   {
    "t": "Faux : « Le muscle court fléchisseur du pouce permet la flexion de P2 sur P1 du pouce » → premièrement le muscle court fléchisseur du pouce est un muscle intrinsèque de la",
    "ref": "QCM 11B"
   },
   {
    "t": "Faux : « Les muscles extenseurs propre du I et du V ont une terminaison commune avec le muscle extenseur commun des doigts » → pas le muscle extenseur propre du I, mais le muscle extenseur propre du II",
    "ref": "QCM 13C"
   },
   {
    "t": "Faux : « Il passe dans le canal carpien » → il est dans la loge postérieure donc c’est impossible car le canal carpien se trouve",
    "ref": "QCM 20A"
   }
  ],
  "mnemos": [],
  "notions": [
   "Le muscle rond pronateur fait partie du groupe des épicondyliens médiaux",
   "Le muscle fléchisseur radial du carpe fait partie du groupe des épicondyliens médiaux",
   "C’est le muscle fléchisseur superficiel des doigts qui se divise en 2 languettes au",
   "C’est le plan superficiel du muscle fléchisseur superficiel des doigts qui forme une",
   "C’est le plan profond du muscle fléchisseur superficiel des doigts qui est digastrique",
   "Le muscle fléchisseur ulnaire du carpe ne passe PAS dans le canal carpien",
   "Le muscle long fléchisseur du pouce passe dans le canal carpien",
   "Le muscle fléchisseur profond des doigts est innervé par le nerf ulnaire SEULEMENT",
   "Les épicondyliens latéraux (plan superficiel de la loge postérieure) sont innervés",
   "Le muscle brachio-radial est fléchisseur de l’avant-bras",
   "Les fléchisseurs font tous partie du plan antérieur SAUF le muscle brachio-radial",
   "Le plan postérieur ne comporte que des extenseurs EXCEPTÉ le muscle long",
   "L’intégralité des muscles des plans postérieur et latéral sont innervés par le nerf radial",
   "Les notions les plus importantes à maîtriser sont les innervations, les insertions",
   "Mémorise bien les muscles supinateurs et pronateurs (rond pronateur ++)",
   "Chapitre 13 – Muscles de l’avant-bras"
  ]
 },
 "14": {
  "auto": true,
  "of": 13,
  "parts": [
   {
    "t": "Début du chapitre",
    "p": "1-3"
   },
   {
    "t": "Myologie de la main (muscles intrinsèques)",
    "p": "4-7"
   },
   {
    "t": "Gaines séreuses et ostéofibreuses des doigts",
    "p": "8"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "9"
   }
  ],
  "blank": {
   "what": "les 8 notions récurrentes au concours de ce chapitre (encadré du TutAnat), une par ligne",
   "max": 8
  },
  "recall": {
   "cols": [
    "Surfaces ou repères",
    "Moyens d'union ou rapports",
    "Piège"
   ]
  },
  "tut": 10,
  "traps": [
   {
    "t": "Faux : « Le rétinaculum des fléchisseurs est tendu distalement entre l’os trapézoïde et le crochet de l’os hamatum » → le tubercule du trapèze et le crochet de l’os hamatum",
    "ref": "QCM 2D"
   },
   {
    "t": "Faux : « Le ligament triangulaire est tendu de la styloïde ulnaire et la styloïde radiale » → entre la styloïde ulnaire et le bord inférieur de l’incisure ulnaire du radius",
    "ref": "QCM 3C"
   },
   {
    "t": "Faux : « Le muscle opposant du I permet la flexion, l’abduction et la rotation latérale de la première colonne » → rotation interne et non latérale, le reste est vrai",
    "ref": "QCM 7A"
   },
   {
    "t": "Faux : « Le tendon fléchisseur profond se termine en 2 tendons latéraux sur P3 des doigts II à V » → un tendon médian, contrairement au fléchisseur superficiel",
    "ref": "QCM 8B"
   }
  ],
  "mnemos": [],
  "notions": [
   "Les insertions des muscles intrinsèques de la main sont moins importantes que celles des",
   "Le condyle carpien est composé du scaphoïde, du lunatum et du triquetrum",
   "L’articulation trapézoMC est en selle et permet des mouvements dans toutes les",
   "Le nerf ulnaire permet d’écarter et de rapprocher les doigts (muscles interosseux",
   "Le nerf médian permet l’opposition du pouce (muscle opposant du I) +++",
   "Le nerf ulnaire innerve tous les muscles hypothénariens",
   "Le nerf ulnaire innerve les 3e et 4e lombricaux (dits « ulnaires »)",
   "Chapitre 14 – Poignet et main"
  ]
 },
 "15": {
  "auto": true,
  "of": 17,
  "parts": [
   {
    "t": "Origine, constitution et situation",
    "p": "1-2"
   },
   {
    "t": "Branches terminales",
    "p": "3-8"
   },
   {
    "t": "Branches collatérales",
    "p": "9-10"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "11"
   }
  ],
  "blank": {
   "what": "les 15 notions récurrentes au concours de ce chapitre (encadré du TutAnat), une par ligne",
   "max": 15
  },
  "recall": {
   "cols": [
    "Origine",
    "Trajet ou rapports",
    "Branches ou territoire"
   ]
  },
  "tut": 15,
  "traps": [
   {
    "t": "Faux : « Le nerf radial se divise en deux rameaux superficiel sensitif et profond moteur dans la gouttière bicipitale médiale » → gouttière bicipitale latérale, le reste est VRAI",
    "ref": "QCM 6E"
   },
   {
    "t": "Faux : « Le nerf axillaire permet l’abduction en innervant le muscle deltoïde et l’adduction en innervant le grand rond » → il n’innerve pas le grand rond, mais le petit rond et permet donc la rotation latérale du",
    "ref": "QCM 8D"
   },
   {
    "t": "Faux : « Le nerf cutané médial du bras innerve sensitivement les parties médiale, antéro-médiale et postéro- médiale du bras,… » → c’est un piège, le nerf cutané médial du bras n’innerve pas la face antérieure de",
    "ref": "QCM 9B"
   },
   {
    "t": "Faux : « Le nerf dorsal de la scapula innerve les muscles supra et infra-épineux » → les muscles rhomboïdes et le levator scapulae. Les muscles supra et infra-épineux",
    "ref": "QCM 13A"
   },
   {
    "t": "Faux : « Un patient ne semble pas sentir une piqûre dans la région postérieure de son bras, le nerf cutané médial de… » → le nerf radial, car le nerf cutané médial de l’avant-bras innerve sensitivement la zone",
    "ref": "QCM 15E"
   }
  ],
  "mnemos": [],
  "notions": [
   "Globalement, ce qui tombe le plus souvent ce sont les origines des nerfs (médian, radial, ulnaire",
   "Le nerf ulnaire provient des racines C8 et T1",
   "Le nerf médian naît des faisceaux latéral et médial",
   "Le nerf axillaire provient des racines C5 et C6, il naît du faisceau postérieur. +++",
   "Le nerf radial provient des racines C6 à T1, il naît du faisceau postérieur",
   "Le nerf musculo-cutané provient des racines C5 et C6, il naît du faisceau latéral",
   "Les racines C5 à T1 composent le plexus brachial",
   "Le tronc moyen est formé par C7",
   "Le tronc inférieur est formé par C8 et T1",
   "Le nerf radial est le nerf de l’extension",
   "Le nerf radial se divise au niveau de la gouttière bicipitale latérale",
   "Le nerf ulnaire passe en arrière de l’épicondyle médial de l’humérus. +++",
   "Le nerf axillaire passe dans l’espace axillaire latéral",
   "Le nerf médian permet l’opposition du pouce",
   "Chapitre 15 – Plexus brachial"
  ]
 },
 "16": {
  "auto": true,
  "of": 23,
  "parts": [
   {
    "t": "Début du chapitre",
    "p": "1-7"
   },
   {
    "t": "Bras, avant-bras, poignet et main",
    "p": "8-15"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "16"
   }
  ],
  "blank": {
   "what": "les 10 notions récurrentes au concours de ce chapitre (encadré du TutAnat), une par ligne",
   "max": 10
  },
  "recall": {
   "cols": [
    "Origine",
    "Trajet ou rapports",
    "Branches ou territoire"
   ]
  },
  "tut": 20,
  "traps": [
   {
    "t": "Faux : « Sa paroi latérale est concave en dehors » → sa paroi médiale est concave en dedans",
    "ref": "QCM 1E"
   },
   {
    "t": "Faux : « Elle est comprise entre la paroi latérale du thorax et la scapula » → entre la paroi latérale du thorax et l’humérus",
    "ref": "QCM 2E"
   },
   {
    "t": "Faux : « La veine céphalique provient d’un sillon entre le muscle deltoïde et le muscle subscapulaire » → entre le deltoïde et le grand pectoral (sillon delto-pectoral)",
    "ref": "QCM 5A"
   },
   {
    "t": "Faux : « L’espace axillaire latéral se situe entre le tendon long biceps brachial médialement et le col huméral chirurgical… » → tendon long triceps brachial médialement, le reste est vrai",
    "ref": "QCM 6B"
   },
   {
    "t": "Faux : « L’espace axillaire médial est limité en bas par le grand rond, en haut par le petit rond, médialement par le muscle… » → c’est l’espace axillaire latéral ça, l’espace axillaire médial est limité latéralement par le",
    "ref": "QCM 8E"
   },
   {
    "t": "Faux : « Il traverse le canal carpien » → le canal brachial puis la loge de Guyon, pas le canal carpien +++",
    "ref": "QCM 10B"
   },
   {
    "t": "Faux : « Elle donne l’artère interosseuse » → c’est l’artère ulnaire qui la donne",
    "ref": "QCM 12D"
   },
   {
    "t": "Faux : « Son rameau hypothénarien est moteur » → rameau thénarien moteur !",
    "ref": "QCM 13A"
   },
   {
    "t": "Faux : « Son rameau palmaire profond participe à l’arcade palmaire dorsale » → l’arcade palmaire profonde",
    "ref": "QCM 14B"
   },
   {
    "t": "Faux : « Il passe en arrière de l’épicondyle latéral » → il revient en avant de l’épicondyle latéral",
    "ref": "QCM 16B"
   },
   {
    "t": "Faux : « L’arcade palmaire profonde donne les artères digitales palmaires communes » → elle donne les artères métacarpiennes palmaires, c’est l’arcade palmaire superficielle",
    "ref": "QCM 17A"
   },
   {
    "t": "Faux : « L’artère interosseuse provient de l’artère brachiale » → l’artère ulnaire donne l’artère interosseuse",
    "ref": "QCM 19C"
   }
  ],
  "mnemos": [],
  "notions": [
   "Il faut bien connaître le contenant (constituants des parois) et savoir quels vaisseaux",
   "Les éléments qui passent dans l’espace axillaire latéral +++ : NERF axillaire (et non",
   "La veine chemine en dedans de l’artère qui chemine en dedans du plexus brachial au",
   "La veine céphalique se draine dans la veine axillaire, elle se situe entre le deltoïde et le",
   "Le nerf radial sort de la fosse axillaire par la fente huméro-tricipitale",
   "Le nerf ulnaire passe en arrière de l’épicondyle médial et passe dans la loge de Guyon, pas",
   "L’artère radiale passe dans le fond de la tabatière anatomique",
   "L’arcade palmaire profonde est formée par l’artère radiale et le rameau profond de",
   "L’arcade palmaire superficielle est formée par l’artère ulnaire et le rameau superficiel de",
   "Chapitre 16 – Vaisseaux et nerfs"
  ]
 },
 "17": {
  "auto": true,
  "of": 23,
  "parts": [
   {
    "t": "Début du chapitre",
    "p": "1-11"
   },
   {
    "t": "Face exopelvienne ou externe de l’os coxal",
    "p": "12-13"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "14"
   }
  ],
  "blank": {
   "what": "les 22 notions récurrentes au concours de ce chapitre (encadré du TutAnat), une par ligne",
   "max": 22
  },
  "recall": {
   "cols": [
    "Surfaces ou repères",
    "Moyens d'union ou rapports",
    "Piège"
   ]
  },
  "tut": 25,
  "traps": [
   {
    "t": "Faux : « Le pubis est en position supérieure » → le pubis est en position antéroinférieure",
    "ref": "QCM 1E"
   },
   {
    "t": "Faux : « La symphyse pubienne permet au bassin d’acquérir sa rigidité » → la symphyse pubienne assure une certaine mobilité au bassin",
    "ref": "QCM 2D"
   },
   {
    "t": "Faux : « L'os coxal est marqué de plusieurs reliefs dont l'épine ischiatique en avant » → l'épine ischiatique est en arrière",
    "ref": "QCM 3A"
   },
   {
    "t": "Faux : « La crête iliaque délimite l'ouverture supérieure du bassin » → la crête iliaque ne délimite rien du tout",
    "ref": "QCM 4D"
   },
   {
    "t": "Faux : « Le promontoire se situe au-dessus du disque L5-S1 » → le promontoire se situe en-dessous du disque L5-S1",
    "ref": "QCM 5A"
   },
   {
    "t": "Faux : « L'articulation coxo-fémorale fait le lien entre le membre inférieur et le coccyx » → entre la ceinture pelvienne (= os coxaux) et le membre inférieur",
    "ref": "QCM 6C"
   },
   {
    "t": "Faux : « Le muscle iliaque s’insère sur la face exopelvienne de l'os coxal » → il s’insère sur la fosse iliaque médiale, donc sur la face endopelvienne",
    "ref": "QCM 7A"
   },
   {
    "t": "Faux : « La grande échancrure sciatique se situe en dessous de la petite échancrure sciatique » → la grande échancrure est située au-dessus de la petite échancrure",
    "ref": "QCM 8A"
   },
   {
    "t": "Faux : « Le muscle obturateur va venir s’insérer sur le pourtour du foramen obturé en laissant la membrane obturatrice libre » → il s’insère aussi sur la membrane obturatrice",
    "ref": "QCM 9C"
   },
   {
    "t": "Faux : « Le ligament falciforme est le ligament le plus puissant » → c'est le ligament sacro-épineux qui est le plus puissant",
    "ref": "QCM 10A"
   },
   {
    "t": "Faux : « Le muscle obturateur médial passe sous le ligament sacro-épineux et en arrière du ligament sacro-tubéral » → il passe en avant du ligament sacro-tubéral",
    "ref": "QCM 11C"
   },
   {
    "t": "Faux : « Le muscle piriforme divise la petite échancrure sciatique en 2 : le canal sus-piriforme et le canal sous-piriforme » → il divise la grande échancrure sciatique",
    "ref": "QCM 12C"
   },
   {
    "t": "Faux : « Le nerf ischiatique est le nerf essentiel du membre inférieur et sort par la petite échancrure sciatique » → par la grande échancrure sciatique, le reste est juste !",
    "ref": "QCM 13C"
   },
   {
    "t": "Faux : « Les racines sacrées de S1 à S4 sortent au-dessus de la vertèbre qui porte le même numéro » → en-dessous de la vertèbre de même numéro",
    "ref": "QCM 15E"
   },
   {
    "t": "Faux : « Il passe en arrière de l’aileron sacré » → en avant de l’aileron sacré !",
    "ref": "QCM 16D"
   },
   {
    "t": "Faux : « Les branches pubo-ischiatique et ilio-ischiatique délimitent l’acétabulum » → l’acétabulum est délimité par les branches ilio-ischiatique et ilio-pubienne",
    "ref": "QCM 17A"
   }
  ],
  "mnemos": [],
  "notions": [
   "La ligne arquée (ou innominée) est visible sur la face ENDOPELVIENNE",
   "Le foramen obturé n’est pas totalement fermé. En effet, le canal du foramen obturé",
   "L’épine du pubis et l’éminence ilio-pubienne sont des reliefs situés sur la branche iliopubienne",
   "Le ligament sacro-ISCHIATIQUE EST PLUS LONG que le ligament sacro-ÉPINEUX",
   "Le muscle piriforme se termine sur le sommet du GRAND TROCHANTER et c’est un",
   "Le muscle obturateur interne est un rotateur LATÉRAL",
   "Le muscle obturateur externe contourne le COL DU FÉMUR EN-DESSOUS",
   "Le nerf ischiatique sort du bassin par la grande échancrure sciatique EN AVANT DU",
   "MUSCLE PIRIFORME et passe en arrière du muscle obturateur médial, carré fémoral",
   "La surface quadrilatère est une zone d’insertion du muscle obturateur MÉDIAL",
   "Le muscle obturateur MÉDIAL passe par la PETITE échancrure sciatique",
   "L’épine sciatique délimite les 2 échancrures sciatiques",
   "Il n’y a que 4 paires de foramens sacrés et 5 racines sacrées",
   "Plexus sacré: S1, S2, S3 + tronc lombo-sacré",
   "Plexus lombal : L2, L3, L4",
   "Plexus pudendal: S2, S3, S4",
   "La fosse acétabulaire est non cartilagineuse",
   "Éléments de la face endopelvienne",
   "Éléments de la face exopelvienne",
   "Ligne arquée (innominée)",
   "Sillon supra-acétabulaire",
   "Chapitre 17 – Ceinture pelvienne"
  ]
 },
 "18": {
  "auto": true,
  "of": 13,
  "parts": [
   {
    "t": "Début du chapitre",
    "p": "1-3"
   },
   {
    "t": "Fémur",
    "p": "4-6"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "7"
   }
  ],
  "blank": {
   "what": "les 6 notions récurrentes au concours de ce chapitre (encadré du TutAnat), une par ligne",
   "max": 6
  },
  "recall": {
   "cols": [
    "Surfaces ou repères",
    "Moyens d'union ou rapports",
    "Piège"
   ]
  },
  "tut": 12,
  "traps": [],
  "mnemos": [],
  "notions": [
   "La zone extra capsulaire est plus étendue en arrière qu’en avant",
   "Au niveau de l’acétabulum, le ligament transverse de l’acétabulum ferme l’incisure",
   "Le muscle psoas-iliaque (fléchisseur du tronc et de la hanche) s'insère sur le petit",
   "Le labrum est intra-articulaire",
   "Le muscle vaste latéral s’insère sur la base antérieure du grand trochanter",
   "Chapitre 18 – Articulation"
  ]
 },
 "19": {
  "auto": true,
  "of": 10,
  "parts": [
   {
    "t": "Cours",
    "p": "1-6"
   }
  ],
  "blank": {
   "what": "tout ce que tu sais du chapitre, partie par partie",
   "max": 6
  },
  "recall": {
   "cols": [
    "Origine",
    "Trajet ou rapports",
    "Branches ou territoire"
   ]
  },
  "tut": 10,
  "traps": [
   {
    "t": "Faux : « Le muscle pectiné passe dans un plan antérieur (ventral) par rapport au paquet vasculonerveux crural (fémoral) » → le pectiné passe, avec le long adducteur dans un plan postérieur (en-dessous) du paquet",
    "ref": "QCM 1B"
   },
   {
    "t": "Faux : « 3 veines se drainent dans la crosse de la veine grande saphène : la veine épigastrique superficielle, la veine… » → 4 veines se drainent dans la crosse de la veine grande saphène : la veine épigastrique",
    "ref": "QCM 2A"
   },
   {
    "t": "Faux : « Le muscle ilio-psoas passe en arrière de l’articulation coxo-fémorale pour s’insérer sur le petit trochanter » → en avant de l’articulation coxo-fémorale pour s’insérer sur le petit trochanter (c’est bien le «",
    "ref": "QCM 3B"
   },
   {
    "t": "Faux : « La veine grande saphène dessine une crosse où des vaisseaux superficiels s’abouchent. Cette veine provient de la veine… » → la veine grande saphène se jette dans la veine fémorale ! Attention au sens (encore) !",
    "ref": "QCM 4A"
   },
   {
    "t": "Faux : « Le plan superficiel du pli de l’aine est appelé triangle de Scarpa » → aTTENTION, c’est le plan profond du creux inguinal qui est appelé triangle de Scarpa !",
    "ref": "QCM 5A"
   },
   {
    "t": "Faux : « L’artère épigastrique superficielle est une collatérale de l’artère profonde de cuisse » → l’artère épigastrique superficielle est une collatérale de l’artère fémorale",
    "ref": "QCM 6C"
   },
   {
    "t": "Faux : « Les muscles Sartorius, pectiné et long adducteur sont constitutifs du plancher du triangle de Scarpa » → plancher du triangle de Scarpa : ILIO-PSOAS (et non Sartorius), pectiné et long adducteur",
    "ref": "QCM 7A"
   },
   {
    "t": "Faux : « Le ligament inguinal est tendu de l’épine iliaque antéro-inférieure à l’épine du pubis » → il est tendu de l’épine iliaque antéro-SUPÉRIEURE à l’épine du pubis",
    "ref": "QCM 8A"
   },
   {
    "t": "Faux : « Les lymphonoeuds profonds du triangle de Scarpa sont très importants car ils sont facilement palpables » → ce sont les lymphonoeuds superficiels qui sont facilement palpables (je sais, piège vicieux…)",
    "ref": "QCM 9B"
   },
   {
    "t": "Faux : « En passant sous le ligament inguinal, l’artère iliaque interne devient l’artère fémorale » → l’artère iliaque EXTERNE devient l’artère fémorale",
    "ref": "QCM 10A"
   }
  ],
  "mnemos": [],
  "notions": []
 },
 "20": {
  "auto": true,
  "of": 11,
  "parts": [
   {
    "t": "Cours",
    "p": "1-4"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "5"
   }
  ],
  "blank": {
   "what": "les 8 notions récurrentes au concours de ce chapitre (encadré du TutAnat), une par ligne",
   "max": 8
  },
  "recall": {
   "cols": [
    "Insertions",
    "Innervation",
    "Action"
   ]
  },
  "tut": 14,
  "traps": [
   {
    "t": "Faux : « Les 3 lignes glutéales de la fosse iliaque latérale limitent 3 champs au niveau desquels s’insèrent 2 muscles glutéaux » → c'est l'inverse !! 2 lignes limitent 3 champs où s'insèrent 3 muscles glutéaux",
    "ref": "QCM 1A"
   },
   {
    "t": "Faux : « Le muscle piriforme est horizontal et parallèle au ligament sacro-ischiatique et sort du bassin par la grande… » → parallèle au ligament sacro-épineux. Visualisez !!",
    "ref": "QCM 3C"
   },
   {
    "t": "Faux : « Le pédicule vasculo-nerveux glutéal supérieur et inférieur passe par le canal sus-piriforme » → aTTENTION !! Le pédicule vasculo-nerveux glutéal sup passe par le canal sus- piriforme",
    "ref": "QCM 6A"
   },
   {
    "t": "Faux : « Le nerf pudendal interne est issu du plexus sacral » → le nerf pudendal est issu du plexus PUDENDAL",
    "ref": "QCM 7C"
   },
   {
    "t": "Faux : « Le muscle obturateur médial contourne la face inférieure de la tubérosité ischiatique » → le muscle obturateur médial passe par la petite échancrure ischiatique donc au-dessus",
    "ref": "QCM 11A"
   },
   {
    "t": "Faux : « Le muscle semi-membraneux se termine au niveau de la patte d’oie » → c’est le semi-tendineux qui se termine au niveau de la patte d’oie (tqt ça va venir)",
    "ref": "QCM 14C"
   }
  ],
  "mnemos": [],
  "notions": [
   "Le muscle grand glutéal a pour terminaison la ligne âpre sur le tubercule glutéal et non pas le grand",
   "Le muscle moyen glutéal se termine sur la face latérale du grand trochanter",
   "Le muscle petit glutéal se termine sur la face antérieure du grand trochanter",
   "Le muscle obturateur latéral (ou externe) passe sous puis en arrière du col fémoral",
   "Le nerf sciatique ne passe PAS en arrière du muscle piriforme ! Il passe en avant puis en dessous du",
   "Le nerf cutané postérieur de la cuisse est satellite du nerf ischiatique",
   "Le muscle biceps-fémoral est satellite du nerf sciatique",
   "Chapitre 20 – Région glutéale"
  ]
 },
 "21": {
  "auto": true,
  "of": 19,
  "parts": [
   {
    "t": "Début du chapitre",
    "p": "1-7"
   },
   {
    "t": "Vascularisation et innervation",
    "p": "8-10"
   },
   {
    "t": "Loge postérieure",
    "p": "11-12"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "13"
   }
  ],
  "blank": {
   "what": "les 16 notions récurrentes au concours de ce chapitre (encadré du TutAnat), une par ligne",
   "max": 16
  },
  "recall": {
   "cols": [
    "Insertions",
    "Innervation",
    "Action"
   ]
  },
  "tut": 14,
  "traps": [
   {
    "t": "Faux : « Le muscle court adducteur est plus profond que le grand adducteur » → le muscle court adducteur est plus profond que le LONG adducteur",
    "ref": "QCM 5B"
   },
   {
    "t": "Faux : « Le faisceau supérieur du grand adducteur est horizontal et s’insère sur la partie latérale de la branche ischio-pubienne » → il s’insère sur la partie médiale de la branche ischio-pubienne",
    "ref": "QCM 7C"
   },
   {
    "t": "Faux : « Le muscle gracilis se termine dans la région de la patte d’oie, à la face antéro-latérale du tibia » → face antéro-médiale du tibia",
    "ref": "QCM 8C"
   },
   {
    "t": "Faux : « En franchissant le hiatus du grand adducteur, la veine fémorale devient la veine poplitée » → la veine POPLITEE devient la veine FEMORALE. Attention au sens !!",
    "ref": "QCM 9B"
   },
   {
    "t": "Faux : « Au niveau du triangle de Scarpa, la veine fémorale pré-croise l’artère fémorale et se retrouve en avant dans le canal… » → c’est l’artère qui pré-croise la veine !!!!! à retenir absolument !!",
    "ref": "QCM 10B"
   },
   {
    "t": "Faux : « Les deux artères circonflexes participent à l’innervation du col et de la tête du fémur » → elles participent à la VASCULARISATION de la tête et du col du fémur (autre piège",
    "ref": "QCM 11A"
   },
   {
    "t": "Faux : « Le muscle biceps fémoral se termine dans la région de la patte d’oie » → le muscle biceps fémoral se termine sur la tête de la fibula et non dans la zone de la",
    "ref": "QCM 13A"
   }
  ],
  "mnemos": [],
  "notions": [
   "Le muscle Sartorius a pour origine l'épine iliaque antéro-supérieure",
   "Le tendon direct du muscle droit fémoral a pour origine l'épine iliaque antéro-inférieure. Le muscle quadriceps est un extenseur de la jambe",
   "Le muscle pectiné est adducteur de la cuisse",
   "Au niveau de la cuisse, le muscle court adducteur est plus dorsal que le muscle long",
   "Muscles innervés par les nerfs musculaire médial, obturateur et ischiatique",
   "Au niveau du triangle de Scarpa, l'artère fémorale pré-croise la veine fémorale et se retrouve",
   "L'artère profonde de cuisse passe entre le muscle pectiné et le muscle long adducteur",
   "L'artère circonflexe postérieure (médiale) passe entre le muscle pectiné et le muscle ilio-",
   "La première artère perforante passe entre les faisceaux du court adducteur",
   "L'artère circonflexe postérieure (médiale) passe en dessous puis en arrière du col fémoral",
   "L'artère circonflexe antérieure (latérale) passe en avant du col fémoral",
   "Le muscle semi-tendineux est le plus postérieur de la loge postérieure de la cuisse",
   "Le muscle semi-membraneux est le plus médial de la loge postérieure de la cuisse",
   "Les muscles de la patte d'oie sont les muscles Sartorius, gracilis, et semi-tendineux",
   "Les muscles de la patte d'oie se terminent en avant du ligament collatéral médial du genou",
   "Chapitre 21 – Loges de la cuisse"
  ]
 },
 "22": {
  "auto": true,
  "of": 17,
  "parts": [
   {
    "t": "Cours",
    "p": "1-12"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "13"
   }
  ],
  "blank": {
   "what": "l'essentiel de chaque partie : ",
   "max": 6
  },
  "recall": {
   "cols": [
    "Surfaces ou repères",
    "Moyens d'union ou rapports",
    "Piège"
   ]
  },
  "tut": 9,
  "traps": [
   {
    "t": "Faux : « La trochlée fémorale est asymétrique avec une joue médiale plus large et plus saillante que la joue latérale » → la joue latérale est plus large et plus saillante que la joue médiale",
    "ref": "QCM 1B"
   },
   {
    "t": "Faux : « En arrière du fémur, l’insertion de la capsule articulaire à distance du pôle supérieur des condyles forme le… » → en avant du fémur, l’insertion de la capsule articulaire à distance du pôle supérieur de",
    "ref": "QCM 2A"
   },
   {
    "t": "Faux : « La tubérosité tibiale est le lieu d’insertion du quadriceps pour permettre l’extension de la jambe » → la tubérosité tibiale est le lieu de terminaison du ligament patellaire",
    "ref": "QCM 3C"
   },
   {
    "t": "Faux : « A la face postérieure du tibia, le muscle poplité s’insère sous la crête du soléaire » → à la face postérieure du tibia, le muscle poplité s’insère au-dessus de la crête du muscle",
    "ref": "QCM 4A"
   },
   {
    "t": "Faux : « Le ménisque latéral est moins mobile car il adhère au ligament collatéral latéral » → le ménisque latéral est mobile car il n’est pas fixé au ligament collatéral latéral",
    "ref": "QCM 5A"
   },
   {
    "t": "Faux : « Le ligament poplité oblique constitue le tendon récurrent du muscle semi-tendineux » → le ligament poplité oblique constitue le tendon récurant du muscle semi-membraneux",
    "ref": "QCM 7A"
   },
   {
    "t": "Faux : « Le muscle poplité contourne en arrière l’articulation du genou en superficie du ligament collatéral fibulaire » → le muscle poplité contourne en arrière l’articulation du genou en profondeur du",
    "ref": "QCM 8B"
   },
   {
    "t": "Faux : « Le rétinaculum patellaire latéral est tendu de la face latérale de la patella jusqu’au-dessous du ligament collatéral… » → attention il se termine au-dessus du ligament collatéral latéral",
    "ref": "QCM 9B"
   }
  ],
  "mnemos": [],
  "notions": []
 },
 "23": {
  "auto": true,
  "of": 9,
  "parts": [
   {
    "t": "Cours",
    "p": "1-4"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "5"
   }
  ],
  "blank": {
   "what": "l'essentiel de chaque partie : ",
   "max": 6
  },
  "recall": {
   "cols": [
    "Origine",
    "Trajet ou rapports",
    "Branches ou territoire"
   ]
  },
  "tut": 10,
  "traps": [
   {
    "t": "Faux : « Le triangle supérieur est limité par les muscles gastrocnémiens » → le triangle supérieur est limité par les muscles ischio-jambiers",
    "ref": "QCM 1B"
   },
   {
    "t": "Faux : « L’artère poplitée est plus superficielle que le nerf ischiatique » → l’artère poplitée est plus profonde que le nerf ischiatique, dans l’ordre (du",
    "ref": "QCM 2D"
   },
   {
    "t": "Faux : « Le nerf fibulaire commun est satellite du gastrocnémien médial » → le nerf fibulaire commun est satellite du biceps fémoral",
    "ref": "QCM 3A"
   },
   {
    "t": "Faux : « Le nerf tibial chemine en avant des vaisseaux poplités dont il est satellite » → le nerf tibial chemine en arrière des vaisseaux poplités dont il est satellite",
    "ref": "QCM 4B"
   },
   {
    "t": "Faux : « La veine poplitée draine la veine grande saphène » → la veine poplitée draine la veine petite saphène",
    "ref": "QCM 5A"
   },
   {
    "t": "Faux : « La veine petite saphène est satellite du nerf tibial » → la veine petite saphène est satellite du nerf cutané sural médial",
    "ref": "QCM 6C"
   },
   {
    "t": "Faux : « Le pédicule vasculo-nerveux de la fosse poplitée est en contact en avant avec le ligament soléaire » → le pédicule vasculo-nerveux de la fosse poplitée est en contact en avant avec",
    "ref": "QCM 7C"
   },
   {
    "t": "Faux : « Les artères tibiales antérieures et postérieures passent ensuite en arrière du muscle soléaire dans son arcade… » → les artères tibiales antérieures et postérieures passent ensuite en avant du",
    "ref": "QCM 8B"
   }
  ],
  "mnemos": [],
  "notions": [
   "Chapitre 23 – Fosse poplitée"
  ]
 },
 "24": {
  "auto": true,
  "of": 23,
  "parts": [
   {
    "t": "Ostéologie de la jambe",
    "p": "1-4"
   },
   {
    "t": "La musculature de la jambe",
    "p": "5-10"
   },
   {
    "t": "Vaisseaux et nerfs de la jambe",
    "p": "11-14"
   },
   {
    "t": "Ostéologie du pied",
    "p": "15-16"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "17-19"
   }
  ],
  "blank": {
   "what": "les 8 notions récurrentes au concours de ce chapitre (encadré du TutAnat), une par ligne",
   "max": 8
  },
  "recall": {
   "cols": [
    "Insertions",
    "Innervation",
    "Action"
   ]
  },
  "tut": 10,
  "traps": [
   {
    "t": "Faux : « Les cavités glénoïdes médiale et latérale sont toutes 2 convexes » → médiale = concave, latérale = convexe",
    "ref": "QCM 2A"
   },
   {
    "t": "Faux : « Le tibia est formé de 4 faces qui donnent des loges : postérieure, antérieure, antéro-médiale et antéro- latérale » → 3 faces qui donnent 3 loges de la jambe",
    "ref": "QCM 4A"
   },
   {
    "t": "Faux : « Le muscle plantaire est satellite du gastrocnémien latéral dans sa partie proximale et distale » → sa partie proximale est satellite du muscle gastrocnémien latéral MAIS sa partie distale",
    "ref": "QCM 8A"
   },
   {
    "t": "Faux : « Le muscle soléaire s’insère sur le plateau tibial sur la crête du soléaire » → sur la fibula, sur la crête du soléaire",
    "ref": "QCM 9A"
   }
  ],
  "mnemos": [],
  "notions": [
   "Insertion du muscle long fléchisseur des orteils",
   "Terminaison du muscle tibial postérieur",
   "Terminaison et action du muscle tibial antérieur",
   "Innervation du muscle long extenseur des orteils",
   "Trajet et action du muscle long fibulaire",
   "Vascularisation de la loge postérieure : trajet, rapports",
   "Artère tibiale postérieure, antérieure, fibulaire : trajet, rapports, terminaisons",
   "Terminaison du nerf fibulaire profond"
  ]
 },
 "25": {
  "auto": true,
  "of": 14,
  "parts": [
   {
    "t": "OSTÉOLOGIE DU PIED",
    "p": "1-4"
   },
   {
    "t": "FACE LATERALE DE LACHEVILLE",
    "p": "5-6"
   },
   {
    "t": "FACE MEDIALE DE LA CHEVILLE",
    "p": "7-8"
   },
   {
    "t": "ARTICULATION SOUS-TALIENNE",
    "p": "9"
   },
   {
    "t": "Notions récurrentes au concours",
    "p": "10"
   }
  ],
  "blank": {
   "what": "les 17 notions récurrentes au concours de ce chapitre (encadré du TutAnat), une par ligne",
   "max": 17
  },
  "recall": {
   "cols": [
    "Surfaces ou repères",
    "Moyens d'union ou rapports",
    "Piège"
   ]
  },
  "tut": 9,
  "traps": [
   {
    "t": "Faux : « Le rétinaculum est tendu entre la malléole tibiale et le talus » → entre la malléole tibiale et le calcanéum",
    "ref": "QCM 2B"
   },
   {
    "t": "Faux : « Le ligament calcanéo-cuboïdien ventral est aussi appelé ligament en haie » → ligament calcanéo-cuboïdien ventral = ligament plantaire",
    "ref": "QCM 4A"
   },
   {
    "t": "Faux : « Chaque orteil possède trois phalanges à l’exception du 5e » → à l’exception du 1er orteil",
    "ref": "QCM 5A"
   },
   {
    "t": "Faux : « Le quatrième métatarsien s’articule avec le naviculaire » → avec le cuboïde, aucun métatarsien ne s’articule avec le naviculaire",
    "ref": "QCM 6C"
   },
   {
    "t": "Faux : « Les os du tarse antérieur sont superposés » → les os du tarse antérieur (os cuboïde, os naviculaire, 3 os cunéiformes) sont",
    "ref": "QCM 8A"
   },
   {
    "t": "Faux : « L’interligne de Chopart (tarso-métatarsien) sépare le tarse antérieur du métatarse » → le tarse antérieur est séparé du métatarse par l’interligne de LISFRANC (tarsométatarsien)",
    "ref": "QCM 9A"
   }
  ],
  "mnemos": [],
  "notions": [
   "Le quatrième métatarsien ne s’articule pas avec l’os naviculaire",
   "L’os naviculaire est articulé avec les trois os cunéiformes",
   "Le calcanéum est articulé en avant avec l’os cuboïde",
   "Le deuxième métatarsien ne s’articule pas avec l’os cuboïde",
   "La trochlée du talus est plus large en avant qu’en arrière",
   "Le sustentaculum talis n’est pas développé sur la face médiale du talus",
   "L’os cunéiforme intermédiaire est le plus petit",
   "La surface articulaire postérieure de la face supérieure du calcanéum est appelée",
   "Le cuboïde ne présente pas de sillon livrant passage au tendon du muscle court",
   "Dans la gouttière rétro-malléolaire latérale, le tendon du muscle court fibulaire",
   "Le ligament deltoïdien n’est pas inséré sur le col du talus",
   "Le ligament calcanéo-naviculaire plantaire n’est pas situé dans le sinus du tarse",
   "Le sustentaculum tali reçoit des fibres du ligament médial de l’articulation de la",
   "Le muscle tibial postérieur ne s’insère pas sur le bord libre du sustentaculum tali",
   "La base du ligament bifurqué (en Y) n’est pas insérée sur le talus",
   "Le ligament calcanéo-naviculaire plantaire (ligament glénoïdien) soutient la tête",
   "Chapitre 25 – Cheville et pied"
  ]
 },
 "26": {
  "auto": true,
  "of": 6,
  "parts": [
   {
    "t": "Début du chapitre",
    "p": "1"
   },
   {
    "t": "LOGE LATERALE ET MEDIALE",
    "p": "2"
   },
   {
    "t": "LOGE MOYENNE",
    "p": "3-4"
   }
  ],
  "blank": {
   "what": "l'essentiel de chaque partie : Début du chapitre, LOGE LATERALE ET MEDIALE, LOGE MOYENNE",
   "max": 6
  },
  "recall": {
   "cols": [
    "Insertions",
    "Innervation",
    "Action"
   ]
  },
  "tut": 5,
  "traps": [
   {
    "t": "Faux : « Le nerf tibial postérieur n’est pas responsable de l’innervation de la voûte plantaire » → il est responsable de l’innervation de la voûte plantaire (via ses rameaux calcanéens)",
    "ref": "QCM 1B"
   },
   {
    "t": "Faux : « Le faisceau transverse de l’adducteur de l’hallux se termine sur le sésamoïde médial » → c’est le faisceau oblique de l’adducteur de l’hallux qui se termine sur le sésamoïde",
    "ref": "QCM 2B"
   },
   {
    "t": "Faux : « La deuxième phalange de chaque orteil sert de terminaison pour le long fléchisseur correspondant à l’orteil considéré » → le long fléchisseur de l’hallux se termine certes sur la deuxième phalange de l’hallux",
    "ref": "QCM 3A"
   },
   {
    "t": "Faux : « Le court fléchisseur des orteils est profond par rapport au long fléchisseur des orteils » → le court fléchisseur des orteils est superficiel par rapport au long fléchisseur des orteils",
    "ref": "QCM 4A"
   },
   {
    "t": "Faux : « L’adducteur de l’hallux écarte l’hallux de l’axe du pied » → l’adducteur de l’hallux rapproche l’hallux de l’axe du pied",
    "ref": "QCM 5A"
   }
  ],
  "mnemos": [],
  "notions": []
 }
};
