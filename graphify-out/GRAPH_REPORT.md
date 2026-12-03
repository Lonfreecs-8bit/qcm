# Graph Report - qcm  (2026-12-03)

## Corpus Check
- 103 files · ~237,281 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 13 file(s) not represented in the graph (top: .woff2 11, (none) 2)

## Summary
- 1965 nodes · 5687 edges · 64 communities (62 shown, 2 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 177 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `91bd3d6e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- gacha.js
- route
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
- loot.js
- themev2.js
- themes.js
- studio.js
- renderPanel
- pipeline.js
- train.js
- viewHome
- study.js
- learn.js
- guide.js
- advance
- route
- combo.test.js
- plan.js
- pixel.test.js
- qcm_admins
- market-flow.test.js
- errors.js
- history.js
- QCM Pro !
- fsrs.js
- viewSettings
- load
- events.js
- group.js
- catalog.js
- learn.test.js
- talk
- view
- call
- qcm_members
- manifest.json
- decodeGif
- qcm_duel_create
- traps.js
- package.json
- sw.js
- shopx.js
- qcm_market_items
- qcm_races
- backup.js
- qcm_events
- refresh
- CLAUDE.md
- ic
- find

## God Nodes (most connected - your core abstractions)
1. `viewSettings()` - 56 edges
2. `viewHome()` - 47 edges
3. `qcm_members` - 43 edges
4. `load()` - 39 edges
5. `ic()` - 38 edges
6. `route()` - 37 edges
7. `toast()` - 31 edges
8. `renderShop()` - 28 edges
9. `call()` - 27 edges
10. `viewResult()` - 27 edges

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

## Communities (64 total, 2 thin omitted)

### Community 0 - "gacha.js"
Cohesion: 0.14
Nodes (32): gachaPool(), rankOf(), SHARDS_COST, BANNERS, BASE_ODDS, COST, counters(), dailyDeals() (+24 more)

### Community 1 - "route"
Cohesion: 0.11
Nodes (25): configure(), applyAnim(), applyPrefs(), helpButton(), isLight(), previewIntro(), refreshMarket(), route() (+17 more)

### Community 2 - "bgfx.js"
Cohesion: 0.05
Nodes (45): abyssDraw(), anatomyDraw(), auroraDraw(), bands(), beat(), blobSprite(), breathDraw(), build() (+37 more)

### Community 3 - "intro-scenes.js"
Cohesion: 0.07
Nodes (53): BRAND, hexRgb(), INTRO_OPTS, introPlan(), INTROS, makeAudio(), makeGL(), pickIntro() (+45 more)

### Community 4 - "shop.js"
Cohesion: 0.06
Nodes (74): set(), setDim(), applyStyle(), adminLevel(), apply(), backupData(), banner(), bindSettings() (+66 more)

### Community 5 - "app.js"
Cohesion: 0.05
Nodes (48): ACCENTS, ago(), AN_ROWS, applyCorrections(), bindSettingsTabs(), CB_ROWS, CEL, clip() (+40 more)

### Community 6 - "market.js"
Cohesion: 0.07
Nodes (55): A, account(), admins(), alertCode(), dialog(), err(), fmtD(), help() (+47 more)

### Community 7 - "sync.js"
Cohesion: 0.12
Nodes (35): mergeNote(), akey(), apply(), b64(), better(), deriveKeys(), disable(), enable() (+27 more)

### Community 8 - "layers.js"
Cohesion: 0.07
Nodes (48): A, adaptStep(), detectRefresh(), drawHud(), due(), ensure(), LADDER, measure() (+40 more)

### Community 9 - "themes.js"
Cohesion: 0.08
Nodes (73): apply(), bind(), C, commit(), compute(), cssHex(), esc(), html() (+65 more)

### Community 10 - "cloud.js"
Cohesion: 0.10
Nodes (42): afterLocalReset(), cachedStats(), CloudError, countPending(), createGroup(), deviceToken(), doFlushRace(), emit() (+34 more)

### Community 11 - "reports.js"
Cohesion: 0.08
Nodes (46): bindSettings(), BUG_CATS, captureErrors(), CAT_IDS, clip(), decorate(), download(), envOf() (+38 more)

### Community 12 - "focus.js"
Cohesion: 0.11
Nodes (42): openFocus(), arrived(), avoidRect(), clamp(), clampBox(), draggable(), fromFrac(), getStored() (+34 more)

### Community 13 - "schema.sql"
Cohesion: 0.08
Nodes (15): qcm_admin_log, qcm_admin_log_group, _qcm_log(), qcm_market_list(), qcm_market_mine(), qcm_market_refund(), qcm_market_sales, qcm_market_sales_buyer (+7 more)

### Community 14 - "profile.js"
Cohesion: 0.09
Nodes (46): serverV6(), data(), stageOf(), drawDuels(), fetchAll(), finish(), flush(), homePill() (+38 more)

### Community 15 - "doudou-brain.js"
Cohesion: 0.11
Nodes (28): avg(), blankMemory(), DAY, decide(), dk(), EMOTIONS, facts(), feedback() (+20 more)

### Community 16 - "doudou.js"
Cohesion: 0.09
Nodes (30): style(), ACC_ALL, aura(), backSprite(), draw(), EMB, emblem(), EMO_TXT (+22 more)

### Community 17 - "loot.js"
Cohesion: 0.11
Nodes (32): addDays(), between(), bossApply(), bossExhausted(), bossHUD(), bossInit(), bossPhase(), CH_COL (+24 more)

### Community 18 - "themev2.js"
Cohesion: 0.10
Nodes (33): review(), base, CAT_THEMES, BLENDS, bytesOf(), cleanExtras(), cleanLayer(), cleanOverrides() (+25 more)

### Community 19 - "themes.js"
Cohesion: 0.12
Nodes (28): buyFreeze(), canBuyItem(), commitPull(), load(), rebuildMarket(), wallet(), balance(), buy() (+20 more)

### Community 20 - "studio.js"
Cohesion: 0.09
Nodes (39): blank(), resize(), autoFix(), bindLayerForm(), bindPixel(), blankPix(), BLEND_NAMES, chip() (+31 more)

### Community 21 - "renderPanel"
Cohesion: 0.19
Nodes (16): bossFxHTML(), endReveal(), fitQuestion(), hidePanel(), renderDock(), renderPanel(), reveal(), saveNote() (+8 more)

### Community 22 - "pipeline.js"
Cohesion: 0.13
Nodes (35): addDays(), buildChapter(), c0(), chapterList(), current(), dailyHints(), evaluate(), fmtD() (+27 more)

### Community 23 - "train.js"
Cohesion: 0.16
Nodes (28): recommend(), asSet(), buildDaily(), EXAM_BLOCKS, examTotal(), filterItems(), pickExam(), pickQuick() (+20 more)

### Community 24 - "viewHome"
Cohesion: 0.10
Nodes (49): badgesNow(), bestNow(), blockStats(), bossBanner(), brainCtx(), colorFor(), colVar(), dueCount() (+41 more)

### Community 25 - "study.js"
Cohesion: 0.12
Nodes (28): bindNotes(), favHTML(), notesHTML(), toggleFav(), bindPad(), clearHl(), closePad(), colorOf() (+20 more)

### Community 26 - "learn.js"
Cohesion: 0.14
Nodes (28): state(), answerTF(), bindDrag(), buildDeck(), chName(), drawTF(), drawTFEnd(), init() (+20 more)

### Community 27 - "guide.js"
Cohesion: 0.10
Nodes (34): ALL, answerHTML(), esc(), find(), INDEX, lev1(), mil, nice() (+26 more)

### Community 28 - "advance"
Cohesion: 0.15
Nodes (25): accName(), addXp(), advance(), applyFreezes(), celebrate(), checkBadges(), checkQuests(), checkQuestsNow() (+17 more)

### Community 29 - "route"
Cohesion: 0.13
Nodes (37): toCSV(), bindSheet(), commands(), doudouAction(), download(), dropSession(), exportBackup(), exportCSV() (+29 more)

### Community 30 - "combo.test.js"
Cohesion: 0.12
Nodes (32): clean(), FORTUNE, freqOf(), gauge(), IDLE_RESET_MS, initial(), longestRun(), nextTier() (+24 more)

### Community 31 - "plan.js"
Cohesion: 0.14
Nodes (25): addDays(), buildPlan(), cfg(), chapters(), chName(), current(), dkey(), fmtD() (+17 more)

### Community 32 - "pixel.test.js"
Cohesion: 0.19
Nodes (19): decodeFrames(), downscale(), ellipse(), fill(), flip(), gridFor(), hx(), layerFromImages() (+11 more)

### Community 33 - "qcm_admins"
Cohesion: 0.11
Nodes (19): _qcm_admin(), qcm_admin_claim(), qcm_admin_invite_create(), qcm_admin_invite_use(), qcm_admin_kick(), qcm_admin_members(), qcm_admin_rename(), qcm_admin_rescue_create() (+11 more)

### Community 34 - "market-flow.test.js"
Cohesion: 0.13
Nodes (16): encodeFrames(), age(), call(), events(), J(), L(), run(), sql() (+8 more)

### Community 35 - "errors.js"
Cohesion: 0.24
Nodes (18): bindSync(), Codes d'erreur : FAIT (09:5x), classify(), clear(), describe(), fromSyncState(), init(), known() (+10 more)

### Community 36 - "history.js"
Cohesion: 0.06
Nodes (57): acc(), add(), bestStreak(), computeStats(), dnum(), filterAttempts(), fin(), leitner() (+49 more)

### Community 37 - "QCM Pro !"
Cohesion: 0.10
Nodes (19): Barème, Ce qui est envoyé, Course d'examen blanc, Données et sauvegarde, Export des signalements (`qcmpro-reports`, version 1), Fonctionnalités, Format de la base (`qcm-base.json`), Installation (+11 more)

### Community 38 - "fsrs.js"
Cohesion: 0.20
Nodes (20): boxOf(), clamp(), d0(), forgetS(), grade(), intervalFor(), nextD(), recallS() (+12 more)

### Community 39 - "viewSettings"
Cohesion: 0.09
Nodes (41): replayState(), afterSync(), animInfo(), animSetHTML(), answeredToday(), bindErrors(), bindFile(), bindPrefRows() (+33 more)

### Community 40 - "load"
Cohesion: 0.24
Nodes (16): clear(), del(), deleteAttemptsWhere(), get(), kvDel(), open(), put(), putMany() (+8 more)

### Community 41 - "events.js"
Cohesion: 0.18
Nodes (19): checkEventsNow(), claimable(), claimId(), claims(), daysLeft(), EVENTS, isOpen(), list() (+11 more)

### Community 42 - "group.js"
Cohesion: 0.13
Nodes (41): me(), status(), ago(), bindTab(), challenge(), challengeHtml(), chapName(), copy() (+33 more)

### Community 43 - "catalog.js"
Cohesion: 0.09
Nodes (19): ACC_ITEMS, bySeries(), FRAME_ITEMS, FX(), FX_ITEMS, IDX, ITEMS, KINDS (+11 more)

### Community 44 - "learn.test.js"
Cohesion: 0.38
Nodes (10): viewSearch(), buildIndex(), CLS, markHTML(), norm(), search(), STOP, textOf() (+2 more)

### Community 45 - "talk"
Cohesion: 0.27
Nodes (13): ensure(), line(), memSave(), onAnswer(), P(), pickOne(), place(), resetPos() (+5 more)

### Community 46 - "view"
Cohesion: 0.33
Nodes (12): newPullId(), chests(), drawAcc(), init(), K, owned(), pct(), previewHTML() (+4 more)

### Community 47 - "call"
Cohesion: 0.22
Nodes (15): call(), clockOffset(), enabled(), fetchStats(), raceProgress(), serverNow(), bindRace(), createRace() (+7 more)

### Community 49 - "qcm_members"
Cohesion: 0.14
Nodes (17): qcm_admin_help(), qcm_admin_help_resolve(), qcm_create_group(), _qcm_duel_json(), qcm_group_stats(), qcm_groups, qcm_help, qcm_help_create() (+9 more)

### Community 51 - "manifest.json"
Cohesion: 0.20
Nodes (9): background_color, display, icons, name, orientation, scope, short_name, start_url (+1 more)

### Community 52 - "decodeGif"
Cohesion: 0.24
Nodes (8): decodeGif(), interlace(), lzw(), importPixel(), applyImported(), importDialog(), readImages(), rleDecode()

### Community 53 - "qcm_duel_create"
Cohesion: 0.14
Nodes (12): qcm_duel_create(), qcm_duel_decline(), qcm_duel_finish(), qcm_duel_list(), qcm_duels, qcm_duels_group, qcm_group_journey(), qcm_league() (+4 more)

### Community 54 - "traps.js"
Cohesion: 0.48
Nodes (6): extraStats(), isBeaten(), isTrap(), propHistory(), traps(), truth()

### Community 55 - "package.json"
Cohesion: 0.29
Nodes (6): description, name, private, scripts, test, type

### Community 58 - "shopx.js"
Cohesion: 0.16
Nodes (23): msToMidnight(), action(), card(), chips(), coin(), coll(), doudou(), eventHTML() (+15 more)

### Community 59 - "qcm_market_items"
Cohesion: 0.15
Nodes (11): qcm_admin_market(), qcm_admin_market_set(), qcm_market_buy(), qcm_market_get(), qcm_market_items, qcm_market_items_fp, qcm_market_items_group, qcm_market_report() (+3 more)

### Community 60 - "qcm_races"
Cohesion: 0.18
Nodes (13): _qcm_layer_ok(), _qcm_newcode(), _qcm_phase(), qcm_race_cancel(), qcm_race_create(), qcm_race_join(), _qcm_race_json(), qcm_race_players (+5 more)

### Community 61 - "backup.js"
Cohesion: 0.21
Nodes (15): akey(), BACKUP_VERSION, better(), buildBackup(), planImport(), validateBackup(), mergeChests(), validChests() (+7 more)

### Community 62 - "qcm_events"
Cohesion: 0.18
Nodes (7): qcm_clear_events(), qcm_events, qcm_events_member_ts, _qcm_market_budget(), qcm_market_publish(), _qcm_market_ready(), qcm_push_events()

### Community 67 - "refresh"
Cohesion: 0.24
Nodes (10): clamp(), drawMood(), emotion(), needs(), pathChoices(), traits(), mood(), personalityHTML() (+2 more)

### Community 70 - "ic"
Cohesion: 0.18
Nodes (19): importCard(), navKbd(), renderNav(), setNavHidden(), syncNavShow(), toggleMore(), ic(), medal() (+11 more)

### Community 72 - "find"
Cohesion: 0.31
Nodes (8): find(), burst(), burstFrom(), NOTES, setPack(), setStyle(), shapePath(), applyCosmetics()

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `classify()` connect `errors.js` to `route`, `cloud.js`, `app.js`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `viewSettings()` (e.g. with `route()` and `applyCorrections()`) actually correct?**
  _`viewSettings()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `gacha.js` be split into smaller, more focused modules?**
  _Cohesion score 0.1354723707664884 - nodes in this community are weakly interconnected._
- **Why does `runIntro()` connect `intro-scenes.js` to `route`, `app.js`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `viewHome()` (e.g. with `route()` and `previewBase()`) actually correct?**
  _`viewHome()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `route` be split into smaller, more focused modules?**
  _Cohesion score 0.1076923076923077 - nodes in this community are weakly interconnected._
- **Why does `checkPalette()` connect `themes.js` to `themes.js`, `catalog.js`, `profile.js`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._