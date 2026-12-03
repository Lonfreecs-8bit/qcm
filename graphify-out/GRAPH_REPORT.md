# Graph Report - qcm  (2026-12-03)

## Corpus Check
- 101 files · ~232,360 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 13 file(s) not represented in the graph (top: .woff2 11, (none) 2)

## Summary
- 1926 nodes · 5584 edges · 69 communities (67 shown, 2 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 175 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f45d90af`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- gacha.js
- comboui.js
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
- group.js
- doudou-brain.js
- doudou.js
- loot.js
- themev2.js
- themes.js
- studio.js
- renderPanel
- profile.js
- train.js
- viewHome
- study.js
- learn.js
- guide.js
- advance
- route
- colorui.js
- plan.js
- pixel.test.js
- qcm_admins
- market-flow.test.js
- gamify.js
- history.js
- QCM Pro !
- fsrs.js
- viewSettings
- load
- events.js
- motiv.test.js
- catalog.js
- learn.test.js
- talk
- homeGroupCard
- paletteTab
- duel.js
- qcm_members
- anim.js
- manifest.json
- decodeGif
- qcm_duel_create
- traps.js
- package.json
- apply
- sw.js
- shopx.js
- qcm_market_items
- qcm_races
- backup.js
- qcm_events
- build
- init
- rgba
- bands
- refresh
- CLAUDE.md

## God Nodes (most connected - your core abstractions)
1. `viewSettings()` - 56 edges
2. `viewHome()` - 46 edges
3. `qcm_members` - 43 edges
4. `load()` - 39 edges
5. `ic()` - 38 edges
6. `route()` - 36 edges
7. `toast()` - 31 edges
8. `renderShop()` - 28 edges
9. `call()` - 27 edges
10. `kvSet()` - 26 edges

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

## Communities (69 total, 2 thin omitted)

### Community 0 - "gacha.js"
Cohesion: 0.10
Nodes (48): find(), gachaPool(), rankOf(), SHARDS_COST, setPack(), setStyle(), BANNERS, BASE_ODDS (+40 more)

### Community 1 - "comboui.js"
Cohesion: 0.06
Nodes (64): reward(), screenIn(), event(), clean(), FORTUNE, freqOf(), gauge(), IDLE_RESET_MS (+56 more)

### Community 2 - "bgfx.js"
Cohesion: 0.06
Nodes (19): anatomyDraw(), beat(), DD_HEART, doudouDraw(), drawDoudou(), E, FOREST, HEART (+11 more)

### Community 3 - "intro-scenes.js"
Cohesion: 0.07
Nodes (53): BRAND, hexRgb(), INTRO_OPTS, introPlan(), INTROS, makeAudio(), makeGL(), pickIntro() (+45 more)

### Community 4 - "shop.js"
Cohesion: 0.07
Nodes (68): adminLevel(), backupData(), banner(), bindSettings(), buyItem(), canBuyItem(), clearDraft(), cloneT() (+60 more)

### Community 5 - "app.js"
Cohesion: 0.04
Nodes (57): toCSV(), ACCENTS, AN_ROWS, animInfo(), applyPrefs(), bindPrefRows(), bindSeg(), bindSettingsTabs() (+49 more)

### Community 6 - "market.js"
Cohesion: 0.09
Nodes (45): A, account(), admins(), alertCode(), dialog(), err(), fmtD(), help() (+37 more)

### Community 7 - "sync.js"
Cohesion: 0.09
Nodes (54): bindSync(), Codes d'erreur : FAIT (09:5x), classify(), clear(), describe(), fromSyncState(), init(), known() (+46 more)

### Community 8 - "layers.js"
Cohesion: 0.14
Nodes (25): subscribe(), unsubscribe(), baseOpacity(), bindPointer(), canvasLayer(), E, effect(), FONT_FAMILIES (+17 more)

### Community 9 - "themes.js"
Cohesion: 0.14
Nodes (39): applyPreset(), autoFix(), fillRoles(), paletteTab(), ALL_VARS, applyRoles(), build(), clamp() (+31 more)

### Community 10 - "cloud.js"
Cohesion: 0.10
Nodes (39): afterLocalReset(), CloudError, countPending(), createGroup(), deviceToken(), doFlushRace(), emit(), enabled() (+31 more)

### Community 11 - "reports.js"
Cohesion: 0.08
Nodes (50): bindSettings(), BUG_CATS, captureErrors(), CAT_IDS, clip(), decorate(), download(), envOf() (+42 more)

### Community 12 - "focus.js"
Cohesion: 0.11
Nodes (42): openFocus(), arrived(), avoidRect(), clamp(), clampBox(), draggable(), fromFrac(), getStored() (+34 more)

### Community 13 - "schema.sql"
Cohesion: 0.08
Nodes (15): qcm_admin_log, qcm_admin_log_group, _qcm_log(), qcm_market_list(), qcm_market_mine(), qcm_market_refund(), qcm_market_sales, qcm_market_sales_buyer (+7 more)

### Community 14 - "group.js"
Cohesion: 0.11
Nodes (44): clockOffset(), me(), serverNow(), ago(), bindTab(), challenge(), challengeHtml(), chapName() (+36 more)

### Community 15 - "doudou-brain.js"
Cohesion: 0.10
Nodes (34): avg(), blankMemory(), clamp(), DAY, decide(), dk(), emotion(), EMOTIONS (+26 more)

### Community 16 - "doudou.js"
Cohesion: 0.10
Nodes (26): style(), ACC_ALL, aura(), backSprite(), draw(), EMB, emblem(), EMO_TXT (+18 more)

### Community 17 - "loot.js"
Cohesion: 0.09
Nodes (41): addDays(), between(), bossApply(), bossExhausted(), bossHUD(), bossInit(), bossPhase(), bossRecords() (+33 more)

### Community 18 - "themev2.js"
Cohesion: 0.11
Nodes (30): base, BLENDS, cleanExtras(), cleanLayer(), cleanOverrides(), cleanShape(), cleanType(), DEFAULT_SHAPE (+22 more)

### Community 19 - "themes.js"
Cohesion: 0.11
Nodes (38): THEME_ITEMS, buyFreeze(), grantItem(), load(), nameOf(), rebuildMarket(), tryCode(), balance() (+30 more)

### Community 20 - "studio.js"
Cohesion: 0.08
Nodes (38): bindLayerForm(), blankPix(), BLEND_NAMES, chip(), commit(), FONT_NAMES, frames(), FX_NAMES (+30 more)

### Community 21 - "renderPanel"
Cohesion: 0.18
Nodes (27): advance(), bindSheet(), endReveal(), finishExam(), fitQuestion(), goTo(), hidePanel(), onBtn() (+19 more)

### Community 22 - "profile.js"
Cohesion: 0.18
Nodes (24): asURL(), avatarHTML(), bannerStyle(), cardHTML(), clean(), cosm(), DEFAULT, doudouPfp() (+16 more)

### Community 23 - "train.js"
Cohesion: 0.16
Nodes (28): recommend(), asSet(), buildDaily(), EXAM_BLOCKS, examTotal(), filterItems(), pickExam(), pickQuick() (+20 more)

### Community 24 - "viewHome"
Cohesion: 0.11
Nodes (30): badgesNow(), bestNow(), bindFile(), blockStats(), brainCtx(), dueCount(), examDays(), freezeStock() (+22 more)

### Community 25 - "study.js"
Cohesion: 0.09
Nodes (40): examName(), helpButton(), optHtml(), qBodyNode(), renderPanel(), route(), saveNote(), tutConf() (+32 more)

### Community 26 - "learn.js"
Cohesion: 0.14
Nodes (28): state(), answerTF(), bindDrag(), buildDeck(), chName(), drawTF(), drawTFEnd(), init() (+20 more)

### Community 27 - "guide.js"
Cohesion: 0.10
Nodes (35): ALL, answerHTML(), esc(), find(), INDEX, lev1(), mil, nice() (+27 more)

### Community 28 - "advance"
Cohesion: 0.12
Nodes (32): accName(), addXp(), applyFreezes(), celebrate(), checkBadges(), checkEventsNow(), checkQuests(), checkQuestsNow() (+24 more)

### Community 29 - "route"
Cohesion: 0.14
Nodes (29): bossBanner(), clip(), colorFor(), colVar(), doudouAction(), dropSession(), errTabs(), go() (+21 more)

### Community 30 - "colorui.js"
Cohesion: 0.20
Nodes (27): planImport(), apply(), bind(), C, commit(), compute(), cssHex(), esc() (+19 more)

### Community 31 - "plan.js"
Cohesion: 0.14
Nodes (25): addDays(), buildPlan(), cfg(), chapters(), chName(), current(), dkey(), fmtD() (+17 more)

### Community 32 - "pixel.test.js"
Cohesion: 0.19
Nodes (22): blank(), decodeFrames(), downscale(), ellipse(), fill(), flip(), gridFor(), hx() (+14 more)

### Community 33 - "qcm_admins"
Cohesion: 0.11
Nodes (19): _qcm_admin(), qcm_admin_claim(), qcm_admin_invite_create(), qcm_admin_invite_use(), qcm_admin_kick(), qcm_admin_members(), qcm_admin_rename(), qcm_admin_rescue_create() (+11 more)

### Community 34 - "market-flow.test.js"
Cohesion: 0.13
Nodes (16): encodeFrames(), age(), call(), events(), J(), L(), run(), sql() (+8 more)

### Community 35 - "gamify.js"
Cohesion: 0.20
Nodes (14): bestStreak(), badgeCtx(), BADGES, evalBadges(), levelFor(), levelStart(), mastery(), masteryTier() (+6 more)

### Community 36 - "history.js"
Cohesion: 0.14
Nodes (27): acc(), add(), computeStats(), dnum(), filterAttempts(), fin(), leitner(), median() (+19 more)

### Community 37 - "QCM Pro !"
Cohesion: 0.10
Nodes (19): Barème, Ce qui est envoyé, Course d'examen blanc, Données et sauvegarde, Export des signalements (`qcmpro-reports`, version 1), Fonctionnalités, Format de la base (`qcm-base.json`), Installation (+11 more)

### Community 38 - "fsrs.js"
Cohesion: 0.21
Nodes (18): boxOf(), clamp(), d0(), forgetS(), grade(), intervalFor(), nextD(), recallS() (+10 more)

### Community 39 - "viewSettings"
Cohesion: 0.13
Nodes (29): ago(), animSetHTML(), bindErrors(), bossFxHTML(), doudouSetHTML(), errListHTML(), esc(), fileBtn() (+21 more)

### Community 40 - "load"
Cohesion: 0.14
Nodes (33): replayState(), afterSync(), answeredToday(), applyCorrections(), cleanPrefs(), deleteSessions(), exportBackup(), extraBackup() (+25 more)

### Community 41 - "events.js"
Cohesion: 0.33
Nodes (11): claimable(), claimId(), claims(), daysLeft(), EVENTS, isOpen(), progress(), record() (+3 more)

### Community 42 - "motiv.test.js"
Cohesion: 0.25
Nodes (12): BONUS, DAILY, dayKey(), generate(), mondayOf(), pick(), progress(), rng() (+4 more)

### Community 43 - "catalog.js"
Cohesion: 0.08
Nodes (16): ACC_ITEMS, bySeries(), FRAME_ITEMS, FX(), FX_ITEMS, IDX, ITEMS, KINDS (+8 more)

### Community 44 - "learn.test.js"
Cohesion: 0.29
Nodes (13): viewSearch(), buildIndex(), CLS, markHTML(), norm(), search(), STOP, textOf() (+5 more)

### Community 45 - "talk"
Cohesion: 0.27
Nodes (13): ensure(), line(), memSave(), onAnswer(), P(), pickOne(), place(), resetPos() (+5 more)

### Community 46 - "homeGroupCard"
Cohesion: 0.29
Nodes (10): cachedStats(), fetchStats(), showToken(), bindRace(), createRace(), errMsg(), homeGroupCard(), renderJoin() (+2 more)

### Community 47 - "paletteTab"
Cohesion: 0.18
Nodes (11): Combos japonais : FAIT (10:0x), Couleurs : FAIT à 09:2x (voir aussi le reste ci-dessous), Fait, Reprise, Reste à faire sur les couleurs (liste d'origine, voir « FAIT » ci-dessus) (ajouté à 09:0x, à traiter dans la foulée de l'étape 1), v10 : état d'avancement (mis à jour le 2026-12-02 à 07:56), À faire (dans cet ordre), Éditeur de thèmes : suggestions et couleurs complètes (FAIT, après la PR #13) (+3 more)

### Community 48 - "duel.js"
Cohesion: 0.17
Nodes (22): refreshMarket(), call(), raceProgress(), serverV6(), serverV7(), status(), drawDuels(), fetchAll() (+14 more)

### Community 49 - "qcm_members"
Cohesion: 0.14
Nodes (17): qcm_admin_help(), qcm_admin_help_resolve(), qcm_create_group(), _qcm_duel_json(), qcm_group_stats(), qcm_groups, qcm_help, qcm_help_create() (+9 more)

### Community 50 - "anim.js"
Cohesion: 0.19
Nodes (17): A, adaptStep(), configure(), detectRefresh(), drawHud(), due(), ensure(), LADDER (+9 more)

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

### Community 56 - "apply"
Cohesion: 0.33
Nodes (7): set(), applyStyle(), apply(), resolvePreview(), store(), varsOf(), cssVars()

### Community 58 - "shopx.js"
Cohesion: 0.18
Nodes (20): action(), card(), chips(), coin(), coll(), doudou(), FILT, fxTab() (+12 more)

### Community 59 - "qcm_market_items"
Cohesion: 0.15
Nodes (11): qcm_admin_market(), qcm_admin_market_set(), qcm_market_buy(), qcm_market_get(), qcm_market_items, qcm_market_items_fp, qcm_market_items_group, qcm_market_report() (+3 more)

### Community 60 - "qcm_races"
Cohesion: 0.18
Nodes (13): _qcm_layer_ok(), _qcm_newcode(), _qcm_phase(), qcm_race_cancel(), qcm_race_create(), qcm_race_join(), _qcm_race_json(), qcm_race_players (+5 more)

### Community 61 - "backup.js"
Cohesion: 0.25
Nodes (9): akey(), BACKUP_VERSION, better(), buildBackup(), validateBackup(), pullPurchaseId(), validChests(), base (+1 more)

### Community 62 - "qcm_events"
Cohesion: 0.18
Nodes (7): qcm_clear_events(), qcm_events, qcm_events_member_ts, _qcm_market_budget(), qcm_market_publish(), _qcm_market_ready(), qcm_push_events()

### Community 63 - "build"
Cohesion: 0.27
Nodes (10): applyAnim(), build(), frame(), host(), loop(), res(), setGain(), stopLoop() (+2 more)

### Community 64 - "init"
Cohesion: 0.22
Nodes (10): T(), init(), init(), addMarketTheme(), init(), removeMarketTheme(), saveMarket(), init() (+2 more)

### Community 65 - "rgba"
Cohesion: 0.33
Nodes (9): abyssDraw(), auroraDraw(), breathDraw(), ecgDraw(), ecgWave(), hex(), mixc(), rgba() (+1 more)

### Community 66 - "bands"
Cohesion: 0.42
Nodes (9): bands(), blobSprite(), disk(), doudouInit(), forestInit(), meadowInit(), off(), skyInit() (+1 more)

### Community 67 - "refresh"
Cohesion: 0.25
Nodes (9): drawMood(), memories(), mood(), moodTxt(), refresh(), renderSpace(), save(), setFacts() (+1 more)

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `runIntro()` connect `intro-scenes.js` to `app.js`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `viewSettings()` (e.g. with `route()` and `applyCorrections()`) actually correct?**
  _`viewSettings()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `gacha.js` be split into smaller, more focused modules?**
  _Cohesion score 0.1027450980392157 - nodes in this community are weakly interconnected._
- **Why does `route()` connect `study.js` to `gacha.js`, `comboui.js`, `shop.js`, `app.js`, `viewSettings`, `load`, `sync.js`, `focus.js`, `talk`, `group.js`, `anim.js`, `renderPanel`, `train.js`, `viewHome`, `guide.js`, `advance`, `route`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `viewHome()` (e.g. with `route()` and `previewBase()`) actually correct?**
  _`viewHome()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `comboui.js` be split into smaller, more focused modules?**
  _Cohesion score 0.0593607305936073 - nodes in this community are weakly interconnected._
- **Why does `viewSettings()` connect `viewSettings` to `shop.js`, `app.js`, `sync.js`, `load`, `cloud.js`, `reports.js`, `talk`, `renderPanel`, `viewHome`, `study.js`, `advance`, `route`, `colorui.js`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._