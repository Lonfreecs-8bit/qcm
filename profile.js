// Profil : photo (image, GIF, dessin ou Doudou), bannière (image, GIF ou dégradé), couleur, statut (texte + emoji, GIF ou dessin).
// Gardé sur l'appareil (synchro chiffrée, sauvegarde) et, dans un groupe, partagé avec ses membres (images réduites, mises en cache).
import * as Cloud from './cloud.js';
import { find as catFind } from './catalog.js';
import * as Doudou from './doudou.js';

let C = null;
export const init = ctx => { C = ctx; };
const P = { me: null, cache: null, edit: null };
const DATA = /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/; // ancré : rien d'autre que du base64, la valeur finit dans du HTML
export const LIMITS = { pfp: 450e3, banner: 1.1e6, statusImg: 550e3 }; // en caractères (data URL)
export const DEFAULT = { name: '', color: '#6FD3FF', pfp: null, banner: null, grad: ['#6FD3FF', '#B9A4FF'], status: { kind: 'text', text: '', emoji: '', img: null }, frame: null, title: null, ts: 0 };
// Nettoyage : jamais de valeur inattendue (venue d'un fichier ou du serveur) affichée.
export function clean(p) {
  p = p || {}; const hex = v => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : null), img = (v, max) => (typeof v === 'string' && DATA.test(v) && v.length <= max ? v : null);
  const st = p.status || {};
  return { name: String(p.name || '').slice(0, 24), color: hex(p.color) || DEFAULT.color, pfp: img(p.pfp, LIMITS.pfp), banner: img(p.banner, LIMITS.banner),
    grad: Array.isArray(p.grad) && hex(p.grad[0]) && hex(p.grad[1]) ? [p.grad[0], p.grad[1]] : DEFAULT.grad.slice(),
    status: { kind: ['text', 'gif', 'draw'].includes(st.kind) ? st.kind : 'text', text: String(st.text || '').slice(0, 80), emoji: String(st.emoji || '').slice(0, 8), img: img(st.img, LIMITS.statusImg) },
    pfpDoudou: !!p.pfpDoudou, frame: cosm(p.frame, 'frame'), title: cosm(p.title, 'title'), ts: +p.ts || 0 };
}
// Cadre et titre : seulement des objets connus du catalogue (jamais du texte libre venu du serveur).
const cosm = (id, kind) => { const it = typeof id === 'string' && /^(fr|ti)-[a-z]{2,12}$/.test(id) ? catFind(id) : null; return it && it.kind === kind ? id : null; };
export async function load() { P.me = clean((await C.DB.kvGet('profile')) || DEFAULT); P.cache = (await C.DB.kvGet('profileCache')) || {}; return P.me; }
export const local = () => P.me || clean(DEFAULT);
export async function save(patch) { P.me = clean({ ...local(), ...patch, ts: Date.now() }); await C.DB.kvSet('profile', P.me); C.onChange && C.onChange(); push(); return P.me; }

/* ---------- affichage ---------- */
const escA = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const initials = n => (String(n || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2) || '?').toUpperCase();
export function avatarHTML(p, size = 40, name) {
  p = p || local(); const nm = name || p.name || 'Moi', fr = cosm(p.frame, 'frame') ? ' frm-' + p.frame.slice(3) : '';
  if (p.pfp) return `<span class="pfp${fr}" style="--s:${size}px;--c:${p.color}"><img src="${p.pfp}" alt="" draggable="false"></span>`;
  return `<span class="pfp ini${fr}" style="--s:${size}px;--c:${p.color}">${escA(initials(nm))}</span>`;
}
export function bannerStyle(p) { p = p || local(); return p.banner ? `background-image:url('${p.banner}')` : `background:linear-gradient(120deg, ${p.grad[0]}, ${p.grad[1]})`; }
export function titleHTML(p) { const id = cosm((p || local()).title, 'title'); return id ? `<span class="ptitle">${escA(catFind(id).name)}</span>` : ''; }
export function statusHTML(p) {
  const st = (p || local()).status;
  if (st.kind !== 'text' && st.img) return `<span class="pst img"><img src="${st.img}" alt="Statut"></span>`;
  return st.text || st.emoji ? `<span class="pst">${escA(st.emoji)} ${escA(st.text)}</span>` : '';
}
export function cardHTML(p, name, extra = '') {
  return `<div class="pcard" style="--c:${p.color}"><div class="pban" style="${bannerStyle(p)}"></div><div class="pbody">${avatarHTML(p, 72, name)}<div class="pname"><b>${escA(name || p.name || 'Moi')}</b>${extra}</div>${titleHTML(p)}${statusHTML(p)}</div></div>`;
}

/* ---------- images : réduction, GIF gardé s'il est léger ---------- */
const asURL = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
async function shrink(file, w, h, max, cover = true) {
  if (file.type === 'image/gif') { const u = await asURL(file); if (u.length <= max) return u; throw new Error('gif_lourd'); }
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    const k = cover ? Math.max(w / im.naturalWidth, h / im.naturalHeight) : Math.min(w / im.naturalWidth, h / im.naturalHeight), dw = im.naturalWidth * k, dh = im.naturalHeight * k;
    g.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
    let q = 0.86, out = c.toDataURL('image/jpeg', q); while (out.length > max && q > 0.35) { q -= 0.1; out = c.toDataURL('image/jpeg', q); }
    if (out.length > max) throw new Error('lourd');
    return out;
  } finally { URL.revokeObjectURL(url); }
}
function doudouPfp() { const c = document.createElement('canvas'); c.width = c.height = 40; Doudou.draw(c.getContext('2d'), { stage: Doudou.stageOf(C.level().n), equip: Doudou.data().equip || {}, mood: 'happy', t: 0 }); const o = document.createElement('canvas'); o.width = o.height = 160; const g = o.getContext('2d'); g.fillStyle = local().color; g.fillRect(0, 0, 160, 160); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, 160, 160); return o.toDataURL('image/png'); }

/* ---------- éditeur de dessin ---------- */
export function draw({ w = 320, h = 320, bg = '#FFFFFF', title = 'Dessin' } = {}) {
  return new Promise(resolve => {
    const ov = document.createElement('div'); ov.className = 'focusov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', title);
    const COLS = ['#14171C', '#FFFFFF', '#E5484D', '#F2C23B', '#2F9E6E', '#3E8EF7', '#8E5CE6', '#FF8FB0'];
    ov.innerHTML = `<div class="fo-card drawer"><h3>${escA(title)}</h3><canvas width="${w}" height="${h}" class="dcv" style="aspect-ratio:${w}/${h}"></canvas>
      <div class="row wrap" style="gap:6px;margin-top:10px">${COLS.map((c, i) => `<button type="button" class="pb-c ${i === 0 ? 'on' : ''}" data-c="${c}" style="--c:${c}" aria-label="Couleur"><i></i></button>`).join('')}</div>
      <div class="row wrap" style="gap:8px;margin-top:8px"><button type="button" class="chip2 on" data-w="4">Fin</button><button type="button" class="chip2" data-w="10">Moyen</button><button type="button" class="chip2" data-w="22">Épais</button><button type="button" class="chip2" data-er>Gomme</button><button type="button" class="chip2" data-fill>Remplir le fond</button><button type="button" class="chip2" data-undo>Annuler</button></div>
      <div class="row" style="gap:10px;margin-top:14px"><button type="button" class="btn" data-x>Annuler</button><button type="button" class="btn pri grow" data-ok>Utiliser ce dessin</button></div></div>`;
    document.body.appendChild(ov);
    const cv = ov.querySelector('canvas'), g = cv.getContext('2d'), hist = []; let col = COLS[0], lw = 4, er = false, cur = null;
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * w / r.width, (e.clientY - r.top) * h / r.height]; };
    cv.onpointerdown = e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); hist.push(g.getImageData(0, 0, w, h)); if (hist.length > 20) hist.shift(); cur = pos(e); g.strokeStyle = er ? bg : col; g.lineWidth = lw * (e.pointerType === 'pen' ? 0.6 + (e.pressure || 0.5) : 1); g.beginPath(); g.arc(cur[0], cur[1], g.lineWidth / 2, 0, Math.PI * 2); g.fillStyle = g.strokeStyle; g.fill(); };
    cv.onpointermove = e => { if (!cur) return; const p = pos(e); g.lineWidth = lw * (e.pointerType === 'pen' ? 0.6 + (e.pressure || 0.5) : 1); g.beginPath(); g.moveTo(cur[0], cur[1]); g.lineTo(p[0], p[1]); g.stroke(); cur = p; };
    cv.onpointerup = cv.onpointercancel = () => { cur = null; };
    ov.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.c) { col = b.dataset.c; er = false; ov.querySelectorAll('.pb-c').forEach(x => x.classList.toggle('on', x === b)); ov.querySelector('[data-er]').classList.remove('on'); }
      else if (b.dataset.w) { lw = +b.dataset.w; ov.querySelectorAll('[data-w]').forEach(x => x.classList.toggle('on', x === b)); }
      else if (b.hasAttribute('data-er')) { er = !er; b.classList.toggle('on', er); }
      else if (b.hasAttribute('data-fill')) { hist.push(g.getImageData(0, 0, w, h)); bg = col; const im = g.getImageData(0, 0, w, h); g.fillStyle = col; g.fillRect(0, 0, w, h); /* le dessin est recouvert : on garde un fond uni */ void im; }
      else if (b.hasAttribute('data-undo')) { const im = hist.pop(); if (im) g.putImageData(im, 0, 0); }
      else if (b.hasAttribute('data-x')) { ov.remove(); resolve(null); }
      else if (b.hasAttribute('data-ok')) { const u = cv.toDataURL('image/png'); ov.remove(); resolve(u); }
    };
  });
}

/* ---------- écran « Mon profil » (#/profile) ---------- */
const EMOJIS = ['📚', '🧠', '💪', '🔥', '😴', '☕', '🎯', '🫀', '🦴', '🎉', '🤓', '🌙'];
export function view() {
  const v = C.$('#view'), p = local(), { esc, ic } = C;
  v.innerHTML = `<div class="page"><h1>Mon profil</h1><p class="sub">Visible par les membres de ton groupe. Les images sont réduites automatiquement.</p>
    <section class="grp" style="overflow:visible">${cardHTML(p, p.name || 'Moi', Cloud.me() ? '' : '<small class="mut">(pas encore dans un groupe)</small>')}</section>
    <section class="grp"><div class="setrow"><label class="lb" for="prn">Nom affiché</label><input id="prn" type="text" maxlength="24" value="${esc(p.name)}" placeholder="${esc(Cloud.me() ? Cloud.me().pseudo || '' : 'Ton prénom')}"></div>
      <div class="setrow"><span class="lb">Couleur</span><input id="prc" type="color" value="${esc(p.color)}" class="pcol"></div>
      <div class="setrow"><span class="lb">Photo de profil</span><div class="row wrap" style="gap:10px"><button type="button" class="btn" data-pick="pfp">${ic('upload', { size: 18 })}Image ou GIF</button><button type="button" class="btn" data-draw="pfp">${ic('train', { size: 18 })}Dessiner</button><button type="button" class="btn" id="prdd">${ic('heart', { size: 18 })}Mon Doudou</button>${p.pfp ? '<button type="button" class="btn" data-clear="pfp">Retirer</button>' : ''}</div></div>
      <div class="setrow"><span class="lb">Bannière</span><div class="row wrap" style="gap:10px;align-items:center"><button type="button" class="btn" data-pick="banner">${ic('upload', { size: 18 })}Image ou GIF</button><button type="button" class="btn" data-draw="banner">${ic('train', { size: 18 })}Dessiner</button>${p.banner ? '<button type="button" class="btn" data-clear="banner">Retirer</button>' : ''}
        <span class="mut">ou dégradé :</span><input id="prg1" type="color" value="${esc(p.grad[0])}" class="pcol" aria-label="Couleur 1 du dégradé"><input id="prg2" type="color" value="${esc(p.grad[1])}" class="pcol" aria-label="Couleur 2 du dégradé"></div></div>
      <div class="setrow"><span class="lb">Statut</span>${C.seg('prk', [['text', 'Texte'], ['gif', 'GIF'], ['draw', 'Dessin']], p.status.kind, '', 'Type de statut')}
        ${p.status.kind === 'text' ? `<div class="row wrap" style="gap:6px;margin-top:10px">${EMOJIS.map(e => `<button type="button" class="chip2 ${p.status.emoji === e ? 'on' : ''}" data-emo="${e}">${e}</button>`).join('')}</div><input id="prt" type="text" maxlength="80" value="${esc(p.status.text)}" placeholder="En révision du genou…" style="margin-top:10px">`
          : `<div class="row wrap" style="gap:10px;margin-top:10px">${p.status.kind === 'gif' ? `<button type="button" class="btn" data-pick="status">${ic('upload', { size: 18 })}Choisir un GIF</button>` : `<button type="button" class="btn" data-draw="status">${ic('train', { size: 18 })}Dessiner mon statut</button>`}${p.status.img ? '<button type="button" class="btn" data-clear="status">Retirer</button>' : ''}</div>`}</div>
      <input type="file" id="prfile" accept="image/*,image/gif" hidden></section></div>`;
  let target = null;
  const file = C.$('#prfile');
  v.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { target = b.dataset.pick; file.click(); });
  file.onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      if (target === 'pfp') await save({ pfp: await shrink(f, 160, 160, LIMITS.pfp), pfpDoudou: false });
      else if (target === 'banner') await save({ banner: await shrink(f, 900, 300, LIMITS.banner) });
      else await save({ status: { ...local().status, img: await shrink(f, 320, 180, LIMITS.statusImg, false) } });
      view();
    } catch (err) { C.toast(/gif/.test(err.message) ? 'GIF trop lourd : choisis-en un plus léger.' : 'Image illisible ou trop lourde.'); }
  };
  v.querySelectorAll('[data-draw]').forEach(b => b.onclick = async () => {
    const t = b.dataset.draw, dims = t === 'pfp' ? [320, 320] : t === 'banner' ? [600, 200] : [480, 270];
    const u = await draw({ w: dims[0], h: dims[1], bg: t === 'pfp' ? local().color : '#FFFFFF', title: t === 'pfp' ? 'Dessine ta photo de profil' : t === 'banner' ? 'Dessine ta bannière' : 'Dessine ton statut' });
    if (!u) return;
    const c = await fetch(u).then(r => r.blob()).then(bl => new File([bl], 'dessin.png', { type: 'image/png' }));
    if (t === 'pfp') await save({ pfp: await shrink(c, 160, 160, LIMITS.pfp), pfpDoudou: false }); else if (t === 'banner') await save({ banner: await shrink(c, 900, 300, LIMITS.banner) }); else await save({ status: { ...local().status, kind: 'draw', img: await shrink(c, 320, 180, LIMITS.statusImg, false) } });
    view();
  });
  v.querySelectorAll('[data-clear]').forEach(b => b.onclick = async () => { const t = b.dataset.clear; if (t === 'status') await save({ status: { ...local().status, img: null } }); else await save({ [t]: null }); view(); });
  C.$('#prdd').onclick = async () => { await save({ pfp: doudouPfp(), pfpDoudou: true }); view(); };
  C.$('#prn').onchange = async e => { await save({ name: e.target.value.trim() }); view(); };
  C.$('#prc').onchange = async e => { await save({ color: e.target.value }); view(); };
  C.$('#prg1').onchange = C.$('#prg2').onchange = async () => { await save({ grad: [C.$('#prg1').value, C.$('#prg2').value] }); view(); };
  C.bindSeg(C.$('#prk'), async k => { await save({ status: { ...local().status, kind: k, img: k === local().status.kind ? local().status.img : null } }); view(); });
  v.querySelectorAll('[data-emo]').forEach(b => b.onclick = async () => { const s = local().status; await save({ status: { ...s, emoji: s.emoji === b.dataset.emo ? '' : b.dataset.emo } }); view(); });
  const t = C.$('#prt'); if (t) { let tm = 0; t.oninput = () => { clearTimeout(tm); tm = setTimeout(() => save({ status: { ...local().status, text: t.value } }), 600); }; t.onblur = () => { clearTimeout(tm); save({ status: { ...local().status, text: t.value } }).then(view); }; }
}

/* ---------- partage avec le groupe ---------- */
let pushT = 0;
export function push() { clearTimeout(pushT); pushT = setTimeout(pushNow, 1500); }
export async function pushNow() {
  if (!Cloud.me() || !(await Cloud.serverV6())) return false;
  const p = local(), sent = await C.DB.kvGet('profileSentTs');
  if (sent && sent >= p.ts) return true;
  try { await Cloud.call('qcm_profile_set', { p_card: { name: p.name, color: p.color, pfp: p.pfp, banner: p.banner, grad: p.grad, status: p.status, frame: p.frame, title: p.title } }, 20000); await C.DB.kvSet('profileSentTs', p.ts || Date.now()); return true; }
  catch (e) { return false; }
}
// Cartes des membres : on ne télécharge que celles qui ont changé (numéro de version).
export async function members() {
  if (!Cloud.me() || !(await Cloud.serverV6())) return {};
  P.cache ||= (await C.DB.kvGet('profileCache')) || {};
  const revs = await Cloud.call('qcm_profile_revs');
  const need = Object.entries(revs || {}).filter(([id, r]) => !P.cache[id] || P.cache[id].rev !== r).map(([id]) => id);
  if (need.length) {
    const got = await Cloud.call('qcm_profile_get', { p_ids: need }, 20000);
    for (const [id, c] of Object.entries(got || {})) P.cache[id] = { rev: c.rev, card: clean({ ...c.card, ts: c.rev }) };
    await C.DB.kvSet('profileCache', P.cache);
  }
  return Object.fromEntries(Object.entries(P.cache).filter(([id]) => id in (revs || {})).map(([id, x]) => [id, x.card]));
}
export function openCard(card, name, extra = '') {
  const ov = document.createElement('div'); ov.className = 'focusov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Profil de ' + name);
  ov.innerHTML = `<div class="fo-card pcardwrap">${cardHTML(card, name, extra)}<button type="button" class="btn block" style="margin-top:12px">Fermer</button></div>`;
  ov.onclick = e => { if (e.target === ov || e.target.closest('button')) ov.remove(); };
  document.body.appendChild(ov);
}
