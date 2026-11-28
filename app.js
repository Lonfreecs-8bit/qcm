import * as DB from './db.js';
import { LETTERS, fautes, scoreFromFautes, fmt } from './scoring.js';
import { next as nextState, daysUntil } from './scheduler.js';
import { validateBase, parseCorrections, validateBackup } from './validate.js';
import { pickExam, todayPlan, buildDaily, filterItems, scorable, examTotal, EXAM_BLOCKS } from './select.js';

const DEFAULT_EXAM = '2027-01-15';
const EXAM_MIN = 45;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const S = {
  items: [], byId: new Map(), stats: new Map(), notes: new Map(), blocks: {}, chapters: [], examBlocks: EXAM_BLOCKS,
  settings: { examDate: DEFAULT_EXAM }, session: null, pending: null, mode: 'indexeddb', lastExam: null, lastBackup: null, attempts: 0,
};
let timerId = null;

/* ---------- utilitaires ---------- */
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600); }
const tutLabel = it => {
  const t = it.tut; if (!t) return 'Chapitre non identifié';
  const pg = t.p ? `p.${t.p[0]}${t.p[1] ? '–' + t.p[1] : '+'}` : '';
  return t.ch ? `Ch${t.ch} · ${t.name} · ${pg}` : `${t.name} · ${pg}`;
};
const tutConf = c => ({ base: 'chapitre indiqué par la base', 'mot-cle': 'chapitre estimé par mots-clés', bloc: 'bloc estimé (plusieurs chapitres)' }[c] || '');
const itemLabel = it => `${it.exam}${it.year && !/\d{4}/.test(it.exam) ? ' ' + it.year : ''} · Q${it.n}`;
const colorFor = p => (p >= 0.7 ? 'good' : p >= 0.4 ? 'mid' : 'low');
const examDays = () => daysUntil(S.settings.examDate);
const fmtDate = d => new Date(d + 'T00:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const scorables = () => S.items.filter(scorable);
const imgCount = () => S.items.filter(i => Array.isArray(i.key) && (i.flags || []).includes('image')).length;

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
  S.attempts = (await DB.getAll('attempts')).length;
  const meta = await DB.kvGet('meta');
  if (meta) { S.blocks = meta.blocks || {}; S.chapters = meta.chapters || []; S.examBlocks = meta.exam || EXAM_BLOCKS; }
  const saved = await DB.kvGet('examSession');
  if (saved && saved.endAt) S.pending = saved;
}

/* ---------- routage ---------- */
function route() {
  const h = location.hash.replace(/^#\/?/, '') || 'home';
  const [name, arg] = h.split('/');
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.t === (name === 'q' ? (S.session ? S.session.tab : 'train') : name)));
  clearInterval(timerId);
  const v = { home: viewHome, train: viewTrain, exam: viewExam, errors: viewErrors, settings: viewSettings, q: viewQuestion, result: viewResult }[name] || viewHome;
  v(arg);
  window.scrollTo(0, 0);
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

function viewHome() {
  const v = $('#view'), n = scorables().length;
  if (!S.items.length) {
    v.innerHTML = `<h1>QCM Trainer</h1><div class="card"><h3>Aucune base chargée</h3>
      <p class="mut">Importe ton fichier <b>qcm-base.json</b> (il reste sur cet appareil, jamais en ligne).</p>
      <p><label class="btn pri big" style="display:block">Choisir le fichier<input id="fbase" type="file" accept=".json,application/json" hidden></label></p></div>`;
    $('#fbase').onchange = e => previewBase(e.target.files[0]); return;
  }
  const d = examDays(), plan = todayPlan(S.items, S.stats, d), bs = blockStats();
  const need = Object.entries(bs).map(([b, o]) => ({ b, ...o, avg: o.seen ? o.sum / o.seen : null })).sort((a, b) => (a.avg ?? -1) - (b.avg ?? -1) || b.total - a.total);
  const dailyN = plan.due.length + plan.newQuota;
  const sure = [...S.stats.values()].filter(s => s.lastConf === 'sure' && s.last < 1).length;
  const backupDue = S.attempts > 0 && (!S.lastBackup || Date.now() - S.lastBackup > 7 * 864e5);
  v.innerHTML = `
    <h1>QCM Trainer</h1>
    <div class="card"><div class="hero"><b>${d >= 0 ? 'J-' + d : 'Terminé'}</b><span class="mut">avant l'examen du ${fmtDate(S.settings.examDate)}</span></div>
      ${S.lastExam ? `<p class="mut">Dernier examen blanc : <b>${fmt(S.lastExam.score)} / ${S.lastExam.max}</b></p>` : ''}</div>
    ${backupDue ? `<div class="alert">Pense à sauvegarder ta progression. <a href="#/settings" style="color:var(--acc)">Exporter</a></div>` : ''}
    <div class="card"><h3>Séance du jour</h3>
      <p class="mut"><b>${plan.due.length}</b> à revoir · <b>${plan.newQuota}</b> nouveaux (objectif calculé pour finir avant l'examen)</p>
      <button class="pri big" id="daily" ${dailyN ? '' : 'disabled'}>Lancer · ${dailyN} QCM</button></div>
    <div class="grid2"><button id="gtrain">Entraînement ciblé</button><button id="gexam">Examen blanc (${examTotal(S.examBlocks)})</button></div>
    ${sure ? `<div class="card" style="margin-top:12px"><b>${sure}</b> erreur${sure > 1 ? 's' : ''} où tu étais « sûr de toi » : à traiter en priorité. <a href="#/errors" style="color:var(--acc)">Voir le carnet</a></div>` : ''}
    <h2>Progression par bloc</h2>
    <div class="card">${need.map(o => {
      const pct = o.avg == null ? 0 : Math.round(o.avg * 100);
      return `<div style="margin:0 0 14px"><div class="row between"><span>${esc(S.blocks[o.b] || o.b)}</span><small>${o.seen}/${o.total} vus · ${o.avg == null ? '—' : pct + ' %'}</small></div>
        <div class="bar ${o.avg == null ? '' : colorFor(o.avg)}"><i style="width:${pct}%"></i></div></div>`;
    }).join('')}</div>
    <p class="mut">${n} QCM notés · ${imgCount()} sur schéma exclus (images absentes de la base) · ${S.items.filter(i => !Array.isArray(i.key)).length} sans corrigé.</p>`;
  $('#daily').onclick = () => startSession('daily', buildDaily(plan), 'home');
  $('#gtrain').onclick = () => go('train');
  $('#gexam').onclick = () => go('exam');
}

/* ---------- ENTRAÎNEMENT ---------- */
function viewTrain() {
  const v = $('#view');
  if (!S.items.length) return go('home');
  const blocks = Object.entries(S.blocks).filter(([b]) => b !== 'inconnu');
  v.innerHTML = `<h1>Entraînement</h1><div class="card">
    <label class="f">Bloc</label><select id="fb"><option value="all">Tous les blocs</option>${blocks.map(([b, l]) => `<option value="${esc(b)}">${esc(l)}</option>`).join('')}</select>
    <label class="f">Chapitre du TutAnat</label><select id="fc"><option value="0">Tous</option>${S.chapters.map(c => `<option value="${c.n}">Ch${c.n} · ${esc(c.name)}</option>`).join('')}</select>
    <label class="f">Source</label><select id="fs"><option value="all">Annales + examens blancs</option><option value="annales">Annales uniquement</option><option value="eb">Examens blancs uniquement</option></select>
    <label class="f">Nombre de QCM</label><select id="fn"><option>10</option><option selected>20</option><option>36</option><option value="0">Tous</option></select>
    <label class="chk"><input type="checkbox" id="fu"> Pas encore vus</label>
    <label class="chk"><input type="checkbox" id="fw"> Seulement mes erreurs</label>
    <p class="mut" id="cnt"></p><button class="pri big" id="go">Commencer</button></div>`;
  const get = () => ({ blk: $('#fb').value, ch: +$('#fc').value || 0, src: $('#fs').value, unseen: $('#fu').checked, weak: $('#fw').checked });
  const upd = () => { const c = filterItems(S.items, get(), S.stats).length; $('#cnt').textContent = `${c} QCM correspondent.`; $('#go').disabled = !c; };
  v.querySelectorAll('select,input').forEach(e => e.onchange = upd); upd();
  $('#go').onclick = () => {
    let list = filterItems(S.items, get(), S.stats);
    const n = +$('#fn').value;
    list = list.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    if (n) list = list.slice(0, n);
    startSession('train', list, 'train');
  };
}

/* ---------- SESSIONS ---------- */
function startSession(mode, list, tab) {
  if (!list.length) return toast('Aucun QCM à traiter.');
  S.session = { mode, tab, list, i: 0, ans: list.map(() => ({ picked: [], conf: null, done: false, score: null })), startTs: Date.now() };
  go('q');
}

async function startExamSession(list, saved) {
  // On ne garde que les QCM encore présents dans la base, et on construit list et ans à partir de la MÊME liste d'ids
  // (sinon les réponses se décalent d'une question quand un QCM a disparu).
  const ids = saved ? saved.ids.filter(id => S.byId.has(id)) : [];
  if (saved && !ids.length) { await DB.kvDel('examSession'); S.pending = null; toast('Examen en cours introuvable dans la base : il a été abandonné.'); return go('exam'); }
  S.session = saved ? {
    mode: 'exam', tab: 'exam', list: ids.map(id => S.byId.get(id)), i: 0, startTs: saved.startTs, endAt: saved.endAt,
    ans: ids.map(id => ({ picked: (saved.picked && saved.picked[id]) || [], conf: null, done: false, score: null })),
  } : {
    mode: 'exam', tab: 'exam', list, i: 0, startTs: Date.now(), endAt: Date.now() + EXAM_MIN * 60000,
    ans: list.map(() => ({ picked: [], conf: null, done: false, score: null })),
  };
  saveExam(); go('q');
}
const saveExam = () => {
  const s = S.session; if (!s || s.mode !== 'exam') return;
  const picked = {}; s.list.forEach((it, k) => picked[it.id] = s.ans[k].picked);
  DB.kvSet('examSession', { ids: s.list.map(i => i.id), picked, startTs: s.startTs, endAt: s.endAt });
};

function viewExam() {
  const v = $('#view');
  if (!S.items.length) return go('home');
  const hasPending = S.pending && S.pending.endAt;
  v.innerHTML = `<h1>Examen blanc</h1><div class="card">
    <p><b>${examTotal(S.examBlocks)} QCM · ${EXAM_MIN} min</b>, répartis par bloc comme au concours.</p>
    <p class="mut">Pas de correction avant la fin. Barème : 0 faute = 1 · 1 faute = 0,5 · 2 fautes = 0,2 · 3 fautes ou + = 0.</p>
    ${hasPending ? `<button class="pri big" id="resume">Reprendre l'examen en cours</button><p></p><button class="big" id="drop">Abandonner et recommencer</button>`
      : `<button class="pri big" id="start">Démarrer le chrono</button>`}</div>
    ${S.lastExam ? `<p class="mut">Dernier résultat : ${fmt(S.lastExam.score)} / ${S.lastExam.max} le ${new Date(S.lastExam.ts).toLocaleDateString('fr-FR')}.</p>` : ''}`;
  const fresh = () => startExamSession(pickExam(S.items, S.stats, Math.random, S.examBlocks));
  if (hasPending) {
    $('#resume').onclick = () => startExamSession(null, S.pending);
    $('#drop').onclick = async () => { await DB.kvDel('examSession'); S.pending = null; fresh(); };
  } else $('#start').onclick = fresh;
}

/* ---------- QUESTION ---------- */
function viewQuestion() {
  const s = S.session, v = $('#view');
  if (!s) return go('home');
  const it = s.list[s.i], a = s.ans[s.i], exam = s.mode === 'exam';
  const total = s.list.length;
  const revealed = a.done && !exam;
  const key = it.key || [];
  v.innerHTML = `
    <div class="row between"><b>${s.i + 1} / ${total}</b>
      ${exam ? `<span class="timer" id="tm"></span>` : `<span class="pill">${esc(itemLabel(it))}</span>`}
      <button id="quit" style="min-height:40px;padding:6px 14px">${exam ? 'Terminer' : 'Quitter'}</button></div>
    ${exam ? `<div class="nav" id="nav">${s.list.map((_, k) => `<button data-k="${k}" class="${k === s.i ? 'cur' : ''} ${s.ans[k].picked.length ? 'done' : ''}">${k + 1}</button>`).join('')}</div>` : '<div style="height:8px"></div>'}
    <div class="q">${esc(it.q)}</div>
    ${LETTERS.map(l => {
      let c = a.picked.includes(l) ? 'sel' : '', tag = '';
      if (revealed) {
        const k = key.includes(l), p = a.picked.includes(l);
        c = k && p ? 'right' : k ? 'missed' : p ? 'wrong' : 'neutral';
        tag = k && p ? 'VRAI · coché ✓' : k ? 'VRAI · oublié' : p ? 'FAUX · coché à tort' : 'FAUX';
      }
      const j = revealed && it.just && it.just[l] && it.just[l].j;
      return `<button class="prop ${c}" data-l="${l}" ${revealed ? 'disabled' : ''}><b>${l}</b><span>${esc(it.p[l])}${revealed ? `<small>${tag}${j ? ' — ' + esc(j) : ''}</small>` : ''}</span></button>`;
    }).join('')}
    ${!exam && !a.done ? `<label class="f">Ta certitude (optionnel)</label><div class="chips">${[['doubt', 'Doute'], ['mid', 'Moyen'], ['sure', 'Sûr']].map(([k, t]) => `<button class="chip ${a.conf === k ? 'on' : ''}" data-c="${k}">${t}</button>`).join('')}</div>` : ''}
    <div id="after">${revealed ? afterHtml(it, a) : ''}</div>
    <div class="row" style="margin-top:14px">
      ${exam ? `<button id="prev" ${s.i === 0 ? 'disabled' : ''}>←</button><button class="pri grow" id="nx">${s.i === total - 1 ? 'Terminer l\'examen' : 'Suivant →'}</button>`
        : `<button class="pri big" id="nx">${a.done ? (s.mode === 'review' ? '← Retour' : s.i === total - 1 ? 'Voir le bilan' : 'Suivant →') : 'Valider'}</button>`}
    </div>`;

  v.querySelectorAll('.prop').forEach(b => b.onclick = () => {
    if (a.done && !exam) return;
    const l = b.dataset.l, i = a.picked.indexOf(l);
    if (i >= 0) a.picked.splice(i, 1); else a.picked.push(l);
    a.picked.sort(); saveExam(); viewQuestion();
  });
  v.querySelectorAll('.chip').forEach(b => b.onclick = () => { a.conf = a.conf === b.dataset.c ? null : b.dataset.c; viewQuestion(); });
  $('#nx').onclick = () => advance();
  if ($('#prev')) $('#prev').onclick = () => { s.i--; viewQuestion(); };
  if ($('#nav')) { $('#nav').onclick = e => { const k = e.target.dataset.k; if (k !== undefined) { s.i = +k; viewQuestion(); } };
    const cur = $('#nav .cur'); if (cur) cur.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  let askQuit = false;
  $('#quit').onclick = () => {
    if (exam) { if (!askQuit) { askQuit = true; $('#quit').textContent = 'Confirmer ?'; return; } return finishExam(); }
    if (s.mode === 'review') { S.session = s.back === 'result' ? s.parent : null; return go(s.back); }
    S.session = null; go(s.tab);
  };
  const nl = $('.note-page');
  if (nl) { nl.onchange = () => saveNote(it, nl.value); nl.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); nl.blur(); } }; }
  if (exam) {
    clearInterval(timerId); // viewQuestion est rappelée à chaque clic : sans ça, un minuteur de plus s'empile à chaque fois
    const tick = () => {
      const left = Math.max(0, s.endAt - Date.now()), m = Math.floor(left / 60000), sec = Math.floor(left % 60000 / 1000);
      const el = $('#tm'); if (!el) return clearInterval(timerId);
      el.textContent = `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`; el.classList.toggle('low', left < 5 * 60000);
      if (left <= 0) { clearInterval(timerId); finishExam(); }
    };
    tick(); timerId = setInterval(tick, 500);
  }
}

function afterHtml(it, a) {
  const f = a.fautes, sc = a.score;
  const flags = it.flags || [];
  const t = it.tut, nt = S.notes.get(it.id);
  return `<div class="card" style="margin-top:12px">
    <div class="row between"><div><span class="score-big">${fmt(sc)}</span> <span class="mut">/ 1</span></div>
      <span class="pill ${sc === 1 ? 'ok' : sc === 0 ? 'ko' : 'warn'}">${f} faute${f > 1 ? 's' : ''}</span></div>
    ${flags.includes('erratum') ? `<div class="alert">Erratum possible sur ce corrigé : vérifie dans le TutAnat.</div>` : ''}
    ${flags.includes('question-sur-le-faux') ? `<div class="alert">Question posée sur le FAUX : les lettres attendues sont les propositions fausses.</div>` : ''}
    ${flags.includes('blague') ? `<div class="alert">Une proposition est une plaisanterie du sujet.</div>` : ''}
    ${it.note && !flags.length ? `<p class="mut">${esc(it.note)}</p>` : ''}
    ${it.ksrc === 'claude' ? `<div class="alert">Corrigé établi par Claude : à vérifier dans le TutAnat.</div>` : ''}
    <div class="tut"><b>TutAnat</b> · ${esc(tutLabel(it))}<br><small>${esc(t ? tutConf(t.conf) : '')}${t && t.alt ? ' · autre possibilité : Ch' + t.alt.join(', Ch') : ''}</small>
      <label class="f">Ma page exacte dans le Tut (pour retrouver la notion)</label>
      <input class="note-page" type="text" inputmode="numeric" placeholder="ex. 512" value="${esc(nt ? nt.page : '')}"></div>
  </div>`;
}

async function saveNote(it, page) {
  const n = { id: it.id, page: page.trim() };
  if (n.page) { S.notes.set(it.id, n); await DB.put('notes', n); } else { S.notes.delete(it.id); await DB.del('notes', it.id); }
  toast('Page enregistrée');
}

// persist = false : on note la réponse (pour le résultat affiché) sans toucher à la progression ni à l'historique.
async function record(it, a, mode, ms, persist = true) {
  const f = fautes(a.picked, it.key), sc = scoreFromFautes(f), now = Date.now();
  a.fautes = f; a.score = sc; a.done = true;
  if (!persist) return;
  const prev = S.stats.get(it.id);
  const ns = nextState(prev ? { box: prev.box, due: prev.due } : undefined, sc, now, S.settings.examDate);
  const st = { id: it.id, box: ns.box, due: ns.due, n: (prev ? prev.n : 0) + 1, last: sc, lastTs: now, lastConf: a.conf || null };
  S.stats.set(it.id, st);
  await DB.put('attempts', { itemId: it.id, ts: now, mode, picked: a.picked.slice(), fautes: f, score: sc, conf: a.conf || null, ms });
  await DB.put('state', st);
  S.attempts++;
}

async function advance() {
  const s = S.session, it = s.list[s.i], a = s.ans[s.i];
  if (s.mode === 'exam') {
    if (s.i === s.list.length - 1) return finishExam();
    s.i++; return viewQuestion();
  }
  if (!a.done) { await record(it, a, s.mode, Date.now() - s.startTs); return viewQuestion(); }
  if (s.mode === 'review') { S.session = s.back === 'result' ? s.parent : null; return go(s.back); }
  if (s.i === s.list.length - 1) return go('result');
  s.i++; s.startTs = Date.now(); viewQuestion();
}

async function finishExam() {
  const s = S.session; if (!s || s.finishing) return; s.finishing = true; clearInterval(timerId);
  // Une question laissée sans aucune case cochée compte dans la note, mais n'entre pas dans la progression ni le carnet d'erreurs.
  for (let k = 0; k < s.list.length; k++) await record(s.list[k], s.ans[k], 'exam', null, s.ans[k].picked.length > 0);
  const score = s.ans.reduce((x, a) => x + a.score, 0);
  S.lastExam = { score, max: s.list.length, ts: Date.now(), mins: Math.round((Date.now() - s.startTs) / 60000) };
  await DB.kvSet('lastExam', S.lastExam);
  await DB.kvDel('examSession'); S.pending = null;
  go('result');
}

/* ---------- BILAN ---------- */
function viewResult() {
  const s = S.session, v = $('#view');
  if (!s) return go('home');
  const done = s.ans.map((a, k) => ({ a, it: s.list[k], k })).filter(x => x.a.done);
  const sum = done.reduce((t, x) => t + x.a.score, 0), n = done.length || 1;
  const perfect = done.filter(x => x.a.score === 1).length;
  const byB = {};
  done.forEach(x => { const o = (byB[x.it.blk] ||= { sum: 0, n: 0 }); o.sum += x.a.score; o.n++; });
  const wrong = done.filter(x => x.a.score < 1);
  v.innerHTML = `<h1>${s.mode === 'exam' ? 'Résultat de l\'examen' : 'Bilan'}</h1>
    <div class="card"><div class="score-big">${fmt(sum)} <span class="mut" style="font-size:24px">/ ${done.length}</span></div>
      <p class="mut">${perfect} QCM parfaits · ${wrong.length} à revoir${S.lastExam && s.mode === 'exam' ? ` · ${S.lastExam.mins} min` : ''}</p></div>
    <h2>Par bloc</h2><div class="card">${Object.entries(byB).map(([b, o]) => {
      const p = o.sum / o.n; return `<div style="margin:0 0 12px"><div class="row between"><span>${esc(S.blocks[b] || b)}</span><small>${fmt(o.sum)} / ${o.n}</small></div><div class="bar ${colorFor(p)}"><i style="width:${Math.round(p * 100)}%"></i></div></div>`;
    }).join('')}</div>
    <h2>Questions</h2><div class="list">${done.map(x => `<button class="item" data-k="${x.k}"><div class="row between"><span>${x.k + 1}. ${esc(x.it.q.slice(0, 70))}…</span><span class="pill ${x.a.score === 1 ? 'ok' : x.a.score === 0 ? 'ko' : 'warn'}">${fmt(x.a.score)}</span></div><small>${esc(tutLabel(x.it))}</small></button>`).join('')}</div>
    <div class="grid2"><button class="pri" id="again">${wrong.length ? 'Refaire mes erreurs' : 'Rejouer'}</button><button id="home">Accueil</button></div>`;
  v.querySelectorAll('.item').forEach(b => b.onclick = () => {
    const k = +b.dataset.k; startReview(s.list[k], s.ans[k], true, 'result');
  });
  $('#home').onclick = () => { S.session = null; go('home'); };
  $('#again').onclick = () => { const l = wrong.length ? wrong.map(x => x.it) : s.list; startSession('train', l, s.tab === 'exam' ? 'train' : s.tab); };
}

function startReview(it, a, done = true, back = 'result') {
  const parent = S.session;
  S.session = { mode: 'review', tab: back === 'result' ? (parent ? parent.tab : 'train') : 'errors', back, parent, list: [it], i: 0, startTs: Date.now(),
    ans: [{ ...a, picked: a.picked.slice(), done }] };
  go('q');
}

/* ---------- CARNET D'ERREURS ---------- */
function viewErrors() {
  const v = $('#view');
  if (!S.items.length) return go('home');
  const only = v.dataset.sure === '1';
  let errs = S.items.filter(it => { const s = S.stats.get(it.id); return s && s.last < 1; });
  const all = errs.length;
  if (only) errs = errs.filter(it => S.stats.get(it.id).lastConf === 'sure');
  const groups = {};
  errs.forEach(it => { const g = it.tut && it.tut.ch ? 'Ch' + String(it.tut.ch).padStart(2, '0') + ' · ' + it.tut.name : (it.tut ? it.tut.name : 'Non classé'); (groups[g] ||= []).push(it); });
  v.innerHTML = `<h1>Carnet d'erreurs</h1>
    <div class="row wrap" style="margin-bottom:12px"><span class="mut grow">${all} erreur${all > 1 ? 's' : ''} en cours</span>
      <button id="fs" class="${only ? 'pri' : ''}" style="min-height:40px;padding:6px 14px">Sûr de moi</button>
      <button class="pri" id="rev" ${errs.length ? '' : 'disabled'} style="min-height:40px;padding:6px 14px">Réviser (${errs.length})</button></div>
    ${!errs.length ? '<div class="card"><p class="mut">Rien à revoir pour le moment. Les QCM ratés apparaîtront ici avec leur chapitre et leurs pages dans le TutAnat.</p></div>' : ''}
    ${Object.keys(groups).sort().map(g => `<h2>${esc(g.replace(/^Ch0?/, 'Ch'))}</h2><div class="list">${groups[g].map(it => {
      const st = S.stats.get(it.id), nt = S.notes.get(it.id);
      return `<button class="item" data-id="${esc(it.id)}"><div class="row between"><span>${esc(it.q.slice(0, 80))}…</span><span class="pill ${st.last === 0 ? 'ko' : 'warn'}">${fmt(st.last)}</span></div>
        <small>${esc(itemLabel(it))} · ${esc(tutLabel(it))}${nt && nt.page ? ' · <b>ma page : ' + esc(nt.page) + '</b>' : ''}${st.lastConf === 'sure' ? ' · <b style="color:var(--ko)">sûr de toi</b>' : ''}</small></button>`;
    }).join('')}</div>`).join('')}`;
  $('#fs').onclick = () => { v.dataset.sure = only ? '0' : '1'; viewErrors(); };
  $('#rev').onclick = () => startSession('errors', errs.slice().sort(() => Math.random() - .5), 'errors');
  v.querySelectorAll('.item').forEach(b => b.onclick = () => {
    S.session = null;
    startReview(S.byId.get(b.dataset.id), { picked: [], conf: null }, false, 'errors');
  });
}

/* ---------- RÉGLAGES ---------- */
function viewSettings() {
  const v = $('#view'), n = scorables().length;
  v.innerHTML = `<h1>Réglages</h1>
    <div class="card"><h3>Date de l'examen</h3><input type="date" id="ed" value="${esc(S.settings.examDate)}"><p class="mut">Les révisions sont plafonnées pour que tout soit revu avant cette date.</p></div>
    <div class="card"><h3>Base de QCM</h3><p class="mut">${S.items.length} QCM chargés · ${n} notés · ${imgCount()} sur schéma exclus · ${S.items.filter(i => !Array.isArray(i.key)).length} sans corrigé (non notés).</p>
      <label class="btn big" style="display:block">Importer / mettre à jour la base<input id="fbase" type="file" accept=".json,application/json" hidden></label><p></p>
      <label class="btn big" style="display:block">Importer des corrections (JSON / JSONL)<input id="fcor" type="file" accept=".json,.jsonl,.txt" hidden></label><div id="prev"></div></div>
    <div class="card"><h3>Sauvegarde de ta progression</h3>
      <p class="mut">${S.attempts} réponse${S.attempts > 1 ? 's' : ''} enregistrée${S.attempts > 1 ? 's' : ''} sur cet appareil${S.lastBackup ? ' · dernière sauvegarde le ' + new Date(S.lastBackup).toLocaleDateString('fr-FR') : ''}. L'iPad et le PC ne partagent rien : utilise l'export / import pour les synchroniser. Supprimer l'icône ou vider Safari efface tout.</p>
      <button class="pri big" id="exp">Exporter la progression</button><p></p>
      <label class="btn big" style="display:block">Importer une sauvegarde<input id="fbk" type="file" accept=".json,application/json" hidden></label></div>
    <div class="card"><h3>Remise à zéro</h3><button class="ko big" id="rst">Effacer ma progression</button></div>
    <p class="mut">Stockage : ${S.mode === 'indexeddb' ? 'IndexedDB (fiable)' : '⚠ mémoire seulement (mode privé ?) : exporte souvent.'} · version 1</p>`;
  $('#ed').onchange = async e => { if (!e.target.value) return; S.settings.examDate = e.target.value; await DB.kvSet('settings', S.settings); toast('Date enregistrée'); };
  $('#fbase').onchange = e => previewBase(e.target.files[0]);
  $('#fcor').onchange = e => applyCorrections(e.target.files[0]);
  $('#exp').onclick = exportBackup;
  $('#fbk').onchange = e => importBackup(e.target.files[0]);
  let ask = false;
  $('#rst').onclick = async () => {
    if (!ask) { ask = true; $('#rst').textContent = 'Appuie encore pour confirmer'; return; }
    for (const st of ['attempts', 'state', 'notes']) await DB.clear(st);
    await DB.kvDel('lastExam'); await DB.kvDel('examSession'); S.stats.clear(); S.notes.clear(); S.attempts = 0; S.lastExam = null; S.pending = null;
    toast('Progression effacée'); viewSettings();
  };
}

const readJSON = async f => JSON.parse(await f.text());

async function previewBase(file) {
  if (!file) return;
  let doc; try { doc = await readJSON(file); } catch { return toast('Fichier illisible (JSON invalide).'); }
  const r = validateBase(doc), box = $('#prev') || $('#view');
  const sc = r.items.filter(scorable).length, dup = r.items.filter(i => S.byId.has(i.id)).length;
  const html = `<div class="card" id="pv" style="margin-top:12px"><h3>Aperçu avant import</h3>
    <p>${r.items.length} QCM valides · ${sc} avec corrigé · ${dup} déjà présents (mis à jour).</p>
    ${r.errors.length ? `<div class="alert"><b>${r.errors.length} problème(s)</b><br>${r.errors.slice(0, 6).map(esc).join('<br>')}${r.errors.length > 6 ? '<br>…' : ''}</div>` : ''}
    <button class="pri big" id="doimp" ${r.items.length ? '' : 'disabled'}>Importer ${r.items.length} QCM</button></div>`;
  if ($('#pv')) $('#pv').remove();
  box.insertAdjacentHTML('beforeend', html);
  $('#doimp').onclick = async () => {
    const old = new Map(S.byId);
    const merged = r.items.map(it => { const o = old.get(it.id); return o && o.ksrc === 'claude' && !Array.isArray(it.key) ? o : it; });
    await DB.putMany('items', merged);
    await DB.kvSet('meta', { blocks: doc.blocks || S.blocks, chapters: (doc.tut && doc.tut.chapters) || S.chapters, exam: doc.exam || S.examBlocks });
    await load(); toast(`${merged.length} QCM importés`); go('home');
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
  box.innerHTML = `<div class="card" style="margin-top:12px"><p>${applied} correction(s) appliquée(s) · ${missing} id inconnu(s)${r.errors.length ? ' · ' + r.errors.length + ' ligne(s) invalide(s)' : ''}. Les corrigés du Tutorat ne sont jamais écrasés.</p></div>`;
}

async function exportBackup() {
  const doc = { kind: 'qcm-backup', schemaVersion: 1, ts: Date.now(), settings: S.settings,
    attempts: await DB.getAll('attempts'), state: await DB.getAll('state'), notes: await DB.getAll('notes'),
    corrections: S.items.filter(i => i.ksrc === 'claude').map(i => ({ id: i.id, key: i.key })), lastExam: S.lastExam };
  const blob = new Blob([JSON.stringify(doc)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `qcm-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  S.lastBackup = Date.now(); await DB.kvSet('lastBackup', S.lastBackup); toast('Sauvegarde exportée');
}

async function importBackup(file) {
  if (!file) return;
  let doc; try { doc = await readJSON(file); } catch { return toast('Fichier illisible.'); }
  const r = validateBackup(doc); if (!r.ok) return toast(r.errors[0]);
  // Tout est préparé d'abord, puis écrit en UNE transaction : si ça échoue, l'ancienne progression reste intacte.
  const ops = [{ store: 'attempts', clear: true }, ...doc.attempts.map(a => ({ store: 'attempts', put: a })),
    { store: 'state', clear: true }, ...(doc.state || []).map(s => ({ store: 'state', put: s })),
    { store: 'notes', clear: true }, ...(doc.notes || []).map(n => ({ store: 'notes', put: n }))];
  if (doc.settings) ops.push({ store: 'kv', put: doc.settings, key: 'settings' });
  if (doc.lastExam) ops.push({ store: 'kv', put: doc.lastExam, key: 'lastExam' });
  (doc.corrections || []).forEach(c => { const it = S.byId.get(c.id); if (it && Array.isArray(c.key)) ops.push({ store: 'items', put: { ...it, key: c.key, ksrc: 'claude' } }); });
  try { await DB.transact(ops); } catch (e) { console.error(e); return toast('Import impossible : ta progression actuelle est conservée.'); }
  await load(); toast('Sauvegarde restaurée'); viewSettings();
}

/* ---------- raccourcis clavier (PC) ---------- */
document.addEventListener('keydown', e => {
  if (!S.session || !location.hash.startsWith('#/q') || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  const k = e.key.toUpperCase();
  if (LETTERS.includes(k)) { const b = document.querySelector(`.prop[data-l="${k}"]`); if (b && !b.disabled) b.click(); }
  else if (e.key === 'Enter') { const n = $('#nx'); if (n) n.click(); }
  else if (e.key === 'ArrowLeft' && $('#prev') && !$('#prev').disabled) $('#prev').click();
  else if (e.key === 'ArrowRight' && S.session.mode === 'exam') $('#nx').click();
});

/* ---------- démarrage ---------- */
window.addEventListener('hashchange', route);
(async () => {
  try { await load(); } catch (e) { console.error(e); }
  route();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
