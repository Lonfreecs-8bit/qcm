# Graph Report - qcm  (2026-12-03)

## Corpus Check
- 103 files · ~237,791 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 13 file(s) not represented in the graph (top: .woff2 11, (none) 2)

## Summary
- 1967 nodes · 5694 edges · 72 communities (70 shown, 2 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 177 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7efcf785`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- gacha.js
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
- loot.js
- themev2.js
- themes.js
- studio.js
- ic
- pipeline.js
- train.js
- viewHome
- study.js
- learn.js
- guide.js
- updateFoot
- route
- combo.test.js
- toast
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
- learn.test.js
- talk
- view
- call
- gamify.js
- qcm_members
- showChestOpening
- manifest.json
- decodeGif
- qcm_duel_create
- renderEditor
- package.json
- guideui.js
- sw.js
- shopx.js
- qcm_market_items
- qcm_races
- backup.js
- qcm_events
- rgba
- bands
- renderBase
- wallet
- refresh
- CLAUDE.md
- apply
- applyAnim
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

## Communities (72 total, 2 thin omitted)

### Community 0 - "gacha.js"
Cohesion: 0.16
Nodes (25): gachaPool(), rankOf(), SHARDS_COST, BANNERS, BASE_ODDS, COST, counters(), dailyDeals() (+17 more)

### Community 1 - "anim.js"
Cohesion: 0.16
Nodes (20): A, adaptStep(), configure(), detectRefresh(), drawHud(), due(), ensure(), LADDER (+12 more)

### Community 2 - "bgfx.js"
Cohesion: 0.06
Nodes (25): anatomyDraw(), beat(), build(), DD_HEART, doudouDraw(), drawDoudou(), E, FOREST (+17 more)

### Community 3 - "intro-scenes.js"
Cohesion: 0.07
Nodes (53): BRAND, hexRgb(), INTRO_OPTS, introPlan(), INTROS, makeAudio(), makeGL(), pickIntro() (+45 more)

### Community 4 - "shop.js"
Cohesion: 0.11
Nodes (40): backupData(), banner(), bindSettings(), buyItem(), closeEditor(), codeHTML(), commands(), disableCode() (+32 more)

### Community 5 - "app.js"
Cohesion: 0.05
Nodes (44): toCSV(), ACCENTS, AN_ROWS, bindSettingsTabs(), CB_ROWS, CEL, cleanPrefs(), COSM_RE (+36 more)

### Community 6 - "market.js"
Cohesion: 0.07
Nodes (58): A, account(), admins(), alertCode(), dialog(), err(), fmtD(), help() (+50 more)

### Community 7 - "sync.js"
Cohesion: 0.08
Nodes (59): ago(), bindErrors(), bindSync(), download(), errListHTML(), syncHTML(), Codes d'erreur : FAIT (09:5x), classify() (+51 more)

### Community 8 - "layers.js"
Cohesion: 0.15
Nodes (24): unsubscribe(), baseOpacity(), bindPointer(), canvasLayer(), E, effect(), FONT_FAMILIES, FONTS (+16 more)

### Community 9 - "themes.js"
Cohesion: 0.08
Nodes (70): apply(), bind(), C, commit(), compute(), cssHex(), esc(), html() (+62 more)

### Community 10 - "cloud.js"
Cohesion: 0.10
Nodes (41): afterLocalReset(), cachedStats(), clockOffset(), CloudError, countPending(), createGroup(), deviceToken(), emit() (+33 more)

### Community 11 - "reports.js"
Cohesion: 0.08
Nodes (50): reportsSetHTML(), bindSettings(), BUG_CATS, captureErrors(), CAT_IDS, clip(), decorate(), download() (+42 more)

### Community 12 - "focus.js"
Cohesion: 0.12
Nodes (41): openFocus(), arrived(), avoidRect(), clamp(), clampBox(), draggable(), fromFrac(), getStored() (+33 more)

### Community 13 - "schema.sql"
Cohesion: 0.08
Nodes (15): qcm_admin_log, qcm_admin_log_group, _qcm_log(), qcm_market_list(), qcm_market_mine(), qcm_market_refund(), qcm_market_sales, qcm_market_sales_buyer (+7 more)

### Community 14 - "profile.js"
Cohesion: 0.18
Nodes (24): asURL(), avatarHTML(), bannerStyle(), cardHTML(), clean(), cosm(), DEFAULT, doudouPfp() (+16 more)

### Community 15 - "doudou-brain.js"
Cohesion: 0.11
Nodes (29): avg(), blankMemory(), DAY, decide(), dk(), emotion(), EMOTIONS, facts() (+21 more)

### Community 16 - "doudou.js"
Cohesion: 0.10
Nodes (26): style(), ACC_ALL, aura(), backSprite(), draw(), EMB, emblem(), EMO_TXT (+18 more)

### Community 17 - "loot.js"
Cohesion: 0.10
Nodes (37): settleBoss(), addDays(), between(), bossApply(), bossExhausted(), bossHUD(), bossInit(), bossPhase() (+29 more)

### Community 18 - "themev2.js"
Cohesion: 0.10
Nodes (33): base, pixLayer(), CAT_THEMES, BLENDS, cleanExtras(), cleanLayer(), cleanOverrides(), cleanShape() (+25 more)

### Community 19 - "themes.js"
Cohesion: 0.09
Nodes (40): ACC_ITEMS, ITEMS, KINDS, RARITY, SERIES, SHARDS_GAIN, SLOTS, THEME_ITEMS (+32 more)

### Community 20 - "studio.js"
Cohesion: 0.08
Nodes (43): applyPreset(), autoFix(), bindLayerForm(), blankPix(), BLEND_NAMES, chip(), commit(), fillRoles() (+35 more)

### Community 21 - "ic"
Cohesion: 0.17
Nodes (21): badgesNow(), doudouSetHTML(), endReveal(), esc(), fileBtn(), fitQuestion(), focusSetHTML(), hidePanel() (+13 more)

### Community 22 - "pipeline.js"
Cohesion: 0.06
Nodes (64): startDaily(), addDays(), buildChapter(), c0(), chapterList(), current(), dailyHints(), dailyPool() (+56 more)

### Community 23 - "train.js"
Cohesion: 0.14
Nodes (31): viewExam(), medal(), P, TIER_LABEL, recommend(), asSet(), EXAM_BLOCKS, examTotal() (+23 more)

### Community 24 - "viewHome"
Cohesion: 0.13
Nodes (29): bestNow(), bindFile(), blockStats(), brainCtx(), dueCount(), examDays(), examName(), freezeStock() (+21 more)

### Community 25 - "study.js"
Cohesion: 0.11
Nodes (34): bossFxHTML(), optHtml(), qBodyNode(), renderPanel(), saveNote(), tutConf(), bindNotes(), favHTML() (+26 more)

### Community 26 - "learn.js"
Cohesion: 0.14
Nodes (28): state(), answerTF(), bindDrag(), buildDeck(), chName(), drawTF(), drawTFEnd(), init() (+20 more)

### Community 27 - "guide.js"
Cohesion: 0.13
Nodes (25): ALL, answerHTML(), esc(), find(), INDEX, lev1(), mil, nice() (+17 more)

### Community 28 - "updateFoot"
Cohesion: 0.26
Nodes (16): addXp(), advance(), applyFreezes(), celebrate(), checkBadges(), checkQuests(), checkQuestsNow(), finishExam() (+8 more)

### Community 29 - "route"
Cohesion: 0.22
Nodes (20): bindSheet(), goTo(), helpButton(), onBtn(), persistSession(), questionKey(), quit(), renderSheet() (+12 more)

### Community 30 - "combo.test.js"
Cohesion: 0.06
Nodes (59): reward(), screenIn(), event(), clean(), FORTUNE, freqOf(), gauge(), IDLE_RESET_MS (+51 more)

### Community 31 - "toast"
Cohesion: 0.14
Nodes (30): bossBanner(), clip(), colorFor(), colVar(), doudouAction(), errTabs(), go(), markPause() (+22 more)

### Community 32 - "pixel.test.js"
Cohesion: 0.19
Nodes (22): blank(), decodeFrames(), downscale(), ellipse(), fill(), flip(), gridFor(), hx() (+14 more)

### Community 33 - "qcm_admins"
Cohesion: 0.11
Nodes (19): _qcm_admin(), qcm_admin_claim(), qcm_admin_invite_create(), qcm_admin_invite_use(), qcm_admin_kick(), qcm_admin_members(), qcm_admin_rename(), qcm_admin_rescue_create() (+11 more)

### Community 34 - "market-flow.test.js"
Cohesion: 0.14
Nodes (15): encodeFrames(), age(), call(), events(), J(), L(), run(), sql() (+7 more)

### Community 35 - "motiv.test.js"
Cohesion: 0.23
Nodes (14): questsGen(), questsState(), evalBadges(), BONUS, DAILY, dayKey(), generate(), mondayOf() (+6 more)

### Community 36 - "history.js"
Cohesion: 0.13
Nodes (29): acc(), add(), bestStreak(), computeStats(), dnum(), filterAttempts(), fin(), leitner() (+21 more)

### Community 37 - "QCM Pro !"
Cohesion: 0.10
Nodes (19): Barème, Ce qui est envoyé, Course d'examen blanc, Données et sauvegarde, Export des signalements (`qcmpro-reports`, version 1), Fonctionnalités, Format de la base (`qcm-base.json`), Installation (+11 more)

### Community 38 - "fsrs.js"
Cohesion: 0.21
Nodes (18): boxOf(), clamp(), d0(), forgetS(), grade(), intervalFor(), nextD(), recallS() (+10 more)

### Community 39 - "commands"
Cohesion: 0.16
Nodes (19): applyPrefs(), checkEventsNow(), commands(), currentRoute(), eventData(), homeExtras(), isLight(), maybeDoudouTip() (+11 more)

### Community 40 - "viewSettings"
Cohesion: 0.15
Nodes (35): replayState(), afterSync(), answeredToday(), applyCorrections(), bindSeg(), deleteSessions(), dropSession(), exportBackup() (+27 more)

### Community 41 - "events.js"
Cohesion: 0.20
Nodes (15): buildBackup(), validateBackup(), claimable(), claimId(), claims(), daysLeft(), EVENTS, isOpen() (+7 more)

### Community 42 - "group.js"
Cohesion: 0.10
Nodes (54): enabled(), me(), serverNow(), status(), ago(), bindRace(), bindTab(), challenge() (+46 more)

### Community 43 - "catalog.js"
Cohesion: 0.11
Nodes (9): bySeries(), FRAME_ITEMS, FX(), FX_ITEMS, IDX, RARITY_COLOR, RARITY_NAME, SOUND_ITEMS (+1 more)

### Community 44 - "learn.test.js"
Cohesion: 0.19
Nodes (19): extraStats(), viewSearch(), buildIndex(), CLS, markHTML(), norm(), search(), STOP (+11 more)

### Community 45 - "talk"
Cohesion: 0.23
Nodes (15): bindPrefRows(), ensure(), line(), memSave(), onAnswer(), P(), pickOne(), place() (+7 more)

### Community 46 - "view"
Cohesion: 0.20
Nodes (19): freeReady(), newItems(), newPullId(), planRedeem(), pullCount(), pullPurchaseId(), pulls(), shards() (+11 more)

### Community 47 - "call"
Cohesion: 0.21
Nodes (19): call(), raceProgress(), serverV6(), drawDuels(), fetchAll(), finish(), flush(), homePill() (+11 more)

### Community 48 - "gamify.js"
Cohesion: 0.21
Nodes (14): badgeCtx(), BADGES, levelFor(), levelStart(), mastery(), masteryTier(), RANK, tierAtLeast() (+6 more)

### Community 49 - "qcm_members"
Cohesion: 0.14
Nodes (17): qcm_admin_help(), qcm_admin_help_resolve(), qcm_create_group(), _qcm_duel_json(), qcm_group_stats(), qcm_groups, qcm_help, qcm_help_create() (+9 more)

### Community 50 - "showChestOpening"
Cohesion: 0.21
Nodes (13): accName(), chestCardHTML(), createChest(), lootLine(), mountChest(), openChest(), saveChests(), showChestOpening() (+5 more)

### Community 51 - "manifest.json"
Cohesion: 0.20
Nodes (9): background_color, display, icons, name, orientation, scope, short_name, start_url (+1 more)

### Community 52 - "decodeGif"
Cohesion: 0.28
Nodes (7): decodeGif(), interlace(), lzw(), importPixel(), applyImported(), importDialog(), readImages()

### Community 53 - "qcm_duel_create"
Cohesion: 0.14
Nodes (12): qcm_duel_create(), qcm_duel_decline(), qcm_duel_finish(), qcm_duel_list(), qcm_duels, qcm_duels_group, qcm_group_journey(), qcm_league() (+4 more)

### Community 54 - "renderEditor"
Cohesion: 0.23
Nodes (13): clearDraft(), cloneT(), exportTheme(), importTheme(), lightKey(), markDirty(), newId(), newTheme() (+5 more)

### Community 55 - "package.json"
Cohesion: 0.29
Nodes (6): description, name, private, scripts, test, type

### Community 56 - "guideui.js"
Cohesion: 0.33
Nodes (9): init(), mark(), missHTML(), qaHTML(), resultsHTML(), runTour(), seen(), TOUR_KEY() (+1 more)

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
Cohesion: 0.31
Nodes (10): akey(), BACKUP_VERSION, better(), describeBackup(), planImport(), mergeChests(), mergeReports(), mergeNote() (+2 more)

### Community 62 - "qcm_events"
Cohesion: 0.18
Nodes (7): qcm_clear_events(), qcm_events, qcm_events_member_ts, _qcm_market_budget(), qcm_market_publish(), _qcm_market_ready(), qcm_push_events()

### Community 63 - "rgba"
Cohesion: 0.33
Nodes (9): abyssDraw(), auroraDraw(), breathDraw(), ecgDraw(), ecgWave(), hex(), mixc(), rgba() (+1 more)

### Community 64 - "bands"
Cohesion: 0.42
Nodes (9): bands(), blobSprite(), disk(), doudouInit(), forestInit(), meadowInit(), off(), skyInit() (+1 more)

### Community 65 - "renderBase"
Cohesion: 0.31
Nodes (9): asDataURL(), ltSeed(), pickLayerImage(), readImage(), readStill(), renderBase(), samplePixels(), suggestFromImage() (+1 more)

### Community 66 - "wallet"
Cohesion: 0.31
Nodes (9): buyFreeze(), canBuyItem(), commitPull(), wallet(), balance(), buy(), canBuy(), coinsEarned() (+1 more)

### Community 67 - "refresh"
Cohesion: 0.19
Nodes (14): clamp(), drawMood(), needs(), pathChoices(), traits(), memories(), mood(), moodTxt() (+6 more)

### Community 69 - "apply"
Cohesion: 0.33
Nodes (7): set(), applyStyle(), apply(), resolvePreview(), store(), varsOf(), cssVars()

### Community 70 - "applyAnim"
Cohesion: 0.67
Nodes (3): applyAnim(), setGain(), setGain()

### Community 72 - "find"
Cohesion: 0.31
Nodes (8): find(), burst(), burstFrom(), NOTES, setPack(), setStyle(), shapePath(), applyCosmetics()

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `runIntro()` connect `intro-scenes.js` to `app.js`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `viewSettings()` (e.g. with `previewBackup()` and `route()`) actually correct?**
  _`viewSettings()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `bgfx.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06060606060606061 - nodes in this community are weakly interconnected._
- **Why does `review()` connect `fsrs.js` to `learn.test.js`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `viewHome()` (e.g. with `route()` and `previewBase()`) actually correct?**
  _`viewHome()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `intro-scenes.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06554019457245264 - nodes in this community are weakly interconnected._
- **Why does `classify()` connect `sync.js` to `cloud.js`, `app.js`, `commands`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._