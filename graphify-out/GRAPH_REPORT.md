# Graph Report - qcm  (2026-12-29)

## Corpus Check
- 120 files · ~271,712 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 13 file(s) not represented in the graph (top: .woff2 11, (none) 2)

## Summary
- 2138 nodes · 6138 edges · 79 communities (77 shown, 2 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 204 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f3bc1968`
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
- shopx.js
- qcm_market_items
- qcm_races
- paletteTab
- qcm_admin_market_set
- decodeGif
- react
- admin.js
- analytics.js
- build
- CLAUDE.md
- 4. Tâches
- bands
- refresh
- Pipelines sur mesure par chapitre
- rgba
- v10 : état d'avancement (mis à jour le 2026-12-02 à 07:56)
- renderEditor
- traps.js
- load
- pixelTab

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
- `Tâche B1 : plafonner le serveur (point 4)` --references--> `classify()`  [INFERRED]
  docs/PLAN-CORRECTIFS-MAJEURS.md → errors.js
- `Tâche B2 : une exclusion qui tient (point 6)` --references--> `fetchStats()`  [INFERRED]
  docs/PLAN-CORRECTIFS-MAJEURS.md → cloud.js
- `Reste à faire sur les couleurs (liste d'origine, voir « FAIT » ci-dessus) (ajouté à 09:0x, à traiter dans la foulée de l'étape 1)` --references--> `applyRoles()`  [INFERRED]
  docs/ROADMAP-v10.md → suggest.js
- `1. Synthèse` --references--> `saveExam()`  [INFERRED]
  docs/PLAN-CORRECTIFS-MAJEURS.md → app.js
- `Tâche A1 : réparer la synchro (point 1)` --references--> `resetCursor()`  [INFERRED]
  docs/PLAN-CORRECTIFS-MAJEURS.md → cloud.js

## Import Cycles
- None detected.

## Communities (79 total, 2 thin omitted)

### Community 0 - "loot.js"
Cohesion: 0.11
Nodes (37): addDays(), between(), bossApply(), bossHUD(), bossPhase(), bossRecords(), bossWins(), CH_COL (+29 more)

### Community 1 - "anim.js"
Cohesion: 0.18
Nodes (18): A, adaptStep(), configure(), detectRefresh(), drawHud(), due(), ensure(), LADDER (+10 more)

### Community 2 - "bgfx.js"
Cohesion: 0.06
Nodes (19): anatomyDraw(), beat(), DD_HEART, doudouDraw(), drawDoudou(), E, FOREST, HEART (+11 more)

### Community 3 - "intro-scenes.js"
Cohesion: 0.07
Nodes (53): BRAND, hexRgb(), INTRO_OPTS, introPlan(), INTROS, makeAudio(), makeGL(), pickIntro() (+45 more)

### Community 4 - "shop.js"
Cohesion: 0.08
Nodes (57): data(), apply(), asDataURL(), backupData(), banner(), buyItem(), closeEditor(), codeHTML() (+49 more)

### Community 5 - "app.js"
Cohesion: 0.04
Nodes (53): toCSV(), ACCENTS, AN_ROWS, animInfo(), animSetHTML(), bindSettingsTabs(), CB_ROWS, CEL (+45 more)

### Community 6 - "market.js"
Cohesion: 0.11
Nodes (36): ACTION_TEXT, api, burned(), buyerReady(), call(), enabled(), ERR, errorText() (+28 more)

### Community 7 - "sync.js"
Cohesion: 0.07
Nodes (62): bindErrors(), bindSync(), errListHTML(), syncHTML(), Codes d'erreur : FAIT (09:5x), classify(), clear(), describe() (+54 more)

### Community 8 - "layers.js"
Cohesion: 0.14
Nodes (25): unsubscribe(), applyStyle(), baseOpacity(), bindPointer(), canvasLayer(), E, effect(), FONT_FAMILIES (+17 more)

### Community 9 - "suggest.test.js"
Cohesion: 0.09
Nodes (64): akey(), BACKUP_VERSION, better(), buildBackup(), planImport(), apply(), bind(), C (+56 more)

### Community 10 - "cloud.js"
Cohesion: 0.10
Nodes (46): call(), CloudError, createGroup(), deviceToken(), doFlushRace(), emit(), enabled(), fetchPlaytime() (+38 more)

### Community 11 - "reports.js"
Cohesion: 0.08
Nodes (52): reportsSetHTML(), validateBackup(), validChests(), bindSettings(), BUG_CATS, captureErrors(), CAT_IDS, clip() (+44 more)

### Community 12 - "focus.js"
Cohesion: 0.12
Nodes (41): openFocus(), arrived(), avoidRect(), clamp(), clampBox(), draggable(), fromFrac(), getStored() (+33 more)

### Community 13 - "schema.sql"
Cohesion: 0.08
Nodes (16): qcm_admin_log, qcm_admin_log_group, qcm_duel_decline(), qcm_duel_finish(), qcm_duel_list(), qcm_duels, qcm_duels_group, _qcm_log() (+8 more)

### Community 14 - "profile.js"
Cohesion: 0.11
Nodes (41): serverV6(), drawDuels(), fetchAll(), finish(), flush(), homePill(), init(), JR (+33 more)

### Community 15 - "doudou-brain.js"
Cohesion: 0.11
Nodes (28): avg(), blankMemory(), DAY, decide(), dk(), EMOTIONS, facts(), feedback() (+20 more)

### Community 16 - "train.js"
Cohesion: 0.13
Nodes (33): medal(), P, TIER_LABEL, recommend(), asSet(), buildDaily(), EXAM_BLOCKS, examTotal() (+25 more)

### Community 17 - "guide.js"
Cohesion: 0.10
Nodes (34): ALL, answerHTML(), esc(), find(), INDEX, lev1(), mil, nice() (+26 more)

### Community 18 - "themev2.js"
Cohesion: 0.09
Nodes (35): encodeFrames(), b64(), pick(), randomTheme(), base, pixLayer(), BLENDS, bytesOf() (+27 more)

### Community 19 - "themes.js"
Cohesion: 0.09
Nodes (40): THEME_ITEMS, À faire (dans cet ordre), buyFreeze(), canBuyItem(), commitPull(), wallet(), NOW, base (+32 more)

### Community 20 - "studio.js"
Cohesion: 0.09
Nodes (31): bindLayerForm(), blankPix(), BLEND_NAMES, commit(), FONT_NAMES, FX_NAMES, init(), KEYS (+23 more)

### Community 21 - "updateFoot"
Cohesion: 0.12
Nodes (29): accName(), ago(), applyFreezes(), bestNow(), brainCtx(), chestCardHTML(), createChest(), examDays() (+21 more)

### Community 22 - "pipeline.js"
Cohesion: 0.10
Nodes (44): addDays(), buildChapter(), c0(), chapterList(), curate(), current(), dailyHints(), dailyPool() (+36 more)

### Community 23 - "playtime.js"
Cohesion: 0.14
Nodes (28): act(), addSpan(), byDay(), clean(), DAY_CAP, DAY_MS, dayKey(), EST (+20 more)

### Community 24 - "ref_node_assert"
Cohesion: 0.14
Nodes (9): one(), psql(), as(), hex(), join(), mk(), psql(), put() (+1 more)

### Community 25 - "study.js"
Cohesion: 0.10
Nodes (35): examName(), optHtml(), qBodyNode(), renderPanel(), saveNote(), tutConf(), bindNotes(), favHTML() (+27 more)

### Community 26 - "learn.js"
Cohesion: 0.11
Nodes (38): state(), answerTF(), bindDrag(), buildDeck(), chName(), drawTF(), drawTFEnd(), init() (+30 more)

### Community 27 - "plan.js"
Cohesion: 0.09
Nodes (36): questsGen(), addDays(), buildPlan(), cfg(), chapters(), chName(), current(), dkey() (+28 more)

### Community 28 - "advance"
Cohesion: 0.14
Nodes (25): addXp(), advance(), celebrate(), checkBadges(), checkQuests(), checkQuestsNow(), dueCount(), endReveal() (+17 more)

### Community 29 - "route"
Cohesion: 0.18
Nodes (28): clip(), closePending(), commands(), doudouAction(), go(), newId(), openSession(), parkPending() (+20 more)

### Community 30 - "comboui.js"
Cohesion: 0.08
Nodes (47): reward(), event(), clean(), FORTUNE, freqOf(), gauge(), IDLE_RESET_MS, initial() (+39 more)

### Community 31 - "viewHome"
Cohesion: 0.12
Nodes (29): bindFile(), blockStats(), bossBanner(), bossFxHTML(), colorFor(), colVar(), doudouSetHTML(), errTabs() (+21 more)

### Community 32 - "pixel.test.js"
Cohesion: 0.17
Nodes (25): blank(), decodeFrames(), downscale(), ellipse(), fill(), flip(), gridFor(), hx() (+17 more)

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

### Community 39 - "checkEventsNow"
Cohesion: 0.14
Nodes (20): applyPrefs(), bindPrefRows(), currentRoute(), eventData(), homeExtras(), isLight(), maybeDoudouTip(), navKbd() (+12 more)

### Community 40 - "viewSettings"
Cohesion: 0.18
Nodes (28): replayState(), afterSync(), answeredToday(), applyCorrections(), bindSeg(), deleteSessions(), exportBackup(), extraBackup() (+20 more)

### Community 41 - "events.js"
Cohesion: 0.28
Nodes (13): checkEventsNow(), claimable(), claimId(), claims(), daysLeft(), EVENTS, isOpen(), progress() (+5 more)

### Community 42 - "group.js"
Cohesion: 0.10
Nodes (52): clockOffset(), me(), ptShare(), serverNow(), setProfile(), showToken(), status(), ago() (+44 more)

### Community 43 - "catalog.js"
Cohesion: 0.08
Nodes (16): ACC_ITEMS, FRAME_ITEMS, FX(), FX_ITEMS, IDX, ITEMS, KINDS, RARITY (+8 more)

### Community 44 - "reduced"
Cohesion: 0.18
Nodes (20): screenIn(), animate(), countTo(), EASE, once(), reduced(), roll(), seen (+12 more)

### Community 45 - "doudou.js"
Cohesion: 0.10
Nodes (30): find(), ACC_ALL, aura(), backSprite(), draw(), EMB, emblem(), EMO_TXT (+22 more)

### Community 46 - "view"
Cohesion: 0.12
Nodes (40): gachaPool(), rankOf(), SHARDS_COST, BANNERS, BASE_ODDS, COST, counters(), dailyDeals() (+32 more)

### Community 47 - "4. Tâches"
Cohesion: 0.15
Nodes (12): 1. Synthèse, 2. Contraintes globales, 3. Cas limites à surveiller, 5. Mise en ligne et recette, 6. Retour arrière et exploitation, 7. Terminé quand, Ce qui est déjà prouvé, Front (+4 more)

### Community 48 - "gamify.js"
Cohesion: 0.17
Nodes (18): bestStreak(), badgesNow(), mastery(), badgeCtx(), BADGES, evalBadges(), levelFor(), levelStart() (+10 more)

### Community 49 - "qcm_admin_state"
Cohesion: 0.17
Nodes (7): qcm_admin_claim(), qcm_admin_help(), qcm_admin_help_resolve(), qcm_admin_state(), qcm_help, qcm_help_create(), qcm_help_mine()

### Community 50 - "viewQuestion"
Cohesion: 0.28
Nodes (16): bindSheet(), dropSession(), goTo(), onBtn(), persistSession(), questionKey(), renderSheet(), resumeSession() (+8 more)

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
Cohesion: 0.16
Nodes (23): afterLocalReset(), countPending(), init(), resetCursor(), rewindCursor(), scheduleSync(), setPtShare(), clear() (+15 more)

### Community 58 - "shopx.js"
Cohesion: 0.14
Nodes (25): bySeries(), msToMidnight(), action(), card(), chips(), coin(), coll(), doudou() (+17 more)

### Community 59 - "qcm_market_items"
Cohesion: 0.10
Nodes (17): qcm_admin_market(), _qcm_market_budget(), qcm_market_buy(), qcm_market_get(), qcm_market_items, qcm_market_items_fp, qcm_market_items_group, qcm_market_list() (+9 more)

### Community 60 - "qcm_races"
Cohesion: 0.16
Nodes (15): qcm_group_stats(), _qcm_layer_ok(), _qcm_newcode(), _qcm_phase(), qcm_race_cancel(), qcm_race_create(), qcm_race_finish(), qcm_race_join() (+7 more)

### Community 61 - "paletteTab"
Cohesion: 0.43
Nodes (7): Éditeur de thèmes : suggestions et couleurs complètes (FAIT, après la PR #13), applyPreset(), autoFix(), fillRoles(), paletteTab(), prevVars(), prevVars2()

### Community 62 - "qcm_admin_market_set"
Cohesion: 0.23
Nodes (7): qcm_admin_market_set(), qcm_admin_rotate_code(), qcm_clear_events(), qcm_limits, qcm_quota, _qcm_room(), _qcm_who()

### Community 63 - "decodeGif"
Cohesion: 0.32
Nodes (6): decodeGif(), interlace(), lzw(), importPixel(), applyImported(), readImages()

### Community 64 - "react"
Cohesion: 0.22
Nodes (16): ensure(), frame(), line(), memSave(), onAnswer(), P(), pickOne(), place() (+8 more)

### Community 65 - "admin.js"
Cohesion: 0.36
Nodes (14): A, account(), admins(), alertCode(), dialog(), err(), fmtD(), help() (+6 more)

### Community 66 - "analytics.js"
Cohesion: 0.38
Nodes (10): acc(), add(), computeStats(), dnum(), filterAttempts(), fin(), leitner(), median() (+2 more)

### Community 67 - "build"
Cohesion: 0.24
Nodes (11): style(), applyAnim(), build(), frame(), host(), loop(), res(), set() (+3 more)

### Community 69 - "4. Tâches"
Cohesion: 0.20
Nodes (10): memoryBar(), openError(), storageMode(), 4. Tâches, Préparation, Tâche A3 : stockage bloqué, prévenir au lieu de perdre (point 3), Tâche A4 : import de base sûr (point 5), Tâche B1 : plafonner le serveur (point 4) (+2 more)

### Community 70 - "bands"
Cohesion: 0.42
Nodes (9): bands(), blobSprite(), disk(), doudouInit(), forestInit(), meadowInit(), off(), skyInit() (+1 more)

### Community 71 - "refresh"
Cohesion: 0.24
Nodes (10): clamp(), drawMood(), emotion(), needs(), pathChoices(), traits(), mood(), personalityHTML() (+2 more)

### Community 72 - "Pipelines sur mesure par chapitre"
Cohesion: 0.40
Nodes (4): Pipelines sur mesure par chapitre, QCM du TutAnat dans l'app (source « TutAnat »), Rédiger un chapitre, État

### Community 73 - "rgba"
Cohesion: 0.33
Nodes (9): abyssDraw(), auroraDraw(), breathDraw(), ecgDraw(), ecgWave(), hex(), mixc(), rgba() (+1 more)

### Community 74 - "v10 : état d'avancement (mis à jour le 2026-12-02 à 07:56)"
Cohesion: 0.25
Nodes (7): Combos japonais : FAIT (10:0x), Couleurs : FAIT à 09:2x (voir aussi le reste ci-dessous), Fait, Reprise, Reste à faire sur les couleurs (liste d'origine, voir « FAIT » ci-dessus) (ajouté à 09:0x, à traiter dans la foulée de l'étape 1), v10 : état d'avancement (mis à jour le 2026-12-02 à 07:56), Équiper depuis le gacha : FAIT (09:4x)

### Community 75 - "renderEditor"
Cohesion: 0.20
Nodes (16): clearDraft(), cloneT(), exportTheme(), importTheme(), lightKey(), markDirty(), newId(), newTheme() (+8 more)

### Community 76 - "traps.js"
Cohesion: 0.48
Nodes (6): extraStats(), isBeaten(), isTrap(), propHistory(), traps(), truth()

### Community 77 - "load"
Cohesion: 0.38
Nodes (7): bindSettings(), disableCode(), load(), rebuildMarket(), tryCode(), levelOf(), setLift()

### Community 78 - "pixelTab"
Cohesion: 0.40
Nodes (5): chip(), frames(), pixelTab(), snap(), startPlay()

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `init()` connect `market.js` to `shop.js`, `app.js`, `studio.js`, `catalog.js`, `shopx.js`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `viewSettings()` (e.g. with `route()` and `applyCorrections()`) actually correct?**
  _`viewSettings()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `loot.js` be split into smaller, more focused modules?**
  _Cohesion score 0.10609756097560975 - nodes in this community are weakly interconnected._
- **Why does `viewSettings()` connect `viewSettings` to `shop.js`, `app.js`, `sync.js`, `suggest.test.js`, `reports.js`, `updateFoot`, `playtime.js`, `advance`, `route`, `viewHome`, `checkEventsNow`, `db.js`, `react`, `load`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `viewHome()` (e.g. with `route()` and `previewBase()`) actually correct?**
  _`viewHome()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `bgfx.js` be split into smaller, more focused modules?**
  _Cohesion score 0.059379217273954114 - nodes in this community are weakly interconnected._
- **Why does `homeGroupCard()` connect `cloud.js` to `app.js`, `viewHome`, `viewSettings`, `group.js`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._