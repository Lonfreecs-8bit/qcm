// Le cerveau de Doudou : perception, besoins, émotions, personnalité, choix du message et mémoire.
// Tout est pur et testé (aucun accès au DOM ni au stockage) : doudou.js lui donne les faits, il renvoie quoi dire, sur quel ton, et quoi proposer.
//
//  1. Percevoir : facts() résume tes réponses (chapitres faibles, stagnation, erreurs « sûr de moi », habitudes, absences…).
//  2. Ressentir : needs() (énergie, humeur, curiosité), emotion() (joie, fierté, inquiétude, fatigue, malice, tendresse), traits() (5 traits lents).
//  3. Choisir : decide() note chaque message possible (pertinence × priorité × nouveauté × accord avec l'émotion × ce que tu suis ou ignores).
//  4. Agir : un message peut porter une action (lancer un entraînement ciblé, ouvrir le carnet…), que tu peux toucher.
//  5. Se souvenir : remember() garde ce qui a été dit, ce que tu as suivi ou ignoré, et les faits marquants (journal, souvenirs).
// Garde-fous : jamais de reproche ni de culpabilisation, jamais de « mort » : au pire Doudou s'endort. Les jours de repos du planning ne comptent pas comme une absence.
import { BANK } from './doudou-lines.js';

export const DAY = 864e5;
const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
const dk = t => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const avg = a => (a.length ? a.reduce((t, x) => t + x, 0) / a.length : null);

/* ---------- 1. percevoir ---------- */
// attempts : [{ itemId, ts, score, conf, mode }] ; byId : Map id -> { tut: { ch } } ; chapters : [{ n, name }] ; tfs : [{ ts, ok }] ; sessions : [{ mode, status, updatedTs }]
export function facts({ attempts = [], byId = new Map(), chapters = [], tfs = [], sessions = [], restDays = [], now = Date.now() } = {}) {
  const at = attempts.filter(a => a && typeof a.ts === 'number' && a.ts <= now).sort((a, b) => a.ts - b.ts);
  const chName = n => (chapters.find(c => c.n === n) || {}).name || '';
  const chOf = a => { const it = byId.get(a.itemId); return it && it.tut && it.tut.ch ? it.tut.ch : null; };
  const d0 = new Date(now); d0.setHours(0, 0, 0, 0); const today = d0.getTime();
  const in_ = (a, ms) => a.ts >= now - ms;
  const last = at[at.length - 1] || null;
  let row = 0; for (let i = at.length - 1; i >= 0 && at[i].score === 1; i--) row++;
  // par chapitre : 28 derniers jours ; tendance : 7 derniers jours contre les 7 précédents
  const ch = {};
  for (const a of at) {
    if (!in_(a, 28 * DAY)) continue; const c = chOf(a); if (!c) continue;
    const o = (ch[c] ||= { n: 0, sum: 0, w1: [], w2: [], name: chName(c) }); o.n++; o.sum += a.score;
    if (in_(a, 7 * DAY)) o.w1.push(a.score); else if (in_(a, 14 * DAY)) o.w2.push(a.score);
  }
  const list = Object.entries(ch).map(([c, o]) => ({ ch: +c, name: o.name, n: o.n, avg: o.sum / o.n, a1: avg(o.w1), a2: avg(o.w2), n1: o.w1.length, n2: o.w2.length }));
  const weak = list.filter(x => x.n >= 5).sort((a, b) => a.avg - b.avg)[0] || null;
  const strong = list.filter(x => x.n >= 8).sort((a, b) => b.avg - a.avg)[0] || null;
  const stagnant = list.filter(x => x.n1 >= 5 && x.n2 >= 5 && x.a1 <= x.a2 + 0.02 && x.a1 < 0.7).sort((a, b) => a.a1 - b.a1)[0] || null;
  const rising = list.filter(x => x.n1 >= 5 && x.n2 >= 5 && x.a1 >= x.a2 + 0.15).sort((a, b) => (b.a1 - b.a2) - (a.a1 - a.a2))[0] || null;
  const sure = at.filter(a => in_(a, 7 * DAY) && a.conf === 'sure' && a.score < 0.5), ls = sure[sure.length - 1];
  const days = new Set(at.map(a => dk(a.ts))), rest = new Set(restDays);
  let absent = 0; if (last) { for (let t = today - DAY; t > last.ts - DAY && absent < 60; t -= DAY) { if (days.has(dk(t))) break; if (!rest.has(dk(t))) absent++; } }
  const hours = new Array(24).fill(0); for (const a of at) if (in_(a, 28 * DAY)) hours[new Date(a.ts).getHours()]++;
  const habit = hours.some(Boolean) ? hours.indexOf(Math.max(...hours)) : null;
  const firstPerfect = at.find(a => a.score === 1);
  const modes = { exam: 0, boss: 0, errors: 0, train: 0, daily: 0 }; for (const a of at) if (in_(a, 28 * DAY) && a.mode in modes) modes[a.mode]++;
  const examsDone = sessions.filter(s => s && s.mode === 'exam' && s.status === 'done' && (s.updatedTs || 0) >= now - 28 * DAY).length;
  const tf28 = tfs.filter(t => t && t.ts >= now - 28 * DAY);
  return {
    now, total: at.length, lastTs: last ? last.ts : 0, today: at.filter(a => a.ts >= today).length, h24: at.filter(a => in_(a, DAY)).length,
    recent: avg(at.slice(-20).map(a => a.score)), row, lastScore: last ? last.score : null,
    weak, strong, stagnant, rising, sureWrong7: sure.length, lastSure: ls ? { ch: chOf(ls), name: chName(chOf(ls)), ts: ls.ts } : null,
    absent, habit, activeDays28: [...days].filter(k => k >= dk(now - 27 * DAY)).length, distinctCh7: new Set(at.filter(a => in_(a, 7 * DAY)).map(chOf).filter(Boolean)).size,
    chTotal: chapters.length || 1, modes, examsDone, tf28: tf28.length, tfOk28: tf28.filter(t => t.ok).length, firstPerfectTs: firstPerfect ? firstPerfect.ts : 0,
  };
}

/* ---------- 2. ressentir ---------- */
// Besoins de 0 à 100. Ils baissent doucement et ne punissent jamais : au pire Doudou s'endort (énergie basse) et se réveille à la première séance.
export function needs(f, now = f.now || Date.now()) {
  const hrs = f.lastTs ? (now - f.lastTs) / 36e5 : 999;
  const energy = clamp(25 + Math.min(1, f.today / 20) * 60 + Math.min(1, f.h24 / 40) * 15 - Math.max(0, hrs - 8) * 0.2, 5, 100); // endormi après environ 3 jours sans réviser
  const mood = clamp(35 + (f.recent == null ? 0.5 : f.recent) * 45 + Math.min(10, f.row) * 2 - Math.min(4, f.absent) * 6 + (f.rising ? 8 : 0), 5, 100);
  const curiosity = clamp(20 + Math.min(1, f.distinctCh7 / Math.min(6, f.chTotal)) * 50 + (f.modes.exam || f.examsDone ? 10 : 0) + (f.modes.boss ? 10 : 0) + (f.tf28 ? 10 : 0), 5, 100);
  return { energy: Math.round(energy), mood: Math.round(mood), curiosity: Math.round(curiosity) };
}
export const EMOTIONS = { joie: 'Joyeux', fierte: 'Fier', inquietude: 'Inquiet', fatigue: 'Fatigué', malice: 'Malicieux', tendresse: 'Tendre', sommeil: 'Endormi' };
// ctx : { hour, risk, due, daysLeft, coverage, event } -> { name, all: { émotion: intensité 0..1 } }
export function emotion(n, f, ctx = {}) {
  const e = ctx.event || {}, h = ctx.hour == null ? new Date(f.now).getHours() : ctx.hour;
  const all = {
    joie: (n.mood / 100) * 0.6 + (e.score === 1 ? 0.35 : 0) + (f.row >= 3 ? 0.15 : 0) - (e.score != null && e.score < 0.5 ? 0.45 : 0),
    fierte: (f.row >= 5 ? 0.5 : 0) + (ctx.streak >= 7 ? 0.35 : ctx.streak >= 3 ? 0.15 : 0) + (f.rising ? 0.25 : 0) + (e.kind === 'record' ? 0.6 : 0),
    inquietude: (ctx.risk ? 0.45 : 0) + (ctx.due > 60 ? 0.3 : 0) + (ctx.daysLeft >= 0 && ctx.daysLeft <= 30 && (ctx.coverage || 0) < 0.6 ? 0.35 : 0) + (f.stagnant ? 0.15 : 0),
    fatigue: (h >= 23 || h < 5 ? 0.6 : 0) + (n.energy < 30 ? 0.35 : 0) + (f.today >= 120 ? 0.3 : 0),
    malice: (n.curiosity / 100) * 0.45 + (n.mood > 65 ? 0.2 : 0) + (e.kind === 'tap' ? 0.15 : 0),
    tendresse: (e.score != null && e.score < 0.5 ? 0.55 : 0) + (f.absent >= 2 ? 0.45 : 0) + (e.sure && e.score < 0.5 ? 0.2 : 0),
    sommeil: n.energy <= 12 && !(e.kind === 'answer') ? 0.9 : 0,
  };
  const name = Object.entries(all).sort((a, b) => b[1] - a[1])[0][0];
  return { name, all };
}
// Humeur dessinée (doudou.js) d'après l'émotion dominante.
export const drawMood = em => ({ joie: 'happy', fierte: 'proud', inquietude: 'worried', fatigue: 'sleepy', malice: 'happy', tendresse: 'happy', sommeil: 'sleepy' }[em] || 'happy');
// Personnalité : 5 traits (0..100) calculés sur 28 jours, donc lents à bouger.
export const TRAITS = { regularite: 'Régularité', audace: 'Audace', curiosite: 'Curiosité', perseverance: 'Persévérance', vitesse: 'Vitesse' };
export function traits(f) {
  return {
    regularite: Math.round(clamp(f.activeDays28 / 28 * 100)),
    audace: Math.round(clamp((f.examsDone * 18) + (f.modes.boss > 0 ? 25 : 0) + Math.min(40, f.modes.exam / 3))),
    curiosite: Math.round(clamp(f.distinctCh7 / Math.min(8, f.chTotal) * 100)),
    perseverance: Math.round(clamp(Math.min(60, f.modes.errors * 2) + (f.rising ? 25 : 0) + Math.min(15, f.sureWrong7 > 0 ? f.modes.errors : 0))),
    vitesse: Math.round(clamp(f.tf28 / 3)),
  };
}
// Voies d'évolution (au choix dès le stade 3) : le trait guide le titre, l'emblème dessiné et la couleur du ton.
export const PATHS = { regularite: { title: 'Petit major', emblem: 'star' }, audace: { title: 'Chrono', emblem: 'clock' }, curiosite: { title: 'Explorateur', emblem: 'lens' }, perseverance: { title: 'Roc', emblem: 'shield' }, vitesse: { title: 'Éclair', emblem: 'bolt' } };
export const pathChoices = t => Object.entries(t).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k);

/* ---------- 3. choisir ---------- */
// Ton selon la situation : tendre après un échec ou une absence, taquin après un record, sérieux près du concours, malicieux en balade.
export function toneFor(em, ctx = {}) {
  if (em === 'tendresse' || em === 'sommeil') return 'tendre';
  if (em === 'fierte' || (em === 'joie' && ctx.event && ctx.event.kind === 'answer')) return 'taquin';
  if (em === 'inquietude' || (ctx.daysLeft >= 0 && ctx.daysLeft <= 14)) return 'serieux';
  if (em === 'malice') return 'malicieux';
  if (em === 'fatigue') return 'tendre';
  return 'tendre';
}
// Bavardage : délai minimal entre deux messages spontanés (ms). Toucher Doudou répond toujours.
export const TALK = { chatty: 20e3, normal: 60e3, quiet: 180e3, mute: Infinity };
export const blankMemory = () => ({ seen: {}, texts: [], followed: {}, ignored: {}, journal: [], marks: {}, lastAuto: 0 });
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v[k] == null || v[k] === '' ? m : String(v[k]))).replace(/(^|\D)([01]) jours\b/g, '$1$2 jour'); // « 1 jour », pas « 1 jours »
const ok = s => !/\{\w+\}/.test(s); // une phrase dont une variable manque n'est pas proposée
const fillNote = (s, v) => fill(s, v).replace(/\{\w+\}/g, ''); // dans une remarque du journal, une variable absente disparaît
// Variables disponibles dans les phrases.
export function vars(f, ctx = {}) {
  const e = ctx.event || {};
  return { name: ctx.name || 'Doudou', due: ctx.due, streak: ctx.streak, days: ctx.daysLeft, plan: ctx.plan, row: f.row, today: f.today, total: f.total,
    weak: f.weak && f.weak.name ? f.weak.name : f.weak ? 'le chapitre ' + f.weak.ch : '', weakCh: f.weak ? f.weak.ch : '', weakPct: f.weak ? Math.round(f.weak.avg * 100) : '',
    stag: f.stagnant ? (f.stagnant.name || 'le chapitre ' + f.stagnant.ch) : '', strong: f.strong ? (f.strong.name || 'le chapitre ' + f.strong.ch) : '',
    rise: f.rising ? (f.rising.name || 'le chapitre ' + f.rising.ch) : '', risePts: f.rising ? Math.round((f.rising.a1 - f.rising.a2) * 100) : '',
    sureCh: f.lastSure && f.lastSure.name ? f.lastSure.name : '', sure: f.sureWrong7, absent: f.absent, habit: f.habit == null ? '' : f.habit + ' h',
    cov: ctx.coverage == null ? '' : Math.round(ctx.coverage * 100), freeze: ctx.freeze, chests: ctx.chests, boss: ctx.bossName || '', page: e.page || '', chName: e.chName ? ' en ' + e.chName : '',
    pct: ctx.session ? Math.round(ctx.session.avg * 100) : '', n: ctx.session ? ctx.session.n : '', mark: ctx.mark ? ctx.mark.label : '', level: ctx.levelUp || '', questsLeft: ctx.questsLeft || '' };
}
// Choisit le message. kind : 'greet' | 'answer' | 'tap' | 'result' | 'idle'. rnd : tirage (tests : déterministe).
export function decide(f, ctx, mem = blankMemory(), rnd = Math.random) {
  const n = needs(f), em = emotion(n, f, ctx), tone = toneFor(em.name, ctx), v = vars(f, ctx), now = f.now || Date.now(), kind = ctx.kind || 'tap';
  const cands = [];
  for (const t of BANK) {
    if (t.on && !t.on.includes(kind)) continue;
    let rel = 0; try { rel = t.when(f, ctx, n) || 0; } catch (e) { rel = 0; }
    if (rel <= 0) continue;
    const since = mem.seen[t.id] ? now - mem.seen[t.id] : Infinity; if (since < (t.cool || 30 * 60e3)) continue;
    const texts = (t.tones && (t.tones[tone] || (t.id === 'path' && t.tones[ctx.path]) || t.tones.tendre || Object.values(t.tones)[0])) || t.say || []; const fresh = texts.map(s => fill(s, v)).filter(s => ok(s) && !mem.texts.includes(s)); if (!fresh.length) continue;
    const act = t.act ? (typeof t.act === 'function' ? t.act(f, ctx) : t.act) : null;
    const ign = act ? (mem.ignored[act.do] || 0) - (mem.followed[act.do] || 0) * 2 : 0; // ce que tu ignores revient moins, ce que tu suis revient plus
    const fit = t.em ? (t.em.includes(em.name) ? 1.35 : 0.85) : 1;
    const novelty = since === Infinity ? 1.15 : Math.min(1.1, 0.6 + since / (6 * 36e5));
    const learn = ign < 0 ? Math.min(1.4, 1 - 0.1 * ign) : Math.max(0.35, 1 - 0.15 * ign);
    const score = rel * (t.prio || 1) * fit * novelty * learn;
    cands.push({ t, score, text: fresh[Math.floor(rnd() * fresh.length)], act });
  }
  if (!cands.length) return null;
  cands.sort((a, b) => b.score - a.score);
  const top = cands.slice(0, 3), tot = top.reduce((s, c) => s + c.score, 0); let x = rnd() * tot, pick = top[0];
  for (const c of top) { x -= c.score; if (x <= 0) { pick = c; break; } }
  return { id: pick.t.id, text: pick.text, tone, emotion: em.name, act: pick.act, note: pick.t.note ? fillNote(pick.t.note, v) : null, needs: n };
}

/* ---------- 5. se souvenir ---------- */
// Après un message : ce qui a été dit (pour ne pas se répéter), et la remarque notée au journal si elle en vaut la peine.
export function remember(mem, said, now = Date.now()) {
  const m = { ...blankMemory(), ...mem, seen: { ...(mem.seen || {}) }, texts: [...(mem.texts || [])], journal: [...(mem.journal || [])] };
  if (!said) return m;
  m.seen[said.id] = now; m.texts.push(said.text); if (m.texts.length > 40) m.texts = m.texts.slice(-40);
  if (said.note && !m.journal.some(j => j.n === said.note && now - j.t < 3 * DAY)) { m.journal.push({ t: now, n: said.note }); if (m.journal.length > 40) m.journal = m.journal.slice(-40); }
  return m;
}
// Une action proposée a été suivie (toucher la bulle) ou ignorée (bulle fermée sans toucher).
export function feedback(mem, act, followed) {
  if (!act) return mem; const key = followed ? 'followed' : 'ignored', m = { ...blankMemory(), ...mem, [key]: { ...(mem[key] || {}) } };
  m[key][act.do] = Math.min(50, (m[key][act.do] || 0) + 1); return m;
}
// Souvenirs marquants (une seule fois chacun) : premier sans-faute, paliers de réponses, records de série, premier boss…
export const MARKS = [
  ['first-perfect', f => f.firstPerfectTs > 0, 'Ton premier sans-faute'], ['ans-100', f => f.total >= 100, '100 réponses'], ['ans-500', f => f.total >= 500, '500 réponses'],
  ['ans-1000', f => f.total >= 1000, '1 000 réponses'], ['ans-5000', f => f.total >= 5000, '5 000 réponses'], ['row-10', f => f.row >= 10, '10 sans-faute d\'affilée'],
  ['streak-7', (f, c) => c.streak >= 7, '7 jours de suite'], ['streak-30', (f, c) => c.streak >= 30, '30 jours de suite'], ['boss-1', (f, c) => c.bossWins >= 1, 'Ton premier boss vaincu'],
];
export function newMarks(mem, f, ctx, now = Date.now()) {
  const got = [], marks = { ...((mem && mem.marks) || {}) };
  for (const [id, test, label] of MARKS) if (!marks[id] && test(f, ctx)) { marks[id] = id === 'first-perfect' ? f.firstPerfectTs : now; got.push({ id, label }); }
  return { marks, got };
}
export const markLabel = id => (MARKS.find(m => m[0] === id) || [])[2] || id;
