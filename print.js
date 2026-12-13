// Version imprimable (ou « Enregistrer en PDF ») du carnet d'erreurs et de « Mes QCM » : énoncé, bonne réponse, ta dernière réponse, pages.
import { buildPdf } from './pdf.js';
let C = null;
export const init = ctx => { C = ctx; };
const LET = ['A', 'B', 'C', 'D', 'E'];
let IDS = null; // liste explicite à imprimer (Mes QCM filtrés)
export const setList = ids => { IDS = ids; };
export async function viewPrint(kind) {
  const v = C.$('#view'), { S, esc, ic } = C;
  if (!S.items.length) return C.go('home');
  let list, title;
  if (kind === 'mine' && IDS) { list = IDS.map(id => S.byId.get(id)).filter(Boolean); title = 'Mes QCM'; }
  else { list = S.items.filter(it => { const s = S.stats.get(it.id); return s && s.last < 1; }); title = "Carnet d'erreurs"; }
  // dernière réponse de chaque QCM
  const last = new Map(); for (const a of await C.DB.getAll('attempts')) { const o = last.get(a.itemId); if (!o || a.ts > o.ts) last.set(a.itemId, a); }
  if (document.body.dataset.route !== 'print') return;
  const groups = {};
  list.forEach(it => { const g = it.tut && it.tut.ch ? 'Ch' + String(it.tut.ch).padStart(2, '0') + ', ' + it.tut.name : (it.tut ? it.tut.name : 'Non classé'); (groups[g] ||= []).push(it); });
  const date = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  v.innerHTML = `<div class="page printpage"><div class="noprint row between" style="gap:12px;flex-wrap:wrap;margin-bottom:18px"><button type="button" class="btn" id="pback">${ic('back', { size: 18 })}Retour</button>
      <span class="row" style="gap:10px;flex-wrap:wrap"><button type="button" class="btn pri big" id="ppdf">${ic('download', { size: 20 })}Télécharger le PDF</button><button type="button" class="btn big" id="pgo">${ic('print', { size: 20 })}Imprimer</button></span></div>
    <p class="noprint mut" style="margin:0 0 16px">« Télécharger le PDF » crée le fichier directement (sur iPad : Enregistrer dans Fichiers ou partager). « Imprimer » ouvre la fenêtre d'impression du navigateur.</p>
    <header class="ph"><h1>${esc(title)}</h1><p class="num">${list.length} QCM · ${esc(date)} · QCM Pro !</p></header>
    ${Object.keys(groups).sort().map(g => `<h2 class="pg">${esc(g)}</h2>${groups[g].map(it => { const a = last.get(it.id), n = S.notes.get(it.id) || {}, key = it.key || [];
      return `<article class="pq"><p class="pmeta">${esc(it.exam || '')}${it.n ? ' · Q' + esc(it.n) : ''}${it.tut && it.tut.p ? ` · TutAnat p. ${esc(it.tut.p[0])}${it.tut.p[1] ? '–' + esc(it.tut.p[1]) : ''}` : ''}${n.page ? ` · ma page : ${esc(n.page)}` : ''}${a ? ` · dernière note : ${C.fmt(a.score)}` : ''}</p>
        <p class="pqt">${esc(it.q)}</p><ol class="pops">${LET.map(l => { const k = key.includes(l), p = a && a.picked && a.picked.includes(l);
          return `<li class="${k ? 'k' : ''}"><b>${l}</b><span>${esc(it.p[l])}</span><em>${k ? '✓ attendue' : ''}${p && !k ? '✗ cochée à tort' : ''}${!p && k && a ? ' · oubliée' : ''}</em></li>`; }).join('')}</ol>
        ${(it.flags || []).includes('question-sur-le-faux') ? '<p class="pnote">Question posée sur le FAUX : les lettres attendues sont les propositions fausses.</p>' : ''}
        ${n.text ? `<p class="pnote">Ma note : ${esc(n.text)}</p>` : ''}</article>`; }).join('')}`).join('') || '<p>Rien à imprimer.</p>'}</div>`;
  C.$('#pback').onclick = () => history.length > 1 ? history.back() : C.go('errors');
  C.$('#pgo').onclick = () => window.print();
  C.$('#ppdf').onclick = () => savePdf(list, groups, last, title, date);
}
// Fichier PDF construit par l'app : ouvre la feuille de partage (iPad : Enregistrer dans Fichiers) ou télécharge.
async function savePdf(list, groups, last, title, date) {
  const { S } = C;
  const doc = { title, sub: `${list.length} QCM · ${date} · QCM Pro`, groups: Object.keys(groups).sort().map(g => ({ name: g, items: groups[g].map(it => {
    const a = last.get(it.id), n = S.notes.get(it.id) || {}, key = it.key || [];
    return { meta: [it.ref || it.exam || '', it.n && !it.ref ? 'Q' + it.n : '', it.tut && it.tut.p ? `TutAnat p. ${it.tut.p[0]}${it.tut.p[1] ? '-' + it.tut.p[1] : ''}` : '', n.page ? 'ma page : ' + n.page : '', a ? 'dernière note : ' + C.fmt(a.score) : ''].filter(Boolean).join(' · '),
      q: it.q, ops: LET.map(l => { const k = key.includes(l), p = a && a.picked && a.picked.includes(l);
        return { l, text: it.p[l], ok: k, mark: k ? (a && !p ? 'attendue, oubliée' : 'attendue') : p ? 'cochée à tort' : '' }; }),
      notes: [(it.flags || []).includes('question-sur-le-faux') ? 'Question posée sur le FAUX : les lettres attendues sont les propositions fausses.' : '', n.text ? 'Ma note : ' + n.text : ''].filter(Boolean) }; }) })) };
  try {
    const name = (title === 'Mes QCM' ? 'mes-qcm' : 'carnet-erreurs') + '-' + new Date().toISOString().slice(0, 10) + '.pdf';
    const file = new File([buildPdf(doc)], name, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    C.toast('PDF téléchargé');
  } catch (e) { console.error(e); C.toast('Impossible de créer le PDF'); }
}
