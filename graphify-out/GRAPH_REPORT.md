# Graph Report - qcm  (2026-12-29)

## Corpus Check
- 120 files · ~273,816 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 13 file(s) not represented in the graph (top: .woff2 11, (none) 2)

## Summary
- 2154 nodes · 6194 edges · 79 communities (76 shown, 3 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 204 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `20c06d37`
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
- pixel.test.js
- route
- comboui.js
- viewHome
- renderBase
- qcm_admins
- market-flow.test.js
- record
- history.js
- QCM Pro !
- fsrs.js
- colorui.js
- viewSettings
- events.js
- group.js
- catalog.js
- plan.js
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
- shopx.js
- qcm_admin_market_set
- renderPanel
- react
- paletteTab
- analytics.js
- build
- CLAUDE.md
- renderEditor
- bands
- init
- Pipelines sur mesure par chapitre
- guideui.js
- market-sql.test.js
- 4. Tâches
- quota-sql.test.js
- traps.js
- apply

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

## Communities (79 total, 3 thin omitted)

### Community 0 - "loot.js"
Cohesion: 0.08
Nodes (54): accName(), chestCardHTML(), createChest(), lootLine(), mountChest(), openChest(), renderLootSection(), saveChests() (+46 more)

### Community 1 - "anim.js"
Cohesion: 0.20
Nodes (16): A, adaptStep(), configure(), detectRefresh(), drawHud(), due(), ensure(), LADDER (+8 more)

### Community 2 - "bgfx.js"
Cohesion: 0.06
Nodes (27): abyssDraw(), anatomyDraw(), auroraDraw(), beat(), breathDraw(), DD_HEART, doudouDraw(), drawDoudou() (+19 more)

### Community 3 - "intro-scenes.js"
Cohesion: 0.07
Nodes (53): BRAND, hexRgb(), INTRO_OPTS, introPlan(), INTROS, makeAudio(), makeGL(), pickIntro() (+45 more)

### Community 4 - "shop.js"
Cohesion: 0.11
Nodes (40): adminLevel(), backupData(), banner(), bindSettings(), buyItem(), closeEditor(), codeHTML(), commands() (+32 more)

### Community 5 - "app.js"
Cohesion: 0.04
Nodes (61): toCSV(), ACCENTS, AN_ROWS, applyPrefs(), bindSettingsTabs(), CB_ROWS, CEL, cleanPrefs() (+53 more)

### Community 6 - "market.js"
Cohesion: 0.09
Nodes (46): A, account(), admins(), alertCode(), dialog(), err(), fmtD(), help() (+38 more)

### Community 7 - "sync.js"
Cohesion: 0.05
Nodes (87): bindErrors(), bindSync(), errListHTML(), syncHTML(), akey(), BACKUP_VERSION, better(), describeBackup() (+79 more)

### Community 8 - "layers.js"
Cohesion: 0.12
Nodes (28): subscribe(), unsubscribe(), setDim(), applyStyle(), baseOpacity(), bindPointer(), canvasLayer(), E (+20 more)

### Community 9 - "suggest.test.js"
Cohesion: 0.17
Nodes (33): ALL_VARS, applyRoles(), build(), clamp(), cleanHex(), cleanRoles(), COLOR_ROLES, colorVars() (+25 more)

### Community 10 - "cloud.js"
Cohesion: 0.11
Nodes (37): CloudError, countPending(), createGroup(), deviceToken(), doFlushRace(), emit(), fetchPlaytime(), flushRace() (+29 more)

### Community 11 - "reports.js"
Cohesion: 0.08
Nodes (52): reportsSetHTML(), buildBackup(), validateBackup(), ensure(), bindSettings(), BUG_CATS, captureErrors(), CAT_IDS (+44 more)

### Community 12 - "focus.js"
Cohesion: 0.10
Nodes (45): animInfo(), animSetHTML(), bindPrefRows(), openFocus(), arrived(), avoidRect(), clamp(), clampBox() (+37 more)

### Community 13 - "schema.sql"
Cohesion: 0.08
Nodes (16): qcm_admin_log, qcm_admin_log_group, qcm_duel_decline(), qcm_duel_finish(), qcm_duel_list(), qcm_duels, qcm_duels_group, _qcm_log() (+8 more)

### Community 14 - "profile.js"
Cohesion: 0.10
Nodes (41): serverV6(), drawDuels(), fetchAll(), finish(), flush(), homePill(), init(), JR (+33 more)

### Community 15 - "doudou-brain.js"
Cohesion: 0.10
Nodes (33): avg(), blankMemory(), clamp(), DAY, decide(), dk(), emotion(), EMOTIONS (+25 more)

### Community 16 - "train.js"
Cohesion: 0.13
Nodes (33): medal(), P, TIER_LABEL, recommend(), asSet(), buildDaily(), EXAM_BLOCKS, examTotal() (+25 more)

### Community 17 - "guide.js"
Cohesion: 0.15
Nodes (23): ALL, answerHTML(), esc(), find(), INDEX, lev1(), mil, nice() (+15 more)

### Community 18 - "themev2.js"
Cohesion: 0.12
Nodes (28): base, BLENDS, cleanExtras(), cleanLayer(), cleanOverrides(), cleanShape(), cleanType(), DEFAULT_SHAPE (+20 more)

### Community 19 - "themes.js"
Cohesion: 0.09
Nodes (37): buyFreeze(), canBuyItem(), commitPull(), freezesBought(), grantItem(), grantMany(), nameOf(), wallet() (+29 more)

### Community 20 - "studio.js"
Cohesion: 0.07
Nodes (40): decodeGif(), interlace(), lzw(), importPixel(), applyImported(), bindLayerForm(), blankPix(), BLEND_NAMES (+32 more)

### Community 21 - "updateFoot"
Cohesion: 0.15
Nodes (28): addXp(), advance(), ago(), applyFreezes(), badgesNow(), bestNow(), brainCtx(), celebrate() (+20 more)

### Community 22 - "pipeline.js"
Cohesion: 0.10
Nodes (44): addDays(), buildChapter(), c0(), chapterList(), curate(), current(), dailyHints(), dailyPool() (+36 more)

### Community 23 - "playtime.js"
Cohesion: 0.14
Nodes (28): act(), addSpan(), byDay(), clean(), DAY_CAP, DAY_MS, dayKey(), EST (+20 more)

### Community 25 - "study.js"
Cohesion: 0.13
Nodes (29): optHtml(), qBodyNode(), bindNotes(), toggleFav(), bindPad(), bindQuestion(), clearHl(), closePad() (+21 more)

### Community 26 - "learn.js"
Cohesion: 0.11
Nodes (38): state(), answerTF(), bindDrag(), buildDeck(), chName(), drawTF(), drawTFEnd(), init() (+30 more)

### Community 27 - "motiv.test.js"
Cohesion: 0.23
Nodes (13): mood(), BONUS, DAILY, dayKey(), generate(), mondayOf(), pick(), progress() (+5 more)

### Community 28 - "pixel.test.js"
Cohesion: 0.15
Nodes (28): blank(), decodeFrames(), downscale(), ellipse(), fill(), flip(), gridFor(), hx() (+20 more)

### Community 29 - "route"
Cohesion: 0.25
Nodes (19): closePending(), doudouAction(), go(), markPause(), newId(), openSession(), parkPending(), resumeExam() (+11 more)

### Community 30 - "comboui.js"
Cohesion: 0.06
Nodes (63): reward(), screenIn(), event(), clean(), FORTUNE, freqOf(), gauge(), IDLE_RESET_MS (+55 more)

### Community 31 - "viewHome"
Cohesion: 0.12
Nodes (32): bindFile(), blockStats(), bossBanner(), clip(), colorFor(), colVar(), doudouSetHTML(), errTabs() (+24 more)

### Community 32 - "renderBase"
Cohesion: 0.23
Nodes (12): asDataURL(), ltSeed(), pickLayerImage(), readImage(), readStill(), renderBase(), resolvePreview(), samplePixels() (+4 more)

### Community 33 - "qcm_admins"
Cohesion: 0.11
Nodes (29): _qcm_admin(), qcm_admin_invite_create(), qcm_admin_invite_use(), qcm_admin_kick(), qcm_admin_members(), qcm_admin_rename(), qcm_admin_rescue_create(), qcm_admin_revoke() (+21 more)

### Community 34 - "market-flow.test.js"
Cohesion: 0.27
Nodes (10): age(), call(), events(), J(), L(), run(), sql(), T (+2 more)

### Community 35 - "record"
Cohesion: 0.26
Nodes (9): ch(), it(), chNum(), cleanBlocks(), cleanChapters(), cleanItem(), parseCorrections(), txt() (+1 more)

### Community 36 - "history.js"
Cohesion: 0.14
Nodes (22): retention(), bars(), F, fmtWhen(), H, initHistory(), MODES, pct() (+14 more)

### Community 37 - "QCM Pro !"
Cohesion: 0.09
Nodes (21): Barème, Ce qui est envoyé, Course d'examen blanc, Données et sauvegarde, Export des signalements (`qcmpro-reports`, version 1), Fonctionnalités, Format de la base (`qcm-base.json`), Installation (+13 more)

### Community 38 - "fsrs.js"
Cohesion: 0.20
Nodes (20): boxOf(), clamp(), d0(), forgetS(), grade(), intervalFor(), nextD(), recallS() (+12 more)

### Community 39 - "colorui.js"
Cohesion: 0.21
Nodes (26): apply(), bind(), C, commit(), compute(), cssHex(), esc(), html() (+18 more)

### Community 40 - "viewSettings"
Cohesion: 0.17
Nodes (33): replayState(), afterSync(), answeredToday(), applyCorrections(), bindSeg(), deleteSessions(), exportBackup(), extraBackup() (+25 more)

### Community 41 - "events.js"
Cohesion: 0.15
Nodes (24): checkEventsNow(), currentRoute(), eventData(), homeExtras(), maybeDoudouTip(), playMode(), tipCtx(), claimable() (+16 more)

### Community 42 - "group.js"
Cohesion: 0.11
Nodes (47): me(), ptShare(), setProfile(), showToken(), status(), ago(), bindTab(), challenge() (+39 more)

### Community 43 - "catalog.js"
Cohesion: 0.10
Nodes (16): ACC_ITEMS, FRAME_ITEMS, FX(), FX_ITEMS, IDX, ITEMS, KINDS, RARITY (+8 more)

### Community 44 - "plan.js"
Cohesion: 0.14
Nodes (25): addDays(), buildPlan(), cfg(), chapters(), chName(), current(), dkey(), fmtD() (+17 more)

### Community 45 - "doudou.js"
Cohesion: 0.10
Nodes (31): find(), ACC_ALL, aura(), backSprite(), draw(), EMB, emblem(), EMO_TXT (+23 more)

### Community 46 - "view"
Cohesion: 0.11
Nodes (43): gachaPool(), rankOf(), SHARDS_COST, BANNERS, BASE_ODDS, COST, counters(), dailyDeals() (+35 more)

### Community 47 - "4. Tâches"
Cohesion: 0.15
Nodes (12): 1. Synthèse, 2. Contraintes globales, 3. Cas limites à surveiller, 5. Mise en ligne et recette, 6. Retour arrière et exploitation, 7. Terminé quand, Ce qui est déjà prouvé, Front (+4 more)

### Community 48 - "gamify.js"
Cohesion: 0.19
Nodes (14): bestStreak(), badgeCtx(), BADGES, levelStart(), mastery(), masteryTier(), RANK, tierAtLeast() (+6 more)

### Community 49 - "qcm_admin_state"
Cohesion: 0.17
Nodes (7): qcm_admin_claim(), qcm_admin_help(), qcm_admin_help_resolve(), qcm_admin_state(), qcm_help, qcm_help_create(), qcm_help_mine()

### Community 50 - "viewQuestion"
Cohesion: 0.23
Nodes (19): bindSheet(), dropSession(), goTo(), helpButton(), onBtn(), persistSession(), questionKey(), quit() (+11 more)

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
Cohesion: 0.17
Nodes (18): init(), clear(), del(), deleteAttemptsWhere(), get(), open(), openOnce(), put() (+10 more)

### Community 58 - "call"
Cohesion: 0.20
Nodes (16): call(), clockOffset(), enabled(), fetchStats(), raceProgress(), serverNow(), serverV7(), bindRace() (+8 more)

### Community 59 - "qcm_market_items"
Cohesion: 0.10
Nodes (17): qcm_admin_market(), _qcm_market_budget(), qcm_market_buy(), qcm_market_get(), qcm_market_items, qcm_market_items_fp, qcm_market_items_group, qcm_market_list() (+9 more)

### Community 60 - "qcm_races"
Cohesion: 0.16
Nodes (15): qcm_group_stats(), _qcm_layer_ok(), _qcm_newcode(), _qcm_phase(), qcm_race_cancel(), qcm_race_create(), qcm_race_finish(), qcm_race_join() (+7 more)

### Community 61 - "shopx.js"
Cohesion: 0.14
Nodes (24): bySeries(), setPack(), setStyle(), applyCosmetics(), action(), card(), chips(), coin() (+16 more)

### Community 62 - "qcm_admin_market_set"
Cohesion: 0.23
Nodes (7): qcm_admin_market_set(), qcm_admin_rotate_code(), qcm_clear_events(), qcm_limits, qcm_quota, _qcm_room(), _qcm_who()

### Community 63 - "renderPanel"
Cohesion: 0.16
Nodes (18): bossFxHTML(), endReveal(), fitQuestion(), hidePanel(), renderDock(), renderPanel(), reveal(), saveNote() (+10 more)

### Community 64 - "react"
Cohesion: 0.16
Nodes (20): drawMood(), newMarks(), ensure(), frame(), greet(), line(), onAnswer(), P() (+12 more)

### Community 65 - "paletteTab"
Cohesion: 0.14
Nodes (17): Combos japonais : FAIT (10:0x), Couleurs : FAIT à 09:2x (voir aussi le reste ci-dessous), Fait, Reprise, Reste à faire sur les couleurs (liste d'origine, voir « FAIT » ci-dessus) (ajouté à 09:0x, à traiter dans la foulée de l'étape 1), v10 : état d'avancement (mis à jour le 2026-12-02 à 07:56), À faire (dans cet ordre), Éditeur de thèmes : suggestions et couleurs complètes (FAIT, après la PR #13) (+9 more)

### Community 66 - "analytics.js"
Cohesion: 0.38
Nodes (10): acc(), add(), computeStats(), dnum(), filterAttempts(), fin(), leitner(), median() (+2 more)

### Community 67 - "build"
Cohesion: 0.21
Nodes (12): sceneCap(), style(), applyAnim(), build(), frame(), host(), loop(), res() (+4 more)

### Community 69 - "renderEditor"
Cohesion: 0.22
Nodes (14): clearDraft(), cloneT(), exportTheme(), importTheme(), lightKey(), markDirty(), newId(), newTheme() (+6 more)

### Community 70 - "bands"
Cohesion: 0.42
Nodes (9): bands(), blobSprite(), disk(), doudouInit(), forestInit(), meadowInit(), off(), skyInit() (+1 more)

### Community 71 - "init"
Cohesion: 0.20
Nodes (11): T(), init(), init(), addMarketTheme(), init(), rebuildMarket(), removeMarketTheme(), saveMarket() (+3 more)

### Community 72 - "Pipelines sur mesure par chapitre"
Cohesion: 0.40
Nodes (4): Pipelines sur mesure par chapitre, QCM du TutAnat dans l'app (source « TutAnat »), Rédiger un chapitre, État

### Community 73 - "guideui.js"
Cohesion: 0.33
Nodes (9): init(), mark(), missHTML(), qaHTML(), resultsHTML(), runTour(), seen(), TOUR_KEY() (+1 more)

### Community 74 - "market-sql.test.js"
Cohesion: 0.27
Nodes (6): encodeFrames(), b64(), pick(), randomTheme(), pixLayer(), rleEncode()

### Community 75 - "4. Tâches"
Cohesion: 0.22
Nodes (9): memoryBar(), openError(), 4. Tâches, Préparation, Tâche A3 : stockage bloqué, prévenir au lieu de perdre (point 3), Tâche A4 : import de base sûr (point 5), Tâche B1 : plafonner le serveur (point 4), Tâche B2 : une exclusion qui tient (point 6) (+1 more)

### Community 76 - "quota-sql.test.js"
Cohesion: 0.39
Nodes (7): as(), hex(), join(), mk(), psql(), put(), reset()

### Community 77 - "traps.js"
Cohesion: 0.48
Nodes (6): extraStats(), isBeaten(), isTrap(), propHistory(), traps(), truth()

### Community 78 - "apply"
Cohesion: 0.67
Nodes (4): apply(), store(), varsOf(), cssVars()

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `me()` connect `group.js` to `app.js`, `market.js`, `cloud.js`, `profile.js`, `db.js`, `call`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `viewSettings()` (e.g. with `previewBackup()` and `route()`) actually correct?**
  _`viewSettings()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `loot.js` be split into smaller, more focused modules?**
  _Cohesion score 0.07562008469449485 - nodes in this community are weakly interconnected._
- **Why does `route()` connect `viewQuestion` to `loot.js`, `anim.js`, `app.js`, `sync.js`, `layers.js`, `focus.js`, `train.js`, `pipeline.js`, `study.js`, `route`, `comboui.js`, `viewHome`, `history.js`, `viewSettings`, `group.js`, `view`, `renderPanel`, `react`, `guideui.js`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `viewHome()` (e.g. with `route()` and `previewBase()`) actually correct?**
  _`viewHome()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `bgfx.js` be split into smaller, more focused modules?**
  _Cohesion score 0.05920444033302498 - nodes in this community are weakly interconnected._
- **Why does `v10 : état d'avancement (mis à jour le 2026-12-02 à 07:56)` connect `paletteTab` to `sync.js`, `cloud.js`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._