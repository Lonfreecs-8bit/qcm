// Affichage et sons du combo « série parfaite » (esthétique japonaise : tampon hanko, trait de pinceau, pétales de sakura).
// La logique est dans combo.js (pure) ; les partitions dans combosound.js ; la lecture passe par fx.playVoices (volume, silence et pack de sons respectés).
// Animations : transform et opacity uniquement ; « animations réduites » = simple badge fixe, sans pétales ni tampon animé.
import * as K from './combo.js';
import { scoreFor } from './combosound.js';
import { readableOn } from './colortokens.js';

let C = null, st = null, hud = null, rec = null, box = null, lastKey = '', runId = '', recTimer = 0, petalTimer = 0;
const KEY = 'qcm-combo';
const PETALS = [6, 8, 10, 12, 14, 18, 24]; // nombre de pétales par palier

export function initComboUI(ctx) {
  C = ctx; let best = 0;
  try { best = K.restore(localStorage.getItem(KEY)); } catch (e) { /* stockage indisponible : record non mémorisé */ }
  st = K.create({ best, now: Date.now(), shieldOn: on('shield') });
  C.DB && C.DB.kvGet && C.DB.kvGet('combo').then(r => { const b = K.restore(r); if (b > st.best) st = { ...st, best: b }; }).catch(() => {});
}
const P = () => (C && C.S && C.S.prefs) || {};
const on = k => (k === 'shield' ? P().comboShield !== 'off' : P().combo !== 'off');
export const enabled = () => !!C && on('main');
export const state = () => st;

function save() {
  const v = K.serialize(st);
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* ignoré */ }
  try { C.DB && C.DB.kvSet && C.DB.kvSet('combo', v).catch(() => {}); } catch (e) { /* ignoré */ }
}
// Le bloc est rangé dans l'écran de question (sous la ligne du fil d'Ariane, à droite) : il suit l'écran, ne recouvre ni « Quitter » ni le drapeau.
function ensureHud() {
  const wrap = document.querySelector('.qwrap');
  if (box && box.isConnected && hud && rec) { if (wrap && box.parentNode !== wrap) wrap.appendChild(box); return; }
  hud = document.createElement('div'); hud.className = 'combo-hud'; hud.hidden = true; hud.setAttribute('aria-hidden', 'true');
  hud.innerHTML = '<svg class="cb-brush" viewBox="0 0 124 28" preserveAspectRatio="none" aria-hidden="true"><path d="M3 17 Q28 3 62 12 T121 7 L119 15 Q84 24 54 19 T3 22Z"/></svg><span class="cb-hanko"></span><b class="cb-n"></b><small class="cb-x"></small>';
  rec = document.createElement('div'); rec.className = 'combo-rec'; rec.hidden = true; rec.setAttribute('role', 'status');
  box = document.createElement('div'); box.className = 'combo-box'; box.append(hud, rec); (wrap || document.body).appendChild(box);
}
// Chaque QCM d'une séance qui change : nouvelle série (le filet est rechargé). Le chrono de la séance, lui, continue.
export function startRun(id) { if (!C) return; if (id !== runId) { runId = id; lastKey = ''; st = K.startRun(st, on('shield')); hide(); } }
export function hide() { if (hud) { hud.hidden = true; hud.dataset.tier = '-1'; } if (rec) rec.hidden = true; clearTimeout(recTimer); if (box && !box.isConnected) { box = null; hud = null; rec = null; } }
export function setShield(v) { if (st) st = K.setShield(st, v); }

function paint(ev) {
  ensureHud(); const t = K.tierOf(st.streak), reduce = C.M.reduced();
  if (st.streak < 2 && !(ev && ev.type === 'shield')) { hud.hidden = true; return; }
  hud.hidden = false; hud.dataset.tier = String(t); hud.classList.toggle('plain', reduce);
  const T = t >= 0 ? K.TIERS[t] : null, hk = hud.querySelector('.cb-hanko');
  hk.textContent = T ? T.kanji : '連'; hk.hidden = !T; hud.querySelector('.cb-n').textContent = String(st.streak);
  hud.querySelector('.cb-x').textContent = T ? `×${T.mult}` : (st.streak >= 2 ? `encore ${3 - st.streak}` : '');
  hud.style.setProperty('--hanko-on', readableOn(getComputedStyle(document.documentElement).getPropertyValue('--hanko').trim() || '#C23A33'));
  if (!reduce && ev && (ev.tierUp || ev.type === 'step')) { hud.classList.remove('pop', 'stamp'); void hud.offsetWidth; hud.classList.add(ev.tierUp ? 'stamp' : 'pop'); }
}
function petals(n) {
  if (C.M.reduced() || !hud) return;
  const box = document.createElement('div'); box.className = 'combo-petals'; box.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < n; i++) { const p = document.createElement('i'); p.style.cssText = `--x:${(i * 53 % 100)}vw;--dx:${((i * 37) % 120) - 60}px;--r:${(i * 71) % 360}deg;--d:${1100 + (i * 97) % 700}ms;--w:${(i * 41) % 400}ms`; box.appendChild(p); }
  document.body.appendChild(box); clearTimeout(petalTimer); setTimeout(() => box.remove(), 2400);
}
function note(text, ms = 4200) {
  ensureHud(); rec.textContent = text; rec.hidden = false; clearTimeout(recTimer); recTimer = setTimeout(() => { rec.hidden = true; }, C.M.reduced() ? ms + 1500 : ms);
}
function canSound() { try { if (typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking) return false; } catch (e) { /* ignoré */ } return true; }

// À appeler UNE fois par réponse validée (jamais pendant la lecture de l'énoncé). score : note de 0 à 1 ; key : identifiant unique de la question répondue.
// Renvoie { sounded, ev } : sounded = vrai si un son de combo a remplacé le petit son habituel.
export function onAnswer(score, key = '', now = Date.now()) {
  const none = { sounded: false, ev: null };
  if (!C || !st) return none;
  if (!on('main')) { hide(); return none; }
  if (key && key === lastKey) return none; // double clic / réponse déjà comptée
  lastKey = key;
  const r = Number(score) >= 1 ? K.onCorrect(st, now) : K.onWrong(st, now), ev = r.ev, prevBest = st.best; st = r.state;
  let sounded = false;
  try {
    if (ev.type !== 'none' && ev.type !== 'reset') sounded = C.FX.playVoices(canSound() ? scoreFor(ev) : []);
    else if (ev.type === 'none' || ev.type === 'reset') sounded = false;
    paint(ev);
    if (ev.type === 'step' && ev.tierUp) { petals(PETALS[ev.tier] || 8); C.say(K.announce(ev)); if (ev.fanfare) C.FX.buzz(30); }
    else if (ev.type === 'step' && ev.newBest) C.say(K.announce(ev));
    else if (ev.type === 'shield') { C.say(K.announce(ev)); note('Filet de sécurité : ta série continue.', 3200); }
    else if (ev.type === 'break') {
      C.say(K.announce(ev)); if (hud) hud.hidden = true;
      note(ev.isRecord ? `Série de ${ev.lost} : c'est ton record. Prochain objectif : ${ev.toBeat}.` : `Série de ${ev.lost} terminée. Record à battre : ${ev.record}.`);
    } else if (ev.type === 'reset' && hud) hud.hidden = true;
  } catch (e) { console.warn('E-CMB-001', e); }
  if (st.best !== prevBest) save();
  if (K.limitDue(st, now)) { st = K.markLimit(st); C.toast(K.LIMIT_MESSAGE); }
  return { sounded, ev };
}
// Un nouveau jeu de préférences est appliqué : rien d'affiché si le combo est coupé.
export function applyPrefs() { if (!C) return; setShield(on('shield')); if (!on('main')) hide(); }
