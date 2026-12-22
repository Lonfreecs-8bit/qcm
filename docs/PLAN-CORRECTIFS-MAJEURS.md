# QCM Pro ! : plan de correction des 6 points majeurs

> **État au 22 décembre 2026 : appliqué.** Serveur mis à jour (migration `qcm_v11_plafonds_et_code_groupe`), app publiée (`qcm-trainer-v32`). Graphe `graphify` à jour. Restent la recette sur vrais appareils (§ 5) et le contrôle de l'adresse IP depuis deux réseaux.
>
> Copie des tables avant mise à jour : schéma privé `qcm_backup_20261222` dans Supabase, à supprimer après la recette (`drop schema qcm_backup_20261222 cascade;`).
>
> Écarts avec le plan : la section serveur s'appelle v11 (v10 existait déjà), et la relecture finale a ajouté sept corrections (commit `8444a13`).
>
> **Pour un agent :** exécuter tâche par tâche avec `superpowers:executing-plans`. Les cases `- [ ]` servent au suivi.

**Objectif :** réparer la synchro, supprimer les pertes de données silencieuses et fermer les trois failles (stockage serveur, import piégé, exclusion contournable), sans casser les données ni les appareils existants.

**Approche :** deux lots indépendants. Le lot A (front, GitHub Pages) traite les points 1, 2, 3 et 5. Le lot B (serveur, `schema.sql`, plus un bouton d'administration) traite les points 4 et 6. Chaque correctif arrive avec le test qui aurait détecté le problème.

**Technique :** JavaScript natif en modules ES, sans build ; IndexedDB ; service worker ; PostgreSQL (Supabase) ; `node --test`.

**Base :** commit `7713846`. Les numéros de ligne valent pour ce commit ; en cas d'écart, chercher le texte cité.

---

## 1. Synthèse

| # | Point majeur | Cause racine | Décision | Tâche |
|---|---|---|---|---|
| 1 | Synchro iPad ↔ Mac en échec permanent | `sync.js:109` utilise `DB`, inexistant dans ce module | `C.DB`, plus un test de bout en bout | A1 |
| 2 | Épreuve en cours perdue | `saveExam()` n'a qu'un emplacement, écrasé par duel et course | Ranger l'épreuve dans une pile, la rendre après | A2 |
| 3 | Données perdues si le stockage est bloqué | `db.js:16` passe en mémoire sans prévenir | 3 essais, puis bandeau permanent | A3 |
| 5 | Une base piégée exécute du code | `tut.ch` non contrôlé et non échappé (`learn.js:120`) | Contrôle à l'entrée, échappement, CSP | A4 |
| 4 | Serveur saturable par n'importe qui | Aucun plafond dans `qcm_sync_put` ni `qcm_create_group` | Plafond total et quotas par connexion | B1 |
| 6 | Exclusion contournable | Le ban vise la clé, que l'on recrée ; le code du groupe est fixe | Renouveler le code à chaque exclusion | B2 |

**Ordre :** A1 seul, tout de suite (une ligne, service en panne). Puis B1 et B2 (failles accessibles à distance), puis A4, A2, A3.

### Ce qui est déjà prouvé

Un prototype complet a été monté sur une copie jetable du dépôt, avec PostgreSQL 16 et Chromium :

- 243 tests sur 243 réussis, y compris les 5 tests SQL ignorés d'habitude ;
- les tests de synchro échouent bien si l'on remet l'ancienne ligne ;
- un examen interrompu par un duel est rendu avec ses réponses et son chrono ;
- le fichier piégé, qui exécutait du code avant, n'en exécute plus ;
- `schema.sql` passe sur une base neuve, sur une base existante avec données, deux fois de suite, et après un retour arrière.

**Pas prouvé :** le vrai serveur Supabase (surtout l'en-tête d'adresse IP, voir B1), Safari, et un vrai iPad. La recette du § 5 couvre ces points.

## 2. Contraintes globales

- Aucune dépendance ni étape de build.
- Aucune migration destructive : ni changement de `VERSION` dans `db.js`, ni suppression de colonne, de table ou de boîte.
- `schema.sql` reste relançable sans risque.
- Compatibilité croisée : ancien front avec nouveau serveur, et l'inverse.
- Textes en français, tutoiement, code d'erreur `E-…` pour toute nouvelle erreur.
- Tout nouveau fichier JS est ajouté à `FILES` dans `sw.js`, et `CACHE` est incrémenté à chaque mise en ligne.
- Après modification du code : `graphify update .` (règle du `CLAUDE.md`, sur un poste où graphify est installé).

## 3. Cas limites à surveiller

| Situation | Comportement attendu | Vérifié par |
|---|---|---|
| Réponse donnée pendant une synchro | Conservée | A1, test 2 |
| Réponses anciennes venues de l'autre appareil | Aussi envoyées au groupe | A1, `oldestTs` |
| App fermée au milieu d'un duel | L'épreuve rangée n'est pas perdue | A2, test de pile et `load()` |
| Promo entière sur le même wifi | Pas bloquée par les quotas | B1, plafonds larges et recette |
| Copie en ligne trop grosse, serveur plein | On peut toujours la réduire | B1, test 1 |

---

## 4. Tâches

### Préparation

- [ ] Exporter une sauvegarde complète **sur chaque appareil** (Réglages → Synchro et sauvegarde → Exporter tout). La synchro étant en panne, chacun détient peut-être des réponses uniques.
- [ ] `git fetch origin main && git switch -c fix/a1-synchro origin/main`
- [ ] `npm test` : 224 réussis, 5 ignorés, 0 échec.
- [ ] Pour le lot B, préparer une base locale jetable :

```bash
initdb -D ~/qcmpg -A trust -U postgres
pg_ctl -D ~/qcmpg -o "-p 5544 -k /tmp -c listen_addresses=" -w start
export PGHOST=/tmp PGPORT=5544 PGUSER=postgres PGDATABASE=qcm QCM_PG=1
psql -d postgres -c "create role anon" -c "create role authenticated"
createdb qcm && psql -v ON_ERROR_STOP=1 -f supabase/schema.sql
```

---

### Tâche A1 : réparer la synchro (point 1)

**Fichiers :** `sync.js:103-133`, `cloud.js` (avant `resetCursor`), `app.js` (`afterSync`), `sw.js`. Créer `tests/sync-run.test.js`.

**Interfaces produites :** `afterSync({ attemptsChanged, oldestTs })` avec `oldestTs: number | null` ; `Cloud.rewindCursor(ts): Promise<void>`.

**Pourquoi c'est passé inaperçu :** `merge()` est testée, mais jamais `run()` ni `apply()`, et le `catch` final transforme la `ReferenceError` en « erreur ». Il faut donc corriger la ligne **et** tester la chaîne entière.

**Effet de bord à traiter en même temps :** une fois la synchro réparée, des réponses plus anciennes que le curseur du groupe vont arriver. Sans recul du curseur, elles ne partiraient jamais au groupe.

- [ ] **Étape 1. Écrire le test**, avec deux faux appareils (stockage en mémoire : `kvGet`, `kvSet`, `getAll`, `sessAll`, `transact`) et un faux serveur qui gère `rev` :

```js
test('deux appareils : tout arrive des deux côtés, un seul exemplaire', async () => {
  const srv = server(), code = Sync.newCode();
  const ipad = device([{ itemId: 'a', ts: 1, score: 1 }]);
  const mac = device([{ itemId: 'b', ts: 5, score: 0 }, { itemId: 'a', ts: 1, score: 1 }]);
  assert.equal((await use(ipad, srv, code)).ok, true); assert.equal(srv.puts, 1);
  assert.equal((await use(mac, srv, code)).ok, true);
  assert.equal((await use(ipad, srv, code)).ok, true);
  for (const d of [ipad, mac]) assert.deepEqual(d.st.attempts.map(a => a.itemId).sort(), ['a', 'b']);
  assert.deepEqual(ipad.calls.at(-1), { attemptsChanged: true, oldestTs: 5 });
});
```

`use(appareil, serveur, code)` appelle `Sync.disable()`, puis `Sync.init({ DB, rpc, afterSync })`, puis `Sync.enable(code)`. `calls` note les arguments reçus par `afterSync`. Définir `navigator.onLine = true` avec `Object.defineProperty(globalThis, 'navigator', …)`.

Second test, « réponse donnée pendant la synchro : conservée » : ajouter une réponse `live` au stockage au moment où `sessAll()` est appelé (donc après la lecture de `attempts`), puis vérifier que `a`, `b` et `live` sont présents.

- [ ] **Étape 2.** `node --test tests/sync-run.test.js` : 2 échecs attendus.
- [ ] **Étape 3. Corriger `sync.js:109`** :

```diff
-  for (const a of await DB.getAll('attempts')) if (…)
+  for (const a of await C.DB.getAll('attempts')) if (…)
```

- [ ] **Étape 4. Transmettre la plus ancienne réponse reçue** (fin de `apply`) :

```js
const got = [...merged.attempts.filter(a => !la.has(akey(a))), ...merged.tf.filter(t => !lt.has(tkey(t)))].map(x => x.ts);
if (changed) await C.afterSync({ attemptsChanged, oldestTs: got.length ? got.reduce((m, t) => Math.min(m, t), Infinity) : null });
```

Ne pas écrire `Math.min(...got)` : cela échoue sur un très grand historique.

- [ ] **Étape 5. Reculer le curseur** (`cloud.js`). L'envoi au groupe est sans doublon côté serveur, donc rejouer est sans risque :

```js
export async function rewindCursor(ts) {
  if (!ident || !Number.isFinite(ts)) return;
  for (const k of ['syncCursor', 'syncCursorTF']) { const c = (await DB.kvGet(k)) || 0; if (ts < c) await DB.kvSet(k, ts); }
  ST.pending = await countPending(); emit(); scheduleSync(1500);
}
```

Dans `app.js`, au début de `afterSync` : `if (oldestTs != null) await Cloud.rewindCursor(oldestTs);`

- [ ] **Étape 6.** Passer `CACHE` à `qcm-trainer-v32`, puis `npm test` : 226 réussis, 5 ignorés.
- [ ] **Étape 7.** `git commit -m "Synchro : correction de l'écriture locale et test de bout en bout"`
- [ ] **Étape 8.** Mettre en ligne sans attendre la suite, puis faire la recette 1 (§ 5).

---

### Tâche A2 : ne plus jamais perdre une épreuve en cours (point 2)

**Fichiers :** créer `examguard.js` et `tests/examguard.test.js` ; modifier `app.js`, `group.js:374` et `group.js:383`, `sw.js`.

**Choix :** une simple confirmation avant un duel protégerait mal, et elle serait dangereuse pour une course (départ automatique, chaque seconde compte). On **range** donc l'épreuve en cours et on la rend ensuite. La confirmation ne sert que pour l'abandon volontaire.

**Règles**
- Solo et duel : le chrono s'arrête (`pausedAt`), et le code de reprise existant recale déjà l'heure de fin.
- Course : l'horloge du serveur continue, rien n'est modifié.
- Lancer un duel pendant une course active : refusé avec un message.

**Interfaces produites (`examguard.js`, fonctions pures) :**

```js
export const PARK_KEY = 'examParked';                 // clé kv : tableau d'épreuves, la dernière rangée sort la première
export function answered(p)                           // → number : questions avec au moins une case cochée
export function park(pending, stack = [], now)        // → nouvelle pile
export function unpark(stack = [])                    // → { pending, stack }
export const liveRace = (p, now)                      // → boolean : course dont l'heure de fin n'est pas passée
export const exportable = (pending, stack = [])       // → épreuve à sauvegarder, jamais une course, ou null
```

Une entrée sans `endAt` ou sans tableau `ids` est ignorée.

- [ ] **Étape 1. Écrire les tests** :

```js
const solo = { ids: ['a', 'b'], picked: { a: ['A'], b: [] }, endAt: 9000 };
const duel = { ids: ['c'], endAt: 9000, duel: 'd1' }, race = { ids: ['d'], endAt: 9000, race: 'r1' };

// ranger puis rendre
let s = park(solo, [], 100); assert.equal(s[0].pausedAt, 100);
s = park(duel, s, 200);
let r = unpark(s); assert.equal(r.pending.duel, 'd1');
r = unpark(r.stack); assert.deepEqual(r.pending.picked, solo.picked);
// course jamais mise en pause ; pause existante gardée
assert.equal(park(race, [], 100)[0].pausedAt, undefined);
assert.equal(park({ ...solo, pausedAt: 50 }, [], 100)[0].pausedAt, 50);
// données abîmées
assert.deepEqual(unpark([null, { endAt: 1 }]), { pending: null, stack: [] });
// divers
assert.equal(answered(solo), 1);
assert.equal(liveRace(race, 100), true); assert.equal(liveRace(race, 9001), false);
assert.equal(exportable(race, [solo]), solo);
```

- [ ] **Étape 2.** Écrire `examguard.js`, l'ajouter à `FILES`, tests au vert.
- [ ] **Étape 3. Ajouter dans `app.js`** (avant `saveExam`). Une transaction unique évite de perdre l'épreuve si l'app se ferme au milieu :

```js
async function parkPending() {
  if (!S.pending) return;
  S.parked = Guard.park(S.pending, S.parked); S.pending = null;
  await DB.transact([{ store: 'kv', put: S.parked, key: Guard.PARK_KEY }, { store: 'kv', del: 'examSession' }]);
}
async function closePending() {   // ferme l'épreuve courante et rend la précédente
  const r = Guard.unpark(S.parked);
  await DB.transact([{ store: 'kv', put: r.stack, key: Guard.PARK_KEY },
    r.pending ? { store: 'kv', put: r.pending, key: 'examSession' } : { store: 'kv', del: 'examSession' }]);
  S.parked = r.stack; S.pending = r.pending; return r.pending;
}
```

- [ ] **Étape 4. Brancher partout où `examSession` est écrit ou supprimé** (`grep -n "examSession" app.js`) :

| Endroit | Changement |
|---|---|
| `load()` | Lire `S.parked` ; si `S.pending` est vide et la pile non vide, appeler `closePending()` |
| `startDuel` | Devient `async` ; si `Guard.liveRace(S.pending)`, toast « Termine d'abord ta course en cours. » et `go('exam')` ; sinon `await parkPending()` avant de créer la session |
| `startRace` | `await parkPending()` après la vérification des QCM ; retirer `S.pending = null` |
| `startExamSession` (QCM introuvables) | `closePending()` au lieu de la suppression |
| `deleteSessions` (`pending-exam`) | `closePending()` |
| `finishExam` | `closePending()` ; si une épreuve revient, toast « Ton épreuve mise en pause t'attend dans Examen. » |
| Remise à zéro | Ajouter `Guard.PARK_KEY` aux clés supprimées |
| `exportBackup` | `pending: Guard.exportable(S.pending, S.parked)` |

- [ ] **Étape 5. Abandon en deux touchers** (`#drop`) : le premier affiche « Confirmer : perdre N réponse(s) », ou « Appuie encore pour confirmer » si N = 0, avec la classe `ko`. Le bouton revient à son texte d'origine après 4 s. Le second appelle `closePending()` : si une épreuve revient, `viewExam()` ; sinon, lancer un nouvel examen.
- [ ] **Étape 6. Corriger les deux textes de `group.js`** : « sera abandonné » devient « sera mis en pause, puis te sera rendu ».
- [ ] **Étape 7. Vérifier dans le navigateur** : répondre à une question d'examen, lancer un duel, le terminer. Attendu : l'écran Examen propose de reprendre, avec la réponse et un chrono qui n'a pas couru pendant le duel.
- [ ] **Étape 8.** `npm test`, puis `git commit -m "Examen : l'épreuve en cours est mise en pause puis rendue"`

---

### Tâche A3 : stockage bloqué, prévenir au lieu de perdre (point 3)

**Fichiers :** `db.js:5-20`, `app.js` (avant `load`), `errors.js`, `style.css`, `tests/errors.test.js`.

**Trois défauts dans l'ouverture actuelle :**
1. aucun nouvel essai, alors qu'un échec peut être passager ;
2. `onblocked` est traité comme un échec, alors qu'il signifie « un autre onglet va fermer la base » ;
3. si la base se ferme en cours d'usage, les écritures suivantes échouent sans rien dire.

**Interfaces produites :** `DB.open(lost?: () => void): Promise<'indexeddb' | 'memoire'>` et `DB.openError(): string`.

- [ ] **Étape 1. Réécrire `open()`** :
  - 3 essais au plus, espacés de 300 puis 600 ms, chacun limité à 4 s ;
  - plus de gestionnaire `onblocked` ;
  - une connexion qui arrive après le délai est refermée ;
  - `onversionchange` et `onclose` passent en mode mémoire et appellent `lost()`.
- [ ] **Étape 2. Ajouter l'erreur `E-DB-MEM`** à `TABLE` : « Le stockage du navigateur est bloqué : rien n'est enregistré. » / « Quitte la navigation privée, ferme les autres onglets de l'app, puis recharge. » Dans `tests/errors.test.js`, vérifier `known('E-DB-MEM') === true`.
- [ ] **Étape 3. Ajouter `memoryBar()` dans `app.js`**, appelée après `DB.open(memoryBar)` et par `lost` :
  - ne fait rien en mode `indexeddb` ou si `#membar` existe déjà ;
  - `role="alert"`, en haut de tous les écrans, sans bouton pour la fermer ;
  - texte : « **Rien n'est enregistré pour l'instant.** Le stockage du navigateur est bloqué (navigation privée ?). Tes données déjà enregistrées ne sont pas effacées. » ;
  - boutons « Réessayer » (recharge) et « Exporter » (`exportBackup(false)`) ;
  - avertissement du navigateur à la fermeture si `S.attempts > 0` ;
  - `Errors.log('E-DB-MEM', DB.openError())`.
- [ ] **Étape 4. Style** `.membar` : `position: sticky; top: 0; z-index: 85`, fond `var(--ko)`, texte blanc, marge haute avec `env(safe-area-inset-top)`.
- [ ] **Étape 5. Vérifier trois cas dans le navigateur** :

| Cas | Comment | Attendu |
|---|---|---|
| Stockage bloqué | Remplacer `IDBFactory.prototype.open` par une fonction qui lève `SecurityError`, avant le chargement | Bandeau présent |
| Normal | Rien | Pas de bandeau |
| Base fermée en cours d'usage | Dans la console, `indexedDB.open('qcm-trainer', 3)` | Bandeau apparaît |

> Le troisième cas fait passer la base locale en version 3, que l'app ne saura plus ouvrir. À faire uniquement dans un profil de navigateur jetable.

- [ ] **Étape 6.** `git commit -m "Stockage : nouveaux essais et bandeau si rien n'est enregistré"`

---

### Tâche A4 : import de base sûr (point 5)

**Fichiers :** `validate.js`, `app.js` (`load`), `learn.js:120`, `reports.js:194`, `index.html`. Créer `tests/import-safe.test.js`.

**Trois barrières, car chacune peut être oubliée un jour :** contrôle à l'entrée, échappement à l'affichage, puis CSP pour bloquer l'exécution si les deux premières cèdent.

**Interfaces produites (`validate.js`) :** `cleanItem(it)`, `cleanChapters(list)`, `cleanBlocks(obj)`. Elles nettoient sans refuser : un QCM au chapitre invalide est importé « Non classé ».

| Champ | Règle |
|---|---|
| `tut.ch`, `chapters[].n` | Entier de 1 à 999 (texte `"12"` accepté et converti), sinon retiré |
| `tut.name`, `chapters[].name` | Texte, 200 caractères au plus |
| `blk`, `src`, `exam` | Texte, 120 caractères au plus |
| `n` | Nombre, ou texte de 12 caractères au plus |
| `flags` | Tableau, sinon retiré |
| Clés de `blocks` | `^[\w-]{1,32}$`, sinon retirées |

- [ ] **Étape 1. Écrire les tests** :

```js
for (const bad of ['9"><img src=x onerror=alert(1)>', -1, 1.5, {}, [], 1e9])
  assert.equal('ch' in ch({ ch: bad, name: 'x' }), false);
assert.equal(ch({ ch: '12', name: 'Genou' }).ch, 12);
assert.deepEqual(cleanChapters([{ n: 3, name: 'a' }, { n: '<b>', name: 'b' }, null]).map(c => c.n), [3]);
assert.deepEqual(cleanBlocks({ mi: 'Membre inférieur', '"><': 'x' }), { mi: 'Membre inférieur' });
```

`ch(tut)` passe un QCM valide portant ce `tut` dans `validateBase` et renvoie le `tut` obtenu.

- [ ] **Étape 2. Brancher le nettoyage à deux endroits** : dans `validateBase` (`items.push(cleanItem(it))`, ce qui couvre aussi les sauvegardes via `planImport`), et dans `load()` pour les bases **déjà** importées, y compris `meta.blocks` et `meta.chapters`.
- [ ] **Étape 3. Échapper `learn.js:120`** : `<option value="${esc(c)}"`.
- [ ] **Étape 4. Retirer le seul gestionnaire en ligne du projet** (`reports.js:194`, `onkeydown="…"`), que la CSP bloquerait. Le remplacer dans `bindSettings` :

```js
root.querySelector('label[for="rb-f"]').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } };
```

- [ ] **Étape 5. Ajouter la CSP** juste après `<meta charset>` :

```html
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'sha256-g1ru42rN16a4wI3lS5qX77Tuu6gatFoHMo1tE2+RWLs='; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' data: https://*.supabase.co; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'">
```

- L'empreinte est celle du script en ligne actuel. Modifier ce script, même d'une espace, oblige à la recalculer.
- `style-src 'unsafe-inline'` est nécessaire : l'app écrit beaucoup d'attributs `style`.
- `data:` dans `connect-src` sert à l'éditeur de dessin du profil.
- Un serveur hors `supabase.co` devra être ajouté ici : le noter dans `config.js`.

- [ ] **Étape 6. Tester la CSP automatiquement** : dans le même fichier de test, recalculer l'empreinte SHA-256 du premier `<script>` de `index.html`, vérifier qu'elle figure dans la CSP, et que `script-src` ne contient pas `unsafe`.
- [ ] **Étape 7. Vérifier dans le navigateur** : importer une base dont un `tut.ch` contient `<img src=x onerror="window.__xss=1">`, ouvrir Recherche, puis tous les écrans du menu. Attendu : `window.__xss` vaut `undefined` et la console ne montre aucun message « Content Security Policy ».
- [ ] **Étape 8.** `git commit -m "Import : contrôle des champs de la base et politique de contenu"`

---

### Tâche B1 : plafonner le serveur (point 4)

**Fichiers :** `supabase/schema.sql` (fonctions existantes et section v11 à la fin), `errors.js`. Créer `tests/quota-sql.test.js`.

**Options écartées**
- *Réserver la synchro aux membres d'un groupe* : casserait l'usage solo et l'anonymat des boîtes.
- *Purger les vieilles boîtes* : une boîte peut être la dernière copie d'une personne qui a perdu son appareil.
- *Passer par une Edge Function* : une pièce de plus à déployer et à surveiller, sans gain nécessaire ici.

**Plafonds** (table `qcm_limits`, une ligne, modifiable sans redéploiement) :

| Limite | Valeur | Raison |
|---|---|---|
| Total des copies | 300 Mo | L'offre gratuite donne 500 Mo pour toute la base ; le reste protège les groupes |
| Octets ajoutés, par connexion et par jour | 100 Mo | Une promo peut partager un wifi |
| Nouvelles boîtes, par connexion et par jour | 20 | Idem |
| Nouveaux groupes, par connexion et par jour | 10 | Usage réel : un par promo |
| Entrées dans un groupe, par connexion et par jour | 80 | Deux groupes pleins |
| Nouveaux groupes, tous confondus, par jour | 300 | Filet si l'adresse est falsifiée |
| Réponses par membre | 200 000 | Autre voie de remplissage |

**Vie privée :** l'adresse IP n'est jamais stockée, seulement une empreinte salée, supprimée au premier appel passé un délai d'un jour plein.

**Limite assumée :** avec beaucoup d'adresses, un attaquant peut encore atteindre les 300 Mo. Les nouvelles copies sont alors refusées, mais la base reste utilisable et aucune donnée n'est perdue. Ajuster ou nettoyer relève du § 6.

- [ ] **Étape 1. Écrire les tests**. Chaque appel fixe d'abord l'adresse : `set_config('request.headers', '{"cf-connecting-ip":"1.1.1.1"}', false)`, puis `set role anon`.

| Test | Attendu |
|---|---|
| Total à 1 000 : boîte de 600, puis une autre de 500 | `server_full` |
| Même boîte : passer à 1 001, à 1 000, puis à 10 | `server_full`, accepté, accepté |
| 21e boîte du jour, même adresse | `rate_limited` |
| Même moment : mise à jour d'une boîte existante, ou autre adresse | accepté |
| 1 000 octets par jour : 900, puis 200 | `rate_limited` |
| 11e groupe du jour, même adresse | `rate_limited` |
| Appel direct de `_qcm_quota`, `_qcm_room`, ou lecture de `qcm_limits`, `qcm_quota` en `anon` | `permission denied` |
| Recherche de l'adresse en clair dans `qcm_quota` | 0 ligne |

- [ ] **Étape 2. Ajouter la section v11 à la fin de `schema.sql`** :

```sql
create table if not exists qcm_limits (
  id boolean primary key default true check (id),
  sync_total bigint not null default 300000000,
  ip_bytes bigint not null default 100000000,
  ip_box int not null default 20, ip_group int not null default 10, ip_join int not null default 80,
  day_group int not null default 300,
  salt uuid not null default gen_random_uuid()
);
insert into qcm_limits default values on conflict do nothing;
create table if not exists qcm_quota (day date not null, kind text not null, who text not null, used bigint not null default 0, primary key (day, kind, who));
alter table qcm_sync add column if not exists size bigint;
update qcm_sync set size = octet_length(blob) where size is distinct from octet_length(blob);
alter table qcm_sync alter column size set default 0, alter column size set not null;
alter table qcm_limits enable row level security; alter table qcm_quota enable row level security;
revoke all on qcm_limits, qcm_quota from anon, authenticated;

-- Empreinte de la connexion ; null si l'en-tête manque : seuls les plafonds globaux s'appliquent alors.
create or replace function _qcm_who() returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare h jsonb; ip text;
begin
  h := nullif(current_setting('request.headers', true), '')::jsonb;
  ip := coalesce(nullif(h ->> 'cf-connecting-ip', ''), nullif(btrim(split_part(h ->> 'x-forwarded-for', ',', 1)), ''));
  if ip is null then return null; end if;
  return encode(sha256(convert_to(ip || (select salt::text from qcm_limits), 'UTF8')), 'hex');
end $$;

-- Au-delà du plafond, l'exception annule toute la requête, compteur compris.
create or replace function _qcm_quota(p_kind text, p_n bigint) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare l qcm_limits; w text := _qcm_who(); u bigint; cap bigint;
begin
  select * into l from qcm_limits;
  cap := case p_kind when 'box' then l.ip_box when 'group' then l.ip_group when 'join' then l.ip_join when 'bytes' then l.ip_bytes end;
  delete from qcm_quota where day < current_date - 1;
  if w is not null then
    insert into qcm_quota values (current_date, p_kind, w, p_n)
      on conflict (day, kind, who) do update set used = qcm_quota.used + excluded.used returning used into u;
    if u > cap then raise exception 'rate_limited'; end if;
  end if;
  if p_kind = 'group' then
    insert into qcm_quota values (current_date, p_kind, '*', p_n)
      on conflict (day, kind, who) do update set used = qcm_quota.used + excluded.used returning used into u;
    if u > l.day_group then raise exception 'rate_limited'; end if;
  end if;
end $$;

-- Le verrou évite que deux envois simultanés passent ensemble sous le plafond.
create or replace function _qcm_room(p_n bigint) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform pg_advisory_xact_lock(hashtext('qcm_sync_room'));
  if (select coalesce(sum(size), 0) from qcm_sync) + p_n > (select sync_total from qcm_limits) then raise exception 'server_full'; end if;
  perform _qcm_quota('bytes', p_n);
end $$;

revoke all on function _qcm_who(), _qcm_quota(text, bigint), _qcm_room(bigint) from public, anon, authenticated;
```

- [ ] **Étape 3. Brancher les contrôles dans les fonctions existantes** :

| Fonction | Ajout |
|---|---|
| `qcm_sync_put`, nouvelle boîte | `_qcm_quota('box', 1)`, `_qcm_room(v_size)`, et `size` dans l'`insert` |
| `qcm_sync_put`, mise à jour | `_qcm_room(v_size - r.size)` seulement si la copie grossit, après le contrôle de clé et de version ; `size = v_size` dans l'`update` |
| `qcm_create_group` | `_qcm_quota('group', 1)` juste avant l'`insert` |
| `qcm_join_group` (**seconde** définition, vers la l. 1223) | `_qcm_quota('join', 1)` avant l'`insert`, pas pour un membre qui se reconnecte |
| `qcm_push_events` | `too_many_events` si le total dépasserait 200 000 |

Avec `v_size bigint := octet_length(p_blob)`. Appeler chaque fonction avec `perform`.

- [ ] **Étape 4. Traduire les erreurs côté app** (`TABLE` et `classify` de `errors.js`) :
  - `server_full` → `E-SYN-FULL` : « Le serveur de synchro est plein. » / « Tes données restent sur cet appareil. Préviens la personne qui gère le serveur Supabase. »
  - `rate_limited` → `E-SYN-RATE` : « Trop de créations depuis cette connexion aujourd'hui. » / « Réessaie demain, ou depuis un autre réseau. »
  - Ajouter aussi `rate_limited` à `ERR` dans `group.js` (création et entrée dans un groupe).
- [ ] **Étape 5.** Charger `schema.sql` **deux fois**, puis `node --test tests/quota-sql.test.js`.
- [ ] **Étape 6.** `git commit -m "Serveur : plafonds de stockage et de créations"`

---

### Tâche B2 : une exclusion qui tient (point 6)

**Fichiers :** `supabase/schema.sql` (`qcm_admin_kick`, section v11), `market.js`, `admin.js`, `cloud.js` (`fetchStats`), `tests/market-flow.test.js:45`, `tests/quota-sql.test.js`.

**Raisonnement :** sans compte nominatif, bannir une personne est impossible : elle recrée une clé en une seconde. Ce que le groupe maîtrise, c'est l'**entrée**. Exclure renouvelle donc le code, et l'ancien lien ne mène plus nulle part. Les autres membres ne voient rien, car ils sont reconnus par leur clé. Le ban de la clé est conservé en complément.

**Limite assumée :** un membre peut redonner le nouveau code à la personne exclue. C'est une question de confiance dans le groupe, pas une faille.

**Interfaces produites :** `qcm_admin_kick` renvoie `{ ok, code }` ; `qcm_admin_rotate_code(p_token) → { ok, code }` ; `Market.api.rotateCode()`.

- [ ] **Étape 1. Écrire le test** : créer un groupe avec chef, Bob et Dan ; exclure Bob.
  - Le code renvoyé respecte `^[A-Z2-9]{6}$` et diffère de l'ancien.
  - Nouvelle clé et ancien code : `group_not_found`.
  - Clé de Bob et nouveau code : `banned`.
  - `qcm_group_stats` de Dan fonctionne et renvoie le nouveau code.
  - `qcm_admin_rotate_code` par Dan : `forbidden` ; par le chef : nouveau code, qui permet d'entrer.
- [ ] **Étape 2. Modifier `qcm_admin_kick`** : `v_code text := _qcm_newcode()`, puis, après la suppression du membre, `update qcm_groups set code = v_code where id = me.group_id;` et renvoyer `'code', v_code`.
- [ ] **Étape 3. Ajouter `qcm_admin_rotate_code`** (section v11) : `security definer`, `search_path` fixé, `_qcm_admin(p_token)`, mise à jour du code, `_qcm_log(…, 'code', 'Code du groupe renouvelé')`. Puis `revoke all … from public` et `grant execute … to anon, authenticated`.
- [ ] **Étape 4. Actualiser le code chez les membres.** Le serveur l'envoie déjà dans `qcm_group_stats`, mais l'app garde l'ancien. Dans `fetchStats` :

```js
if (ident && gs.group && gs.group.code && gs.group.code !== ident.code) {
  ident = { ...ident, code: gs.group.code }; await DB.kvSet('cloud', ident); emit();
}
```

- [ ] **Étape 5. Écran d'administration** (`admin.js`, onglet Membres) :
  - dans la fenêtre d'exclusion : « Le code du groupe change : l'ancien lien d'invitation ne marche plus, pour personne. Les autres membres n'ont rien à faire. » ;
  - après exclusion : « Membre exclu. Nouveau code du groupe : XXXXXX » ;
  - nouvelle section « Code du groupe » avec un bouton « Changer le code » et une confirmation ;
  - dans `market.js` : `rotateCode` dans `api`, et `code: 'code du groupe renouvelé'` dans `ACTION_TEXT`.
- [ ] **Étape 6. Adapter `tests/market-flow.test.js:45`.** Ce test attend `banned` avec l'ancien code, ce qui devient volontairement `group_not_found`. Vérifier les deux : ancien code refusé, puis `g.code` relu dans `qcm_group_stats` et `banned` avec la même clé.
- [ ] **Étape 7. Tout lancer sur une base fraîche** : `node --test --test-concurrency=1` (les tests SQL partagent la base). Attendu : **0 échec et 0 ignoré**.
- [ ] **Étape 8.** `git commit -m "Groupe : renouvellement du code d'invitation"`

---

## 5. Mise en ligne et recette

### Ordre

1. **A1** seul, puis recette 1.
2. **B1 et B2** : le SQL d'abord, le front ensuite. L'ancien front fonctionne avec le nouveau serveur.
3. **A4, A2, A3**, chacun dans sa propre demande de fusion.

### Serveur

- [ ] Supabase → sauvegarder la base. L'offre gratuite n'a pas forcément de sauvegarde automatique : au minimum, exporter `qcm_groups`, `qcm_members`, `qcm_admins` et `qcm_bans`.
- [ ] Mesurer l'existant : `select count(*), pg_size_pretty(sum(octet_length(blob))) from qcm_sync;`
- [ ] Si le total dépasse 200 Mo, prévoir de relever `sync_total` juste après.
- [ ] SQL Editor → coller **tout** `supabase/schema.sql` → Run.
- [ ] Synchroniser un appareil avec une nouvelle réponse, puis lancer `select kind, left(who, 8), used from qcm_quota;`

> **Contrôle décisif.** Une ligne `bytes` avec une empreinte prouve que Supabase transmet bien l'adresse. Vérifier depuis un second réseau (4G) que l'empreinte change. Table vide : l'en-tête manque et seuls les plafonds globaux protègent. Empreinte identique partout : tout le monde partage un quota, relever aussitôt `ip_*` et corriger `_qcm_who()`.

### Front

- [ ] `CACHE` incrémenté, `examguard.js` présent dans `FILES`.
- [ ] Fusion dans `main`, attendre GitHub Pages, ouvrir l'app et toucher « Recharger ».

### Recette sur vrais appareils

| # | Scénario | Attendu |
|---|---|---|
| 1 | iPad : 1 réponse, synchroniser. Mac : synchroniser, 1 réponse, synchroniser. iPad : synchroniser | Même nombre de réponses des deux côtés, aucune erreur |
| 2 | Examen avec 3 réponses, puis duel joué jusqu'au bout | Examen proposé à la reprise, 3 réponses, chrono non décompté |
| 3 | « Abandonner » touché une fois, attendre 5 s | Rien n'est perdu, le bouton est revenu à son texte |
| 4 | Safari, navigation privée | Bandeau si le stockage est bloqué, sinon usage normal |
| 5 | Import de la **vraie** base | Même nombre de QCM et de chapitres qu'avant |
| 6 | Tour de tous les écrans, thème animé et polices | Rien de manquant, aucune erreur CSP |
| 7 | Compte test exclu, puis retour avec nouvelle clé et ancien code | « Code de groupe inconnu » ; les autres membres voient le nouveau code |

## 6. Retour arrière et exploitation

**Front :** `git revert` du commit concerné, **puis incrémenter `CACHE`** (ne jamais revenir à un ancien numéro). Si A2 est annulée, terminer d'abord les épreuves en pause : l'ancienne version ne lit pas `examParked`, mais la clé reste sur l'appareil.

**Serveur :** relancer l'ancien `schema.sql` (`git show 7713846:supabase/schema.sql`). Les tables et la colonne ajoutées restent, sans gêner. Relancer ensuite la nouvelle version recalcule les tailles. Un code de groupe déjà renouvelé ne revient pas en arrière.

**Requêtes utiles :**

```sql
-- place occupée
select count(*) as boites, pg_size_pretty(sum(size)) as total from qcm_sync;
-- plus grosses copies
select left(box, 8) as boite, rev, pg_size_pretty(size) as taille, to_timestamp(updated_ms / 1000) as maj from qcm_sync order by size desc limit 20;
-- relever un plafond
update qcm_limits set sync_total = 400000000;
```

Avant de supprimer une boîte, regarder `rev` et `maj` : une boîte ancienne peut être la seule copie d'une personne.

## 7. Terminé quand

- [ ] Les 6 points sont corrigés et couverts par un test qui échouait avant.
- [ ] `node --test --test-concurrency=1` avec `QCM_PG=1` : 0 échec, 0 ignoré.
- [ ] La recette du § 5 est validée sur un vrai iPad et un vrai Mac.
- [ ] Le contrôle de l'adresse IP est fait sur le vrai serveur.
- [ ] Le README est à jour : section serveur v11, nouveau comportement de l'exclusion, numéro de cache.
- [ ] `graphify update .` est lancé.

**Recommandé ensuite :** une intégration continue GitHub Actions avec un service PostgreSQL et `QCM_PG=1`. Les 5 tests SQL sont ignorés en silence aujourd'hui, et c'est ce genre d'angle mort qui a laissé passer la panne de synchro.

**Hors périmètre :** les points mineurs de l'audit, le code de groupe à 6 caractères (sans limite d'essais ratés) et la triche sur les scores.
