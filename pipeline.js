// Pipeline de révision par chapitre : des étapes fermées (action, pages, durée, seuil chiffré),
// planifiées de J0 à J+7, avec déblocage ou retour en arrière selon le score.
// Le cœur (notions, steps, evaluate, schedule) est pur et testé ; l'écran utilise le contexte fourni par app.js.
const DAY = 864e5;
export const REVISION_DAYS = 14; // arrêt des nouveaux chapitres 2 semaines avant le concours (examens blancs complets)
export const PASS = 0.8;
export const MAX_DAY_MIN = 90; // au-delà, le J0 d'un chapitre est coupé sur deux jours
const sod = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
const scorable = it => Array.isArray(it.key) && !(it.flags || []).includes('image');

/* ---------- notions les plus tombées (calculées depuis la base) ---------- */
const STOP = new Set(('les des une est sont par pour dans sur avec aux qui que leur leurs plus son ses cette ces entre elle elles ils pas peut être etre ont fait ainsi donc '
  + 'parmi suivantes propositions proposition concernant exacte exactes inexacte inexactes laquelle lesquelles cochez bonne bonnes réponse réponses reponse reponses vrai vraie faux fausse '
  + 'provient proviennent donne donnent passe passent situé située situés situées forme forment trouve trouvent termine terminent toutes tous tout aucune aucun niveau partie face bord muscle muscles nerf nerfs artère artères veine veines os chapitre plan région').split(' '));
const words = s => (s || '').toLowerCase().replace(/[’']/g, ' ').replace(/[^a-zàâçéèêëîïôûùüÿœæ0-9-]+/g, ' ').split(' ').filter(Boolean);
const grams = it => {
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
  const all = items.filter(i => i.tut && i.tut.ch === ch.n);
  const ok = p => Array.isArray(p) && p.length === 2 && p[0] && p[1];
  const pr = (ok(ch.p) ? [ch.p] : all.map(i => i.tut.p)).filter(ok);
  const p0 = pr.length ? Math.min(...pr.map(p => p[0])) : (Array.isArray(ch.p) && ch.p[0]) || null, p1 = pr.length ? Math.max(...pr.map(p => p[1])) : null;
  const pages = p0 && p1 ? p1 - p0 + 1 : 15;
  const sc = all.filter(scorable), ann = sc.filter(i => i.src === 'annales'), eb = sc.filter(i => i.src !== 'annales');
  const notions = topNotions(items, ch.n, 8, ch.name);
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
  // gros chapitre : si le J0 dépasse 90 min, le rappel actif, Anki et les QCM du TutAnat passent au lendemain (J+1)
  const j0min = steps.filter(s => s.day === 0).reduce((a, s) => a + s.min, 0);
  if (j0min > MAX_DAY_MIN) for (const s of steps) if (['recall', 'anki', 'tut'].includes(s.id)) s.day = 1;
  return { n: ch.n, name: ch.name, pages: pg, weight: all.length, notions, steps, split: j0min > MAX_DAY_MIN, total: steps.reduce((s, x) => s + x.min, 0) };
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
  const R = new Set(rest), lastJ0 = addDays(stop, -7);
  // un chapitre déjà démarré aujourd'hui occupe la journée : le suivant commence demain
  const busy = new Set(Object.values(prog).filter(r => r && r.start).map(r => sod(r.start)));
  const days = []; for (let t = today; t <= lastJ0; t = addDays(t, 1)) if (!R.has(new Date(t).getDay()) && !busy.has(t)) days.push(t);
  const sk = new Set(skip), pos = new Map(order.map((n, i) => [n, i]));
  chapters = chapters.filter(c => !sk.has(c.n) || (prog[c.n] && prog[c.n].start));
  const todo = chapters.filter(c => !prog[c.n] || !prog[c.n].start).sort((a, b) => (pos.has(a.n) && pos.has(b.n) ? pos.get(a.n) - pos.get(b.n) : pos.has(a.n) ? -1 : pos.has(b.n) ? 1 : b.weight - a.weight || a.n - b.n));
  const perDay = days.length ? Math.ceil(todo.length / days.length) : todo.length;
  const j0 = new Map();
  todo.forEach((c, i) => j0.set(c.n, days.length ? days[Math.min(days.length - 1, Math.floor(i / perDay))] : today));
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
  const done = c.steps.filter(s => s.kind === 'gift' || (st[s.id] && st[s.id].ok)).length;
  return { done, total: c.steps.length, pct: Math.round(done / c.steps.length * 100) };
}

/* ---------- écran ---------- */
let C = null;
export const init = ctx => { C = ctx; };
const fmtD = t => new Date(t).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
async function load() { return (await C.DB.kvGet('pipe')) || { chapters: {}, ts: 0 }; }
async function save(p) { p.ts = Date.now(); await C.DB.kvSet('pipe', p); C.onChange && C.onChange(); }
function chapterList() {
  const S = C.S, m = new Map();
  (S.chapters && S.chapters.length ? S.chapters : []).forEach(c => m.set(c.n, { n: c.n, name: c.name, p: c.p }));
  S.items.forEach(i => { if (i.tut && i.tut.ch && !m.has(i.tut.ch)) m.set(i.tut.ch, { n: i.tut.ch, name: i.tut.name }); });
  return [...m.values()].sort((a, b) => a.n - b.n).map(c => buildChapter(c, S.items));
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
  const p = { ...plan, unseen: plan.unseen.filter(it => !h.reserved.has(it.id)) };
  const rank = new Map(); [...h.order, ...planOrder].forEach(n => { if (!rank.has(n)) rank.set(n, rank.size); });
  const prefer = p.unseen.filter(it => it.tut && rank.has(it.tut.ch)).sort((a, b) => rank.get(a.tut.ch) - rank.get(b.tut.ch)).map(it => it.id);
  return { plan: p, prefer };
}
export async function dailyHints() { const { chs, p } = await current(); return hints(chs, p.chapters); }
export async function focus() { if (!C || !C.S.items.length) return null; const { sch } = await current(); return sch.focus; }

export async function homeCard(box) {
  if (!box || !C.S.items.length) return false;
  const { chs, sch } = await current(); if (!box.isConnected) return true;
  const f = sch.focus && chs.find(c => c.n === sch.focus), rap = sch.today.filter(t => t.n !== sch.focus);
  box.hidden = false;
  box.innerHTML = `<a class="ghead" href="#/pipe"><span>${C.ic('target', { size: 18 })} Pipeline du jour</span><span class="num">${sch.minutes ? '≈ ' + sch.minutes + ' min' : ''}</span></a>
    <div class="pad2 plancard">${f ? `<b>Ch${f.n}, ${C.esc(f.name)}</b><small>${rap.length ? rap.length + ' rappel' + (rap.length > 1 ? 's' : '') + ' en plus · ' : ''}ouvre le pipeline et suis les étapes</small>`
      : rap.length ? `<b>${rap.length} rappel${rap.length > 1 ? 's' : ''} aujourd'hui</b><small>${C.esc(rap.map(t => 'Ch' + t.n).join(' · '))}</small>`
      : '<b>Rien de prévu aujourd\'hui</b><small>Avance un chapitre si tu veux.</small>'}</div>`;
  return true;
}

let timer = null;
export async function view(arg) {
  clearInterval(timer);
  const v = C.$('#view'), { S, esc, ic } = C;
  if (!S.items.length) return C.go('home');
  const { chs, p, sch } = await current(); if (document.body.dataset.route !== 'pipe') return;
  if (arg) return viewChapter(+arg, chs, p, sch);
  const byDay = new Map(); sch.tasks.filter(t => t.due > sod(Date.now())).forEach(t => { const k = t.due; (byDay.get(k) || byDay.set(k, []).get(k)).push(t); });
  const next = [...byDay.entries()].sort((a, b) => a[0] - b[0]).slice(0, 10);
  const doneN = chs.filter(c => progressOf(c, p.chapters[c.n]).pct === 100).length;
  v.innerHTML = `<div class="page wide"><h1>Pipeline</h1>
    <p class="sub num">${doneN}/${chs.length} chapitres bouclés · nouveaux chapitres jusqu'au ${fmtD(sch.stop)}, puis examens blancs complets</p>
    ${sch.late ? '<div class="alert">Il ne reste plus de jour pour démarrer tous les chapitres avant la phase d\'examens blancs : démarre-en deux par jour.</div>' : ''}
    <section class="grp"><div class="ghead"><span>Aujourd'hui</span><span class="num">≈ ${sch.minutes} min</span></div><div class="plist">
      ${sch.today.length ? groupToday(sch.today).map(g => taskRow(g, chs)).join('') : '<div class="prow"><span class="grow"><b>Rien à faire aujourd\'hui</b><small>Tu peux démarrer le prochain chapitre en avance.</small></span></div>'}</div></section>
    <h2>À venir</h2><div class="plan14">${next.map(([d, ts]) => `<div class="pday"><small>${fmtD(d)}</small>${[...new Set(ts.map(t => t.n))].map(n => `<b>Ch${n}</b><span>${[...new Set(ts.filter(t => t.n === n).map(shortT))].join(', ')}</span>`).join('')}</div>`).join('') || '<p class="mut">Tout est planifié.</p>'}</div>
    <section class="grp"><div class="ghead"><span>Chapitres (par poids aux examens)</span></div><div class="plist">
      ${chs.slice().sort((a, b) => b.weight - a.weight).map(c => { const pr = progressOf(c, p.chapters[c.n]);
        return `<a class="prow ${pr.pct === 100 ? 'done' : ''}" href="#/pipe/${c.n}"><span class="grow"><b>Ch${c.n}, ${esc(c.name)}</b><small class="num">${c.weight} QCM tombés · ${p.chapters[c.n] && p.chapters[c.n].start ? `commencé · ${pr.done - 1}/${pr.total - 1} étapes` : 'J0 ' + fmtD(sch.j0.get(c.n))}</small></span>${ic('chev', { size: 18 })}</a>`; }).join('')}</div></section></div>`;
}
const shortT = t => (t.day ? 'J+' + t.day : 'J0');
// une ligne par chapitre et par type de jour (les étapes de J0 d'un même chapitre sont regroupées)
export function groupToday(tasks) {
  const m = new Map();
  for (const t of tasks) { const k = t.n + ':' + shortT(t), g = m.get(k) || m.set(k, { n: t.n, tag: shortT(t), steps: [], min: 0, retry: false }).get(k); g.steps.push(t.title); g.min += t.min; g.retry = g.retry || t.retry; }
  return [...m.values()];
}
function taskRow(g, chs) {
  const c = chs.find(x => x.n === g.n), title = g.steps.length > 1 ? `${g.steps.length} étapes : ${g.steps[0]} → ${g.steps[g.steps.length - 1]}` : g.steps[0];
  return `<a class="prow now" href="#/pipe/${g.n}"><span class="grow"><b>Ch${g.n} · ${g.tag} · ${C.esc(title)}</b><small>${C.esc(c.name)} · ${g.min} min${g.retry ? ' · reprise' : ''}</small></span>${C.ic('chev', { size: 18 })}</a>`;
}

function viewChapter(n, chs, p, sch) {
  const v = C.$('#view'), { esc, ic } = C, c = chs.find(x => x.n === n);
  if (!c) return C.go('pipe');
  const rec = p.chapters[n] || { steps: {} }, st = rec.steps || {}, pr = progressOf(c, rec), j0 = sch.j0.get(n);
  const max = Math.max(1, ...c.notions.map(x => x.n));
  const firstOpen = c.steps.find(s => s.kind !== 'gift' && !(st[s.id] && st[s.id].ok));
  v.innerHTML = `<div class="page wide"><p><a href="#/pipe" class="mut">${ic('back', { size: 16 })} Pipeline</a></p><h1>Ch${n}, ${esc(c.name)}</h1>
    <p class="sub num">${c.weight} QCM tombés · TutAnat ${esc(c.pages)} · ≈ ${c.total} min au total · ${pr.done}/${pr.total} étapes</p>
    <div class="pipebar"><span style="width:${pr.pct}%"></span></div>
    ${c.notions.length ? `<section class="grp"><div class="ghead"><span>Notions prioritaires (QCM qui les citent)</span></div><div class="pad2">${c.notions.map(x => `<div class="pnot"><span>${esc(x.label)}</span><i style="--w:${Math.round(x.n / max * 100)}%"></i><b class="num">${x.n}</b></div>`).join('')}
      <small class="mut">Calculé depuis tes annales et examens blancs. Croise avec l'encadré « notions récurrentes » du TutAnat.</small></div></section>` : ''}
    <section class="grp"><div class="ghead"><span>Étapes</span></div><div class="plist">${c.steps.map((s, i) => stepRow(s, i, st[s.id], j0, firstOpen)).join('')}</div></section>
    <div class="alert">Interdit : relire le chapitre en entier, recopier une fiche, refaire les QCM déjà justes.</div></div>`;
  v.querySelectorAll('[data-go]').forEach(b => b.onclick = () => launch(c, c.steps.find(s => s.id === b.dataset.go)));
  v.querySelectorAll('[data-val]').forEach(f => f.onsubmit = async e => {
    e.preventDefault();
    const s = c.steps.find(x => x.id === f.dataset.val);
    if (f.dataset.one) return record(n, s, 1);
    const inp = f.querySelector('input'), val = +inp.value, err = f.querySelector('.err');
    if (inp.value === '' || isNaN(val) || val < 0 || val > s.max) { err.textContent = `Entre un nombre entre 0 et ${s.max}.`; return; }
    await record(n, s, val);
  });
  v.querySelectorAll('form[data-val] input').forEach(i => i.oninput = () => { i.closest('form').querySelector('.err').textContent = ''; });
  v.querySelectorAll('[data-time]').forEach(b => b.onclick = () => startTimer(b, +b.dataset.time));
}
function stepRow(s, i, rec, j0, firstOpen) {
  const { esc } = C, ok = s.kind === 'gift' || (rec && rec.ok), open = firstOpen && firstOpen.id === s.id;
  const due = rec && rec.due ? rec.due : addDays(j0, s.day);
  const res = rec && rec.v != null ? `<small class="num ${rec.ok ? 'okc' : 'koc'}">Dernier résultat : ${s.kind === 'app' ? Math.round(rec.v * 100) + ' %' : rec.v + (s.kind === 'pct' ? ' %' : '/' + s.max)}${rec.ok ? '' : ' · à refaire le ' + fmtD(due)}</small>` : '';
  const input = s.kind === 'app'
    ? `<button type="button" class="btn pri" data-go="${s.id}">Lancer les QCM</button>`
    : s.kind === 'gift' ? '' : s.max === 1 ? `<form class="pform" data-val="${s.id}" data-one="1"><button class="btn">C'est fait</button></form>` : `<form class="pform" data-val="${s.id}"><label>${s.kind === 'pct' ? '% de « À revoir »' : 'Score'}<input type="number" inputmode="numeric" min="0" max="${s.max}" step="1"></label><span class="mut">${s.kind === 'pct' ? '' : '/ ' + s.max}</span><button class="btn">Valider</button><small class="err koc"></small></form>`;
  return `<div class="prow pstep ${ok ? 'done' : open ? 'now' : ''}"><span class="pn num">${ok ? C.ic('check', { size: 18 }) : i}</span><span class="grow">
    <b>${esc(s.title)}</b><small class="num">${s.day ? 'J+' + s.day + ' · ' + fmtD(due) : 'J0'}${s.min ? ' · ' + s.min + ' min' : ''}${s.pages ? ' · ' + esc(s.pages) : ''}</small>
    ${s.action && !ok ? `<p>${esc(s.action)}</p><p class="mut">Validé si : ${esc(s.pass)}${s.fail ? '. Sinon : ' + esc(s.fail) : ''}</p>` : ''}${res}
    ${!ok && s.kind !== 'gift' ? `<div class="row wrap" style="gap:8px;margin-top:8px">${s.min ? `<button type="button" class="chip2" data-time="${s.min}">Minuteur ${s.min} min</button>` : ''}${input}</div>` : ''}</span></div>`;
}
function startTimer(b, min) {
  clearInterval(timer);
  const end = Date.now() + min * 60000, tick = () => { const r = Math.max(0, end - Date.now()), m = Math.floor(r / 60000), s = Math.floor(r / 1000) % 60;
    if (!b.isConnected) return clearInterval(timer);
    b.textContent = r ? `${m}:${String(s).padStart(2, '0')}` : 'Temps écoulé'; if (!r) { clearInterval(timer); C.toast('Temps écoulé : arrête-toi et valide l\'étape.'); } };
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
  C.toast(e.ok ? `Pipeline Ch${c.n} : étape validée (${Math.round(ratio * 100)} %).` : `Pipeline Ch${c.n} : ${Math.round(ratio * 100)} %, sous le seuil. ${s.fail}`);
}
