// Combos : affichage (pastille, tampon de kanji, pétales) et sons synthétisés (koto, taiko, clochettes). La logique est dans combo.js.
// Rien ne bloque un clic ; « réduire les animations » coupe tampon, pulsation et pétales ; les sons se coupent dans Réglages (Combos, Sons).
import * as K from './combo.js';
import * as FX from './fx.js';
import { reduced } from './motion.js';
import * as Doudou from './doudou.js';

let P = () => ({}), st = K.initial(), ac = null, pill = null, live = null, hideT = 0, DBref = null, rng = Math.random;
export const init = ({ prefs, random } = {}) => { if (prefs) P = prefs; if (random) rng = random; };
export async function load(DB) { DBref = DB; try { st = K.clean(await DB.kvGet('combo')); } catch (e) { st = K.initial(); } }
const save = () => { if (DBref) DBref.kvSet('combo', st).catch(() => { /* le combo reste utilisable sans enregistrement */ }); };
export const state = () => ({ ...st });
export const enabled = () => (P().combo || 'on') !== 'off';
const soundOn = () => (P().sound || 'on') !== 'off' && (P().comboSound || 'on') !== 'off';

/* ---------- sons : koto (corde pincée), taiko (tambour), clochettes ---------- */
function noise(t, dur, freq, q, gain) {
  const len = Math.max(1, Math.floor(ac.sampleRate * dur)), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q; g.gain.value = gain;
  src.connect(bp).connect(g).connect(ac.destination); src.start(t);
}
const voices = {
  pluck(n, t) { // attaque vive, harmonique, déclin court, léger glissando vers le bas : une corde de koto
    const pk = FX.packInfo(), f = n.f * (pk ? pk.mul : 1), o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(), dec = pk && pk.short ? 0.3 : 0.55; // le pack de sons équipé colore le koto
    o.type = pk ? pk.wave : 'triangle'; o2.type = 'sine'; o.frequency.setValueAtTime(f * 1.012, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06); o2.frequency.value = f * 2;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(6000, f * 9), t); lp.frequency.exponentialRampToValueAtTime(f * 2.2, t + 0.4);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2 * n.g, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
    o.connect(lp); o2.connect(lp); lp.connect(g).connect(ac.destination); o.start(t); o2.start(t); o.stop(t + dec + 0.05); o2.stop(t + dec + 0.05);
    noise(t, 0.02, f * 3, 1.5, 0.05 * n.g);
  },
  taiko(n, t) { // tambour : sinus qui chute et souffle bref
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.22);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55 * n.g, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.55); noise(t, 0.07, 260, 0.8, 0.22 * n.g);
  },
  chime(n, t) { // clochette : deux sinus quasi harmoniques, long déclin doux
    for (const [m, v] of [[1, 1], [2.01, 0.35]]) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = n.f * m;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09 * n.g * v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.95);
    }
  },
};
export function play(ev) {
  if (!soundOn()) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const t0 = ac.currentTime + 0.01; for (const n of K.soundPlan(ev)) voices[n.k](n, t0 + n.t);
  } catch (e) { /* audio indisponible : sans son */ }
}

/* ---------- affichage ---------- */
function ensure() {
  if (!live) { live = document.createElement('div'); live.className = 'cb-live'; live.setAttribute('aria-live', 'polite'); live.setAttribute('role', 'status'); document.body.appendChild(live); }
  if (!pill) { pill = document.createElement('div'); pill.className = 'combo-pill'; pill.setAttribute('aria-hidden', 'true'); document.body.appendChild(pill); }
}
export function hide() { clearTimeout(hideT); if (pill) { pill.classList.remove('show', 'end'); } }
function paint(ev) {
  ensure(); clearTimeout(hideT);
  const t = K.tierOf(st.n), g = K.gauge(st.n);
  pill.innerHTML = `<span class="cb-k">${t ? t.k : '連'}</span><span class="cb-n num">×${st.n}</span><span class="cb-bar"><i style="--p:${g.frac.toFixed(3)}"></i></span>${st.shield ? '<span class="cb-sh" title="Garde : une erreur sera pardonnée">守</span>' : ''}`;
  pill.classList.remove('end'); pill.classList.add('show');
  if (!reduced()) { pill.classList.remove('pulse'); void pill.offsetWidth; pill.classList.add('pulse'); }
  live.textContent = ev.tier ? `Combo ×${st.n}, palier ${ev.tier.ro}, ${ev.tier.fr}` : (st.n % 5 === 0 ? `Combo ×${st.n}` : '');
}
function stamp(tier) {
  if (reduced()) return;
  const s = document.createElement('div'); s.className = 'combo-stamp'; s.setAttribute('aria-hidden', 'true');
  s.innerHTML = `<b>${tier.k}</b><span>${tier.ro}</span>`; document.body.appendChild(s); setTimeout(() => s.remove(), 1200);
}
function ended(ev) {
  ensure(); clearTimeout(hideT);
  pill.innerHTML = `<span class="cb-k">連</span><span class="cb-msg">Chaîne de ${ev.lost}${st.best > ev.lost ? ` · record ${st.best}` : ' · record !'}</span>`;
  pill.classList.remove('pulse'); pill.classList.add('show', 'end'); live.textContent = `Chaîne de ${ev.lost} terminée`;
  hideT = setTimeout(hide, 2200);
}
// Une réponse vient d'être corrigée (entraînement seulement : jamais pendant un examen blanc, où la correction n'est pas montrée).
export function onAnswer(score, burstEl) {
  if (!enabled()) return;
  const { st: next, ev } = K.step(st, score, Date.now(), rng); st = next; save();
  if (ev.type === 'up') {
    if (st.n < 2) { hide(); return; }
    paint(ev); play(ev);
    if (!reduced()) {
      if (ev.tier) { stamp(ev.tier); FX.buzz(ev.tier.n >= 10 ? 40 : 20); }
      if ((ev.tier || ev.fortune) && burstEl) FX.burstFrom(burstEl, { n: ev.tier ? 60 : 26, colors: FX.styleColors() || (ev.fortune && !ev.tier ? ['#FFD36E', '#FFFFFF', '#FFC1D6'] : ['#FFC1D6', '#FFFFFF', '#FF8FB1', '#FFD36E']) }); // l'effet équipé donne ses couleurs
    }
    if (ev.tier) { try { Doudou.react(ev.tier.n >= 10 ? 'party' : 'perfect'); } catch (e) { /* Doudou masqué */ }
    }
  } else if (ev.type === 'shield') { play(ev); paint({ ...ev, tier: null }); live.textContent = 'Garde utilisée : ta chaîne continue'; }
  else if (ev.type === 'break') { play(ev); ended(ev); }
  else if (ev.type === 'hold') { if (st.n >= 2 && pill) paint({ ...ev, tier: null }); }
  else hide();
}
export function reset() { st = { ...K.initial(), best: st.best }; hide(); save(); }
