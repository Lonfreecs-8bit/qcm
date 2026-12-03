// Planning jusqu'au concours : les chapitres du TutAnat répartis jour par jour, recalés chaque jour sur ce qu'il te reste.
// Le cœur (buildPlan) est pur et testé ; l'écran et la carte d'accueil utilisent le contexte fourni par app.js.
const DAY = 864e5;
export const REVISION_DAYS = 14;
const sod = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
export const dkey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// cfg : { order: [n], done: [n], skip: [n], rest: [0..6] (jours de repos, 0 = dimanche), start, total }
// chapters : [{ n, name }] dans l'ordre du TutAnat ; items : QCM notés ; stats : Map id → état.
export function buildPlan({ chapters, items, stats, examDate, cfg = {}, now = Date.now() }) {
  const today = sod(now), exam = sod(new Date(examDate + 'T00:00:00').getTime());
  const weight = new Map(); for (const it of items) { const c = it.tut && it.tut.ch; if (c) weight.set(c, (weight.get(c) || 0) + 1); }
  // par défaut : les chapitres les plus tombés d'abord (même ordre que le Pipeline)
  const all = chapters.map(c => c.n).sort((a, b) => (weight.get(b) || 0) - (weight.get(a) || 0) || a - b), order = [...(cfg.order || []).filter(n => all.includes(n)), ...all.filter(n => !(cfg.order || []).includes(n))];
  const done = new Set(cfg.done || []), skip = new Set(cfg.skip || []), rest = new Set(cfg.rest || []);
  const left = new Map(), size = new Map();
  for (const it of items) { const c = it.tut && it.tut.ch; if (!c) continue; size.set(c, (size.get(c) || 0) + 1); if (!stats.has(it.id)) left.set(c, (left.get(c) || 0) + 1); }
  const studyEnd = addDays(exam, -REVISION_DAYS); // dernier jour de la révision générale = veille du concours
  const days = []; for (let t = today; t < studyEnd; t = addDays(t, 1)) if (!rest.has(new Date(t).getDay())) days.push(t);
  const queue = order.filter(n => !done.has(n) && !skip.has(n) && (left.get(n) || 0) > 0).map(n => ({ n, q: left.get(n) }));
  const totalLeft = queue.reduce((s, x) => s + x.q, 0);
  const perDay = days.length ? Math.max(5, Math.ceil(totalLeft / days.length)) : 0;
  // répartition : on remplit chaque jour avec perDay QCM, en suivant l'ordre des chapitres
  const sched = []; let qi = 0, rem = queue[0] ? queue[0].q : 0;
  for (const t of days) {
    if (qi >= queue.length) break;
    let cap = perDay; const chs = [];
    while (cap > 0 && qi < queue.length) { const take = Math.min(cap, rem); chs.push({ n: queue[qi].n, q: take }); cap -= take; rem -= take; if (rem <= 0) { qi++; rem = queue[qi] ? queue[qi].q : 0; } }
    sched.push({ t, key: dkey(t), chs });
  }
  const span = new Map(); for (const d of sched) for (const c of d.chs) { const s = span.get(c.n) || { from: d.t, to: d.t, q: 0 }; s.to = d.t; s.q += c.q; span.set(c.n, s); }
  const todayRow = sched.find(d => d.t === today) || null;
  // avance / retard : on compare à une progression régulière depuis le début du planning
  let status = null;
  if (cfg.start && cfg.total) {
    const start = sod(cfg.start), total = cfg.total, studyDays = [];
    for (let t = start; t < studyEnd; t = addDays(t, 1)) if (!rest.has(new Date(t).getDay())) studyDays.push(t);
    const elapsed = studyDays.filter(t => t < today).length, expectedDone = studyDays.length ? Math.round(total * Math.min(1, elapsed / studyDays.length)) : total;
    const actualDone = total - totalLeft, diff = actualDone - expectedDone;
    status = { diff, days: perDay ? Math.round(diff / perDay * 10) / 10 : 0, expectedDone, actualDone, total };
  }
  const revision = today >= studyEnd;
  return { order, perDay, days: sched, today: todayRow, todayChs: todayRow ? todayRow.chs.map(c => c.n) : [], span, left, size, totalLeft, studyEnd, revision, status,
    late: !revision && totalLeft > 0 && sched.length && qi < queue.length, // tout ne rentre pas dans le temps restant
    state: n => (done.has(n) ? 'done' : skip.has(n) ? 'skip' : !(left.get(n) || 0) ? 'seen' : span.has(n) ? (span.get(n).from <= today ? 'now' : 'next') : 'later') };
}

/* ---------- écran et carte d'accueil ---------- */
let C = null;
export const init = ctx => { C = ctx; };
const WD = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
const fmtD = t => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
export async function cfg() {
  let c = await C.DB.kvGet('plan');
  if (!c) { c = { order: [], done: [], skip: [], rest: [], start: Date.now(), total: 0, ts: Date.now() }; }
  return c;
}
async function saveCfg(c) { c.ts = Date.now(); await C.DB.kvSet('plan', c); C.onPlan && C.onPlan(); }
const chapters = () => { const S = C.S; if (S.chapters && S.chapters.length) return S.chapters; const m = new Map(); S.items.forEach(i => { if (i.tut && i.tut.ch && !m.has(i.tut.ch)) m.set(i.tut.ch, { n: i.tut.ch, name: i.tut.name }); }); return [...m.values()].sort((a, b) => a.n - b.n); };
export async function current() {
  const c = await cfg(), S = C.S;
  const p = buildPlan({ chapters: chapters(), items: S.items.filter(C.scorable), stats: S.stats, examDate: S.settings.examDate, cfg: c });
  if (!c.total) { c.total = p.totalLeft; c.start = Date.now(); await saveCfg(c); return buildPlan({ chapters: chapters(), items: S.items.filter(C.scorable), stats: S.stats, examDate: S.settings.examDate, cfg: c }); }
  return p;
}
const chName = n => { const c = chapters().find(x => x.n === n); return `Ch${n}${c ? ', ' + c.name : ''}`; };
const statusTxt = p => (p.revision ? 'Révision générale jusqu\'au concours' : !p.status ? '' : p.status.diff === 0 ? 'Dans les temps' : p.status.diff > 0 ? `En avance de ${p.status.diff} QCM` : `En retard de ${-p.status.diff} QCM${p.status.days ? ` (≈ ${Math.abs(p.status.days)} j)` : ''}`);
export async function homeCard(box) {
  if (!box || !C.S.items.length) return;
  const p = await current(); if (!box.isConnected) return;
  const t = p.today;
  box.hidden = false;
  box.innerHTML = `<a class="ghead" href="#/plan"><span>${C.ic('calendar', { size: 18 })} Planning</span><span class="num ${p.status && p.status.diff < 0 ? 'koc' : 'okc'}">${C.esc(statusTxt(p))}</span></a>
    <div class="pad2 plancard">${p.revision ? '<b>Révision générale</b><small>Séance du jour et examens blancs : priorité aux chapitres faibles.</small>'
      : t ? `<b>${t.chs.map(c => C.esc(chName(c.n))).join(' · ')}</b><small class="num">${t.chs.reduce((s, c) => s + c.q, 0)} nouveaux QCM prévus aujourd'hui · la séance du jour pioche d'abord ici</small>`
      : p.totalLeft ? '<b>Jour de repos</b><small>Rien de nouveau aujourd\'hui : révise si tu veux.</small>' : '<b>Tout est vu</b><small>Il ne reste que des révisions jusqu\'au concours.</small>'}</div>`;
}
export async function viewPlan() {
  const v = C.$('#view'), { S, esc, ic } = C;
  if (!S.items.length) return C.go('home');
  const c = await cfg(), p = await current(); if (document.body.dataset.route !== 'plan') return;
  const next14 = p.days.slice(0, 14);
  const order = p.order;
  v.innerHTML = `<div class="page wide"><h1>Planning</h1><p class="sub num"><a href="#/pipe">Le Pipeline</a> suit le même ordre de chapitres et les mêmes jours de repos. ${p.totalLeft} QCM jamais vus dans les chapitres prévus · ${p.perDay ? `≈ ${p.perDay} par jour de travail` : ''} · révision générale à partir du ${fmtD(p.studyEnd)}</p>
    ${statusTxt(p) ? `<p class="pill ${p.status && p.status.diff < 0 ? 'ko' : ''}" style="display:inline-flex;margin-top:10px">${esc(statusTxt(p))}</p>` : ''}
    ${p.late ? '<div class="alert">Tous les chapitres ne tiennent pas avant la révision générale : augmente ton rythme, ou marque des chapitres « vus en cours » ou « sautés ».</div>' : ''}
    <h2>Les 14 prochains jours</h2><div class="plan14">${next14.map(d => `<div class="pday ${d.t === p.today?.t ? 'on' : ''}"><small>${WD[new Date(d.t).getDay()]} ${fmtD(d.t)}</small>${d.chs.map(x => `<b>Ch${x.n}</b><span class="num">${x.q} QCM</span>`).join('')}</div>`).join('') || '<p class="mut">Plus de nouveaux chapitres : place à la révision générale.</p>'}</div>
    <h2>Jours de repos</h2><div class="row wrap" style="gap:8px">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" class="chip2 ${(c.rest || []).includes(d) ? 'on' : ''}" data-rest="${d}" aria-pressed="${(c.rest || []).includes(d)}">${WD[d]}</button>`).join('')}</div>
    <div class="sech"><h2>Chapitres</h2><button type="button" class="btn" id="preset">Ordre du TutAnat</button></div>
    <section class="grp"><div class="plist">${order.map((n, i) => { const st = p.state(n), sp = p.span.get(n);
      return `<div class="prow ${st}"><span class="pn num">${i + 1}</span><span class="grow"><b>${esc(chName(n))}</b><small>${st === 'done' ? 'Vu en cours' : st === 'skip' ? 'Sauté' : st === 'seen' ? 'Tous les QCM vus' : sp ? `${fmtD(sp.from)}${sp.to !== sp.from ? ' → ' + fmtD(sp.to) : ''} · ${p.left.get(n) || 0} QCM à découvrir` : `${p.left.get(n) || 0} QCM à découvrir`}</small></span>
        <button type="button" class="btn ico" data-up="${n}" aria-label="Monter" ${i === 0 ? 'disabled' : ''}>${ic('chev', { size: 18 })}</button><button type="button" class="btn ico" data-down="${n}" aria-label="Descendre" ${i === order.length - 1 ? 'disabled' : ''}>${ic('chev', { size: 18 })}</button>
        <button type="button" class="chip2 ${st === 'done' ? 'on' : ''}" data-done="${n}">Vu en cours</button><button type="button" class="chip2 ${st === 'skip' ? 'on' : ''}" data-skip="${n}">Sauter</button></div>`; }).join('')}</div></section></div>`;
  const save = async f => { const cc = await cfg(); cc.order = cc.order && cc.order.length ? cc.order : order.slice(); f(cc); await saveCfg(cc); viewPlan(); };
  v.querySelectorAll('[data-rest]').forEach(b => b.onclick = () => save(cc => { const d = +b.dataset.rest, r = new Set(cc.rest || []); r.has(d) ? r.delete(d) : r.add(d); if (r.size > 5) return C.toast('Garde au moins 2 jours de travail par semaine.'); cc.rest = [...r]; }));
  v.querySelectorAll('[data-up],[data-down]').forEach(b => b.onclick = () => save(cc => { const n = +(b.dataset.up || b.dataset.down), i = cc.order.indexOf(n), j = i + (b.dataset.up ? -1 : 1); if (i < 0 || j < 0 || j >= cc.order.length) return; [cc.order[i], cc.order[j]] = [cc.order[j], cc.order[i]]; }));
  v.querySelectorAll('[data-done]').forEach(b => b.onclick = () => save(cc => { const n = +b.dataset.done, s = new Set(cc.done || []); s.has(n) ? s.delete(n) : s.add(n); cc.done = [...s]; cc.skip = (cc.skip || []).filter(x => x !== n); }));
  v.querySelectorAll('[data-skip]').forEach(b => b.onclick = () => save(cc => { const n = +b.dataset.skip, s = new Set(cc.skip || []); s.has(n) ? s.delete(n) : s.add(n); cc.skip = [...s]; cc.done = (cc.done || []).filter(x => x !== n); }));
  C.$('#preset').onclick = () => save(cc => { cc.order = chapters().map(x => x.n); });
}
