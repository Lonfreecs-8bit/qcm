# Graph Report - qcm  (2026-12-03)

## Corpus Check
- 106 files · ~253,233 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 13 file(s) not represented in the graph (top: .woff2 11, (none) 2)

## Summary
- 1978 nodes · 5718 edges · 80 communities (78 shown, 2 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 176 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `67c0faa3`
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
- doudou.js
- guide.js
- themev2.js
- themes.js
- studio.js
- viewSettings
- pipeline.js
- train.js
- viewHome
- study.js
- learn.js
- plan.js
- kvSet
- route
- reduced
- toast
- pixel.test.js
- qcm_admins
- market-flow.test.js
- combo.test.js
- history.js
- QCM Pro !
- fsrs.js
- commands
- load
- events.js
- group.js
- catalog.js
- colorui.js
- talk
- view
- renderBase
- traps.js
- qcm_members
- showChestOpening
- manifest.json
- comboui.js
- qcm_duel_create
- call
- package.json
- db.js
- sw.js
- shopx.js
- qcm_market_items
- qcm_races
- setLift
- qcm_events
- admin.js
- learn.test.js
- init
- marketui.js
- build
- CLAUDE.md
- apply
- bands
- rgba
- Pipelines sur mesure par chapitre
- duel.js
- v10 : état d'avancement (mis à jour le 2026-12-02 à 07:56)
- renderEditor
- guideui.js
- market-sql.test.js
- palette.js
- renderSpace

## God Nodes (most connected - your core abstractions)
1. `viewSettings()` - 56 edges
2. `viewHome()` - 47 edges
3. `qcm_members` - 43 edges
4. `load()` - 39 edges
5. `ic()` - 38 edges
6. `route()` - 37 edges
7. `toast()` - 31 edges
8. `renderShop()` - 28 edges
9. `viewResult()` - 27 edges
10. `call()` - 27 edges

## Surprising Connections (you probably didn't know these)
- `Reste à faire sur les couleurs (liste d'origine, voir « FAIT » ci-dessus) (ajouté à 09:0x, à traiter dans la foulée de l'étape 1)` --references--> `applyRoles()`  [INFERRED]
  docs/ROADMAP-v10.md → suggest.js
- `Éditeur de thèmes : suggestions et couleurs complètes (FAIT, après la PR #13)` --references--> `autoFix()`  [INFERRED]
  docs/ROADMAP-v10.md → studio.js
- `À faire (dans cet ordre)` --references--> `derive()`  [INFERRED]
  docs/ROADMAP-v10.md → themes.js
- `PRIORITÉ après les ajouts 1 à 4 : diagnostic et correction de « Synchronisation impossible pour le moment »` --references--> `flushRace()`  [INFERRED]
  docs/ROADMAP-v10.md → cloud.js
- `PRIORITÉ après les ajouts 1 à 4 : diagnostic et correction de « Synchronisation impossible pour le moment »` --references--> `serverV5()`  [INFERRED]
  docs/ROADMAP-v10.md → cloud.js

## Import Cycles
- None detected.

## Communities (80 total, 2 thin omitted)

### Community 0 - "loot.js"
Cohesion: 0.10
Nodes (36): dailyDeals(), addDays(), between(), bossApply(), bossExhausted(), bossHUD(), bossInit(), bossPhase() (+28 more)

### Community 1 - "anim.js"
Cohesion: 0.20
Nodes (16): A, adaptStep(), configure(), detectRefresh(), drawHud(), due(), ensure(), LADDER (+8 more)

### Community 2 - "bgfx.js"
Cohesion: 0.06
Nodes (21): anatomyDraw(), beat(), DD_HEART, doudouDraw(), drawDoudou(), E, ecgDraw(), ecgWave() (+13 more)

### Community 3 - "intro-scenes.js"
Cohesion: 0.07
Nodes (53): BRAND, hexRgb(), INTRO_OPTS, introPlan(), INTROS, makeAudio(), makeGL(), pickIntro() (+45 more)

### Community 4 - "shop.js"
Cohesion: 0.11
Nodes (38): adminLevel(), backupData(), banner(), buyItem(), closeEditor(), codeHTML(), commands(), drawThumbs() (+30 more)

### Community 5 - "app.js"
Cohesion: 0.05
Nodes (48): ACCENTS, AN_ROWS, applyCorrections(), bindSettingsTabs(), CB_ROWS, CEL, COSM_RE, DD_ROWS (+40 more)

### Community 6 - "market.js"
Cohesion: 0.22
Nodes (14): ACTION_TEXT, api, burned(), buyerReady(), call(), ERR, errorText(), gainRecords() (+6 more)

### Community 7 - "sync.js"
Cohesion: 0.09
Nodes (54): bindSync(), Codes d'erreur : FAIT (09:5x), classify(), clear(), describe(), fromSyncState(), init(), known() (+46 more)

### Community 8 - "layers.js"
Cohesion: 0.14
Nodes (26): subscribe(), unsubscribe(), baseOpacity(), bindPointer(), canvasLayer(), E, effect(), FONT_FAMILIES (+18 more)

### Community 9 - "suggest.test.js"
Cohesion: 0.16
Nodes (34): ALL_VARS, applyRoles(), build(), clamp(), cleanHex(), cleanRoles(), COLOR_ROLES, colorVars() (+26 more)

### Community 10 - "cloud.js"
Cohesion: 0.11
Nodes (41): afterLocalReset(), cachedStats(), CloudError, countPending(), createGroup(), deviceToken(), doFlushRace(), emit() (+33 more)

### Community 11 - "reports.js"
Cohesion: 0.08
Nodes (49): validateBackup(), validChests(), bindSettings(), BUG_CATS, captureErrors(), CAT_IDS, clip(), decorate() (+41 more)

### Community 12 - "focus.js"
Cohesion: 0.11
Nodes (42): openFocus(), arrived(), avoidRect(), clamp(), clampBox(), draggable(), fromFrac(), getStored() (+34 more)

### Community 13 - "schema.sql"
Cohesion: 0.08
Nodes (15): qcm_admin_log, qcm_admin_log_group, _qcm_log(), qcm_market_list(), qcm_market_mine(), qcm_market_refund(), qcm_market_sales, qcm_market_sales_buyer (+7 more)

### Community 14 - "profile.js"
Cohesion: 0.17
Nodes (28): serverV6(), renderPeople(), asURL(), avatarHTML(), bannerStyle(), cardHTML(), clean(), cosm() (+20 more)

### Community 15 - "doudou-brain.js"
Cohesion: 0.11
Nodes (30): avg(), blankMemory(), clamp(), DAY, decide(), dk(), emotion(), EMOTIONS (+22 more)

### Community 16 - "doudou.js"
Cohesion: 0.10
Nodes (25): ACC_ALL, aura(), backSprite(), draw(), EMB, emblem(), EMO_TXT, EYES (+17 more)

### Community 17 - "guide.js"
Cohesion: 0.14
Nodes (25): ALL, answerHTML(), esc(), find(), INDEX, lev1(), mil, nice() (+17 more)

### Community 18 - "themev2.js"
Cohesion: 0.10
Nodes (34): priceTab(), review(), base, CAT_THEMES, BLENDS, bytesOf(), cleanExtras(), cleanLayer() (+26 more)

### Community 19 - "themes.js"
Cohesion: 0.11
Nodes (34): buyFreeze(), canBuyItem(), commitPull(), freezesBought(), grantItem(), grantMany(), nameOf(), wallet() (+26 more)

### Community 20 - "studio.js"
Cohesion: 0.07
Nodes (43): decodeGif(), interlace(), lzw(), importPixel(), applyImported(), applyPreset(), autoFix(), bindLayerForm() (+35 more)

### Community 21 - "viewSettings"
Cohesion: 0.14
Nodes (28): animInfo(), animSetHTML(), bindErrors(), bindPrefRows(), bindSeg(), doudouSetHTML(), errListHTML(), esc() (+20 more)

### Community 22 - "pipeline.js"
Cohesion: 0.10
Nodes (42): addDays(), buildChapter(), c0(), chapterList(), curate(), current(), dailyHints(), dailyPool() (+34 more)

### Community 23 - "train.js"
Cohesion: 0.17
Nodes (27): recommend(), asSet(), EXAM_BLOCKS, examTotal(), filterItems(), pickExam(), pickQuick(), scaleBlocks() (+19 more)

### Community 24 - "viewHome"
Cohesion: 0.09
Nodes (38): ago(), applyFreezes(), bestNow(), bindFile(), blockStats(), brainCtx(), createChest(), dueCount() (+30 more)

### Community 25 - "study.js"
Cohesion: 0.12
Nodes (28): bindNotes(), favHTML(), notesHTML(), toggleFav(), bindPad(), clearHl(), closePad(), colorOf() (+20 more)

### Community 26 - "learn.js"
Cohesion: 0.14
Nodes (28): state(), answerTF(), bindDrag(), buildDeck(), chName(), drawTF(), drawTFEnd(), init() (+20 more)

### Community 27 - "plan.js"
Cohesion: 0.14
Nodes (25): addDays(), buildPlan(), cfg(), chapters(), chName(), current(), dkey(), fmtD() (+17 more)

### Community 28 - "kvSet"
Cohesion: 0.27
Nodes (14): addXp(), advance(), celebrate(), checkBadges(), checkQuests(), checkQuestsNow(), finishExam(), level() (+6 more)

### Community 29 - "route"
Cohesion: 0.11
Nodes (36): bindSheet(), bossFxHTML(), dropSession(), endReveal(), fitQuestion(), goTo(), helpButton(), hidePanel() (+28 more)

### Community 30 - "reduced"
Cohesion: 0.13
Nodes (20): reward(), screenIn(), event(), moodNow(), burst(), burstFrom(), floatText(), NOTES (+12 more)

### Community 31 - "toast"
Cohesion: 0.16
Nodes (27): bossBanner(), clip(), colorFor(), colVar(), doudouAction(), errTabs(), go(), markPause() (+19 more)

### Community 32 - "pixel.test.js"
Cohesion: 0.19
Nodes (23): blank(), decodeFrames(), downscale(), ellipse(), fill(), flip(), gridFor(), hx() (+15 more)

### Community 33 - "qcm_admins"
Cohesion: 0.11
Nodes (19): _qcm_admin(), qcm_admin_claim(), qcm_admin_invite_create(), qcm_admin_invite_use(), qcm_admin_kick(), qcm_admin_members(), qcm_admin_rename(), qcm_admin_rescue_create() (+11 more)

### Community 34 - "market-flow.test.js"
Cohesion: 0.27
Nodes (10): age(), call(), events(), J(), L(), run(), sql(), T (+2 more)

### Community 35 - "combo.test.js"
Cohesion: 0.23
Nodes (17): clean(), FORTUNE, freqOf(), gauge(), IDLE_RESET_MS, initial(), longestRun(), nextTier() (+9 more)

### Community 36 - "history.js"
Cohesion: 0.06
Nodes (53): acc(), add(), bestStreak(), computeStats(), dnum(), filterAttempts(), fin(), leitner() (+45 more)

### Community 37 - "QCM Pro !"
Cohesion: 0.10
Nodes (19): Barème, Ce qui est envoyé, Course d'examen blanc, Données et sauvegarde, Export des signalements (`qcmpro-reports`, version 1), Fonctionnalités, Format de la base (`qcm-base.json`), Installation (+11 more)

### Community 38 - "fsrs.js"
Cohesion: 0.18
Nodes (21): boxOf(), clamp(), d0(), forgetS(), grade(), intervalFor(), nextD(), recallS() (+13 more)

### Community 39 - "commands"
Cohesion: 0.17
Nodes (16): applyPrefs(), commands(), currentRoute(), eventData(), homeExtras(), isLight(), maybeDoudouTip(), navKbd() (+8 more)

### Community 40 - "load"
Cohesion: 0.13
Nodes (25): replayState(), toCSV(), afterSync(), answeredToday(), badgesNow(), cleanPrefs(), deleteSessions(), download() (+17 more)

### Community 41 - "events.js"
Cohesion: 0.18
Nodes (17): checkEventsNow(), ev(), claimable(), claimId(), claims(), daysLeft(), EVENTS, isOpen() (+9 more)

### Community 42 - "group.js"
Cohesion: 0.11
Nodes (41): clockOffset(), me(), serverNow(), subscribe(), bindTab(), challenge(), challengeHtml(), chapName() (+33 more)

### Community 43 - "catalog.js"
Cohesion: 0.09
Nodes (18): ACC_ITEMS, bySeries(), FRAME_ITEMS, FX(), FX_ITEMS, IDX, ITEMS, KINDS (+10 more)

### Community 44 - "colorui.js"
Cohesion: 0.16
Nodes (32): akey(), BACKUP_VERSION, better(), buildBackup(), planImport(), apply(), bind(), C (+24 more)

### Community 45 - "talk"
Cohesion: 0.16
Nodes (21): drawMood(), newMarks(), ensure(), greet(), line(), memSave(), mood(), onAnswer() (+13 more)

### Community 46 - "view"
Cohesion: 0.12
Nodes (43): find(), gachaPool(), rankOf(), SHARDS_COST, BANNERS, BASE_ODDS, COST, counters() (+35 more)

### Community 47 - "renderBase"
Cohesion: 0.23
Nodes (12): asDataURL(), ltSeed(), pickLayerImage(), readImage(), readStill(), renderBase(), resolvePreview(), samplePixels() (+4 more)

### Community 48 - "traps.js"
Cohesion: 0.48
Nodes (6): extraStats(), isBeaten(), isTrap(), propHistory(), traps(), truth()

### Community 49 - "qcm_members"
Cohesion: 0.14
Nodes (17): qcm_admin_help(), qcm_admin_help_resolve(), qcm_create_group(), _qcm_duel_json(), qcm_group_stats(), qcm_groups, qcm_help, qcm_help_create() (+9 more)

### Community 50 - "showChestOpening"
Cohesion: 0.24
Nodes (11): accName(), chestCardHTML(), lootLine(), mountChest(), openChest(), refreshMarket(), showChestOpening(), buzz() (+3 more)

### Community 51 - "manifest.json"
Cohesion: 0.20
Nodes (9): background_color, display, icons, name, orientation, scope, short_name, start_url (+1 more)

### Community 52 - "comboui.js"
Cohesion: 0.21
Nodes (15): enabled(), ended(), ensure(), init(), onAnswer(), P(), paint(), play() (+7 more)

### Community 53 - "qcm_duel_create"
Cohesion: 0.14
Nodes (12): qcm_duel_create(), qcm_duel_decline(), qcm_duel_finish(), qcm_duel_list(), qcm_duels, qcm_duels_group, qcm_group_journey(), qcm_league() (+4 more)

### Community 54 - "call"
Cohesion: 0.19
Nodes (19): call(), fetchStats(), leaveGroup(), raceProgress(), serverV7(), showToken(), status(), drawDuels() (+11 more)

### Community 55 - "package.json"
Cohesion: 0.29
Nodes (6): description, name, private, scripts, test, type

### Community 56 - "db.js"
Cohesion: 0.25
Nodes (15): clear(), del(), deleteAttemptsWhere(), get(), open(), put(), putMany(), SESS (+7 more)

### Community 58 - "shopx.js"
Cohesion: 0.15
Nodes (23): setPack(), setStyle(), applyCosmetics(), action(), card(), chips(), coin(), coll() (+15 more)

### Community 59 - "qcm_market_items"
Cohesion: 0.15
Nodes (11): qcm_admin_market(), qcm_admin_market_set(), qcm_market_buy(), qcm_market_get(), qcm_market_items, qcm_market_items_fp, qcm_market_items_group, qcm_market_report() (+3 more)

### Community 60 - "qcm_races"
Cohesion: 0.18
Nodes (13): _qcm_layer_ok(), _qcm_newcode(), _qcm_phase(), qcm_race_cancel(), qcm_race_create(), qcm_race_join(), _qcm_race_json(), qcm_race_players (+5 more)

### Community 61 - "setLift"
Cohesion: 0.27
Nodes (10): bindSettings(), disableCode(), importTheme(), load(), rebuildMarket(), tryCode(), cleanCustom(), levelOf() (+2 more)

### Community 62 - "qcm_events"
Cohesion: 0.18
Nodes (7): qcm_clear_events(), qcm_events, qcm_events_member_ts, _qcm_market_budget(), qcm_market_publish(), _qcm_market_ready(), qcm_push_events()

### Community 63 - "admin.js"
Cohesion: 0.36
Nodes (14): A, account(), admins(), alertCode(), dialog(), err(), fmtD(), help() (+6 more)

### Community 64 - "learn.test.js"
Cohesion: 0.38
Nodes (10): viewSearch(), buildIndex(), CLS, markHTML(), norm(), search(), STOP, textOf() (+2 more)

### Community 65 - "init"
Cohesion: 0.18
Nodes (14): T(), enabled(), init(), mergeOwned(), available(), init(), addMarketTheme(), init() (+6 more)

### Community 66 - "marketui.js"
Cohesion: 0.30
Nodes (13): shortId(), buy(), errMsg(), fmtD(), itemCard(), load(), M, mmss() (+5 more)

### Community 67 - "build"
Cohesion: 0.24
Nodes (11): sceneCap(), style(), applyAnim(), build(), frame(), host(), loop(), res() (+3 more)

### Community 69 - "apply"
Cohesion: 0.29
Nodes (8): set(), applyStyle(), apply(), resolve(), store(), validate(), varsOf(), cssVars()

### Community 70 - "bands"
Cohesion: 0.42
Nodes (9): bands(), blobSprite(), disk(), doudouInit(), forestInit(), meadowInit(), off(), skyInit() (+1 more)

### Community 71 - "rgba"
Cohesion: 0.48
Nodes (7): abyssDraw(), auroraDraw(), breathDraw(), hex(), mixc(), rgba(), starsDraw()

### Community 72 - "Pipelines sur mesure par chapitre"
Cohesion: 0.50
Nodes (3): Pipelines sur mesure par chapitre, Rédiger un chapitre, État

### Community 73 - "duel.js"
Cohesion: 0.24
Nodes (12): fetchAll(), finish(), flush(), homePill(), init(), JR, L, render() (+4 more)

### Community 74 - "v10 : état d'avancement (mis à jour le 2026-12-02 à 07:56)"
Cohesion: 0.18
Nodes (11): Combos japonais : FAIT (10:0x), Couleurs : FAIT à 09:2x (voir aussi le reste ci-dessous), Fait, Reprise, Reste à faire sur les couleurs (liste d'origine, voir « FAIT » ci-dessus) (ajouté à 09:0x, à traiter dans la foulée de l'étape 1), v10 : état d'avancement (mis à jour le 2026-12-02 à 07:56), À faire (dans cet ordre), Éditeur de thèmes : suggestions et couleurs complètes (FAIT, après la PR #13) (+3 more)

### Community 75 - "renderEditor"
Cohesion: 0.26
Nodes (12): clearDraft(), cloneT(), exportTheme(), lightKey(), markDirty(), newId(), newTheme(), renderEditor() (+4 more)

### Community 76 - "guideui.js"
Cohesion: 0.33
Nodes (9): init(), mark(), missHTML(), qaHTML(), resultsHTML(), runTour(), seen(), TOUR_KEY() (+1 more)

### Community 77 - "market-sql.test.js"
Cohesion: 0.24
Nodes (6): encodeFrames(), b64(), pick(), randomTheme(), pixLayer(), rleEncode()

### Community 78 - "palette.js"
Cohesion: 0.47
Nodes (9): esc(), initOverlay(), close(), openHelp(), openPalette(), show(), kbds(), match() (+1 more)

### Community 79 - "renderSpace"
Cohesion: 0.40
Nodes (6): pathChoices(), memories(), moodTxt(), personalityHTML(), renderSpace(), stageOf()

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `runIntro()` connect `intro-scenes.js` to `app.js`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `viewSettings()` (e.g. with `route()` and `applyCorrections()`) actually correct?**
  _`viewSettings()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `loot.js` be split into smaller, more focused modules?**
  _Cohesion score 0.10256410256410256 - nodes in this community are weakly interconnected._
- **Why does `planImport()` connect `colorui.js` to `loot.js`, `app.js`, `sync.js`, `load`, `suggest.test.js`, `reports.js`, `themes.js`, `pipeline.js`, `setLift`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `viewHome()` (e.g. with `route()` and `previewBase()`) actually correct?**
  _`viewHome()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `bgfx.js` be split into smaller, more focused modules?**
  _Cohesion score 0.05731707317073171 - nodes in this community are weakly interconnected._
- **Should `intro-scenes.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06554019457245264 - nodes in this community are weakly interconnected._