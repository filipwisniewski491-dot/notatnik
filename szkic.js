'use strict';
/* Szkic przemówienia: czyta tekst z pliku (Word, PDF, RTF, ODT, strona, zwykły tekst) i dzieli go na myśli.
   Wszystko dzieje się na urządzeniu, plik nigdzie nie jest wysyłany. „# ” na początku wiersza oznacza nagłówek części. */
const ZLY_PLIK = 'Nie umiem przeczytać tego pliku. Zaznacz w nim tekst, skopiuj i wklej tutaj.';
async function rozpakuj(d, jak) {  // co się da: pliki PDF miewają śmieci za końcem danych
  const s = new DecompressionStream(jak), w = s.writable.getWriter(), r = s.readable.getReader(), C = []; let n = 0; w.write(d).catch(() => {}); w.close().catch(() => {});
  try { for (;;) { const {done, value} = await r.read(); if (done) break; C.push(value); n += value.length; if (n > 6e7) break; } } catch {}
  const o = new Uint8Array(n); let p = 0; for (const c of C) { o.set(c, p); p += c.length; } return o;
}
const lat = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return s; };
const bajty = s => Uint8Array.from(s, c => c.charCodeAt(0));

/* ---- PDF ---- */
const PDF_ZN = {'167lc': 'ą', '169lc': 'ę', '167uc': 'Ą', '169uc': 'Ę', '167sc': 'ą', '169sc': 'ę', acute: '´', dotaccent: '˙', space: ' ', bullet: '•', endash: '–', emdash: '—', quoteright: '’', quoteleft: '‘', quotedblleft: '“', quotedblright: '”', quotedblbase: '„', quotesingle: "'", quotedbl: '"', ellipsis: '…', hyphen: '-', period: '.', comma: ',', colon: ':', semicolon: ';', parenleft: '(', parenright: ')', bracketleft: '[', bracketright: ']', question: '?', exclam: '!', slash: '/', percent: '%', ampersand: '&', asterisk: '*', plus: '+', equal: '=', degree: '°', section: '§', guillemotleft: '«', guillemotright: '»', fi: 'fi', fl: 'fl', ff: 'ff', ffi: 'ffi', ffl: 'ffl', nbspace: ' ', lslash: 'ł', Lslash: 'Ł', zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9'};
const PDF_AK = {ogonek: '\u0328', acute: '\u0301', dotaccent: '\u0307', dieresis: '\u0308', caron: '\u030c', grave: '\u0300', circumflex: '\u0302', tilde: '\u0303', cedilla: '\u0327', ring: '\u030a'};
function znakPdf(n) {
  if (PDF_ZN[n]) return PDF_ZN[n]; let m = /^(?:uni|u)([0-9A-F]{4,6})/.exec(n); if (m) return String.fromCodePoint(parseInt(m[1], 16)); n = n.replace(/\..*/, ''); if (n.length === 1) return n; if (PDF_ZN[n]) return PDF_ZN[n];
  m = /^([A-Za-z])(ogonek|acute|dotaccent|dieresis|caron|grave|circumflex|tilde|cedilla|ring)$/.exec(n); return m ? (m[1] + PDF_AK[m[2]]).normalize('NFC') : '';
}
/* Czyta kolejne elementy zapisu PDF. Nazwa to {n}, odsyłacz {r}, polecenie {o}, tekst {t}. */
class CzytPdf {
  constructor(s, p = 0) { this.s = s; this.p = p; }
  daj(odsyl = true) {
    const s = this.s; for (;;) { const c = s[this.p]; if (c === undefined) return; if (c === '%') { while (this.p < s.length && s[this.p] !== '\n' && s[this.p] !== '\r') this.p++; } else if ('\0\t\n\f\r '.includes(c)) this.p++; else break; }
    const c = s[this.p];
    if (c === '/') { const m = /\/[^\0\t\n\f\r ()<>\[\]{}\/%]*/y; m.lastIndex = this.p; const x = m.exec(s)[0]; this.p += x.length; return {n: x.slice(1).replace(/#([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))}; }
    if (c === '(') return {t: this.napis()};
    if (c === '<' && s[this.p + 1] === '<') { this.p += 2; const D = {}; for (;;) { const k = this.daj(odsyl); if (!k || k.o === '>>') return D; const v = this.daj(odsyl); if (!v && v !== 0 || v?.o === '>>') return D; if (k.n !== undefined) D[k.n] = v; } }
    if (c === '>' && s[this.p + 1] === '>') { this.p += 2; return {o: '>>'}; }
    if (c === '<') { let e = s.indexOf('>', this.p); if (e < 0) e = s.length; let h = s.slice(this.p + 1, e).replace(/[^0-9a-f]/gi, ''); if (h.length % 2) h += '0'; this.p = e + 1; let t = ''; for (let i = 0; i < h.length; i += 2) t += String.fromCharCode(parseInt(h.substr(i, 2), 16)); return {t}; }
    if (c === '[') { this.p++; const A = []; for (;;) { const v = this.daj(odsyl); if (v === undefined || v.o === ']') return A; if (v.o !== '>>') A.push(v); } }
    if (c === ']') { this.p++; return {o: ']'}; } if ('{}>)'.includes(c)) { this.p++; return {o: c}; }
    if (odsyl) { const m = /(\d+)[\0\t\n\f\r ]+\d+[\0\t\n\f\r ]+R(?![A-Za-z])/y; m.lastIndex = this.p; const x = m.exec(s); if (x) { this.p += x[0].length; return {r: +x[1]}; } }
    const m = /[^\0\t\n\f\r ()<>\[\]{}\/%]+/y; m.lastIndex = this.p; const x = m.exec(s)[0]; this.p += x.length; return /^[+-]*[\d.]+(?:-\d*)?$/.test(x) ? parseFloat(x.replace(/^[+-]*-/, '-').replace(/^\+/, '')) || 0 : {o: x};
  }
  napis() {
    const s = this.s; let t = '', g = 1; this.p++;
    for (; this.p < s.length; this.p++) { let c = s[this.p];
      if (c === '\\') { c = s[++this.p]; const o = /[0-7]{1,3}/y; o.lastIndex = this.p; const m = o.exec(s); if (m) { t += String.fromCharCode(parseInt(m[0], 8) & 255); this.p += m[0].length - 1; } else if (c === '\r') { if (s[this.p + 1] === '\n') this.p++; } else if (c !== '\n') t += {n: '\n', r: '\r', t: '\t', b: '\b', f: '\f'}[c] ?? c; continue; }
      if (c === '(') g++; else if (c === ')' && !--g) { this.p++; break; } t += c; }
    return t;
  }
}
async function wierszePdf(u) {
  const s = lat(u), G = new Map(), O = new Map(); if (/\/Encrypt\s+\d+ \d+ R/.test(s)) throw Error('Ten PDF jest zabezpieczony. Zaznacz w nim tekst, skopiuj i wklej tutaj.');
  const rx = /(?:^|[^\d])(\d{1,8})[\0\t\n\f\r ]+\d{1,5}[\0\t\n\f\r ]+obj\b/g; for (let m; m = rx.exec(s);) G.set(+m[1], m.index + m[0].length);
  const wez = v => v && v.r !== undefined ? ob(v.r) : v;
  function ob(n, g = 0) {
    if (O.has(n)) return O.get(n); if (!G.has(n) || g > 20) return; O.set(n, undefined); const c = new CzytPdf(s, G.get(n)); let v = c.daj();
    if (v && typeof v === 'object') { const m = /[\0\t\n\f\r ]*stream(\r\n|\n|\r)/y; m.lastIndex = c.p; const x = m.exec(s); if (x) { const od = c.p + x[0].length, L = v.Length?.r !== undefined ? ob(v.Length.r, g + 1) : v.Length; let k = typeof L === 'number' ? od + L : -1; if (k < 0 || !/^\s*endstream/.test(s.substr(k, 14))) k = s.indexOf('endstream', od); if (k < 0) k = s.length; v = {...v, _d: u.subarray(od, k)}; } }
    O.set(n, v); return v;
  }
  const dane = async v => { if (!v?._d) return new Uint8Array(); if (v._w) return v._w; let d = v._d; for (const f of [wez(v.Filter)].flat().filter(Boolean).map(x => wez(x).n)) {
    if (f === 'FlateDecode' || f === 'Fl') d = await rozpakuj(d, 'deflate'); else if (f === 'ASCIIHexDecode' || f === 'AHx') d = bajty(new CzytPdf('<' + lat(d)).daj().t);
    else if (f === 'ASCII85Decode' || f === 'A85') { const z = lat(d).replace(/\s|~>[\s\S]*$/g, '').replace(/z/g, '!!!!!'), o = []; for (let i = 0; i < z.length; i += 5) { const k = z.substr(i, 5); if (k.length < 2) break; let n = 0; for (const q of k.padEnd(5, 'u')) n = n * 85 + q.charCodeAt(0) - 33; for (let j = 0; j < k.length - 1; j++) o.push(Math.floor(n / 256 ** (3 - j)) & 255); } d = Uint8Array.from(o); } else return new Uint8Array(); }
    return v._w = d; };
  for (const n of [...G.keys()]) { if (!/^\s*<<[^>]{0,300}\/ObjStm/.test(s.substr(G.get(n), 330))) continue; const v = ob(n), t = lat(await dane(v)), c = new CzytPdf(t), N = wez(v.N) || 0, K = []; for (let i = 0; i < N; i++) K.push([c.daj(false), c.daj(false)]); for (const [k, p] of K) if (!G.has(k)) O.set(k, new CzytPdf(t, wez(v.First) + p).daj()); }
  let kat; for (const n of new Set([...G.keys(), ...O.keys()])) { const v = ob(n); if (v?.Type?.n === 'Catalog') kat = v; } const S = [], byly = new Set();
  const idz = (v, R) => { v = wez(v); if (!v || byly.has(v) || S.length >= 60) return; byly.add(v); R = wez(v.Resources) || R; if (v.Kids) for (const k of wez(v.Kids)) idz(k, R); else S.push([v, R]); }; idz(kat?.Pages);
  const F = new Map(), font = async v => { if (F.has(v)) return F.get(v); const f = {dwa: v.Subtype?.n === 'Type0', U: new Map(), W: new Map(), dw: 500, gruby: /bold|black|heavy/i.test(wez(v.BaseFont)?.n || '')}; F.set(v, f);
    const tu = wez(v.ToUnicode), hex = t => { let o = ''; for (let i = 0; i + 1 < t.length; i += 2) o += String.fromCharCode(t.charCodeAt(i) << 8 | t.charCodeAt(i + 1)); return o || t; }, kod = t => { let n = 0; for (const c of t) n = n * 256 + c.charCodeAt(0); return n; };
    if (tu?._d) { const c = new CzytPdf(lat(await dane(tu))); let A = []; for (let x; (x = c.daj(false)) !== undefined;) { if (!x.o) { A.push(x); continue; } if (x.o === 'endbfchar') for (let i = 0; i + 1 < A.length; i += 2) f.U.set(kod(A[i].t || ''), hex(A[i + 1].t || '')); if (x.o === 'endbfrange') for (let i = 0; i + 2 < A.length; i += 3) { const a = kod(A[i].t || ''), b = Math.min(kod(A[i + 1].t || ''), a + 65535), z = A[i + 2]; for (let k = a; k <= b; k++) if (Array.isArray(z)) { if (z[k - a]) f.U.set(k, hex(z[k - a].t || '')); } else { const h = hex(z.t || ''); f.U.set(k, h.slice(0, -1) + String.fromCharCode(h.charCodeAt(h.length - 1) + k - a)); } } A = []; } }
    if (f.dwa) { const d = wez(wez(v.DescendantFonts)?.[0]) || {}, W = wez(d.W) || []; f.dw = wez(d.DW) ?? 1000; for (let i = 0; i < W.length;) { const a = wez(W[i]), b = wez(W[i + 1]); if (Array.isArray(b)) { b.forEach((w, j) => f.W.set(a + j, wez(w))); i += 2; } else { for (let k = a; k <= b && k < a + 65536; k++) f.W.set(k, wez(W[i + 2])); i += 3; } } }
    else { const tuM = new Set(f.U.keys()), e = wez(v.Encoding), baza = e?.n || wez(e?.BaseEncoding)?.n || '', D = new TextDecoder(/Mac/.test(baza) ? 'macintosh' : 'windows-1252'); for (let k = 32; k < 256; k++) if (!f.U.has(k)) f.U.set(k, D.decode(new Uint8Array([k]))); if (e?.Differences) { let k = 0; for (const x of wez(e.Differences)) if (typeof x === 'number') k = x; else { if (!tuM.has(k) || /^16[79]/.test(x.n)) { const z = znakPdf(x.n || ''); if (z) f.U.set(k, z); } k++; } } const a = wez(v.FirstChar) || 0; (wez(v.Widths) || []).forEach((w, j) => f.W.set(a + j, wez(w))); if (v.Subtype?.n === 'Type3') f.skala = Math.abs(wez(v.FontMatrix)?.[0] || .001); }
    return f; };
  const mn = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]], W = [];
  const rysuj = async (t, R, M, str, gl) => {
    const c = new CzytPdf(t); let A = [], st = {M, f: null, r: 1, tc: 0, tw: 0, tz: 1, tl: 0}, Tm = [1, 0, 0, 1, 0, 0], Tl = Tm; const stos = [], fonty = wez(R?.Font) || {}, xo = wez(R?.XObject) || {};
    const nl = (x, y) => { Tm = Tl = mn([1, 0, 0, 1, x, y], Tl); };
    const pisz = b => { const f = st.f; if (!f) return; const X = mn(Tm, st.M), rr = Math.hypot(X[2], X[3]) * Math.abs(st.r) || 1; let o = '', dl = 0, dk = 0; for (let i = 0; i < b.length; i += f.dwa ? 2 : 1) { const k = f.dwa ? b.charCodeAt(i) << 8 | b.charCodeAt(i + 1) : b.charCodeAt(i), z = f.U.get(k) ?? (f.dwa ? '\ufffd' : ''); o += z; dl += ((f.W.get(k) ?? f.dw) * (f.skala || .001) * st.r + st.tc + (k === 32 && !f.dwa ? st.tw : 0)) * st.tz; if (z.trim()) dk = dl; }
      const Y = mn(mn([1, 0, 0, 1, dk, 0], Tm), st.M); Tm = mn([1, 0, 0, 1, dl, 0], Tm); if (o) W.push({str, x: X[4], x2: Y[4], y: X[5], r: rr, t: o, g: f.gruby}); };
    for (let x; (x = c.daj(false)) !== undefined;) { if (x === null || typeof x !== 'object' || x.o === undefined) { A.push(x); if (A.length > 60) A.shift(); continue; } const a = A; A = [];
      switch (x.o) {
        case 'q': stos.push({...st}); break; case 'Q': if (stos.length) st = stos.pop(); break; case 'cm': if (a.length > 5) st.M = mn(a.slice(-6), st.M); break;
        case 'BT': Tm = Tl = [1, 0, 0, 1, 0, 0]; break; case 'Tf': { const v = wez(fonty[a[0]?.n]); st.f = v ? await font(v) : null; st.r = a[1] || 1; break; }
        case 'Td': nl(a[0], a[1]); break; case 'TD': st.tl = -a[1]; nl(a[0], a[1]); break; case 'Tm': if (a.length > 5) Tm = Tl = a.slice(-6); break; case 'T*': nl(0, -st.tl); break;
        case 'Tc': st.tc = a[0]; break; case 'Tw': st.tw = a[0]; break; case 'Tz': st.tz = a[0] / 100; break; case 'TL': st.tl = a[0]; break;
        case 'Tj': pisz(a[0]?.t || ''); break; case "'": nl(0, -st.tl); pisz(a[0]?.t || ''); break; case '"': st.tw = a[0]; st.tc = a[1]; nl(0, -st.tl); pisz(a[2]?.t || ''); break;
        case 'TJ': for (const z of Array.isArray(a[0]) ? a[0] : []) if (typeof z === 'number') Tm = mn([1, 0, 0, 1, -z / 1000 * st.r * st.tz, 0], Tm); else pisz(z.t || ''); break;
        case 'BI': { const e = /[\0\t\n\f\r ]EI(?=[\0\t\n\f\r ]|$)/g; e.lastIndex = c.p; c.p = e.exec(t) ? e.lastIndex : t.length; break; }
        case 'Do': { const v = wez(xo[a[0]?.n]); if (v?.Subtype?.n === 'Form' && gl < 6) await rysuj(lat(await dane(v)), wez(v.Resources) || R, mn((wez(v.Matrix) || [1, 0, 0, 1, 0, 0]).map(wez), st.M), str, gl + 1); break; }
      } } };
  for (let i = 0; i < S.length; i++) { const [v, R] = S[i]; let t = ''; for (const c of [wez(v.Contents)].flat()) t += lat(await dane(wez(c))) + '\n'; await rysuj(t, R, [1, 0, 0, 1, 0, 0], i, 0); }
  // Niektóre pliki rysują kreskę i kropkę osobno, tuż przed literą: „´s” to „ś”.
  const L = []; let akc = ''; for (const w of W) { if (/^\s*[´˙]\s*$/.test(w.t)) { akc = w.t.trim(); continue; } if (akc) { if (/^\p{L}/u.test(w.t)) w.t = akc + w.t; akc = ''; } const o = L.at(-1); if (o && o.str === w.str && Math.abs(o.y - w.y) < .45 * Math.max(o.r, w.r) && w.x > o.x2 - 3 * w.r) { if (w.x - o.x2 > .12 * w.r && !/\s$/.test(o.t) && !/^\s/.test(w.t)) o.t += ' '; o.t += w.t; o.x2 = Math.max(o.x2, w.x2); if (w.t.trim()) { o.r = Math.max(o.r, w.r); o.g &&= w.g; } } else L.push({...w}); }
  return L.map(l => ({...l, t: l.t.replace(/([´˙])\s?([a-z])/gi, (_, a, b) => (b + (a === '´' ? '\u0301' : '\u0307')).normalize('NFC')).replace(/\s+/g, ' ').trim()})).filter(l => l.t);
}
async function tekstPdf(u) {
  const L = await wierszePdf(u), lit = L.reduce((s, l) => s + (l.t.match(/\p{L}/gu) || []).length, 0), zle = L.reduce((s, l) => s + (l.t.match(/[\ufffd\ue000-\uf8ff\0-\x08]/g) || []).length, 0);
  if (lit < 25) throw Error('W tym pliku jest samo zdjęcie, bez tekstu. Otwórz je w Zdjęciach, zaznacz tekst palcem, skopiuj i wklej tutaj.'); if (zle > lit * .08) throw Error(ZLY_PLIK);
  const R = new Map(); for (const l of L) R.set(Math.round(l.r), (R.get(Math.round(l.r)) || 0) + l.t.length); const zw = [...R].sort((a, b) => b[1] - a[1])[0][0], pr = Math.max(...L.filter(l => Math.round(l.r) === zw).map(l => l.x2)), odst = [];
  for (let i = 1; i < L.length; i++) if (L[i].str === L[i - 1].str && L[i - 1].y > L[i].y) odst.push(L[i - 1].y - L[i].y); odst.sort((a, b) => a - b); const od = odst[odst.length >> 2] || zw * 1.2;
  const ile = new Map(); for (const l of L) { const k = l.t.replace(/\d+/g, '#'); (ile.get(k) || ile.set(k, new Set()).get(k)).add(l.str); } const O = []; let p = null;
  for (const l of L) { if (ile.get(l.t.replace(/\d+/g, '#')).size > 2 && l.t.length < 90) continue; const nag = l.r > zw * 1.12 && l.t.length < 110, pun = PUNKT.test(l.t), obok = p && (p.str === l.str ? p.y - l.y > 0 && p.y - l.y < od * 1.35 : /^[\p{Ll}]/u.test(l.t));
    if (p && obok && !pun && nag === p.nag && Math.abs(l.r - p.r) < 1.2 && (nag ? p.g === l.g : p.x2 > pr - zw * 7 && !(p.g !== l.g && /[.:!?]$/.test(p.t)))) O[O.length - 1] = O.at(-1).replace(/(\p{L})-$/u, '$1\u0002') + ' ' + l.t; else O.push((nag ? '# ' : '') + l.t); p = {...l, nag}; }
  return O.map(x => x.replace(/\u0002 (?=\p{Ll})/gu, '').replace(/\u0002/g, '-')).join('\n');
}

/* ---- pozostałe pliki ---- */
const PUNKT = /^\s*(?:[•▪◦●■□○➢➤►✓✔*\-–—☐☑·\uf0b7]|\d{1,2}[.)](?!\d)|[a-zA-Z][.)]|[IVX]{1,4}[.)])\s+/;
const zTekst = async (z, n) => new TextDecoder().decode(await zPliku(z.get(n)));
const xml = t => { const d = new DOMParser().parseFromString(t, 'application/xml'); if (d.querySelector('parsererror')) throw Error(ZLY_PLIK); return d; };
async function tekstWord(z) {
  const d = xml(await zTekst(z, 'word/document.xml')), W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', at = (e, n) => e?.getAttributeNS(W, n) || '', O = [];
  const N = new Map(); if (z.has('word/styles.xml')) for (const s of xml(await zTekst(z, 'word/styles.xml')).getElementsByTagNameNS(W, 'style')) N.set(at(s, 'styleId'), at(s.getElementsByTagNameNS(W, 'name')[0], 'val'));
  for (const p of d.getElementsByTagNameNS(W, 'p')) {
    if (p.closest('Fallback')) continue; let t = '', gr = true; for (const e of p.getElementsByTagNameNS(W, '*')) { let a = e.parentElement; while (a && a.localName !== 'p') a = a.parentElement; if (a !== p) continue; if (e.localName === 't') { t += e.textContent; if (e.textContent.trim()) { const b = [...(e.parentElement.getElementsByTagNameNS(W, 'b'))][0]; if (!b || /^(0|false)$/.test(at(b, 'val'))) gr = false; } } else if (e.localName === 'tab' && e.parentElement.localName === 'r') t += ' '; else if (e.localName === 'br' || e.localName === 'cr') t += '\n'; }
    if (!t.trim()) { O.push(''); continue; } const pr = [...p.children].find(e => e.localName === 'pPr'), k = n => pr?.getElementsByTagNameNS(W, n)[0], st = N.get(at(k('pStyle'), 'val')) || '', krotki = ileSlow(t) <= 14 && !/\n/.test(t.trim());
    O.push((krotki && (/^(heading|title|nagłówek|tytuł)/i.test(st) || gr && !/[.;,]$/.test(t.trim())) ? '# ' : k('numPr') && !PUNKT.test(t) ? '• ' : '') + t.trim());
  }
  return O.join('\n');
}
function tekstRtf(s) {
  const D = new TextDecoder('windows-' + (/\\ansicpg(\d+)/.exec(s)?.[1] || '1250')), S = []; let o = '', cicho = false, uc = 1, pom = 0;
  for (const m of s.matchAll(/\\'([0-9a-f]{2})|\\([a-z]+)(-?\d+)? ?|\\([^a-z])|([{}])|([^\\{}\r\n]+)/gi)) {
    if (m[5] === '{') S.push([cicho, uc]); else if (m[5] === '}') [cicho, uc] = S.pop() || [false, 1]; else if (m[4] === '*') cicho = true;
    else if (m[2]) { if (/^(fonttbl|colortbl|stylesheet|info|pict|header|footer|listtable|listoverridetable|generator|expandedcolortbl)$/.test(m[2])) cicho = true; else if (m[2] === 'uc') uc = +m[3]; else if (!cicho) { if (/^(par|line|row|sect|page)$/.test(m[2])) o += '\n'; else if (/^(tab|cell)$/.test(m[2])) o += ' '; else if (m[2] === 'u') { o += String.fromCharCode((+m[3] + 65536) % 65536); pom = uc; } else o += {endash: '–', emdash: '—', bullet: '•', lquote: '‘', rquote: '’', ldblquote: '“', rdblquote: '”'}[m[2]] || ''; } }
    else if (!cicho) { if (m[1]) { if (pom) pom--; else o += D.decode(new Uint8Array([parseInt(m[1], 16)])); } else if (m[4]) o += {'~': ' ', '\n': '\n', '\r': '\n', '{': '{', '}': '}', '\\': '\\', _: '-'}[m[4]] || ''; else if (m[6]) { o += pom ? m[6].slice(pom) : m[6]; pom = 0; } }
  }
  return o;
}
function tekstStrony(t) {
  const d = new DOMParser().parseFromString(t, 'text/html'); d.querySelectorAll('script,style,nav,header,footer,noscript').forEach(e => e.remove()); const O = [];
  for (const e of d.body.querySelectorAll('h1,h2,h3,h4,h5,p,li,div,td')) { if (e.querySelector('h1,h2,h3,h4,h5,p,li,div,td')) continue; const x = e.textContent.replace(/\s+/g, ' ').trim(); if (x) O.push((/^H/.test(e.tagName) ? '# ' : e.closest('li') ? '• ' : '') + x); }
  return O.join('\n') || d.body.textContent;
}
async function szkicZPliku(f) {
  if (f.size > 3e7) throw Error('Ten plik jest za duży jak na szkic. Skopiuj z niego potrzebny fragment i wklej tutaj.');
  const u = new Uint8Array(await f.arrayBuffer()), pocz = lat(u.subarray(0, 1024)); let t;
  if (pocz.includes('%PDF-')) { try { t = await tekstPdf(u); } catch (e) { throw e.constructor === Error ? e : Error(ZLY_PLIK); } }
  else if (pocz.startsWith('PK')) { const z = czytajZip(u); if (z.has('word/document.xml')) t = await tekstWord(z); else if (z.has('content.xml')) t = [...xml(await zTekst(z, 'content.xml')).querySelectorAll('p,h')].map(e => (e.localName === 'h' ? '# ' : e.closest('list-item') ? '• ' : '') + e.textContent).join('\n'); else throw Error(ZLY_PLIK); }
  else if (pocz.startsWith('{\\rtf')) t = tekstRtf(lat(u));
  else if (/^\x89PNG|^\xff\xd8|^....ftyp(hei|mif)/.test(pocz)) throw Error('To jest zdjęcie. Otwórz je w Zdjęciach, zaznacz tekst palcem, skopiuj i wklej tutaj.');
  else { try { t = new TextDecoder('utf-8', {fatal: true}).decode(u); } catch { if (pocz.includes('\0') && !/^(\xff\xfe|\xfe\xff)/.test(pocz)) throw Error(ZLY_PLIK); t = new TextDecoder(pocz.startsWith('\xff\xfe') ? 'utf-16le' : pocz.startsWith('\xfe\xff') ? 'utf-16be' : 'windows-1250').decode(u); } if (t.includes('\0')) throw Error(ZLY_PLIK); if (/<(html|body|p|div)[\s>]/i.test(t.slice(0, 5000))) t = tekstStrony(t); }
  t = t.replace(/\r\n?/g, '\n').replace(/[\u00a0\t]/g, ' ').replace(/\u00ad/g, '').replace(/\n{3,}/g, '\n\n').trim(); if (!/\p{L}{2}/u.test(t)) throw Error('W tym pliku nie ma tekstu.'); return t;
}

/* ---- podział na myśli ---- */
const SMIEC = /^(?:s-\d+\S*(?:\s.*)?|(?:strona|str\.?)?\s*\d+(?:\s*(?:\/|z)\s*\d+)?|©.*|copyright.*|(?:https?:|www\.)\S+)$/i;
const SKROT = /(?:^|[\s(„"])(?:np|por|zob|tzn|tj|itp|itd|m\.in|in|r|w|ww|rozdz|ust|ak|akap|str|s|nr|tys|mln|min|godz|ok|św|dr|prof|ang|gr|hebr|dosł|\p{L}|\d ?\p{Lu}\p{Ll}{1,5}|Rdz|Wj|Kpł|Lb|Pwt|Joz|Sdz|Ps|Prz|Kaz|Iz|Jer|Eze|Dn|Mat|Mt|Mar|Mk|Łuk|Łk|Jana|Dz|Rzym|Rz|Gal|Efez|Ef|Filip|Flp|Kol|Tyt|Hebr|Jak|Obj)\.$/iu;
function zdania(t) {
  const Z = []; for (const x of t.split(/(?<=[.!?…][”"»)]?)\s+(?=[„"(]?[\p{Lu}])/u)) { if (Z.length && SKROT.test(Z.at(-1))) Z[Z.length - 1] += ' ' + x; else Z.push(x); }
  const O = []; for (const z of Z) { const o = O.at(-1); if (o && (ileSlow(o) < 12 || ileSlow(z.replace(WERSET, ' ')) < 4)) O[O.length - 1] += ' ' + z; else O.push(z); } if (O.length > 1 && ileSlow(O.at(-1)) < 7) { const k = O.pop(); O[O.length - 1] += ' ' + k; } return O;
}
/* Zwraca wiersze {t, nag, pkt}: skleja zdania złamane w połowie, oznacza nagłówki, a długie akapity dzieli na pojedyncze myśli. */
function podzielSzkic(tekst) {
  const S = (tekst || '').split(/\r\n|\r|\n|\u2028|\u2029/).map(l => l.replace(/\s+/g, ' ').trim()), nie = S.filter(l => l && !PUNKT.test(l)), mx = Math.max(0, ...nie.map(l => l.length)); let zl = 0;
  for (let i = 1; i < S.length; i++) if (/^\p{Ll}/u.test(S[i]) && !PUNKT.test(S[i]) && S[i - 1].length > 40 && !/[.!?:;]$/.test(S[i - 1])) zl++; const twarde = zl > 1 && mx < 130, L = []; let pop = '';
  for (const l of S) { if (!l || SMIEC.test(l)) { pop = ''; continue; } const nag = /^#+ /.test(l), pkt = PUNKT.test(l), o = L.at(-1), kon = !/[.!?:;]$/.test(pop);
    if (o && pop && !nag && !pkt && !o.nag && kon && (/^[\p{Ll}(]/u.test(l) && pop.length > 40 || twarde && pop.length > mx * .8)) o.t = (o.t + ' ' + l).replace(/(\p{L})- (?=\p{Ll})/u, '$1'); else L.push({t: l.replace(/^#+ /, '').replace(PUNKT, ''), nag, pkt}); pop = l; }
  const P = []; for (const {t, nag, pkt} of L) { if (!/\p{L}{2}/u.test(t)) continue; if (nag || ileSlow(t) <= 38) P.push({t, nag, pkt}); else for (const z of zdania(t)) P.push({t: z, nag: false, pkt}); } return P;
}
/* Tytuł to pierwszy krótki wiersz, o ile pod nim jest dalszy ciąg szkicu. */
function tytulSzkicu(tekst) {
  const P = podzielSzkic(tekst), a = P[0], m = a && /^(?:temat|tytuł)(?: \p{L}+)?\s*:\s*(.+)/iu.exec(a.t); if (P.length < 3) return ''; if (m) return m[1]; return !a.pkt && ileSlow(a.t) <= 14 && !/[.;,:]$/.test(a.t) && !/\d\s*min\b/i.test(a.t) && !/^(wstęp|wprowadzenie)/i.test(a.t) && (a.nag || !P[1].pkt || ileSlow(a.t) > 1) ? a.t : '';
}
