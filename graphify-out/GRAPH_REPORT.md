# Graph Report - qcm  (2026-12-03)

## Corpus Check
- 99 files · ~232,100 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: .woff2 11)

## Summary
- 1773 nodes · 5223 edges · 58 communities (57 shown, 1 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 175 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c7a1f076`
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
- viewSettings
- group.js
- doudou-brain.js
- doudou.js
- loot.js
- themev2.js
- loot.test.js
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
- renderEditor
- market-flow.test.js
- gamify.js
- history.js
- QCM Pro !
- fsrs.js
- ic
- db.js
- events.js
- motiv.test.js
- catalog.test.js
- learn.test.js
- talk
- homeGroupCard
- paletteTab
- duel.js
- guideui.js
- analytics.js
- manifest.json
- decodeGif
- find
- traps.js
- package.json
- apply
- sw.js

## God Nodes (most connected - your core abstractions)
1. `viewSettings()` - 56 edges
2. `viewHome()` - 46 edges
3. `load()` - 39 edges
4. `ic()` - 38 edges
5. `route()` - 36 edges
6. `toast()` - 31 edges
7. `renderShop()` - 28 edges
8. `call()` - 27 edges
9. `esc()` - 26 edges
10. `viewResult()` - 26 edges

## Surprising Connections (you probably didn't know these)
- `Reste à faire sur les couleurs (liste d'origine, voir « FAIT » ci-dessus) (ajouté à 09:0x, à traiter dans la foulée de l'étape 1)` --references--> `applyRoles()`  [INFERRED]
  docs/ROADMAP-v10.md → suggest.js
- `Éditeur de thèmes : suggestions et couleurs complètes (FAIT, après la PR #13)` --references--> `checkPalette()`  [INFERRED]
  docs/ROADMAP-v10.md → themes.js
- `PRIORITÉ après les ajouts 1 à 4 : diagnostic et correction de « Synchronisation impossible pour le moment »` --references--> `serverV5()`  [INFERRED]
  docs/ROADMAP-v10.md → cloud.js
- `PRIORITÉ après les ajouts 1 à 4 : diagnostic et correction de « Synchronisation impossible pour le moment »` --references--> `sync()`  [INFERRED]
  docs/ROADMAP-v10.md → cloud.js
- `PRIORITÉ après les ajouts 1 à 4 : diagnostic et correction de « Synchronisation impossible pour le moment »` --references--> `flushRace()`  [INFERRED]
  docs/ROADMAP-v10.md → cloud.js

## Import Cycles
- None detected.

## Communities (58 total, 1 thin omitted)

### Community 0 - "gacha.js"
Cohesion: 0.05
Nodes (72): bySeries(), FRAME_ITEMS, FX(), FX_ITEMS, gachaPool(), IDX, ITEMS, rankOf() (+64 more)

### Community 1 - "comboui.js"
Cohesion: 0.06
Nodes (64): reward(), screenIn(), event(), clean(), FORTUNE, freqOf(), gauge(), IDLE_RESET_MS (+56 more)

### Community 2 - "bgfx.js"
Cohesion: 0.05
Nodes (43): abyssDraw(), anatomyDraw(), auroraDraw(), bands(), beat(), blobSprite(), breathDraw(), build() (+35 more)

### Community 3 - "intro-scenes.js"
Cohesion: 0.07
Nodes (53): BRAND, hexRgb(), INTRO_OPTS, introPlan(), INTROS, makeAudio(), makeGL(), pickIntro() (+45 more)

### Community 4 - "shop.js"
Cohesion: 0.07
Nodes (61): setDim(), adminLevel(), backupData(), banner(), bindSettings(), buyFreeze(), buyItem(), canBuyItem() (+53 more)

### Community 5 - "app.js"
Cohesion: 0.05
Nodes (47): ACCENTS, AN_ROWS, animInfo(), animSetHTML(), bindSettingsTabs(), CB_ROWS, CEL, COSM_RE (+39 more)

### Community 6 - "market.js"
Cohesion: 0.08
Nodes (52): A, account(), admins(), alertCode(), dialog(), err(), fmtD(), help() (+44 more)

### Community 7 - "sync.js"
Cohesion: 0.09
Nodes (51): bindSync(), Codes d'erreur : FAIT (09:5x), classify(), clear(), describe(), fromSyncState(), init(), known() (+43 more)

### Community 8 - "layers.js"
Cohesion: 0.08
Nodes (45): A, adaptStep(), configure(), detectRefresh(), drawHud(), due(), ensure(), LADDER (+37 more)

### Community 9 - "themes.js"
Cohesion: 0.12
Nodes (43): À faire (dans cet ordre), ALL_VARS, applyRoles(), build(), clamp(), cleanHex(), cleanRoles(), COLOR_ROLES (+35 more)

### Community 10 - "cloud.js"
Cohesion: 0.10
Nodes (46): refreshMarket(), afterLocalReset(), cachedStats(), call(), CloudError, countPending(), createGroup(), deviceToken() (+38 more)

### Community 11 - "reports.js"
Cohesion: 0.08
Nodes (47): bindSettings(), BUG_CATS, captureErrors(), CAT_IDS, clip(), decorate(), download(), envOf() (+39 more)

### Community 12 - "focus.js"
Cohesion: 0.11
Nodes (42): openFocus(), arrived(), avoidRect(), clamp(), clampBox(), draggable(), fromFrac(), getStored() (+34 more)

### Community 13 - "viewSettings"
Cohesion: 0.11
Nodes (44): replayState(), toCSV(), afterSync(), answeredToday(), applyCorrections(), applyFreezes(), applyPrefs(), bindErrors() (+36 more)

### Community 14 - "group.js"
Cohesion: 0.12
Nodes (41): me(), status(), ago(), bindTab(), challenge(), challengeHtml(), chapName(), copy() (+33 more)

### Community 15 - "doudou-brain.js"
Cohesion: 0.10
Nodes (33): avg(), blankMemory(), clamp(), DAY, decide(), dk(), emotion(), EMOTIONS (+25 more)

### Community 16 - "doudou.js"
Cohesion: 0.08
Nodes (34): style(), ACC_ALL, aura(), drawMood(), draw(), EMB, emblem(), EMO_TXT (+26 more)

### Community 17 - "loot.js"
Cohesion: 0.09
Nodes (35): dailyDeals(), addDays(), between(), bossApply(), bossExhausted(), bossHUD(), bossInit(), bossPhase() (+27 more)

### Community 18 - "themev2.js"
Cohesion: 0.11
Nodes (33): review(), base, BLENDS, bytesOf(), cleanExtras(), cleanLayer(), cleanOverrides(), cleanShape() (+25 more)

### Community 19 - "loot.test.js"
Cohesion: 0.13
Nodes (26): akey(), BACKUP_VERSION, better(), buildBackup(), planImport(), validateBackup(), mergeChests(), recordBossWin() (+18 more)

### Community 20 - "studio.js"
Cohesion: 0.09
Nodes (34): bindLayerForm(), blankPix(), BLEND_NAMES, chip(), commit(), FONT_NAMES, frames(), FX_NAMES (+26 more)

### Community 21 - "renderPanel"
Cohesion: 0.12
Nodes (34): bindSheet(), bossFxHTML(), dropSession(), endReveal(), fitQuestion(), goTo(), hidePanel(), onBtn() (+26 more)

### Community 22 - "profile.js"
Cohesion: 0.13
Nodes (33): serverV6(), data(), stageOf(), renderJourney(), renderPeople(), tz(), asURL(), avatarHTML() (+25 more)

### Community 23 - "train.js"
Cohesion: 0.16
Nodes (28): recommend(), asSet(), buildDaily(), EXAM_BLOCKS, examTotal(), filterItems(), pickExam(), pickQuick() (+20 more)

### Community 24 - "viewHome"
Cohesion: 0.12
Nodes (29): bestNow(), bindFile(), blockStats(), brainCtx(), dueCount(), freezeStock(), imgCount(), level() (+21 more)

### Community 25 - "study.js"
Cohesion: 0.12
Nodes (29): bindNotes(), favHTML(), notesHTML(), toggleFav(), bindPad(), clearHl(), closePad(), colorOf() (+21 more)

### Community 26 - "learn.js"
Cohesion: 0.14
Nodes (28): state(), answerTF(), bindDrag(), buildDeck(), chName(), drawTF(), drawTFEnd(), init() (+20 more)

### Community 27 - "guide.js"
Cohesion: 0.13
Nodes (27): ALL, answerHTML(), esc(), find(), INDEX, lev1(), mil, nice() (+19 more)

### Community 28 - "advance"
Cohesion: 0.13
Nodes (28): accName(), addXp(), advance(), celebrate(), checkBadges(), checkQuests(), checkQuestsNow(), chestCardHTML() (+20 more)

### Community 29 - "route"
Cohesion: 0.14
Nodes (28): bossBanner(), clip(), colorFor(), colVar(), doudouAction(), go(), helpButton(), markPause() (+20 more)

### Community 30 - "colorui.js"
Cohesion: 0.21
Nodes (26): apply(), bind(), C, commit(), compute(), cssHex(), esc(), html() (+18 more)

### Community 31 - "plan.js"
Cohesion: 0.14
Nodes (25): addDays(), buildPlan(), cfg(), chapters(), chName(), current(), dkey(), fmtD() (+17 more)

### Community 32 - "pixel.test.js"
Cohesion: 0.19
Nodes (22): blank(), decodeFrames(), downscale(), ellipse(), fill(), flip(), gridFor(), hx() (+14 more)

### Community 33 - "renderEditor"
Cohesion: 0.13
Nodes (25): clearDraft(), cloneT(), exportTheme(), importTheme(), lightKey(), ltSeed(), markDirty(), pickLayerImage() (+17 more)

### Community 34 - "market-flow.test.js"
Cohesion: 0.13
Nodes (16): encodeFrames(), age(), call(), events(), J(), L(), run(), sql() (+8 more)

### Community 35 - "gamify.js"
Cohesion: 0.16
Nodes (19): bestStreak(), fin(), badgesNow(), showcaseHTML(), badgeCtx(), BADGES, evalBadges(), levelFor() (+11 more)

### Community 36 - "history.js"
Cohesion: 0.16
Nodes (19): retention(), bars(), F, fmtWhen(), H, initHistory(), MODES, pct() (+11 more)

### Community 37 - "QCM Pro !"
Cohesion: 0.10
Nodes (19): Barème, Ce qui est envoyé, Course d'examen blanc, Données et sauvegarde, Export des signalements (`qcmpro-reports`, version 1), Fonctionnalités, Format de la base (`qcm-base.json`), Installation (+11 more)

### Community 38 - "fsrs.js"
Cohesion: 0.23
Nodes (17): boxOf(), clamp(), d0(), forgetS(), grade(), intervalFor(), nextD(), recallS() (+9 more)

### Community 39 - "ic"
Cohesion: 0.16
Nodes (18): ago(), doudouSetHTML(), errTabs(), esc(), fileBtn(), focusSetHTML(), importCard(), navKbd() (+10 more)

### Community 40 - "db.js"
Cohesion: 0.24
Nodes (16): clear(), del(), deleteAttemptsWhere(), get(), kvDel(), open(), put(), putMany() (+8 more)

### Community 41 - "events.js"
Cohesion: 0.29
Nodes (13): checkEventsNow(), claimable(), claimId(), claims(), daysLeft(), EVENTS, isOpen(), list() (+5 more)

### Community 42 - "motiv.test.js"
Cohesion: 0.24
Nodes (13): questsGen(), BONUS, DAILY, dayKey(), generate(), mondayOf(), pick(), progress() (+5 more)

### Community 43 - "catalog.test.js"
Cohesion: 0.14
Nodes (14): ACC_ITEMS, KINDS, RARITY, SERIES, SHARDS_GAIN, SLOTS, THEME_ITEMS, checkCode() (+6 more)

### Community 44 - "learn.test.js"
Cohesion: 0.28
Nodes (13): warmIndex(), buildIndex(), CLS, markHTML(), norm(), search(), STOP, textOf() (+5 more)

### Community 45 - "talk"
Cohesion: 0.24
Nodes (14): newMarks(), ensure(), line(), memSave(), onAnswer(), P(), pickOne(), place() (+6 more)

### Community 46 - "homeGroupCard"
Cohesion: 0.22
Nodes (13): clockOffset(), enabled(), serverNow(), showToken(), bindRace(), createRace(), errMsg(), homeGroupCard() (+5 more)

### Community 47 - "paletteTab"
Cohesion: 0.18
Nodes (12): Combos japonais : FAIT (10:0x), Couleurs : FAIT à 09:2x (voir aussi le reste ci-dessous), Fait, Reprise, Reste à faire sur les couleurs (liste d'origine, voir « FAIT » ci-dessus) (ajouté à 09:0x, à traiter dans la foulée de l'étape 1), v10 : état d'avancement (mis à jour le 2026-12-02 à 07:56), Éditeur de thèmes : suggestions et couleurs complètes (FAIT, après la PR #13), Équiper depuis le gacha : FAIT (09:4x) (+4 more)

### Community 48 - "duel.js"
Cohesion: 0.26
Nodes (11): drawDuels(), fetchAll(), finish(), flush(), homePill(), init(), JR, L (+3 more)

### Community 49 - "guideui.js"
Cohesion: 0.33
Nodes (9): init(), mark(), missHTML(), qaHTML(), resultsHTML(), runTour(), seen(), TOUR_KEY() (+1 more)

### Community 50 - "analytics.js"
Cohesion: 0.42
Nodes (9): acc(), add(), computeStats(), dnum(), filterAttempts(), leitner(), median(), timeline() (+1 more)

### Community 51 - "manifest.json"
Cohesion: 0.20
Nodes (9): background_color, display, icons, name, orientation, scope, short_name, start_url (+1 more)

### Community 52 - "decodeGif"
Cohesion: 0.28
Nodes (7): decodeGif(), interlace(), lzw(), importPixel(), applyImported(), importDialog(), readImages()

### Community 53 - "find"
Cohesion: 0.38
Nodes (7): find(), backSprite(), setPack(), setStyle(), cosm(), titleHTML(), applyCosmetics()

### Community 54 - "traps.js"
Cohesion: 0.48
Nodes (6): extraStats(), isBeaten(), isTrap(), propHistory(), traps(), truth()

### Community 55 - "package.json"
Cohesion: 0.29
Nodes (6): description, name, private, scripts, test, type

### Community 56 - "apply"
Cohesion: 0.40
Nodes (6): set(), applyStyle(), apply(), store(), varsOf(), cssVars()

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `runIntro()` connect `intro-scenes.js` to `app.js`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `viewSettings()` (e.g. with `previewBackup()` and `route()`) actually correct?**
  _`viewSettings()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `gacha.js` be split into smaller, more focused modules?**
  _Cohesion score 0.05006839945280438 - nodes in this community are weakly interconnected._
- **Why does `v10 : état d'avancement (mis à jour le 2026-12-02 à 07:56)` connect `paletteTab` to `themes.js`, `cloud.js`, `sync.js`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `viewHome()` (e.g. with `route()` and `previewBase()`) actually correct?**
  _`viewHome()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `comboui.js` be split into smaller, more focused modules?**
  _Cohesion score 0.0593607305936073 - nodes in this community are weakly interconnected._
- **Why does `load()` connect `viewSettings` to `comboui.js`, `gamify.js`, `shop.js`, `app.js`, `sync.js`, `db.js`, `cloud.js`, `reports.js`, `doudou-brain.js`, `loot.test.js`, `find`, `profile.js`, `viewHome`, `learn.js`, `route`, `colorui.js`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._