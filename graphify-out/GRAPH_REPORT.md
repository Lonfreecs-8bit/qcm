# Graph Report - qcm  (2026-12-03)

## Corpus Check
- 103 files · ~238,936 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 13 file(s) not represented in the graph (top: .woff2 11, (none) 2)

## Summary
- 1969 nodes · 5705 edges · 67 communities (65 shown, 2 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 176 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a338e26a`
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
- viewSettings
- pipeline.js
- train.js
- viewHome
- study.js
- learn.js
- plan.js
- kvSet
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
- traps.js
- talk
- view
- call
- gamify.js
- qcm_members
- showChestOpening
- manifest.json
- decodeGif
- qcm_duel_create
- call
- package.json
- paletteTab
- sw.js
- shopx.js
- qcm_market_items
- qcm_races
- setLift
- qcm_events
- priceTab
- CLAUDE.md
- apply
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
- `Reste à faire sur les couleurs (liste d'origine, voir « FAIT » ci-dessus) (ajouté à 09:0x, à traiter dans la foulée de l'étape 1)` --references--> `applyRoles()`  [INFERRED]
  docs/ROADMAP-v10.md → suggest.js
- `Éditeur de thèmes : suggestions et couleurs complètes (FAIT, après la PR #13)` --references--> `checkPalette()`  [INFERRED]
  docs/ROADMAP-v10.md → themes.js
- `PRIORITÉ après les ajouts 1 à 4 : diagnostic et correction de « Synchronisation impossible pour le moment »` --references--> `flushRace()`  [INFERRED]
  docs/ROADMAP-v10.md → cloud.js
- `PRIORITÉ après les ajouts 1 à 4 : diagnostic et correction de « Synchronisation impossible pour le moment »` --references--> `serverV5()`  [INFERRED]
  docs/ROADMAP-v10.md → cloud.js
- `PRIORITÉ après les ajouts 1 à 4 : diagnostic et correction de « Synchronisation impossible pour le moment »` --references--> `sync()`  [INFERRED]
  docs/ROADMAP-v10.md → cloud.js

## Import Cycles
- None detected.

## Communities (67 total, 2 thin omitted)

### Community 0 - "gacha.js"
Cohesion: 0.15
Nodes (25): gachaPool(), ITEMS, rankOf(), SHARDS_COST, SHARDS_GAIN, BANNERS, BASE_ODDS, COST (+17 more)

### Community 1 - "anim.js"
Cohesion: 0.17
Nodes (19): A, adaptStep(), configure(), detectRefresh(), drawHud(), due(), ensure(), LADDER (+11 more)

### Community 2 - "bgfx.js"
Cohesion: 0.05
Nodes (45): applyAnim(), abyssDraw(), anatomyDraw(), auroraDraw(), bands(), beat(), blobSprite(), breathDraw() (+37 more)

### Community 3 - "intro-scenes.js"
Cohesion: 0.07
Nodes (53): BRAND, hexRgb(), INTRO_OPTS, introPlan(), INTROS, makeAudio(), makeGL(), pickIntro() (+45 more)

### Community 4 - "shop.js"
Cohesion: 0.09
Nodes (57): asDataURL(), banner(), buyItem(), clearDraft(), cloneT(), closeEditor(), commands(), drawThumbs() (+49 more)

### Community 5 - "app.js"
Cohesion: 0.05
Nodes (42): ACCENTS, AN_ROWS, bindSettingsTabs(), CB_ROWS, CEL, COSM_RE, DD_ROWS, DEF_PREFS (+34 more)

### Community 6 - "market.js"
Cohesion: 0.07
Nodes (57): A, account(), admins(), alertCode(), dialog(), err(), fmtD(), help() (+49 more)

### Community 7 - "sync.js"
Cohesion: 0.09
Nodes (54): bindSync(), previewBase(), readJSON(), Codes d'erreur : FAIT (09:5x), classify(), describe(), fromSyncState(), init() (+46 more)

### Community 8 - "layers.js"
Cohesion: 0.15
Nodes (25): unsubscribe(), baseOpacity(), bindPointer(), canvasLayer(), E, effect(), FONT_FAMILIES, FONTS (+17 more)

### Community 9 - "themes.js"
Cohesion: 0.10
Nodes (61): apply(), bind(), C, commit(), compute(), cssHex(), esc(), html() (+53 more)

### Community 10 - "cloud.js"
Cohesion: 0.11
Nodes (37): afterLocalReset(), CloudError, countPending(), createGroup(), deviceToken(), doFlushRace(), emit(), flushRace() (+29 more)

### Community 11 - "reports.js"
Cohesion: 0.06
Nodes (63): reportsSetHTML(), akey(), BACKUP_VERSION, better(), buildBackup(), describeBackup(), planImport(), validateBackup() (+55 more)

### Community 12 - "focus.js"
Cohesion: 0.12
Nodes (41): openFocus(), arrived(), avoidRect(), clamp(), clampBox(), draggable(), fromFrac(), getStored() (+33 more)

### Community 13 - "schema.sql"
Cohesion: 0.08
Nodes (15): qcm_admin_log, qcm_admin_log_group, _qcm_log(), qcm_market_list(), qcm_market_mine(), qcm_market_refund(), qcm_market_sales, qcm_market_sales_buyer (+7 more)

### Community 14 - "profile.js"
Cohesion: 0.17
Nodes (28): serverV6(), renderPeople(), asURL(), avatarHTML(), bannerStyle(), cardHTML(), clean(), cosm() (+20 more)

### Community 15 - "doudou-brain.js"
Cohesion: 0.10
Nodes (33): avg(), blankMemory(), clamp(), DAY, decide(), dk(), emotion(), EMOTIONS (+25 more)

### Community 16 - "doudou.js"
Cohesion: 0.08
Nodes (36): style(), ACC_ALL, aura(), backSprite(), drawMood(), draw(), EMB, emblem() (+28 more)

### Community 17 - "loot.js"
Cohesion: 0.05
Nodes (75): sessionDetails(), settleBoss(), ALL, answerHTML(), esc(), find(), INDEX, lev1() (+67 more)

### Community 18 - "themev2.js"
Cohesion: 0.11
Nodes (33): base, cleanCustom(), isMarketId(), BLENDS, cleanExtras(), cleanLayer(), cleanOverrides(), cleanShape() (+25 more)

### Community 19 - "themes.js"
Cohesion: 0.11
Nodes (39): THEME_ITEMS, À faire (dans cet ordre), buyFreeze(), canBuyItem(), commitPull(), grantItem(), load(), wallet() (+31 more)

### Community 20 - "studio.js"
Cohesion: 0.10
Nodes (30): bindLayerForm(), blankPix(), BLEND_NAMES, chip(), commit(), FONT_NAMES, frames(), FX_NAMES (+22 more)

### Community 21 - "viewSettings"
Cohesion: 0.18
Nodes (21): animSetHTML(), bindErrors(), bossBanner(), doudouSetHTML(), errListHTML(), esc(), fileBtn(), focusSetHTML() (+13 more)

### Community 22 - "pipeline.js"
Cohesion: 0.12
Nodes (40): startDaily(), addDays(), buildChapter(), c0(), chapterList(), current(), dailyHints(), dailyPool() (+32 more)

### Community 23 - "train.js"
Cohesion: 0.13
Nodes (33): medal(), P, TIER_LABEL, recommend(), asSet(), buildDaily(), EXAM_BLOCKS, examTotal() (+25 more)

### Community 24 - "viewHome"
Cohesion: 0.14
Nodes (27): ago(), applyFreezes(), bestNow(), bindFile(), blockStats(), brainCtx(), colorFor(), colVar() (+19 more)

### Community 25 - "study.js"
Cohesion: 0.10
Nodes (35): bossFxHTML(), examName(), optHtml(), qBodyNode(), renderPanel(), saveNote(), tutConf(), bindNotes() (+27 more)

### Community 26 - "learn.js"
Cohesion: 0.11
Nodes (38): state(), answerTF(), bindDrag(), buildDeck(), chName(), drawTF(), drawTFEnd(), init() (+30 more)

### Community 27 - "plan.js"
Cohesion: 0.14
Nodes (25): addDays(), buildPlan(), cfg(), chapters(), chName(), current(), dkey(), fmtD() (+17 more)

### Community 28 - "kvSet"
Cohesion: 0.32
Nodes (12): addXp(), celebrate(), checkBadges(), checkQuests(), checkQuestsNow(), finishExam(), homeQuests(), noteRaceWin() (+4 more)

### Community 29 - "route"
Cohesion: 0.16
Nodes (30): advance(), bindSheet(), endReveal(), fitQuestion(), goTo(), hidePanel(), markPause(), onBtn() (+22 more)

### Community 30 - "combo.test.js"
Cohesion: 0.06
Nodes (60): reward(), screenIn(), event(), clean(), FORTUNE, freqOf(), gauge(), IDLE_RESET_MS (+52 more)

### Community 31 - "toast"
Cohesion: 0.22
Nodes (22): clip(), doudouAction(), errTabs(), go(), helpButton(), newId(), openSession(), resumeSession() (+14 more)

### Community 32 - "pixel.test.js"
Cohesion: 0.17
Nodes (25): blank(), decodeFrames(), downscale(), ellipse(), encodeFrames(), fill(), flip(), gridFor() (+17 more)

### Community 33 - "qcm_admins"
Cohesion: 0.11
Nodes (19): _qcm_admin(), qcm_admin_claim(), qcm_admin_invite_create(), qcm_admin_invite_use(), qcm_admin_kick(), qcm_admin_members(), qcm_admin_rename(), qcm_admin_rescue_create() (+11 more)

### Community 34 - "market-flow.test.js"
Cohesion: 0.14
Nodes (15): age(), call(), events(), J(), L(), run(), sql(), T (+7 more)

### Community 35 - "motiv.test.js"
Cohesion: 0.27
Nodes (12): questsGen(), BONUS, DAILY, dayKey(), generate(), mondayOf(), pick(), progress() (+4 more)

### Community 36 - "history.js"
Cohesion: 0.13
Nodes (29): acc(), add(), bestStreak(), computeStats(), dnum(), filterAttempts(), fin(), leitner() (+21 more)

### Community 37 - "QCM Pro !"
Cohesion: 0.10
Nodes (19): Barème, Ce qui est envoyé, Course d'examen blanc, Données et sauvegarde, Export des signalements (`qcmpro-reports`, version 1), Fonctionnalités, Format de la base (`qcm-base.json`), Installation (+11 more)

### Community 38 - "fsrs.js"
Cohesion: 0.18
Nodes (21): boxOf(), clamp(), d0(), forgetS(), grade(), intervalFor(), nextD(), recallS() (+13 more)

### Community 39 - "commands"
Cohesion: 0.18
Nodes (17): applyPrefs(), commands(), currentRoute(), homeExtras(), isLight(), maybeDoudouTip(), navKbd(), renderNav() (+9 more)

### Community 40 - "viewSettings"
Cohesion: 0.09
Nodes (45): replayState(), toCSV(), afterSync(), answeredToday(), applyCorrections(), badgesNow(), bindSeg(), cleanPrefs() (+37 more)

### Community 41 - "events.js"
Cohesion: 0.28
Nodes (13): checkEventsNow(), claimable(), claimId(), claims(), daysLeft(), EVENTS, isOpen(), progress() (+5 more)

### Community 42 - "group.js"
Cohesion: 0.11
Nodes (41): cachedStats(), me(), subscribe(), ago(), bindTab(), challenge(), challengeHtml(), chapName() (+33 more)

### Community 43 - "catalog.js"
Cohesion: 0.08
Nodes (14): ACC_ITEMS, bySeries(), FRAME_ITEMS, FX(), FX_ITEMS, IDX, KINDS, RARITY (+6 more)

### Community 44 - "traps.js"
Cohesion: 0.48
Nodes (6): extraStats(), isBeaten(), isTrap(), propHistory(), traps(), truth()

### Community 45 - "talk"
Cohesion: 0.20
Nodes (16): bindPrefRows(), newMarks(), ensure(), greet(), line(), onAnswer(), P(), pickOne() (+8 more)

### Community 46 - "view"
Cohesion: 0.16
Nodes (22): freeReady(), newItems(), newPullId(), planRedeem(), pullCount(), pullPurchaseId(), pulls(), redeemed() (+14 more)

### Community 47 - "call"
Cohesion: 0.19
Nodes (15): status(), drawDuels(), fetchAll(), finish(), flush(), homePill(), init(), JR (+7 more)

### Community 48 - "gamify.js"
Cohesion: 0.20
Nodes (15): badgeCtx(), BADGES, evalBadges(), levelFor(), levelStart(), mastery(), masteryTier(), RANK (+7 more)

### Community 49 - "qcm_members"
Cohesion: 0.14
Nodes (17): qcm_admin_help(), qcm_admin_help_resolve(), qcm_create_group(), _qcm_duel_json(), qcm_group_stats(), qcm_groups, qcm_help, qcm_help_create() (+9 more)

### Community 50 - "showChestOpening"
Cohesion: 0.24
Nodes (13): accName(), chestCardHTML(), createChest(), lootLine(), mountChest(), openChest(), renderLootSection(), saveChests() (+5 more)

### Community 51 - "manifest.json"
Cohesion: 0.20
Nodes (9): background_color, display, icons, name, orientation, scope, short_name, start_url (+1 more)

### Community 52 - "decodeGif"
Cohesion: 0.32
Nodes (6): decodeGif(), interlace(), lzw(), importPixel(), applyImported(), readImages()

### Community 53 - "qcm_duel_create"
Cohesion: 0.14
Nodes (12): qcm_duel_create(), qcm_duel_decline(), qcm_duel_finish(), qcm_duel_list(), qcm_duels, qcm_duels_group, qcm_group_journey(), qcm_league() (+4 more)

### Community 54 - "call"
Cohesion: 0.21
Nodes (17): call(), clockOffset(), enabled(), fetchStats(), serverNow(), showToken(), bindRace(), createRace() (+9 more)

### Community 55 - "package.json"
Cohesion: 0.29
Nodes (6): description, name, private, scripts, test, type

### Community 56 - "paletteTab"
Cohesion: 0.16
Nodes (14): Combos japonais : FAIT (10:0x), Couleurs : FAIT à 09:2x (voir aussi le reste ci-dessous), Fait, Reprise, Reste à faire sur les couleurs (liste d'origine, voir « FAIT » ci-dessus) (ajouté à 09:0x, à traiter dans la foulée de l'étape 1), v10 : état d'avancement (mis à jour le 2026-12-02 à 07:56), Éditeur de thèmes : suggestions et couleurs complètes (FAIT, après la PR #13), Équiper depuis le gacha : FAIT (09:4x) (+6 more)

### Community 58 - "shopx.js"
Cohesion: 0.16
Nodes (23): msToMidnight(), action(), card(), chips(), coin(), coll(), doudou(), eventHTML() (+15 more)

### Community 59 - "qcm_market_items"
Cohesion: 0.15
Nodes (11): qcm_admin_market(), qcm_admin_market_set(), qcm_market_buy(), qcm_market_get(), qcm_market_items, qcm_market_items_fp, qcm_market_items_group, qcm_market_report() (+3 more)

### Community 60 - "qcm_races"
Cohesion: 0.18
Nodes (13): _qcm_layer_ok(), _qcm_newcode(), _qcm_phase(), qcm_race_cancel(), qcm_race_create(), qcm_race_join(), _qcm_race_json(), qcm_race_players (+5 more)

### Community 61 - "setLift"
Cohesion: 0.40
Nodes (6): bindSettings(), disableCode(), rebuildMarket(), tryCode(), validate(), setLift()

### Community 62 - "qcm_events"
Cohesion: 0.18
Nodes (7): qcm_clear_events(), qcm_events, qcm_events_member_ts, _qcm_market_budget(), qcm_market_publish(), _qcm_market_ready(), qcm_push_events()

### Community 63 - "priceTab"
Cohesion: 0.67
Nodes (3): priceTab(), review(), bytesOf()

### Community 69 - "apply"
Cohesion: 0.29
Nodes (8): set(), applyStyle(), apply(), resolvePreview(), store(), varsOf(), cssVars(), extrasOf()

### Community 72 - "find"
Cohesion: 0.31
Nodes (8): find(), burst(), burstFrom(), NOTES, setPack(), setStyle(), shapePath(), applyCosmetics()

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `runIntro()` connect `intro-scenes.js` to `app.js`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `viewSettings()` (e.g. with `route()` and `applyCorrections()`) actually correct?**
  _`viewSettings()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `bgfx.js` be split into smaller, more focused modules?**
  _Cohesion score 0.052403846153846155 - nodes in this community are weakly interconnected._
- **Why does `v10 : état d'avancement (mis à jour le 2026-12-02 à 07:56)` connect `paletteTab` to `cloud.js`, `themes.js`, `sync.js`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `viewHome()` (e.g. with `route()` and `previewBase()`) actually correct?**
  _`viewHome()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `intro-scenes.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06554019457245264 - nodes in this community are weakly interconnected._
- **Why does `classify()` connect `sync.js` to `cloud.js`, `app.js`, `commands`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._