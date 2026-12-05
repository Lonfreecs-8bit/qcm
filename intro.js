// Intro d'ouverture « QCM Pro ! » : choix de la scène, écran « Toucher pour majorer », son hybride, saut, passage à l'accueil.
// Aucune dépendance au DOM au chargement du module (testable sous Node).
import { SCENES, makeCommon, seg, lerp, E, clamp } from './intro-scenes.js';

export const INTROS = ['flip', 'pulse', 'concours'];
export const INTRO_OPTS = [['off', 'Aucune'], ['flip', 'Flip'], ['pulse', 'Pulse'], ['concours', 'Concours'], ['random', 'Aléatoire']];
export const BRAND = 'QCM Pro !';

// Choix de l'intro : « Aléatoire » évite de rejouer la même que la dernière fois.
export function pickIntro(pref, rand = Math.random, last = null) {
  if (INTROS.includes(pref)) return pref;
  const pool = INTROS.filter(k => k !== last);
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
}
// Ce qui sera joué à l'ouverture, d'après les réglages (null : pas d'intro).
// Son : avec l'écran « Toucher pour majorer », le toucher autorise le son dès le début ; sans lui, le son est hybride
// (l'intro démarre muette, un toucher allume le son).
export function introPlan(p = {}, { reduced = false, rand = Math.random, last = null } = {}) {
  if (p.intro === 'off') return null;
  if (reduced) return { kind: 'fade', short: true, gate: false, sound: false, hybrid: false };
  const sound = p.sound !== 'off' && p.introSound !== 'off', gate = p.introGate !== 'off';
  return { kind: pickIntro(p.intro || 'flip', rand, last), short: p.introLen === 'short', gate, sound, hybrid: sound && !gate };
}
// Fenêtre de temps jouée : complète, ou courte (on démarre juste avant l'impact et on écourte la suite).
export function timeline(sc, short) {
  if (sc.logo === 'fade') return { start: 0, end: sc.end, hand: sc.end - 0.6 };
  const end = short ? sc.impact + 1.9 : sc.end;
  return { start: short ? Math.max(0, sc.impact - 0.8) : 0, end, hand: end - 0.95 };
}
// Instant où « Passer » emmène : juste avant l'impact (on voit quand même le logo frapper), sinon directement à la sortie.
export function skipTarget(t, sc, tl) {
  if (t < sc.impact - 0.3) return sc.impact - 0.3;
  if (t < tl.hand) return tl.hand;
  return t;
}

/* ---------- son (WebAudio, tout est synthétisé) ---------- */
function makeAudio() {
  let ac = null, out = null, noise = null;
  const longs = new Set();
  function unlock() {
    if (ac) return true;
    try {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
      ac = new C(); if (ac.state === 'suspended') ac.resume();
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.3;
      out = ac.createGain(); out.gain.value = 0.85; out.connect(comp); comp.connect(ac.destination);
      const len = ac.sampleRate * 2; noise = ac.createBuffer(1, len, ac.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // iOS : un son vide joué pendant le geste déverrouille la sortie audio
      const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0);
      return true;
    } catch (e) { ac = null; return false; }
  }
  const G = (dest = out) => { const g = ac.createGain(); g.gain.value = 0; g.connect(dest); return g; };
  const F = (type, f, q, dest) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b; };
  const O = (type, f, t, dur, dest, det = 0) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(dest); o.start(t); o.stop(t + dur + 0.05); return o; };
  const N = (t, dur, dest) => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(dest); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05); return s; };
  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const track = (g, nodes) => longs.add({ g, nodes });
  const curve = k => { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); } return c; };
  const thump = (t, f = 95, v = 0.6, d = 0.32) => { const g = G(); env(g, t, 0.005, v, d); const o = O('sine', f, t, d + 0.1, g); o.frequency.exponentialRampToValueAtTime(40, t + d * 0.8); };
  const burst = (t, f, v, d, type = 'lowpass') => { const g = G(); env(g, t, 0.003, v, d); N(t, d + 0.05, F(type, f, 0.7, g)); };
  const SFX = {
    drone({ dur, off }) {
      const t = ac.currentTime + 0.01, rem = dur - off; if (rem < 0.2) return;
      const g = G(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.085, t + Math.min(1, rem / 2)); g.gain.setValueAtTime(0.085, t + rem - 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + rem);
      const lp = F('lowpass', 320, 0.8, g);
      track(g, [O('sawtooth', 55, t, rem, lp), O('sawtooth', 55, t, rem, lp, 9), O('sine', 41.2, t, rem, g)]);
    },
    riser({ dur, off }) {
      const t = ac.currentTime + 0.01, rem = dur - off; if (rem < 0.08) return;
      const p0 = off / dur, g = G();
      g.gain.setValueAtTime(0.02 + 0.2 * p0 * p0, t); g.gain.exponentialRampToValueAtTime(0.34, t + rem); g.gain.setValueAtTime(0.34, t + rem); g.gain.linearRampToValueAtTime(0.0001, t + rem + 0.05);
      const bp = F('bandpass', 260 * Math.pow(28, p0), 1.4, g); bp.frequency.exponentialRampToValueAtTime(7600, t + rem);
      const lp = F('lowpass', 900 + 2600 * p0, 0.7, g); lp.frequency.exponentialRampToValueAtTime(3800, t + rem);
      const sg = ac.createGain(); sg.gain.value = 0.06; sg.connect(lp);
      const nodes = [N(t, rem, bp)];
      for (const det of [-12, 0, 13]) { const o = O('sawtooth', 98 * Math.pow(6, p0), t, rem, sg, det); o.frequency.exponentialRampToValueAtTime(590, t + rem); nodes.push(o); }
      track(g, nodes);
    },
    flat({ dur, off }) { const t = ac.currentTime + 0.01, rem = dur - off; if (rem < 0.05) return; const g = G(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.01); g.gain.setValueAtTime(0.07, t + rem - 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + rem); track(g, [O('sine', 988, t, rem, g)]); },
    charge({ dur, off }) { const t = ac.currentTime + 0.01, rem = dur - off; if (rem < 0.05) return; const g = G(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + rem * 0.9); g.gain.linearRampToValueAtTime(0.0001, t + rem); const o = O('sine', 500 + 2000 * off / dur, t, rem, g); o.frequency.exponentialRampToValueAtTime(3400, t + rem); track(g, [o]); },
    beep({ f = 1046, v = 0.07 }) { const t = ac.currentTime + 0.01, g = G(); env(g, t, 0.005, v, 0.11); O('sine', f, t, 0.13, g); },
    flip() { const t = ac.currentTime + 0.01, g = G(); env(g, t, 0.02, 0.12, 0.08); const b = F('bandpass', 1800, 1.1, g); b.frequency.exponentialRampToValueAtTime(5200, t + 0.1); N(t, 0.12, b); },
    hit() { const t = ac.currentTime + 0.01; thump(t, 110, 0.5, 0.2); burst(t, 4000, 0.18, 0.08, 'highpass'); },
    tick({ f = 2200 }) { const t = ac.currentTime + 0.01, g = G(); env(g, t, 0.001, 0.12, 0.028); O('square', f, t, 0.04, F('highpass', 900, 0.7, g)); },
    riffle({ dur = 0.5 }) { const t0 = ac.currentTime + 0.01; for (let i = 0; i < 22; i++) { const t = t0 + (i / 22) * dur + Math.random() * 0.01; burst(t, 3000 + Math.random() * 2000, 0.07, 0.018, 'bandpass'); } },
    swish() { const t = ac.currentTime + 0.01, g = G(); env(g, t, 0.18, 0.2, 0.35); const b = F('bandpass', 400, 0.8, g); b.frequency.exponentialRampToValueAtTime(5000, t + 0.5); N(t, 0.55, b); },
    slam() { const t = ac.currentTime + 0.01; thump(t, 75, 0.75, 0.38); burst(t, 1400, 0.4, 0.14); burst(t, 5200, 0.08, 0.05, 'highpass'); },
    suck() { const t = ac.currentTime + 0.01, g = G(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.33); g.gain.linearRampToValueAtTime(0.0001, t + 0.36); const b = F('bandpass', 7000, 1.2, g); b.frequency.exponentialRampToValueAtTime(300, t + 0.34); N(t, 0.38, b); },
    beat() { const t = ac.currentTime + 0.01; thump(t, 70, 0.7, 0.22); thump(t + 0.17, 62, 0.42, 0.2); },
    buzzer() { const t = ac.currentTime + 0.01, g = G(); env(g, t, 0.01, 0.09, 0.22); O('square', 220, t, 0.25, F('lowpass', 1200, 1, g)); },
    zap() { const t = ac.currentTime + 0.01; burst(t, 2500, 0.45, 0.25, 'highpass'); const g = G(); env(g, t, 0.003, 0.18, 0.18); O('sawtooth', 60, t, 0.2, F('lowpass', 1400, 1, g)); },
    swarm() { const t = ac.currentTime + 0.01, g = G(); env(g, t, 0.25, 0.12, 0.6); const b = F('bandpass', 5000, 0.9, g); b.frequency.exponentialRampToValueAtTime(900, t + 0.8); N(t, 0.9, b); },
    impact() {
      const t = ac.currentTime + 0.01;
      // grave qui tombe
      const g1 = G(); env(g1, t, 0.006, 0.95, 2.2); const o = O('sine', 130, t, 2.4, g1); o.frequency.exponentialRampToValueAtTime(30, t + 1.4);
      // craquement
      const g2 = G(); env(g2, t, 0.002, 0.7, 0.9); const lp = F('lowpass', 7000, 0.5, g2); lp.frequency.exponentialRampToValueAtTime(160, t + 0.9); N(t, 1, lp);
      // « braam » cuivré et saturé
      const g3 = G(); g3.gain.setValueAtTime(0.0001, t); g3.gain.exponentialRampToValueAtTime(0.3, t + 0.04); g3.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
      const lp3 = F('lowpass', 2600, 1.3, g3); lp3.frequency.exponentialRampToValueAtTime(200, t + 3);
      const ws = ac.createWaveShaper(); ws.curve = curve(28); ws.connect(lp3);
      const sg = ac.createGain(); sg.gain.value = 0.22; sg.connect(ws);
      for (const f of [55, 82.41, 110, 164.81]) O('sawtooth', f, t, 3.4, sg, (Math.random() - 0.5) * 16);
    },
    pro() { const t = ac.currentTime + 0.01; thump(t, 125, 0.5, 0.25); burst(t, 3500, 0.25, 0.1, 'highpass'); SFX.shimmer({ v: 0.025, base: 2 }); },
    shimmer({ v = 0.035, base = 0 } = {}) { const t = ac.currentTime + 0.01; [1568, 2093, 2637, 3136, 4186].slice(base).forEach((f, i) => { const g = G(); env(g, t + i * 0.055, 0.01, v, 1.3); O('sine', f, t + i * 0.055, 1.4, g); O('triangle', f * 2.01, t + i * 0.055, 0.6, g); }); },
  };
  return {
    unlock, on: () => !!ac,
    play(name, arg) { if (!ac || !SFX[name]) return; try { SFX[name](arg); } catch (e) { /* son indisponible */ } },
    stopLongs() { if (!ac) return; const n = ac.currentTime; for (const h of longs) { try { h.g.gain.cancelScheduledValues(n); h.g.gain.setTargetAtTime(0.0001, n, 0.03); h.nodes.forEach(x => x.stop(n + 0.2)); } catch (e) { /* déjà arrêté */ } } longs.clear(); },
    close(after = 0.6) { if (!ac) return; const c = ac; try { out.gain.setTargetAtTime(0.0001, c.currentTime, after / 4); } catch (e) { /* ignoré */ } setTimeout(() => { try { c.close(); } catch (e) { /* ignoré */ } }, after * 1000 + 3000); ac = null; },
  };
}

/* ---------- rendu WebGL des particules (Pulse) ---------- */
function makeGL(canvas) {
  let gl = null;
  try { gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const vs = sh(gl.VERTEX_SHADER, 'attribute vec2 p;attribute float s;attribute float a;attribute float h;uniform vec2 r;uniform float d;varying float va;varying float vh;void main(){vec2 c=p/r*2.0-1.0;gl_Position=vec4(c.x,-c.y,0.0,1.0);gl_PointSize=max(1.0,s*d);va=a;vh=h;}');
  const fs = sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying float va;varying float vh;uniform vec3 col;void main(){vec2 q=gl_PointCoord-0.5;float k=1.0-smoothstep(0.0,0.5,length(q));k*=k;gl_FragColor=vec4(mix(col,vec3(1.0),vh)*k*va,1.0);}');
  if (!vs || !fs) return null;
  const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  const at = (n, size, off) => { const l = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 20, off); };
  at('p', 2, 0); at('s', 1, 8); at('a', 1, 12); at('h', 1, 16);
  const uR = gl.getUniformLocation(pr, 'r'), uD = gl.getUniformLocation(pr, 'd'), uC = gl.getUniformLocation(pr, 'col');
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST);
  return {
    draw(data, n, acc, W, H) {
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uR, W, H); gl.uniform1f(uD, canvas.width / W); gl.uniform3f(uC, acc[0] / 255, acc[1] / 255, acc[2] / 255);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, n);
    },
  };
}

const hexRgb = h => { const m = /^#?([0-9a-f]{6})$/i.exec(String(h).trim()); if (!m) return [111, 211, 255]; const v = parseInt(m[1], 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
const SPK = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>';

/* ---------- lecture ---------- */
// plan : résultat d'introPlan. data : promesse ou objet { chapters, questions, days, streak, level }.
// beforeHandoff : appelé au moment de passer à l'app (on attend qu'il soit résolu, par ex. le chargement de la base).
export function runIntro(plan, { data = null, beforeHandoff = null } = {}) {
  return new Promise(resolve => {
    const d = document, html = d.documentElement, sc = SCENES[plan.kind] || SCENES.flip;
    const app = [d.getElementById('app'), d.getElementById('tabs')].filter(Boolean);
    const root = d.createElement('div');
    root.className = 'intro'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', "Animation d'ouverture");
    root.innerHTML = `<div class="in-stage"><canvas class="in-gl" aria-hidden="true"></canvas><canvas class="in-cv" aria-hidden="true"></canvas>
      <div class="in-logo" aria-hidden="true"><div class="in-word"><span class="in-q">QCM</span><span class="in-pro">Pro&nbsp;!</span></div><div class="in-sub"></div></div></div>
      <div class="in-flash" aria-hidden="true"></div>
      <div class="in-tap" aria-hidden="true"><span>Touche pour majorer</span></div>
      <div class="in-snd" aria-hidden="true">${SPK}<span>Touche l'écran pour le son</span></div>
      <button type="button" class="in-skip">Passer</button>
      <p class="sr">QCM Pro ! Animation d'ouverture. Appuie sur Échap pour la passer.</p>`;
    d.body.appendChild(root);
    html.removeAttribute('data-intro');
    app.forEach(a => { a.inert = true; a.style.opacity = '0'; });
    const $ = s => root.querySelector(s);
    const stage = $('.in-stage'), cv = $('.in-cv'), glc = $('.in-gl'), word = $('.in-word'), q = $('.in-q'), pro = $('.in-pro'), sub = $('.in-sub'), flash = $('.in-flash'), tap = $('.in-tap'), snd = $('.in-snd'), skipBtn = $('.in-skip');
    const ctx = cv.getContext('2d');
    const cs = getComputedStyle(html), acc = hexRgb(cs.getPropertyValue('--acc-dk'));
    root.style.setProperty('--ia', `rgb(${acc.join(',')})`); root.style.setProperty('--ia-rgb', acc.join(','));
    const env = { ctx, acc, data: { chapters: [], questions: [] }, logo: { cx: 0, cy: 0 }, flash: 0, W: 0, H: 0, dpr: 1, gl: null };
    if (sc.gl) env.gl = makeGL(glc);
    if (!env.gl) glc.remove();
    const audio = makeAudio();
    const tl = timeline(sc, plan.short);
    let state = 'wait', t = tl.start, last = 0, raf = 0, gateT = 0, exitT = -1, ready = !beforeHandoff, handing = false, sndMsg = 0, sndOk = -9;
    const cues = (sc.cues || []).map(c => ({ ...c, done: false }));

    function size() {
      const W = innerWidth, H = innerHeight, dpr = Math.min(window.devicePixelRatio || 1, sc.gl && env.gl ? 2 : 1.75);
      env.W = W; env.H = H; env.dpr = dpr;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      if (env.gl) { glc.width = cv.width; glc.height = cv.height; }
      env._mq = null;
      word.style.transform = 'none';
      const r = q.getBoundingClientRect(), wr = word.getBoundingClientRect(), qs = getComputedStyle(q), fs = parseFloat(qs.fontSize);
      env.wc = { x: wr.left + wr.width / 2, y: wr.top + wr.height / 2 };
      env.logo = { cx: r.left + r.width / 2, cy: r.top + r.height / 2, x: r.left, y: r.top, w: r.width, h: r.height, fs, ls: parseFloat(qs.letterSpacing) || 0, base: (parseFloat(qs.lineHeight) - fs * 1.2109) / 2 + fs * 0.9688 };
      if (sc.resize) sc.resize(env);
    }
    function setLogo(o) {
      word.style.opacity = o.wo; word.style.transform = o.wt;
      q.style.setProperty('--g', o.g + '%');
      pro.style.opacity = o.po; pro.style.transform = `rotate(-4deg) scale(${o.ps})`;
      sub.style.opacity = o.so; sub.style.letterSpacing = o.sl + 'em';
    }
    // logo en fonction du temps : frappe (slam), formation par les particules (form) ou simple fondu
    function logoAt(tt) {
      const tau = tt - sc.impact, tp = tt - sc.pro;
      let wo = 0, s = 1;
      if (sc.logo === 'slam') { wo = seg(tau, 0, 0.04); s = 1 + 0.6 * (1 - E.outExpo(seg(tau, 0, 0.5))); }
      else if (sc.logo === 'form') { wo = seg(tau, 0.8, 1.3); s = lerp(1.04, 1, E.outCubic(seg(tau, 0.8, 1.4))); }
      else { wo = seg(tt, 0.05, 0.5); s = lerp(0.97, 1, E.outCubic(seg(tt, 0, 0.9))); }
      s *= 1 + 0.035 * seg(tau, 0.5, 3.5);
      const ps = sc.logo === 'fade' ? 1 : 1 + 1.5 * (1 - E.outExpo(seg(tp, 0, 0.35)));
      const po = sc.logo === 'fade' ? wo : seg(tp, 0, 0.04);
      const gp = plan.short ? 0 : seg(tt, sc.gleam, sc.gleam + 0.85);
      const sp = sc.logo === 'fade' ? wo : E.outCubic(plan.short ? seg(tau, 0.3, 0.8) : seg(tau, 1.1, 1.8));
      return { wo, s, ps, po, g: gp > 0 && gp < 1 ? lerp(-30, 130, gp) : -40, so: sp, sl: lerp(0.9, 0.32, sp) };
    }
    // cible de l'atterrissage du logo : la marque de la barre latérale si elle est visible
    function target() {
      const b = d.querySelector('#side .brand .bname');
      if (!b) return null; const r = b.getBoundingClientRect(), bs = getComputedStyle(b);
      if (!r.width || !r.height || bs.display === 'none' || bs.visibility === 'hidden') return null;
      const fs = parseFloat(bs.fontSize), qw = fs * 1.95; // largeur approximative de « QCM » en Inter 700
      return { fs, x: r.left + Math.min(qw, r.width) / 2, y: r.top + r.height / 2 };
    }
    let tgt = null;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      ctx.setTransform(env.dpr, 0, 0, env.dpr, 0, 0);
      if (state === 'gate') { gateT += dt; renderGate(); return; }
      if (state !== 'run') return;
      if (t >= tl.hand && !ready) { t = tl.hand; } // on attend que l'app soit prête
      else t += dt;
      if (t >= tl.hand && !handing) startHandoff();
      fire();
      sc.render(t, env);
      const [sx, sy] = sc.shake(t);
      stage.style.transform = sx || sy ? `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0)` : '';
      const L = logoAt(t), h = handing ? E.inOut(seg(t, tl.hand, tl.end)) : 0;
      let wt = `scale(${L.s})`;
      if (handing) {
        if (tgt) {
          // « QCM » se pose exactement sur le « QCM » de la barre latérale
          const ts = tgt.fs / env.logo.fs, wc = env.wc, lc = env.logo;
          const dx = tgt.x - (wc.x + (lc.cx - wc.x) * ts), dy = tgt.y - (wc.y + (lc.cy - wc.y) * ts);
          wt = `translate(${dx * h}px,${dy * h}px) scale(${lerp(L.s, ts, h)})`;
        }
        else wt = `translateY(${-h * 8}vh) scale(${lerp(L.s, L.s * 0.82, h)})`;
      }
      setLogo({ ...L, wo: L.wo * (handing ? 1 - seg(h, 0.7, 1) : 1), wt, so: L.so * (1 - seg(h, 0, 0.35)), po: L.po * (1 - seg(h, 0.2, 0.6)) });
      flash.style.opacity = clamp(env.flash);
      const bg = 1 - seg(h, 0.1, 0.85);
      cv.style.opacity = glc.style.opacity = bg; root.style.backgroundColor = `rgba(0,0,0,${bg})`;
      // indication « son »
      const showHint = plan.hybrid && !audio.on() && t > tl.start + 0.5 && t < sc.impact - 0.4;
      snd.classList.toggle('on', showHint || now - sndOk < 1200);
      if (t >= tl.end) finish();
    }
    function fire() {
      for (const c of cues) {
        if (c.done || c.at > t) continue;
        c.done = true;
        if (audio.on() && t - c.at < 0.12) audio.play(c.s, { ...c, off: 0 });
      }
    }
    // remet les sons longs en route à l'instant t (après le déverrouillage, un saut, ou au démarrage du mode court)
    function resync() {
      for (const c of cues) {
        if (c.at > t) continue;
        if (!c.done) c.done = true; else if (!c.long) continue;
        if (audio.on() && c.long && t < c.at + c.dur) audio.play(c.s, { ...c, off: t - c.at });
      }
    }
    function renderGate() {
      const { W, H, acc: a } = env, m = Math.min(W, H);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      const ex = exitT >= 0 ? seg(gateT - exitT, 0, 0.5) : 0;
      // poussière lumineuse et halo qui respire
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const br = 0.5 + 0.5 * Math.sin(gateT * 1.7);
      const g = ctx.createRadialGradient(env.logo.cx, env.logo.cy, 0, env.logo.cx, env.logo.cy, m * 0.7);
      g.addColorStop(0, `rgba(${a.join(',')},${(0.16 + 0.08 * br) * (1 - ex)})`); g.addColorStop(1, `rgba(${a.join(',')},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (const e of env.embers) {
        const y = ((e.y - gateT * e.sp * 0.4) % 1 + 1) % 1, x = e.x * W + Math.sin(gateT * 0.8 + e.ph) * e.sw;
        ctx.fillStyle = `rgba(${a.join(',')},${e.a * 0.7 * (1 - ex)})`; ctx.fillRect(x, y * H, e.s, e.s);
      }
      // trait horizontal qui traverse tout l'écran
      const lg = ctx.createLinearGradient(0, 0, W, 0);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, `rgba(255,255,255,${(0.35 + 0.25 * br) * (1 - ex)})`); lg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lg; ctx.fillRect(0, env.logo.cy + env.logo.h * 0.62, W, 1.5);
      ctx.restore();
      const gl = (gateT % 3.2) / 0.9;
      setLogo({ wo: 1 - ex, wt: `scale(${(1 + 0.012 * Math.sin(gateT * 1.7)) * (1 + ex * 0.25)})`, g: gl < 1 ? lerp(-30, 130, gl) : -40, po: 1 - ex, ps: 1, so: (1 - ex) * seg(gateT, 0.2, 0.8), sl: 0.32 });
      flash.style.opacity = ex > 0 ? Math.sin(ex * Math.PI) * 0.5 : 0;
      if (exitT >= 0 && ex >= 1) startRun();
    }
    function startRun() {
      state = 'run'; tap.classList.remove('on'); root.classList.remove('gate');
      setLogo({ wo: 0, wt: 'scale(1)', g: -40, po: 0, ps: 1, so: 0, sl: 0.9 });
      resync();
    }
    function startHandoff() {
      handing = true; tgt = target();
      app.forEach(a => {
        a.inert = false; a.style.opacity = '';
        if (a.animate) a.animate(sc.logo === 'fade' ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'scale(.975)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: Math.max(400, (tl.end - tl.hand) * 1000), easing: 'cubic-bezier(.2,.8,.2,1)' });
      });
      audio.close(1.2);
    }
    function finish() {
      if (state === 'done') return; state = 'done';
      cancelAnimationFrame(raf); removeEventListener('resize', size); removeEventListener('keydown', onKey, true);
      app.forEach(a => { a.inert = false; a.style.opacity = ''; });
      audio.close(0.4); root.remove(); resolve();
    }
    function skip() {
      if (state === 'gate') { exitGate(false); return; }
      if (state !== 'run') return;
      const nt = skipTarget(t, sc, tl); if (nt === t) return;
      audio.stopLongs(); t = nt;
      for (const c of cues) if (c.at < t && !c.long) c.done = true;
      resync();
    }
    function exitGate(withSound) { if (exitT >= 0) return; if (withSound && plan.sound) audio.unlock(); exitT = gateT; }
    function press() {
      if (state === 'gate') { exitGate(true); return; }
      if (state !== 'run') return;
      if (plan.hybrid && !audio.on() && t < sc.impact + 0.5) { if (audio.unlock()) { sndOk = performance.now(); snd.querySelector('span').textContent = 'Son activé'; resync(); return; } }
      skip();
    }
    function onKey(e) {
      if (state === 'done') return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.repeat) return;
      if (e.key === 'Escape') skip(); else if (e.key === 'Enter' || e.key === ' ') press();
    }
    root.addEventListener('click', e => { if (e.target.closest('.in-skip')) return; press(); });
    skipBtn.addEventListener('click', e => { e.stopPropagation(); skip(); });
    addEventListener('keydown', onKey, true);
    addEventListener('resize', size);

    const fonts = d.fonts && d.fonts.load ? Promise.all([d.fonts.load('700 100px Inter'), d.fonts.load('600 20px Inter'), d.fonts.load('500 20px Inter')]).catch(() => {}) : Promise.resolve();
    const timeout = ms => new Promise(r => setTimeout(r, ms));
    Promise.race([Promise.all([Promise.resolve(data).catch(() => null), fonts]), timeout(1200)]).then(res => {
      const D = res && res[0];
      if (D) Object.assign(env.data, D);
      const bits = ['Anatomie UE5'];
      if (D && D.days != null && D.days >= 0) bits.push('J-' + D.days);
      if (D && D.streak) bits.push(`Série ${D.streak} j`);
      sub.textContent = bits.join('  ·  ');
      if (beforeHandoff) Promise.resolve(beforeHandoff()).catch(e => console.error(e)).finally(() => { ready = true; });
      size(); makeCommon(env); sc.setup(env);
      if (sc.resize) sc.resize(env);
      if (plan.gate) { state = 'gate'; root.classList.add('gate'); tap.classList.add('on'); }
      else startRun();
      root.classList.add('live');
      raf = requestAnimationFrame(frame);
    });
  });
}
