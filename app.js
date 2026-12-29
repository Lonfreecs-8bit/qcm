import * as DB from './db.js';
import { LETTERS, fautes, scoreFromFautes, fmt } from './scoring.js';
import { next as nextState, daysUntil } from './scheduler.js';
import { validateBase, parseCorrections, cleanItem, cleanChapters, cleanBlocks } from './validate.js';
import { buildBackup, validateBackup, describeBackup, planImport } from './backup.js';
import { replayState, toCSV } from './analytics.js';
import { initHistory, viewStats, viewSection } from './history.js';
import { pickExam, pickQuick, todayPlan, buildDaily, scorable, examTotal, EXAM_BLOCKS } from './select.js';
import { ic, flame, medal } from './icons.js';
import { xpFor, totalXp, levelFor, mastery as masteryOf, badgeCtx, evalBadges } from './gamify.js';
import { bestStreak } from './analytics.js';
import * as FX from './fx.js';
import { initTrain, viewTrain } from './train.js';
import * as M from './motion.js';
import { initOverlay } from './palette.js';
import { dayKey, activeDays, streak, lastDays, doneToday } from './stats.js';
import * as Cloud from './cloud.js';
import { initGroup, viewGroup, stopGroup, mountRaceBar, mountRaceRanking, homeGroupCard } from './group.js';
import { introPlan, runIntro, INTRO_OPTS, BRAND } from './intro.js';
import * as Shop from './shop.js';
import * as ColorUI from './colorui.js';
import * as Errors from './errors.js';
import * as ComboUI from './comboui.js';
import { longestRun } from './combo.js';
import * as GachaUI from './gachaui.js';
import * as GuideUI from './guideui.js';
import * as Guide from './guide.js';
import * as Gacha from './gacha.js';
import * as GameEvents from './events.js';
import * as BG from './bgfx.js';
import * as Study from './study.js';
import * as Learn from './learn.js';
import * as Plan from './plan.js';
import * as Pipe from './pipeline.js';
import * as Print from './print.js';
import { predict } from './predict.js';
import * as Quests from './quests.js';
import * as Doudou from './doudou.js';
import * as Focus from './focus.js';
import { extraStats, BADGES } from './gamify.js';
import * as Sync from './sync.js';
import * as Duel from './duel.js';
import * as Guard from './examguard.js';
import * as Profile from './profile.js';
import * as Reports from './reports.js';
import * as Loot from './loot.js';
import * as Anim from './anim.js';
import * as Layers from './layers.js';
import * as Admin from './admin.js';
import * as Market from './market.js';
import * as Brain from './doudou-brain.js';
import * as Themes from './themes.js';
import * as Playtime from './playtime.js';
Reports.captureErrors(); // journal des erreurs JavaScript, joint aux signalements de bug

const DEFAULT_EXAM = '2027-01-22';
const EXAM_MIN = 45;
const $ = s => document.querySelector(s);
const clip = (t, n) => { t = String(t ?? ''); return t.length > n ? t.slice(0, n) + '…' : t; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const APPLE = /Mac|iPhone|iPad|iPod/.test(navigator.platform || '') || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent || ''));
const MOD = APPLE ? '⌘' : 'Ctrl';
const plural = (n, a, b) => (n > 1 ? b : a);

/* ---------- préférences d'apparence (propres à chaque appareil, hors sauvegarde) ---------- */
const ACCENTS = [ // id, libellé, sombre, clair, texte sur sombre, texte sur clair
  ['glace', 'Glace', '#6FD3FF', '#08678C', '#04141C', '#FFFFFF'], ['bleu', 'Bleu', '#6C9BFF', '#1F4FD6', '#04141C', '#FFFFFF'],
  ['violet', 'Violet pastel', '#B9A4FF', '#6246D1', '#04141C', '#FFFFFF'], ['rose', 'Rose', '#FF9CC8', '#BE2A72', '#04141C', '#FFFFFF'],
  ['vert', 'Vert', '#5FD9A0', '#12724A', '#04141C', '#FFFFFF'], ['ambre', 'Ambre', '#FFC15A', '#8A5600', '#04141C', '#FFFFFF'],
  ['graphite', 'Graphite', '#E7E9ED', '#14171C', '#04141C', '#FFFFFF'],
];
const FONTS = [['inter', 'Inter', "La police de l'app"], ['atkinson', 'Atkinson Hyperlegible', 'Lettres très distinctes'], ['dyslexic', 'OpenDyslexic', 'Pensée pour la dyslexie'], ['lexend', 'Lexend', 'Ronde et aérée'], ['serif', 'Literata', 'Façon livre'], ['system', 'Système', "La police de l'iPad ou du Mac"]];
const PREF_OPTS = { theme: ['auto', 'dark', 'light'], accent: ACCENTS.map(a => a[0]), nav: ['auto', 'side', 'bottom'], motion: ['auto', 'full', 'reduced'], sound: ['on', 'off'], combo: ['on', 'off'], comboSound: ['on', 'off'], swipe: ['on', 'off'],
  intro: INTRO_OPTS.map(o => o[0]), introLen: ['full', 'short'], introGate: ['on', 'off'], introSound: ['on', 'off'],
  font: ['inter', 'atkinson', 'dyslexic', 'lexend', 'serif', 'system'], fsize: ['s', 'm', 'l', 'xl', 'xxl'], lh: ['tight', 'normal', 'loose'], readScope: ['q', 'all'], drawFinger: ['off', 'on'],
  navHide: ['off', 'on'], homeStyle: ['classic', 'launcher'],
  doudou: ['all', 'home', 'off'], focusWork: ['15', '20', '25', '30', '45', '50', '60'], focusBreak: ['3', '5', '10', '15'], appBadge: ['off', 'on'],
  ddGrab: ['long', 'direct', 'off'], ddSnap: ['on', 'off'], ddScope: ['global', 'route'], ddPhys: ['inertia', 'gravity', 'none'], ddTop: ['on', 'off'], ddQ: ['on', 'off'], ddExam: ['off', 'on'], ddWalk: ['off', 'on'], ddReact: ['on', 'off'], ddTalk: ['normal', 'chatty', 'quiet', 'mute'], ddAct: ['on', 'off'], ddSayHome: ['on', 'off'], ddSayResult: ['on', 'off'], ddSayQ: ['on', 'off'], ddSayElse: ['on', 'off'],
  animFps: ['auto', '120', '60', '30', 'off'], animStyle: ['balanced', 'rich', 'sober'], animQ: ['sober', 'same', 'none'], animTrans: ['on', 'off'], animSpeed: ['normal', 'fast', 'slow'], animMicro: ['on', 'off'],
  animSpring: ['normal', 'soft', 'vivid'], animBg: ['100', '75', '50', '25', '0'], animBattery: ['on', 'off'], animAdapt: ['on', 'off'], animHud: ['off', 'on'],
  fpGrab: ['direct', 'long', 'off'], fpSnap: ['on', 'off'], fpScope: ['global', 'route'], fpSize: ['medium', 'small', 'dot'], fpOpacity: ['100', '80', '60', '40'], fpQ: ['show', 'hide'], fpExam: ['show', 'hide'], tips: ['on', 'off'] };
const DEF_PREFS = { skin: 'classic', theme: 'auto', accent: 'glace', nav: 'auto', motion: 'auto', sound: 'on', combo: 'on', comboSound: 'on', swipe: 'on', intro: 'flip', introLen: 'full', introGate: 'on', introSound: 'on', font: 'inter', fsize: 'm', lh: 'normal', readScope: 'q', drawFinger: 'off', doudou: 'all', focusWork: '25', focusBreak: '5', appBadge: 'off', navHide: 'off', homeStyle: 'classic',
  ddGrab: 'long', ddSnap: 'on', ddScope: 'global', ddPhys: 'inertia', ddTop: 'on', ddQ: 'on', ddExam: 'off', ddWalk: 'off', ddReact: 'on', ddTalk: 'normal', ddAct: 'on', ddSayHome: 'on', ddSayResult: 'on', ddSayQ: 'on', ddSayElse: 'on',
  animFps: 'auto', animStyle: 'balanced', animQ: 'sober', animTrans: 'on', animSpeed: 'normal', animMicro: 'on', animSpring: 'normal', animBg: '100', animBattery: 'on', animAdapt: 'on', animHud: 'off',
  fpGrab: 'direct', fpSnap: 'on', fpScope: 'global', fpSize: 'medium', fpOpacity: '100', fpQ: 'show', fpExam: 'show', fxStyle: 'default', soundPack: 'default', tips: 'on' };
// Thème de la boutique : identifiant d'un thème du catalogue ou d'un thème perso (la possession est vérifiée après le chargement).
const SKIN_RE = /^(classic|[a-z]{2,20}|th-[a-z0-9]{2,20}|c-[a-z0-9-]{4,40}|m-[0-9a-f]{8})$/;
// Effet de célébration et pack de sons : « default » ou l'identifiant d'un objet du catalogue (la possession est vérifiée à l'équipement).
const COSM_RE = { fxStyle: /^(default|fx-[a-z]{2,12})$/, soundPack: /^(default|so-[a-z0-9]{2,12})$/ };
const cleanPrefs = p => { const o = { ...DEF_PREFS }; for (const k in PREF_OPTS) if (p && PREF_OPTS[k].includes(p[k])) o[k] = p[k]; if (p && SKIN_RE.test(p.skin || '')) o.skin = p.skin; for (const k in COSM_RE) if (p && COSM_RE[k].test(p[k] || '')) o[k] = p[k]; return o; };

const S = {
  items: [], byId: new Map(), stats: new Map(), notes: new Map(), blocks: {}, chapters: [], examBlocks: EXAM_BLOCKS,
  settings: { examDate: DEFAULT_EXAM }, session: null, pending: null, mode: 'indexeddb', lastExam: null, lastBackup: null, attempts: 0,
  prefs: { ...DEF_PREFS }, sessions: [], chests: [], days: new Set(), todayDaily: 0, sureOnly: false,
  filters: { blks: [], chs: [], src: 'all', n: 20, pick: 'all', tab: 'blk', q: '', last: null },
  // récompenses (recalculées depuis les réponses à chaque chargement)
  xp: 0, perfect: 0, best: 0, week: { start: 0, n: 0 }, raceWins: [], badgesSeen: null,
};
let MASTERY = null; // cache de la maîtrise par chapitre / bloc, invalidé à chaque réponse
const mastery = () => (MASTERY ||= masteryOf(S.items, S.stats, scorable));
// Lundi 0 h (heure locale) de la semaine de t.
const mondayOf = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
let timerId = null;
const Q = { qhost: null, revealing: false, revealTimer: 0, busy: false, asked: false };

// Moteur d'animation : cadence, style, ressorts, vitesse des transitions, intensité du fond (Réglages → Animations).
const DUR = { press: 80, fast: 140, base: 200, slow: 320, count: 600 };
function applyAnim() {
  const d = document.documentElement, p = S.prefs, k = Anim.SPEED[p.animSpeed] || 1;
  d.dataset.astyle = p.animStyle; d.dataset.aq = p.animQ; d.toggleAttribute('data-micro', p.animMicro !== 'off'); d.toggleAttribute('data-notrans', p.animTrans === 'off');
  for (const [n, ms] of Object.entries(DUR)) d.style.setProperty('--dur-' + n, Math.round(ms * k) + 'ms');
  d.style.setProperty('--spring', (Anim.SPRING[p.animSpring] || Anim.SPRING.normal).ease);
  M.T.base = Math.round(DUR.base * k); M.T.slow = Math.round(DUR.slow * k); M.T.fast = Math.round(DUR.fast * k);
  Anim.configure({ pref: p.animFps, style: p.animStyle, adapt: p.animAdapt !== 'off', battery: p.animBattery !== 'off', hud: p.animHud === 'on', reduced: M.reduced(), spring: p.animSpring, freeze: document.body.dataset.route === 'q' && p.animQ === 'none' });
  BG.setGain((+p.animBg || 0) / 100); Layers.setGain((+p.animBg || 0) / 100);
}
function applyPrefs() {
  const d = document.documentElement, p = S.prefs;
  if (p.theme === 'auto') delete d.dataset.theme; else d.dataset.theme = p.theme;
  d.dataset.accent = p.accent; d.dataset.nav = p.nav;
  d.toggleAttribute('data-navhide', p.navHide === 'on'); syncNavShow();
  d.dataset.font = p.font; d.dataset.fsize = p.fsize; d.dataset.lh = p.lh; d.toggleAttribute('data-readall', p.readScope === 'all');
  if (p.motion === 'auto') delete d.dataset.motion; else d.dataset.motion = p.motion;
  M.setMotion(p.motion); FX.setSound(p.sound !== 'off'); Shop.applyCosmetics(); ColorUI.apply();
  applyAnim();
  const light = isLight(), bg = Shop.apply(p, light, M.reduced());
  const m = document.querySelector('meta[name=theme-color]');
  if (m && bg !== undefined) m.content = bg || (light ? '#F6F7F9' : '#0D0F12');
}
const isLight = () => S.prefs.theme === 'light' || (S.prefs.theme === 'auto' && matchMedia('(prefers-color-scheme: light)').matches);
async function setPref(k, v) {
  if (k === 'skin' ? !SKIN_RE.test(v || '') : COSM_RE[k] ? !COSM_RE[k].test(v || '') : (!PREF_OPTS[k] || !PREF_OPTS[k].includes(v))) return;
  S.prefs[k] = v; applyPrefs();
  try { localStorage.setItem('qcm-prefs', JSON.stringify(S.prefs)); } catch (e) { /* stockage local indisponible : on garde la valeur en mémoire */ }
  try { await DB.kvSet('prefs', S.prefs); } catch (e) { console.error(e); }
}
/* Pastille des sélecteurs : on la place d'après la position réelle du bouton actif (et non d'après un partage en colonnes égales). */
function placeSegs() {
  document.querySelectorAll('.seg').forEach(sg => {
    const b = sg.querySelector('button[aria-checked="true"], button[aria-pressed="true"]');
    if (!b || !b.offsetWidth) return;
    sg.style.setProperty('--sx', b.offsetLeft + 'px'); sg.style.setProperty('--sy', b.offsetTop + 'px');
    sg.style.setProperty('--sw', b.offsetWidth + 'px'); sg.style.setProperty('--sh', b.offsetHeight + 'px'); sg.dataset.m = '';
    // sélecteur plus large que son cadre (petit écran) : l'onglet actif doit rester visible
    if (sg.scrollWidth > sg.clientWidth + 1 && (b.offsetLeft < sg.scrollLeft || b.offsetLeft + b.offsetWidth > sg.scrollLeft + sg.clientWidth)) sg.scrollLeft = Math.max(0, b.offsetLeft - (sg.clientWidth - b.offsetWidth) / 2);
  });
}
let segRaf = 0;
const queueSegs = () => { if (!segRaf) segRaf = requestAnimationFrame(() => { segRaf = 0; placeSegs(); }); };
new MutationObserver(queueSegs).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-checked', 'aria-pressed'] });
addEventListener('resize', queueSegs); addEventListener('orientationchange', queueSegs);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueSegs);

const wideMQ = matchMedia('(min-width: 1000px)');
const syncWide = () => document.documentElement.toggleAttribute('data-wide', wideMQ.matches);
if (wideMQ.addEventListener) wideMQ.addEventListener('change', syncWide); syncWide();
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', applyPrefs);

/* ---------- utilitaires ---------- */
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600); }
const say = msg => { const s = $('#sr'); if (s) { s.textContent = ''; setTimeout(() => { s.textContent = msg; }, 30); } };
const tutLabel = it => {
  if (it.src === 'tutanat' && it.ref) return it.ref;
  const t = it.tut; if (!t) return 'Chapitre non identifié';
  const pg = t.p ? `p. ${t.p[0]}${t.p[1] ? '–' + t.p[1] : '+'}` : '';
  return t.ch ? `Ch${t.ch}, ${t.name}${pg ? ', ' + pg : ''}` : `${t.name}${pg ? ', ' + pg : ''}`;
};
const tutConf = c => ({ base: 'chapitre indiqué par la base', 'mot-cle': 'chapitre estimé par mots-clés', bloc: 'bloc estimé (plusieurs chapitres)' }[c] || '');
const examName = it => `${it.exam}${it.year && !/\d{4}/.test(it.exam) ? ' ' + it.year : ''}`;
const colorFor = p => (p >= 0.7 ? 'good' : p >= 0.4 ? 'mid' : 'low');
const colVar = c => ({ good: 'var(--ok)', mid: 'var(--wa)', low: 'var(--ko)' }[c] || 'var(--dim)');
const examDays = () => daysUntil(S.settings.examDate);
const fmtDate = d => new Date(d + 'T00:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const scorables = () => S.items.filter(scorable);
const imgCount = () => S.items.filter(i => Array.isArray(i.key) && (i.flags || []).includes('image')).length;
const seg = (id, opts, cur, extra = '', label = '') => `<div class="seg ${extra}" id="${id}" role="radiogroup" aria-label="${esc(label)}" style="--n:${opts.length};--k:${Math.max(0, opts.findIndex(o => o[0] === cur))}">${opts.map(([v, l]) => `<button type="button" role="radio" aria-checked="${v === cur}" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>`;
function bindSeg(el, onChange) {
  if (!el) return;
  const btns = () => [...el.querySelectorAll('button')];
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.getAttribute('aria-checked') === 'true') return;
    const bs = btns(); bs.forEach(x => x.setAttribute('aria-checked', String(x === b))); el.style.setProperty('--k', bs.indexOf(b)); onChange(b.dataset.v);
  });
  el.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const bs = btns(), i = bs.indexOf(document.activeElement); if (i < 0) return;
    e.preventDefault(); const n = bs[(i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length]; n.focus(); n.click();
  });
}
const fileBtn = (id, label, accept, icon) => `<button type="button" class="btn block big" id="p-${id}">${ic(icon)}${label}</button><input id="${id}" type="file" accept="${accept}" hidden>`;
function bindFile(id, fn) { const b = $('#p-' + id), i = $('#' + id); if (!b || !i) return; b.onclick = () => i.click(); i.onchange = e => { const f = e.target.files[0]; e.target.value = ''; fn(f); }; }

/* ---------- récompenses ---------- */
const level = () => levelFor(S.xp);
// badgeCtx sait tout compter depuis les réponses ; ici on lui donne les compteurs tenus à jour plutôt que de relire toute la base.
function badgesNow() {
  const ctx = badgeCtx({ sessions: S.sessions, m: mastery(), raceWins: S.raceWins.length });
  Object.assign(ctx, S.extra || {}, { answered: S.attempts, perfect: S.perfect, streak: Math.max(S.best, streak(S.days)) });
  return evalBadges(ctx);
}
const levelChip = (big = false) => { const l = level(); return `<span class="lvchip${big ? ' big' : ''}" title="${esc(l.title)} · ${l.xp} XP"><b>Niv. ${l.n}</b><span class="lvbar"><i style="--p:${l.p.toFixed(3)}"></i></span></span>`; };
// Bannière de célébration (niveau, badge) : 2,4 s, sans bloquer.
const CEL = { q: [], on: false };
function celebrate(title, sub, kind = 'badge') {
  CEL.q.push({ title, sub, kind }); if (!CEL.on) nextCelebration();
}
function nextCelebration() {
  if (document.body.classList.contains('sim')) { CEL.on = true; setTimeout(nextCelebration, 2000); return; } // pas de bannière pendant une simulation concours
  const c = CEL.q.shift(); if (!c) { CEL.on = false; return; }
  CEL.on = true;
  let el = $('#cel'); if (!el) { el = document.createElement('div'); el.id = 'cel'; document.body.appendChild(el); }
  el.className = 'cel ' + c.kind;
  el.innerHTML = `<span class="cel-ic">${ic(c.kind === 'level' ? 'star' : c.kind === 'quest' ? 'gift' : c.kind === 'focus' ? 'clock' : 'trophy', { size: 28, w: 2.2 })}</span><span><b>${esc(c.title)}</b><small>${esc(c.sub)}</small></span>`;
  requestAnimationFrame(() => el.classList.add('on'));
  FX.chime(c.kind === 'level' ? 'level' : 'badge'); say(`${c.title}. ${c.sub}`);
  setTimeout(() => { el.classList.remove('on'); setTimeout(nextCelebration, 260); }, 2400);
}
// Compteurs des nouveaux badges (Vrai/Faux, pièges, focus, quêtes…) : recalculés à partir des données, sans bloquer l'interface.
async function refreshExtra() {
  try {
    const [attempts, tfs, focusLog] = [await DB.getAll('attempts'), await DB.getAll('tf'), (await DB.kvGet('focusLog')) || []];
    S.extra = extraStats({ attempts, tfs, focusLog, questsDone: S.questsDone || [], sessions: S.sessions, notes: [...S.notes.values()], byId: S.byId, m: mastery(), level: level().n, duelWins: S.duelWins || 0, leagueBest: S.leagueBest || 0 });
  } catch (e) { console.error(e); }
}
async function checkBadges() {
  if (!S.badgesSeen) return;
  await refreshExtra();
  const fresh = badgesNow().filter(b => b.got && !S.badgesSeen.has(b.id));
  if (!fresh.length) return;
  fresh.forEach(b => { S.badgesSeen.add(b.id); celebrate(`${b.secret ? 'Badge secret' : 'Badge'} : ${b.name}`, b.desc, 'badge'); });
  Doudou.react('party');
  try { await DB.kvSet('badgesSeen', [...S.badgesSeen]); } catch (e) { console.error(e); }
}
/* ---------- quêtes ---------- */
// Le tirage du jour (et de la semaine) est enregistré pour rester identique toute la journée, même si le planning change.
async function questsGen() {
  const now = Date.now(), dk = Quests.dayKey(now), wk = Quests.weekKey(now);
  let g = (await DB.kvGet('questsGen')) || {};
  if (g.dk !== dk || g.wk !== wk) {
    let ctx = {};
    try { const pl = await Plan.current(), pf = await Pipe.focus(); const ch = pf || pl.todayChs[0] || (Object.entries(mastery().ch).filter(([, c]) => c.total).sort((a, b) => (a[1].avg ?? 0) - (b[1].avg ?? 0))[0] || [])[0]; if (ch) { const c = S.chapters.find(x => x.n === +ch); ctx = { ch: +ch, chName: c ? c.name : '' }; } } catch (e) { console.error(e); }
    const fresh = Quests.generate(now, ctx);
    g = { dk, wk, daily: g.dk === dk ? g.daily : fresh.daily, weekly: g.wk === wk ? g.weekly : fresh.weekly };
    await DB.kvSet('questsGen', g);
  }
  return g;
}
async function questsState() {
  const g = await questsGen(), now = Date.now();
  const attempts = await DB.getAll('attempts'), tfs = await DB.getAll('tf'), focus = (await DB.kvGet('focusLog')) || [];
  const firstTs = new Map(); for (const a of attempts.slice().sort((x, y) => x.ts - y.ts)) if (!firstTs.has(a.itemId)) firstTs.set(a.itemId, a.ts);
  const data = { attempts, tfs, focus, sessions: S.sessions, byId: S.byId, firstTs }, done = new Set((S.questsDone || []).map(q => q.id));
  const prog = new Map([...g.daily, ...g.weekly].map(q => [q.id, done.has(q.id) ? q.goal : Quests.progress(q, data, now)]));
  return { g, prog, done };
}
let questT = 0;
const checkQuests = () => { clearTimeout(questT); questT = setTimeout(async () => { await checkQuestsNow(); checkEventsNow(); refreshTipCtx(); }, 1200); };
/* ---------- événements limités (Noël) : les étapes se réclament toutes seules, l'objet est offert puis l'étape enregistrée ---------- */
async function answeredToday() { const d0 = new Date().setHours(0, 0, 0, 0); return (await DB.getAll('attempts')).filter(a => a.ts >= d0).length; }
async function eventData() { return { attempts: await DB.getAll('attempts'), tfs: await DB.getAll('tf'), questsDone: S.questsDone || [] }; }
let evBusy = false;
async function checkEventsNow() {
  if (evBusy) return; evBusy = true;
  try {
    const data = await eventData(), now = Date.now();
    for (const ev of GameEvents.list()) for (const c of GameEvents.claimable(ev, GameEvents.state(ev, data, S.chests, now))) {
      await Shop.grantMany(c.items); await saveChests([GameEvents.record(ev, c.step, now)]); // l'objet d'abord : si l'app s'arrête entre les deux, rien n'est perdu
      const names = c.items.map(id => (Themes.byId(id) || {}).name).filter(Boolean).join(', ');
      celebrate(c.step === 'done' ? `${ev.name} : lot complet !` : `${ev.name} : étape réussie`, names, c.step === 'done' ? 'level' : 'quest'); Doudou.react('party');
    }
    if (currentRoute() === 'shop') Shop.refresh();
  } catch (e) { console.error(e); } finally { evBusy = false; }
}
const TIPC = {};
async function refreshTipCtx() { try { TIPC.focus = ((await DB.kvGet('focusLog')) || []).length; TIPC.tf = (await DB.getAll('tf')).length; TIPC.today = await answeredToday(); TIPC.sync = !!((await DB.kvGet('syncState')) || {}).on; } catch (e) { /* astuces moins précises */ } }
function tipCtx() {
  return { focus: TIPC.focus || 0, tf: TIPC.tf || 0, boss: Loot.bossRecords(S.chests).length, errors: 1, streak: streak(S.days), freeReady: Gacha.freeReady(S.chests, TIPC.today || 0).ok, editor: Shop.ownsItem('editor'),
    customThemes: 0, sync: !!TIPC.sync, pulls: Gacha.pullCount(S.chests), event: GameEvents.list().some(e => GameEvents.isOpen(e)) };
}
async function checkQuestsNow() {
  if (!S.items.length) return;
  try {
    const { g, prog, done } = await questsState(), add = [];
    for (const q of [...g.daily, ...g.weekly]) if (!done.has(q.id) && prog.get(q.id) >= q.goal) add.push({ id: q.id, reward: q.reward, title: q.title, ts: Date.now() });
    const all = id => [...done, ...add.map(x => x.id)].includes(id);
    if (g.daily.every(q => all(q.id)) && !all(g.dk + ':bonus')) add.push({ id: g.dk + ':bonus', reward: Quests.BONUS.d, title: 'Toutes les quêtes du jour', ts: Date.now() });
    if (g.weekly.every(q => all(q.id)) && !all(g.wk + ':bonus')) add.push({ id: g.wk + ':bonus', reward: Quests.BONUS.w, title: 'Toutes les quêtes de la semaine', ts: Date.now() });
    if (!add.length) return;
    S.questsDone = [...(S.questsDone || []), ...add]; await DB.kvSet('questsDone', S.questsDone);
    add.forEach(q => celebrate(`Quête réussie : ${q.title}`, `+${q.reward} pièces`, 'quest'));
    Doudou.react('party'); checkBadges();
    const hq = $('#hquests'); if (hq && currentRoute() === 'home') homeQuests(hq);
  } catch (e) { console.error(e); }
}
// Pastille de l'événement en cours (progression) et astuce du jour (masquable : Réglages → Avancé).
async function homeExtras(v) {
  try {
    await refreshTipCtx(); const pills = v.querySelector('.pills'); if (!pills || currentRoute() !== 'home') return;
    for (const ev of GameEvents.list()) { const st = GameEvents.state(ev, await eventData(), S.chests, Date.now()); if (st.open && !st.finaleClaimed) pills.insertAdjacentHTML('afterbegin', `<a class="pill" href="#/shop">${ic('gift', { size: 18 })}${esc(ev.name)} : ${st.steps.filter(x => x.done).length}/${st.steps.length} · ${st.left} j</a>`); }
    if (S.prefs.tips === 'off') return; const tip = Guide.pickTip(tipCtx(), Math.floor(Date.now() / 864e5), []), host = v.querySelector('.fit-head'); if (!tip || !host || v.querySelector('#htip')) return;
    host.insertAdjacentHTML('afterend', `<div class="htip" id="htip">${ic('sparkle', { size: 18 })}<span class="grow">${esc(tip.text)}</span><a class="mut" href="#/${tip.go}">En savoir plus</a><button type="button" class="chip2" id="htipx" aria-label="Masquer les astuces">×</button></div>`);
    $('#htipx').onclick = () => { setPref('tips', 'off'); $('#htip').remove(); toast('Astuces masquées (Réglages → Avancé pour les remettre)'); };
    maybeDoudouTip();
  } catch (e) { console.error(e); }
}
// De temps en temps (une fois par jour au plus, jamais s'il est réglé sur « silencieux »), Doudou glisse une astuce.
function maybeDoudouTip() {
  if (S.prefs.tips === 'off' || ['mute', 'quiet'].includes(S.prefs.ddTalk) || S.prefs.doudou === 'off' || Math.random() > 0.35) return;
  const day = String(Math.floor(Date.now() / 864e5)); try { if (localStorage.getItem('qcm-tip-day') === day) return; localStorage.setItem('qcm-tip-day', day); } catch (e) { return; }
  const t = Guide.pickTip(tipCtx(), Math.floor(Math.random() * 1000), []); if (t) setTimeout(() => { if (currentRoute() === 'home') Doudou.say('Astuce : ' + t.text, 6500); }, 6000);
}
async function homeQuests(box) {
  if (!box || !S.items.length) return;
  const { g, prog, done } = await questsState(); if (!box.isConnected) return;
  const wDone = g.weekly.filter(q => done.has(q.id)).length;
  box.hidden = false;
  box.innerHTML = `<a class="ghead" href="#/rewards"><span>${ic('gift', { size: 18 })} Quêtes du jour</span><span class="num">semaine ${wDone}/3</span></a>
    <div class="qlist2">${g.daily.map(q => { const v = prog.get(q.id), ok = done.has(q.id); return `<div class="qrow ${ok ? 'ok' : ''}"><span class="grow">${esc(q.title)}</span><span class="num mut">${ok ? ic('check', { size: 16 }) : `${v}/${q.goal}`}</span><span class="num qrw">+${q.reward}</span><div class="pb"><i style="--p:${(v / q.goal).toFixed(3)}"></i></div></div>`; }).join('')}</div>`;
}
// XP gagnée hors QCM (cartes Vrai/Faux : 2 XP par bonne carte).
function addXp(n) {
  const before = level().n; S.xp += n; S.tfOk = (S.tfOk || 0) + 1;
  const after = level().n; if (after > before) setTimeout(() => celebrate(`Niveau ${after} atteint`, levelFor(S.xp).title, 'level'), 600);
  updateFoot(); checkQuests();
}
/* ---------- pastille sur l'icône de l'app ---------- */
const dueCount = () => { const now = Date.now(); let n = 0; for (const s of S.stats.values()) if (s.due <= now) n++; return n; };
function updateAppBadge() {
  try {
    if (!('setAppBadge' in navigator)) return;
    if (S.prefs.appBadge === 'on' && S.items.length) { const n = dueCount(); (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); }
    else navigator.clearAppBadge().catch(() => {});
  } catch (e) { /* pastille non prise en charge */ }
}
async function noteRaceWin(raceId) {
  if (S.raceWins.includes(raceId)) return;
  S.raceWins.push(raceId); try { await DB.kvSet('raceWins', S.raceWins); } catch (e) { console.error(e); }
  checkBadges();
}

// Stockage indisponible : bandeau permanent, sur tous les écrans. Rien n'est effacé sur l'appareil, mais rien n'est enregistré non plus.
function memoryBar() {
  if (DB.storageMode() === 'indexeddb' || document.getElementById('membar')) return;
  const closed = DB.openError() === 'closed', before = S.attempts || 0; // fermée en cours d'usage : un export serait presque vide, on propose seulement de recharger
  const b = document.createElement('div'); b.id = 'membar'; b.className = 'membar'; b.setAttribute('role', 'alert');
  b.innerHTML = `<span><b>Rien n'est enregistré pour l'instant.</b> ${closed ? 'Le stockage s\'est fermé : recharge l\'app.' : 'Le stockage du navigateur est bloqué (navigation privée ?).'} Tes données déjà enregistrées ne sont pas effacées.</span><button type="button" class="btn pri" id="memretry">Réessayer</button>${closed ? '' : '<button type="button" class="btn" id="memexp">Exporter</button>'}`;
  document.body.prepend(b);
  b.querySelector('#memretry').onclick = () => location.reload(); if (!closed) b.querySelector('#memexp').onclick = () => exportBackup(false);
  addEventListener('beforeunload', e => { if ((S.attempts || 0) > before) e.preventDefault(); });
  Errors.log('E-DB-MEM', DB.openError());
}

/* ---------- chargement ---------- */
async function load() {
  S.mode = await DB.open(memoryBar); memoryBar();
  try { await Playtime.reload(); } catch (e) { /* temps de jeu relu plus tard */ }
  S.items = (await DB.getAll('items')).map(cleanItem); // bases importées avant ce contrôle
  S.items.sort((a, b) => a.id.localeCompare(b.id));
  S.byId = new Map(S.items.map(i => [i.id, i]));
  S.stats = new Map((await DB.getAll('state')).map(s => [s.id, s]));
  S.settings = Object.assign({ examDate: DEFAULT_EXAM }, (await DB.kvGet('settings')) || {});
  ColorUI.setRestore(() => Shop.applyCosmetics()); await ColorUI.load(toast); await Errors.init(DB); ComboUI.init({ prefs: () => S.prefs }); await ComboUI.load(DB);
  // Passage à FSRS (une seule fois) : l'état de chaque QCM est recalculé en rejouant tout l'historique.
  if ((await DB.kvGet('srs')) !== 'fsrs-1') {
    const all = await DB.getAll('attempts');
    if (all.length) { const states = replayState(all, S.settings.examDate, S.settings.retention); await DB.transact([{ store: 'state', clear: true }, ...states.map(st => ({ store: 'state', put: st }))]); S.stats = new Map(states.map(st => [st.id, st])); }
    await DB.kvSet('srs', 'fsrs-1');
  }
  S.notes = new Map((await DB.getAll('notes')).map(n => [n.id, n]));
  S.lastExam = (await DB.kvGet('lastExam')) || null;
  S.lastBackup = (await DB.kvGet('lastBackup')) || null;
  const att = await DB.getAll('attempts');
  S.attempts = att.length; S.days = activeDays(att); S.todayDaily = doneToday(att);
  S.chests = (await DB.kvGet('chests')) || []; if (!Loot.validChests(S.chests)) S.chests = []; for (const c of S.chests) if (c.k === 'u' && c.d) S.days.add(c.d); // jours protégés par un gel
  const tfs = await DB.getAll('tf'); S.tfOk = tfs.filter(t => t.ok).length; S.tfN = tfs.length; Learn.resetCache();
  S.xp = totalXp(att) + 2 * S.tfOk; S.perfect = att.filter(a => a.score === 1).length; S.best = bestStreak(att);
  const wk = mondayOf(Date.now()); S.week = { start: wk, n: att.filter(a => a.ts >= wk).length };
  S.raceWins = (await DB.kvGet('raceWins')) || [];
  MASTERY = null;
  const meta = await DB.kvGet('meta');
  if (meta) { S.blocks = cleanBlocks(meta.blocks); S.chapters = cleanChapters(meta.chapters); S.examBlocks = meta.exam || EXAM_BLOCKS; }
  S.sessions = await DB.sessAll();
  const saved = await DB.kvGet('examSession');
  S.pending = saved && saved.endAt ? saved : null; S.parked = (await DB.kvGet(Guard.PARK_KEY)) || [];
  if (!S.pending && S.parked.length) await closePending(); // app fermée entre les deux : l'épreuve rangée revient
  // Badges déjà connus : au tout premier lancement de cette version, tout ce qui est acquis est considéré comme vu (pas d'avalanche de bannières).
  const seen = await DB.kvGet('badgesSeen');
  if (Array.isArray(seen)) S.badgesSeen = new Set(seen);
  else { S.badgesSeen = new Set(badgesNow().filter(b => b.got).map(b => b.id)); await DB.kvSet('badgesSeen', [...S.badgesSeen]); }
  let hasLocal = false; try { hasLocal = !!localStorage.getItem('qcm-prefs'); } catch (e) { /* ignoré */ }
  const kv = await DB.kvGet('prefs'), kp = hasLocal ? null : kv; if (hasLocal && !kv) await DB.kvSet('prefs', S.prefs); // la synchro lit cette copie
  if (kp) { S.prefs = cleanPrefs(kp); try { localStorage.setItem('qcm-prefs', JSON.stringify(S.prefs)); } catch (e) { /* ignoré */ } }
  S.questsDone = (await DB.kvGet('questsDone')) || []; S.showcase = (await DB.kvGet('showcase')) || [];
  S.duelWins = (await DB.kvGet('duelWins')) || 0; S.leagueBest = (await DB.kvGet('leagueBest')) || 0;
  try { await Doudou.load(); } catch (e) { console.error(e); }
  try { await Profile.load(); } catch (e) { console.error(e); }
  try { await Reports.load(); } catch (e) { console.error(e); }
  await refreshExtra();
  // Boutique : achats, thèmes perso, code. Un thème qui n'est plus possédé revient à Classique.
  try { await Shop.load(); } catch (e) { console.error(e); }
  Shop.validate(); applyPrefs();
  try { await applyFreezes(); } catch (e) { console.error(e); }
  refreshBrain(true);
}

/* ---------- navigation ---------- */
const NAV = [['home', 'Accueil', 'home', '1', 'h', 'rev'], ['train', 'Entraîner', 'train', '2', 't', 'rev'], ['exam', 'Examen', 'exam', '3', 'e', 'rev'], ['errors', 'Carnet', 'errors', '4', 'c', 'rev'], ['stats', 'Stats', 'stats', '5', 's', 'rev'],
  ['rewards', 'Récompenses', 'trophy', '8', 'm', 'me'], ['shop', 'Boutique', 'coin', '9', 'b', 'me'], ['doudou', 'Doudou', 'heart', '0', 'd', 'me'], ['profile', 'Profil', 'user', '', 'p', 'me'], ['gacha', 'Gacha', 'capsule', '', 'x', 'me'], ['group', 'Groupe', 'group', '6', 'g', 'me'],
  ['guide', 'Guide', 'help', '', 'i', 'set'], ['settings', 'Réglages', 'settings', '7', 'r', 'set']];
const NAV_GROUPS = { rev: 'Réviser', me: 'Moi', set: '' };
const TAB_MAIN = ['home', 'train', 'exam', 'errors']; // le bandeau du bas : ces 4 écrans + « Plus »
const navKbd = k => (k ? `<kbd>${MOD} ${k}</kbd>` : '');
// Menu masquable : bouton dans la barre latérale, glissement sur le bandeau du bas, ⌘ \ ; un bouton (ou un glissement depuis le bord) le rappelle.
function setNavHidden(on) { setPref('navHide', on ? 'on' : 'off'); say(on ? 'Menu masqué' : 'Menu affiché'); }
function syncNavShow() {
  let b = document.getElementById('navshow');
  if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'navshow'; b.className = 'navshow'; b.setAttribute('aria-label', 'Afficher le menu'); b.innerHTML = ic('chev', { size: 20 }); b.onclick = () => setNavHidden(false); document.body.appendChild(b); }
  b.hidden = S.prefs.navHide !== 'on';
}
function renderNav() {
  let last = '';
  const items = NAV.map(([id, label, icon, k, , g]) => { const head = g !== last && NAV_GROUPS[g] ? `<span class="navgrp">${NAV_GROUPS[g]}</span>` : ''; last = g; return `${head}<a class="nv spot brk" href="#/${id}" data-t="${id}"><span class="chip">${ic(icon)}</span><span class="lbl">${label}</span>${navKbd(k)}</a>`; }).join('');
  $('#side').innerHTML = `<div class="brand"><span class="glyph">${ic('check', { size: 18, w: 2.6 })}</span><span class="bname">${BRAND}</span><button type="button" class="navtog" id="navhide" aria-label="Masquer le menu" title="Masquer le menu (${MOD} \\)">${ic('back', { size: 18 })}</button></div>
    ${items}
    <div class="side-sp"></div><div class="side-foot" id="sidefoot"></div>`;
  $('#side').querySelector('#navhide').onclick = () => setNavHidden(true);
  $('#tabs').innerHTML = '<span class="tabgrab" aria-hidden="true"></span>' + NAV.filter(n => TAB_MAIN.includes(n[0])).map(([id, label, icon]) => `<a class="tab brk" href="#/${id}" data-t="${id}">${ic(icon, { size: 26 })}<span>${label}</span></a>`).join('')
    + `<button type="button" class="tab brk" id="tabmore" data-t="more" aria-haspopup="true" aria-expanded="false">${ic('more', { size: 26 })}<span>Plus</span></button>`;
  $('#tabmore').onclick = e => { e.stopPropagation(); toggleMore(); };
  updateFoot();
}
// Feuille « Plus » du bandeau du bas : tous les écrans qui ne tiennent pas dans les 4 onglets.
function toggleMore(force) {
  let m = document.getElementById('more');
  const open = force !== undefined ? force : !m || m.hidden;
  if (!m) { m = document.createElement('div'); m.id = 'more'; m.className = 'moresheet'; m.hidden = true; document.body.appendChild(m); m.onclick = e => { if (e.target.closest('a')) toggleMore(false); }; }
  if (open) m.innerHTML = NAV.filter(n => !TAB_MAIN.includes(n[0])).map(([id, label, icon]) => `<a class="mi brk${currentRoute() === id ? ' on' : ''}" href="#/${id}">${ic(icon, { size: 26 })}<span>${label}</span></a>`).join('');
  m.hidden = !open; const b = document.getElementById('tabmore'); if (b) b.setAttribute('aria-expanded', String(open));
}
document.addEventListener('click', e => { const m = document.getElementById('more'); if (m && !m.hidden && !e.target.closest('#more, #tabmore')) toggleMore(false); });
function updateFoot() {
  const f = $('#sidefoot'); if (!f) return;
  const d = examDays(), st = streak(S.days);
  const ss = S.syncSt && S.syncSt.on ? `<a class="syncfoot ${S.syncSt.error ? 'ko' : ''}" href="#/settings/donnees" title="${esc(S.syncSt.error ? Sync.errorText(S.syncSt.error) : 'Synchro iPad ↔ Mac')}">${ic('sync', { size: 14 })}${S.syncSt.error ? 'Synchro en échec' : 'Synchronisé ' + ago(S.syncSt.last)}</a>` : '';
  const fz = S.items.length ? freezeStock() : 0, risk = S.items.length ? Loot.streakRisk(S.days, dayKey(Date.now())) : null;
  f.innerHTML = `<div class="row between" style="width:100%"><span class="num">${d >= 0 ? 'J-' + d : 'Terminé'}</span><span class="row" style="gap:6px">${st ? flame(16) : ''}<span class="num">${st} j</span>${fz ? `<span class="num fzchip" title="${fz} gel${plural(fz, '', 's')} de série" aria-label="${fz} gel${plural(fz, '', 's')} de série">${ic('snow', { size: 14 })}${fz}</span>` : ''}</span></div>${risk ? `<a class="riskfoot" href="#/train">Série de ${risk.n} j en danger : 1 QCM suffit</a>` : ''}${levelChip()}${ss}`;
}
// Transition d'écran : glissé dans le sens du menu (ou du geste), sinon léger fondu montant. Durée selon la vitesse choisie.
let prevView = '';
function screenIn(main, view) {
  const from = prevView; prevView = view;
  if (!main || S.prefs.animTrans === 'off' || M.reduced() || from === view || (view === 'q' && S.prefs.animQ !== 'same') || from === '') return;
  const i = NAV.findIndex(n => n[0] === from), j = NAV.findIndex(n => n[0] === view), dir = swipeDir || (i >= 0 && j >= 0 ? Math.sign(j - i) : 0);
  const rich = S.prefs.animStyle === 'rich', k = Anim.SPEED[S.prefs.animSpeed] || 1;
  M.animate(main, [{ opacity: 0, transform: dir ? `translateX(${(rich ? 36 : 24) * dir}px)` : `translateY(${rich ? 14 : 8}px) scale(${rich ? 0.985 : 0.995})` }, { opacity: 1, transform: 'none' }],
    { duration: Math.round((dir ? 240 : 220) * k), easing: dir ? (Anim.SPRING[S.prefs.animSpring] || Anim.SPRING.normal).ease : 'cubic-bezier(.2,.8,.2,1)' });
}
let swipeDir = 0; // sens du dernier changement d'écran par glissement (1 : vers l'écran suivant), pour l'animation
const currentRoute = () => (location.hash.replace(/^#\/?/, '') || 'home').split('/')[0];
function route() {
  const h = location.hash.replace(/^#\/?/, '') || 'home';
  const [name, arg] = h.split('/');
  if (name === 'sync') { S.syncPrefill = Sync.validCode(arg) ? Sync.normCode(arg) : null; history.replaceState(null, '', '#/settings/donnees'); setTimeout(() => { const el = $('#syncset'); if (el) el.scrollIntoView({ block: 'center' }); toast(S.syncPrefill ? 'Vérifie le code, puis touche « Relier ».' : 'Lien de synchro invalide.'); }, 300); return route(); }
  if (name === 'stats' && ['rewards', 'shop', 'doudou'].includes(arg)) { history.replaceState(null, '', '#/' + arg); return route(); }
  const V = { home: viewHome, train: viewTrain, exam: viewExam, errors: viewErrors, stats: viewStats, group: viewGroup, settings: viewSettings, q: viewQuestion, result: viewResult, tf: Learn.viewTF, search: Learn.viewSearch, plan: Plan.viewPlan, pipe: a => Pipe.view(a), print: Print.viewPrint, profile: Profile.view, admin: Admin.view, boss: viewBoss, rewards: () => viewSection('rewards'), shop: () => viewSection('shop'), doudou: () => viewSection('doudou'), gacha: () => GachaUI.view(), guide: a => GuideUI.view(a) };
  const view = V[name] ? name : 'home';
  document.body.dataset.route = view; if (view !== 'q') ComboUI.hide();
  const active = view === 'q' ? (S.session ? S.session.tab : 'train') : view === 'result' ? (S.session ? S.session.tab : 'home') : (view === 'tf' || view === 'search') ? 'train' : (view === 'plan' || view === 'pipe') ? 'home' : view === 'print' ? 'errors' : view;
  toggleMore(false); const tm = $('#tabmore'); if (tm) tm.classList.toggle('on', !TAB_MAIN.includes(active));
  document.querySelectorAll('#tabs a, #side a').forEach(a => { const on = a.dataset.t === active; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  clearInterval(timerId); endReveal(); stopGroup(); Shop.onRoute(view);
  setTimeout(() => Doudou.place(view, S.session), 0); Focus.render();
  if (view !== 'q') { Study.padUnmount(); Study.padReset(); if (Study.hlOn()) Study.setHl(false); if (document.body.classList.contains('sim')) { document.body.classList.remove('sim'); FX.setSound(S.prefs.sound !== 'off'); } }
  V[view](arg);
  window.scrollTo(0, 0); helpButton(view);
  const main = $('#view'); if (main) main.focus({ preventScroll: true });
  screenIn(main, view);
  Anim.configure({ freeze: view === 'q' && S.prefs.animQ === 'none' });
  swipeDir = 0;
}
const go = h => { if (location.hash === '#/' + h) route(); else location.hash = '#/' + h; };
// Bouton « ? » en haut de chaque écran : ouvre la bonne page du guide.
function helpButton(view) {
  const pg = Guide.ROUTE_PAGE[view]; if (!pg) return; const h = document.querySelector('#view h1'); if (!h || h.querySelector('.helpbtn')) return;
  h.insertAdjacentHTML('beforeend', `<a class="helpbtn" href="#/guide/${pg}" aria-label="Aide sur cet écran" title="Aide sur cet écran">?</a>`);
}

/* ---------- ACCUEIL ---------- */
function blockStats() {
  const out = {};
  for (const it of scorables()) {
    const o = (out[it.blk] ||= { total: 0, seen: 0, sum: 0 });
    o.total++; const s = S.stats.get(it.id); if (s) { o.seen++; o.sum += s.last; }
  }
  return out;
}
function importCard() {
  return `<div class="grp"><div class="pad2"><h3>Aucune base chargée</h3>
    <p class="mut">Importe ton fichier <b>qcm-base.json</b> (il ne quitte cet appareil que chiffré, si tu actives la synchro). Tu as déjà un code de synchro ? <a href="#/settings/donnees">Récupère tout avec ton code</a>.</p>
    <p style="margin-top:14px"><button type="button" class="btn pri big block brk" id="p-fbase">${ic('upload')}Choisir le fichier</button><input id="fbase" type="file" accept=".json,application/json" hidden></p><div id="prev"></div></div></div>`;
}
// Vitrine : 3 badges choisis (menu Récompenses).
function showcaseHTML() {
  const got = new Map(badgesNow().filter(b => b.got).map(b => [b.id, b]));
  const sc = (S.showcase || []).filter(id => got.has(id)).slice(0, 3);
  return sc.length ? `<a class="showcase" href="#/rewards" aria-label="Ma vitrine de badges">${sc.map(id => `<span class="scb" title="${esc(got.get(id).name)}">${ic('trophy', { size: 18 })}<small>${esc(got.get(id).name)}</small></span>`).join('')}</a>` : '';
}
/* ---------- synchro iPad ↔ Mac (réglages) ---------- */
const ago = t => { if (!t) return 'jamais'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "à l'instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `le ${new Date(t).toLocaleDateString('fr-FR')}`; };
let SYNC_UI = { show: false };
function syncHTML() {
  if (!Cloud.enabled()) return `<section class="grp"><div class="ghead"><span>${ic('sync', { size: 18 })} Synchro iPad ↔ Mac</span></div><div class="setrow"><p class="desc">Demande le mode en ligne : renseigne l'adresse et la clé publique de ton projet Supabase dans config.js (voir le README).</p></div></section>`;
  const st = S.syncSt || { on: false };
  return `<section class="grp" id="syncset"><div class="ghead"><span>${ic('sync', { size: 18 })} Synchro iPad ↔ Mac</span><span>chiffrée de bout en bout</span></div>
    ${st.on ? `<div class="setrow"><span class="lb">État</span><p class="desc num" id="syncst">${st.error ? `<b class="koc">${esc(Sync.errorText(st.error))}</b>` : `Synchronisé ${esc(ago(st.last))}.`}${st.size ? ` Copie en ligne : ${esc(Sync.sizeText(st.size))} sur 15 Mo.` : ''} Automatique à l'ouverture, après tes réponses et toutes les 5 minutes.</p>
        <div class="row" style="gap:10px;flex-wrap:wrap"><button type="button" class="btn pri" id="syncnow">${ic('sync', { size: 18 })}Synchroniser maintenant</button></div></div>
      <div class="setrow"><span class="lb">Ton code de synchro</span><p class="desc">À saisir sur l'autre appareil (ou envoie-lui le lien par AirDrop). Un appareil neuf récupère tout : base de QCM, progression, thèmes, réglages et groupe. C'est la seule clé de tes données en ligne : garde-le pour toi, et note-le ailleurs que sur cet appareil.</p>
        <p class="synccode num" id="synccode">${SYNC_UI.show ? esc(Sync.showCode(st.code)) : '••••-••••-••••-••••-••••'}</p>
        <div class="row" style="gap:10px;flex-wrap:wrap"><button type="button" class="btn" id="syncshow">${SYNC_UI.show ? 'Masquer' : 'Afficher'}</button><button type="button" class="btn" id="synclink">${ic('upload', { size: 18 })}Envoyer le lien</button></div></div>
      <div class="setrow"><span class="lb">Tester la connexion</span><p class="desc">Vérifie que le serveur répond et mesure le temps de réponse. Rien n'est envoyé ni modifié.</p><div class="row" style="gap:10px;flex-wrap:wrap;align-items:center"><button type="button" class="btn" id="synctest">Tester</button><span class="num" id="synctestout" aria-live="polite"></span></div></div>
      <div class="setrow"><span class="lb">Arrêter</span><div class="row" style="gap:10px;flex-wrap:wrap"><button type="button" class="btn" id="syncoff">Désactiver sur cet appareil</button><button type="button" class="btn ko" id="syncerase">Effacer la copie en ligne</button></div></div>`
    : `<div class="setrow"><p class="desc">Un seul code pour tout retrouver sur un autre appareil : base de QCM, progression, notes, thèmes, réglages et groupe. Ensuite, tes réponses passent automatiquement d'un appareil à l'autre. Tout est chiffré sur l'appareil avec ce code : le serveur ne voit que des données illisibles.</p>
        <button type="button" class="btn pri big block" id="syncnew">${ic('sync', { size: 20 })}Activer : créer un code</button></div>
      <div class="setrow"><label class="lb" for="synccodein">J'ai déjà un code</label><div class="row" style="gap:10px"><input id="synccodein" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" value="${esc(S.syncPrefill ? Sync.showCode(S.syncPrefill) : '')}" class="grow"><button type="button" class="btn pri" id="syncjoin">Relier</button></div></div>`}</section>`;
}
function bindSync(v) {
  const $$ = id => v.querySelector('#' + id), rer = () => { const y = scrollY; viewSettings(); scrollTo(0, y); };
  const run = async (p, okMsg) => { try { const r = await p; S.syncSt = await Sync.state(); if (r && r.ok === false && S.syncSt.error) toast(Sync.errorText(S.syncSt.error)); else if (okMsg) toast(okMsg); } catch (e) { toast(e.message === 'code' ? 'Code invalide : 20 caractères.' : Errors.text(Errors.classify(e, 'SYN'))); } rer(); };
  if ($$('syncnew')) $$('syncnew').onclick = () => { SYNC_UI.show = true; run(Sync.enable(Sync.newCode()), 'Synchro activée : saisis ce code sur ton autre appareil.'); };
  if ($$('syncjoin')) $$('syncjoin').onclick = () => { const c = $$('synccodein').value; if (!Sync.validCode(c)) return toast('Code invalide : 20 caractères.'); S.syncPrefill = null; run(Sync.enable(c), 'Appareils reliés.'); };
  if ($$('synctest')) $$('synctest').onclick = async () => {
    const out = $$('synctestout'), btn = $$('synctest'); btn.disabled = true; out.textContent = 'Test en cours…';
    const r = await Sync.ping(); btn.disabled = false;
    out.innerHTML = r.ok ? (r.ms > 2500 ? `<b class="koc">Serveur joignable mais lent : ${r.ms} ms.</b> Relance schema.sql si la synchro échoue.` : `<b class="okc">Serveur joignable : ${r.ms} ms.</b>`) : `<b class="koc">${esc(Errors.text(r.code))}</b> ${esc(Errors.describe(r.code).fix)}`;
  };
  if ($$('syncnow')) $$('syncnow').onclick = () => run(Sync.syncNow(), 'Synchronisé');
  if ($$('syncshow')) $$('syncshow').onclick = () => { SYNC_UI.show = !SYNC_UI.show; rer(); };
  if ($$('synclink')) $$('synclink').onclick = async () => {
    const url = `${location.origin}${location.pathname}#/sync/${S.syncSt.code}`;
    try { if (navigator.share) await navigator.share({ title: 'QCM Pro ! : relier un appareil', url }); else { await navigator.clipboard.writeText(url); toast('Lien copié'); } } catch (e) { /* partage annulé */ }
  };
  if ($$('syncoff')) $$('syncoff').onclick = () => run(Sync.disable(), 'Synchro désactivée sur cet appareil (tes données restent ici).');
  let armed = false;
  if ($$('syncerase')) $$('syncerase').onclick = () => { if (!armed) { armed = true; $$('syncerase').textContent = 'Appuie encore pour effacer'; return; } run(Sync.eraseRemote().then(() => Sync.disable()), 'Copie en ligne effacée.'); };
}
async function afterSync({ attemptsChanged, oldestTs = null }) {
  if (oldestTs != null) await Cloud.rewindCursor(oldestTs);
  if (attemptsChanged) { const states = replayState(await DB.getAll('attempts'), S.settings.examDate, S.settings.retention); await DB.transact([{ store: 'state', clear: true }, ...states.map(st => ({ store: 'state', put: st }))]); }
  await load(); applyPrefs(); updateFoot();
  const r = currentRoute(), ae = document.activeElement, typing = ae && $('#view').contains(ae) && (/^(INPUT|TEXTAREA)$/.test(ae.tagName) && !/^(checkbox|radio|button|range)$/.test(ae.type) || ae.isContentEditable);
  // Pas de réaffichage pendant une saisie (elle serait perdue), ni sur Groupe (il s'actualise seul). Ailleurs, on garde la position dans la page.
  if (!['q', 'tf', 'group'].includes(r) && !typing) { const y = scrollY; route(); scrollTo(0, y); }
}
/* ---------- duels ---------- */
async function startDuel(d) {
  if (S.pending && S.pending.duel === d.id) return startExamSession(null, S.pending); // reprise de mon propre duel
  if (Guard.liveRace(S.pending)) { toast('Termine d\'abord ta course en cours.'); return go('exam'); }
  const list = d.ids.map(id => S.byId.get(id));
  if (list.some(x => !x)) return toast('Il te manque des QCM de ce duel : importe la même base que ton adversaire.');
  await parkPending();
  const now = Date.now();
  S.session = { id: newId(), createdTs: now, mode: 'exam', tab: 'group', list, i: 0, startTs: now, endAt: now + (d.duration_min || 10) * 60000, duel: d.id, label: `Duel contre ${d.opponent || '?'}`,
    ans: list.map(() => ({ picked: [], conf: null, done: false, score: null })) };
  saveExam(); go('q');
}
/* ---------- mode focus : panneau ---------- */
function openFocus() {
  let el = $('#focusov'); if (el) { if (el._close) el._close(); else el.remove(); }
  const prev = document.activeElement;
  el = document.createElement('div'); el.id = 'focusov'; el.className = 'focusov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Mode focus');
  document.body.appendChild(el);
  const draw = async () => { const st = await Focus.stats(); el.innerHTML = `<div class="fo-card">${Focus.panelHTML()}<p class="num mut" style="margin-top:10px">Aujourd'hui : ${st.today} min · cette semaine : ${Math.floor(st.week / 60)} h ${String(st.week % 60).padStart(2, '0')} · ${st.n} session${st.n > 1 ? 's' : ''} en tout</p><button type="button" class="btn block" id="foclose" style="margin-top:12px">Fermer</button></div>`; Focus.bindPanel(el, draw); el.querySelector('#foclose').onclick = close; };
  // Chaque seconde on ne met à jour que le temps : tout redessiner ferait perdre le focus clavier et avalerait des touchers.
  const tick = () => {
    const b = el.querySelector('.fbig'); if (!b) return;
    const tmp = document.createElement('div'); tmp.innerHTML = Focus.panelHTML();
    const nb = tmp.querySelector('.fbig'), m = el.querySelector('.fbig + .mut'), nm = tmp.querySelector('.fbig + .mut');
    if (nb && m && nm && m.textContent === nm.textContent) b.textContent = nb.textContent; else draw();
  };
  const close = () => { el.remove(); clearInterval(t); if (prev && prev.isConnected && prev.focus) prev.focus(); }, t = setInterval(tick, 1000);
  el._close = close;
  el.onclick = e => { if (e.target === el) close(); };
  draw().then(() => { const b = el.querySelector('#foclose'); if (b) b.focus(); });
}
function resumeCard() {
  const rows = S.sessions.filter(x => x.status === 'active').sort((a, b) => b.updatedTs - a.updatedTs).map(x => ({ id: x.id, t: x.label || MODE_LABEL[x.mode] || x.mode, ts: x.updatedTs, a: x.answered, m: x.max }));
  if (S.pending && S.pending.endAt) rows.unshift({ id: 'pending-exam', t: S.pending.race ? 'Course' : 'Examen en cours', ts: S.pending.startTs, a: Object.values(S.pending.picked || {}).filter(p => p && p.length).length, m: (S.pending.ids || []).length });
  if (!rows.length) return '';
  const when = t => new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return `<section class="grp hresume" id="resume"><div class="ghead"><span>À reprendre</span><a href="#/stats/history">Historique</a></div>${rows.slice(0, 2).map(r => `<div class="rsline"><button type="button" class="tr spot rsrow" data-id="${esc(r.id)}" style="grid-template-columns:minmax(0,1fr) auto"><span class="rs1"><b>${esc(r.t)}</b><small class="mut">${esc(when(r.ts))} · ${r.a}/${r.m} répondues</small></span><span class="badge wa">Reprendre</span></button><button type="button" class="btn ico rsinfo" data-id="${esc(r.id)}" aria-expanded="false" aria-label="Détails de cette session" title="C'est quoi ?">${ic('note', { size: 18 })}</button></div><div class="rsdet" data-for="${esc(r.id)}" hidden></div>`).join('')}</section>`;
}
function viewHome() {
  const v = $('#view'), n = scorables().length;
  if (!S.items.length) { v.innerHTML = `<div class="page"><h1>${BRAND}</h1>${importCard()}</div>`; bindFile('fbase', previewBase); return; }
  if (S.prefs.homeStyle === 'launcher') return viewLauncher();
  const first = M.once('home');
  const d = examDays(), plan = todayPlan(S.items, S.stats, d), bs = blockStats(), m = mastery();
  const need = Object.entries(bs).map(([b, o]) => ({ b, ...o, avg: o.seen ? o.sum / o.seen : null })).sort((a, b) => (a.avg ?? -1) - (b.avg ?? -1) || b.total - a.total);
  const dailyN = plan.due.length + plan.newQuota, done = S.todayDaily, total = done + dailyN;
  const sure = [...S.stats.values()].filter(s => s.lastConf === 'sure' && s.last < 1).length;
  const backupDue = S.attempts > 0 && (!S.lastBackup || Date.now() - S.lastBackup > 7 * 864e5);
  const nseg = Math.min(total, 40), fill = total ? Math.round(done / total * nseg) : 0;
  const days = lastDays(S.days, 7), st = streak(S.days), L = level();
  const dateLong = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const info = `${n} QCM notés, ${imgCount()} sur schéma exclus (images absentes de la base), ${S.items.filter(i => !Array.isArray(i.key)).length} sans corrigé.`;
  const streakRiskNow = Loot.streakRisk(S.days, dayKey(Date.now()));
  const pills = [backupDue ? `<a class="pill wa" href="#/settings/donnees">${ic('download', { size: 18 })}Pense à sauvegarder</a>` : '',
    sure ? `<a class="pill ko" href="#/errors">${ic('errors', { size: 18 })}${sure} erreur${plural(sure, '', 's')} « sûr de toi »</a>` : '',
    streakRiskNow ? `<a class="pill wa" href="#/train">${flame(18)}Série de ${streakRiskNow.n} jours en danger : 1 QCM suffit${freezeStock() ? ` (${freezeStock()} gel${plural(freezeStock(), '', 's')} en réserve)` : ''}</a>` : '',
    S.groupNotice && S.groupNotice.rescue ? `<a class="pill ko" href="#/admin">${ic('lock', { size: 18 })}Un code de récupération a été créé à ton nom : vérifie</a>` : '',
    S.groupNotice && (S.groupNotice.help || S.groupNotice.review) ? `<a class="pill" href="#/admin">${ic('shield', { size: 18 })}${S.groupNotice.help ? S.groupNotice.help + ' demande(s) d\'aide' : ''}${S.groupNotice.help && S.groupNotice.review ? ' · ' : ''}${S.groupNotice.review ? S.groupNotice.review + ' thème(s) à examiner' : ''}</a>` : '',
    Loot.unopened(S.chests).length ? `<a class="pill" href="#/rewards">${ic('gift', { size: 18 })}${Loot.unopened(S.chests).length} coffre${plural(Loot.unopened(S.chests).length, '', 's')} à ouvrir</a>` : ''].join('');
  v.innerHTML = `<div class="page wide fit home">
    <div class="fit-head"><div class="grow"><h1>Aujourd'hui</h1><p class="sub">${esc(dateLong.charAt(0).toUpperCase() + dateLong.slice(1))}, ${d > 0 ? `examen dans ${d} jour${plural(d, '', 's')}` : d === 0 ? "examen aujourd'hui" : 'examen terminé'}</p></div>
      <div class="pills">${pills}</div>${showcaseHTML()}<button type="button" class="pill hfocus" id="hfocus">${ic('clock', { size: 18 })}${Focus.running() ? 'Focus en cours' : 'Focus'}</button>
      <a class="lvcard spot" href="#/rewards" aria-label="Niveau ${L.n}, ${esc(L.title)}, ${L.xp} XP"><span class="lvn num">${L.n}</span><span class="lvtx"><b>${esc(L.title)}</b><span class="lvbar"><i style="--p:${L.p.toFixed(3)}"></i></span><small class="num">encore ${L.need} XP</small></span></a></div>
    <div class="fill homegrid">
      <section class="grp spot hero"><div class="ghead"><span>Séance du jour</span><span class="num">${done} faite${plural(done, '', 's')} aujourd'hui</span></div>
        <div class="sess"><div class="n19">${dailyN}<small>QCM</small></div>
          <div class="meta"><div><span class="dot" style="background:var(--wa)"></span>${plan.due.length} à revoir</div><div><span class="dot" style="background:var(--acc)"></span>${plan.newQuota} nouveau${plural(plan.newQuota, '', 'x')}</div></div>
          <div class="acts"><button class="btn pri brk ${first ? 'sheen' : ''}" id="daily" ${dailyN ? '' : 'disabled'}>Lancer la séance<kbd>↵</kbd></button>
            <span class="acts-2"><button class="btn brk" id="gtrain">Entraîner<kbd>T</kbd></button><button class="btn brk" id="gexam">Examen blanc<kbd>E</kbd></button></span></div></div>
        ${nseg ? `<div class="segs-wrap"><div class="segs" aria-hidden="true">${Array.from({ length: nseg }, (_, i) => `<b class="${i < fill ? 'on' : ''}"></b>`).join('')}</div></div>` : ''}</section>
      <section class="grp stats hstats"><div><label>Examen</label><b id="jn">${d >= 0 ? 'J-' + d : 'Terminé'}</b></div>
        <div><label>Série</label><b>${st}<small> j</small></b><div class="days" aria-label="7 derniers jours">${days.map(x => `<i class="${x ? 'on' : ''}"></i>`).join('')}</div></div>
        <div><label>Dernier blanc</label><b>${S.lastExam ? fmt(S.lastExam.score) : '—'}${S.lastExam ? `<small> / ${S.lastExam.max}</small>` : ''}</b></div></section>
      ${resumeCard()}
      <section class="grp hplan" id="hpipe" hidden></section><section class="grp hplan" id="hplan" hidden></section>
      <section class="grp hquests" id="hquests" hidden></section>
      <section class="grp hgroup" id="hgroup" hidden></section>
      <section class="grp hblocks"><div class="ghead"><span title="${esc(info)}">Blocs</span><span class="num" title="${esc(info)}">${n} QCM</span></div><div class="tbl scroll-in" role="group" aria-label="Progression par bloc">
        ${need.map((o, i) => { const pct = o.avg == null ? 0 : Math.round(o.avg * 100), c = o.avg == null ? '' : colorFor(o.avg), t = m.blk[o.b] && m.blk[o.b].tier;
          return `<a class="tr spot hb" href="#/train/pick" data-b="${esc(o.b)}"><span><i class="dot" style="background:${colVar(c)}"></i><b>${esc(S.blocks[o.b] || o.b)}</b>${medal(t, 18)}</span><span class="r">${o.seen}/${o.total}</span>
            <div class="pb" style="--c:${colVar(c)}" data-p="${pct / 100}"><i style="--i:${i};${first ? '' : `--p:${pct / 100}`}"></i></div><span class="r" style="color:${o.avg == null ? 'var(--mut)' : colVar(c)}">${o.avg == null ? '—' : pct + ' %'}</span></a>`; }).join('')}
      </div></section>
    </div></div>`;
  homeGroupCard($('#hgroup')); Pipe.homeCard($('#hpipe')).then(on => { if (!on) Plan.homeCard($('#hplan')); }); homeQuests($('#hquests')); Duel.homePill(v.querySelector('.pills')); homeExtras(v);
  Promise.all([Plan.current(), Pipe.focus()]).then(([pl, pf]) => { S.planToday = pf ? 'Ch' + pf : pl.todayChs.length ? 'Ch' + pl.todayChs.join(', Ch') : ''; Doudou.greet(); }).catch(() => {});
  const fb = $('#hfocus'); if (fb) fb.onclick = openFocus;
  v.querySelectorAll('.rsrow').forEach(b => b.onclick = () => (b.dataset.id === 'pending-exam' ? resumeExam() : resumeSession(b.dataset.id)));
  v.querySelectorAll('.rsinfo').forEach(b => b.onclick = async () => { const d = v.querySelector(`.rsdet[data-for="${CSS.escape(b.dataset.id)}"]`); if (!d) return; const open = d.hidden; d.hidden = !open; b.setAttribute('aria-expanded', String(open)); if (open) d.innerHTML = await sessionDetails(b.dataset.id); });
  v.querySelectorAll('.hb').forEach(a => a.onclick = () => { S.filters.blks = [a.dataset.b]; S.filters.chs = []; S.filters.tab = 'ch'; S.filters.q = ''; });
  $('#daily').onclick = () => startDaily(plan);
  $('#gtrain').onclick = () => go('train');
  $('#gexam').onclick = () => go('exam');
  if (first) {
    requestAnimationFrame(() => requestAnimationFrame(() => v.querySelectorAll('.pb').forEach(p => p.firstElementChild.style.setProperty('--p', p.dataset.p))));
    if (d >= 0) M.countTo($('#jn'), d, { fmtFn: x => 'J-' + Math.round(x) });
  }
}

/* ---------- ACCUEIL « LANCEUR » : grandes tuiles aux icônes animées ---------- */
async function viewLauncher() {
  const v = $('#view'), d = examDays(), plan = todayPlan(S.items, S.stats, d), dailyN = plan.due.length + plan.newQuota, L = level(), st = streak(S.days);
  const errs = [...S.stats.values()].filter(x => x.last < 1).length, prof = Profile.local();
  const dateLong = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const T = [
    ['daily', 'Séance du jour', 'exam', dailyN ? `${dailyN} QCM` : 'Fini !', 205, 'pulse'], ['train', 'Entraîner', 'train', '', 260, 'wobble'], ['tf', 'Vrai / Faux', 'cards', '20 cartes', 320, 'flip'],
    ['exam', 'Examen blanc', 'target', S.lastExam ? `${fmt(S.lastExam.score)} / ${S.lastExam.max}` : '45 min', 0, 'spin'], ['errors', 'Carnet', 'errors', errs ? `${errs} erreur${plural(errs, '', 's')}` : '', 15, 'bounce'],
    ['plan', 'Planning', 'calendar', '', 180, 'float'], ['quests', 'Quêtes', 'gift', '', 40, 'bounce'], ['boss', 'Boss', 'boss', '', 355, 'bounce'], ['doudou', Doudou.data().name || 'Doudou', 'heart', '', 340, 'beat'],
    ['group', 'Groupe', 'group', '', 150, 'float'], ['shop', 'Boutique', 'coin', `${Shop.wallet().balance} pièces`, 45, 'spin'], ['stats', 'Stats', 'stats', `Niv. ${L.n}`, 220, 'bars'],
    ['focus', 'Focus', 'clock', Focus.running() ? 'en cours' : '', 280, 'tick'], ['search', 'Recherche', 'search', '', 195, 'wobble'], ['settings', 'Réglages', 'settings', '', 230, 'spin'],
  ];
  v.innerHTML = `<div class="page wide launcher"><div class="lhead"><span class="lavatar">${Profile.avatarHTML(prof, 56)}</span><div class="grow"><h1>${esc(prof.name || "Aujourd'hui")}</h1><p class="sub">${esc(dateLong.charAt(0).toUpperCase() + dateLong.slice(1))} · ${d >= 0 ? `J-${d}` : 'examen terminé'} · ${st} j de suite</p></div>${levelChip(true)}</div>
    <div class="ltiles" id="ltiles">${T.map(([id, l, i, sub, hue, an], k) => `<button type="button" class="ltile brk" data-go="${id}" style="--h:${hue};--k:${k}"><span class="lic an-${an}">${ic(i, { size: 40, w: 1.8 })}</span><b>${esc(l)}</b>${sub ? `<small class="num">${esc(sub)}</small>` : ''}</button>`).join('')}</div>
    <p class="mut" style="margin-top:14px;font-size:15px">Envie de l'accueil classique ? Réglages → Apparence → Accueil.</p></div>`;
  const go2 = { daily: () => $('#ltiles [data-go="daily"]') && startDaily(plan), quests: () => go('rewards'), doudou: () => go('doudou'), shop: () => go('shop'), focus: openFocus };
  v.querySelectorAll('.ltile').forEach(b => b.onclick = () => { const id = b.dataset.go; if (id === 'daily' && !dailyN) return toast('Séance du jour terminée !'); (go2[id] || (() => go(id)))(); });
  // léger effet de profondeur qui suit le doigt ou la souris
  const grid = $('#ltiles');
  if (!M.reduced()) grid.onpointermove = e => { const r = grid.getBoundingClientRect(); grid.style.setProperty('--rx', ((e.clientY - r.top) / r.height - 0.5).toFixed(3)); grid.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5).toFixed(3)); };
  Doudou.greet();
}

/* ---------- SESSIONS ---------- */
// Séance du jour : les QCM réservés aux étapes à venir du pipeline (annales J+2, examens blancs J+7) ne sont pas montrés avant,
// pour que ces étapes mesurent vraiment la mémoire. Les nouveaux QCM viennent d'abord des chapitres du pipeline, puis du planning.
async function startDaily(plan) {
  let p = plan, prefer = null;
  try {
    const h = await Pipe.dailyHints(), pl = await Plan.current();
    ({ plan: p, prefer } = Pipe.dailyPool(plan, h, [...pl.todayChs, ...pl.days.flatMap(d => d.chs.map(c => c.n))]));
  } catch (e) { console.error(e); }
  startSession('daily', buildDaily(p, Math.random, prefer), 'home', 'Séance du jour');
}
function startSession(mode, list, tab, label = '', pipe = null) {
  if (!list.length) return toast('Aucun QCM à traiter.');
  S.session = { id: newId(), createdTs: Date.now(), mode, tab, label, list, i: 0, ans: list.map(() => ({ picked: [], conf: null, done: false, score: null })), startTs: Date.now(), pipe };
  go('q');
}
async function startExamSession(list, saved, sim = null) {
  // On ne garde que les QCM encore présents dans la base, et on construit list et ans à partir des MÊMES ids
  // (sinon les réponses se décalent d'une question quand un QCM a disparu).
  const ids = saved ? saved.ids.filter(id => S.byId.has(id)) : [];
  if (saved && !ids.length) { S.session = null; await closePending(); toast('Examen en cours introuvable dans la base : il a été abandonné.'); return go('exam'); }
  S.session = saved ? {
    mode: 'exam', tab: 'exam', list: ids.map(id => S.byId.get(id)), i: 0, race: saved.race || null, id: saved.sid || newId(), createdTs: saved.createdTs || saved.startTs,
    // Examen solo repris après une fermeture : le temps passé hors de l'app n'est pas décompté (ni dans le chrono, ni dans la durée affichée).
    // Une course, elle, suit l'horloge du serveur.
    startTs: saved.startTs + (saved.pausedAt && !saved.race ? Math.max(0, Date.now() - saved.pausedAt) : 0),
    endAt: saved.endAt + (saved.pausedAt && !saved.race ? Math.max(0, Date.now() - saved.pausedAt) : 0),
    ans: ids.map(id => ({ picked: (saved.picked && saved.picked[id]) || [], strike: ((saved.struck && saved.struck[id]) || []).slice(), conf: null, done: false, score: null })),
    sim: saved.sim || null, duel: saved.duel || null, label: saved.label || (saved.sim ? 'Simulation concours' : 'Examen blanc'),
  } : {
    mode: 'exam', tab: 'exam', list, i: 0, startTs: Date.now(), endAt: Date.now() + EXAM_MIN * 60000, id: newId(), createdTs: Date.now(), sim, label: sim ? 'Simulation concours' : 'Examen blanc',
    ans: list.map(() => ({ picked: [], conf: null, done: false, score: null })),
  };
  saveExam(); go('q');
}
// Range l'épreuve en cours avant d'en lancer une autre ; la rend quand celle-ci se termine (voir examguard.js).
async function parkPending() {
  if (!S.pending) return;
  S.parked = Guard.park(S.pending, S.parked); S.pending = null;
  await DB.transact([{ store: 'kv', put: S.parked, key: Guard.PARK_KEY }, { store: 'kv', del: 'examSession' }]);
}
async function closePending() {
  const r = Guard.unpark(S.parked);
  await DB.transact([{ store: 'kv', put: r.stack, key: Guard.PARK_KEY }, r.pending ? { store: 'kv', put: r.pending, key: 'examSession' } : { store: 'kv', del: 'examSession' }]);
  S.parked = r.stack; S.pending = r.pending; return r.pending;
}
const saveExam = () => {
  const s = S.session; if (!s || s.mode !== 'exam' || s.finishing) return;
  const picked = {}, struck = {}; s.list.forEach((it, k) => { picked[it.id] = s.ans[k].picked; if (s.ans[k].strike && s.ans[k].strike.length) struck[it.id] = s.ans[k].strike; });
  const rec = { ids: s.list.map(i => i.id), picked, struck, sim: s.sim || null, duel: s.duel || null, label: s.label || '', startTs: s.startTs, endAt: s.endAt, race: s.race || null, sid: s.id, createdTs: s.createdTs, pausedAt: s.pausedAt || null };
  S.pending = rec; // toujours à jour : « Reprendre » repart des dernières réponses, pas de celles du chargement de la page
  DB.kvSet('examSession', rec).catch(e => console.error(e));
};
const newId = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// Sauvegarde automatique de la session en cours (hors examen, qui a sa propre sauvegarde) : fermer la fenêtre = mise en pause.
function persistSession(final = false) {
  const s = S.session; if (!s || !s.id || s.mode === 'review' || (s.mode === 'exam' && !final) || (s.boss && !final)) return Promise.resolve(); // un combat de boss ne se reprend pas
  const touched = s.ans.some(a => a.done || a.picked.length);
  if (!touched) { if (S.sessions.some(x => x.id === s.id)) return dropSession(s.id); return Promise.resolve(); }
  const done = s.ans.filter(a => a.done), complete = final || done.length === s.list.length;
  const rec = { kind: 'session', id: s.id, mode: s.mode, tab: s.tab, race: !!s.race, ids: s.list.map(i => i.id), i: s.i, createdTs: s.createdTs || s.startTs, updatedTs: Date.now(),
    ans: s.ans.map(a => ({ p: a.picked.slice(), c: a.conf || null, d: a.done ? 1 : 0, s: a.score, f: a.fautes, ...(a.strike && a.strike.length ? { x: a.strike.slice() } : {}) })), answered: s.mode === 'exam' ? s.ans.filter(a => a.picked.length).length : done.length,
    status: complete ? 'done' : 'active', score: done.reduce((t, a) => t + (a.score || 0), 0), max: s.list.length };
  if (s.mins != null) rec.mins = s.mins;
  if (s.label) rec.label = s.label;
  if (s.pipe) rec.pipe = s.pipe; // étape du pipeline : le score sera enregistré même après une reprise
  if (s.sim) rec.sim = { noBack: !!s.sim.noBack, discreet: !!s.sim.discreet, leaves: s.sim.leaves || 0, t: s.sim.t || {} };
  const k = S.sessions.findIndex(x => x.id === s.id); if (k >= 0) S.sessions[k] = rec; else S.sessions.push(rec);
  return DB.sessPut(rec).catch(e => console.error(e));
}
async function dropSession(id) { S.sessions = S.sessions.filter(x => x.id !== id); try { await DB.sessDel(id); } catch (e) { console.error(e); } }

async function resumeSession(id) {
  const rec = S.sessions.find(x => x.id === id); if (!rec) return toast('Session introuvable.');
  const keep = rec.ids.map((qid, k) => [qid, k]).filter(([qid]) => S.byId.has(qid));
  if (!keep.length) { await dropSession(id); toast('Les QCM de cette session ne sont plus dans la base : elle a été supprimée.'); return go('stats/history'); }
  const list = keep.map(([qid]) => S.byId.get(qid));
  const ans = keep.map(([, k]) => { const a = rec.ans[k] || {}; return { picked: (a.p || []).slice(), conf: a.c || null, done: !!a.d, score: a.s == null ? null : a.s, fautes: a.f, strike: (a.x || []).slice() }; });
  let i = keep.findIndex(([, k]) => k === rec.i); if (i < 0) i = 0;
  if (ans[i].done) { const f = ans.findIndex(a => !a.done); if (f >= 0) i = f; }
  S.session = { id, createdTs: rec.createdTs, mode: rec.mode, tab: rec.tab || 'train', label: rec.label || '', list, i, ans, startTs: Date.now(), pipe: rec.pipe || null };
  if (ans.every(a => a.done)) { await persistSession(true); return go('result'); }
  go('q');
}
// Rouvre le bilan d'une session terminée.
function openSession(id) {
  const rec = S.sessions.find(x => x.id === id); if (!rec) return toast('Session introuvable.');
  const keep = rec.ids.map((qid, k) => [qid, k]).filter(([qid]) => S.byId.has(qid));
  if (!keep.length) return toast('Les QCM de cette session ne sont plus dans la base.');
  S.session = { id, mode: rec.mode, tab: 'stats', fromHistory: true, mins: rec.mins, sim: rec.sim || null, label: rec.label || '', list: keep.map(([qid]) => S.byId.get(qid)), i: 0, startTs: Date.now(),
    ans: keep.map(([, k]) => { const a = rec.ans[k] || {}; return { picked: (a.p || []).slice(), conf: a.c || null, done: !!a.d, score: a.s == null ? 0 : a.s, fautes: a.f || 0 }; }) };
  go('result');
}
const resumeExam = () => { if (S.pending) startExamSession(null, S.pending); };
// Supprime des sessions de l'historique. withAnswers : retire aussi leurs réponses de la progression (la répétition espacée est recalculée).
async function deleteSessions(ids, { withAnswers = false } = {}) {
  try {
    if (S.session && ids.includes('pending-exam') && S.session.mode === 'exam') S.session = null; // avant de rendre l'épreuve rangée
    for (const id of ids) { if (id === 'pending-exam') await closePending(); else await dropSession(id); }
    await Sync.tomb({ sessions: ids.filter(id => id !== 'pending-exam') });
    if (S.session && ids.includes(S.session.id)) S.session = null;
    if (withAnswers) {
      const set = new Set(ids);
      await Sync.tomb({ attempts: (await DB.getAll('attempts')).filter(a => a.sid && set.has(a.sid)).map(a => `${a.itemId}|${a.ts}`) });
      const n = await DB.deleteAttemptsWhere(a => a.sid && set.has(a.sid));
      const states = replayState(await DB.getAll('attempts'), S.settings.examDate, S.settings.retention);
      await DB.transact([{ store: 'state', clear: true }, ...states.map(st => ({ store: 'state', put: st }))]);
      await load(); updateFoot(); Cloud.afterLocalReset();
      toast(`${ids.length} session${plural(ids.length, '', 's')} supprimée${plural(ids.length, '', 's')}, ${n} réponse${plural(n, '', 's')} retirée${plural(n, '', 's')}`);
    } else toast(`${ids.length} session${plural(ids.length, '', 's')} supprimée${plural(ids.length, '', 's')}`);
  } catch (e) { console.error(e); toast('Suppression impossible.'); }
}

// Départ d'une course : même liste de QCM pour tous, horaires du serveur convertis à l'horloge de cet appareil.
async function startRace(race, offset) {
  if (S.pending && S.pending.race === race.id) return startExamSession(null, S.pending); // reprise de ma propre course
  const list = race.ids.map(id => S.byId.get(id));
  if (list.some(x => !x)) return toast('Il te manque des QCM de cette course : importe la même base que les autres.');
  await parkPending();
  S.session = { id: newId(), createdTs: Date.now(), mode: 'exam', tab: 'exam', list, i: 0, startTs: race.start_at - offset, endAt: race.end_at - offset, race: race.id,
    ans: list.map(() => ({ picked: [], conf: null, done: false, score: null })) };
  saveExam(); go('q');
}

const DROP = 'Abandonner et recommencer';
function viewExam() {
  const v = $('#view');
  if (!S.items.length) return go('home');
  const hasPending = S.pending && S.pending.endAt, tot = examTotal(S.examBlocks);
  v.innerHTML = `<div class="page fit"><h1>Examen blanc</h1><p class="sub num">${tot} QCM en ${EXAM_MIN} minutes, répartis par bloc comme au concours.</p>
    <section class="grp"><div class="pad2"><p class="mut">Pas de correction avant la fin. Barème : 0 faute = 1, 1 faute = 0,5, 2 fautes = 0,2, 3 fautes ou plus = 0.</p>
    <div style="margin-top:16px;display:grid;gap:12px">${hasPending ? `<button class="btn pri big block brk" id="resume">Reprendre l'examen en cours<kbd>↵</kbd></button><button class="btn big block" id="drop">${DROP}</button>`
      : `<button class="btn pri big block brk" id="start">Démarrer le chrono<kbd>↵</kbd></button>`}</div></div></section>
    ${hasPending ? '' : `<section class="grp"><div class="ghead"><span>${ic('target', { size: 18 })} Simulation concours</span><span>conditions réelles</span></div><div class="pad2">
      <p class="mut" style="margin-top:0">Grille de réponses façon feuille de concours, plein écran, sans Doudou, fond animé ni son. Les sorties de l'app sont comptées et le bilan donne le temps par question.</p>
      <div class="simopts"><span class="lb">Retour en arrière</span>${seg('simback', [['yes', 'Autorisé'], ['no', 'Interdit']], S.simPrefs?.noBack ? 'no' : 'yes', '', 'Retour en arrière')}
        <span class="lb">Chrono</span>${seg('simtm', [['show', 'Visible'], ['discreet', 'Discret']], S.simPrefs?.discreet ? 'discreet' : 'show', '', 'Chrono')}</div>
      <button class="btn big block brk" id="simstart" style="margin-top:14px">${ic('target', { size: 20 })}Lancer la simulation</button></div></section>`}
    ${S.lastExam ? `<p class="mut num" style="margin-top:16px">Dernier résultat : ${fmt(S.lastExam.score)} / ${S.lastExam.max} le ${new Date(S.lastExam.ts).toLocaleDateString('fr-FR')}.</p>` : ''}</div>`;
  const fresh = () => startExamSession(pickExam(S.items, S.stats, Math.random, S.examBlocks));
  if (hasPending) {
    $('#resume').onclick = () => startExamSession(null, S.pending);
    const drop = $('#drop'), n = Guard.answered(S.pending); let armed = 0;
    drop.onclick = async () => {
      if (!armed) { drop.textContent = n ? `Confirmer : perdre ${n} réponse${plural(n, '', 's')}` : 'Appuie encore pour confirmer'; drop.classList.add('ko'); armed = setTimeout(() => { armed = 0; if (drop.isConnected) { drop.textContent = DROP; drop.classList.remove('ko'); } }, 4000); return; }
      clearTimeout(armed); drop.disabled = true;
      S.session = null; // sinon la mise en arrière-plan réenregistrerait l'épreuve abandonnée par-dessus celle qui revient
      if (await closePending()) return viewExam(); // une épreuve rangée revient : on la propose au lieu d'en lancer une nouvelle
      fresh();
    };
  } else {
    $('#start').onclick = fresh;
    S.simPrefs ||= { noBack: false, discreet: false };
    bindSeg($('#simback'), x => { S.simPrefs.noBack = x === 'no'; }); bindSeg($('#simtm'), x => { S.simPrefs.discreet = x === 'discreet'; });
    $('#simstart').onclick = () => { try { if (document.fullscreenEnabled && !document.fullscreenElement && !matchMedia('(display-mode: standalone)').matches) document.documentElement.requestFullscreen().catch(() => {}); } catch (e) { /* plein écran indisponible */ }
      startExamSession(pickExam(S.items, S.stats, Math.random, S.examBlocks), null, { noBack: S.simPrefs.noBack, discreet: S.simPrefs.discreet, leaves: 0, t: {} }); };
  }
}

/* ---------- QUESTION ---------- */
const MODE_LABEL = { boss: 'Boss', daily: 'Séance du jour', train: 'Entraînement', errors: "Carnet d'erreurs", review: 'Révision', exam: 'Examen' };
const optHtml = (l, it, i) => `<div class="opt" role="checkbox" aria-checked="false" tabindex="0" data-l="${l}" style="--i:${i}"><span class="wash" aria-hidden="true"></span><span class="key" aria-hidden="true">${l}</span><div class="otx"><span class="t">${Study.words(it.p[l], l, Study.note(it.id).hl)}</span><span class="note"></span></div><span class="st" aria-hidden="true"></span></div>`;

function qBodyNode(i) {
  const s = S.session, it = s.list[i], a = s.ans[i], exam = s.mode === 'exam', t = it.tut;
  const el = document.createElement('div'); el.className = 'qbody';
  el.innerHTML = `<div class="tags"><span class="tag"><span class="dot" style="background:var(--acc)"></span>${esc(examName(it))}</span><span class="tag">Question ${esc(it.n)}</span>${t && t.name ? `<span class="tag">${esc(t.name)}</span>` : ''}</div>
    <div class="q" id="qtext">${Study.words(it.q, 'q', Study.note(it.id).hl)}</div><p class="hint">Coche toutes les réponses justes.</p>
    <div role="group" aria-labelledby="qtext" class="opts">${LETTERS.map((l, k) => optHtml(l, it, k)).join('')}</div>
    ${!exam && !a.done ? `<div class="conf"><span>Ta certitude</span>${seg('conf', [['doubt', 'Doute'], ['mid', 'Moyen'], ['sure', 'Sûr']], a.conf, (a.conf ? '' : 'none'), 'Certitude')}</div>` : ''}`;
  el.querySelectorAll('.opt').forEach(o => { if (a.picked.includes(o.dataset.l)) { o.classList.add('sel'); o.setAttribute('aria-checked', 'true'); } if ((a.strike || []).includes(o.dataset.l) && !(a.done && !exam)) o.classList.add('x'); });
  return el;
}

function viewQuestion() {
  const s = S.session, v = $('#view');
  if (!s || !s.list.length) { S.session = null; return go('home'); }
  if (s.mode === 'exam' && s.finishing) return go('result'); // retour arrière après la fin : l'examen n'est plus modifiable
  const exam = s.mode === 'exam';
  v.innerHTML = `<div class="qwrap"><div class="prog" id="prog" aria-hidden="true"><i></i></div><div class="crumb" id="crumb"></div>
    ${s.sim ? '<div class="sheet" id="sheet" hidden aria-label="Grille de réponses"></div>' : ''}
    ${exam && !s.sim ? `<div class="knav" id="knav" role="group" aria-label="Aller à la question">${s.list.map((_, k) => `<button type="button" class="kn" data-k="${k}" aria-label="Question ${k + 1}">${k + 1}</button>`).join('')}</div>` : ''}
    ${s.race ? '<div class="racebar" id="racebar" aria-label="Progression de la course"></div>' : ''}
    <div class="qgrid" id="qgrid"><div class="qmain" id="qmain"><div class="qhost" id="qhost"></div></div><aside class="panel in" id="panel" hidden aria-label="Correction"></aside></div>
    <div class="dock" id="dock"></div></div>`;
  Q.qhost = $('#qhost'); Q.asked = false; Q.busy = false; Q.revealing = false;
  const swallowed = Study.bindQuestion(Q.qhost, () => { const ss = S.session; return ss ? { a: ss.ans[ss.i], it: ss.list[ss.i], exam: ss.mode === 'exam', onChange: () => { saveExam(); persistSession(); } } : {}; });
  Study.bindPad(Q.qhost);
  Q.qhost.onclick = e => {
    const o = e.target.closest('.opt'); if (o) { if (swallowed()) return; toggle(o.dataset.l); o.focus({ preventScroll: true }); return; }
    const c = e.target.closest('#conf button'); if (c) setConf(c.dataset.v);
  };
  Q.qhost.onkeydown = e => { const o = e.target.closest && e.target.closest('.opt'); if (o && (e.key === ' ' || e.key === 'Spacebar')) { e.preventDefault(); toggle(o.dataset.l); } };
  $('#dock').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'nx') advance(); else if (b.id === 'prev') goTo(S.session.i - 1, -1); };
  $('#panel').onclick = e => {
    if (e.target.closest('#nx')) return advance();
    if (e.target.closest('#pmore')) { const p = $('#panel'), o = !p.classList.contains('open'); p.classList.toggle('open', o); e.target.closest('#pmore').setAttribute('aria-expanded', String(o)); fitQuestion(); }
  };
  const nav = $('#knav'); if (nav) nav.onclick = e => { const b = e.target.closest('.kn'); if (b) { const k = +b.dataset.k; if (k !== S.session.i) goTo(k, k > S.session.i ? 1 : -1); } };
  $('#crumb').onkeydown = e => { if (e.target.id === 'tm' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.target.click(); } };
  $('#crumb').onclick = e => { if (e.target.closest('#quit')) quit(); else if (e.target.closest('#t-sheet')) toggleSheet(); else if (e.target.closest('#tm') && S.session && S.session.sim) { S.session.sim.peek = Date.now() + 3000; tickTimer(); } else if (e.target.closest('#t-hl')) Study.setHl(!Study.hlOn()); else if (e.target.closest('#t-pad')) Study.togglePad(); };
  document.body.classList.toggle('sim', !!s.sim);
  if (s.sim) { FX.setSound(false); bindSheet(); }
  showQuestion(0, true);
  if (s.sim) renderSheet();
  if (exam) startTimer();
  if (s.race) mountRaceBar($('#racebar'), s.race);
}

function showQuestion(dir, first) {
  const s = S.session, a = s.ans[s.i];
  if (s.sim) { const now = Date.now(); if (s.sim.cur) s.sim.t[s.sim.cur] = (s.sim.t[s.sim.cur] || 0) + (now - (s.sim.enter || now)); s.sim.cur = s.list[s.i].id; s.sim.enter = now; }
  Study.padUnmount();
  if (first) Q.qhost.replaceChildren(qBodyNode(s.i)); else M.swap(Q.qhost, () => qBodyNode(s.i), dir);
  Study.padMount(Q.qhost, s.list[s.i]);
  endReveal(); updateChrome();
  const exam = s.mode === 'exam';
  if (a.done && !exam) reveal(false); else { hidePanel(); renderDock(); }
  fitQuestion();
  if (!first) say(`Question ${s.i + 1} sur ${s.list.length}`);
}
function updateChrome() {
  const s = S.session, exam = s.mode === 'exam', n = s.list.length;
  $('#prog').style.setProperty('--p', (s.i + 1) / n);
  $('#crumb').innerHTML = exam
    ? `<span class="grow num"><b>${s.i + 1} sur ${n}</b>${s.race ? ' · Course' : ''}</span><span class="timer" id="tm" role="timer" aria-live="off"${s.sim ? ' tabindex="0" title="Afficher le temps 3 secondes"' : ''}></span>${s.sim ? `<button type="button" class="qt brk" id="t-sheet" aria-pressed="${!$('#sheet')?.hidden}" title="Grille de réponses (G)">${ic('map', { size: 20 })}<span>Grille</span></button>` : ''}${s.sim ? '' : Reports.flagHTML(s.list[s.i])}${Study.toolsHTML()}<button type="button" class="quit brk" id="quit">${Q.asked ? 'Confirmer ?' : 'Terminer'}</button>`
    : `<span class="grow num">${esc(MODE_LABEL[s.mode] || '')} / <b>${s.i + 1} sur ${n}</b></span>${s.boss ? Loot.bossHUD(s.boss, s.i, n, ic) : ''}${Reports.flagHTML(s.list[s.i])}${Study.toolsHTML()}<button type="button" class="quit brk" id="quit">Quitter <kbd>Échap</kbd></button>`;
  if (exam) {
    document.querySelectorAll('#knav .kn').forEach((b, k) => { b.classList.toggle('cur', k === s.i); b.classList.toggle('done', s.ans[k].picked.length > 0); if (k === s.i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    const cur = $('#knav .cur'); if (cur && cur.scrollIntoView) cur.scrollIntoView({ inline: 'center', block: 'nearest' });
    tickTimer();
  }
}
function renderDock() {
  const s = S.session, a = s.ans[s.i], exam = s.mode === 'exam', d = $('#dock'), last = s.i === s.list.length - 1;
  d.hidden = a.done && !exam;
  d.innerHTML = exam
    ? `<button type="button" class="btn" id="prev" ${s.i === 0 || (s.sim && s.sim.noBack) ? 'disabled' : ''} ${s.sim && s.sim.noBack ? 'hidden' : ''} aria-label="Question précédente">${ic('back')}</button><button type="button" class="btn pri brk" id="nx">${last ? "Terminer l'examen" : 'Suivant'}<kbd>↵</kbd></button>`
    : `<div class="hint">${LETTERS.map(l => `<kbd>${l}</kbd>`).join('')}<span>pour cocher</span></div><button type="button" class="btn pri brk" id="nx">Valider<kbd>↵</kbd></button>`;
}
function hidePanel() { const p = $('#panel'); p.hidden = true; p.innerHTML = ''; $('#qgrid').classList.remove('rev'); }
function goTo(i, dir) {
  const s = S.session; if (!s || i < 0 || i >= s.list.length) return;
  if (s.sim && s.sim.noBack && i < s.i) return toast('Simulation : retour en arrière interdit.');
  s.i = i; showQuestion(dir); persistSession(); renderSheet();
}
// Grille de réponses (simulation concours) : une ligne par question, A à E, comme la feuille du concours.
function renderSheet() {
  const s = S.session, el = $('#sheet'); if (!s || !s.sim || !el || el.hidden) return;
  el.innerHTML = `<div class="sh-head"><b>Grille de réponses</b><button type="button" class="btn ico" id="shclose" aria-label="Fermer la grille">${ic('x', { size: 18 })}</button></div><div class="sh-rows">${s.list.map((it, k) => `<div class="sh-row ${k === s.i ? 'cur' : ''} ${s.sim.noBack && k < s.i ? 'lock' : ''}"><button type="button" class="sh-n num" data-go="${k}">${k + 1}</button>${LETTERS.map(l => `<button type="button" class="sh-c ${s.ans[k].picked.includes(l) ? 'on' : ''}" data-k="${k}" data-l="${l}" aria-label="Question ${k + 1}, ${l}" aria-pressed="${s.ans[k].picked.includes(l)}">${l}</button>`).join('')}</div>`).join('')}</div>`;
  const cur = el.querySelector('.sh-row.cur'); if (cur) cur.scrollIntoView({ block: 'nearest' });
}
function toggleSheet() { const el = $('#sheet'); if (!el) return; el.hidden = !el.hidden; const b = $('#t-sheet'); if (b) b.setAttribute('aria-pressed', String(!el.hidden)); renderSheet(); }
function bindSheet() {
  const el = $('#sheet'); if (!el) return;
  if (innerWidth >= 1100) el.hidden = false;
  el.onclick = e => {
    const s = S.session; if (!s) return;
    if (e.target.closest('#shclose')) return toggleSheet();
    const g = e.target.closest('[data-go]'); if (g) { const k = +g.dataset.go; if (k !== s.i) goTo(k, k > s.i ? 1 : -1); return; }
    const c = e.target.closest('.sh-c'); if (!c) return;
    const k = +c.dataset.k, l = c.dataset.l;
    if (s.sim.noBack && k < s.i) return toast('Simulation : retour en arrière interdit.');
    if (k === s.i) { toggle(l); renderSheet(); return; }
    const a = s.ans[k], j = a.picked.indexOf(l); if (j >= 0) a.picked.splice(j, 1); else a.picked.push(l); a.picked.sort(); saveExam(); renderSheet();
  };
}

function toggle(l) { toggleRaw(l); if (S.session && S.session.sim) renderSheet(); }
function toggleRaw(l) {
  const s = S.session; if (!s) return;
  const a = s.ans[s.i], exam = s.mode === 'exam';
  if (a.done && !exam) return;
  if ((a.strike || []).includes(l)) { Study.toggleStrike(a, l, Q.qhost); saveExam(); persistSession(); return; } // un toucher sur une proposition barrée la débarre
  const k = a.picked.indexOf(l); if (k >= 0) a.picked.splice(k, 1); else a.picked.push(l);
  a.picked.sort(); saveExam(); persistSession();
  if (s.race) Cloud.raceProgress(s.race, s.ans.filter(x => x.picked.length).length);
  const el = Q.qhost.querySelector(`.opt[data-l="${l}"]`);
  if (el) { const on = a.picked.includes(l); el.classList.toggle('sel', on); el.setAttribute('aria-checked', String(on)); el.classList.add('kp'); setTimeout(() => el.classList.remove('kp'), 110); }
  if (exam) { const b = document.querySelector(`#knav .kn[data-k="${s.i}"]`); if (b) b.classList.toggle('done', a.picked.length > 0); }
}
function setConf(c) {
  const s = S.session, a = s.ans[s.i]; if (!s || a.done || s.mode === 'exam') return;
  a.conf = a.conf === c ? null : c; persistSession();
  const sg = $('#conf'); if (!sg) return;
  const order = ['doubt', 'mid', 'sure'];
  sg.classList.toggle('none', !a.conf); if (a.conf) sg.style.setProperty('--k', order.indexOf(a.conf));
  sg.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === a.conf)));
}

function reveal(anim) {
  const s = S.session, it = s.list[s.i], a = s.ans[s.i], key = it.key || [];
  const body = Q.qhost.querySelector('.qbody'); if (!body) return;
  const doAnim = anim && !M.reduced();
  body.querySelectorAll('.opt').forEach(el => {
    const l = el.dataset.l, k = key.includes(l), p = a.picked.includes(l);
    const st = k && p ? 'ok' : k ? 'miss' : p ? 'ko' : 'neu';
    const j = it.just && it.just[l] && it.just[l].j;
    const label = { ok: 'Vrai, coché', miss: 'Vrai, oublié', ko: 'Faux, coché à tort', neu: 'Faux' }[st];
    el.classList.remove('sel', 'ok', 'ko', 'miss', 'neu', 'x'); el.classList.add(st); if (doAnim) el.classList.add('rv');
    el.setAttribute('aria-disabled', 'true'); el.setAttribute('aria-checked', String(p)); el.removeAttribute('tabindex');
    el.setAttribute('aria-label', `Proposition ${l} : ${label.toLowerCase()}`);
    el.querySelector('.st').innerHTML = st === 'ok' ? ic('check', { size: 26, draw: true }) : st === 'ko' ? ic('x', { size: 26, draw: true }) : '';
    const note = st === 'ko' ? 'Coché à tort' : st === 'miss' ? 'Oublié : cette proposition était vraie' : '';
    el.querySelector('.note').textContent = [note, j].filter(Boolean).join(' : ');
  });
  const conf = body.querySelector('.conf'); if (conf) conf.remove();
  renderPanel(anim);
  renderDock();
  fitQuestion();
  if (anim) reward(a, it);
  say(`Note ${fmt(a.score)} sur 1, ${a.fautes} faute${plural(a.fautes, '', 's')}`);
  if (doAnim) { Q.revealing = true; clearTimeout(Q.revealTimer); Q.revealTimer = setTimeout(endReveal, 640); }
}
// Récompense immédiate : éclats + son pour un sans-faute, « +XP » qui s'envole, vibration légère.
function reward(a, it = {}) {
  const sc = $('#score'), p = $('#panel');
  setTimeout(() => {
    if (!sc || !sc.isConnected) return;
    BG.event(a.score === 1 ? 'perfect' : a.score > 0 ? 'good' : 'bad'); Layers.event(a.score === 1 ? 'perfect' : a.score > 0 ? 'good' : 'bad'); Layers.signal({ streak: streak(S.days), mood: Doudou.moodNow() }); Doudou.onAnswer(a.score, { conf: a.conf, ch: it && it.tut && it.tut.ch, chName: it && it.tut && it.tut.ch ? ((S.chapters.find(c => c.n === it.tut.ch) || {}).name || '') : '' });
    if (a.score === 1) { FX.burstFrom(sc); if (!ComboUI.enabled() || !ComboUI.state().n) FX.chime('perfect'); FX.buzz(14); if (p) p.classList.add('win'); }
    else if (a.score > 0) FX.chime('partial');
    ComboUI.onAnswer(a.score, sc);
    if (a.xp) FX.floatText(sc, `+${a.xp} XP`, a.score === 1 ? 'ok' : '');
  }, M.reduced() ? 0 : 300);
}
// Ajuste la taille du texte pour que la question tienne dans l'écran (au plus 3 crans), sinon défilement interne.
function fitQuestion() {
  const main = $('#qmain'), host = Q.qhost; if (!main || !host) return;
  const node = host.firstElementChild; if (!node) return;
  host.dataset.fit = '0';
  for (let k = 1; k <= 3 && node.offsetHeight > main.clientHeight + 1; k++) host.dataset.fit = String(k);
}
let fitRaf = 0;
addEventListener('resize', () => { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(() => { if (document.body.dataset.route === 'q') fitQuestion(); }); });
function endReveal() {
  clearTimeout(Q.revealTimer);
  if (!Q.revealing) return;
  Q.revealing = false;
  if (Q.qhost) Q.qhost.querySelectorAll('.opt.rv').forEach(el => el.classList.remove('rv'));
}
function renderPanel(anim) {
  const s = S.session, it = s.list[s.i], a = s.ans[s.i], f = a.fautes, sc = a.score, flags = it.flags || [], t = it.tut, nt = S.notes.get(it.id), key = it.key || [];
  const wrong = LETTERS.filter(l => a.picked.includes(l) && !key.includes(l)), miss = LETTERS.filter(l => key.includes(l) && !a.picked.includes(l));
  const detail = !wrong.length && !miss.length ? 'Aucune faute' : [wrong.length ? `${wrong.join(', ')} cochée${plural(wrong.length, '', 's')} à tort` : '', miss.length ? `${miss.join(', ')} oubliée${plural(miss.length, '', 's')}` : ''].filter(Boolean).join(', ');
  const last = s.i === s.list.length - 1, label = s.mode === 'review' ? 'Retour' : last ? 'Voir le bilan' : 'Suivant';
  const al = m => `<div class="pr al"><label>Attention</label><span class="grow">${m}</span></div>`;
  const p = $('#panel');
  const L = level(), alerts = flags.length || it.ksrc === 'claude' || it.jsrc === 'claude';
  p.innerHTML = `${a.bossFx && s.boss ? bossFxHTML(a.bossFx, s.boss) : ''}<div class="pr pr-top"><label>Note</label><span class="scw"><span class="score" id="score">${fmt(sc)}</span><small class="mut">/ 1</small></span><span class="badge ${sc === 1 ? 'ok' : sc === 0 ? 'ko' : 'wa'}">${f} faute${plural(f, '', 's')}</span>
      <span class="grow"></span>${Reports.flagHTML(it)}${Learn.favHTML(it)}<button type="button" class="linkbtn pmore" id="pmore" aria-expanded="false" aria-controls="pdet">${alerts ? `<span class="dot" style="background:var(--wa)"></span>` : ''}Détails</button></div>
    ${s.mode !== 'exam' && sc < 1 ? Learn.twinsBar(it, s) : ''}
    <div class="pdet" id="pdet">
    ${a.xp != null && s.mode !== 'exam' ? `<div class="pr"><label>XP</label><span class="xpg num ${a.xp ? '' : 'mut'}">+${a.xp || 0}</span><span class="grow lvmini"><span class="num">Niv. ${L.n}</span><span class="lvbar"><i style="--p:${L.p.toFixed(3)}"></i></span></span></div>` : ''}
    <div class="pr"><label>Détail</label><span class="grow">${esc(detail)}</span></div>
    ${flags.includes('erratum') ? al('Erratum possible sur ce corrigé : vérifie dans le TutAnat.') : ''}
    ${flags.includes('question-sur-le-faux') ? al('Question posée sur le FAUX : les lettres attendues sont les propositions fausses.') : ''}
    ${flags.includes('blague') ? al('Une proposition est une plaisanterie du sujet.') : ''}
    ${it.note && !flags.length ? `<div class="pr"><label>Note</label><span class="grow mut">${esc(it.note)}</span></div>` : ''}
    ${it.jsrc === 'claude' ? al('Justifications rédigées par Claude d\'après le cours TutAnat : le corrigé du tutorat n\'en donnait pas ou était décalé.') : ''}
    ${it.ksrc === 'claude' ? al('Corrigé établi par Claude : à vérifier dans le TutAnat.') : ''}
    <div class="pr"><label>TutAnat</label><span class="grow">${esc(tutLabel(it))}<small style="display:block;font-size:16px">${esc(t ? tutConf(t.conf) : '')}${t && t.alt ? ' · autre possibilité : Ch' + esc([].concat(t.alt).join(', Ch')) : ''}</small></span></div>
    ${s.mode !== 'exam' && sc < 1 ? Learn.twinsHTML(it, s) : ''}
    ${Learn.notesHTML(it)}
    <div class="pr"><label for="notep">Ma page</label><input id="notep" class="note-page" type="text" inputmode="numeric" placeholder="ex. 512" aria-label="Ma page exacte dans le Tut" value="${esc(nt ? nt.page : '')}"><kbd>P</kbd></div></div>
    <div class="acts2"><span></span><button type="button" class="btn pri brk" id="nx">${label}<kbd>↵</kbd></button></div>`;
  p.className = 'panel in' + (anim && !M.reduced() ? '' : ' now'); p.hidden = false; $('#qgrid').classList.add('rev');
  const rer = () => { const open = p.classList.contains('open'); renderPanel(false); if (open) { p.classList.add('open'); const pm = $('#pmore'); if (pm) pm.setAttribute('aria-expanded', 'true'); } fitQuestion(); };
  Learn.bindNotes(p, it, rer);
  const fv = p.querySelector('#nfav'); if (fv) fv.onclick = async () => { const on = await Learn.toggleFav(it); fv.classList.toggle('on', on); fv.setAttribute('aria-pressed', String(on)); toast(on ? 'Ajouté aux favoris' : 'Retiré des favoris'); };
  const tw = p.querySelector('#twadd'); if (tw) tw.onclick = () => {
    const add = tw.dataset.ids.split(',').map(id => S.byId.get(id)).filter(x => x && !s.list.some(y => y.id === x.id));
    add.forEach(x => { s.list.push(x); s.ans.push({ picked: [], conf: null, done: false, score: null }); });
    persistSession(); tw.disabled = true; tw.textContent = `${add.length} ajouté${add.length > 1 ? 's' : ''} à la fin`; updateChrome(); toast(`${add.length} QCM jumeau${add.length > 1 ? 'x' : ''} ajouté${add.length > 1 ? 's' : ''} à la fin de la séance`);
  };
  const nl = p.querySelector('.note-page');
  nl.onchange = () => saveNote(it, nl.value); nl.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); nl.blur(); } };
  const sc_el = p.querySelector('#score');
  if (anim && !M.reduced()) { sc_el.textContent = ''; setTimeout(() => { if (sc_el.isConnected) M.roll(sc_el, fmt(sc)); }, 260); }
}
async function saveNote(it, page) { await Study.saveNote(it.id, { page: page.trim() }); toast('Page enregistrée'); }
async function record(it, a, mode, ms, persist = true) {
  const f = fautes(a.picked, it.key), sc = scoreFromFautes(f), now = Date.now();
  a.fautes = f; a.score = sc; a.done = true; a.xp = 0; a.lvUp = 0;
  if (!persist) return;
  const before = level().n;
  a.xp = xpFor(sc); S.xp += a.xp; if (sc === 1) S.perfect++;
  if (now >= S.week.start + 7 * 864e5) S.week = { start: mondayOf(now), n: 0 };
  S.week.n++;
  const after = level().n; if (after > before) a.lvUp = after;
  const prev = S.stats.get(it.id);
  const ns = nextState(prev && prev.s > 0 ? prev : undefined, sc, now, S.settings.examDate, { conf: a.conf, retention: S.settings.retention });
  const st = { id: it.id, box: ns.box, due: ns.due, s: ns.s, d: ns.d, reps: ns.reps, lapses: ns.lapses, n: (prev ? prev.n : 0) + 1, last: sc, lastTs: now, lastConf: a.conf || null };
  S.stats.set(it.id, st);
  await DB.put('attempts', { itemId: it.id, ts: now, mode, picked: a.picked.slice(), fautes: f, score: sc, conf: a.conf || null, ms, sid: S.session && S.session.id || null });
  await DB.put('state', st);
  S.attempts++; S.days.add(dayKey(now)); if (mode === 'daily') S.todayDaily++;
  S.best = Math.max(S.best, streak(S.days)); MASTERY = null;
  Cloud.noteAnswer();
}
async function advance() {
  const s = S.session; if (!s) return;
  if (Q.revealing) { endReveal(); return; } // ↵ pendant l'animation : on la termine aussitôt
  const it = s.list[s.i], a = s.ans[s.i];
  if (s.mode === 'exam') { if (s.i === s.list.length - 1) return finishExam(); return goTo(s.i + 1, 1); }
  if (!a.done) {
    if (Q.busy) return; Q.busy = true;
    try { await record(it, a, s.mode, Date.now() - s.startTs); } finally { Q.busy = false; }
    if (S.session !== s) return;
    if (s.boss) { const fx = Loot.bossApply(s.boss, a.score, it.id); a.bossFx = fx; if (fx.requeue) { s.list.push(it); s.ans.push({ picked: [], conf: null, done: false, score: null }); } updateChrome(); }
    persistSession(); reveal(true); updateFoot(); checkQuests(); updateAppBadge(); Sync.schedule(20000);
    if (a.lvUp) { setTimeout(() => celebrate(`Niveau ${a.lvUp} atteint`, levelFor(S.xp).title, 'level'), 700); const stg = Doudou.STAGES.some(st => st.lv === a.lvUp); setTimeout(() => { Doudou.refresh(); if (stg) Doudou.react('party'); Doudou.talk('answer', { levelUp: a.lvUp, stageUp: stg }, true); }, 1400); }
    setTimeout(checkBadges, a.lvUp ? 900 : 700);
    return;
  }
  if (s.mode === 'review') { S.session = s.back === 'result' ? s.parent : null; return go(s.back); }
  if (s.boss && (s.boss.over || s.i === s.list.length - 1)) { await settleBoss(s); await persistSession(true); return go('result'); }
  if (s.i === s.list.length - 1) { await persistSession(true); return go('result'); }
  s.startTs = Date.now(); goTo(s.i + 1, 1);
}
function quit() {
  const s = S.session; if (!s) return go('home');
  if (s.mode === 'exam') { if (!Q.asked) { Q.asked = true; const q = $('#quit'); if (q) q.textContent = 'Confirmer ?'; setTimeout(() => { if (S.session !== s || !Q.asked) return; Q.asked = false; const b = $('#quit'); if (b) b.textContent = 'Terminer'; }, 4000); return; } return finishExam(); }
  if (s.mode === 'review') { S.session = s.back === 'result' ? s.parent : null; return go(s.back); }
  if (s.boss) { if (!s.quitAsked) { s.quitAsked = true; toast('Appuie encore pour abandonner le combat.'); setTimeout(() => { if (S.session === s) s.quitAsked = false; }, 3000); return; } S.session = null; return go('boss'); }
  persistSession();
  if (s.ans.some(a => a.done || a.picked.length) && !s.ans.every(a => a.done)) toast('Session en pause : reprends-la depuis l\'accueil.');
  S.session = null; go(s.tab);
}
function tickTimer() {
  const s = S.session, el = $('#tm'); if (!s || s.mode !== 'exam' || !el) return;
  const left = Math.max(0, s.endAt - Date.now()), m = Math.floor(left / 60000), sec = Math.floor(left % 60000 / 1000);
  const txt = `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  // chrono discret : affiché les 10 premières secondes de chaque tranche de 5 minutes, sur demande (toucher), et en permanence les 5 dernières minutes
  if (s.sim && s.sim.discreet && left >= 5 * 60000 && !((EXAM_MIN * 60000 - left) % 300000 < 10000) && !(s.sim.peek > Date.now())) { el.textContent = '··:··'; el.title = 'Toucher pour voir le temps'; }
  else el.textContent = txt;
  el.classList.toggle('low', left < 5 * 60000 && left >= 60000); el.classList.toggle('crit', left < 60000);
  if (left < 5 * 60000 && !s.said5) { s.said5 = true; say('Il reste 5 minutes.'); }
  if (left < 60000 && !s.said1) { s.said1 = true; say('Il reste 1 minute.'); }
  if (left <= 0) { clearInterval(timerId); finishExam(); }
}
function startTimer() { clearInterval(timerId); tickTimer(); timerId = setInterval(tickTimer, 500); }
async function finishExam() {
  const s = S.session; if (!s || s.finishing) return; s.finishing = true; clearInterval(timerId);
  if (s.sim) { const now = Date.now(); if (s.sim.cur) s.sim.t[s.sim.cur] = (s.sim.t[s.sim.cur] || 0) + (now - (s.sim.enter || now)); s.sim.cur = null; FX.setSound(S.prefs.sound !== 'off'); try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) { /* ignoré */ } }
  // Une question laissée sans aucune case cochée compte dans la note, mais n'entre pas dans la progression ni le carnet d'erreurs.
  for (let k = 0; k < s.list.length; k++) await record(s.list[k], s.ans[k], 'exam', null, s.ans[k].picked.length > 0);
  const score = s.ans.reduce((x, a) => x + a.score, 0), lv = s.ans.reduce((x, a) => Math.max(x, a.lvUp || 0), 0);
  S.lastExam = { score, max: s.list.length, ts: Date.now(), mins: Math.round(Math.max(0, Math.min(Date.now(), s.endAt) - s.startTs) / 60000) };
  await DB.kvSet('lastExam', S.lastExam);
  s.mins = S.lastExam.mins; await persistSession(true);
  const back = await closePending();
  if (back) setTimeout(() => toast('Ton épreuve mise en pause t\'attend dans Examen.'), 3000);
  if (s.duel) Duel.finish(s.duel, score, Math.round(Math.max(0, Math.min(Date.now(), s.endAt) - s.startTs))).then(ok => toast(ok ? 'Score du duel envoyé' : 'Score du duel gardé : il partira au retour du réseau.'));
  if (s.race) Cloud.raceFinish({ race: s.race, score, answered: s.ans.filter(a => a.picked.length).length, elapsed: Math.round(Math.max(0, Math.min(Date.now(), s.endAt) - s.startTs)) }); // sans attendre : mis de côté, envoyé dès que possible
  updateFoot(); go('result'); checkQuests(); updateAppBadge();
  if (lv) setTimeout(() => celebrate(`Niveau ${lv} atteint`, levelFor(S.xp).title, 'level'), 900);
  setTimeout(checkBadges, 1200);
}

/* ---------- CERVEAU DE DOUDOU : contexte, faits, actions ---------- */
// Situation du moment, donnée au cerveau de Doudou à chaque décision (rapide : rien n'est lu dans la base ici).
function brainCtx() {
  const sc = scorables(), seen = sc.reduce((t, it) => t + (S.stats.has(it.id) ? 1 : 0), 0), now = new Date();
  return { streak: streak(S.days), best: bestNow(), due: S.items.length ? dueCount() : 0, daysLeft: examDays(), plan: S.planToday || '', coverage: sc.length ? seen / sc.length : null,
    risk: !!Loot.streakRisk(S.days, dayKey(Date.now())), freeze: S.items.length ? freezeStock() : 0, chests: Loot.unopened(S.chests).length, bossName: S.bossReady || '',
    bossWins: Loot.bossRecords(S.chests).length, questsLeft: S.questsLeft || 0, weekday: now.getDay(), hour: now.getHours(), path: Doudou.data().path || null };
}
// Faits du cerveau : recalculés au chargement, après chaque séance et au retour dans l'app (au plus toutes les 5 minutes).
let brainAt = 0;
async function refreshBrain(force = false) {
  if (!S.items.length || (!force && Date.now() - brainAt < 5 * 60e3)) return; brainAt = Date.now();
  try {
    const [attempts, tfs, cfg] = [await DB.getAll('attempts'), await DB.getAll('tf'), (await DB.kvGet('plan')) || {}], rest = new Set(cfg.rest || []), restDays = [];
    for (let k = 1; k <= 60; k++) { const t = Date.now() - k * Brain.DAY; if (rest.has(new Date(t).getDay())) restDays.push(dayKey(t)); }
    const m = mastery().ch, cnt = new Map(); for (const it of S.items) if (scorable(it) && it.tut && it.tut.ch) cnt.set(it.tut.ch, (cnt.get(it.tut.ch) || 0) + 1);
    const ready = S.chapters.find(c => (cnt.get(c.n) || 0) >= Loot.BOSS.n && !Loot.bossWins(S.chests, c.n) && m[c.n] && (m[c.n].tier || (m[c.n].total && m[c.n].seen / m[c.n].total >= 0.5)));
    S.bossReady = ready ? (ready.name || 'chapitre ' + ready.n) : '';
    try { const q = await questsState(); S.questsLeft = q.g.daily.filter(x => !q.done.has(x.id)).length; } catch (e) { S.questsLeft = 0; }
    Doudou.setFacts(Brain.facts({ attempts, byId: S.byId, chapters: S.chapters, tfs, sessions: S.sessions, restDays, now: Date.now() }));
  } catch (e) { console.error(e); }
}
// Action proposée dans une bulle de Doudou (un toucher la lance).
function doudouAction(act) {
  const daily = () => { go('home'); setTimeout(() => { const b = $('#daily') || $('#ltiles [data-go="daily"]'); if (b && !b.disabled) b.click(); else toast('Séance du jour terminée : bravo !'); }, 80); };
  switch (act.do) {
    case 'daily': return daily();
    case 'weak': { const list = S.items.filter(it => scorable(it) && it.tut && it.tut.ch === act.ch).sort((x, y) => ((S.stats.get(x.id) || { last: 0.5 }).last) - ((S.stats.get(y.id) || { last: 0.5 }).last)).slice(0, 10);
      return list.length ? startSession('train', list, 'train', `Avec ${Doudou.data().name || 'Doudou'} : chapitre ${act.ch}`) : go('train'); }
    case 'errors': S.sureOnly = true; S.errTab = 'err'; return go('errors');
    case 'focus': return openFocus();
    case 'plan': case 'pipe': case 'rewards': case 'boss': case 'tf': case 'train': case 'exam': case 'stats': return go(act.do);
    default: return go('home');
  }
}

/* ---------- COFFRES, GELS DE SÉRIE, BOSS ---------- */
const bestNow = () => Math.max(S.best || 0, streak(S.days));
const unlimited = () => Shop.adminLevel() === 2; // ADMIN200 : limites de quantité levées sur cet appareil
const freezeStock = () => Loot.freezeInventory({ chests: S.chests, best: bestNow(), bought: Shop.freezesBought() });
async function saveChests(recs) { S.chests = Loot.mergeChests(S.chests, recs); await DB.kvSet('chests', S.chests); Sync.schedule(8000); }
// Un gel se consomme tout seul quand 1 ou 2 jours ont été manqués après une série d'au moins 3 jours ; sinon la série se casse comme avant.
async function applyFreezes() {
  if (!S.items.length) return;
  const plan = Loot.planFreeze({ days: S.days, inventory: freezeStock(), today: dayKey(Date.now()) }); if (!plan) return;
  await saveChests(plan.use.map(d => ({ id: 'u:' + d, k: 'u', ts: Date.now(), d }))); plan.use.forEach(d => S.days.add(d)); updateFoot();
  toast(`Gel de série utilisé : ta série de ${plan.saved} jours continue.`);
  setTimeout(() => { Doudou.react('party'); Doudou.say(`Ouf ! ${plan.saved} jours de suite, on ne lâche pas.`); }, 1200);
}
const accName = id => (Themes.byId(id) || {}).name || 'Accessoire';
const lootLine = g => (g ? [g.coins ? `${g.coins} pièces` : '', g.freeze ? '1 gel de série' : '', g.item ? 'accessoire : ' + accName(g.item) : ''].filter(Boolean).join(' · ') : '');
function chestCardHTML(c) {
  const open = !!c.open;
  return `<div class="chestcard ${c.tier} ${open ? 'done' : ''}">${Loot.chestSVG(c.tier, 84, open)}<div class="grow"><b>${Loot.TIER_NAME[c.tier]}</b>
    <p class="mut" style="margin:2px 0 0">${open ? esc(lootLine(c.got)) : c.src === 'boss' ? 'Récompense du boss : touche pour l\'ouvrir.' : 'Gagné en révisant : touche pour l\'ouvrir.'}</p></div>
    ${open ? '' : `<button type="button" class="btn pri big brk" data-open="${esc(c.id)}">Ouvrir</button>`}</div>`;
}
async function openChest(id) {
  const c = S.chests.find(x => x.id === id); if (!c || c.open) return null;
  const owned = new Set(Themes.ACCESSORIES.filter(x => Shop.ownsItem(x.id)).map(x => x.id)), got = Loot.openLoot(c, owned);
  if (got.item && !(await Shop.grantItem(got.item))) { got.coins += 50; got.item = null; } // objet impossible à donner : des pièces à la place
  await saveChests([{ ...c, open: Date.now(), got }]); updateFoot(); checkBadges();
  showChestOpening(c, got); return got;
}
function showChestOpening(c, got) {
  const old = document.getElementById('chestov'); if (old) old.remove();
  const el = document.createElement('div'); el.id = 'chestov'; el.className = 'chestov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Ouverture du coffre');
  const rows = [got.coins ? ['coin', `<b class="num" id="cl-c">0</b> pièces`] : null, got.freeze ? ['snow', '<b>1 gel de série</b> pour protéger ta série'] : null, got.item ? ['heart', `Accessoire : <b>${esc(accName(got.item))}</b>`] : null].filter(Boolean);
  el.innerHTML = `<div class="cov-card ${c.tier}"><div class="cov-chest shake" id="cov-chest">${Loot.chestSVG(c.tier, 150, false)}</div><h2>${Loot.TIER_NAME[c.tier]}</h2><div class="cov-loot" id="cov-loot" aria-live="polite"></div><button type="button" class="btn pri big" id="cov-ok" hidden>Super !</button></div>`;
  document.body.appendChild(el);
  const reduced = M.reduced(), step = (fn, ms) => setTimeout(fn, reduced ? 0 : ms), close = () => { el.remove(); document.removeEventListener('keydown', onKey, true); mountChest(); if (currentRoute() === 'rewards') viewSection('rewards'); };
  const onKey = e => { if (e.key === 'Escape' || e.key === 'Enter') { e.stopPropagation(); e.preventDefault(); close(); } }; document.addEventListener('keydown', onKey, true);
  step(() => { const cc = $('#cov-chest'); if (!cc) return; cc.classList.remove('shake'); cc.innerHTML = Loot.chestSVG(c.tier, 150, true); FX.burstFrom(cc, { n: c.tier === 'gold' ? 60 : 36, colors: c.tier === 'gold' ? ['#F2C94C', '#FFE9A0', '#fff'] : null }); FX.chime(c.tier === 'bronze' ? 'good' : 'perfect'); FX.buzz(20); Doudou.react('party'); }, 700);
  rows.forEach(([icon, html], i) => step(() => { const l = $('#cov-loot'); if (!l) return; l.insertAdjacentHTML('beforeend', `<div class="cov-row"><span class="cov-ic">${ic(icon, { size: 26 })}</span><span>${html}</span></div>`); if (i === 0 && got.coins) M.countTo($('#cl-c'), got.coins, { ms: reduced ? 0 : 800 }); }, 1100 + i * 480));
  step(() => { const b = $('#cov-ok'); if (b) { b.hidden = false; b.focus(); b.onclick = close; } }, 1100 + rows.length * 480 + 200);
  if (!rows.length) step(() => { const l = $('#cov-loot'); if (l) l.innerHTML = '<p class="mut">Le coffre était vide… ça n\'arrive presque jamais !</p>'; }, 1100);
}
// Carte du coffre dans le bilan : le coffre de cette séance (créé une seule fois, même si le bilan est redessiné), ou la raison de son absence.
async function createChest(s) {
  const done = s.ans.filter(a => a.done), n = done.length, win = s.boss && s.boss.over === 'win', quality = n ? done.reduce((t, a) => t + a.score, 0) / n : 0;
  const c = Loot.planChest({ sid: s.id, quality, n: win || unlimited() ? Math.max(n, Loot.CHEST_MIN) : n, history: S.chests, now: Date.now(), src: win ? 'boss' : 'session', minTier: win ? (s.boss.first ? 'gold' : 'silver') : 'bronze', bypassCap: !!win || unlimited() });
  if (c) await saveChests([c]); else if (n >= Loot.CHEST_MIN) s.chestCapped = true;
}
async function mountChest() {
  const s = S.session; if (!s || document.body.dataset.route !== 'result') return;
  if (!s.chestP && !s.fromHistory && s.mode !== 'review' && !S.chests.some(x => x.id === 'c:' + s.id)) s.chestP = createChest(s);
  if (s.chestP) await s.chestP;
  const host = $('#chesthost'); if (!host || S.session !== s || document.body.dataset.route !== 'result') return; // le bilan a pu être redessiné pendant l'attente
  const c = S.chests.find(x => x.id === 'c:' + s.id);
  if (!c) { host.innerHTML = s.chestCapped ? `<p class="mut chestnote">Tu as déjà reçu ${Loot.DAILY_CAP} coffres aujourd'hui : reviens demain.</p>` : ''; return; }
  host.innerHTML = `<section class="grp">${chestCardHTML(c)}</section>`;
  const b = host.querySelector('[data-open]'); if (b) b.onclick = () => { b.disabled = true; openChest(c.id); };
}
// Section « Coffres et gels » + accès aux boss, ajoutée à l'écran Récompenses.
function renderLootSection(box) {
  const open = Loot.unopened(S.chests), stock = freezeStock(), bal = Shop.wallet().balance, ch = Loot.chests(S.chests), risk = Loot.streakRisk(S.days, dayKey(Date.now()));
  const sec = document.createElement('div'); sec.id = 'lootsec';
  sec.innerHTML = `<div class="sech"><h2>Coffres et gels</h2><span class="mut num">${ch.filter(x => x.open).length} ouvert${plural(ch.filter(x => x.open).length, '', 's')}</span></div>
    <section class="grp"><div class="pad2">${open.length ? open.map(chestCardHTML).join('') : `<p class="mut" style="margin:0">Aucun coffre à ouvrir. Il en tombe un après une séance d'au moins ${Loot.CHEST_MIN} QCM (${Loot.DAILY_CAP} par jour au plus), et un or à ta première victoire contre chaque boss.</p>`}</div></section>
    <section class="grp"><div class="pad2 freezerow"><span class="fzic">${ic('snow', { size: 30 })}</span><div class="grow"><b class="num">${stock} gel${plural(stock, '', 's')} de série</b>
      <p class="mut" style="margin:2px 0 0">${risk ? `<b style="color:var(--wa)">Ta série de ${risk.n} jours se joue ce soir : 1 QCM suffit.</b> ` : ''}Un gel se consomme tout seul si tu manques 1 ou 2 jours : ta série continue. Offerts à 7, 14, 30, 60 et 100 jours de série, ou dans les coffres.</p></div>
      <button type="button" class="btn brk" id="buyfz" ${(stock >= Loot.FREEZE_MAX_STOCK && !unlimited()) || (bal < Loot.FREEZE_PRICE && !unlimited()) ? 'disabled' : ''}>${stock >= Loot.FREEZE_MAX_STOCK ? 'Réserve pleine' : `Acheter · ${Loot.FREEZE_PRICE} ${ic('coin', { size: 16 })}`}</button></div></section>
    <div class="sech"><h2>Boss de chapitre</h2><span class="mut num">${Loot.bossRecords(S.chests).length} vaincu${plural(Loot.bossRecords(S.chests).length, '', 's')}</span></div>
    <section class="grp"><div class="pad2"><p class="mut" style="margin-top:0">Dix QCM du plus simple au plus redoutable, trois cœurs, sept points de vie à retirer au boss.</p><button type="button" class="btn pri big brk" id="goboss">${ic('boss', { size: 20 })}Affronter un boss</button></div></section>`;
  const first = box.firstElementChild; if (first) first.after(sec); else box.appendChild(sec);
  sec.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { b.disabled = true; openChest(b.dataset.open); });
  const bf = sec.querySelector('#buyfz'); if (bf) bf.onclick = async () => { if (freezeStock() >= Loot.FREEZE_MAX_STOCK && !unlimited()) return toast('Réserve pleine : 3 gels au plus. Pourquoi ? Guide → Qu\'est-ce que la série.'); if (await Shop.buyFreeze()) { toast('Gel de série acheté'); updateFoot(); viewSection('rewards'); } };
  sec.querySelector('#goboss').onclick = () => go('boss');
}
function startBoss(ch) {
  const list = Loot.pickBoss(S.items.filter(it => scorable(it) && it.tut && it.tut.ch === ch), S.stats);
  if (!list.length) return toast('Ce chapitre a moins de 10 QCM notés.');
  S.session = { id: newId(), createdTs: Date.now(), mode: 'boss', tab: 'train', label: `Boss : chapitre ${ch}`, list, i: 0, ans: list.map(() => ({ picked: [], conf: null, done: false, score: null })), startTs: Date.now(), boss: Loot.bossInit(ch) };
  go('q');
}
async function settleBoss(s) {
  const b = s.boss; if (b.settled) return; b.settled = true; Loot.bossExhausted(b);
  if (b.over === 'win') {
    b.first = Loot.bossWins(S.chests, b.ch) === 0;
    await saveChests([Loot.recordBossWin(S.chests, b.ch, b.hearts).find(x => x.id === 'b:' + b.ch)]);
    FX.chime('perfect'); setTimeout(() => Doudou.react('party'), 600);
  }
}
const bossFxHTML = (fx, b) => {
  const t = { hit: ['bolt', 'Touché ! −1 point de vie au boss'], graze: ['bolt', 'Effleuré : −½ point de vie'], miss: ['heart', `Le boss riposte : −1 cœur${fx.requeue ? ', et cette question reviendra' : ''}`] }[fx.kind];
  const end = b.over === 'win' ? '<b> · Boss vaincu !</b>' : b.over === 'lose' ? '<b> · Défaite…</b>' : '';
  return t ? `<div class="pr bossfx ${fx.kind}">${ic(t[0], { size: 18 })}<span class="grow">${t[1]}${end}</span></div>` : '';
};
function bossBanner(s) {
  const b = s.boss, win = b.over === 'win', n = s.ans.filter(a => a.done).length;
  return `<section class="grp bossres ${win ? 'win' : 'lose'}"><div class="pad2 row" style="gap:14px"><span class="bossic">${ic('boss', { size: 44 })}</span><div class="grow"><b style="font-size:22px">${win ? (b.first ? 'Boss vaincu pour la première fois !' : 'Boss vaincu !') : 'Le boss tient bon…'}</b>
    <p class="mut" style="margin:4px 0 0">Chapitre ${b.ch} · ${b.hpMax - b.hp >= 1 ? Math.round((b.hpMax - b.hp) * 2) / 2 : b.hpMax - b.hp} / ${b.hpMax} PV retirés · ${b.hearts} cœur${plural(b.hearts, '', 's')} restant${plural(b.hearts, '', 's')} · ${n} réponse${plural(n, '', 's')}${win ? '' : ' · retente quand tu veux'}</p></div></div></section>`;
}
function viewBoss() {
  const v = $('#view'); if (!S.items.length) return go('home');
  const cnt = new Map(); for (const it of S.items) if (scorable(it) && it.tut && it.tut.ch) cnt.set(it.tut.ch, (cnt.get(it.tut.ch) || 0) + 1);
  const m = mastery().ch, rows = S.chapters.filter(c => (cnt.get(c.n) || 0) >= Loot.BOSS.n).map(c => ({ c, tot: cnt.get(c.n), mm: m[c.n] || {}, wins: Loot.bossWins(S.chests, c.n), rec: S.chests.find(x => x.id === 'b:' + c.n) }));
  v.innerHTML = `<div class="page wide"><h1>Boss de chapitre</h1>
    <p class="sub">10 QCM, du plus simple au plus redoutable. Le boss a 7 points de vie : un QCM parfait en retire 1, un QCM presque juste ½. Un QCM raté te coûte un cœur (tu en as 3) et revient une fois. Vaincs-le pour gagner un coffre : un coffre or la première fois.</p>
    ${rows.length ? `<div class="bosses">${rows.map(({ c, tot, mm, wins, rec }) => { const seen = mm.total ? Math.round(100 * mm.seen / mm.total) : 0, ready = !!mm.tier || seen >= 50;
      return `<article class="bosscard ${wins ? 'won' : ''}"><span class="bossic">${ic('boss', { size: 38 })}</span><div class="grow"><b>Ch. ${esc(c.n)} · ${esc(c.name || '')}</b>
        <p class="mut" style="margin:2px 0 0">${wins ? `Vaincu ${wins} fois · meilleur : ${rec && rec.h ? rec.h : '?'} cœur${plural(rec && rec.h, '', 's')} restant${plural(rec && rec.h, '', 's')}` : ready ? 'Prêt à être affronté' : `Entraîne-toi d'abord (${seen} % vus)`}${mm.tier ? ' · ' + medal(mm.tier, 16) : ''}</p></div>
        <button type="button" class="btn ${wins || !ready ? '' : 'pri'} brk" data-boss="${esc(c.n)}">${wins ? 'Revanche' : 'Affronter'}</button></article>`; }).join('')}</div>`
      : `<section class="grp"><div class="pad2"><p class="mut">Aucun chapitre n'a encore ${Loot.BOSS.n} QCM notés : il faut une base de QCM classée par chapitre du TutAnat.</p></div></section>`}</div>`;
  v.querySelectorAll('[data-boss]').forEach(b => b.onclick = () => startBoss(+b.dataset.boss));
}

/* ---------- BILAN ---------- */
function viewResult() {
  let s = S.session; const v = $('#view');
  if (s && s.mode === 'review') s = S.session = s.back === 'result' ? s.parent : null; // retour arrière depuis une relecture : on retrouve le vrai bilan
  if (!s) return go('home');
  const done = s.ans.map((a, k) => ({ a, it: s.list[k], k })).filter(x => x.a.done);
  const sum = done.reduce((t, x) => t + x.a.score, 0);
  const perfect = done.filter(x => x.a.score === 1).length, chain = s.mode === 'exam' ? 0 : longestRun(done.map(x => x.a.score));
  const xp = done.reduce((t, x) => t + (x.a.xp != null ? x.a.xp : xpFor(x.a.score)), 0);
  const byB = {};
  done.forEach(x => { const o = (byB[x.it.blk] ||= { sum: 0, n: 0 }); o.sum += x.a.score; o.n++; });
  const wrong = done.filter(x => x.a.score < 1);
  const mins = s.mode === 'exam' && (s.mins != null || S.lastExam) ? (s.mins != null ? s.mins : S.lastExam.mins) : null;
  v.innerHTML = `<div class="page wide fit"><div class="fit-head"><h1>${s.mode === 'exam' ? "Résultat de l'examen" : 'Bilan'}</h1></div>
    <div class="fill resgrid"><div class="hcol">
      <section class="grp"><div class="pad2 res-top"><div class="bigscore"><span id="tot">${fmt(sum)}</span><small> / ${done.length}</small></div>
        <div class="res-meta"><p class="num"><b>${perfect}</b> parfait${plural(perfect, '', 's')} · <b>${wrong.length}</b> à revoir${chain >= 3 ? ` · chaîne <b>×${chain}</b>${chain >= ComboUI.state().best && chain >= 5 ? ' (record)' : ''}` : ''}${mins != null ? ` · ${mins} min` : ''}</p>
        ${s.fromHistory ? '' : `<p class="xpline"><span class="xpg num" id="xpg">+${xp} XP</span>${levelChip(true)}</p>`}</div></div></section>
      ${s.boss ? bossBanner(s) : ''}<div id="chesthost"></div>
      ${s.race ? '<section class="grp" id="racerank"><div class="ghead"><span>Course</span></div></section>' : ''}
      ${s.sim ? simBlock(s) : ''}
      <section class="grp"><div class="ghead"><span>Par bloc</span></div><div class="gauges">${Object.entries(byB).map(([b, o]) => { const p = o.sum / o.n, c = colorFor(p);
        return `<div class="gauge" title="${esc(S.blocks[b] || b)} : ${fmt(o.sum)} / ${o.n}"><span class="ring" style="--p:${p};--c:${colVar(c)}"><span class="num">${Math.round(p * 100)}</span></span><small>${esc(S.blocks[b] || b)}</small></div>`; }).join('')}</div></section>
    </div><div class="hcol"><section class="grp grow-card"><div class="ghead"><span>Questions</span><span class="num">${done.length}</span></div><div class="scroll-in qlist">${done.map(x => `<button type="button" class="item" data-k="${x.k}"><div class="row between"><span>${x.k + 1}. ${esc(clip(x.it.q, 70))}</span><span class="badge ${x.a.score === 1 ? 'ok' : x.a.score === 0 ? 'ko' : 'wa'}">${fmt(x.a.score)}</span></div><small>${esc(tutLabel(x.it))}</small></button>`).join('')}</div></section></div></div>
    <div class="trbar"><span class="grow"></span><button type="button" class="btn big" id="home">${s.fromHistory ? 'Historique' : 'Accueil'}</button><button type="button" class="btn pri big brk" id="again">${wrong.length ? 'Refaire mes erreurs' : 'Rejouer'}<kbd>↵</kbd></button></div></div>`;
  if (s.mode === 'exam' || done.length) M.countTo($('#tot'), sum, { fmtFn: x => fmt(x) });
  mountChest();
  if (!s.fromHistory && !s.ddSaid && done.length) { s.ddSaid = true; refreshBrain(true).then(() => setTimeout(() => Doudou.talk('result', { session: { n: done.length, avg: sum / done.length, mode: s.mode, boss: s.boss ? s.boss.over : null } }), 1100)); }
  if (!s.fromHistory && xp) M.countTo($('#xpg'), xp, { fmtFn: x => `+${Math.round(x)} XP` });
  if (!s.fromHistory && done.length && perfect === done.length && !s.celebrated) { s.celebrated = true; setTimeout(() => { FX.burstFrom($('#tot'), { n: 60 }); FX.chime('level'); }, 500); }
  if (s.race) mountRaceRanking($('#racerank'), s.race, { score: sum, n: done.length });
  if (s.pipe && !s.pipeSaved && !s.fromHistory && done.length) { s.pipeSaved = true; Pipe.onResult(s.pipe, sum / done.length).catch(console.error); }
  v.querySelectorAll('.item').forEach(b => b.onclick = () => { const k = +b.dataset.k; startReview(s.list[k], s.ans[k], true, 'result'); });
  $('#home').onclick = () => { const h = s.fromHistory; S.session = null; go(h ? 'stats/history' : 'home'); };
  $('#again').onclick = () => { if (s.boss) return startBoss(s.boss.ch); const l = wrong.length ? wrong.map(x => x.it) : s.list; startSession('train', l, s.tab === 'exam' || s.fromHistory ? 'train' : s.tab, wrong.length ? 'Refaire mes erreurs' : 'Rejouer'); };
}
// Détail d'une session (historique, accueil) : origine, chapitres couverts, progression, note provisoire, temps passé, questions.
async function sessionDetails(id) {
  const pend = id === 'pending-exam' && S.pending;
  const rec = pend ? { mode: 'exam', label: S.pending.sim ? 'Simulation concours' : (S.pending.race ? 'Course' : 'Examen blanc'), ids: S.pending.ids, ans: S.pending.ids.map(q => ({ p: (S.pending.picked || {})[q] || [] })), createdTs: S.pending.createdTs || S.pending.startTs, updatedTs: Date.now(), max: S.pending.ids.length }
    : S.sessions.find(x => x.id === id);
  if (!rec) return '<p class="mut">Session introuvable.</p>';
  const items = rec.ids.map(q => S.byId.get(q));
  const chs = {}; items.forEach(it => { if (!it) return; const k = it.tut && it.tut.ch ? 'Ch' + it.tut.ch : (S.blocks[it.blk] || it.blk || '?'); chs[k] = (chs[k] || 0) + 1; });
  const ans = rec.ans || [], done = ans.filter(a => a.d), score = done.reduce((t, a) => t + (a.s || 0), 0);
  let ms = 0; if (!pend) { for (const a of await DB.getAll('attempts')) if (a.sid === id && typeof a.ms === 'number' && a.ms > 0 && a.ms < 10 * 60000) ms += a.ms; }
  const when = t => new Date(t).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const mark = a => (!a ? '•' : a.d ? (a.s === 1 ? '✓' : a.s > 0 ? '≈' : '✗') : (a.p && a.p.length ? '…' : '•'));
  return `<div class="sdet"><p><b>${esc(rec.label || MODE_LABEL[rec.mode] || rec.mode)}</b>${rec.label && MODE_LABEL[rec.mode] && rec.label !== MODE_LABEL[rec.mode] ? ` <span class="mut">(${esc(MODE_LABEL[rec.mode])})</span>` : ''}</p>
    <p class="num mut">Commencée ${esc(when(rec.createdTs || rec.updatedTs))} · dernière activité ${esc(when(rec.updatedTs))}</p>
    <p class="num">${pend ? `${ans.filter(a => a.p.length).length} / ${rec.max} répondues` : `${done.length} / ${rec.max} faites`}${done.length ? ` · note provisoire <b>${fmt(score)} / ${done.length}</b>` : ''}${ms ? ` · ${Math.round(ms / 60000) || '< 1'} min de réflexion` : ''}</p>
    <div class="row wrap" style="gap:6px;margin:8px 0">${Object.entries(chs).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<span class="tag">${esc(k)} · ${n}</span>`).join('')}</div>
    <div class="sqs">${items.map((it, k) => `<span class="sqm ${ans[k] && ans[k].d ? (ans[k].s === 1 ? 'ok' : ans[k].s > 0 ? 'wa' : 'ko') : ''}" title="${esc(it ? it.q.slice(0, 120) : 'QCM retiré de la base')}">${k + 1} ${mark(ans[k])}</span>`).join('')}</div></div>`;
}
function simBlock(s) {
  const t = s.sim.t || {}, times = s.list.map((it, k) => ({ k, ms: t[it.id] || 0 })).filter(x => x.ms > 0), tot = times.reduce((a, x) => a + x.ms, 0);
  const avg = times.length ? tot / times.length : 0, slow = times.slice().sort((a, b) => b.ms - a.ms).slice(0, 3), mmss = ms => `${Math.floor(ms / 60000)} min ${String(Math.round(ms % 60000 / 1000)).padStart(2, '0')}`;
  return `<section class="grp"><div class="ghead"><span>${ic('target', { size: 18 })} Simulation concours</span><span>${s.sim.noBack ? 'sans retour' : 'retour autorisé'}${s.sim.discreet ? ' · chrono discret' : ''}</span></div>
    <div class="pad2 simres"><p class="num">Sorties de l'app : <b class="${s.sim.leaves ? 'koc' : 'okc'}">${s.sim.leaves || 0}</b> · temps moyen : <b>${Math.round(avg / 1000)} s</b> par question</p>
    ${slow.length ? `<p class="mut num">Les plus longues : ${slow.map(x => `Q${x.k + 1} (${mmss(x.ms)})`).join(', ')}</p>` : ''}</div></section>`;
}
function startReview(it, a, done = true, back = 'result') {
  const parent = S.session;
  S.session = { mode: 'review', tab: back === 'result' ? (parent ? parent.tab : 'train') : back === 'stats' ? 'stats' : /^(tf|search)/.test(back) ? 'train' : 'errors', back, parent, list: [it], i: 0, startTs: Date.now(),
    ans: [{ ...a, picked: a.picked.slice(), done }] };
  go('q');
}

/* ---------- CARNET D'ERREURS ---------- */
const errTabs = t => seg('ctab', [['err', 'Erreurs'], ['traps', 'Pièges'], ['mine', 'Mes QCM']], t, '', 'Section du carnet');
function viewErrors() {
  const v = $('#view');
  if (!S.items.length) return go('home');
  const tab = S.errTab || 'err';
  if (tab !== 'err') {
    v.innerHTML = `<div class="page"><h1>Carnet</h1><div class="sthead">${errTabs(tab)}</div><div id="cbody"></div></div>`;
    bindSeg($('#ctab'), t => { S.errTab = t; viewErrors(); });
    return tab === 'traps' ? Learn.renderTraps($('#cbody')) : Learn.renderMine($('#cbody'));
  }
  let errs = S.items.filter(it => { const s = S.stats.get(it.id); return s && s.last < 1; });
  const all = errs.length;
  if (S.sureOnly) errs = errs.filter(it => S.stats.get(it.id).lastConf === 'sure');
  const groups = {};
  errs.forEach(it => { const g = it.tut && it.tut.ch ? 'Ch' + String(it.tut.ch).padStart(2, '0') + ', ' + it.tut.name : (it.tut ? it.tut.name : 'Non classé'); (groups[g] ||= []).push(it); });
  v.innerHTML = `<div class="page"><h1>Carnet</h1><div class="sthead">${errTabs('err')}</div><p class="sub num" style="margin-top:0">${all} erreur${plural(all, '', 's')} en cours</p>
    <div class="row wrap" style="margin:18px 0 4px"><button type="button" class="btn brk" id="fs" aria-pressed="${S.sureOnly}" style="${S.sureOnly ? 'border-color:var(--acc);color:var(--acc)' : ''}">Sûr de moi</button>
      <span class="grow"></span><button type="button" class="btn brk" id="eprint" ${errs.length ? '' : 'disabled'} title="Imprimer ou enregistrer en PDF">${ic('print', { size: 18 })}PDF</button><button type="button" class="btn pri brk" id="rev" ${errs.length ? '' : 'disabled'}>Réviser (${errs.length})</button></div>
    ${!errs.length ? '<section class="grp"><div class="pad2"><p class="mut">Rien à revoir pour le moment. Les QCM ratés apparaîtront ici avec leur chapitre et leurs pages dans le TutAnat.</p></div></section>' : ''}
    ${Object.keys(groups).sort().map(g => `<h2>${esc(g)}</h2><div>${groups[g].map(it => {
      const st = S.stats.get(it.id), nt = S.notes.get(it.id);
      return `<button type="button" class="item spot" data-id="${esc(it.id)}"><div class="row between"><span>${esc(clip(it.q, 80))}</span><span class="badge ${st.last === 0 ? 'ko' : 'wa'}">${fmt(st.last)}</span></div>
        <small>${esc(examName(it))}, Q${esc(it.n)}, ${esc(tutLabel(it))}${nt && nt.page ? ' · <b>ma page : ' + esc(nt.page) + '</b>' : ''}${st.lastConf === 'sure' ? ' · <b style="color:var(--ko)">sûr de toi</b>' : ''}</small></button>`;
    }).join('')}</div>`).join('')}</div>`;
  bindSeg($('#ctab'), t => { S.errTab = t; viewErrors(); });
  $('#eprint').onclick = () => { Print.setList(null); go('print/errors'); };
  $('#fs').onclick = () => { S.sureOnly = !S.sureOnly; viewErrors(); };
  $('#rev').onclick = () => startSession('errors', errs.slice().sort(() => Math.random() - .5), 'errors', S.sureOnly ? 'Carnet : erreurs « sûr de moi »' : "Carnet d'erreurs");
  v.querySelectorAll('.item').forEach(b => b.onclick = () => { S.session = null; startReview(S.byId.get(b.dataset.id), { picked: [], conf: null }, false, 'errors'); });
}

/* ---------- RÉGLAGES ---------- */
// Onglets des Réglages : un onglet à la fois, recherche transversale, mémorisé (S.setTab) et dans l'adresse (#/settings/<onglet>).
const normTxt = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function bindSettingsTabs(v) {
  const tabs = v.querySelector('#settabs'), body = v.querySelector('#setbody'), q = v.querySelector('#setq'), none = v.querySelector('#setnone');
  const panes = [...body.querySelectorAll('.tabpane')], tabBtns = [...tabs.querySelectorAll('.stab')];
  const show = id => { S.setTab = id; tabBtns.forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === id))); panes.forEach(p => { p.hidden = p.dataset.tab !== id; }); history.replaceState(null, '', '#/settings/' + id); };
  const filter = raw => {
    const t = normTxt(raw.trim()), rows = [...body.querySelectorAll('.setrow')], secs = [...body.querySelectorAll('.grp')];
    if (!t) { rows.forEach(r => { r.hidden = false; }); secs.forEach(x => { x.hidden = false; }); panes.forEach(p => { p.hidden = p.dataset.tab !== S.setTab; }); none.hidden = true; tabs.classList.remove('off'); return; }
    rows.forEach(r => { r.hidden = !normTxt(r.textContent).includes(t); });
    secs.forEach(x => { const rr = [...x.querySelectorAll('.setrow')]; x.hidden = rr.length ? rr.every(r => r.hidden) : !normTxt(x.textContent).includes(t); });
    panes.forEach(p => { p.hidden = [...p.querySelectorAll('.grp')].every(x => x.hidden); });
    none.hidden = panes.some(p => !p.hidden); tabs.classList.add('off');
  };
  tabs.onclick = e => { const b = e.target.closest('.stab'); if (!b) return; q.value = ''; filter(''); show(b.dataset.tab); window.scrollTo(0, 0); };
  tabs.onkeydown = e => {
    const k = e.key; if (!/^Arrow(Up|Down|Left|Right)$/.test(k)) return; const i = tabBtns.indexOf(document.activeElement); if (i < 0) return; e.preventDefault();
    const j = (i + (k === 'ArrowUp' || k === 'ArrowLeft' ? tabBtns.length - 1 : 1)) % tabBtns.length; tabBtns[j].focus(); tabBtns[j].click(); tabBtns[j].focus();
  };
  q.oninput = () => filter(q.value);
  const on = tabBtns.find(b => b.getAttribute('aria-selected') === 'true'); if (on && on.scrollIntoView && !matchMedia('(min-width: 760px)').matches) on.scrollIntoView({ inline: 'center', block: 'nearest' });
}
// Réglages décrits par des données : [clé de préférence, titre, explication, options]. Même source pour l'affichage et la liaison.
const DD_ROWS = [
  ['ddGrab', 'Déplacer Doudou', "Appui long : tu le maintiens une fraction de seconde avant de le soulever (évite les gestes accidentels). Glisser direct : il suit ton doigt dès que tu bouges. Verrouillé : il reste en place. Au doigt, à l'Apple Pencil et à la souris. Au clavier : Alt + flèches.", [['long', 'Appui long'], ['direct', 'Glisser direct'], ['off', 'Verrouillé']]],
  ['ddSnap', 'Aimantation aux bords', "Après le lâcher, Doudou file se coller au bord de l'écran le plus proche, au-dessus du menu du bas.", [['on', 'Activée'], ['off', 'Désactivée']]],
  ['ddPhys', 'Après le lâcher', "Inertie : il glisse puis rebondit sur les bords. Gravité : il retombe en bas de l'écran. Aucune : il reste où tu l'as posé.", [['inertia', 'Inertie'], ['gravity', 'Gravité'], ['none', 'Aucune']]],
  ['ddScope', 'Mémoire de la position', 'Globale : la même place sur tous les écrans. Par écran : chaque écran garde sa propre place pour Doudou.', [['global', 'Globale'], ['route', 'Par écran']]],
  ['ddTop', 'Par-dessus tout', 'Reste visible au-dessus des fiches, des fenêtres et des bannières.', [['on', 'Activé'], ['off', 'Désactivé']]],
  ['ddQ', 'Pendant les questions', "Visible pendant un entraînement. Les réglages « Masquer » et « Partout » plus haut restent prioritaires.", [['on', 'Visible'], ['off', 'Masqué']]],
  ['ddExam', 'Pendant un examen blanc', "Jamais pendant une simulation concours, quoi que tu choisisses.", [['off', 'Masqué'], ['on', 'Visible']]],
  ['ddWalk', 'Promenade autonome', "Quand rien ne se passe, Doudou va faire un petit tour de temps en temps (jamais pendant une question, ni s'il dort).", [['off', 'Désactivée'], ['on', 'Activée']]],
  ['ddTalk', 'Bavardage', "Bavard : un mot toutes les 20 s au plus. Normal : toutes les minutes. Discret : toutes les 3 minutes. Muet : il ne parle que si tu le touches.", [['normal', 'Normal'], ['chatty', 'Bavard'], ['quiet', 'Discret'], ['mute', 'Muet']]],
  ['ddAct', 'Messages cliquables', "Quand Doudou propose quelque chose (5 QCM sur ton chapitre faible, revoir tes erreurs…), un bouton dans sa bulle le lance. Il propose moins souvent ce que tu ignores.", [['on', 'Activés'], ['off', 'Désactivés']]],
  ['ddSayHome', "Parler sur l'accueil", "Un mot à l'arrivée sur l'accueil.", [['on', 'Oui'], ['off', 'Non']]],
  ['ddSayResult', 'Parler dans les bilans', 'Un mot sur ta séance à la fin.', [['on', 'Oui'], ['off', 'Non']]],
  ['ddSayQ', 'Parler pendant les questions', 'Une réaction après certaines réponses (jamais pendant un examen).', [['on', 'Oui'], ['off', 'Non']]],
  ['ddSayElse', 'Parler ailleurs', 'Pendant ses promenades et sur les autres écrans.', [['on', 'Oui'], ['off', 'Non']]],
  ['ddReact', 'Réactions physiques', "Il s'exclame quand tu le soulèves et rit quand tu le secoues.", [['on', 'Activées'], ['off', 'Désactivées']]],
];
const AN_ROWS = [
  ['animFps', 'Cadence', "Auto : la fréquence de ton écran (120 images par seconde sur iPad Pro, 60 ailleurs). 120, 60 ou 30 : un plafond fixe. Arrêt : fond animé et Doudou figés (les boutons restent réactifs).", [['auto', 'Auto'], ['120', '120'], ['60', '60'], ['30', '30'], ['off', 'Arrêt']]],
  ['animStyle', 'Style', "Très animé : transitions plus amples, fonds fins à pleine cadence. Équilibré : le bon compromis. Sobre : peu de mouvement décoratif, 30 images par seconde.", [['balanced', 'Équilibré'], ['rich', 'Très animé'], ['sober', 'Sobre']]],
  ['animQ', 'Pendant les questions et examens', "Sobre : rien ne bouge pour rien, fond ralenti. Comme ailleurs : mêmes animations. Aucune : tout est figé pour une concentration maximale.", [['sober', 'Sobre'], ['same', 'Comme ailleurs'], ['none', 'Aucune']]],
  ['animTrans', "Transitions d'écran", "Un glissé dans le sens du menu quand tu changes d'écran, un léger fondu sinon.", [['on', 'Activées'], ['off', 'Désactivées']]],
  ['animSpeed', 'Vitesse des transitions', 'Rapide, normale ou lente, pour toutes les transitions de l\'app.', [['normal', 'Normale'], ['fast', 'Rapide'], ['slow', 'Lente']]],
  ['animMicro', 'Micro-interactions', "Boutons qui s'enfoncent, listes qui apparaissent en cascade, cartes qui réagissent.", [['on', 'Activées'], ['off', 'Désactivées']]],
  ['animSpring', 'Ressorts', 'Douceur des rebonds : glisser Doudou et la mini-fenêtre, transitions, bannières.', [['normal', 'Normaux'], ['soft', 'Doux'], ['vivid', 'Vifs']]],
  ['animBg', 'Fond animé', "Intensité du fond animé des thèmes. 0 % : coupé.", [['100', '100 %'], ['75', '75 %'], ['50', '50 %'], ['25', '25 %'], ['0', '0 %']]],
  ['animBattery', 'Économie de batterie', "30 images par seconde au plus quand la batterie est faible et que l'appareil n'est pas en charge (si le navigateur donne l'information ; Safari ne la donne pas : choisis alors 60 ou 30).", [['on', 'Activée'], ['off', 'Désactivée']]],
  ['animAdapt', 'Adaptation automatique', "Si l'appareil peine (saccades pendant 2 s), la cadence baisse d'un cran ; elle remonte quand tout redevient fluide.", [['on', 'Activée'], ['off', 'Désactivée']]],
  ['animHud', "Compteur d'images", "Affiche en bas de l'écran les images par seconde réelles, la fréquence détectée et la cadence visée.", [['off', 'Masqué'], ['on', 'Affiché']]],
];
const animInfo = () => { const st = Anim.stats(); return `Écran détecté : <b class="num">${st.refresh} Hz</b> · cadence visée : <b class="num">${st.target ? st.target + ' ips' : 'arrêt'}</b>${st.fps ? ` · mesurée : <b class="num">${st.fps} ips</b>` : ''}${st.adapt ? ` · baissée de ${st.adapt} cran${st.adapt > 1 ? 's' : ''} (saccades)` : ''}${st.low ? ' · batterie faible' : ''}`; };
const animSetHTML = P => `<div class="setrow"><p class="desc num" id="aninfo" style="margin:0">${animInfo()}</p></div>${rowsHTML(AN_ROWS, P)}`;
const FP_ROWS = [
  ['fpGrab', 'Déplacer la mini-fenêtre', 'Glisser direct : elle suit ton doigt dès que tu bouges (un simple toucher ouvre toujours le panneau). Appui long : maintiens-la avant de la soulever. Verrouillée : elle reste en place. Au clavier : Alt + flèches.', [['direct', 'Glisser direct'], ['long', 'Appui long'], ['off', 'Verrouillée']]],
  ['fpSnap', 'Aimantation aux coins', "Après le lâcher, elle file se coller au coin de l'écran le plus proche.", [['on', 'Activée'], ['off', 'Désactivée']]],
  ['fpScope', 'Mémoire de la position', 'Globale : la même place partout. Par écran : chaque écran garde sa place.', [['global', 'Globale'], ['route', 'Par écran']]],
  ['fpSize', 'Taille', 'Pastille : juste le temps restant. Petite et Moyenne : avec le nom de la phase.', [['medium', 'Moyenne'], ['small', 'Petite'], ['dot', 'Pastille']]],
  ['fpOpacity', 'Transparence', 'Plus elle est transparente, moins elle gêne quand tu écris au stylet dessous.', [['100', 'Opaque'], ['80', 'Légère'], ['60', 'Moyenne'], ['40', 'Forte']]],
  ['fpQ', 'Pendant les questions', "Affiche ou masque le minuteur pendant un entraînement.", [['show', 'Visible'], ['hide', 'Masquée']]],
  ['fpExam', 'Pendant un examen blanc', "Affiche ou masque le minuteur pendant un examen (toujours masqué en simulation concours).", [['show', 'Visible'], ['hide', 'Masquée']]],
];
const CB_ROWS = [
  ['combo', 'Combos de réponses parfaites', "Une pastille avec une jauge vers le prochain palier (3, 5, 10, 20, 35, 50), un tampon de kanji aux paliers et des pétales de temps en temps. Une erreur sur une chaîne n'est jamais punie : la garde en pardonne une, la fin est annoncée avec douceur. Jamais pendant un examen blanc.", [['on', 'Activés'], ['off', 'Désactivés']]],
  ['comboSound', 'Sons des combos', 'Gamme japonaise : une note de koto de plus à chaque réponse parfaite, un coup de taiko aux paliers, des clochettes pour la fortune.', [['on', 'Activés'], ['off', 'Désactivés']]],
];
const rowsHTML = (rows, P) => rows.map(([k, label, desc, opts]) => `<div class="setrow"><span class="lb">${esc(label)}</span><p class="desc">${esc(desc)}</p>${seg('p-' + k, opts, P[k], '', label)}</div>`).join('\n');
const doudouSetHTML = P => rowsHTML(DD_ROWS, P) + `<div class="setrow"><button type="button" class="btn block big" id="ddreset">${ic('move')}Remettre Doudou à sa place</button></div>`;
const focusSetHTML = P => `<div class="setrow"><span class="lb">Durée du travail</span>${seg('p-focusWork', Focus.WORK.map(m => [String(m), m + ' min']), P.focusWork, '', 'Durée du travail')}</div>
  <div class="setrow"><span class="lb">Durée de la pause</span>${seg('p-focusBreak', Focus.BREAK.map(m => [String(m), m + ' min']), P.focusBreak, '', 'Durée de la pause')}</div>
  ${rowsHTML(FP_ROWS, P)}<div class="setrow"><button type="button" class="btn block big" id="fpreset">${ic('move')}Remettre la mini-fenêtre à sa place</button></div>`;
function bindPrefRows(v) {
  for (const [k] of [...DD_ROWS, ...FP_ROWS]) { const el = v.querySelector('#p-' + k); if (el) bindSeg(el, async x => { await setPref(k, x); if (k.startsWith('dd')) Doudou.place(currentRoute(), S.session); else Focus.render(); }); }
  for (const [k] of CB_ROWS) { const el = v.querySelector('#p-' + k); if (el) bindSeg(el, async x => { await setPref(k, x); if (k === 'combo' && x === 'off') ComboUI.hide(); }); }
  for (const [k] of AN_ROWS) { const el = v.querySelector('#p-' + k); if (el) bindSeg(el, async x => { await setPref(k, x); const i = $('#aninfo'); if (i) i.innerHTML = animInfo(); }); }
  const ai = v.querySelector('#aninfo'); if (ai) { const t = setInterval(() => { if (!ai.isConnected) return clearInterval(t); if (!ai.closest('[hidden]')) ai.innerHTML = animInfo(); }, 1000); Anim.subscribe('settings-probe', () => { if (!ai.isConnected) Anim.unsubscribe('settings-probe'); }, { still: false }); }
  for (const k of ['focusWork', 'focusBreak']) { const el = v.querySelector('#p-' + k); if (el) bindSeg(el, x => setPref(k, x)); }
  const d = v.querySelector('#ddreset'); if (d) d.onclick = () => { Doudou.resetPos(); toast('Doudou est revenu à sa place'); };
  const f = v.querySelector('#fpreset'); if (f) f.onclick = () => { Focus.resetPos(); Focus.render(); toast('Mini-fenêtre remise à sa place'); };
}
const reportsSetHTML = () => Reports.settingsHTML();
const SET_TABS = [['general', 'Général', 'settings'], ['apparence', 'Apparence', 'palette'], ['animations', 'Animations', 'bolt'], ['lecture', 'Lecture', 'eye'], ['doudou', 'Doudou', 'heart'], ['focus', 'Focus', 'clock'],
  ['sons', 'Sons et ouverture', 'bell'], ['donnees', 'Synchro et sauvegarde', 'sync'], ['signal', 'Signalements', 'flag'], ['avance', 'Avancé', 'lock']];
const setHead = (t, sub = 'propre à cet appareil') => `<div class="ghead"><span>${t}</span>${sub ? `<span>${sub}</span>` : ''}</div>`;
function errListHTML() {
  const l = Errors.entries().slice().reverse();
  return l.length ? l.map(x => { const d = Errors.describe(x.code); return `<div class="erow"><span class="num mut">${esc(new Date(x.ts).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</span><b class="num">${esc(x.code)}${x.n > 1 ? ' ×' + x.n : ''}</b><span>${esc(d.msg)} <span class="mut">${esc(d.fix)}</span></span></div>`; }).join('') : '<p class="mut" style="margin:6px 0">Aucune erreur enregistrée.</p>';
}
function bindErrors(v) {
  const copy = v.querySelector('#errcopy'), clr = v.querySelector('#errclear'), list = v.querySelector('#errlist'); if (!copy) return;
  copy.onclick = async () => {
    const txt = Errors.report(Errors.entries(), { version: 'v10', ua: navigator.userAgent });
    try { await navigator.clipboard.writeText(txt); toast('Rapport copié'); } catch (e) { download('qcm-rapport-erreurs.txt', txt, 'text/plain'); toast('Copie impossible : rapport téléchargé'); }
  };
  clr.onclick = async () => { await Errors.clear(); list.innerHTML = errListHTML(); toast('Journal vidé'); };
}
function viewSettings(arg) {
  const v = $('#view'), n = scorables().length, P = S.prefs;
  const cur = SET_TABS.some(t => t[0] === arg) ? arg : (SET_TABS.some(t => t[0] === S.setTab) ? S.setTab : 'general'); S.setTab = cur;
  const pane = (id, html) => `<div class="tabpane" data-tab="${id}" role="tabpanel" ${id === cur ? '' : 'hidden'}>${html}</div>`;
  v.innerHTML = `<div class="page wide"><h1>Réglages</h1>
    <div class="setsearch"><input type="search" id="setq" placeholder="Rechercher un réglage (police, sons, 120…)" aria-label="Rechercher un réglage" autocomplete="off"></div>
    <div class="setlayout"><nav class="settabs" id="settabs" role="tablist" aria-label="Catégories de réglages">${SET_TABS.map(([id, label, icon]) => `<button type="button" class="stab brk" role="tab" data-tab="${id}" aria-selected="${id === cur}">${ic(icon, { size: 20 })}<span>${label}</span></button>`).join('')}</nav>
    <div class="setbody" id="setbody"><p class="mut setnone" id="setnone" hidden>Aucun réglage ne correspond.</p>
    ${pane('general', `<section class="grp"><div class="setrow"><label class="lb" for="ed">Date de l'examen</label><p class="desc">Les révisions sont plafonnées pour que tout soit revu avant cette date.</p><input type="date" id="ed" value="${esc(S.settings.examDate)}"></div>
      <div class="setrow"><span class="lb">Rétention visée</span><p class="desc">La répétition espacée (FSRS) te refait voir un QCM quand ta probabilité de t'en souvenir tombe à ce niveau. Plus haut = plus de révisions, mémoire plus solide.</p>${seg('pret', [['0.8', '80 %'], ['0.85', '85 %'], ['0.9', '90 %'], ['0.95', '95 %']], String(S.settings.retention || 0.9), '', 'Rétention visée')}</div></section>
    <section class="grp">${setHead('Icône de l\'app')}
      <div class="setrow"><span class="lb">Pastille sur l'icône</span><p class="desc">${'setAppBadge' in navigator ? "Le nombre de QCM à revoir s'affiche sur l'icône de l'app installée. Sur iPad, iPadOS demande d'autoriser les notifications pour l'afficher (aucune notification n'est envoyée)." : "Non disponible ici : installe l'app sur l'écran d'accueil (iPadOS 16.4 ou plus récent, ou Safari / Chrome sur Mac)."}</p>
        ${'setAppBadge' in navigator ? seg('pab', [['off', 'Désactivée'], ['on', 'Activée']], P.appBadge, '', "Pastille sur l'icône") : ''}</div></section>
    <section class="grp"><div class="setrow"><span class="lb">Clavier</span><p class="desc">Palette ${MOD} K, raccourcis A à E, ↵, flèches, ${MOD} 1 à 9 et 0 pour changer d'écran.</p><button type="button" class="btn block big" id="khelp">${ic('keyboard')}Voir les raccourcis<kbd>?</kbd></button></div></section>`)}
    ${pane('apparence', `    <section class="grp"><div class="ghead"><span>Apparence</span><span>propre à cet appareil</span></div>
      ${Shop.settingsHTML()}
      <div class="setrow"><span class="lb">Mode</span><p class="desc">Sombre ou clair. Auto suit le réglage de l'iPad ou du Mac. Chaque thème a les deux versions.</p>${seg('pt', [['auto', 'Auto'], ['dark', 'Sombre'], ['light', 'Clair']], P.theme, '', 'Mode')}</div>
      <div class="setrow${Shop.isClassic() ? '' : ' dis'}" id="accrow"><span class="lb">Couleur d'accent</span><p class="desc">${Shop.isClassic() ? 'Appliquée aux boutons, aux sélections et à la progression.' : 'Réservée au thème Classique : les autres thèmes ont leur propre accent.'}</p>
        <div class="swatches" role="radiogroup" aria-label="Couleur d'accent">${ACCENTS.map(([id, label, dk, lt, od, ol]) => `<button type="button" class="swa brk" role="radio" aria-checked="${P.accent === id}" aria-label="${esc(label)}" title="${esc(label)}" data-v="${id}" style="--cd:${dk};--cl:${lt};--od:${od};--ol:${ol}"><i></i>${ic('check', { size: 20, w: 3 })}</button>`).join('')}</div></div>
      ${ColorUI.html()}
      <div class="setrow"><span class="lb">Navigation</span><p class="desc">Auto : barre latérale sur grand écran (iPad en paysage, PC), bandeau en bas sinon. Latérale ou horizontale : toujours le même mode.</p>${seg('pn', [['auto', 'Auto'], ['side', 'Latérale'], ['bottom', 'Horizontale']], P.nav, '', 'Navigation')}</div>
      <div class="setrow"><span class="lb">Menu</span><p class="desc">Masque la barre latérale ou le bandeau du bas pour plus de place. Pour le rappeler : le petit bouton dans le coin, un glissement depuis le bord, ou ${MOD} \\.</p>${seg('pnh', [['off', 'Visible'], ['on', 'Masqué']], P.navHide, '', 'Menu')}</div>
      <div class="setrow"><span class="lb">Accueil</span><p class="desc">Classique : la séance du jour, tes stats et tes blocs. Lanceur : une grille de grandes tuiles animées, un toucher pour tout lancer.</p>${seg('phs', [['classic', 'Classique'], ['launcher', 'Lanceur']], P.homeStyle, '', 'Accueil')}</div>
      <div class="setrow"><span class="lb">Glisser entre les écrans</span><p class="desc">Glisse le doigt vers la gauche ou la droite pour passer à l'écran suivant ou précédent, dans l'ordre du menu. Sans effet pendant une question ni depuis le bord de l'écran.</p>${seg('pw', [['on', 'Activé'], ['off', 'Désactivé']], P.swipe, '', 'Glisser entre les écrans')}</div></section>`)}
    ${pane('animations', `<section class="grp">${setHead('Animations')}
      ${animSetHTML(P)}
      <div class="setrow"><span class="lb">Animations</span><p class="desc">Auto suit « Réduire les animations » du système. Réduites : seulement des fondus rapides (pas d'éclats).</p>${seg('pm', [['auto', 'Auto'], ['full', 'Complètes'], ['reduced', 'Réduites']], P.motion, '', 'Animations')}</div></section>`)}
    ${pane('lecture', `    <section class="grp" id="rset"><div class="ghead"><span>Lecture</span><span>propre à cet appareil</span></div>
      <div class="setrow"><span class="lb">Police</span><p class="desc">Pour l'énoncé et les propositions (ou toute l'app, voir plus bas). Toutes fonctionnent hors-ligne.</p>
        <div class="fonts" role="radiogroup" aria-label="Police">${FONTS.map(([id, l, d]) => `<button type="button" class="fnt brk" role="radio" aria-checked="${P.font === id}" data-v="${id}" data-font="${id}"><b>${esc(l)}</b><span>${esc(d)}</span></button>`).join('')}</div>
        <p class="fprev" id="fprev">Le nerf fibulaire commun contourne le col de la fibula.</p></div>
      <div class="setrow"><span class="lb">Taille du texte</span>${seg('pfs', [['s', 'Petite'], ['m', 'Normale'], ['l', 'Grande'], ['xl', 'Très grande'], ['xxl', 'Énorme']], P.fsize, '', 'Taille du texte')}</div>
      <div class="setrow"><span class="lb">Interligne</span>${seg('plh', [['tight', 'Serré'], ['normal', 'Normal'], ['loose', 'Aéré']], P.lh, '', 'Interligne')}</div>
      <div class="setrow"><span class="lb">Appliquer à</span><p class="desc">La taille et l'interligne s'appliquent toujours aux questions. « Toute l'app » change aussi la police des autres écrans.</p>${seg('prs', [['q', 'Questions'], ['all', "Toute l'app"]], P.readScope, '', 'Appliquer la police à')}</div>
      <div class="setrow"><span class="lb">Brouillon : dessiner au doigt</span><p class="desc">L'Apple Pencil et la souris dessinent toujours. Désactivé, le doigt continue de cocher et de faire défiler pendant que le brouillon est ouvert.</p>${seg('pdf', [['off', 'Désactivé'], ['on', 'Activé']], P.drawFinger, '', 'Dessiner au doigt')}</div></section>`)}
    ${pane('doudou', `<section class="grp">${setHead('Doudou')}
      <div class="setrow"><span class="lb">Doudou</span><p class="desc">Ton compagnon : sur tous les écrans (jamais pendant une simulation concours), seulement sur l'accueil et les bilans, ou masqué. Son espace : menu Doudou.</p>${seg('pdd', [['all', 'Partout'], ['home', 'Accueil et bilans'], ['off', 'Masqué']], P.doudou, '', 'Doudou')}</div>
      ${doudouSetHTML(P)}</section>`)}
    ${pane('focus', `<section class="grp">${setHead('Focus')}
      ${focusSetHTML(P)}</section>`)}
    ${pane('sons', `<section class="grp">${setHead('Combos')}${rowsHTML(CB_ROWS, P)}</section><section class="grp">${setHead('Sons')}
      <div class="setrow"><span class="lb">Sons</span><p class="desc">Petit son quand une réponse est juste, à chaque niveau et à chaque badge. Coupé si l'iPad est en mode silencieux.</p>${seg('ps', [['on', 'Activés'], ['off', 'Désactivés']], P.sound, '', 'Sons')}</div></section>
    <section class="grp" id="iset"><div class="ghead"><span>Ouverture</span><span>propre à cet appareil</span></div>
      <div class="setrow"><span class="lb">Intro à l'ouverture</span><p class="desc">Jouée à chaque lancement de l'app. Flip : montage de cartes qui accélère jusqu'au logo. Pulse : cœur de particules, ECG, choc. Concours : chrono 45:00, 36 cartes, A à E. Aléatoire : une autre à chaque fois. Toucher l'écran ou Échap la passe.</p>${seg('pi', INTRO_OPTS, P.intro, '', "Intro à l'ouverture")}</div>
      <div class="setrow idep"><span class="lb">Durée</span><p class="desc">Complète : environ 8 secondes. Courte : environ 3 secondes, juste l'impact du logo.</p>${seg('pil', [['full', 'Complète'], ['short', 'Courte']], P.introLen, '', 'Durée de l’intro')}</div>
      <div class="setrow idep"><span class="lb">Écran « Toucher pour majorer »</span><p class="desc">Un écran d'attente avant l'intro : ton toucher lance l'intro avec le son dès la première seconde.</p>${seg('pig', [['on', 'Activé'], ['off', 'Désactivé']], P.introGate, '', 'Écran Toucher pour majorer')}</div>
      <div class="setrow idep"><span class="lb">Son de l'intro (hybride)</span><p class="desc">Sans l'écran d'attente, l'intro démarre muette : un premier toucher allume le son, qui arrive pile sur l'impact du logo ; un second toucher passe l'intro. Avec l'écran d'attente, le son joue dès le début. Coupé si Sons est désactivé ou si l'iPad est en mode silencieux.</p>${seg('pis', [['on', 'Activé'], ['off', 'Désactivé']], P.introSound, '', 'Son de l’intro')}</div>
      <div class="setrow"><button type="button" class="btn block big" id="iprev">${ic('bolt')}Aperçu de l'intro</button></div></section>`)}
    ${pane('donnees', `    ${syncHTML()}
    <section class="grp"><div class="setrow"><span class="lb">Base de QCM</span><p class="desc num">${S.items.length} QCM chargés, ${n} notés, ${imgCount()} sur schéma exclus, ${S.items.filter(i => !Array.isArray(i.key)).length} sans corrigé (non notés).</p>
      <div style="display:grid;gap:12px">${fileBtn('fbase', 'Importer ou mettre à jour la base', '.json,application/json', 'upload')}${fileBtn('fcor', 'Importer des corrections (JSON ou JSONL)', '.json,.jsonl,.txt', 'upload')}</div><div id="prev"></div></div></section>
    <section class="grp"><div class="setrow"><span class="lb">Sauvegarde de ta progression</span><p class="desc num">${S.attempts} réponse${plural(S.attempts, '', 's')} enregistrée${plural(S.attempts, '', 's')} sur cet appareil${S.lastBackup ? ', dernière sauvegarde le ' + new Date(S.lastBackup).toLocaleDateString('fr-FR') : ''}. La sauvegarde contient tes réponses, ta répétition espacée, tes notes, ton historique de sessions et (si tu veux) la base de QCM. L'iPad et le PC ne partagent rien : exporte d'un côté, puis importe en « Fusionner » de l'autre. Supprimer l'icône ou vider Safari efface tout.</p>
      <div style="display:grid;gap:12px"><button type="button" class="btn pri big block brk" id="exp">${ic('download')}Exporter tout (progression, historique, base)</button><button type="button" class="btn big block brk" id="expl">${ic('download')}Exporter la progression seule (léger)</button>${fileBtn('fbk', 'Importer une sauvegarde', '.json,application/json', 'upload')}</div><div id="bprev"></div></div></section>`)}
    ${pane('signal', `${reportsSetHTML()}`)}
    ${pane('avance', `<section class="grp">${setHead('Accès', '')}
      ${Shop.codeHTML()}</section>
    <section class="grp"><div class="setrow" id="errbox"><span class="lb">Journal des erreurs</span><p class="desc">Les 20 dernières erreurs techniques de cet appareil, chacune avec son code. Aucune donnée personnelle n'y figure. Copie le rapport pour le partager.</p><div id="errlist">${errListHTML()}</div><div class="row" style="gap:10px;flex-wrap:wrap"><button type="button" class="btn" id="errcopy">Copier le rapport</button><button type="button" class="btn" id="errclear">Vider le journal</button></div></div></section>
    <section class="grp"><div class="setrow"><span class="lb">Astuces</span><p class="desc">Une petite astuce sur l'accueil, et de temps en temps dans la bouche de Doudou.</p>${seg('p-tips', [['on', 'Afficher'], ['off', 'Masquer']], S.prefs.tips, '', 'Astuces')}</div></section>
    <section class="grp"><div class="setrow"><span class="lb">Remise à zéro</span><p class="desc">Efface la progression de cet appareil (réponses, répétition espacée, notes, cartes Vrai/Faux, quêtes, historique des sessions). La base de QCM, les réglages et les thèmes achetés sont conservés. Si la synchro est active, l'effacement s'applique aussi à tes autres appareils : pour n'effacer que celui-ci, désactive d'abord la synchro.</p><button type="button" class="btn ko big block" id="rst">Effacer ma progression</button></div></section>
        <p class="mut" style="margin-top:18px;font-size:16px">Stockage : ${S.mode === 'indexeddb' ? 'IndexedDB (fiable)' : '⚠ mémoire seulement (mode privé ?) : exporte souvent.'} · version 10</p>`)}
    </div></div></div>`;
  bindSettingsTabs(v); bindPrefRows(v); Reports.bindSettings(v); ColorUI.bind(v); bindErrors(v);
  bindSeg($('#p-tips'), x => setPref('tips', x));
  bindSeg($('#pt'), x => setPref('theme', x)); bindSeg($('#pn'), x => setPref('nav', x)); bindSeg($('#pm'), x => setPref('motion', x)); bindSeg($('#ps'), x => { setPref('sound', x); if (x === 'on') FX.chime('perfect'); }); bindSeg($('#pw'), x => setPref('swipe', x));
  const syncIntro = () => v.querySelectorAll('#iset .idep').forEach(r => r.classList.toggle('dis', S.prefs.intro === 'off'));
  bindSeg($('#pi'), x => { setPref('intro', x); syncIntro(); }); bindSeg($('#pil'), x => setPref('introLen', x)); bindSeg($('#pig'), x => setPref('introGate', x)); bindSeg($('#pis'), x => setPref('introSound', x));
  syncIntro(); $('#iprev').onclick = () => previewIntro();
  const fbox = v.querySelector('.fonts');
  fbox.addEventListener('click', e => { const b = e.target.closest('.fnt'); if (!b) return; fbox.querySelectorAll('.fnt').forEach(x => x.setAttribute('aria-checked', String(x === b))); setPref('font', b.dataset.v); });
  bindSeg($('#pnh'), x => setPref('navHide', x)); bindSeg($('#phs'), x => setPref('homeStyle', x));
  bindSeg($('#pdd'), x => { setPref('doudou', x); Doudou.place(currentRoute(), S.session); });
  const pab = $('#pab'); if (pab) bindSeg(pab, async x => {
    if (x === 'on' && 'Notification' in window && Notification.permission !== 'granted') { try { await Notification.requestPermission(); } catch (e) { /* refusé */ } }
    await setPref('appBadge', x); updateAppBadge(); toast(x === 'on' ? 'Pastille activée' : 'Pastille désactivée');
  });
  bindSeg($('#pfs'), x => setPref('fsize', x)); bindSeg($('#plh'), x => setPref('lh', x)); bindSeg($('#prs'), x => setPref('readScope', x)); bindSeg($('#pdf'), x => setPref('drawFinger', x));
  bindSync(v);
  Shop.bindSettings(v, () => { if (currentRoute() === 'settings') { const y = window.scrollY; viewSettings(); window.scrollTo(0, y); } });
  const sw = v.querySelector('.swatches');
  sw.addEventListener('click', e => { const b = e.target.closest('.swa'); if (!b || !Shop.isClassic()) return; sw.querySelectorAll('.swa').forEach(x => x.setAttribute('aria-checked', String(x === b))); setPref('accent', b.dataset.v); });
  sw.addEventListener('keydown', e => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; const bs = [...sw.querySelectorAll('.swa')], i = bs.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); const nx = bs[(i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length]; nx.focus(); nx.click(); });
  bindSeg($('#pret'), async x => {
    S.settings.retention = +x; S.settings.ts = Date.now(); await DB.kvSet('settings', S.settings);
    const states = replayState(await DB.getAll('attempts'), S.settings.examDate, S.settings.retention);
    await DB.transact([{ store: 'state', clear: true }, ...states.map(st => ({ store: 'state', put: st }))]); S.stats = new Map(states.map(st => [st.id, st])); MASTERY = null;
    toast(`Rétention visée : ${Math.round(+x * 100)} %. Dates de révision recalculées.`);
  });
  $('#ed').onchange = async e => { if (!e.target.value) return; S.settings.examDate = e.target.value; S.settings.ts = Date.now(); await DB.kvSet('settings', S.settings); updateFoot(); toast('Date enregistrée'); };
  bindFile('fbase', previewBase); bindFile('fcor', applyCorrections); bindFile('fbk', previewBackup);
  $('#exp').onclick = () => exportBackup(true); $('#expl').onclick = () => exportBackup(false);
  $('#khelp').onclick = () => ov.openHelp();
  let ask = false;
  $('#rst').onclick = async () => {
    if (!ask) { ask = true; $('#rst').textContent = 'Appuie encore pour confirmer'; return; }
    if ((await Sync.state()).on) await Sync.tomb({ resetTs: Date.now() }); // la remise à zéro se propage aux autres appareils synchronisés
    for (const st of ['attempts', 'state', 'notes', 'tf']) await DB.clear(st);
    for (const k of ['questsDone', 'focusLog', 'questsGen']) await DB.kvDel(k);
    await Playtime.reset();
    for (const x of S.sessions) await DB.sessDel(x.id); S.sessions = [];
    for (const k of ['lastExam', 'examSession', Guard.PARK_KEY, 'badgesSeen', 'raceWins']) await DB.kvDel(k);
    await DB.kvSet('pipe', { chapters: {}, ts: Date.now() }); // pipeline vidé (et non supprimé) : la version vide, plus récente, gagne aussi à la synchro
    await load();
    Cloud.afterLocalReset(); updateFoot(); toast('Progression effacée'); viewSettings();
  };
}

const readJSON = async f => JSON.parse(await f.text());

async function previewBase(file) {
  if (!file) return;
  let doc; try { doc = await readJSON(file); } catch (e) { Errors.log('E-IMP-FORMAT', 'json'); return toast('Fichier illisible (JSON invalide). ' + Errors.text('E-IMP-FORMAT')); }
  const r = validateBase(doc), box = $('#prev') || $('#view');
  const sc = r.items.filter(scorable).length, dup = r.items.filter(i => S.byId.has(i.id)).length;
  const html = `<div class="grp" id="pv"><div class="pad2"><h3>Aperçu avant import</h3>
    <p class="num">${r.items.length} QCM valides, ${sc} avec corrigé, ${dup} déjà présent${plural(dup, '', 's')} (mis à jour).</p>
    ${r.errors.length ? `<div class="alert"><b>${r.errors.length} problème${plural(r.errors.length, '', 's')}</b><br>${r.errors.slice(0, 6).map(esc).join('<br>')}${r.errors.length > 6 ? '<br>…' : ''}</div>` : ''}
    <button type="button" class="btn pri big block brk" id="doimp" ${r.items.length ? '' : 'disabled'}>Importer ${r.items.length} QCM</button></div></div>`;
  if ($('#pv')) $('#pv').remove();
  box.insertAdjacentHTML('beforeend', html);
  $('#doimp').onclick = async () => {
    const old = new Map(S.byId);
    const merged = r.items.map(it => { const o = old.get(it.id); return o && o.ksrc === 'claude' && !Array.isArray(it.key) ? o : it; });
    await DB.putMany('items', merged);
    await DB.kvSet('meta', { blocks: doc.blocks || S.blocks, chapters: (doc.tut && doc.tut.chapters) || S.chapters, exam: (r.errors.some(e => /"exam"/.test(e)) ? null : doc.exam) || S.examBlocks });
    await load(); updateFoot(); toast(`${merged.length} QCM importés`); go('home');
  };
}
async function applyCorrections(file) {
  if (!file) return;
  const r = parseCorrections(await file.text());
  const box = $('#prev'); let applied = 0, missing = 0; const upd = [];
  for (const c of r.corrections) {
    const it = S.byId.get(c.id); if (!it) { missing++; continue; }
    if (Array.isArray(it.key) && it.ksrc !== 'claude') continue; // ne jamais écraser un corrigé du Tutorat
    upd.push({ ...it, key: c.key, ksrc: 'claude' }); applied++;
  }
  if (upd.length) await DB.putMany('items', upd);
  await load();
  box.innerHTML = `<div class="grp" style="margin-top:12px"><div class="pad2"><p>${applied} correction${plural(applied, '', 's')} appliquée${plural(applied, '', 's')}, ${missing} id inconnu${plural(missing, '', 's')}${r.errors.length ? ', ' + r.errors.length + ' ligne(s) invalide(s)' : ''}. Les corrigés du Tutorat ne sont jamais écrasés.</p></div></div>`;
}
function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const stamp = () => new Date().toISOString().slice(0, 10);
async function exportBackup(includeBase = true) {
  try {
    const doc = buildBackup({ attempts: await DB.getAll('attempts'), state: await DB.getAll('state'), notes: await DB.getAll('notes'), settings: S.settings, lastExam: S.lastExam,
      sessions: S.sessions, pending: Guard.exportable(S.pending, S.parked), items: S.items, meta: await DB.kvGet('meta'), includeBase: includeBase !== false, ...Shop.backupData(includeBase !== false), ...(await extraBackup()) });
    download(`qcm-sauvegarde-${stamp()}${includeBase === false ? '-progression' : ''}.json`, JSON.stringify(doc), 'application/json');
    S.lastBackup = Date.now(); await DB.kvSet('lastBackup', S.lastBackup);
    toast(`Sauvegarde exportée : ${doc.attempts.length} réponse${plural(doc.attempts.length, '', 's')}, ${doc.sessions.length} session${plural(doc.sessions.length, '', 's')}`);
  } catch (e) { console.error(e); toast('Export impossible.'); }
}
// Données ajoutées par la version 5 (Vrai/Faux, quêtes, focus, Doudou, planning, vitrine).
async function extraBackup() {
  return { profile: (await DB.kvGet('profile')) || null, tf: await DB.getAll('tf'), questsDone: (await DB.kvGet('questsDone')) || [], focusLog: (await DB.kvGet('focusLog')) || [], reports: (await DB.kvGet('reports')) || [], chests: (await DB.kvGet('chests')) || [], doudou: (await DB.kvGet('doudou')) || null,
    plan: (await DB.kvGet('plan')) || null, pipe: (await DB.kvGet('pipe')) || null, showcase: { ids: (await DB.kvGet('showcase')) || [], ts: (await DB.kvGet('showcaseTs')) || 0 }, barColors: (await DB.kvGet('barColors')) || null, barPresets: (await DB.kvGet('barPresets')) || [], playtime: (await DB.kvGet('playtime')) || [] };
}
async function exportCSV() {
  download(`qcm-reponses-${stamp()}.csv`, toCSV(await DB.getAll('attempts'), S.byId), 'text/csv;charset=utf-8');
  toast('CSV exporté');
}
async function previewBackup(file) {
  if (!file) return;
  let doc; try { doc = await readJSON(file); } catch { return toast('Fichier illisible.'); }
  const r = validateBackup(doc); if (!r.ok) return toast(r.errors[0]);
  const d = describeBackup(doc), box = $('#bprev') || $('#view'), day = t => (t ? new Date(t).toLocaleDateString('fr-FR') : '—');
  const cur = { attempts: S.attempts, sessions: S.sessions.length };
  let mode = 'merge', armed = false;
  const draw = () => {
    box.innerHTML = `<div class="grp" id="bk"><div class="pad2"><h3>Aperçu de la sauvegarde</h3>
      <p class="num">${d.attempts} réponse${plural(d.attempts, '', 's')} (du ${day(d.first)} au ${day(d.last)}), ${d.sessions} session${plural(d.sessions, '', 's')}, ${d.notes} note${plural(d.notes, '', 's')} de page${d.items ? `, ${d.items} QCM` : ', sans la base de QCM'}${d.exam ? ', 1 examen en cours' : ''}.</p>
      <p class="mut num">Sur cet appareil : ${cur.attempts} réponse${plural(cur.attempts, '', 's')}, ${cur.sessions} session${plural(cur.sessions, '', 's')}.</p>
      ${seg('bkm', [['merge', 'Fusionner'], ['replace', 'Remplacer']], mode, 'full', 'Mode d\'import')}
      <p class="mut" style="margin:10px 0 14px">${mode === 'merge' ? "Ajoute ce qui manque (réponses, sessions, notes) sans rien supprimer. C'est le bon choix pour synchroniser l'iPad et le PC, ou pour récupérer une ancienne sauvegarde." : 'Remplace toute la progression de cet appareil par celle du fichier. Les réponses absentes du fichier seront perdues.'}</p>
      <button type="button" class="btn ${mode === 'replace' ? 'ko' : 'pri'} big block brk" id="dobk">${armed ? 'Appuie encore pour confirmer' : mode === 'merge' ? 'Fusionner avec ma progression' : 'Remplacer ma progression'}</button></div></div>`;
    bindSeg($('#bkm'), x => { mode = x; armed = false; draw(); });
    $('#dobk').onclick = async () => {
      if (mode === 'replace' && !armed) { armed = true; return draw(); }
      const local = { attempts: await DB.getAll('attempts'), notes: S.notes, sessions: S.sessions, settings: S.settings, meta: await DB.kvGet('meta'), lastExam: S.lastExam, pending: S.pending, byId: S.byId, examDate: S.settings.examDate, retention: S.settings.retention, ...Shop.localData(), ...(await extraBackup()) };
      const plan = planImport(doc, local, mode);
      // Tout est écrit en UNE transaction : si ça échoue, la progression actuelle reste intacte.
      try { await DB.transact(plan.ops); } catch (e) { console.error(e); return toast('Import impossible : ta progression actuelle est conservée.'); }
      await load(); Cloud.resetCursor(); updateFoot();
      toast(mode === 'merge' ? `Fusion terminée : +${plan.sum.attempts} réponse${plural(plan.sum.attempts, '', 's')}, +${plan.sum.sessions} session${plural(plan.sum.sessions, '', 's')}` : 'Sauvegarde restaurée');
      viewSettings();
    };
  };
  draw();
}

/* ---------- palette et raccourcis ---------- */
function commands() {
  const has = S.items.length > 0, c = [];
  const nav = (id, label, icon, k) => c.push({ label, icon, keys: k ? [MOD, k] : undefined, words: 'aller ouvrir ecran', run: () => go(id) });
  if (has) {
    c.push({ label: 'Lancer la séance du jour', icon: 'exam', keys: ['S'], words: 'revoir demarrer', run: () => { go('home'); setTimeout(() => { const b = $('#daily') || $('#ltiles [data-go="daily"]'); if (b && !b.disabled) b.click(); else toast('Aucun QCM à traiter.'); }, 0); } });
    c.push({ label: 'Démarrer un examen blanc', icon: 'exam', words: 'chrono concours', run: () => go('exam') });
  }
  NAV.forEach(([id, label, icon, k]) => nav(id, label, icon, k));
  if (has) c.push({ label: "Réviser mes erreurs", icon: 'errors', words: 'carnet', run: () => { S.sureOnly = false; go('errors'); } });
  c.push({ label: 'Ouvrir le groupe', icon: 'group', words: 'classement course amis collegues', run: () => go('group') });
  if (Cloud.me()) c.push({ label: 'Synchroniser avec le groupe', icon: 'upload', words: 'envoyer en ligne', run: async () => toast((await Cloud.sync()) ? 'Synchronisé' : Errors.text(Errors.classify({ code: Cloud.status().lastError }, 'CLD'))) });
  c.push({ label: 'Ouvrir mes statistiques', icon: 'stats', words: 'stats graphique progression', run: () => go('stats') });
  c.push({ label: 'Affronter un boss de chapitre', icon: 'boss', words: 'combat defi chapitre coffre', run: () => go('boss') });
  c.push({ label: 'Ouvrir mes coffres et mes gels de série', icon: 'gift', words: 'recompense loot gel serie', run: () => go('rewards') });
  c.push({ label: 'Signaler un bug ou une idée', icon: 'flag', words: 'bug erreur probleme suggestion feedback', run: () => go('settings/signal') });
  if (S.session && document.body.dataset.route === 'q' && S.session.list[S.session.i]) c.push({ label: 'Signaler une erreur dans ce QCM', icon: 'flag', words: 'flag drapeau erreur correction enonce', run: () => Reports.openFlag(S.session.list[S.session.i].id) });
  c.push({ label: 'Ouvrir l\'historique des sessions', icon: 'stats', words: 'reprendre supprimer sessions', run: () => go('stats/history') });
  c.push({ label: 'Exporter la progression', icon: 'download', words: 'sauvegarde backup', run: () => exportBackup(true) });
  c.push({ label: 'Exporter mes réponses (CSV)', icon: 'download', words: 'tableur excel donnees', run: exportCSV });
  c.push({ label: 'Importer une base de QCM', icon: 'upload', words: 'fichier json', run: () => { go('settings/donnees'); setTimeout(() => { const b = $('#p-fbase'); if (b) b.focus(); }, 30); } });
  c.push({ label: 'Voir les raccourcis clavier', icon: 'keyboard', keys: ['?'], words: 'aide', run: () => ov.openHelp() });
  c.push({ label: 'Ouvrir le guide et la FAQ', icon: 'help', words: 'aide faq guide question comprendre astuce tuto', run: () => go('guide') });
  c.push({ label: 'Ouvrir le gacha', icon: 'capsule', words: 'capsule tirage loot eclats', run: () => go('gacha') });
  for (const pg of Guide.PAGES) c.push({ label: `Guide : ${pg.title}`, icon: pg.icon, words: 'aide faq ' + pg.blurb, run: () => go('guide/' + pg.id) });
  [['auto', 'Auto'], ['dark', 'Sombre'], ['light', 'Clair']].forEach(([v, l]) => c.push({ label: `Thème : ${l}`, icon: 'settings', words: 'apparence couleur', run: () => { setPref('theme', v); if (currentRoute() === 'settings') viewSettings(); } }));
  [['auto', 'Auto'], ['side', 'Latérale'], ['bottom', 'Horizontale']].forEach(([v, l]) => c.push({ label: `Navigation : ${l}`, icon: 'settings', words: 'menu barre', run: () => { setPref('nav', v); if (currentRoute() === 'settings') viewSettings(); } }));
  ACCENTS.forEach(([id, l]) => c.push({ label: `Accent : ${l}`, icon: 'settings', words: 'couleur theme', run: () => { setPref('accent', id); if (currentRoute() === 'settings') viewSettings(); } }));
  [['auto', 'Auto'], ['full', 'Complètes'], ['reduced', 'Réduites']].forEach(([v, l]) => c.push({ label: `Animations : ${l}`, icon: 'settings', words: 'mouvement', run: () => { setPref('motion', v); if (currentRoute() === 'settings') viewSettings(); } }));
  [['on', 'activé'], ['off', 'désactivé']].forEach(([v, l]) => c.push({ label: `Glisser entre les écrans : ${l}`, icon: 'settings', words: 'swipe balayer tactile navigation doigt', run: () => { setPref('swipe', v); if (currentRoute() === 'settings') viewSettings(); } }));
  [['on', 'activés'], ['off', 'désactivés']].forEach(([v, l]) => c.push({ label: `Sons ${l}`, icon: 'settings', words: 'son audio bruit', run: () => { setPref('sound', v); if (currentRoute() === 'settings') viewSettings(); } }));
  c.push({ label: "Revoir l'intro d'ouverture", icon: 'bolt', words: 'animation ouverture opening flip pulse concours', run: () => previewIntro() });
  INTRO_OPTS.forEach(([v, l]) => c.push({ label: `Intro à l'ouverture : ${l}`, icon: 'settings', words: 'animation ouverture opening', run: () => { setPref('intro', v); if (currentRoute() === 'settings') viewSettings(); } }));
  c.push({ label: 'Voir mes récompenses (niveau, badges)', icon: 'stats', words: 'xp niveau badge medaille maitrise', run: () => go('rewards') });
  if (has) c.push({ label: 'Composer un entraînement', icon: 'train', words: 'chapitre bloc bibliotheque', run: () => go('train/pick') });
  if (has) { c.push({ label: 'Vrai / Faux éclair', icon: 'cards', words: 'cartes swipe rapide propositions', run: () => go('tf') }); c.push({ label: 'Mes pièges récurrents', icon: 'target', words: 'erreurs propositions piege', run: () => { S.errTab = 'traps'; go('errors'); } }); c.push({ label: 'Rechercher dans les QCM', icon: 'search', words: 'chercher mot texte enonce', run: () => go('search') }); c.push({ label: 'Mes QCM (favoris, notes, tuteur)', icon: 'star', words: 'favori etiquette note tuteur', run: () => { S.errTab = 'mine'; go('errors'); } }); }
  if (has) { c.push({ label: 'Ouvrir mon pipeline de révision', icon: 'target', words: 'pipeline etapes chapitre methode', run: () => go('pipe') }); c.push({ label: 'Ouvrir mon planning', icon: 'calendar', words: 'calendrier programme chapitres jour', run: () => go('plan') }); c.push({ label: 'Simulation concours', icon: 'target', words: 'examen conditions reelles grille', run: () => go('exam') }); c.push({ label: 'Imprimer mon carnet d\'erreurs (PDF)', icon: 'print', words: 'pdf imprimer export', run: () => { Print.setList(null); go('print/errors'); } }); }
  c.push({ label: S.prefs.navHide === 'on' ? 'Afficher le menu' : 'Masquer le menu', icon: 'settings', keys: [MOD, '\\'], words: 'barre laterale bandeau cacher plein ecran', run: () => setNavHidden(S.prefs.navHide !== 'on') });
  c.push({ label: S.prefs.homeStyle === 'launcher' ? 'Accueil classique' : 'Accueil en lanceur (tuiles animées)', icon: 'home', words: 'accueil tuiles lanceur menu', run: () => { setPref('homeStyle', S.prefs.homeStyle === 'launcher' ? 'classic' : 'launcher'); if (currentRoute() === 'home') viewHome(); } });
  c.push({ label: 'Mon profil (photo, bannière, statut)', icon: 'group', words: 'avatar pfp banniere statut profil gif dessin', run: () => go('profile') });
  c.push({ label: 'Mode focus (minuteur)', icon: 'clock', words: 'pomodoro concentration minuteur pause', run: openFocus });
  c.push({ label: "Ouvrir l'espace de Doudou", icon: 'heart', words: 'compagnon mascotte accessoires garde robe', run: () => go('doudou') });
  c.push({ label: 'Voir mes quêtes', icon: 'gift', words: 'missions defis quete', run: () => go('rewards') });
  c.push(...Shop.commands());
  return c;
}
const SHORTCUTS = () => [
  { group: 'Partout', rows: [{ label: 'Ouvrir la palette', keys: [MOD, 'K'] }, { label: 'Afficher cette aide', keys: ['?'] }, { label: 'Écran précédent ou suivant (tactile)', keys: ['Glisser ← →'] }, { label: 'Accueil, Entraîner, Examen, Carnet, Stats, Groupe, Réglages', keys: [MOD, '1 à 7'] }, { label: 'Récompenses, Boutique, Doudou', keys: [MOD, '8 9 0'] }, { label: 'Aller à un écran (alternative)', keys: ['G', 'puis H T E C S M B D P G R'] }] },
  { group: 'Accueil', rows: [{ label: 'Lancer la séance', keys: ['↵'] }, { label: 'Lancer la séance (alternative)', keys: ['S'] }, { label: 'Entraînement', keys: ['T'] }, { label: 'Examen blanc', keys: ['E'] }] },
  { group: 'Question', rows: [{ label: 'Cocher une proposition', keys: ['A', 'B', 'C', 'D', 'E'] }, { label: 'Barrer une proposition (ou appui long, clic droit)', keys: ['Maj', 'A à E'] }, { label: 'Surligneur', keys: ['H'] }, { label: 'Brouillon', keys: ['W'] }, { label: 'Certitude : doute, moyen, sûr', keys: ['1', '2', '3'] }, { label: 'Valider, puis question suivante', keys: ['↵'] }, { label: 'Question précédente ou suivante (examen)', keys: ['←', '→'] }, { label: 'Ma page TutAnat (après correction)', keys: ['P'] }, { label: 'Quitter', keys: ['Échap'] }] },
  { group: 'Palette', rows: [{ label: 'Naviguer, exécuter, fermer', keys: ['↑', '↓', '↵', 'Échap'] }] },
];
const ov = initOverlay({ getCommands: commands, getShortcuts: SHORTCUTS });

/* ---------- glisser entre les écrans (tactile) ---------- */
// Un glissement horizontal sur un écran du menu passe à l'écran voisin du menu. Désactivable dans Réglages.
// Jamais pendant une question, ni depuis un champ de saisie, un sélecteur, une zone qui défile en largeur, ni depuis le bord de l'écran (geste « retour » de Safari).
const SWIPE = { x: 0, y: 0, t: 0, ok: false };
const horizScroll = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.scrollWidth > e.clientWidth + 16 && /(auto|scroll)/.test(getComputedStyle(e).overflowX)) return true; } return false; };
document.addEventListener('touchstart', e => {
  const t = e.touches[0], tg = e.target;
  SWIPE.ok = e.touches.length === 1 && S.prefs.swipe !== 'off' && !ov.isOpen() && NAV.some(n => n[0] === document.body.dataset.route)
    && t.clientX > 28 && t.clientX < innerWidth - 28
    && !(tg.closest && tg.closest('input, textarea, select, [contenteditable], .seg, .swatches, canvas')) && !horizScroll(tg);
  SWIPE.x = t.clientX; SWIPE.y = t.clientY; SWIPE.t = Date.now();
}, { passive: true });
document.addEventListener('touchend', e => {
  if (!SWIPE.ok) return; SWIPE.ok = false;
  const t = e.changedTouches[0], dx = t.clientX - SWIPE.x, dy = t.clientY - SWIPE.y;
  if (Date.now() - SWIPE.t > 700 || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.7) return;
  const sel = window.getSelection && String(window.getSelection()); if (sel) return; // un texte est sélectionné : on laisse faire
  const i = NAV.findIndex(n => n[0] === document.body.dataset.route), j = i + (dx < 0 ? 1 : -1);
  if (i < 0 || j < 0 || j >= NAV.length) return;
  swipeDir = dx < 0 ? 1 : -1; go(NAV[j][0]);
}, { passive: true });
document.addEventListener('touchcancel', () => { SWIPE.ok = false; }, { passive: true });
// Bandeau du bas : glisser vers le bas pour le masquer, vers le haut depuis le bord pour le rappeler. Barre latérale : glisser depuis le bord gauche.
const NAVG = { y: 0, x: 0, from: '' };
document.addEventListener('touchstart', e => {
  const t = e.touches[0]; NAVG.x = t.clientX; NAVG.y = t.clientY;
  NAVG.from = e.target.closest && e.target.closest('#tabs') ? 'tabs' : (t.clientY > innerHeight - 28 ? 'bottom' : t.clientX < 22 ? 'left' : '');
}, { passive: true });
document.addEventListener('touchend', e => {
  if (!NAVG.from || ov.isOpen()) return; const t = e.changedTouches[0], dy = t.clientY - NAVG.y, dx = t.clientX - NAVG.x, sideMode = getComputedStyle($('#side')).display !== 'none' || (S.prefs.navHide === 'on' && (S.prefs.nav === 'side' || (S.prefs.nav === 'auto' && document.documentElement.hasAttribute('data-wide'))));
  if (NAVG.from === 'tabs' && dy > 50 && Math.abs(dy) > Math.abs(dx) * 1.5 && S.prefs.navHide !== 'on') setNavHidden(true);
  else if (NAVG.from === 'bottom' && dy < -40 && S.prefs.navHide === 'on' && !sideMode) setNavHidden(false);
  else if (NAVG.from === 'left' && dx > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && S.prefs.navHide === 'on' && sideMode) setNavHidden(false);
  NAVG.from = '';
}, { passive: true });

let gPending = 0;
const onBtn = t => !!(t && t.closest && t.closest('button, a, summary'));
function questionKey(e) {
  const s = S.session; if (!s) return;
  const k = e.key, exam = s.mode === 'exam', a = s.ans[s.i];
  if (k.length === 1 && e.shiftKey && LETTERS.includes(k.toUpperCase())) { e.preventDefault(); if (!(a.done && !exam)) { Study.toggleStrike(a, k.toUpperCase(), Q.qhost); saveExam(); persistSession(); } return; }
  if (k.length === 1 && LETTERS.includes(k.toUpperCase())) { e.preventDefault(); toggle(k.toUpperCase()); return; }
  if (k === 'h' || k === 'H') { e.preventDefault(); Study.setHl(!Study.hlOn()); return; }
  if (k === 'w' || k === 'W') { e.preventDefault(); Study.togglePad(); return; }
  if ((k === 'g' || k === 'G') && s.sim) { e.preventDefault(); toggleSheet(); return; }
  if (/^[123]$/.test(k) && !exam && !a.done) { e.preventDefault(); setConf(['doubt', 'mid', 'sure'][+k - 1]); return; }
  if (k === 'Enter') { if (onBtn(e.target)) return; e.preventDefault(); advance(); return; }
  if (k === 'Escape') { e.preventDefault(); quit(); return; }
  if ((k === 'p' || k === 'P') && a.done && !exam) { const i = $('.note-page'); if (i) { e.preventDefault(); const p = $('#panel'); if (p && !p.classList.contains('open')) { p.classList.add('open'); fitQuestion(); } i.focus(); i.select && i.select(); } return; }
  if (exam && k === 'ArrowLeft') { e.preventDefault(); if (!(s.sim && s.sim.noBack)) goTo(s.i - 1, -1); }
  else if (exam && k === 'ArrowRight') { e.preventDefault(); goTo(s.i + 1, 1); }
}
document.addEventListener('keydown', e => {
  if (ov.isOpen()) return;
  // Une boîte de dialogue (.focusov) est ouverte : Échap la ferme, et aucun raccourci n'agit derrière elle.
  // Sans fermeture dédiée, on simule un toucher sur le fond (chaque boîte le gère déjà) ; le signalement a son propre Échap.
  const fo = [...document.querySelectorAll('.focusov')].pop();
  if (fo) { if (e.key === 'Escape' && fo.id !== 'flagov') { e.preventDefault(); if (fo._close) fo._close(); else { fo.dispatchEvent(new MouseEvent('click', { bubbles: true })); if (fo.isConnected) fo.remove(); } } return; }
  const more = document.getElementById('more');
  if (more && !more.hidden && e.key === 'Escape') { e.preventDefault(); toggleMore(false); const b = document.getElementById('tabmore'); if (b) b.focus(); return; }
  const t = e.target, typing = t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable);
  const mod = e.metaKey || e.ctrlKey, key = e.key || '';
  if (!typing && !mod && Learn.tfKey(e)) return;
  if (mod && !e.altKey && key.toLowerCase() === 'k') { e.preventDefault(); ov.openPalette(); return; }
  if (mod && !e.altKey && /^[0-9]$/.test(key)) { const n = NAV.find(x => x[3] === key); if (n) { e.preventDefault(); go(n[0]); return; } }
  if (mod && !e.altKey && key === '\\') { e.preventDefault(); setNavHidden(S.prefs.navHide !== 'on'); return; }
  if (typing || mod || e.altKey || e.repeat) return;
  const r = currentRoute();
  if (key === '?') { e.preventDefault(); ov.openHelp(); return; }
  if (gPending && Date.now() - gPending < 1200) { gPending = 0; const n = NAV.find(x => x[4] === key.toLowerCase()); if (n) { e.preventDefault(); go(n[0]); return; } }
  if (key.toLowerCase() === 'g' && r !== 'q') { gPending = Date.now(); return; }
  if (r === 'q') return questionKey(e);
  const click = sel => { const b = $(sel); if (b && !b.disabled) { e.preventDefault(); b.click(); } };
  if (key === 'Enter') {
    if (onBtn(t)) return;
    if (r === 'home') click('#daily'); else if (r === 'train') click('#go'); else if (r === 'exam') click('#resume') || click('#start'); else if (r === 'result') click('#again');
  } else if (r === 'home' && S.items.length) {
    const lk = key.toLowerCase();
    if (lk === 's') click($('#daily') ? '#daily' : '#ltiles [data-go="daily"]'); else if (lk === 't') click('#gtrain'); else if (lk === 'e') click('#gexam');
  }
});

/* ---------- intro d'ouverture ---------- */
// Contenu personnel de l'intro : tes chapitres, des énoncés de ta base, ton J-X, ta série, ton niveau.
function introData() {
  const pool = S.items.filter(i => i.q && i.p && String(i.q).length < 240), out = [];
  for (let k = 0; k < 18 && pool.length; k++) {
    const it = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    out.push({ q: it.q, p: it.p, key: Array.isArray(it.key) ? it.key : [], tag: examName(it), ch: (it.tut && it.tut.name) || '' });
  }
  const ch = [...new Set(S.items.map(i => i.tut && i.tut.name).filter(Boolean))];
  for (let i = ch.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ch[i], ch[j]] = [ch[j], ch[i]]; }
  return { questions: out, chapters: ch.slice(0, 40), days: S.items.length ? examDays() : null, streak: streak(S.days), level: S.attempts ? level().n : 0 };
}
let introOn = false;
function startIntro(opts, preview = false) {
  let last = null; try { last = localStorage.getItem('qcm-intro-last'); } catch (e) { /* ignoré */ }
  const plan = introPlan(preview && S.prefs.intro === 'off' ? { ...S.prefs, intro: 'flip' } : S.prefs, { reduced: M.reduced(), last });
  if (!plan || introOn) { document.documentElement.removeAttribute('data-intro'); return null; }
  try { localStorage.setItem('qcm-intro-last', plan.kind); } catch (e) { /* ignoré */ }
  introOn = true;
  return runIntro(plan, opts).finally(() => { introOn = false; });
}
function previewIntro() {
  const back = document.activeElement;
  const p = startIntro({ data: introData() }, true);
  if (p) p.then(() => { if (back && back.focus && document.contains(back)) back.focus({ preventScroll: true }); });
}

/* ---------- démarrage ---------- */
// Temps de jeu : à quoi sert le temps passé en ce moment (répartition dans les statistiques).
function playMode() {
  const r = currentRoute();
  if (r === 'q') { const m = S.session && S.session.mode; return m === 'daily' || m === 'exam' ? m : 'train'; }
  if (r === 'tf') return 'tf';
  if (['learn', 'pipe', 'plan', 'cards', 'print'].includes(r)) return 'learn';
  if (r === 'train' || r === 'errors') return 'train';
  return 'autre';
}
// Examen solo : on note l'heure où l'app passe en arrière-plan. Si elle est fermée et rouverte, le temps d'absence n'est pas décompté.
function markPause(on) {
  const s = S.session; if (!s || s.mode !== 'exam' || s.race || s.finishing) return;
  if (s.sim && on && document.body.dataset.route === 'q') { s.sim.leaves = (s.sim.leaves || 0) + 1; if (s.sim.cur) { const now = Date.now(); s.sim.t[s.sim.cur] = (s.sim.t[s.sim.cur] || 0) + (now - (s.sim.enter || now)); s.sim.enter = now; } }
  s.pausedAt = on ? Date.now() : null; saveExam();
}
// Marché et administration : disponibles si le serveur du groupe a la mise à jour v7. Réconcilie les achats (remboursements, nouvel appareil) et les avis à l'accueil.
let marketAt = 0, lastJoined = null;
async function refreshMarket(force = false) {
  if (!Cloud.me()) { Market.setReady(false); S.groupNotice = null; return; }
  if (!force && Date.now() - marketAt < 5 * 60e3) return; marketAt = Date.now();
  try {
    const was = Market.enabled(), ok = await Cloud.serverV7(); Market.setReady(ok); if (!ok) return;
    if (!was && currentRoute() === 'shop') setTimeout(() => viewSection('shop'), 0); // l'onglet « Groupe » apparaît dès que le serveur est reconnu
    const [mine, st] = await Promise.all([Market.api.mine(), Market.api.state()]);
    await Shop.syncMarket(mine.bought || [], mine.sales || []); S.groupNotice = { rescue: st.rescue || null, help: st.open_help || 0, review: st.to_review || 0 };
  } catch (e) { /* hors connexion : on réessaiera */ }
}
// Contexte joint à un signalement de QCM : chapitre, bloc, source, ta réponse, la correction, l'écran.
function qctxFor(id) {
  const it = S.byId.get(id), s = S.session, c = { scr: document.body.dataset.route || '' };
  if (it) { if (it.tut && it.tut.ch) c.ch = it.tut.ch; if (it.blk) c.b = it.blk; if (it.src) c.src = it.src; if (Array.isArray(it.key)) c.ok = it.key; }
  if (s && s.list) { const i = s.list.findIndex(x => x.id === id), a = i >= 0 && s.ans && s.ans[i]; if (a && a.picked && a.picked.length) c.y = [...a.picked]; }
  const st = S.stats.get(id); if (st && st.last != null) c.last = st.last;
  return c;
}
window.addEventListener('hashchange', route);
(async () => {
  try { S.prefs = cleanPrefs(JSON.parse(localStorage.getItem('qcm-prefs') || '{}')); } catch (e) { /* valeurs par défaut */ }
  applyPrefs(); renderNav(); M.spotlight(document);
  // Intro d'ouverture : elle démarre tout de suite, pendant que la base se charge ; l'accueil s'affiche au moment où le logo s'y pose.
  let appReady; const readyP = new Promise(r => { appReady = r; });
  const intro = startIntro({ data: readyP.then(introData), beforeHandoff: () => readyP.then(() => { updateFoot(); route(); }) });
  initGroup({ S, $, esc, ic, toast, go, fmt, plural, colorFor, colVar, scorable, examTotal: () => examTotal(S.examBlocks), examMin: EXAM_MIN,
    pickRaceIds: (n = 0) => (n ? pickQuick(S.items, new Map(), n, Math.random, S.examBlocks) : pickExam(S.items, new Map(), Math.random, S.examBlocks)).map(i => i.id),
    startRace, levelFor, myXp: () => S.xp, onShell: () => { Duel.render().then(() => Duel.renderPeople()); Duel.renderJourney(); }, myWeek: () => (Date.now() < S.week.start + 7 * 864e5 ? S.week.n : 0), onRaceWin: noteRaceWin });
  initTrain({ S, $, esc, ic, go, toast, plural, colorFor, colVar, seg, bindSeg, startSession, mastery });
  Study.init({ S, DB, toast, ic, esc, buzz: FX.buzz, onNotes: () => {} });
  Plan.init({ S, DB, $, esc, ic, go, toast, scorable, onPlan: () => Sync.schedule(8000) });
  Pipe.init({ S, DB, $, esc, ic, go, toast, start: startSession, onChange: () => Sync.schedule(8000), onStep: ok => { if (ok) { Doudou.react('party'); FX.chime('badge'); checkBadges(); } } });
  Sync.init({ DB, rpc: Cloud.rpc, afterSync, items: () => S.items, onRestored: () => { if (!['q', 'tf'].includes(currentRoute())) location.reload(); }, onState: st => { S.syncSt = st; updateFoot(); const el = $('#syncst'); if (el && currentRoute() === 'settings') el.innerHTML = st.error ? `<b class="koc">${esc(Sync.errorText(st.error))}</b>` : `Synchronisé ${esc(ago(st.last))}.${st.size ? ` Copie en ligne : ${esc(Sync.sizeText(st.size))} sur 15 Mo.` : ''} Automatique à l'ouverture, après tes réponses et toutes les 5 minutes.`; } });
  Profile.init({ S, DB, $, esc, ic, toast, seg, bindSeg, level, onChange: () => Sync.schedule(8000) });
  Reports.init({ S, DB, esc, ic, toast, seg, bindSeg, version: '10', storageMode: DB.storageMode, qctx: qctxFor, onChange: () => { Sync.schedule(8000); if (currentRoute() === 'settings' && S.setTab === 'signal') viewSettings(); }, refreshSettings: () => { if (currentRoute() === 'settings') viewSettings(); } });
  Reports.start();
  Admin.init({ $, esc, ic, seg, bindSeg, toast, go, cloud: { me: Cloud.me, rotateToken: Cloud.rotateToken, serverV7: Cloud.serverV7 } });
  Duel.init({ S, DB, $, esc, ic, toast, fmt, seg, bindSeg, onBadges: () => checkBadges(), startDuel, badgeName: id => (BADGES.find(b => b.id === id) || {}).name || id,
    pickIds: n => pickQuick(S.items, new Map(), n, Math.random, S.examBlocks).map(i => i.id) });
  Doudou.init({ S, DB, esc, ic, toast, level, brainCtx, doAction: doudouAction, todayKey: () => dayKey(Date.now()), streakNow: () => streak(S.days), dueCount, reduced: () => M.reduced(),
    owns: id => Shop.ownsItem(id), canBuy: id => Shop.canBuyItem(id), wallet: () => Shop.wallet(), buyItem: id => Shop.buyItem(id), xpFor });
  Focus.init({ S, DB, ic, seg, bindSeg, setPref, reduced: M.reduced, openPanel: openFocus,
    onDone: e => { if (e.type === 'work') { celebrate('Session de focus terminée', `${e.mins} min · fais une vraie pause`, 'focus'); checkQuests(); checkBadges(); } else celebrate('Pause terminée', 'On repart pour une session ?', 'focus'); FX.buzz([30, 60, 30]); FX.chime('level'); Doudou.react('party'); } });
  Print.init({ S, DB, $, esc, ic, go, fmt, toast });
  Learn.init({ S, DB, $, esc, ic, go, toast, seg, bindSeg, fmt, scorable, startSession, addXp, FX, download, isFlagged: id => Reports.hasOpen(id),
    onTF: ok => { Doudou.onAnswer(ok ? 1 : 0); }, reviewItem: (it, back) => { if (it) { S.session = null; startReview(it, { picked: [], conf: null }, false, back); } }, printList: (kind, ids) => { Print.setList(ids); go('print/' + kind); } });
  Shop.init({ S, DB, $, esc, ic, toast, go, seg, bindSeg, setPref, applyPrefs, celebrate, currentRoute, isLight, quests: () => [...(S.questsDone || []), ...Loot.coinRecords(S.chests), ...Shop.marketGains(), ...Shop.seriesBonus()], level, reduced: M.reduced, answeredToday, eventData, tour: (n, f) => GuideUI.runTour(n, f), cloud: { enabled: Cloud.enabled, me: Cloud.me, call: Cloud.call }, onPurchase: () => {},
    rewards: () => ({ level: level(), badges: badgesNow(), m: mastery() }), bestStreak: () => Math.max(S.best, streak(S.days)) });
  const gctx = { S, esc, ic, toast, go, seg, bindSeg, celebrate, currentRoute, level, reduced: M.reduced, answeredToday, saveChests, tour: (n, f) => GuideUI.runTour(n, f), tipCtx, openKeys: () => ov.openHelp() };
  GachaUI.init(gctx, Shop); GuideUI.init(gctx);
  initHistory({ S, DB, $, esc, ic, toast, go, fmt, plural, colorFor, colVar, scorable, seg, bindSeg, streak, tutLabel, modeLabel: m => MODE_LABEL[m] || m,
    resumeSession, resumeExam, openSession, deleteSessions, exportCSV,
    trainChapter: ch => { Object.assign(S.filters, { chs: [ch], blks: [], q: '' }); go('train/opts'); },
    rewards: () => ({ level: level(), badges: badgesNow(), m: mastery() }), shopView: box => Shop.view(box), medal, extraRewards: box => renderLootSection(box), doudouName: () => Doudou.data().name || 'Doudou',
    doudouView: box => Doudou.renderSpace(box), questsState, saveShowcase: async ids => { S.showcase = ids.slice(0, 3); await DB.kvSet('showcase', S.showcase); await DB.kvSet('showcaseTs', Date.now()); Cloud.scheduleSync(1500); Sync.schedule(5000); },
    playtime: { summary: () => Playtime.summary(), series: n => Playtime.series(Playtime.records(), n), fmt: Playtime.fmt, flush: () => Playtime.flush() }, ptShared: () => !!Cloud.me() && Cloud.ptShare(),
    predict: async () => predict({ items: S.items, attempts: await DB.getAll('attempts'), blocks: S.examBlocks, scorable }), sessionDetails: id => sessionDetails(id), reviewItem: id => { const it = S.byId.get(id); if (it) startReview(it, { picked: [], conf: null }, false, 'stats'); } });
  try { await load(); } catch (e) { console.error(e); }
  try { await Cloud.init(id => { const it = S.byId.get(id); return it ? { blk: it.blk, ch: it.tut && it.tut.ch } : null; }); } catch (e) { console.error(e); }
  addEventListener('online', () => Cloud.scheduleSync(500));
  Cloud.subscribe(st => { if (st.joined !== lastJoined) { lastJoined = st.joined; refreshMarket(true); } }); refreshMarket(true);
  document.addEventListener('visibilitychange', () => { markPause(document.hidden); if (document.hidden) { if (S.syncSt && S.syncSt.on) Sync.syncNow(); } else { applyFreezes().catch(() => {}); refreshBrain(); refreshMarket(); Cloud.scheduleSync(800); updateAppBadge(); checkQuests(); if (S.syncSt && S.syncSt.on) Sync.schedule(1500); } });
  addEventListener('pagehide', () => markPause(true));
  Cloud.scheduleSync(1500);
  S.syncSt = await Sync.state(); // avant l'affichage : sinon Réglages propose de créer un code alors que l'appareil est relié
  appReady(); Learn.warmIndex(); updateAppBadge(); updateFoot();
  if (S.syncSt.on) Sync.schedule(2500);
  setInterval(() => { if (S.syncSt && S.syncSt.on && !document.hidden) Sync.schedule(0); }, 5 * 60000);
  setInterval(() => { if (Cloud.me() && !document.hidden) Cloud.scheduleSync(0); }, 5 * 60000); // temps de jeu envoyé au groupe régulièrement
  addEventListener('online', () => { Sync.schedule(1000); Duel.flush(); });
  Duel.flush();
  try { await Focus.load(); } catch (e) { console.error(e); }
  try { await Playtime.init({ DB, mode: playMode }); } catch (e) { console.error(e); }
  checkQuests(); refreshTipCtx();
  if (!intro) { updateFoot(); route(); }
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller; // un contrôleur existait déjà : le prochain changement est une mise à jour
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) showUpdateBar(); });
  }
})();

// Nouvelle version installée en arrière-plan : on le dit et on laisse recharger d'un clic (jamais de rechargement forcé en pleine question).
function showUpdateBar() {
  if (document.getElementById('updbar')) return;
  const b = document.createElement('div'); b.id = 'updbar'; b.className = 'updbar'; b.setAttribute('role', 'status');
  b.innerHTML = `<span>Nouvelle version installée.</span><button type="button" class="btn pri" id="updgo">Recharger</button><button type="button" class="linkbtn" id="updlater">Plus tard</button>`;
  document.body.appendChild(b);
  b.querySelector('#updgo').onclick = () => location.reload(); b.querySelector('#updlater').onclick = () => b.remove();
}
// Erreurs inattendues : consignées (code + lieu, sans donnée personnelle) dans le journal des erreurs.
window.addEventListener('error', e => { Errors.log('E-APP-JS', `${e.message || ''} ${String(e.filename || '').split('/').pop()}:${e.lineno || 0}`); });
window.addEventListener('unhandledrejection', e => { const c = Errors.classify(e.reason, 'GEN'); Errors.log(c === 'E-GEN-UNKNOWN' ? 'E-APP-PROMISE' : c, String((e.reason && (e.reason.message || e.reason.code)) || e.reason || '')); });
