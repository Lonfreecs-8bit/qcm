// Pipeline de révision par chapitre : des étapes fermées (action, pages, durée, seuil chiffré),
// planifiées de J0 à J+7, avec déblocage ou retour en arrière selon le score.
// Le cœur (notions, steps, evaluate, schedule) est pur et testé ; l'écran utilise le contexte fourni par app.js.
import { CURATED } from './pipeline-data.js';
import { AUTO } from './pipeline-data-auto.js';
const DAY = 864e5;
export const REVISION_DAYS = 14; // arrêt des nouveaux chapitres 2 semaines avant le concours (examens blancs complets)
export const PASS = 0.8;
export const MAX_DAY_MIN = 90; // au-delà, le J0 d'un chapitre est coupé sur deux jours
const sod = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
export const TUT_TAKE = 20;
const scorable = it => Array.isArray(it.key) && !(it.flags || []).includes('image');

/* ---------- notions les plus tombées (calculées depuis la base) ---------- */
const STOP = new Set(('les des une est sont par pour dans sur avec aux qui que leur leurs plus son ses cette ces entre elle elles ils pas peut être etre ont fait ainsi donc '
  + 'parmi suivantes propositions proposition concernant exacte exactes inexacte inexactes laquelle lesquelles cochez bonne bonnes réponse réponses reponse reponses vrai vraie faux fausse '
  + 'provient proviennent donne donnent passe passent situé située situés situées forme forment trouve trouvent termine terminent toutes tous tout aucune aucun niveau partie face bord muscle muscles nerf nerfs artère artères veine veines os chapitre plan région').split(' '));
const words = s => (s || '').toLowerCase().replace(/[’']/g, ' ').replace(/[^a-zàâçéèêëîïôûùüÿœæ0-9-]+/g, ' ').split(' ').filter(Boolean);
const GRAMS = new WeakMap(); // un QCM ne change pas de texte en cours d'usage : on ne le découpe qu'une fois
const grams = it => {
  if (GRAMS.has(it)) return GRAMS.get(it);
  const out = new Set();
  for (const txt of [it.q, ...Object.values(it.p || {})]) {
    const w = words(txt);
    for (let i = 0; i < w.length; i++) for (let n = 1; n <= 3 && i + n <= w.length; n++) {
      const g = w.slice(i, i + n);
      if (g.some(x => STOP.has(x)) || g.some(x => x.length < 3 && !/^[a-z]?\d/.test(x))) continue;
      if (n === 1 && g[0].length < 6) continue;
      out.add(g.join(' '));
    }
  }
  GRAMS.set(it, out);
  return out;
};
// Renvoie [{ label, n }] : n = nombre de QCM distincts (annales + examens blancs) qui citent la notion.
export function topNotions(items, ch, k = 8, name = '') {
  const nm = (name || '').toLowerCase();
  const inCh = items.filter(i => i.tut && i.tut.ch === ch), other = items.filter(i => !i.tut || i.tut.ch !== ch);
  if (!inCh.length) return [];
  const df = new Map(), dfo = new Map();
  inCh.forEach(i => grams(i).forEach(g => df.set(g, (df.get(g) || 0) + 1)));
  const keep = new Set([...df.keys()].filter(g => df.get(g) >= Math.max(3, inCh.length * 0.06)));
  other.forEach(i => grams(i).forEach(g => { if (keep.has(g)) dfo.set(g, (dfo.get(g) || 0) + 1); }));
  const score = g => df.get(g) * Math.log((items.length + 1) / (df.get(g) + (dfo.get(g) || 0) + 1));
  const ranked = [...keep].filter(g => (dfo.get(g) || 0) < df.get(g) * 3 && !(nm && nm.includes(g))).sort((a, b) => score(b) - score(a) || b.length - a.length);
  const out = [];
  for (const g of ranked) {
    if (out.some(o => o.label.includes(g) && o.n >= df.get(g) * 0.7)) continue; // déjà couvert par une notion plus longue
    const sub = out.findIndex(o => g.includes(o.label) && df.get(g) >= o.n * 0.7);
    if (sub >= 0) { out[sub] = { label: g, n: df.get(g) }; continue; }
    out.push({ label: g, n: df.get(g) });
    if (out.length >= k) break;
  }
  return out.filter(o => o.label.includes(' ') || !out.some(x => x !== o && x.label.includes(' ') && x.label.split(' ').includes(o.label))).sort((a, b) => b.n - a.n);
}

/* ---------- étapes d'un chapitre ---------- */
// ch : { n, name } ; items : toute la base. Renvoie les données fixes du pipeline du chapitre.
export function buildChapter(ch, items) {
  // Les QCM de fin de chapitre du TutAnat (src 'tutanat') servent à l'étape « QCM du TutAnat » seulement : ils ne comptent pas dans « QCM tombés » ni dans les notions.
  const base = items.filter(i => i.src !== 'tutanat'), all = base.filter(i => i.tut && i.tut.ch === ch.n);
  const tutQ = items.filter(i => i.src === 'tutanat' && i.tut && i.tut.ch === ch.n && scorable(i));
  const ok = p => Array.isArray(p) && p.length === 2 && p[0] && p[1];
  const pr = (ok(ch.p) ? [ch.p] : all.map(i => i.tut.p)).filter(ok);
  const p0 = pr.length ? Math.min(...pr.map(p => p[0])) : (Array.isArray(ch.p) && ch.p[0]) || null, p1 = pr.length ? Math.max(...pr.map(p => p[1])) : null;
  const pages = p0 && p1 ? p1 - p0 + 1 : 15;
  const sc = all.filter(scorable), ann = sc.filter(i => i.src === 'annales'), eb = sc.filter(i => i.src !== 'annales');
  const notions = topNotions(base, ch.n, 8, ch.name);
  const nn = notions.length || 6, what = notions.length ? `les ${nn} notions prioritaires ci-dessus` : `les ${nn} grandes parties du chapitre (titres du TutAnat)`, eachOf = what.replace(/^les /, 'des ');
  const readMin = Math.min(45, Math.max(10, Math.round(pages * 1.3)));
  const pg = p0 && p1 ? `p.${p0} à ${p1}` : p0 ? `p.${p0} à la fin du chapitre` : 'tout le chapitre';
  const steps = [
    { id: 'amphi', day: 0, kind: 'gift', title: 'Cours vu en amphi', min: 0, done: true },
    { id: 'blank', day: 0, kind: 'self', title: 'Carte blanche', min: 8, max: nn,
      action: `Sans rien ouvrir, écris tout ce que tu sais sur ${what}. Puis compare avec le TutAnat et compte celles qui sont justes.`,
      pass: `au moins ${Math.ceil(nn * PASS)} notions justes sur ${nn}`, fail: 'Recommence une fois après l\'étape 2.' },
    { id: 'read', day: 0, kind: 'self', title: 'Lecture ciblée unique', min: readMin, max: 1, pages: pg,
      action: `Une seule passe sur ${pg}. Tu cherches uniquement les notions prioritaires et les encadrés « notions récurrentes ». Pas de surlignage, pas de recopie.`,
      pass: 'lu une fois en entier, sans retour en arrière', fail: '' },
    { id: 'recall', day: 0, kind: 'self', title: 'Rappel actif', min: Math.max(10, Math.round(readMin * 0.8)), max: nn * 3,
      action: `Livre fermé, remplis un tableau vide : pour chacune ${eachOf}, 3 éléments (rapports, insertion ou origine, innervation, action, chiffre ou niveau). Corrige ensuite.`,
      pass: `au moins ${Math.ceil(nn * 3 * PASS)} cases justes sur ${nn * 3}`, fail: 'Refais le tableau uniquement sur les cases fausses, puis passe à Anki.' },
    { id: 'anki', day: 0, kind: 'pct', title: 'Anki : cartes nouvelles du chapitre', min: 25, max: 100,
      action: 'Toutes les cartes nouvelles du deck du chapitre, d\'abord celles des notions prioritaires.',
      pass: 'moins de 20 % de « À revoir » et 0 carte nouvelle restante', fail: 'Garde les cartes ratées pour demain, Anki s\'en charge.', invert: true },
    { id: 'tut', day: 0, kind: 'self', title: 'QCM du TutAnat', min: 15, max: 10,
      action: 'Les QCM de fin de chapitre du TutAnat, 90 s par QCM, cours fermé. Corrige, et pour chaque erreur retrouve la phrase exacte du cours.',
      pass: `au moins ${Math.ceil(10 * PASS)}/10`, fail: 'Refais l\'étape 4 uniquement sur les notions ratées.' },
    ann.length
      ? { id: 'ann', day: 2, kind: 'app', title: `Annales du chapitre (${ann.length} QCM)`, min: Math.ceil(ann.length * 1.5) + 3, ids: ann.map(i => i.id),
          action: 'Dans l\'app, 90 s par QCM. Chaque erreur devient une carte Anki.', pass: `au moins ${Math.round(PASS * 100)} %`, fail: 'Refais tes erreurs maintenant, puis l\'étape revient à J+4.' }
      : { id: 'ann', day: 2, kind: 'self', title: 'Re-test TutAnat', min: 15, max: 10,
          action: 'Pas d\'annale corrigée dans ta base pour ce chapitre : refais les QCM du TutAnat, cours fermé.', pass: `au moins ${Math.ceil(10 * PASS)}/10`, fail: 'Relis uniquement les phrases des erreurs.' },
    eb.length
      ? { id: 'eb', day: 7, kind: 'app', title: `Examens blancs ciblés (${Math.min(15, eb.length)} QCM)`, min: Math.ceil(Math.min(15, eb.length) * 1.5) + 3, ids: eb.map(i => i.id), take: 15,
          action: 'Dans l\'app, en priorité les QCM jamais vus ou ratés.', pass: `au moins ${Math.round(PASS * 100)} %`, fail: 'Refais tes erreurs, l\'étape revient à J+10.' }
      : { id: 'eb', day: 7, kind: 'self', title: 'Carte blanche à J+7', min: 10, max: nn,
          action: 'Recommence la carte blanche de l\'étape 1, sans rien ouvrir.', pass: `au moins ${Math.ceil(nn * PASS)} notions sur ${nn}`, fail: 'Repasse les cartes Anki du chapitre.' },
  ];
  const cur = CURATED[ch.n] || AUTO[ch.n];
  if (cur) curate(steps, cur.recall.rows ? cur : { ...cur, recall: { ...cur.recall, rows: (notions.length ? notions.map(x => x.label) : ['Partie 1', 'Partie 2', 'Partie 3']).slice(0, 8) } });
  // Base TutAnat importée : l'étape se fait dans l'app (20 QCM, 90 s chacun), la note /20 revient seule dans le pipeline.
  const tut = steps.find(s => s.id === 'tut');
  if (tutQ.length) {
    const take = Math.min(TUT_TAKE, tutQ.length);
    Object.assign(tut, { kind: 'app', ids: tutQ.map(i => i.id), take, title: `QCM du TutAnat (${take} QCM)`, min: Math.ceil(take * 1.5) + 3,
      action: `Dans l'app : ${take} QCM de fin de chapitre du TutAnat, 90 s par QCM, cours fermé. Pour chaque erreur, retrouve la phrase exacte du cours.`,
      pass: `au moins ${Math.ceil(take * PASS)}/${take} (${Math.round(PASS * 100)} %)`, fail: 'Refais l\'étape 4 uniquement sur les notions ratées.' });
    delete tut.max;
  }
  // Les longues séries de QCM du TutAnat (saisie à la main) sont coupées en deux séances.
  if (tut.max > 24) {
    const h = Math.ceil(tut.max / 2), part = (id, from, to) => ({ ...tut, id, title: `QCM du TutAnat ${from} à ${to}`, max: to - from + 1, min: Math.ceil((to - from + 1) * 1.5),
      action: tut.action.replace(/Les \d+ QCM/, `Les QCM ${from} à ${to}`), pass: `au moins ${Math.ceil((to - from + 1) * PASS)}/${to - from + 1}` });
    steps.splice(steps.indexOf(tut), 1, part('tut', 1, h), part('tut2', h + 1, tut.max));
  }
  // Répartition : les étapes d'apprentissage remplissent les jours dans l'ordre sans dépasser MAX_DAY_MIN,
  // puis les rappels gardent leur écart (J+2 et J+7 après le dernier jour d'apprentissage).
  let day = 0, load = 0;
  for (const s of steps) {
    if (s.kind === 'gift' || s.id === 'ann' || s.id === 'eb') continue;
    if (load && load + s.min > MAX_DAY_MIN) { day++; load = 0; }
    s.day = day; load += s.min;
  }
  steps.find(s => s.id === 'ann').day = day + 2; steps.find(s => s.id === 'eb').day = day + 7;
  const j0min = day;
  return { n: ch.n, name: ch.name, pages: pg, weight: all.length, notions, steps, split: j0min > 0, days: j0min + 1, total: steps.reduce((s, x) => s + x.min, 0),
    curated: !!cur, auto: !!(cur && cur.auto), traps: cur ? cur.traps : [], mnemos: cur ? cur.mnemos : [], parts: cur ? cur.parts : [], of: cur ? cur.of : null, recurrent: cur && cur.notions ? cur.notions : [] };
}

// Remplace les consignes génériques par celles rédigées pour le chapitre (pipeline-data.js).
export function curate(steps, cur) {
  const s = id => steps.find(x => x.id === id), n80 = m => Math.ceil(m * PASS);
  const b = s('blank'); b.max = cur.blank.max;
  b.action = `Sans rien ouvrir, écris ${cur.blank.what}. Puis compare avec le TutAnat et compte les éléments justes.`;
  b.pass = `au moins ${n80(b.max)} justes sur ${b.max}`;
  const r = s('read'); r.min = Math.min(45, Math.max(10, Math.round(cur.of * 0.8)));
  r.pages = `${cur.of} pages`; r.parts = cur.parts;
  r.action = 'Une seule passe, partie par partie (pages du PDF du chapitre ci-dessous). Arrête-toi sur chaque piège listé à droite. Pas de surlignage, pas de recopie.';
  const rc = s('recall'), cells = cur.recall.rows.length * cur.recall.cols.length; rc.max = cells; rc.table = cur.recall;
  rc.min = Math.max(10, Math.round(cells * 0.6));
  rc.action = `Livre fermé, remplis le tableau ${cur.recall.cols.join(' / ')} pour : ${cur.recall.rows.join(', ')}. Corrige ensuite avec le TutAnat.`;
  rc.pass = `au moins ${n80(cells)} cases justes sur ${cells}`;
  const t = s('tut'); t.max = cur.tut; t.min = Math.ceil(cur.tut * 1.5);
  t.action = `Les ${cur.tut} QCM de fin de chapitre du TutAnat, 90 s par QCM, cours fermé. Pour chaque erreur, retrouve le piège dans la liste et la phrase exacte du cours.`;
  t.pass = `au moins ${n80(cur.tut)}/${cur.tut}`;
  const a = s('ann'); if (a.kind === 'self') { a.max = cur.tut; a.min = t.min; a.pass = `au moins ${n80(cur.tut)}/${cur.tut}`; }
}

/* ---------- évaluation ---------- */
// Renvoie { ok, retryIn } : retryIn = jours avant de refaire l'étape en cas d'échec (0 = tout de suite).
export function evaluate(step, value) {
  if (step.kind === 'gift') return { ok: true, retryIn: 0 };
  const r = step.kind === 'app' ? value : step.kind === 'pct' ? value / 100 : step.max ? value / step.max : value;
  const ok = step.invert ? r < 0.2 : r >= PASS;
  return { ok, ratio: r, retryIn: ok ? 0 : step.day <= 1 ? 0 : 2 };
}

/* ---------- planification ---------- */
// prog : { [n]: { start: ts J0, steps: { id: { ok, v, ts, due } } } } ; rest : jours de repos (0 = dimanche).
// Chaque chapitre non commencé reçoit un J0, par poids décroissant (QCM tombés), jusqu'à 7 jours avant la fin des nouveaux chapitres.
// order : ordre des chapitres choisi dans le Planning (sinon par poids) ; skip : chapitres sautés dans le Planning.
export function schedule({ chapters, prog = {}, examDate, rest = [], order = [], skip = [], now = Date.now() }) {
  const today = sod(now), exam = sod(new Date(examDate + 'T00:00:00').getTime()), stop = addDays(exam, -REVISION_DAYS);
  const R = new Set(rest), lastJ0 = addDays(stop, -9); // J+7 du dernier jour d'apprentissage avant la phase d'examens blancs
  const sk = new Set(skip), pos = new Map(order.map((n, i) => [n, i]));
  chapters = chapters.filter(c => !sk.has(c.n) || (prog[c.n] && prog[c.n].start));
  // les jours d'apprentissage des chapitres déjà démarrés sont occupés : le chapitre suivant commence après
  const busy = new Set();
  for (const c of chapters) { const r = prog[c.n]; if (r && r.start) for (let k = 0; k < (c.days || 1); k++) busy.add(addDays(sod(r.start), k)); }
  const days = []; for (let t = today; t <= lastJ0; t = addDays(t, 1)) if (!R.has(new Date(t).getDay()) && !busy.has(t)) days.push(t);
  const todo = chapters.filter(c => !prog[c.n] || !prog[c.n].start).sort((a, b) => (pos.has(a.n) && pos.has(b.n) ? pos.get(a.n) - pos.get(b.n) : pos.has(a.n) ? -1 : pos.has(b.n) ? 1 : b.weight - a.weight || a.n - b.n));
  // chaque chapitre occupe ses jours d'apprentissage ; si tout ne tient pas, les départs sont resserrés
  const need = todo.reduce((s, c) => s + (c.days || 1), 0), f = days.length && need > days.length ? days.length / need : 1;
  const perDay = days.length ? Math.max(1, Math.ceil(need / days.length)) : todo.length;
  const j0 = new Map(); let cum = 0;
  for (const c of todo) { j0.set(c.n, days.length ? days[Math.min(days.length - 1, Math.floor(cum * f))] : today); cum += c.days || 1; }
  chapters.forEach(c => { if (prog[c.n] && prog[c.n].start) j0.set(c.n, sod(prog[c.n].start)); });
  const tasks = [];
  for (const c of chapters) {
    const start = j0.get(c.n), st = (prog[c.n] && prog[c.n].steps) || {};
    for (const s of c.steps) {
      if (s.kind === 'gift') continue;
      const rec = st[s.id];
      if (rec && rec.ok) continue;
      const due = rec && rec.due ? sod(rec.due) : addDays(start, s.day);
      tasks.push({ n: c.n, step: s.id, day: s.day, due, title: s.title, min: s.min, retry: !!(rec && !rec.ok) });
    }
  }
  const dueNow = tasks.filter(t => t.due <= today);
  // chapitre du jour : le premier dont il reste une étape de J0 ; le reste du jour = rappels (J+2, J+7, reprises)
  const firstOpen = dueNow.find(t => t.due <= today && c0(chapters, t).day <= 1);
  return { chapters, j0, perDay, tasks, today: dueNow, focus: firstOpen ? firstOpen.n : null, stop, late: !!todo.length && !days.length,
    minutes: dueNow.reduce((s, t) => s + t.min, 0) };
}
const c0 = (chapters, t) => chapters.find(c => c.n === t.n).steps.find(s => s.id === t.step);

export function progressOf(c, rec = {}) {
  const st = rec.steps || {};
  const real = c.steps.filter(s => s.kind !== 'gift'), done = real.filter(s => st[s.id] && st[s.id].ok).length; // « cours vu en amphi » ne compte pas
  return { done, total: real.length, pct: Math.round(done / real.length * 100) };
}

/* ---------- écran ---------- */
let C = null;
export const init = ctx => { C = ctx; };
const fmtD = t => new Date(t).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
async function load() { return (await C.DB.kvGet('pipe')) || { chapters: {}, ts: 0 }; }
async function save(p) { p.ts = Date.now(); await C.DB.kvSet('pipe', p); C.onChange && C.onChange(); }
let memo = null; // S.items et S.chapters sont remplacés (jamais modifiés) quand la base change : la référence suffit
function chapterList() {
  const S = C.S, m = new Map();
  if (memo && memo.items === S.items && memo.chapters === S.chapters) return memo.list;
  (S.chapters && S.chapters.length ? S.chapters : []).forEach(c => m.set(c.n, { n: c.n, name: c.name, p: c.p }));
  S.items.forEach(i => { if (i.tut && i.tut.ch && !m.has(i.tut.ch)) m.set(i.tut.ch, { n: i.tut.ch, name: i.tut.name }); });
  const list = [...m.values()].sort((a, b) => a.n - b.n).map(c => buildChapter(c, S.items));
  memo = { items: S.items, chapters: S.chapters, list };
  return list;
}
async function current() {
  const S = C.S, chs = chapterList(), p = await load(), plan = (await C.DB.kvGet('plan')) || {};
  return { chs, p, sch: schedule({ chapters: chs, prog: p.chapters, examDate: S.settings.examDate, rest: plan.rest || [], order: plan.order || [], skip: plan.skip || [] }) };
}
// QCM réservés aux étapes à venir (chapitres commencés, étape pas encore validée) et ordre des chapitres à privilégier.
export function hints(chs, prog = {}) {
  const reserved = new Set(), started = [];
  for (const c of chs) {
    const rec = prog[c.n]; if (!rec || !rec.start) continue;
    started.push({ n: c.n, t: rec.start });
    for (const s of c.steps) if (s.ids && !(rec.steps && rec.steps[s.id] && rec.steps[s.id].ok)) s.ids.forEach(id => reserved.add(id));
  }
  return { reserved, order: started.sort((a, b) => a.t - b.t).map(x => x.n) };
}
// Séance du jour : retire les QCM réservés et classe les nouveaux QCM (chapitres du pipeline d'abord, puis l'ordre du planning).
export function dailyPool(plan, h, planOrder = []) {
  const p = { ...plan, unseen: plan.unseen.filter(it => !h.reserved.has(it.id) && it.src !== 'tutanat') };
  const rank = new Map(); [...h.order, ...planOrder].forEach(n => { if (!rank.has(n)) rank.set(n, rank.size); });
  const prefer = p.unseen.filter(it => it.tut && rank.has(it.tut.ch)).sort((a, b) => rank.get(a.tut.ch) - rank.get(b.tut.ch)).map(it => it.id);
  return { plan: p, prefer };
}
export async function dailyHints() { const { chs, p } = await current(); return hints(chs, p.chapters); }
export async function focus() { if (!C || !C.S.items.length) return null; const { sch } = await current(); return sch.focus; }

// Étape suivante d'un chapitre (première non validée) et nombre d'étapes restantes.
const nextStep = (c, rec) => c.steps.find(s => s.kind !== 'gift' && !(rec && rec.steps && rec.steps[s.id] && rec.steps[s.id].ok));
const ring = (pct, size = 46) => `<span class="ring" style="--p:${pct / 100};--c:var(${pct === 100 ? '--ok' : '--acc'});width:${size}px;height:${size}px"><span class="num">${pct}</span></span>`;
const tagCls = tag => (tag === 'J0' || tag === 'J+1' ? 'pp-new' : 'pp-rap');

export async function homeCard(box) {
  if (!box || !C.S.items.length) return false;
  const { chs, p, sch } = await current(); if (!box.isConnected) return true;
  const f = sch.focus && chs.find(c => c.n === sch.focus), rap = groupToday(sch.today).filter(g => g.n !== sch.focus);
  const nx = f && nextStep(f, p.chapters[f.n]), pr = f && progressOf(f, p.chapters[f.n]);
  box.hidden = false;
  box.innerHTML = `<a class="ghead" href="#/pipe"><span>${C.ic('target', { size: 18 })} Pipeline du jour</span><span class="num">${sch.minutes ? '≈ ' + sch.minutes + ' min' : 'à jour'}</span></a>
    <div class="pad2 pp-home">${f ? `<div class="pp-focus">${ring(pr.pct)}<span class="grow"><b>Ch${f.n} · ${C.esc(f.name)}</b><small>Prochaine étape : ${C.esc(nx ? nx.title : 'aucune')}${nx && nx.min ? ' · ' + nx.min + ' min' : ''}</small></span></div>
        <a class="btn pri block" href="#/pipe/${f.n}">Continuer</a>`
      : `<div class="pp-focus"><span class="grow"><b>${rap.length ? 'Rappels du jour' : 'Rien de prévu aujourd\'hui'}</b><small>${rap.length ? 'Pas de nouveau chapitre aujourd\'hui.' : 'Tu peux avancer le prochain chapitre.'}</small></span></div>`}
      ${rap.length ? `<div class="pp-chips">${rap.map(g => `<a class="pill ${g.retry ? 'ko' : 'wa'}" href="#/pipe/${g.n}">Ch${g.n} · ${g.tag}</a>`).join('')}</div>` : ''}</div>`;
  return true;
}

let timer = null;
export async function view(arg) {
  clearInterval(timer);
  const v = C.$('#view'), { S, esc, ic } = C;
  if (!S.items.length) return C.go('home');
  const { chs, p, sch } = await current(); if (document.body.dataset.route !== 'pipe') return;
  if (arg) return viewChapter(+arg, chs, p, sch);
  const today = sod(Date.now()), groups = groupToday(sch.today);
  const week = []; for (let i = 1; i <= 7; i++) { const d = addDays(today, i); week.push({ d, g: groupToday(sch.tasks.filter(t => t.due === d)) }); }
  const doneN = chs.filter(c => progressOf(c, p.chapters[c.n]).pct === 100).length;
  const startedN = chs.filter(c => p.chapters[c.n] && p.chapters[c.n].start).length;
  const f = sch.focus && chs.find(c => c.n === sch.focus);
  const card = c => { const rec = p.chapters[c.n], pr = progressOf(c, rec), st = pr.pct === 100 ? 'done' : rec && rec.start ? 'now' : 'next', nx = nextStep(c, rec);
    return `<a class="pp-card ${st}" href="#/pipe/${c.n}">${ring(pr.pct, 42)}<span class="grow"><b>Ch${c.n} · ${esc(c.name)}</b><small class="num">${c.weight} QCM · ${st === 'done' ? 'bouclé' : st === 'now' ? esc(nx ? nx.title : '') : 'J0 ' + fmtD(sch.j0.get(c.n))}</small></span></a>`; };
  v.innerHTML = `<div class="page wide"><h1>Pipeline</h1><p class="sub">Une étape à la fois, avec un seuil à atteindre. Nouveaux chapitres jusqu'au ${fmtD(sch.stop)}, puis examens blancs complets.</p>
    ${sch.late ? '<div class="alert">Il ne reste plus assez de jours pour démarrer tous les chapitres avant la phase d\'examens blancs : démarre-en deux par jour.</div>' : ''}
    <section class="grp"><div class="kpis pp-kpis">
      <div><label>Aujourd'hui</label><b class="num">${sch.minutes}<small> min</small></b></div>
      <div><label>Bouclés</label><b class="num">${doneN}<small> / ${chs.length}</small></b></div>
      <div><label>En cours</label><b class="num">${startedN - doneN}</b></div>
      <div><label>Derniers J0</label><b class="pp-kdate">${fmtD(addDays(sch.stop, -7))}</b></div></div></section>
    <section class="grp"><div class="ghead"><span>Aujourd'hui</span><span class="num">${groups.length} bloc${groups.length > 1 ? 's' : ''}</span></div>
      ${f ? (() => { const rec = p.chapters[f.n], nx = nextStep(f, rec), pr = progressOf(f, rec);
        return `<div class="pad2 pp-today"><div class="pp-focus">${ring(pr.pct, 58)}<span class="grow"><small>Chapitre du jour</small><b class="pp-big">Ch${f.n} · ${esc(f.name)}</b><small class="num">${pr.done}/${pr.total} étapes · prochaine : ${esc(nx ? nx.title : '')}</small></span><a class="btn pri" href="#/pipe/${f.n}">Continuer</a></div></div>`; })() : ''}
      <div class="plist">${groups.filter(g => g.n !== sch.focus || !f).map(g => { const c = chs.find(x => x.n === g.n);
        return `<a class="prow pp-row" href="#/pipe/${g.n}"><span class="pill ${g.retry ? 'ko' : tagCls(g.tag) === 'pp-new' ? '' : 'wa'}">${g.tag}</span><span class="grow"><b>Ch${g.n} · ${esc(c.name)}</b><small>${esc(g.steps.join(' · '))}${g.retry ? ' · reprise' : ''}</small></span><span class="num mut">${g.min} min</span>${ic('chev', { size: 18 })}</a>`; }).join('')
        || (f ? '' : '<div class="prow"><span class="grow"><b>Rien à faire aujourd\'hui</b><small>Tu peux démarrer le prochain chapitre en avance.</small></span></div>')}</div></section>
    <section class="grp"><div class="ghead"><span>7 prochains jours</span><span class="pp-legend"><span class="pill">J0</span><span class="pill wa">rappel</span></span></div>
      <div class="pp-week">${week.map(w => `<div class="pp-day"><small>${fmtD(w.d)}</small>${w.g.length ? w.g.map(g => `<a class="pill ${tagCls(g.tag) === 'pp-new' ? '' : 'wa'}" href="#/pipe/${g.n}">Ch${g.n}<i>${g.tag}</i></a>`).join('') : '<span class="mut">repos</span>'}</div>`).join('')}</div></section>
    <div class="sech"><h2>Chapitres</h2><span class="mut">par poids aux examens</span></div>
    <div class="pp-grid">${chs.slice().sort((a, b) => b.weight - a.weight).map(card).join('')}</div></div>`;
}
const shortT = t => (t.day ? 'J+' + t.day : 'J0');
// une ligne par chapitre et par type de jour (les étapes d'un même jour d'un chapitre sont regroupées)
export function groupToday(tasks) {
  const m = new Map();
  for (const t of tasks) { const k = t.n + ':' + shortT(t), g = m.get(k) || m.set(k, { n: t.n, tag: shortT(t), steps: [], min: 0, retry: false }).get(k); g.steps.push(t.title); g.min += t.min; g.retry = g.retry || t.retry; }
  return [...m.values()];
}

function viewChapter(n, chs, p, sch) {
  const v = C.$('#view'), { esc, ic } = C, c = chs.find(x => x.n === n);
  if (!c) return C.go('pipe');
  const rec = p.chapters[n] || { steps: {} }, st = rec.steps || {}, pr = progressOf(c, rec), j0 = sch.j0.get(n);
  const max = Math.max(1, ...c.notions.map(x => x.n)), cur = nextStep(c, rec);
  v.innerHTML = `<div class="page wide"><p><a href="#/pipe" class="pp-back">${ic('back', { size: 16 })} Pipeline</a></p>
    <div class="pp-head">${ring(pr.pct, 64)}<div class="grow"><h1>Ch${n} · ${esc(c.name)}</h1><p class="sub num">${pr.done}/${pr.total} étapes${cur ? ' · prochaine : ' + esc(cur.title) : ' · chapitre bouclé'}</p></div></div>
    <section class="grp"><div class="kpis pp-kpis">
      <div><label>QCM tombés</label><b class="num">${c.weight}</b></div>
      <div><label>TutAnat</label><b class="pp-kdate">${c.of ? c.of + ' pages' : esc(c.pages.replace(/^p\./, 'p. '))}</b></div>
      <div><label>Durée totale</label><b class="num">${c.total}<small> min</small></b></div>
      <div><label>J0</label><b class="pp-kdate">${fmtD(j0)}</b>${c.days > 1 ? `<small class="pp-kdays">apprentissage sur ${c.days} jours</small>` : ''}</div></div></section>
    <div class="pp-cols ${c.curated ? 'cur' : ''}"><div class="hcol pp-c-steps">
      <section class="grp"><div class="ghead"><span>Étapes</span><span class="num">${pr.done}/${pr.total}</span></div><ol class="pp-steps">${c.steps.map((s, i) => stepRow(s, i, st[s.id], j0, cur)).join('')}</ol></section>
      <section class="grp"><div class="ghead"><span>Règles</span></div><ul class="pp-rules"><li>${ic('x', { size: 16 })} Relire tout le chapitre</li><li>${ic('x', { size: 16 })} Recopier une fiche</li><li>${ic('x', { size: 16 })} Refaire les QCM déjà justes</li><li class="ok">${ic('check', { size: 16 })} Sous le seuil : refaire l'étape</li></ul></section>
    </div><div class="hcol pp-c-side">
      ${c.traps.length ? `<section class="grp"><div class="ghead"><span>Pièges tombés en QCM</span><span class="num">${c.traps.length}</span></div><ul class="pp-traps">${c.traps.map(x => `<li><span>${esc(x.t)}</span><small class="num">${esc(x.ref)}</small></li>`).join('')}</ul></section>
      ${c.recurrent.length ? `<section class="grp"><details class="pp-det"><summary class="ghead"><span>Notions récurrentes (pour corriger la carte blanche)</span><span class="num">${c.recurrent.length}</span></summary><ul class="pp-mnemo">${c.recurrent.map(m => `<li>${esc(m)}</li>`).join('')}</ul></details></section>` : ''}
      ${c.mnemos.length ? `<section class="grp"><div class="ghead"><span>Mnémos du TutAnat</span></div><ul class="pp-mnemo">${c.mnemos.map(m => `<li>${esc(m)}</li>`).join('')}</ul></section>` : ''}` : ''}
      ${!c.curated && c.notions.length ? `<section class="grp"><div class="ghead"><span>Notions prioritaires</span><span>QCM</span></div><div class="pad2">${c.notions.map(x => `<div class="pnot"><span>${esc(x.label)}</span><i style="--w:${Math.round(x.n / max * 100)}%"></i><b class="num">${x.n}</b></div>`).join('')}
        <p class="pp-note">Calculé depuis tes annales et examens blancs. Croise avec l'encadré « notions récurrentes » du TutAnat.</p></div></section>` : ''}

    </div></div></div>`;
  v.querySelectorAll('[data-go]').forEach(b => b.onclick = () => launch(c, c.steps.find(s => s.id === b.dataset.go)));
  v.querySelectorAll('.pnum').forEach(w => {
    const o = w.querySelector('output'), mx = +w.dataset.max, set = x => { o.value = String(Math.max(0, Math.min(mx, x))); o.textContent = o.value; w.closest('form').querySelector('.err').textContent = ''; };
    w.querySelector('[data-d="-"]').onclick = () => set(+(o.value || 0) - (w.dataset.step ? +w.dataset.step : 1));
    w.querySelector('[data-d="+"]').onclick = () => set(+(o.value || 0) + (w.dataset.step ? +w.dataset.step : 1));
  });
  v.querySelectorAll('form[data-val]').forEach(f => f.onsubmit = async e => {
    e.preventDefault();
    const s = c.steps.find(x => x.id === f.dataset.val);
    if (f.dataset.one) return record(n, s, 1);
    const o = f.querySelector('output'), err = f.querySelector('.err');
    if (!o.dataset.touched && o.value === '') { err.textContent = 'Indique ton score avec − et +.'; return; }
    await record(n, s, +o.value);
  });
  v.querySelectorAll('.pnum button').forEach(b => b.addEventListener('click', () => { b.closest('.pnum').querySelector('output').dataset.touched = '1'; }));
  v.querySelectorAll('[data-time]').forEach(b => b.onclick = () => startTimer(b, +b.dataset.time));
  v.querySelectorAll('.pp-step.done, .pp-step.later').forEach(li => li.querySelector('.pp-st-h').onclick = () => li.classList.toggle('open'));
  const now = v.querySelector('.pp-step.now'); if (now && pr.done > 2) now.scrollIntoView({ block: 'center' });
}
function stepRow(s, i, rec, j0, cur) {
  const { esc, ic } = C, ok = s.kind === 'gift' || (rec && rec.ok), isCur = cur && cur.id === s.id;
  const due = rec && rec.due ? rec.due : addDays(j0, s.day), cls = ok ? 'done' : isCur ? 'now' : 'later';
  const resTxt = rec && rec.v != null ? (s.kind === 'app' ? Math.round(rec.v * 100) + ' %' : rec.v + (s.kind === 'pct' ? ' %' : '/' + s.max)) : '';
  const badge = ok ? `<span class="pill ok">${resTxt || 'fait'}</span>` : rec && !rec.ok ? `<span class="pill ko">${resTxt} · ${fmtD(due)}</span>` : `<span class="pill">${s.day ? 'J+' + s.day : 'J0'}</span>`;
  const step = s.kind === 'pct' ? 5 : 1, start = s.kind === 'pct' ? '' : '';
  const input = s.kind === 'app' ? `<button type="button" class="btn pri" data-go="${s.id}">${ic('train', { size: 18 })} Lancer les QCM</button>`
    : s.max === 1 ? `<form data-val="${s.id}" data-one="1"><button class="btn pri">${ic('check', { size: 18 })} C'est fait</button></form>`
    : `<form class="pform" data-val="${s.id}"><span class="pnum" data-max="${s.max}" data-step="${step}"><button type="button" class="btn ico" data-d="-" aria-label="Moins">−</button><output class="num" aria-live="polite">${start}</output><button type="button" class="btn ico" data-d="+" aria-label="Plus">+</button></span><span class="mut">${s.kind === 'pct' ? '% à revoir' : '/ ' + s.max}</span><button class="btn pri">Valider</button><small class="err koc"></small></form>`;
  return `<li class="pp-step ${cls}"><div class="pp-st-h"><span class="pp-dot">${ok ? ic('check', { size: 16 }) : i}</span><span class="grow"><b>${esc(s.title)}</b><small class="num">${s.min ? s.min + ' min' : ''}${s.pages ? ' · ' + esc(s.pages) : ''}${s.day ? ' · ' + fmtD(due) : ''}</small></span>${badge}</div>
    ${s.kind !== 'gift' && !ok ? `<div class="pp-st-b"><p>${esc(s.action)}</p>${s.parts ? `<ul class="pp-parts">${s.parts.map(x => `<li><span>${esc(x.t)}</span><small class="num">p. ${esc(x.p)}</small></li>`).join('')}</ul>` : ''}<p class="pp-pass">${ic('target', { size: 15 })} <span>Validé si ${esc(s.pass)}${s.fail ? `<br><span class="mut">Sinon : ${esc(s.fail)}</span>` : ''}</span></p>
      <div class="pp-act">${s.min ? `<button type="button" class="chip2 pp-timer" data-time="${s.min}">${ic('clock', { size: 16 })} <span>${s.min}:00</span></button>` : ''}${input}</div></div>` : ''}</li>`;
}
function startTimer(b, min) {
  clearInterval(timer);
  const lab = b.querySelector('span'), end = Date.now() + min * 60000;
  b.classList.add('on');
  const tick = () => { const r = Math.max(0, end - Date.now()), m = Math.floor(r / 60000), s = Math.floor(r / 1000) % 60;
    if (!b.isConnected) return clearInterval(timer);
    lab.textContent = r ? `${m}:${String(s).padStart(2, '0')}` : 'Terminé'; if (!r) { clearInterval(timer); b.classList.remove('on'); C.toast('Temps écoulé : arrête-toi et valide l\'étape.'); } };
  tick(); timer = setInterval(tick, 1000);
}
async function record(n, s, val) {
  const p = await load(), rec = p.chapters[n] || (p.chapters[n] = { start: sod(Date.now()), steps: {} });
  if (!rec.start) rec.start = sod(Date.now());
  const e = evaluate(s, val);
  rec.steps[s.id] = { ok: e.ok, v: val, ts: Date.now(), due: e.ok ? null : addDays(sod(Date.now()), e.retryIn) };
  await save(p); C.onStep && C.onStep(e.ok);
  C.toast(e.ok ? 'Étape validée.' : `Seuil non atteint : ${s.fail || 'refais l\'étape.'}`);
  view(String(n));
}
function launch(c, s) {
  const S = C.S, pool = s.ids.map(id => S.byId.get(id)).filter(Boolean);
  if (!pool.length) return C.toast('Ces QCM ne sont pas dans ta base actuelle.');
  const rank = it => { const x = S.stats.get(it.id); return !x ? 0 : x.last != null && x.last < 1 ? 1 : 2; };
  const list = pool.slice().sort((a, b) => rank(a) - rank(b) || Math.random() - 0.5).slice(0, s.take || pool.length);
  C.start('train', list, 'home', `Pipeline Ch${c.n} · ${s.title}`, { ch: c.n, step: s.id });
}
// Appelé par le bilan d'une séance lancée depuis le pipeline.
export async function onResult(tag, ratio) {
  const c = chapterList().find(x => x.n === tag.ch); if (!c) return;
  const s = c.steps.find(x => x.id === tag.step); if (!s) return;
  const p = await load(), rec = p.chapters[c.n] || (p.chapters[c.n] = { start: sod(Date.now()), steps: {} });
  const e = evaluate(s, ratio);
  rec.steps[s.id] = { ok: e.ok, v: ratio, ts: Date.now(), due: e.ok ? null : addDays(sod(Date.now()), e.retryIn) };
  await save(p); C.onStep && C.onStep(e.ok);
  const pts = s.id === 'tut' ? ` · ${(ratio * 20).toFixed(1).replace('.0', '')}/20` : '';
  C.toast(e.ok ? `Pipeline Ch${c.n} : étape validée (${Math.round(ratio * 100)} %${pts}).` : `Pipeline Ch${c.n} : ${Math.round(ratio * 100)} %${pts}, sous le seuil. ${s.fail}`);
}
