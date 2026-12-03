# Graph Report - qcm  (2026-12-03)

## Corpus Check
- 105 files · ~241,206 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 13 file(s) not represented in the graph (top: .woff2 11, (none) 2)

## Summary
- 1976 nodes · 5714 edges · 73 communities (71 shown, 2 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 176 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d962e766`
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
- themes.js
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
- errors.js
- pipeline.js
- train.js
- viewHome
- study.js
- learn.js
- plan.js
- kvSet
- route
- combo.test.js
- viewResult
- pixel.test.js
- qcm_admins
- market-flow.test.js
- motiv.test.js
- history.js
- QCM Pro !
- fsrs.js
- commands
- viewSettings
- events.js
- group.js
- catalog.js
- backup.js
- talk
- view
- renderShop
- gamify.js
- qcm_members
- renderLootSection
- manifest.json
- decodeGif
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
- renderPanel
- learn.test.js
- analytics.js
- purchase
- build
- CLAUDE.md
- apply
- bands
- rgba
- Pipelines sur mesure par chapitre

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
- `Éditeur de thèmes : suggestions et couleurs complètes (FAIT, après la PR #13)` --references--> `autoFix()`  [INFERRED]
  docs/ROADMAP-v10.md → studio.js
- `Reste à faire sur les couleurs (liste d'origine, voir « FAIT » ci-dessus) (ajouté à 09:0x, à traiter dans la foulée de l'étape 1)` --references--> `applyRoles()`  [INFERRED]
  docs/ROADMAP-v10.md → suggest.js
- `PRIORITÉ après les ajouts 1 à 4 : diagnostic et correction de « Synchronisation impossible pour le moment »` --references--> `flushRace()`  [INFERRED]
  docs/ROADMAP-v10.md → cloud.js
- `PRIORITÉ après les ajouts 1 à 4 : diagnostic et correction de « Synchronisation impossible pour le moment »` --references--> `serverV5()`  [INFERRED]
  docs/ROADMAP-v10.md → cloud.js
- `PRIORITÉ après les ajouts 1 à 4 : diagnostic et correction de « Synchronisation impossible pour le moment »` --references--> `sync()`  [INFERRED]
  docs/ROADMAP-v10.md → cloud.js

## Import Cycles
- None detected.

## Communities (73 total, 2 thin omitted)

### Community 0 - "loot.js"
Cohesion: 0.11
Nodes (34): addDays(), between(), bossApply(), bossExhausted(), bossHUD(), bossInit(), bossPhase(), CH_COL (+26 more)

### Community 1 - "anim.js"
Cohesion: 0.18
Nodes (18): A, adaptStep(), configure(), detectRefresh(), drawHud(), due(), ensure(), LADDER (+10 more)

### Community 2 - "bgfx.js"
Cohesion: 0.06
Nodes (20): anatomyDraw(), beat(), DD_HEART, doudouDraw(), drawDoudou(), E, ecgDraw(), ecgWave() (+12 more)

### Community 3 - "intro-scenes.js"
Cohesion: 0.07
Nodes (53): BRAND, hexRgb(), INTRO_OPTS, introPlan(), INTROS, makeAudio(), makeGL(), pickIntro() (+45 more)

### Community 4 - "shop.js"
Cohesion: 0.10
Nodes (33): res(), adminLevel(), asDataURL(), backupData(), clearDraft(), cloneT(), codeHTML(), exportTheme() (+25 more)

### Community 5 - "app.js"
Cohesion: 0.04
Nodes (51): ACCENTS, ago(), AN_ROWS, bindSettingsTabs(), CB_ROWS, CEL, COSM_RE, DD_ROWS (+43 more)

### Community 6 - "market.js"
Cohesion: 0.07
Nodes (55): A, account(), admins(), alertCode(), dialog(), err(), fmtD(), help() (+47 more)

### Community 7 - "sync.js"
Cohesion: 0.12
Nodes (34): akey(), apply(), b64(), better(), deriveKeys(), digest(), disable(), enable() (+26 more)

### Community 8 - "layers.js"
Cohesion: 0.15
Nodes (24): unsubscribe(), baseOpacity(), bindPointer(), canvasLayer(), E, effect(), FONT_FAMILIES, FONTS (+16 more)

### Community 9 - "themes.js"
Cohesion: 0.08
Nodes (73): apply(), bind(), C, commit(), compute(), cssHex(), esc(), html() (+65 more)

### Community 10 - "cloud.js"
Cohesion: 0.10
Nodes (44): afterLocalReset(), cachedStats(), clockOffset(), CloudError, countPending(), createGroup(), deviceToken(), doFlushRace() (+36 more)

### Community 11 - "reports.js"
Cohesion: 0.08
Nodes (49): ended(), ensure(), bindSettings(), BUG_CATS, captureErrors(), CAT_IDS, clip(), decorate() (+41 more)

### Community 12 - "focus.js"
Cohesion: 0.11
Nodes (42): openFocus(), arrived(), avoidRect(), clamp(), clampBox(), draggable(), fromFrac(), getStored() (+34 more)

### Community 13 - "schema.sql"
Cohesion: 0.08
Nodes (15): qcm_admin_log, qcm_admin_log_group, _qcm_log(), qcm_market_list(), qcm_market_mine(), qcm_market_refund(), qcm_market_sales, qcm_market_sales_buyer (+7 more)

### Community 14 - "profile.js"
Cohesion: 0.09
Nodes (45): serverV6(), data(), drawDuels(), fetchAll(), finish(), flush(), homePill(), init() (+37 more)

### Community 15 - "doudou-brain.js"
Cohesion: 0.11
Nodes (32): avg(), blankMemory(), clamp(), DAY, decide(), dk(), emotion(), EMOTIONS (+24 more)

### Community 16 - "doudou.js"
Cohesion: 0.09
Nodes (30): ACC_ALL, aura(), backSprite(), draw(), EMB, emblem(), EMO_TXT, EYES (+22 more)

### Community 17 - "guide.js"
Cohesion: 0.10
Nodes (34): ALL, answerHTML(), esc(), find(), INDEX, lev1(), mil, nice() (+26 more)

### Community 18 - "themev2.js"
Cohesion: 0.10
Nodes (35): decodeFrames(), review(), base, CAT_THEMES, BLENDS, bytesOf(), cleanExtras(), cleanLayer() (+27 more)

### Community 19 - "themes.js"
Cohesion: 0.09
Nodes (33): buyFreeze(), canBuyItem(), commitPull(), freezesBought(), grantItem(), grantMany(), nameOf(), wallet() (+25 more)

### Community 20 - "studio.js"
Cohesion: 0.09
Nodes (39): blank(), resize(), autoFix(), bindLayerForm(), bindPixel(), blankPix(), BLEND_NAMES, chip() (+31 more)

### Community 21 - "errors.js"
Cohesion: 0.24
Nodes (18): bindSync(), Codes d'erreur : FAIT (09:5x), classify(), clear(), describe(), fromSyncState(), init(), known() (+10 more)

### Community 22 - "pipeline.js"
Cohesion: 0.11
Nodes (41): addDays(), buildChapter(), c0(), chapterList(), curate(), current(), dailyHints(), dailyPool() (+33 more)

### Community 23 - "train.js"
Cohesion: 0.16
Nodes (28): recommend(), asSet(), buildDaily(), EXAM_BLOCKS, examTotal(), filterItems(), pickExam(), pickQuick() (+20 more)

### Community 24 - "viewHome"
Cohesion: 0.13
Nodes (31): badgesNow(), bestNow(), blockStats(), brainCtx(), dueCount(), esc(), examDays(), freezeStock() (+23 more)

### Community 25 - "study.js"
Cohesion: 0.12
Nodes (28): bindNotes(), favHTML(), notesHTML(), toggleFav(), bindPad(), clearHl(), closePad(), colorOf() (+20 more)

### Community 26 - "learn.js"
Cohesion: 0.12
Nodes (32): state(), answerTF(), bindDrag(), buildDeck(), chName(), drawTF(), drawTFEnd(), init() (+24 more)

### Community 27 - "plan.js"
Cohesion: 0.14
Nodes (25): addDays(), buildPlan(), cfg(), chapters(), chName(), current(), dkey(), fmtD() (+17 more)

### Community 28 - "kvSet"
Cohesion: 0.35
Nodes (12): addXp(), advance(), celebrate(), checkBadges(), checkQuests(), checkQuestsNow(), finishExam(), level() (+4 more)

### Community 29 - "route"
Cohesion: 0.15
Nodes (35): bindSheet(), doudouAction(), dropSession(), go(), goTo(), helpButton(), markPause(), newId() (+27 more)

### Community 30 - "combo.test.js"
Cohesion: 0.06
Nodes (59): reward(), screenIn(), event(), clean(), FORTUNE, freqOf(), gauge(), IDLE_RESET_MS (+51 more)

### Community 31 - "viewResult"
Cohesion: 0.24
Nodes (10): bossBanner(), clip(), colorFor(), colVar(), errTabs(), simBlock(), startReview(), tutLabel() (+2 more)

### Community 32 - "pixel.test.js"
Cohesion: 0.20
Nodes (18): downscale(), ellipse(), fill(), flip(), gridFor(), hx(), layerFromImages(), line() (+10 more)

### Community 33 - "qcm_admins"
Cohesion: 0.11
Nodes (19): _qcm_admin(), qcm_admin_claim(), qcm_admin_invite_create(), qcm_admin_invite_use(), qcm_admin_kick(), qcm_admin_members(), qcm_admin_rename(), qcm_admin_rescue_create() (+11 more)

### Community 34 - "market-flow.test.js"
Cohesion: 0.14
Nodes (17): encodeFrames(), age(), call(), events(), J(), L(), run(), sql() (+9 more)

### Community 35 - "motiv.test.js"
Cohesion: 0.22
Nodes (14): questsGen(), mood(), BONUS, DAILY, dayKey(), generate(), mondayOf(), pick() (+6 more)

### Community 36 - "history.js"
Cohesion: 0.17
Nodes (18): retention(), bars(), F, fmtWhen(), H, initHistory(), MODES, pct() (+10 more)

### Community 37 - "QCM Pro !"
Cohesion: 0.10
Nodes (19): Barème, Ce qui est envoyé, Course d'examen blanc, Données et sauvegarde, Export des signalements (`qcmpro-reports`, version 1), Fonctionnalités, Format de la base (`qcm-base.json`), Installation (+11 more)

### Community 38 - "fsrs.js"
Cohesion: 0.21
Nodes (18): boxOf(), clamp(), d0(), forgetS(), grade(), intervalFor(), nextD(), recallS() (+10 more)

### Community 39 - "commands"
Cohesion: 0.17
Nodes (18): applyPrefs(), commands(), currentRoute(), fileBtn(), homeExtras(), importCard(), isLight(), maybeDoudouTip() (+10 more)

### Community 40 - "viewSettings"
Cohesion: 0.10
Nodes (42): replayState(), toCSV(), afterSync(), animInfo(), animSetHTML(), answeredToday(), applyCorrections(), applyFreezes() (+34 more)

### Community 41 - "events.js"
Cohesion: 0.26
Nodes (14): checkEventsNow(), ev(), claimable(), claimId(), claims(), daysLeft(), EVENTS, isOpen() (+6 more)

### Community 42 - "group.js"
Cohesion: 0.12
Nodes (44): me(), status(), ago(), bindTab(), challenge(), challengeHtml(), chapName(), copy() (+36 more)

### Community 43 - "catalog.js"
Cohesion: 0.09
Nodes (17): ACC_ITEMS, FRAME_ITEMS, FX(), FX_ITEMS, IDX, ITEMS, KINDS, RARITY (+9 more)

### Community 44 - "backup.js"
Cohesion: 0.24
Nodes (15): akey(), BACKUP_VERSION, better(), buildBackup(), planImport(), validateBackup(), mergeChests(), validChests() (+7 more)

### Community 45 - "talk"
Cohesion: 0.17
Nodes (19): drawMood(), newMarks(), ensure(), greet(), line(), memSave(), onAnswer(), P() (+11 more)

### Community 46 - "view"
Cohesion: 0.11
Nodes (42): gachaPool(), rankOf(), SHARDS_COST, BANNERS, BASE_ODDS, COST, counters(), DEAL (+34 more)

### Community 47 - "renderShop"
Cohesion: 0.18
Nodes (19): commands(), drawThumbs(), isAnim(), isClassic(), ltSeed(), mode(), openEditor(), owns() (+11 more)

### Community 48 - "gamify.js"
Cohesion: 0.18
Nodes (14): bestStreak(), badgeCtx(), BADGES, extraStats(), levelStart(), mastery(), masteryTier(), RANK (+6 more)

### Community 49 - "qcm_members"
Cohesion: 0.14
Nodes (17): qcm_admin_help(), qcm_admin_help_resolve(), qcm_create_group(), _qcm_duel_json(), qcm_group_stats(), qcm_groups, qcm_help, qcm_help_create() (+9 more)

### Community 50 - "renderLootSection"
Cohesion: 0.12
Nodes (24): accName(), chestCardHTML(), createChest(), lootLine(), mountChest(), nextCelebration(), openChest(), refreshMarket() (+16 more)

### Community 51 - "manifest.json"
Cohesion: 0.20
Nodes (9): background_color, display, icons, name, orientation, scope, short_name, start_url (+1 more)

### Community 52 - "decodeGif"
Cohesion: 0.28
Nodes (7): decodeGif(), interlace(), lzw(), importPixel(), applyImported(), importDialog(), readImages()

### Community 53 - "qcm_duel_create"
Cohesion: 0.14
Nodes (12): qcm_duel_create(), qcm_duel_decline(), qcm_duel_finish(), qcm_duel_list(), qcm_duels, qcm_duels_group, qcm_group_journey(), qcm_league() (+4 more)

### Community 54 - "call"
Cohesion: 0.33
Nodes (11): call(), enabled(), fetchStats(), serverNow(), bindRace(), createRace(), errMsg(), homeGroupCard() (+3 more)

### Community 55 - "package.json"
Cohesion: 0.29
Nodes (6): description, name, private, scripts, test, type

### Community 56 - "db.js"
Cohesion: 0.24
Nodes (16): clear(), del(), deleteAttemptsWhere(), get(), kvDel(), open(), put(), putMany() (+8 more)

### Community 58 - "shopx.js"
Cohesion: 0.12
Nodes (29): bySeries(), find(), setPack(), setStyle(), dailyDeals(), msToMidnight(), applyCosmetics(), action() (+21 more)

### Community 59 - "qcm_market_items"
Cohesion: 0.15
Nodes (11): qcm_admin_market(), qcm_admin_market_set(), qcm_market_buy(), qcm_market_get(), qcm_market_items, qcm_market_items_fp, qcm_market_items_group, qcm_market_report() (+3 more)

### Community 60 - "qcm_races"
Cohesion: 0.18
Nodes (13): _qcm_layer_ok(), _qcm_newcode(), _qcm_phase(), qcm_race_cancel(), qcm_race_create(), qcm_race_join(), _qcm_race_json(), qcm_race_players (+5 more)

### Community 61 - "setLift"
Cohesion: 0.27
Nodes (10): bindSettings(), disableCode(), load(), rebuildMarket(), resolve(), tryCode(), useSkin(), validate() (+2 more)

### Community 62 - "qcm_events"
Cohesion: 0.18
Nodes (7): qcm_clear_events(), qcm_events, qcm_events_member_ts, _qcm_market_budget(), qcm_market_publish(), _qcm_market_ready(), qcm_push_events()

### Community 63 - "renderPanel"
Cohesion: 0.21
Nodes (15): bossFxHTML(), endReveal(), fitQuestion(), hidePanel(), renderDock(), renderPanel(), reveal(), saveNote() (+7 more)

### Community 64 - "learn.test.js"
Cohesion: 0.29
Nodes (13): viewSearch(), buildIndex(), CLS, markHTML(), norm(), search(), STOP, textOf() (+5 more)

### Community 65 - "analytics.js"
Cohesion: 0.38
Nodes (10): acc(), add(), computeStats(), dnum(), filterAttempts(), fin(), leitner(), median() (+2 more)

### Community 66 - "purchase"
Cohesion: 0.27
Nodes (10): setDim(), banner(), buyItem(), closeEditor(), endPreview(), onRoute(), previewCustom(), purchase() (+2 more)

### Community 67 - "build"
Cohesion: 0.31
Nodes (9): style(), applyAnim(), build(), frame(), host(), loop(), setGain(), stopLoop() (+1 more)

### Community 69 - "apply"
Cohesion: 0.40
Nodes (6): set(), applyStyle(), apply(), store(), varsOf(), cssVars()

### Community 70 - "bands"
Cohesion: 0.42
Nodes (9): bands(), blobSprite(), disk(), doudouInit(), forestInit(), meadowInit(), off(), skyInit() (+1 more)

### Community 71 - "rgba"
Cohesion: 0.48
Nodes (7): abyssDraw(), auroraDraw(), breathDraw(), hex(), mixc(), rgba(), starsDraw()

### Community 72 - "Pipelines sur mesure par chapitre"
Cohesion: 0.50
Nodes (3): Pipelines sur mesure par chapitre, Rédiger un chapitre, État

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `init()` connect `market.js` to `purchase`, `shop.js`, `app.js`, `profile.js`, `setLift`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `viewSettings()` (e.g. with `route()` and `applyCorrections()`) actually correct?**
  _`viewSettings()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `loot.js` be split into smaller, more focused modules?**
  _Cohesion score 0.10810810810810811 - nodes in this community are weakly interconnected._
- **Why does `runIntro()` connect `intro-scenes.js` to `app.js`?**
  _High betweenness centrality (0.011) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `viewHome()` (e.g. with `route()` and `previewBase()`) actually correct?**
  _`viewHome()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `bgfx.js` be split into smaller, more focused modules?**
  _Cohesion score 0.05897435897435897 - nodes in this community are weakly interconnected._
- **Why does `next()` connect `fsrs.js` to `viewSettings`, `analytics.js`, `learn.test.js`, `app.js`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._