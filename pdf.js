// Génère un vrai fichier PDF (A4, Helvetica) sans bibliothèque ni window.print() : sur iPad et en PWA installée,
// l'impression ne fait rien, alors que le téléchargement ou le partage d'un fichier marche partout.
const W = 595.28, H = 841.89, M = 46;
// Largeurs Helvetica (millièmes d'em) de l'espace (32) au tilde (126).
const HW = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const CP = { '’': 0x92, '‘': 0x91, '“': 0x93, '”': 0x94, '–': 0x96, '—': 0x97, '…': 0x85, 'œ': 0x9c, 'Œ': 0x8c, '•': 0x95, '€': 0x80 };
const FALL = { '✓': 'v', '✗': 'x', '→': '->', '←': '<-', '↑': '^', '↓': 'v', '≥': '>=', '≤': '<=', '≠': '!=', '×': 'x', ' ': ' ', ' ': ' ', '\u202f': ' ', '\t': ' ' };
// Texte Unicode -> chaîne « latin-1 » (un caractère = un octet, jeu WinAnsi) ; ce qui n'existe pas devient « ? ».
export function winAnsi(s) {
  let o = '';
  for (const ch of String(s)) {
    const c = ch.codePointAt(0);
    if (c >= 32 && c < 127) o += ch;
    else if (CP[ch]) o += String.fromCharCode(CP[ch]);
    else if (FALL[ch] !== undefined) o += FALL[ch];
    else if (c >= 0xa0 && c <= 0xff) o += ch;
    else if (c === 10 || c === 13) o += ' ';
    else o += '?';
  }
  return o;
}
const base = c => { const n = c.normalize('NFD').charCodeAt(0); return n; };
export function textWidth(s, size, bold = false) {
  let w = 0;
  for (const ch of s) { const c = ch.charCodeAt(0), b = c >= 32 && c < 127 ? c : base(ch); w += HW[(b >= 32 && b < 127 ? b : 63) - 32]; }
  return w * size / 1000 * (bold ? 1.08 : 1);
}
export function wrap(text, size, maxW, bold = false) {
  const out = []; let line = '';
  for (const word of winAnsi(text).split(/ +/)) {
    if (!word) continue;
    const t = line ? line + ' ' + word : word;
    if (textWidth(t, size, bold) <= maxW) { line = t; continue; }
    if (line) out.push(line);
    if (textWidth(word, size, bold) <= maxW) { line = word; continue; }
    let part = ''; for (const ch of word) { if (textWidth(part + ch, size, bold) > maxW) { out.push(part); part = ''; } part += ch; } line = part;
  }
  if (line) out.push(line);
  return out.length ? out : [''];
}
const esc = s => s.replace(/[\\()]/g, '\\$&').replace(/[\x80-\xff]/g, c => '\\' + c.charCodeAt(0).toString(8).padStart(3, '0'));
const f = n => (Math.round(n * 100) / 100).toString();

// doc : { title, sub, groups: [{ name, items: [{ meta, q, ops: [{ l, text, mark, ok }], notes: [string] }] }] }
export function buildPdf(doc) {
  const pages = []; let cur = null, y = 0;
  const newPage = () => { cur = []; pages.push(cur); y = H - M; };
  const text = (s, x, size, { bold = false, gray = 0, green = false, red = false } = {}) => {
    const col = green ? '0.06 0.5 0.25 rg' : red ? '0.75 0.15 0.15 rg' : `${gray} g`;
    cur.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${col} ${f(x)} ${f(y)} Td (${esc(s)}) Tj ET`);
  };
  const need = h => { if (!cur || y - h < M + 14) newPage(); };
  const lines = (t, size, x, maxW, opt, lead) => { for (const l of wrap(t, size, maxW, opt && opt.bold)) { y -= lead; text(l, x, size, opt); } };
  newPage();
  y -= 20; text(winAnsi(doc.title), M, 20, { bold: true }); y -= 16; text(winAnsi(doc.sub || ''), M, 10, { gray: 0.4 }); y -= 8;
  for (const g of doc.groups) {
    need(70); y -= 22; text(winAnsi(g.name), M, 13, { bold: true }); cur.push(`0.6 g ${f(M)} ${f(y - 4)} ${f(W - 2 * M)} 0.6 re f`); y -= 6;
    for (const it of g.items) {
      const qL = wrap(it.q, 10.5, W - 2 * M, true), opL = it.ops.map(o => wrap(o.text, 10, W - 2 * M - 28 - (o.mark ? 90 : 0))), nL = (it.notes || []).map(n => wrap(n, 9, W - 2 * M));
      const h = 16 + qL.length * 14 + opL.reduce((a, l) => a + l.length * 13 + 2, 0) + nL.reduce((a, l) => a + l.length * 12, 0) + 8;
      need(Math.min(h, H - 2 * M - 40));
      y -= 4; y -= 11; text(winAnsi(it.meta || ''), M, 8.5, { gray: 0.45 });
      for (const l of qL) { y -= 14; text(l, M, 10.5, { bold: true }); }
      it.ops.forEach((o, k) => {
        opL[k].forEach((l, j) => { y -= j ? 13 : 15; if (y < M) { newPage(); y -= 13; } if (!j) text(o.l, M + 4, 10, { bold: true, green: o.ok }); text(l, M + 24, 10, { green: o.ok }); if (!j && o.mark) text(winAnsi(o.mark), W - M - 86, 8.5, { green: o.ok, red: !o.ok }); });
        y -= 2;
      });
      nL.forEach(l => l.forEach(t => { y -= 12; text(t, M, 9, { gray: 0.3 }); })); y -= 8;
    }
  }
  const total = pages.length, objs = [];
  const add = s => { objs.push(s); return objs.length; };
  add('<< /Type /Catalog /Pages 2 0 R >>'); add(''); // 2 : Pages, rempli plus bas
  const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'), f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const kids = [];
  pages.forEach((ops, i) => {
    ops.push(`BT /F1 8 Tf 0.5 g ${f(W / 2 - 14)} 24 Td (${i + 1} / ${total}) Tj ET`);
    const body = ops.join('\n'), c = add(`<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(W)} ${f(H)}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${c} 0 R >>`));
  });
  objs[1] = `<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${total} >>`;
  let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'; const off = [];
  objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info << /Title (${esc(winAnsi(doc.title))}) /Producer (QCM Pro) >> >>\nstartxref\n${x}\n%%EOF\n`;
  const bytes = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
  return bytes;
}
