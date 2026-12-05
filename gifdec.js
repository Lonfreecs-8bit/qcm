// Décodeur de GIF (GIF87a et GIF89a, animés ou non), pour importer un GIF dans l'éditeur de pixel art.
// Renvoie { w, h, frames: [{ rgba: Uint8ClampedArray, delay (ms) }] } : chaque image est déjà composée (disposal, transparence).
export function decodeGif(bytes, lift = false) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b.length < 14 || String.fromCharCode(...b.slice(0, 3)) !== 'GIF') throw new Error('Ce n\'est pas un GIF.');
  let p = 6; const u16 = () => { const v = b[p] | (b[p + 1] << 8); p += 2; return v; };
  const w = u16(), h = u16(), flags = b[p++]; p += 2;
  if (!w || !h || w * h > (lift ? 6e7 : 4e6)) throw new Error('GIF trop grand.');
  const readPal = n => { const t = []; for (let i = 0; i < n; i++) { t.push([b[p], b[p + 1], b[p + 2]]); p += 3; } return t; };
  const gpal = flags & 0x80 ? readPal(2 << (flags & 7)) : null;
  const canvas = new Uint8ClampedArray(w * h * 4), frames = []; let gce = null, prev = null;
  while (p < b.length) {
    const t = b[p++];
    if (t === 0x3B) break;
    if (t === 0x21) { // extension
      const label = b[p++];
      if (label === 0xF9 && b[p] >= 4) { gce = { disposal: (b[p + 1] >> 2) & 7, trans: b[p + 1] & 1 ? b[p + 4] : -1, delay: (b[p + 2] | (b[p + 3] << 8)) * 10 }; }
      while (b[p]) p += b[p] + 1; p++;
    } else if (t === 0x2C) { // image
      const ix = u16(), iy = u16(), iw = u16(), ih = u16(), f = b[p++], lpal = f & 0x80 ? readPal(2 << (f & 7)) : null, pal = lpal || gpal, interlaced = !!(f & 0x40);
      if (!pal) throw new Error('GIF sans palette.');
      const minCode = b[p++], chunks = []; if (minCode < 2 || minCode > 8) throw new Error('GIF invalide.'); // hors norme : le décodage ne terminerait pas
       while (b[p]) { chunks.push(b.subarray(p + 1, p + 1 + b[p])); p += b[p] + 1; } p++;
      const data = new Uint8Array(chunks.reduce((a, c) => a + c.length, 0)); let o = 0; for (const c of chunks) { data.set(c, o); o += c.length; }
      const pixels = lzw(data, minCode, iw * ih);
      if (prev && prev.disposal === 3 && prev.snap) canvas.set(prev.snap); // restaurer l'état précédent
      else if (prev && prev.disposal === 2) { for (let y = prev.y; y < prev.y + prev.h; y++) for (let x = prev.x; x < prev.x + prev.w; x++) if (x < w && y < h) canvas.fill(0, (y * w + x) * 4, (y * w + x) * 4 + 4); }
      const snap = gce && gce.disposal === 3 ? canvas.slice() : null, rows = interlaced ? interlace(ih) : null;
      for (let r = 0; r < ih; r++) { const y = iy + (rows ? rows[r] : r); if (y >= h) continue; for (let x = 0; x < iw; x++) { const xx = ix + x; if (xx >= w) continue; const c = pixels[r * iw + x]; if (gce && c === gce.trans) continue; const q = pal[c] || [0, 0, 0], d = (y * w + xx) * 4; canvas[d] = q[0]; canvas[d + 1] = q[1]; canvas[d + 2] = q[2]; canvas[d + 3] = 255; } }
      frames.push({ rgba: canvas.slice(), delay: gce && gce.delay ? gce.delay : 100 });
      prev = { disposal: gce ? gce.disposal : 0, x: ix, y: iy, w: iw, h: ih, snap }; gce = null;
      if (frames.length >= Math.max(1, Math.min(200, Math.floor(2e8 / (w * h * 4))))) break; // au plus ~200 Mo d'images décodées en mémoire
    } else break;
  }
  if (!frames.length) throw new Error('GIF vide.');
  return { w, h, frames };
}
function interlace(h) { const rows = []; for (const [s, st] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let y = s; y < h; y += st) rows.push(y); return rows; }
function lzw(data, minCode, total) {
  const out = new Uint8Array(total), clear = 1 << minCode, eoi = clear + 1; let size = minCode + 1, next = eoi + 1, bits = 0, acc = 0, di = 0, op = 0, old = -1;
  const prefix = new Int16Array(4096), suffix = new Uint8Array(4096), stack = new Uint8Array(4097);
  for (let i = 0; i < clear; i++) suffix[i] = i;
  while (op < total) {
    while (bits < size && di < data.length) { acc |= data[di++] << bits; bits += 8; }
    if (bits < size) break;
    let code = acc & ((1 << size) - 1); acc >>= size; bits -= size;
    if (code === clear) { size = minCode + 1; next = eoi + 1; old = -1; continue; }
    if (code === eoi) break;
    let sp = 0, cur = code;
    if (old === -1) { out[op++] = suffix[code]; old = code; continue; }
    if (code >= next) { stack[sp++] = suffix[old === -1 ? 0 : firstOf(old)]; cur = old; }
    function firstOf(c) { while (c >= clear) c = prefix[c]; return suffix[c]; }
    while (cur >= clear) { stack[sp++] = suffix[cur]; cur = prefix[cur]; }
    stack[sp++] = suffix[cur];
    const first = stack[sp - 1];
    while (sp && op < total) out[op++] = stack[--sp];
    if (next < 4096) { prefix[next] = old; suffix[next] = first; next++; if (next === (1 << size) && size < 12) size++; }
    old = code;
  }
  return out;
}
