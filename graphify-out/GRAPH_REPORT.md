# Graph Report - qcm  (2026-12-22)

## Corpus Check
- 120 files · ~271,533 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 13 file(s) not represented in the graph (top: .woff2 11, (none) 2)

## Summary
- 2136 nodes · 6133 edges · 74 communities (72 shown, 2 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 204 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1a59a762`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- loot.js
- anim.js
- bgfx.js
- intro-scenes.js
- shop.js
- app.js
- market.js
- sync.js
- layers.js
- suggest.test.js
- cloud.js
- reports.js
- focus.js
- schema.sql
- profile.js
- doudou-brain.js
- find
- guide.js
- themev2.js
- backup.js
- studio.js
- viewSettings
- pipeline.js
- playtime.js
- ref_node_assert
- study.js
- learn.js
- plan.js
- advance
- route
- comboui.js
- viewHome
- pixel.test.js
- qcm_admins
- market-flow.test.js
- record
- history.js
- QCM Pro !
- fsrs.js
- checkEventsNow
- load
- events.js
- group.js
- catalog.js
- colorui.js
- doudou.js
- view
- 4. Tâches
- gamify.js
- qcm_admin_state
- motiv.test.js
- manifest.json
- pdf.js
- qcm_duel_create
- examguard.test.js
- package.json
- db.js
- sw.js
- shopx.js
- qcm_market_items
- qcm_races
- paletteTab
- qcm_admin_market_set
- decodeGif
- learn.test.js
- print.js
- build
- CLAUDE.md
- bands
- Pipelines sur mesure par chapitre
- v10 : état d'avancement (mis à jour le 2026-12-02 à 07:56)
- renderEditor
- guideui.js
- market-sql.test.js

## God Nodes (most connected - your core abstractions)
1. `viewSettings()` - 57 edges
2. `viewHome()` - 47 edges
3. `load()` - 45 edges
4. `qcm_members` - 45 edges
5. `ic()` - 38 edges
6. `route()` - 37 edges
7. `kvSet()` - 33 edges
8. `toast()` - 31 edges
9. `call()` - 29 edges
10. `renderShop()` - 28 edges

## Surprising Connections (you probably didn't know these)
- `Tâche B2 : une exclusion qui tient (point 6)` --references--> `fetchStats()`  [INFERRED]
  docs/PLAN-CORRECTIFS-MAJEURS.md → cloud.js
- `Tâche B1 : plafonner le serveur (point 4)` --references--> `classify()`  [INFERRED]
  docs/PLAN-CORRECTIFS-MAJEURS.md → errors.js
- `Reste à faire sur les couleurs (liste d'origine, voir « FAIT » ci-dessus) (ajouté à 09:0x, à traiter dans la foulée de l'étape 1)` --references--> `applyRoles()`  [INFERRED]
  docs/ROADMAP-v10.md → suggest.js
- `Tâche A3 : stockage bloqué, prévenir au lieu de perdre (point 3)` --references--> `memoryBar()`  [INFERRED]
  docs/PLAN-CORRECTIFS-MAJEURS.md → app.js
- `1. Synthèse` --references--> `saveExam()`  [INFERRED]
  docs/PLAN-CORRECTIFS-MAJEURS.md → app.js

## Import Cycles
- None detected.

## Communities (74 total, 2 thin omitted)

### Community 0 - "loot.js"
Cohesion: 0.07
Nodes (56): accName(), chestCardHTML(), createChest(), lootLine(), mountChest(), openChest(), renderLootSection(), saveChests() (+48 more)

### Community 1 - "anim.js"
Cohesion: 0.17
Nodes (19): A, adaptStep(), configure(), detectRefresh(), drawHud(), due(), ensure(), LADDER (+11 more)

### Community 2 - "bgfx.js"
Cohesion: 0.06
Nodes (24): abyssDraw(), anatomyDraw(), auroraDraw(), beat(), breathDraw(), DD_HEART, doudouDraw(), drawDoudou() (+16 more)

### Community 3 - "intro-scenes.js"
Cohesion: 0.07
Nodes (53): BRAND, hexRgb(), INTRO_OPTS, introPlan(), INTROS, makeAudio(), makeGL(), pickIntro() (+45 more)

### Community 4 - "shop.js"
Cohesion: 0.07
Nodes (69): set(), applyStyle(), addMarketTheme(), adminLevel(), apply(), asDataURL(), banner(), bindSettings() (+61 more)

### Community 5 - "app.js"
Cohesion: 0.05
Nodes (43): ACCENTS, AN_ROWS, applyCorrections(), applyFreezes(), bestNow(), bindSettingsTabs(), blockStats(), brainCtx() (+35 more)

### Community 6 - "market.js"
Cohesion: 0.08
Nodes (53): A, account(), admins(), alertCode(), dialog(), err(), fmtD(), help() (+45 more)

### Community 7 - "sync.js"
Cohesion: 0.08
Nodes (55): bindSync(), syncHTML(), Codes d'erreur : FAIT (09:5x), classify(), describe(), fromSyncState(), init(), known() (+47 more)

### Community 8 - "layers.js"
Cohesion: 0.14
Nodes (26): setDim(), baseOpacity(), bindPointer(), canvasLayer(), E, effect(), FONT_FAMILIES, FONTS (+18 more)

### Community 9 - "suggest.test.js"
Cohesion: 0.17
Nodes (33): ALL_VARS, applyRoles(), build(), clamp(), cleanHex(), cleanRoles(), COLOR_ROLES, colorVars() (+25 more)

### Community 10 - "cloud.js"
Cohesion: 0.11
Nodes (46): afterLocalReset(), call(), CloudError, createGroup(), deviceToken(), doFlushRace(), emit(), enabled() (+38 more)

### Community 11 - "reports.js"
Cohesion: 0.08
Nodes (50): reportsSetHTML(), bindSettings(), BUG_CATS, captureErrors(), CAT_IDS, clip(), decorate(), download() (+42 more)

### Community 12 - "focus.js"
Cohesion: 0.12
Nodes (41): openFocus(), arrived(), avoidRect(), clamp(), clampBox(), draggable(), fromFrac(), getStored() (+33 more)

### Community 13 - "schema.sql"
Cohesion: 0.08
Nodes (16): qcm_admin_log, qcm_admin_log_group, qcm_duel_decline(), qcm_duel_finish(), qcm_duel_list(), qcm_duels, qcm_duels_group, _qcm_log() (+8 more)

### Community 14 - "profile.js"
Cohesion: 0.09
Nodes (45): serverV6(), data(), drawDuels(), fetchAll(), finish(), flush(), homePill(), init() (+37 more)

### Community 15 - "doudou-brain.js"
Cohesion: 0.10
Nodes (32): avg(), blankMemory(), clamp(), DAY, decide(), dk(), emotion(), EMOTIONS (+24 more)

### Community 16 - "find"
Cohesion: 0.14
Nodes (19): find(), aura(), backSprite(), draw(), emblem(), heartMask(), hslHex(), memories() (+11 more)

### Community 17 - "guide.js"
Cohesion: 0.14
Nodes (24): ALL, answerHTML(), esc(), find(), INDEX, lev1(), mil, nice() (+16 more)

### Community 18 - "themev2.js"
Cohesion: 0.11
Nodes (31): base, pixLayer(), BLENDS, cleanExtras(), cleanLayer(), cleanOverrides(), cleanShape(), cleanType() (+23 more)

### Community 19 - "backup.js"
Cohesion: 0.17
Nodes (18): replayState(), akey(), BACKUP_VERSION, better(), planImport(), SCENE_DEFS, mergeReports(), mergeNote() (+10 more)

### Community 20 - "studio.js"
Cohesion: 0.11
Nodes (34): blank(), resize(), bindLayerForm(), bindPixel(), blankPix(), BLEND_NAMES, chip(), commit() (+26 more)

### Community 21 - "viewSettings"
Cohesion: 0.08
Nodes (37): toCSV(), animInfo(), animSetHTML(), bindErrors(), bindFile(), bindPrefRows(), bindSeg(), commands() (+29 more)

### Community 22 - "pipeline.js"
Cohesion: 0.06
Nodes (77): startDaily(), medal(), P, TIER_LABEL, addDays(), buildChapter(), c0(), chapterList() (+69 more)

### Community 23 - "playtime.js"
Cohesion: 0.14
Nodes (30): act(), addSpan(), byDay(), clean(), DAY_CAP, DAY_MS, dayKey(), EST (+22 more)

### Community 24 - "ref_node_assert"
Cohesion: 0.14
Nodes (9): one(), psql(), as(), hex(), join(), mk(), psql(), put() (+1 more)

### Community 25 - "study.js"
Cohesion: 0.10
Nodes (35): bossFxHTML(), examName(), optHtml(), qBodyNode(), renderPanel(), saveNote(), tutConf(), bindNotes() (+27 more)

### Community 26 - "learn.js"
Cohesion: 0.13
Nodes (31): state(), answerTF(), bindDrag(), buildDeck(), chName(), drawTF(), drawTFEnd(), init() (+23 more)

### Community 27 - "plan.js"
Cohesion: 0.14
Nodes (25): addDays(), buildPlan(), cfg(), chapters(), chName(), current(), dkey(), fmtD() (+17 more)

### Community 28 - "advance"
Cohesion: 0.18
Nodes (20): addXp(), advance(), celebrate(), checkBadges(), checkQuests(), checkQuestsNow(), endReveal(), finishExam() (+12 more)

### Community 29 - "route"
Cohesion: 0.13
Nodes (39): bindSheet(), closePending(), deleteSessions(), doudouAction(), dropSession(), go(), goTo(), helpButton() (+31 more)

### Community 30 - "comboui.js"
Cohesion: 0.06
Nodes (63): reward(), screenIn(), event(), clean(), FORTUNE, freqOf(), gauge(), IDLE_RESET_MS (+55 more)

### Community 31 - "viewHome"
Cohesion: 0.15
Nodes (34): ago(), badgesNow(), bossBanner(), clip(), colorFor(), colVar(), esc(), examDays() (+26 more)

### Community 32 - "pixel.test.js"
Cohesion: 0.18
Nodes (21): decodeFrames(), downscale(), ellipse(), fill(), flip(), gridFor(), hx(), layerFromImages() (+13 more)

### Community 33 - "qcm_admins"
Cohesion: 0.11
Nodes (29): _qcm_admin(), qcm_admin_invite_create(), qcm_admin_invite_use(), qcm_admin_kick(), qcm_admin_members(), qcm_admin_rename(), qcm_admin_rescue_create(), qcm_admin_revoke() (+21 more)

### Community 34 - "market-flow.test.js"
Cohesion: 0.27
Nodes (10): age(), call(), events(), J(), L(), run(), sql(), T (+2 more)

### Community 35 - "record"
Cohesion: 0.18
Nodes (14): mondayOf(), record(), fautes(), LETTERS, score(), scoreFromFautes(), ch(), it() (+6 more)

### Community 36 - "history.js"
Cohesion: 0.11
Nodes (33): acc(), add(), bestStreak(), computeStats(), dnum(), filterAttempts(), fin(), leitner() (+25 more)

### Community 37 - "QCM Pro !"
Cohesion: 0.09
Nodes (21): Barème, Ce qui est envoyé, Course d'examen blanc, Données et sauvegarde, Export des signalements (`qcmpro-reports`, version 1), Fonctionnalités, Format de la base (`qcm-base.json`), Installation (+13 more)

### Community 38 - "fsrs.js"
Cohesion: 0.20
Nodes (20): boxOf(), clamp(), d0(), forgetS(), grade(), intervalFor(), nextD(), recallS() (+12 more)

### Community 39 - "checkEventsNow"
Cohesion: 0.21
Nodes (14): checkEventsNow(), currentRoute(), eventData(), homeExtras(), maybeDoudouTip(), navKbd(), playMode(), renderNav() (+6 more)

### Community 40 - "load"
Cohesion: 0.17
Nodes (16): afterSync(), answeredToday(), applyPrefs(), cleanPrefs(), isLight(), load(), refreshTipCtx(), syncNavShow() (+8 more)

### Community 41 - "events.js"
Cohesion: 0.21
Nodes (16): validateBackup(), claimable(), claimId(), claims(), daysLeft(), EVENTS, isOpen(), progress() (+8 more)

### Community 42 - "group.js"
Cohesion: 0.10
Nodes (56): clockOffset(), me(), ptShare(), serverNow(), showToken(), status(), ago(), bindRace() (+48 more)

### Community 43 - "catalog.js"
Cohesion: 0.06
Nodes (35): ACC_ITEMS, bySeries(), FRAME_ITEMS, FX(), FX_ITEMS, IDX, ITEMS, KINDS (+27 more)

### Community 44 - "colorui.js"
Cohesion: 0.22
Nodes (24): apply(), bind(), C, commit(), compute(), cssHex(), esc(), html() (+16 more)

### Community 45 - "doudou.js"
Cohesion: 0.09
Nodes (38): refreshBrain(), ACC_ALL, drawMood(), feedback(), newMarks(), EMB, EMO_TXT, ensure() (+30 more)

### Community 46 - "view"
Cohesion: 0.12
Nodes (41): gachaPool(), rankOf(), SHARDS_COST, BANNERS, BASE_ODDS, COST, counters(), dailyDeals() (+33 more)

### Community 47 - "4. Tâches"
Cohesion: 0.11
Nodes (17): 1. Synthèse, 2. Contraintes globales, 3. Cas limites à surveiller, 4. Tâches, 5. Mise en ligne et recette, 6. Retour arrière et exploitation, 7. Terminé quand, Ce qui est déjà prouvé (+9 more)

### Community 48 - "gamify.js"
Cohesion: 0.17
Nodes (17): badgeCtx(), BADGES, evalBadges(), extraStats(), levelFor(), levelStart(), mastery(), masteryTier() (+9 more)

### Community 49 - "qcm_admin_state"
Cohesion: 0.17
Nodes (7): qcm_admin_claim(), qcm_admin_help(), qcm_admin_help_resolve(), qcm_admin_state(), qcm_help, qcm_help_create(), qcm_help_mine()

### Community 50 - "motiv.test.js"
Cohesion: 0.23
Nodes (14): questsGen(), questsState(), BONUS, DAILY, dayKey(), generate(), mondayOf(), pick() (+6 more)

### Community 51 - "manifest.json"
Cohesion: 0.20
Nodes (9): background_color, display, icons, name, orientation, scope, short_name, start_url (+1 more)

### Community 52 - "pdf.js"
Cohesion: 0.23
Nodes (13): base(), buildPdf(), CP, esc(), f(), FALL, HW, textWidth() (+5 more)

### Community 53 - "qcm_duel_create"
Cohesion: 0.14
Nodes (12): qcm_duel_create(), qcm_events, qcm_events_member_ts, qcm_group_journey(), qcm_group_playtime(), qcm_league(), _qcm_market_ready(), qcm_profile_get() (+4 more)

### Community 54 - "examguard.test.js"
Cohesion: 0.32
Nodes (10): answered(), exportable(), liveRace(), ok(), park(), PARK_KEY, unpark(), duel (+2 more)

### Community 55 - "package.json"
Cohesion: 0.29
Nodes (6): description, name, private, scripts, test, type

### Community 56 - "db.js"
Cohesion: 0.14
Nodes (26): memoryBar(), cachedPlaytime(), cachedStats(), countPending(), init(), rewindCursor(), clear(), del() (+18 more)

### Community 58 - "shopx.js"
Cohesion: 0.18
Nodes (20): action(), card(), chips(), coin(), coll(), doudou(), FILT, fxTab() (+12 more)

### Community 59 - "qcm_market_items"
Cohesion: 0.10
Nodes (17): qcm_admin_market(), _qcm_market_budget(), qcm_market_buy(), qcm_market_get(), qcm_market_items, qcm_market_items_fp, qcm_market_items_group, qcm_market_list() (+9 more)

### Community 60 - "qcm_races"
Cohesion: 0.16
Nodes (15): qcm_group_stats(), _qcm_layer_ok(), _qcm_newcode(), _qcm_phase(), qcm_race_cancel(), qcm_race_create(), qcm_race_finish(), qcm_race_join() (+7 more)

### Community 61 - "paletteTab"
Cohesion: 0.31
Nodes (9): applyPreset(), autoFix(), fillRoles(), paletteTab(), prevVars(), prevVars2(), priceTab(), review() (+1 more)

### Community 62 - "qcm_admin_market_set"
Cohesion: 0.23
Nodes (7): qcm_admin_market_set(), qcm_admin_rotate_code(), qcm_clear_events(), qcm_limits, qcm_quota, _qcm_room(), _qcm_who()

### Community 63 - "decodeGif"
Cohesion: 0.32
Nodes (6): decodeGif(), interlace(), lzw(), importPixel(), applyImported(), readImages()

### Community 64 - "learn.test.js"
Cohesion: 0.38
Nodes (10): viewSearch(), buildIndex(), CLS, markHTML(), norm(), search(), STOP, textOf() (+2 more)

### Community 65 - "print.js"
Cohesion: 0.40
Nodes (5): init(), LET, savePdf(), setList(), viewPrint()

### Community 67 - "build"
Cohesion: 0.21
Nodes (12): style(), applyAnim(), build(), frame(), host(), loop(), res(), rng() (+4 more)

### Community 70 - "bands"
Cohesion: 0.42
Nodes (9): bands(), blobSprite(), disk(), doudouInit(), forestInit(), meadowInit(), off(), skyInit() (+1 more)

### Community 72 - "Pipelines sur mesure par chapitre"
Cohesion: 0.40
Nodes (4): Pipelines sur mesure par chapitre, QCM du TutAnat dans l'app (source « TutAnat »), Rédiger un chapitre, État

### Community 74 - "v10 : état d'avancement (mis à jour le 2026-12-02 à 07:56)"
Cohesion: 0.18
Nodes (11): Combos japonais : FAIT (10:0x), Couleurs : FAIT à 09:2x (voir aussi le reste ci-dessous), Fait, Reprise, Reste à faire sur les couleurs (liste d'origine, voir « FAIT » ci-dessus) (ajouté à 09:0x, à traiter dans la foulée de l'étape 1), v10 : état d'avancement (mis à jour le 2026-12-02 à 07:56), À faire (dans cet ordre), Éditeur de thèmes : suggestions et couleurs complètes (FAIT, après la PR #13) (+3 more)

### Community 75 - "renderEditor"
Cohesion: 0.20
Nodes (15): clearDraft(), cloneT(), exportTheme(), importTheme(), lightKey(), markDirty(), newId(), newTheme() (+7 more)

### Community 76 - "guideui.js"
Cohesion: 0.33
Nodes (9): init(), mark(), missHTML(), qaHTML(), resultsHTML(), runTour(), seen(), TOUR_KEY() (+1 more)

### Community 77 - "market-sql.test.js"
Cohesion: 0.31
Nodes (5): encodeFrames(), b64(), pick(), randomTheme(), rleEncode()

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `runIntro()` connect `intro-scenes.js` to `viewSettings`, `app.js`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `viewSettings()` (e.g. with `previewBackup()` and `route()`) actually correct?**
  _`viewSettings()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `loot.js` be split into smaller, more focused modules?**
  _Cohesion score 0.07401129943502825 - nodes in this community are weakly interconnected._
- **Why does `load()` connect `load` to `shop.js`, `app.js`, `sync.js`, `cloud.js`, `reports.js`, `profile.js`, `doudou-brain.js`, `find`, `backup.js`, `viewSettings`, `playtime.js`, `route`, `comboui.js`, `viewHome`, `record`, `history.js`, `events.js`, `catalog.js`, `colorui.js`, `doudou.js`, `gamify.js`, `db.js`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `viewHome()` (e.g. with `route()` and `previewBase()`) actually correct?**
  _`viewHome()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `bgfx.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06342494714587738 - nodes in this community are weakly interconnected._
- **Why does `viewSettings()` connect `viewSettings` to `loot.js`, `shop.js`, `app.js`, `checkEventsNow`, `sync.js`, `load`, `cloud.js`, `reports.js`, `colorui.js`, `doudou.js`, `backup.js`, `playtime.js`, `db.js`, `advance`, `route`, `viewHome`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._