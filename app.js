import * as DB from './db.js';
import { LETTERS, fautes, scoreFromFautes, fmt } from './scoring.js';
import { next as nextState, daysUntil } from './scheduler.js';
import { validateBase, parseCorrections } from './validate.js';
import { buildBackup, validateBackup, describeBackup, planImport } from './backup.js';
import { replayState, toCSV } from './analytics.js';
import { initHistory, viewStats } from './history.js';
import { pickExam, todayPlan, buildDaily, filterItems, scorable, examTotal, EXAM_BLOCKS } from './select.js';
import { ic, flame } from './icons.js';
import * as M from './motion.js';
import { initOverlay } from './palette.js';
import { dayKey, activeDays, streak, lastDays, doneToday } from './stats.js';
import * as Cloud from './cloud.js';
import { initGroup, viewGroup, stopGroup, mountRaceBar, mountRaceRanking, raceBanner } from './group.js';

const DEFAULT_EXAM = '2027-01-15';
const EXAM_MIN = 45;
const $ = s => document.querySelector(s);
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
const PREF_OPTS = { theme: ['auto', 'dark', 'light'], accent: ACCENTS.map(a => a[0]), nav: ['auto', 'side', 'bottom'], motion: ['auto', 'full', 'reduced'] };
const DEF_PREFS = { theme: 'auto', accent: 'glace', nav: 'auto', motion: 'auto' };
const cleanPrefs = p => { const o = { ...DEF_PREFS }; for (const k in PREF_OPTS) if (p && PREF_OPTS[k].includes(p[k])) o[k] = p[k]; return o; };

const S = {
  items: [], byId: new Map(), stats: new Map(), notes: new Map(), blocks: {}, chapters: [], examBlocks: EXAM_BLOCKS,
  settings: { examDate: DEFAULT_EXAM }, session: null, pending: null, mode: 'indexeddb', lastExam: null, lastBackup: null, attempts: 0,
  prefs: { ...DEF_PREFS }, sessions: [], days: new Set(), todayDaily: 0, allBlocks: false, sureOnly: false,
  filters: { blk: 'all', ch: 0, src: 'all', n: 20, unseen: false, weak: false },
};
let timerId = null;
const Q = { qhost: null, revealing: false, revealTimer: 0, busy: false, asked: false };

function applyPrefs() {
  const d = document.documentElement, p = S.prefs;
  if (p.theme === 'auto') delete d.dataset.theme; else d.dataset.theme = p.theme;
  d.dataset.accent = p.accent; d.dataset.nav = p.nav;
  if (p.motion === 'auto') delete d.dataset.motion; else d.dataset.motion = p.motion;
  M.setMotion(p.motion);
  const light = p.theme === 'light' || (p.theme === 'auto' && matchMedia('(prefers-color-scheme: light)').matches);
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = light ? '#F6F7F9' : '#0D0F12';
}
async function setPref(k, v) {
  if (!PREF_OPTS[k] || !PREF_OPTS[k].includes(v)) return;
  S.prefs[k] = v; applyPrefs();
  try { localStorage.setItem('qcm-prefs', JSON.stringify(S.prefs)); } catch (e) { /* stockage local indisponible : on garde la valeur en mémoire */ }
  try { await DB.kvSet('prefs', S.prefs); } catch (e) { console.error(e); }
}
const wideMQ = matchMedia('(min-width: 1000px)');
const syncWide = () => document.documentElement.toggleAttribute('data-wide', wideMQ.matches);
if (wideMQ.addEventListener) wideMQ.addEventListener('change', syncWide); syncWide();
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', applyPrefs);

/* ---------- utilitaires ---------- */
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600); }
const say = msg => { const s = $('#sr'); if (s) { s.textContent = ''; setTimeout(() => { s.textContent = msg; }, 30); } };
const tutLabel = it => {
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

/* ---------- chargement ---------- */
async function load() {
  S.mode = await DB.open();
  S.items = await DB.getAll('items');
  S.items.sort((a, b) => a.id.localeCompare(b.id));
  S.byId = new Map(S.items.map(i => [i.id, i]));
  S.stats = new Map((await DB.getAll('state')).map(s => [s.id, s]));
  S.notes = new Map((await DB.getAll('notes')).map(n => [n.id, n]));
  S.settings = Object.assign({ examDate: DEFAULT_EXAM }, (await DB.kvGet('settings')) || {});
  S.lastExam = (await DB.kvGet('lastExam')) || null;
  S.lastBackup = (await DB.kvGet('lastBackup')) || null;
  const att = await DB.getAll('attempts');
  S.attempts = att.length; S.days = activeDays(att); S.todayDaily = doneToday(att);
  const meta = await DB.kvGet('meta');
  if (meta) { S.blocks = meta.blocks || {}; S.chapters = meta.chapters || []; S.examBlocks = meta.exam || EXAM_BLOCKS; }
  S.sessions = await DB.sessAll();
  const saved = await DB.kvGet('examSession');
  S.pending = saved && saved.endAt ? saved : null;
  let hasLocal = false; try { hasLocal = !!localStorage.getItem('qcm-prefs'); } catch (e) { /* ignoré */ }
  const kp = hasLocal ? null : await DB.kvGet('prefs'); if (kp) { S.prefs = cleanPrefs(kp); applyPrefs(); try { localStorage.setItem('qcm-prefs', JSON.stringify(S.prefs)); } catch (e) { /* ignoré */ } }
}

/* ---------- navigation ---------- */
const NAV = [['home', 'Accueil', 'home', '1', 'h'], ['train', 'Entraîner', 'train', '2', 't'], ['exam', 'Examen', 'exam', '3', 'e'], ['errors', 'Carnet', 'errors', '4', 'c'], ['stats', 'Stats', 'stats', '5', 's'], ['group', 'Groupe', 'group', '6', 'g'], ['settings', 'Réglages', 'settings', '7', 'r']];
function renderNav() {
  $('#side').innerHTML = `<div class="brand"><span class="glyph">${ic('check', { size: 18, w: 2.6 })}</span><span>QCM</span></div>
    ${NAV.map(([id, label, icon, k]) => `<a class="nv spot brk" href="#/${id}" data-t="${id}"><span class="chip">${ic(icon)}</span><span class="lbl">${label}</span><kbd>${MOD} ${k}</kbd></a>`).join('')}
    <div class="side-sp"></div><div class="side-foot" id="sidefoot"></div>`;
  $('#tabs').innerHTML = NAV.map(([id, label, icon]) => `<a class="tab brk" href="#/${id}" data-t="${id}">${ic(icon, { size: 26 })}<span>${label}</span></a>`).join('');
  updateFoot();
}
function updateFoot() {
  const f = $('#sidefoot'); if (!f) return;
  const d = examDays(), st = streak(S.days);
  f.innerHTML = `<span class="num">${d >= 0 ? 'J-' + d : 'Terminé'}</span><span class="row" style="gap:6px">${st ? flame(16) : ''}<span class="num">${st} j</span></span>`;
}
const currentRoute = () => (location.hash.replace(/^#\/?/, '') || 'home').split('/')[0];
function route() {
  const h = location.hash.replace(/^#\/?/, '') || 'home';
  const [name, arg] = h.split('/');
  const V = { home: viewHome, train: viewTrain, exam: viewExam, errors: viewErrors, stats: viewStats, group: viewGroup, settings: viewSettings, q: viewQuestion, result: viewResult };
  const view = V[name] ? name : 'home';
  document.body.dataset.route = view;
  const active = view === 'q' ? (S.session ? S.session.tab : 'train') : view === 'result' ? (S.session ? S.session.tab : 'home') : view;
  document.querySelectorAll('#tabs a, #side a').forEach(a => { const on = a.dataset.t === active; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  clearInterval(timerId); endReveal(); stopGroup();
  V[view](arg);
  window.scrollTo(0, 0);
  const main = $('#view'); if (main) main.focus({ preventScroll: true });
}
const go = h => { if (location.hash === '#/' + h) route(); else location.hash = '#/' + h; };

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
    <p class="mut">Importe ton fichier <b>qcm-base.json</b> (il reste sur cet appareil, jamais en ligne).</p>
    <p style="margin-top:14px"><button type="button" class="btn pri big block brk" id="p-fbase">${ic('upload')}Choisir le fichier</button><input id="fbase" type="file" accept=".json,application/json" hidden></p><div id="prev"></div></div></div>`;
}
function resumeCard() {
  const rows = S.sessions.filter(x => x.status === 'active').sort((a, b) => b.updatedTs - a.updatedTs).map(x => ({ id: x.id, t: MODE_LABEL[x.mode] || x.mode, ts: x.updatedTs, a: x.answered, m: x.max }));
  if (S.pending && S.pending.endAt) rows.unshift({ id: 'pending-exam', t: S.pending.race ? 'Course' : 'Examen en cours', ts: S.pending.startTs, a: Object.values(S.pending.picked || {}).filter(p => p && p.length).length, m: (S.pending.ids || []).length });
  if (!rows.length) return '';
  const when = t => new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return `<section class="grp" id="resume"><div class="ghead"><span>À reprendre</span><a href="#/stats/history">Historique</a></div>${rows.slice(0, 3).map(r => `<button type="button" class="tr spot rsrow" data-id="${esc(r.id)}" style="grid-template-columns:minmax(0,1fr) auto"><span class="rs1"><b>${esc(r.t)}</b><small class="mut">${esc(when(r.ts))} · ${r.a}/${r.m} répondues</small></span><span class="badge wa">Reprendre</span></button>`).join('')}</section>`;
}
function viewHome() {
  const v = $('#view'), n = scorables().length;
  if (!S.items.length) { v.innerHTML = `<div class="page"><h1>QCM Trainer</h1>${importCard()}</div>`; bindFile('fbase', previewBase); return; }
  const first = M.once('home');
  const d = examDays(), plan = todayPlan(S.items, S.stats, d), bs = blockStats();
  const need = Object.entries(bs).map(([b, o]) => ({ b, ...o, avg: o.seen ? o.sum / o.seen : null })).sort((a, b) => (a.avg ?? -1) - (b.avg ?? -1) || b.total - a.total);
  const shown = S.allBlocks ? need : need.slice(0, 4);
  const dailyN = plan.due.length + plan.newQuota, done = S.todayDaily, total = done + dailyN;
  const sure = [...S.stats.values()].filter(s => s.lastConf === 'sure' && s.last < 1).length;
  const backupDue = S.attempts > 0 && (!S.lastBackup || Date.now() - S.lastBackup > 7 * 864e5);
  const nseg = Math.min(total, 40), fill = total ? Math.round(done / total * nseg) : 0;
  const days = lastDays(S.days, 7), st = streak(S.days);
  const dateLong = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  v.innerHTML = `<div class="page wide">
    <h1>Aujourd'hui</h1>
    <p class="sub">${esc(dateLong.charAt(0).toUpperCase() + dateLong.slice(1))}, ${d >= 0 ? `examen dans ${d} jour${plural(d, '', 's')}` : 'examen terminé'}</p>
    ${backupDue ? `<div class="alert">Pense à sauvegarder ta progression. <a href="#/settings">Exporter</a></div>` : ''}
    ${resumeCard()}
    <div class="cols"><div>
      <section class="grp spot"><div class="ghead"><span>Séance du jour</span><span class="num">${done} faite${plural(done, '', 's')} aujourd'hui</span></div>
        <div class="sess"><div class="n19">${dailyN}<small>QCM</small></div>
          <div class="meta"><div><span class="dot" style="background:var(--wa)"></span>${plan.due.length} à revoir</div><div><span class="dot" style="background:var(--acc)"></span>${plan.newQuota} nouveau${plural(plan.newQuota, '', 'x')}</div></div></div>
        ${nseg ? `<div style="padding:0 22px"><div class="segs" aria-hidden="true">${Array.from({ length: nseg }, (_, i) => `<b class="${i < fill ? 'on' : ''}"></b>`).join('')}</div></div>` : ''}
        <div class="acts"><button class="btn pri brk ${first ? 'sheen' : ''}" id="daily" ${dailyN ? '' : 'disabled'}>Lancer la séance<kbd>↵</kbd></button>
          <button class="btn brk" id="gtrain">Entraîner<kbd>T</kbd></button><button class="btn brk" id="gexam">Examen blanc<kbd>E</kbd></button></div></section>
      <section class="grp stats"><div><label>Examen</label><b id="jn">${d >= 0 ? 'J-' + d : 'Terminé'}</b></div>
        <div><label>Série</label><b>${st}<small> jour${plural(st, '', 's')}</small></b><div class="days" aria-label="7 derniers jours">${days.map(x => `<i class="${x ? 'on' : ''}"></i>`).join('')}</div></div>
        <div><label>Dernier blanc</label><b>${S.lastExam ? fmt(S.lastExam.score) : '—'}${S.lastExam ? `<small> / ${S.lastExam.max}</small>` : ''}</b></div></section>
      ${sure ? `<div class="alert"><b>${sure}</b> erreur${plural(sure, '', 's')} où tu étais « sûr de toi » : à traiter en priorité. <a href="#/errors">Voir le carnet</a></div>` : ''}
    </div><div>
      <section class="grp"><div class="tbl" role="table" aria-label="Progression par bloc">
        <div class="tr th" role="row"><span>Bloc</span><span class="r">Vus</span><span>Moyenne</span><span class="r"></span></div>
        ${shown.map((o, i) => { const pct = o.avg == null ? 0 : Math.round(o.avg * 100), c = o.avg == null ? '' : colorFor(o.avg);
          return `<div class="tr spot" role="row"><span><i class="dot" style="background:${colVar(c)}"></i><b>${esc(S.blocks[o.b] || o.b)}</b></span><span class="r">${o.seen}/${o.total}</span>
            <div class="pb" style="--c:${colVar(c)}" data-p="${pct / 100}"><i style="--i:${i};${first ? '' : `--p:${pct / 100}`}"></i></div><span class="r" style="color:${o.avg == null ? 'var(--mut)' : colVar(c)}">${o.avg == null ? '—' : pct + ' %'}</span></div>`; }).join('')}
        ${need.length > 4 ? `<div class="linkrow"><button class="linkbtn" id="allb">${S.allBlocks ? 'Voir moins' : `Tous les blocs (${need.length})`}</button></div>` : ''}
      </div></section>
    </div></div>
    <p class="mut" style="margin-top:22px;font-size:16px">${n} QCM notés, ${imgCount()} sur schéma exclus (images absentes de la base), ${S.items.filter(i => !Array.isArray(i.key)).length} sans corrigé.</p></div>`;
  raceBanner(v.querySelector('.page'));
  v.querySelectorAll('.rsrow').forEach(b => b.onclick = () => (b.dataset.id === 'pending-exam' ? resumeExam() : resumeSession(b.dataset.id)));
  $('#daily').onclick = () => startSession('daily', buildDaily(plan), 'home');
  $('#gtrain').onclick = () => go('train');
  $('#gexam').onclick = () => go('exam');
  const ab = $('#allb'); if (ab) ab.onclick = () => { S.allBlocks = !S.allBlocks; viewHome(); };
  if (first) {
    requestAnimationFrame(() => requestAnimationFrame(() => v.querySelectorAll('.pb').forEach(p => p.firstElementChild.style.setProperty('--p', p.dataset.p))));
    if (d >= 0) M.countTo($('#jn'), d, { fmtFn: x => 'J-' + Math.round(x) });
  }
}

/* ---------- ENTRAÎNEMENT ---------- */
function viewTrain() {
  const v = $('#view');
  if (!S.items.length) return go('home');
  const F = S.filters, blocks = Object.entries(S.blocks).filter(([b]) => b !== 'inconnu');
  if (F.blk !== 'all' && !blocks.some(([b]) => b === F.blk)) F.blk = 'all';
  v.innerHTML = `<div class="page"><h1>Entraînement</h1><p class="sub">Choisis ce que tu veux travailler.</p><section class="grp"><div class="pad2">
    <label class="f" for="fb">Bloc</label><select id="fb"><option value="all">Tous les blocs</option>${blocks.map(([b, l]) => `<option value="${esc(b)}">${esc(l)}</option>`).join('')}</select>
    <label class="f" for="fc">Chapitre du TutAnat</label><select id="fc"><option value="0">Tous</option>${S.chapters.map(c => `<option value="${c.n}">Ch${c.n}, ${esc(c.name)}</option>`).join('')}</select>
    <label class="f">Source</label>${seg('fs', [['all', 'Tout'], ['annales', 'Annales'], ['eb', 'Examens blancs']], F.src, 'full', 'Source')}
    <label class="f">Nombre de QCM</label>${seg('fn', [['10', '10'], ['20', '20'], ['36', '36'], ['0', 'Tous']], String(F.n), 'full', 'Nombre de QCM')}
    <div style="margin-top:8px"><label class="chk"><span>Pas encore vus</span><input type="checkbox" class="sw" id="fu"></label>
    <label class="chk"><span>Seulement mes erreurs</span><input type="checkbox" class="sw" id="fw"></label></div>
    <p class="mut num" id="cnt" style="margin:12px 0"></p><button class="btn pri big block brk" id="go">Commencer<kbd>↵</kbd></button></div></section></div>`;
  $('#fb').value = F.blk; $('#fc').value = String(F.ch); $('#fu').checked = F.unseen; $('#fw').checked = F.weak;
  const get = () => ({ blk: F.blk, ch: F.ch, src: F.src, unseen: F.unseen, weak: F.weak });
  const upd = () => { const c = filterItems(S.items, get(), S.stats).length; $('#cnt').textContent = `${c} QCM correspondent.`; $('#go').disabled = !c; };
  $('#fb').onchange = e => { F.blk = e.target.value; upd(); }; $('#fc').onchange = e => { F.ch = +e.target.value || 0; upd(); };
  $('#fu').onchange = e => { F.unseen = e.target.checked; upd(); }; $('#fw').onchange = e => { F.weak = e.target.checked; upd(); };
  bindSeg($('#fs'), x => { F.src = x; upd(); }); bindSeg($('#fn'), x => { F.n = +x; });
  upd();
  $('#go').onclick = () => {
    let list = filterItems(S.items, get(), S.stats);
    list = list.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    if (F.n) list = list.slice(0, F.n);
    startSession('train', list, 'train');
  };
}

/* ---------- SESSIONS ---------- */
function startSession(mode, list, tab) {
  if (!list.length) return toast('Aucun QCM à traiter.');
  S.session = { id: newId(), createdTs: Date.now(), mode, tab, list, i: 0, ans: list.map(() => ({ picked: [], conf: null, done: false, score: null })), startTs: Date.now() };
  go('q');
}
async function startExamSession(list, saved) {
  // On ne garde que les QCM encore présents dans la base, et on construit list et ans à partir des MÊMES ids
  // (sinon les réponses se décalent d'une question quand un QCM a disparu).
  const ids = saved ? saved.ids.filter(id => S.byId.has(id)) : [];
  if (saved && !ids.length) { await DB.kvDel('examSession'); S.pending = null; toast('Examen en cours introuvable dans la base : il a été abandonné.'); return go('exam'); }
  S.session = saved ? {
    mode: 'exam', tab: 'exam', list: ids.map(id => S.byId.get(id)), i: 0, startTs: saved.startTs, race: saved.race || null, id: saved.sid || newId(), createdTs: saved.createdTs || saved.startTs,
    // Examen solo repris après une fermeture : le temps passé hors de l'app n'est pas décompté. Une course, elle, suit l'horloge du serveur.
    endAt: saved.endAt + (saved.pausedAt && !saved.race ? Math.max(0, Date.now() - saved.pausedAt) : 0),
    ans: ids.map(id => ({ picked: (saved.picked && saved.picked[id]) || [], conf: null, done: false, score: null })),
  } : {
    mode: 'exam', tab: 'exam', list, i: 0, startTs: Date.now(), endAt: Date.now() + EXAM_MIN * 60000, id: newId(), createdTs: Date.now(),
    ans: list.map(() => ({ picked: [], conf: null, done: false, score: null })),
  };
  saveExam(); go('q');
}
const saveExam = () => {
  const s = S.session; if (!s || s.mode !== 'exam') return;
  const picked = {}; s.list.forEach((it, k) => picked[it.id] = s.ans[k].picked);
  const rec = { ids: s.list.map(i => i.id), picked, startTs: s.startTs, endAt: s.endAt, race: s.race || null, sid: s.id, createdTs: s.createdTs, pausedAt: s.pausedAt || null };
  S.pending = rec; // toujours à jour : « Reprendre » repart des dernières réponses, pas de celles du chargement de la page
  DB.kvSet('examSession', rec).catch(e => console.error(e));
};
const newId = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// Sauvegarde automatique de la session en cours (hors examen, qui a sa propre sauvegarde) : fermer la fenêtre = mise en pause.
function persistSession(final = false) {
  const s = S.session; if (!s || !s.id || s.mode === 'review' || (s.mode === 'exam' && !final)) return Promise.resolve();
  const touched = s.ans.some(a => a.done || a.picked.length);
  if (!touched) { if (S.sessions.some(x => x.id === s.id)) return dropSession(s.id); return Promise.resolve(); }
  const done = s.ans.filter(a => a.done), complete = final || done.length === s.list.length;
  const rec = { kind: 'session', id: s.id, mode: s.mode, tab: s.tab, race: !!s.race, ids: s.list.map(i => i.id), i: s.i, createdTs: s.createdTs || s.startTs, updatedTs: Date.now(),
    ans: s.ans.map(a => ({ p: a.picked.slice(), c: a.conf || null, d: a.done ? 1 : 0, s: a.score, f: a.fautes })), answered: s.mode === 'exam' ? s.ans.filter(a => a.picked.length).length : done.length,
    status: complete ? 'done' : 'active', score: done.reduce((t, a) => t + (a.score || 0), 0), max: s.list.length };
  if (s.mins != null) rec.mins = s.mins;
  const k = S.sessions.findIndex(x => x.id === s.id); if (k >= 0) S.sessions[k] = rec; else S.sessions.push(rec);
  return DB.sessPut(rec).catch(e => console.error(e));
}
async function dropSession(id) { S.sessions = S.sessions.filter(x => x.id !== id); try { await DB.sessDel(id); } catch (e) { console.error(e); } }

async function resumeSession(id) {
  const rec = S.sessions.find(x => x.id === id); if (!rec) return toast('Session introuvable.');
  const keep = rec.ids.map((qid, k) => [qid, k]).filter(([qid]) => S.byId.has(qid));
  if (!keep.length) { await dropSession(id); toast('Les QCM de cette session ne sont plus dans la base : elle a été supprimée.'); return go('stats/history'); }
  const list = keep.map(([qid]) => S.byId.get(qid));
  const ans = keep.map(([, k]) => { const a = rec.ans[k] || {}; return { picked: (a.p || []).slice(), conf: a.c || null, done: !!a.d, score: a.s == null ? null : a.s, fautes: a.f }; });
  let i = keep.findIndex(([, k]) => k === rec.i); if (i < 0) i = 0;
  if (ans[i].done) { const f = ans.findIndex(a => !a.done); if (f >= 0) i = f; }
  S.session = { id, createdTs: rec.createdTs, mode: rec.mode, tab: rec.tab || 'train', list, i, ans, startTs: Date.now() };
  if (ans.every(a => a.done)) { await persistSession(true); return go('result'); }
  go('q');
}
// Rouvre le bilan d'une session terminée.
function openSession(id) {
  const rec = S.sessions.find(x => x.id === id); if (!rec) return toast('Session introuvable.');
  const keep = rec.ids.map((qid, k) => [qid, k]).filter(([qid]) => S.byId.has(qid));
  if (!keep.length) return toast('Les QCM de cette session ne sont plus dans la base.');
  S.session = { id, mode: rec.mode, tab: 'stats', fromHistory: true, mins: rec.mins, list: keep.map(([qid]) => S.byId.get(qid)), i: 0, startTs: Date.now(),
    ans: keep.map(([, k]) => { const a = rec.ans[k] || {}; return { picked: (a.p || []).slice(), conf: a.c || null, done: !!a.d, score: a.s == null ? 0 : a.s, fautes: a.f || 0 }; }) };
  go('result');
}
const resumeExam = () => { if (S.pending) startExamSession(null, S.pending); };
// Supprime des sessions de l'historique. withAnswers : retire aussi leurs réponses de la progression (la répétition espacée est recalculée).
async function deleteSessions(ids, { withAnswers = false } = {}) {
  try {
    for (const id of ids) { if (id === 'pending-exam') { await DB.kvDel('examSession'); S.pending = null; } else await dropSession(id); }
    if (S.session && (ids.includes(S.session.id) || (ids.includes('pending-exam') && S.session.mode === 'exam'))) S.session = null;
    if (withAnswers) {
      const set = new Set(ids), n = await DB.deleteAttemptsWhere(a => a.sid && set.has(a.sid));
      const states = replayState(await DB.getAll('attempts'), S.settings.examDate);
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
  S.session = { id: newId(), createdTs: Date.now(), mode: 'exam', tab: 'exam', list, i: 0, startTs: race.start_at - offset, endAt: race.end_at - offset, race: race.id,
    ans: list.map(() => ({ picked: [], conf: null, done: false, score: null })) };
  S.pending = null; saveExam(); go('q');
}

function viewExam() {
  const v = $('#view');
  if (!S.items.length) return go('home');
  const hasPending = S.pending && S.pending.endAt, tot = examTotal(S.examBlocks);
  v.innerHTML = `<div class="page"><h1>Examen blanc</h1><p class="sub num">${tot} QCM en ${EXAM_MIN} minutes, répartis par bloc comme au concours.</p>
    <section class="grp"><div class="pad2"><p class="mut">Pas de correction avant la fin. Barème : 0 faute = 1, 1 faute = 0,5, 2 fautes = 0,2, 3 fautes ou plus = 0.</p>
    <div style="margin-top:16px;display:grid;gap:12px">${hasPending ? `<button class="btn pri big block brk" id="resume">Reprendre l'examen en cours<kbd>↵</kbd></button><button class="btn big block" id="drop">Abandonner et recommencer</button>`
      : `<button class="btn pri big block brk" id="start">Démarrer le chrono<kbd>↵</kbd></button>`}</div></div></section>
    ${S.lastExam ? `<p class="mut num" style="margin-top:16px">Dernier résultat : ${fmt(S.lastExam.score)} / ${S.lastExam.max} le ${new Date(S.lastExam.ts).toLocaleDateString('fr-FR')}.</p>` : ''}</div>`;
  const fresh = () => startExamSession(pickExam(S.items, S.stats, Math.random, S.examBlocks));
  if (hasPending) {
    $('#resume').onclick = () => startExamSession(null, S.pending);
    $('#drop').onclick = async () => { await DB.kvDel('examSession'); S.pending = null; fresh(); };
  } else $('#start').onclick = fresh;
}

/* ---------- QUESTION ---------- */
const MODE_LABEL = { daily: 'Séance du jour', train: 'Entraînement', errors: "Carnet d'erreurs", review: 'Révision', exam: 'Examen' };
const optHtml = (l, it, i) => `<div class="opt" role="checkbox" aria-checked="false" tabindex="0" data-l="${l}" style="--i:${i}"><span class="wash" aria-hidden="true"></span><span class="key" aria-hidden="true">${l}</span><div class="otx"><span class="t">${esc(it.p[l])}</span><span class="note"></span></div><span class="st" aria-hidden="true"></span></div>`;

function qBodyNode(i) {
  const s = S.session, it = s.list[i], a = s.ans[i], exam = s.mode === 'exam', t = it.tut;
  const el = document.createElement('div'); el.className = 'qbody';
  el.innerHTML = `<div class="tags"><span class="tag"><span class="dot" style="background:var(--acc)"></span>${esc(examName(it))}</span><span class="tag">Question ${esc(it.n)}</span>${t && t.name ? `<span class="tag">${esc(t.name)}</span>` : ''}</div>
    <div class="q" id="qtext">${esc(it.q)}</div><p class="hint">Coche toutes les réponses justes.</p>
    <div role="group" aria-labelledby="qtext" class="opts">${LETTERS.map((l, k) => optHtml(l, it, k)).join('')}</div>
    ${!exam && !a.done ? `<div class="conf"><span>Ta certitude</span>${seg('conf', [['doubt', 'Doute'], ['mid', 'Moyen'], ['sure', 'Sûr']], a.conf, (a.conf ? '' : 'none'), 'Certitude')}</div>` : ''}`;
  el.querySelectorAll('.opt').forEach(o => { if (a.picked.includes(o.dataset.l)) { o.classList.add('sel'); o.setAttribute('aria-checked', 'true'); } });
  return el;
}

function viewQuestion() {
  const s = S.session, v = $('#view');
  if (!s || !s.list.length) { S.session = null; return go('home'); }
  const exam = s.mode === 'exam';
  v.innerHTML = `<div class="qwrap"><div class="prog" id="prog" aria-hidden="true"><i></i></div><div class="crumb" id="crumb"></div>
    ${exam ? `<div class="knav" id="knav" role="group" aria-label="Aller à la question">${s.list.map((_, k) => `<button type="button" class="kn" data-k="${k}" aria-label="Question ${k + 1}">${k + 1}</button>`).join('')}</div>` : ''}
    ${s.race ? '<div class="racebar" id="racebar" aria-label="Progression de la course"></div>' : ''}
    <div class="qgrid" id="qgrid"><div class="qmain"><div class="qhost" id="qhost"></div></div><aside class="panel in" id="panel" hidden aria-label="Correction"></aside></div>
    <div class="dock" id="dock"></div></div>`;
  Q.qhost = $('#qhost'); Q.asked = false; Q.busy = false; Q.revealing = false;
  Q.qhost.onclick = e => {
    const o = e.target.closest('.opt'); if (o) { toggle(o.dataset.l); o.focus({ preventScroll: true }); return; }
    const c = e.target.closest('#conf button'); if (c) setConf(c.dataset.v);
  };
  Q.qhost.onkeydown = e => { const o = e.target.closest && e.target.closest('.opt'); if (o && (e.key === ' ' || e.key === 'Spacebar')) { e.preventDefault(); toggle(o.dataset.l); } };
  $('#dock').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'nx') advance(); else if (b.id === 'prev') goTo(S.session.i - 1, -1); };
  $('#panel').onclick = e => { if (e.target.closest('#nx')) advance(); };
  const nav = $('#knav'); if (nav) nav.onclick = e => { const b = e.target.closest('.kn'); if (b) { const k = +b.dataset.k; if (k !== S.session.i) goTo(k, k > S.session.i ? 1 : -1); } };
  $('#crumb').onclick = e => { if (e.target.closest('#quit')) quit(); };
  showQuestion(0, true);
  if (exam) startTimer();
  if (s.race) mountRaceBar($('#racebar'), s.race);
}

function showQuestion(dir, first) {
  const s = S.session, a = s.ans[s.i];
  if (first) Q.qhost.replaceChildren(qBodyNode(s.i)); else M.swap(Q.qhost, () => qBodyNode(s.i), dir);
  endReveal(); updateChrome();
  const exam = s.mode === 'exam';
  if (a.done && !exam) reveal(false); else { hidePanel(); renderDock(); }
  if (!first) say(`Question ${s.i + 1} sur ${s.list.length}`);
}
function updateChrome() {
  const s = S.session, exam = s.mode === 'exam', n = s.list.length;
  $('#prog').style.setProperty('--p', (s.i + 1) / n);
  $('#crumb').innerHTML = exam
    ? `<span class="grow num"><b>${s.i + 1} sur ${n}</b>${s.race ? ' · Course' : ''}</span><span class="timer" id="tm" role="timer" aria-live="off"></span><button type="button" class="quit brk" id="quit">${Q.asked ? 'Confirmer ?' : 'Terminer'}</button>`
    : `<span class="grow num">${esc(MODE_LABEL[s.mode] || '')} / <b>${s.i + 1} sur ${n}</b></span><button type="button" class="quit brk" id="quit">Quitter <kbd>Échap</kbd></button>`;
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
    ? `<button type="button" class="btn" id="prev" ${s.i === 0 ? 'disabled' : ''} aria-label="Question précédente">${ic('back')}</button><button type="button" class="btn pri brk" id="nx">${last ? "Terminer l'examen" : 'Suivant'}<kbd>↵</kbd></button>`
    : `<div class="hint">${LETTERS.map(l => `<kbd>${l}</kbd>`).join('')}<span>pour cocher</span></div><button type="button" class="btn pri brk" id="nx">Valider<kbd>↵</kbd></button>`;
}
function hidePanel() { const p = $('#panel'); p.hidden = true; p.innerHTML = ''; $('#qgrid').classList.remove('rev'); }
function goTo(i, dir) { const s = S.session; if (!s || i < 0 || i >= s.list.length) return; s.i = i; showQuestion(dir); persistSession(); }

function toggle(l) {
  const s = S.session; if (!s) return;
  const a = s.ans[s.i], exam = s.mode === 'exam';
  if (a.done && !exam) return;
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
    el.classList.remove('sel', 'ok', 'ko', 'miss', 'neu'); el.classList.add(st); if (doAnim) el.classList.add('rv');
    el.setAttribute('aria-disabled', 'true'); el.setAttribute('aria-checked', String(p)); el.removeAttribute('tabindex');
    el.setAttribute('aria-label', `Proposition ${l} : ${label.toLowerCase()}`);
    el.querySelector('.st').innerHTML = st === 'ok' ? ic('check', { size: 26, draw: true }) : st === 'ko' ? ic('x', { size: 26, draw: true }) : '';
    const note = st === 'ko' ? 'Coché à tort' : st === 'miss' ? 'Oublié : cette proposition était vraie' : '';
    el.querySelector('.note').textContent = [note, j].filter(Boolean).join(' : ');
  });
  const conf = body.querySelector('.conf'); if (conf) conf.remove();
  renderPanel(anim);
  renderDock();
  say(`Note ${fmt(a.score)} sur 1, ${a.fautes} faute${plural(a.fautes, '', 's')}`);
  if (doAnim) { Q.revealing = true; clearTimeout(Q.revealTimer); Q.revealTimer = setTimeout(endReveal, 640); }
}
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
  p.innerHTML = `<div class="pr"><label>Note</label><span class="scw"><span class="score" id="score">${fmt(sc)}</span><small class="mut">/ 1</small></span><span class="badge ${sc === 1 ? 'ok' : sc === 0 ? 'ko' : 'wa'}">${f} faute${plural(f, '', 's')}</span></div>
    <div class="pr"><label>Détail</label><span class="grow">${esc(detail)}</span></div>
    ${flags.includes('erratum') ? al('Erratum possible sur ce corrigé : vérifie dans le TutAnat.') : ''}
    ${flags.includes('question-sur-le-faux') ? al('Question posée sur le FAUX : les lettres attendues sont les propositions fausses.') : ''}
    ${flags.includes('blague') ? al('Une proposition est une plaisanterie du sujet.') : ''}
    ${it.note && !flags.length ? `<div class="pr"><label>Note</label><span class="grow mut">${esc(it.note)}</span></div>` : ''}
    ${it.ksrc === 'claude' ? al('Corrigé établi par Claude : à vérifier dans le TutAnat.') : ''}
    <div class="pr"><label>TutAnat</label><span class="grow">${esc(tutLabel(it))}<small style="display:block;font-size:16px">${esc(t ? tutConf(t.conf) : '')}${t && t.alt ? ' · autre possibilité : Ch' + t.alt.join(', Ch') : ''}</small></span></div>
    <div class="pr"><label for="notep">Ma page</label><input id="notep" class="note-page" type="text" inputmode="numeric" placeholder="ex. 512" aria-label="Ma page exacte dans le Tut" value="${esc(nt ? nt.page : '')}"><kbd>P</kbd></div>
    <div class="acts2"><span></span><button type="button" class="btn pri brk" id="nx">${label}<kbd>↵</kbd></button></div>`;
  p.className = 'panel in' + (anim && !M.reduced() ? '' : ' now'); p.hidden = false; $('#qgrid').classList.add('rev');
  const nl = p.querySelector('.note-page');
  nl.onchange = () => saveNote(it, nl.value); nl.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); nl.blur(); } };
  const sc_el = p.querySelector('#score');
  if (anim && !M.reduced()) { sc_el.textContent = ''; setTimeout(() => { if (sc_el.isConnected) M.roll(sc_el, fmt(sc)); }, 260); }
}
async function saveNote(it, page) {
  const n = { id: it.id, page: page.trim() };
  if (n.page) { S.notes.set(it.id, n); await DB.put('notes', n); } else { S.notes.delete(it.id); await DB.del('notes', it.id); }
  toast('Page enregistrée');
}
async function record(it, a, mode, ms, persist = true) {
  const f = fautes(a.picked, it.key), sc = scoreFromFautes(f), now = Date.now();
  a.fautes = f; a.score = sc; a.done = true;
  if (!persist) return;
  const prev = S.stats.get(it.id);
  const ns = nextState(prev ? { box: prev.box, due: prev.due } : undefined, sc, now, S.settings.examDate);
  const st = { id: it.id, box: ns.box, due: ns.due, n: (prev ? prev.n : 0) + 1, last: sc, lastTs: now, lastConf: a.conf || null };
  S.stats.set(it.id, st);
  await DB.put('attempts', { itemId: it.id, ts: now, mode, picked: a.picked.slice(), fautes: f, score: sc, conf: a.conf || null, ms, sid: S.session && S.session.id || null });
  await DB.put('state', st);
  S.attempts++; S.days.add(dayKey(now)); if (mode === 'daily') S.todayDaily++;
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
    persistSession(); reveal(true); updateFoot(); return;
  }
  if (s.mode === 'review') { S.session = s.back === 'result' ? s.parent : null; return go(s.back); }
  if (s.i === s.list.length - 1) { await persistSession(true); return go('result'); }
  s.startTs = Date.now(); goTo(s.i + 1, 1);
}
function quit() {
  const s = S.session; if (!s) return go('home');
  if (s.mode === 'exam') { if (!Q.asked) { Q.asked = true; const q = $('#quit'); if (q) q.textContent = 'Confirmer ?'; return; } return finishExam(); }
  if (s.mode === 'review') { S.session = s.back === 'result' ? s.parent : null; return go(s.back); }
  persistSession();
  if (s.ans.some(a => a.done || a.picked.length) && !s.ans.every(a => a.done)) toast('Session en pause : reprends-la depuis l\'accueil.');
  S.session = null; go(s.tab);
}
function tickTimer() {
  const s = S.session, el = $('#tm'); if (!s || s.mode !== 'exam' || !el) return;
  const left = Math.max(0, s.endAt - Date.now()), m = Math.floor(left / 60000), sec = Math.floor(left % 60000 / 1000);
  el.textContent = `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  el.classList.toggle('low', left < 5 * 60000 && left >= 60000); el.classList.toggle('crit', left < 60000);
  if (left < 5 * 60000 && !s.said5) { s.said5 = true; say('Il reste 5 minutes.'); }
  if (left < 60000 && !s.said1) { s.said1 = true; say('Il reste 1 minute.'); }
  if (left <= 0) { clearInterval(timerId); finishExam(); }
}
function startTimer() { clearInterval(timerId); tickTimer(); timerId = setInterval(tickTimer, 500); }
async function finishExam() {
  const s = S.session; if (!s || s.finishing) return; s.finishing = true; clearInterval(timerId);
  // Une question laissée sans aucune case cochée compte dans la note, mais n'entre pas dans la progression ni le carnet d'erreurs.
  for (let k = 0; k < s.list.length; k++) await record(s.list[k], s.ans[k], 'exam', null, s.ans[k].picked.length > 0);
  const score = s.ans.reduce((x, a) => x + a.score, 0);
  S.lastExam = { score, max: s.list.length, ts: Date.now(), mins: Math.round((Date.now() - s.startTs) / 60000) };
  await DB.kvSet('lastExam', S.lastExam);
  s.mins = S.lastExam.mins; await persistSession(true);
  await DB.kvDel('examSession'); S.pending = null;
  if (s.race) Cloud.raceFinish({ race: s.race, score, answered: s.ans.filter(a => a.picked.length).length, elapsed: Math.round(Math.max(0, Math.min(Date.now(), s.endAt) - s.startTs)) }); // sans attendre : mis de côté, envoyé dès que possible
  updateFoot(); go('result');
}

/* ---------- BILAN ---------- */
function viewResult() {
  const s = S.session, v = $('#view');
  if (!s) return go('home');
  const done = s.ans.map((a, k) => ({ a, it: s.list[k], k })).filter(x => x.a.done);
  const sum = done.reduce((t, x) => t + x.a.score, 0);
  const perfect = done.filter(x => x.a.score === 1).length;
  const byB = {};
  done.forEach(x => { const o = (byB[x.it.blk] ||= { sum: 0, n: 0 }); o.sum += x.a.score; o.n++; });
  const wrong = done.filter(x => x.a.score < 1);
  v.innerHTML = `<div class="page"><h1>${s.mode === 'exam' ? "Résultat de l'examen" : 'Bilan'}</h1>
    <section class="grp"><div class="pad2"><div class="bigscore"><span id="tot">${fmt(sum)}</span><small> / ${done.length}</small></div>
      <p class="mut num">${perfect} QCM parfait${plural(perfect, '', 's')}, ${wrong.length} à revoir${s.mode === 'exam' && (s.mins != null || S.lastExam) ? `, ${s.mins != null ? s.mins : S.lastExam.mins} min` : ''}</p></div></section>
    ${s.race ? '<h2>Course</h2><section class="grp" id="racerank"></section>' : ''}
    <h2>Par bloc</h2><section class="grp"><div class="tbl">${Object.entries(byB).map(([b, o]) => { const p = o.sum / o.n, c = colorFor(p);
      return `<div class="tr" style="grid-template-columns:minmax(0,1.4fr) minmax(70px,1fr) auto"><span><i class="dot" style="background:${colVar(c)}"></i><b>${esc(S.blocks[b] || b)}</b></span><div class="pb" style="--c:${colVar(c)}"><i style="--p:${p}"></i></div><span class="r num">${fmt(o.sum)} / ${o.n}</span></div>`; }).join('')}</div></section>
    <h2>Questions</h2><div>${done.map(x => `<button type="button" class="item" data-k="${x.k}"><div class="row between"><span>${x.k + 1}. ${esc(x.it.q.slice(0, 70))}…</span><span class="badge ${x.a.score === 1 ? 'ok' : x.a.score === 0 ? 'ko' : 'wa'}">${fmt(x.a.score)}</span></div><small>${esc(tutLabel(x.it))}</small></button>`).join('')}</div>
    <div class="row" style="margin-top:22px"><button type="button" class="btn pri big grow brk" id="again">${wrong.length ? 'Refaire mes erreurs' : 'Rejouer'}<kbd>↵</kbd></button><button type="button" class="btn big" id="home">${s.fromHistory ? 'Historique' : 'Accueil'}</button></div></div>`;
  if (s.mode === 'exam' || done.length) M.countTo($('#tot'), sum, { fmtFn: x => fmt(x) });
  if (s.race) mountRaceRanking($('#racerank'), s.race, { score: sum, n: done.length });
  v.querySelectorAll('.item').forEach(b => b.onclick = () => { const k = +b.dataset.k; startReview(s.list[k], s.ans[k], true, 'result'); });
  $('#home').onclick = () => { const h = s.fromHistory; S.session = null; go(h ? 'stats/history' : 'home'); };
  $('#again').onclick = () => { const l = wrong.length ? wrong.map(x => x.it) : s.list; startSession('train', l, s.tab === 'exam' || s.fromHistory ? 'train' : s.tab); };
}
function startReview(it, a, done = true, back = 'result') {
  const parent = S.session;
  S.session = { mode: 'review', tab: back === 'result' ? (parent ? parent.tab : 'train') : back === 'stats' ? 'stats' : 'errors', back, parent, list: [it], i: 0, startTs: Date.now(),
    ans: [{ ...a, picked: a.picked.slice(), done }] };
  go('q');
}

/* ---------- CARNET D'ERREURS ---------- */
function viewErrors() {
  const v = $('#view');
  if (!S.items.length) return go('home');
  let errs = S.items.filter(it => { const s = S.stats.get(it.id); return s && s.last < 1; });
  const all = errs.length;
  if (S.sureOnly) errs = errs.filter(it => S.stats.get(it.id).lastConf === 'sure');
  const groups = {};
  errs.forEach(it => { const g = it.tut && it.tut.ch ? 'Ch' + String(it.tut.ch).padStart(2, '0') + ', ' + it.tut.name : (it.tut ? it.tut.name : 'Non classé'); (groups[g] ||= []).push(it); });
  v.innerHTML = `<div class="page"><h1>Carnet d'erreurs</h1><p class="sub num">${all} erreur${plural(all, '', 's')} en cours</p>
    <div class="row wrap" style="margin:18px 0 4px"><button type="button" class="btn brk" id="fs" aria-pressed="${S.sureOnly}" style="${S.sureOnly ? 'border-color:var(--acc);color:var(--acc)' : ''}">Sûr de moi</button>
      <span class="grow"></span><button type="button" class="btn pri brk" id="rev" ${errs.length ? '' : 'disabled'}>Réviser (${errs.length})</button></div>
    ${!errs.length ? '<section class="grp"><div class="pad2"><p class="mut">Rien à revoir pour le moment. Les QCM ratés apparaîtront ici avec leur chapitre et leurs pages dans le TutAnat.</p></div></section>' : ''}
    ${Object.keys(groups).sort().map(g => `<h2>${esc(g)}</h2><div>${groups[g].map(it => {
      const st = S.stats.get(it.id), nt = S.notes.get(it.id);
      return `<button type="button" class="item spot" data-id="${esc(it.id)}"><div class="row between"><span>${esc(it.q.slice(0, 80))}…</span><span class="badge ${st.last === 0 ? 'ko' : 'wa'}">${fmt(st.last)}</span></div>
        <small>${esc(examName(it))}, Q${esc(it.n)}, ${esc(tutLabel(it))}${nt && nt.page ? ' · <b>ma page : ' + esc(nt.page) + '</b>' : ''}${st.lastConf === 'sure' ? ' · <b style="color:var(--ko)">sûr de toi</b>' : ''}</small></button>`;
    }).join('')}</div>`).join('')}</div>`;
  $('#fs').onclick = () => { S.sureOnly = !S.sureOnly; viewErrors(); };
  $('#rev').onclick = () => startSession('errors', errs.slice().sort(() => Math.random() - .5), 'errors');
  v.querySelectorAll('.item').forEach(b => b.onclick = () => { S.session = null; startReview(S.byId.get(b.dataset.id), { picked: [], conf: null }, false, 'errors'); });
}

/* ---------- RÉGLAGES ---------- */
function viewSettings() {
  const v = $('#view'), n = scorables().length, P = S.prefs;
  v.innerHTML = `<div class="page"><h1>Réglages</h1>
    <section class="grp"><div class="ghead"><span>Apparence</span><span>propre à cet appareil</span></div>
      <div class="setrow"><span class="lb">Thème</span><p class="desc">Auto suit le réglage de l'iPad ou du PC.</p>${seg('pt', [['auto', 'Auto'], ['dark', 'Sombre'], ['light', 'Clair']], P.theme, '', 'Thème')}</div>
      <div class="setrow"><span class="lb">Couleur d'accent</span><p class="desc">Appliquée aux boutons, aux sélections et à la progression.</p>
        <div class="swatches" role="radiogroup" aria-label="Couleur d'accent">${ACCENTS.map(([id, label, dk, lt, od, ol]) => `<button type="button" class="swa brk" role="radio" aria-checked="${P.accent === id}" aria-label="${esc(label)}" title="${esc(label)}" data-v="${id}" style="--cd:${dk};--cl:${lt};--od:${od};--ol:${ol}"><i></i>${ic('check', { size: 20, w: 3 })}</button>`).join('')}</div></div>
      <div class="setrow"><span class="lb">Navigation</span><p class="desc">Auto : barre latérale sur grand écran (iPad en paysage, PC), bandeau en bas sinon. Latérale ou horizontale : toujours le même mode.</p>${seg('pn', [['auto', 'Auto'], ['side', 'Latérale'], ['bottom', 'Horizontale']], P.nav, '', 'Navigation')}</div>
      <div class="setrow"><span class="lb">Animations</span><p class="desc">Auto suit « Réduire les animations » du système. Réduites : seulement des fondus rapides.</p>${seg('pm', [['auto', 'Auto'], ['full', 'Complètes'], ['reduced', 'Réduites']], P.motion, '', 'Animations')}</div></section>
    <section class="grp"><div class="setrow"><label class="lb" for="ed">Date de l'examen</label><p class="desc">Les révisions sont plafonnées pour que tout soit revu avant cette date.</p><input type="date" id="ed" value="${esc(S.settings.examDate)}"></div></section>
    <section class="grp"><div class="setrow"><span class="lb">Base de QCM</span><p class="desc num">${S.items.length} QCM chargés, ${n} notés, ${imgCount()} sur schéma exclus, ${S.items.filter(i => !Array.isArray(i.key)).length} sans corrigé (non notés).</p>
      <div style="display:grid;gap:12px">${fileBtn('fbase', 'Importer ou mettre à jour la base', '.json,application/json', 'upload')}${fileBtn('fcor', 'Importer des corrections (JSON ou JSONL)', '.json,.jsonl,.txt', 'upload')}</div><div id="prev"></div></div></section>
    <section class="grp"><div class="setrow"><span class="lb">Sauvegarde de ta progression</span><p class="desc num">${S.attempts} réponse${plural(S.attempts, '', 's')} enregistrée${plural(S.attempts, '', 's')} sur cet appareil${S.lastBackup ? ', dernière sauvegarde le ' + new Date(S.lastBackup).toLocaleDateString('fr-FR') : ''}. La sauvegarde contient tes réponses, ta répétition espacée, tes notes, ton historique de sessions et (si tu veux) la base de QCM. L'iPad et le PC ne partagent rien : exporte d'un côté, puis importe en « Fusionner » de l'autre. Supprimer l'icône ou vider Safari efface tout.</p>
      <div style="display:grid;gap:12px"><button type="button" class="btn pri big block brk" id="exp">${ic('download')}Exporter tout (progression, historique, base)</button><button type="button" class="btn big block brk" id="expl">${ic('download')}Exporter la progression seule (léger)</button>${fileBtn('fbk', 'Importer une sauvegarde', '.json,application/json', 'upload')}</div><div id="bprev"></div></div></section>
    <section class="grp"><div class="setrow"><span class="lb">Clavier</span><p class="desc">Palette ${MOD} K, raccourcis A à E, ↵, flèches, ${MOD} 1 à 7 pour changer d'écran.</p><button type="button" class="btn block big" id="khelp">${ic('keyboard')}Voir les raccourcis<kbd>?</kbd></button></div></section>
    <section class="grp"><div class="setrow"><span class="lb">Remise à zéro</span><p class="desc">Efface la progression de cet appareil (réponses, répétition espacée, notes de page, historique des sessions). La base de QCM et les réglages sont conservés.</p><button type="button" class="btn ko big block" id="rst">Effacer ma progression</button></div></section>
    <p class="mut" style="margin-top:18px;font-size:16px">Stockage : ${S.mode === 'indexeddb' ? 'IndexedDB (fiable)' : '⚠ mémoire seulement (mode privé ?) : exporte souvent.'} · version 3</p></div>`;
  bindSeg($('#pt'), x => setPref('theme', x)); bindSeg($('#pn'), x => setPref('nav', x)); bindSeg($('#pm'), x => setPref('motion', x));
  const sw = v.querySelector('.swatches');
  sw.addEventListener('click', e => { const b = e.target.closest('.swa'); if (!b) return; sw.querySelectorAll('.swa').forEach(x => x.setAttribute('aria-checked', String(x === b))); setPref('accent', b.dataset.v); });
  sw.addEventListener('keydown', e => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; const bs = [...sw.querySelectorAll('.swa')], i = bs.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); const nx = bs[(i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length]; nx.focus(); nx.click(); });
  $('#ed').onchange = async e => { if (!e.target.value) return; S.settings.examDate = e.target.value; await DB.kvSet('settings', S.settings); updateFoot(); toast('Date enregistrée'); };
  bindFile('fbase', previewBase); bindFile('fcor', applyCorrections); bindFile('fbk', previewBackup);
  $('#exp').onclick = () => exportBackup(true); $('#expl').onclick = () => exportBackup(false);
  $('#khelp').onclick = () => ov.openHelp();
  let ask = false;
  $('#rst').onclick = async () => {
    if (!ask) { ask = true; $('#rst').textContent = 'Appuie encore pour confirmer'; return; }
    for (const st of ['attempts', 'state', 'notes']) await DB.clear(st);
    for (const x of S.sessions) await DB.sessDel(x.id); S.sessions = [];
    await DB.kvDel('lastExam'); await DB.kvDel('examSession'); S.stats.clear(); S.notes.clear(); S.attempts = 0; S.lastExam = null; S.pending = null; S.days = new Set(); S.todayDaily = 0;
    Cloud.afterLocalReset(); updateFoot(); toast('Progression effacée'); viewSettings();
  };
}

const readJSON = async f => JSON.parse(await f.text());

async function previewBase(file) {
  if (!file) return;
  let doc; try { doc = await readJSON(file); } catch { return toast('Fichier illisible (JSON invalide).'); }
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
    await DB.kvSet('meta', { blocks: doc.blocks || S.blocks, chapters: (doc.tut && doc.tut.chapters) || S.chapters, exam: doc.exam || S.examBlocks });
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
      sessions: S.sessions, pending: S.pending, items: S.items, meta: await DB.kvGet('meta'), includeBase: includeBase !== false });
    download(`qcm-sauvegarde-${stamp()}${includeBase === false ? '-progression' : ''}.json`, JSON.stringify(doc), 'application/json');
    S.lastBackup = Date.now(); await DB.kvSet('lastBackup', S.lastBackup);
    toast(`Sauvegarde exportée : ${doc.attempts.length} réponse${plural(doc.attempts.length, '', 's')}, ${doc.sessions.length} session${plural(doc.sessions.length, '', 's')}`);
  } catch (e) { console.error(e); toast('Export impossible.'); }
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
      const local = { attempts: await DB.getAll('attempts'), notes: S.notes, sessions: S.sessions, settings: S.settings, meta: await DB.kvGet('meta'), lastExam: S.lastExam, pending: S.pending, byId: S.byId, examDate: S.settings.examDate };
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
  const nav = (id, label, icon, k) => c.push({ label, icon, keys: [MOD, k], words: 'aller ouvrir ecran', run: () => go(id) });
  if (has) {
    c.push({ label: 'Lancer la séance du jour', icon: 'exam', keys: ['S'], words: 'revoir demarrer', run: () => { go('home'); setTimeout(() => { const b = $('#daily'); if (b && !b.disabled) b.click(); else toast('Aucun QCM à traiter.'); }, 0); } });
    c.push({ label: 'Démarrer un examen blanc', icon: 'exam', words: 'chrono concours', run: () => go('exam') });
  }
  NAV.forEach(([id, label, icon, k]) => nav(id, label, icon, k));
  if (has) c.push({ label: "Réviser mes erreurs", icon: 'errors', words: 'carnet', run: () => { S.sureOnly = false; go('errors'); } });
  c.push({ label: 'Ouvrir le groupe', icon: 'group', words: 'classement course amis collegues', run: () => go('group') });
  if (Cloud.me()) c.push({ label: 'Synchroniser avec le groupe', icon: 'upload', words: 'envoyer en ligne', run: async () => toast((await Cloud.sync()) ? 'Synchronisé' : 'Synchronisation impossible pour le moment') });
  c.push({ label: 'Ouvrir mes statistiques', icon: 'stats', words: 'stats graphique progression', run: () => go('stats') });
  c.push({ label: 'Ouvrir l\'historique des sessions', icon: 'stats', words: 'reprendre supprimer sessions', run: () => go('stats/history') });
  c.push({ label: 'Exporter la progression', icon: 'download', words: 'sauvegarde backup', run: () => exportBackup(true) });
  c.push({ label: 'Exporter mes réponses (CSV)', icon: 'download', words: 'tableur excel donnees', run: exportCSV });
  c.push({ label: 'Importer une base de QCM', icon: 'upload', words: 'fichier json', run: () => { go('settings'); setTimeout(() => { const b = $('#p-fbase'); if (b) b.focus(); }, 30); } });
  c.push({ label: 'Voir les raccourcis clavier', icon: 'keyboard', keys: ['?'], words: 'aide', run: () => ov.openHelp() });
  [['auto', 'Auto'], ['dark', 'Sombre'], ['light', 'Clair']].forEach(([v, l]) => c.push({ label: `Thème : ${l}`, icon: 'settings', words: 'apparence couleur', run: () => { setPref('theme', v); if (currentRoute() === 'settings') viewSettings(); } }));
  [['auto', 'Auto'], ['side', 'Latérale'], ['bottom', 'Horizontale']].forEach(([v, l]) => c.push({ label: `Navigation : ${l}`, icon: 'settings', words: 'menu barre', run: () => { setPref('nav', v); if (currentRoute() === 'settings') viewSettings(); } }));
  ACCENTS.forEach(([id, l]) => c.push({ label: `Accent : ${l}`, icon: 'settings', words: 'couleur theme', run: () => { setPref('accent', id); if (currentRoute() === 'settings') viewSettings(); } }));
  [['auto', 'Auto'], ['full', 'Complètes'], ['reduced', 'Réduites']].forEach(([v, l]) => c.push({ label: `Animations : ${l}`, icon: 'settings', words: 'mouvement', run: () => { setPref('motion', v); if (currentRoute() === 'settings') viewSettings(); } }));
  return c;
}
const SHORTCUTS = () => [
  { group: 'Partout', rows: [{ label: 'Ouvrir la palette', keys: [MOD, 'K'] }, { label: 'Afficher cette aide', keys: ['?'] }, { label: 'Accueil, Entraîner, Examen, Carnet, Stats, Groupe, Réglages', keys: [MOD, '1 à 7'] }, { label: 'Aller à un écran (alternative)', keys: ['G', 'puis H T E C S G R'] }] },
  { group: 'Accueil', rows: [{ label: 'Lancer la séance', keys: ['↵'] }, { label: 'Lancer la séance (alternative)', keys: ['S'] }, { label: 'Entraînement', keys: ['T'] }, { label: 'Examen blanc', keys: ['E'] }] },
  { group: 'Question', rows: [{ label: 'Cocher une proposition', keys: ['A', 'B', 'C', 'D', 'E'] }, { label: 'Certitude : doute, moyen, sûr', keys: ['1', '2', '3'] }, { label: 'Valider, puis question suivante', keys: ['↵'] }, { label: 'Question précédente ou suivante (examen)', keys: ['←', '→'] }, { label: 'Ma page TutAnat (après correction)', keys: ['P'] }, { label: 'Quitter', keys: ['Échap'] }] },
  { group: 'Palette', rows: [{ label: 'Naviguer, exécuter, fermer', keys: ['↑', '↓', '↵', 'Échap'] }] },
];
const ov = initOverlay({ getCommands: commands, getShortcuts: SHORTCUTS });

let gPending = 0;
const onBtn = t => !!(t && t.closest && t.closest('button, a, summary'));
function questionKey(e) {
  const s = S.session; if (!s) return;
  const k = e.key, exam = s.mode === 'exam', a = s.ans[s.i];
  if (k.length === 1 && LETTERS.includes(k.toUpperCase())) { e.preventDefault(); toggle(k.toUpperCase()); return; }
  if (/^[123]$/.test(k) && !exam && !a.done) { e.preventDefault(); setConf(['doubt', 'mid', 'sure'][+k - 1]); return; }
  if (k === 'Enter') { if (onBtn(e.target)) return; e.preventDefault(); advance(); return; }
  if (k === 'Escape') { e.preventDefault(); quit(); return; }
  if ((k === 'p' || k === 'P') && a.done && !exam) { const i = $('.note-page'); if (i) { e.preventDefault(); i.focus(); i.select && i.select(); } return; }
  if (exam && k === 'ArrowLeft') { e.preventDefault(); goTo(s.i - 1, -1); }
  else if (exam && k === 'ArrowRight') { e.preventDefault(); goTo(s.i + 1, 1); }
}
document.addEventListener('keydown', e => {
  if (ov.isOpen()) return;
  const t = e.target, typing = t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable);
  const mod = e.metaKey || e.ctrlKey, key = e.key || '';
  if (mod && !e.altKey && key.toLowerCase() === 'k') { e.preventDefault(); ov.openPalette(); return; }
  if (mod && !e.altKey && /^[1-7]$/.test(key)) { e.preventDefault(); go(NAV[+key - 1][0]); return; }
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
    if (lk === 's') click('#daily'); else if (lk === 't') click('#gtrain'); else if (lk === 'e') click('#gexam');
  }
});

/* ---------- démarrage ---------- */
// Examen solo : on note l'heure où l'app passe en arrière-plan. Si elle est fermée et rouverte, le temps d'absence n'est pas décompté.
function markPause(on) {
  const s = S.session; if (!s || s.mode !== 'exam' || s.race || s.finishing) return;
  s.pausedAt = on ? Date.now() : null; saveExam();
}
window.addEventListener('hashchange', route);
(async () => {
  try { S.prefs = cleanPrefs(JSON.parse(localStorage.getItem('qcm-prefs') || '{}')); } catch (e) { /* valeurs par défaut */ }
  applyPrefs(); renderNav(); M.spotlight(document);
  initGroup({ S, $, esc, ic, toast, go, fmt, plural, colorFor, colVar, scorable, examTotal: () => examTotal(S.examBlocks), examMin: EXAM_MIN,
    pickRaceIds: () => pickExam(S.items, new Map(), Math.random, S.examBlocks).map(i => i.id), startRace });
  initHistory({ S, DB, $, esc, ic, toast, go, fmt, plural, colorFor, colVar, scorable, seg, bindSeg, streak, tutLabel, modeLabel: m => MODE_LABEL[m] || m,
    resumeSession, resumeExam, openSession, deleteSessions, exportCSV,
    trainChapter: ch => { S.filters.ch = ch; S.filters.blk = 'all'; go('train'); }, reviewItem: id => { const it = S.byId.get(id); if (it) startReview(it, { picked: [], conf: null }, false, 'stats'); } });
  try { await load(); } catch (e) { console.error(e); }
  try { await Cloud.init(id => { const it = S.byId.get(id); return it ? { blk: it.blk, ch: it.tut && it.tut.ch } : null; }); } catch (e) { console.error(e); }
  addEventListener('online', () => Cloud.scheduleSync(500));
  document.addEventListener('visibilitychange', () => { markPause(document.hidden); if (!document.hidden) Cloud.scheduleSync(800); });
  addEventListener('pagehide', () => markPause(true));
  Cloud.scheduleSync(1500);
  updateFoot(); route();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
