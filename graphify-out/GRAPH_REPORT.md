# Graph Report - qcm  (2026-12-29)

## Corpus Check
- 120 files · ~272,534 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 13 file(s) not represented in the graph (top: .woff2 11, (none) 2)

## Summary
- 2141 nodes · 6153 edges · 72 communities (70 shown, 2 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 204 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2f44b2fe`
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
- train.js
- guide.js
- themev2.js
- themes.js
- studio.js
- updateFoot
- pipeline.js
- playtime.js
- ref_node_assert
- study.js
- learn.js
- motiv.test.js
- learn.test.js
- route
- comboui.js
- viewHome
- paletteOf
- qcm_admins
- market-flow.test.js
- record
- history.js
- QCM Pro !
- fsrs.js
- backup.js
- viewSettings
- events.js
- group.js
- catalog.js
- reduced
- doudou.js
- view
- 4. Tâches
- gamify.js
- qcm_admin_state
- viewQuestion
- manifest.json
- pdf.js
- qcm_duel_create
- examguard.test.js
- package.json
- db.js
- sw.js
- call
- qcm_market_items
- qcm_races
- renderSettings
- qcm_admin_market_set
- reports.test.js
- react
- makeBugReport
- analytics.js
- build
- CLAUDE.md
- bands
- Pipelines sur mesure par chapitre
- rgba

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
- `Éditeur de thèmes : suggestions et couleurs complètes (FAIT, après la PR #13)` --references--> `checkPalette()`  [INFERRED]
  docs/ROADMAP-v10.md → themes.js
- `1. Synthèse` --references--> `saveExam()`  [INFERRED]
  docs/PLAN-CORRECTIFS-MAJEURS.md → app.js

## Import Cycles
- None detected.

## Communities (72 total, 2 thin omitted)

### Community 0 - "loot.js"
Cohesion: 0.10
Nodes (36): settleBoss(), addDays(), between(), bossApply(), bossExhausted(), bossHUD(), bossInit(), bossPhase() (+28 more)

### Community 1 - "anim.js"
Cohesion: 0.20
Nodes (16): A, adaptStep(), configure(), detectRefresh(), drawHud(), due(), ensure(), LADDER (+8 more)

### Community 2 - "bgfx.js"
Cohesion: 0.06
Nodes (20): anatomyDraw(), beat(), DD_HEART, doudouDraw(), drawDoudou(), E, ecgDraw(), ecgWave() (+12 more)

### Community 3 - "intro-scenes.js"
Cohesion: 0.07
Nodes (53): BRAND, hexRgb(), INTRO_OPTS, introPlan(), INTROS, makeAudio(), makeGL(), pickIntro() (+45 more)

### Community 4 - "shop.js"
Cohesion: 0.09
Nodes (52): adminLevel(), asDataURL(), backupData(), banner(), buyItem(), clearDraft(), cloneT(), closeEditor() (+44 more)

### Community 5 - "app.js"
Cohesion: 0.05
Nodes (62): toCSV(), ACCENTS, accName(), AN_ROWS, animInfo(), applyCorrections(), bindPrefRows(), bindSettingsTabs() (+54 more)

### Community 6 - "market.js"
Cohesion: 0.07
Nodes (56): A, account(), admins(), alertCode(), dialog(), err(), fmtD(), help() (+48 more)

### Community 7 - "sync.js"
Cohesion: 0.07
Nodes (61): bindSync(), Codes d'erreur : FAIT (09:5x), Combos japonais : FAIT (10:0x), Couleurs : FAIT à 09:2x (voir aussi le reste ci-dessous), Fait, Reprise, Reste à faire sur les couleurs (liste d'origine, voir « FAIT » ci-dessus) (ajouté à 09:0x, à traiter dans la foulée de l'étape 1), v10 : état d'avancement (mis à jour le 2026-12-02 à 07:56) (+53 more)

### Community 8 - "layers.js"
Cohesion: 0.12
Nodes (29): subscribe(), unsubscribe(), setDim(), applyStyle(), baseOpacity(), bindPointer(), canvasLayer(), E (+21 more)

### Community 9 - "suggest.test.js"
Cohesion: 0.10
Nodes (55): apply(), bind(), C, commit(), compute(), cssHex(), esc(), html() (+47 more)

### Community 10 - "cloud.js"
Cohesion: 0.10
Nodes (43): afterLocalReset(), cachedPlaytime(), cachedStats(), CloudError, countPending(), createGroup(), deviceToken(), doFlushRace() (+35 more)

### Community 11 - "reports.js"
Cohesion: 0.11
Nodes (32): bindSettings(), BUG_CATS, CAT_IDS, decorate(), download(), envOf(), EXPORT_KIND, exportBlob() (+24 more)

### Community 12 - "focus.js"
Cohesion: 0.11
Nodes (42): openFocus(), arrived(), avoidRect(), clamp(), clampBox(), draggable(), fromFrac(), getStored() (+34 more)

### Community 13 - "schema.sql"
Cohesion: 0.08
Nodes (16): qcm_admin_log, qcm_admin_log_group, qcm_duel_decline(), qcm_duel_finish(), qcm_duel_list(), qcm_duels, qcm_duels_group, _qcm_log() (+8 more)

### Community 14 - "profile.js"
Cohesion: 0.11
Nodes (41): serverV6(), drawDuels(), fetchAll(), finish(), flush(), homePill(), init(), JR (+33 more)

### Community 15 - "doudou-brain.js"
Cohesion: 0.10
Nodes (33): avg(), blankMemory(), clamp(), DAY, decide(), dk(), emotion(), EMOTIONS (+25 more)

### Community 16 - "train.js"
Cohesion: 0.08
Nodes (53): addDays(), buildPlan(), cfg(), chapters(), chName(), current(), dkey(), fmtD() (+45 more)

### Community 17 - "guide.js"
Cohesion: 0.10
Nodes (34): ALL, answerHTML(), esc(), find(), lev1(), mil, nice(), odds (+26 more)

### Community 18 - "themev2.js"
Cohesion: 0.11
Nodes (31): base, BLENDS, bytesOf(), cleanExtras(), cleanLayer(), cleanOverrides(), cleanShape(), cleanType() (+23 more)

### Community 19 - "themes.js"
Cohesion: 0.08
Nodes (50): THEME_ITEMS, À faire (dans cet ordre), bindSettings(), buyFreeze(), canBuyItem(), commitPull(), disableCode(), freezesBought() (+42 more)

### Community 20 - "studio.js"
Cohesion: 0.06
Nodes (71): decodeGif(), interlace(), lzw(), blank(), decodeFrames(), downscale(), ellipse(), fill() (+63 more)

### Community 21 - "updateFoot"
Cohesion: 0.10
Nodes (35): applyFreezes(), bestNow(), brainCtx(), chestCardHTML(), createChest(), dueCount(), examDays(), examName() (+27 more)

### Community 22 - "pipeline.js"
Cohesion: 0.10
Nodes (44): addDays(), buildChapter(), c0(), chapterList(), curate(), current(), dailyHints(), dailyPool() (+36 more)

### Community 23 - "playtime.js"
Cohesion: 0.14
Nodes (30): act(), addSpan(), byDay(), clean(), DAY_CAP, DAY_MS, dayKey(), EST (+22 more)

### Community 24 - "ref_node_assert"
Cohesion: 0.14
Nodes (9): one(), psql(), as(), hex(), join(), mk(), psql(), put() (+1 more)

### Community 25 - "study.js"
Cohesion: 0.10
Nodes (36): optHtml(), qBodyNode(), renderPanel(), saveNote(), tutConf(), updateChrome(), bindNotes(), favHTML() (+28 more)

### Community 26 - "learn.js"
Cohesion: 0.12
Nodes (32): state(), answerTF(), bindDrag(), buildDeck(), chName(), drawTF(), drawTFEnd(), init() (+24 more)

### Community 27 - "motiv.test.js"
Cohesion: 0.24
Nodes (13): questsGen(), BONUS, DAILY, dayKey(), generate(), mondayOf(), pick(), progress() (+5 more)

### Community 28 - "learn.test.js"
Cohesion: 0.24
Nodes (15): INDEX, words(), viewSearch(), buildIndex(), CLS, markHTML(), norm(), search() (+7 more)

### Community 29 - "route"
Cohesion: 0.17
Nodes (32): bindSeg(), bossBanner(), clip(), closePending(), doudouAction(), finishExam(), go(), helpButton() (+24 more)

### Community 30 - "comboui.js"
Cohesion: 0.05
Nodes (69): reward(), event(), bySeries(), clean(), FORTUNE, freqOf(), gauge(), IDLE_RESET_MS (+61 more)

### Community 31 - "viewHome"
Cohesion: 0.09
Nodes (39): ago(), animSetHTML(), bindErrors(), bindFile(), blockStats(), bossFxHTML(), colorFor(), colVar() (+31 more)

### Community 32 - "paletteOf"
Cohesion: 0.17
Nodes (16): apply(), isClassic(), ltSeed(), nameOf(), resolve(), resolvePreview(), settingsHTML(), store() (+8 more)

### Community 33 - "qcm_admins"
Cohesion: 0.11
Nodes (29): _qcm_admin(), qcm_admin_invite_create(), qcm_admin_invite_use(), qcm_admin_kick(), qcm_admin_members(), qcm_admin_rename(), qcm_admin_rescue_create(), qcm_admin_revoke() (+21 more)

### Community 34 - "market-flow.test.js"
Cohesion: 0.13
Nodes (18): encodeFrames(), importTheme(), age(), call(), events(), J(), L(), run() (+10 more)

### Community 35 - "record"
Cohesion: 0.29
Nodes (8): ch(), it(), chNum(), cleanBlocks(), cleanChapters(), cleanItem(), txt(), validateBase()

### Community 36 - "history.js"
Cohesion: 0.14
Nodes (22): retention(), bars(), F, fmtWhen(), H, initHistory(), MODES, pct() (+14 more)

### Community 37 - "QCM Pro !"
Cohesion: 0.09
Nodes (21): Barème, Ce qui est envoyé, Course d'examen blanc, Données et sauvegarde, Export des signalements (`qcmpro-reports`, version 1), Fonctionnalités, Format de la base (`qcm-base.json`), Installation (+13 more)

### Community 38 - "fsrs.js"
Cohesion: 0.23
Nodes (17): boxOf(), clamp(), d0(), forgetS(), grade(), intervalFor(), nextD(), recallS() (+9 more)

### Community 39 - "backup.js"
Cohesion: 0.24
Nodes (12): akey(), BACKUP_VERSION, better(), buildBackup(), planImport(), validateBackup(), mergeChests(), validChests() (+4 more)

### Community 40 - "viewSettings"
Cohesion: 0.14
Nodes (26): replayState(), addXp(), afterSync(), answeredToday(), badgesNow(), celebrate(), checkBadges(), checkQuests() (+18 more)

### Community 41 - "events.js"
Cohesion: 0.29
Nodes (13): checkEventsNow(), claimable(), claimId(), claims(), daysLeft(), EVENTS, isOpen(), list() (+5 more)

### Community 42 - "group.js"
Cohesion: 0.10
Nodes (48): clockOffset(), enabled(), me(), serverNow(), subscribe(), bindTab(), challenge(), challengeHtml() (+40 more)

### Community 43 - "catalog.js"
Cohesion: 0.08
Nodes (15): ACC_ITEMS, FRAME_ITEMS, FX(), FX_ITEMS, IDX, ITEMS, KINDS, RARITY (+7 more)

### Community 44 - "reduced"
Cohesion: 0.13
Nodes (27): applyAnim(), applyPrefs(), isLight(), screenIn(), showChestOpening(), setSound(), viewSection(), animate() (+19 more)

### Community 45 - "doudou.js"
Cohesion: 0.10
Nodes (31): find(), ACC_ALL, aura(), backSprite(), draw(), EMB, emblem(), EMO_TXT (+23 more)

### Community 46 - "view"
Cohesion: 0.11
Nodes (44): gachaPool(), rankOf(), SHARDS_COST, BANNERS, BASE_ODDS, COST, counters(), dailyDeals() (+36 more)

### Community 47 - "4. Tâches"
Cohesion: 0.11
Nodes (17): 1. Synthèse, 2. Contraintes globales, 3. Cas limites à surveiller, 4. Tâches, 5. Mise en ligne et recette, 6. Retour arrière et exploitation, 7. Terminé quand, Ce qui est déjà prouvé (+9 more)

### Community 48 - "gamify.js"
Cohesion: 0.17
Nodes (18): bestStreak(), badgeCtx(), BADGES, evalBadges(), extraStats(), levelFor(), levelStart(), mastery() (+10 more)

### Community 49 - "qcm_admin_state"
Cohesion: 0.17
Nodes (7): qcm_admin_claim(), qcm_admin_help(), qcm_admin_help_resolve(), qcm_admin_state(), qcm_help, qcm_help_create(), qcm_help_mine()

### Community 50 - "viewQuestion"
Cohesion: 0.16
Nodes (28): advance(), bindSheet(), dropSession(), endReveal(), fitQuestion(), goTo(), hidePanel(), onBtn() (+20 more)

### Community 51 - "manifest.json"
Cohesion: 0.20
Nodes (9): background_color, display, icons, name, orientation, scope, short_name, start_url (+1 more)

### Community 52 - "pdf.js"
Cohesion: 0.17
Nodes (17): base(), buildPdf(), CP, esc(), f(), FALL, HW, textWidth() (+9 more)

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
Cohesion: 0.18
Nodes (19): memoryBar(), clear(), del(), deleteAttemptsWhere(), get(), kvDel(), open(), openError() (+11 more)

### Community 58 - "call"
Cohesion: 0.31
Nodes (10): call(), fetchPlaytime(), fetchStats(), pushPlaytime(), raceProgress(), serverV7(), serverV8(), bindRace() (+2 more)

### Community 59 - "qcm_market_items"
Cohesion: 0.10
Nodes (17): qcm_admin_market(), _qcm_market_budget(), qcm_market_buy(), qcm_market_get(), qcm_market_items, qcm_market_items_fp, qcm_market_items_group, qcm_market_list() (+9 more)

### Community 60 - "qcm_races"
Cohesion: 0.16
Nodes (15): qcm_group_stats(), _qcm_layer_ok(), _qcm_newcode(), _qcm_phase(), qcm_race_cancel(), qcm_race_create(), qcm_race_finish(), qcm_race_join() (+7 more)

### Community 61 - "renderSettings"
Cohesion: 0.32
Nodes (8): ptShare(), showToken(), status(), ago(), renderAlert(), renderSettings(), renderSettingsStatus(), syncText()

### Community 62 - "qcm_admin_market_set"
Cohesion: 0.23
Nodes (7): qcm_admin_market_set(), qcm_admin_rotate_code(), qcm_clear_events(), qcm_limits, qcm_quota, _qcm_room(), _qcm_who()

### Community 63 - "reports.test.js"
Cohesion: 0.39
Nodes (7): errors(), exportDoc(), forQcm(), live(), openQcm(), settingsHTML(), validateExport()

### Community 64 - "react"
Cohesion: 0.16
Nodes (21): drawMood(), newMarks(), ensure(), greet(), line(), memSave(), mood(), onAnswer() (+13 more)

### Community 65 - "makeBugReport"
Cohesion: 0.43
Nodes (7): captureErrors(), clip(), makeBugReport(), makeQcmReport(), newId(), okSketch(), pushError()

### Community 66 - "analytics.js"
Cohesion: 0.38
Nodes (10): acc(), add(), computeStats(), dnum(), filterAttempts(), fin(), leitner(), median() (+2 more)

### Community 67 - "build"
Cohesion: 0.27
Nodes (10): sceneCap(), style(), build(), frame(), host(), loop(), res(), set() (+2 more)

### Community 70 - "bands"
Cohesion: 0.42
Nodes (9): bands(), blobSprite(), disk(), doudouInit(), forestInit(), meadowInit(), off(), skyInit() (+1 more)

### Community 72 - "Pipelines sur mesure par chapitre"
Cohesion: 0.40
Nodes (4): Pipelines sur mesure par chapitre, QCM du TutAnat dans l'app (source « TutAnat »), Rédiger un chapitre, État

### Community 73 - "rgba"
Cohesion: 0.48
Nodes (7): abyssDraw(), auroraDraw(), breathDraw(), hex(), mixc(), rgba(), starsDraw()

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `runIntro()` connect `intro-scenes.js` to `app.js`, `updateFoot`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `viewSettings()` (e.g. with `route()` and `applyCorrections()`) actually correct?**
  _`viewSettings()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `loot.js` be split into smaller, more focused modules?**
  _Cohesion score 0.10384615384615385 - nodes in this community are weakly interconnected._
- **Why does `saveExam()` connect `route` to `app.js`, `cloud.js`, `4. Tâches`, `viewQuestion`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `viewHome()` (e.g. with `route()` and `previewBase()`) actually correct?**
  _`viewHome()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `bgfx.js` be split into smaller, more focused modules?**
  _Cohesion score 0.05897435897435897 - nodes in this community are weakly interconnected._
- **Are the 3 inferred relationships involving `load()` (e.g. with `memoryBar()` and `toast()`) actually correct?**
  _`load()` has 3 INFERRED edges - model-reasoned connections that need verification._