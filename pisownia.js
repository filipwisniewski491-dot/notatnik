/* Poprawianie błędów podczas pisania. Słownik jest częścią programu i działa bez internetu, nic nie jest nigdzie wysyłane.
   Poprawka zapada dopiero po spacji lub znaku i tylko wtedy, gdy jest jedno wyraźnie najlepsze słowo. Backspace zaraz po poprawce przywraca to, co wpisano, i program więcej tego słowa nie rusza. */
class Pisownia {
  static fold(s) { return s.toLowerCase().replace(/[ąćęłńóśźż]/g, c => ({ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z'})[c]); }
  static hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h ^ h >>> 15) & 262143; }
  constructor(txt) {
    const a = txt.indexOf('\n'), b = txt.indexOf('\n', a + 1), n = +txt.slice(5, a), T = []; this.ze = new Set(txt.slice(a + 1, b).split(' ')); this.od = new Uint32Array(n + 1); this.po = new Uint8Array(n); this.gl = new Int32Array(262144).fill(-1); this.nx = new Int32Array(n); let i = b + 1, p = '', o = 0;
    for (let k = 0; k < n; k++) {
      const c = txt.charCodeAt(i++), ile = c < 58 ? c - 48 : c - 87; let j = i; while ((c2 => c2 > 96)(txt.charCodeAt(j))) j++; p = p.slice(0, ile) + txt.slice(i, j); const z = txt.charCodeAt(j); this.po[k] = z < 58 ? z - 48 : z - 65 + 16; i = j + 1;
      T.push(p); o += p.length; this.od[k + 1] = o; const h = Pisownia.hash(Pisownia.fold(p)); this.nx[k] = this.gl[h]; this.gl[h] = k;
    }
    this.t = T.join(''); this.nie = new Set();
  }
  /* Słowa, które po zdjęciu polskich znaków wyglądają tak samo. */
  formy(f) { const W = []; for (let k = this.gl[Pisownia.hash(f)]; k >= 0; k = this.nx[k]) { if (this.od[k + 1] - this.od[k] !== f.length) continue; const w = this.t.slice(this.od[k], this.od[k + 1]); if (Pisownia.fold(w) === f) W.push({w, p: this.po[k] & 15, d: this.po[k] > 15}); } return W; }
  znam(w) { return this.formy(Pisownia.fold(w)).find(x => x.w === w); }
  /* Zwraca poprawione słowo albo null. czeste(w): czy ktoś sam używa tego słowa w notatkach. */
  popraw(slowo, czeste = () => false, pocz = false) {
    if (slowo.length < 2 || slowo.length > 24 || !/^\p{L}+$/u.test(slowo) || /\p{Lu}/u.test(slowo.slice(1)) || this.nie.has(slowo.toLowerCase())) return null;
    const m = slowo.toLowerCase(), duza = m !== slowo, jak = w => duza ? w[0].toUpperCase() + w.slice(1) : w; if (Pisownia.RAZEM[m]) return jak(Pisownia.RAZEM[m]);
    const f = Pisownia.fold(m), F = this.formy(f).sort((a, b) => b.p - a.p), ja = F.find(x => x.w === m), kr = m.length < 4, wy = x => { const w = x.d ? x.w[0].toUpperCase() + x.w.slice(1) : jak(x.w); return w === slowo ? null : w; };
    if (kr && duza && !/^(sie|sa|juz|ktos|cos|byc|moj|cie)$/.test(m)) return null; if (ja) { const n = F[0]; if (n !== ja && f === m && n.p >= 5 && n.p - ja.p >= 4) return wy(n); return ja.d && !duza ? wy(ja) : null; }
    if (F.length) return F[0].p >= (kr ? 5 : 2) && (F.length < 2 || F[0].p - F[1].p >= 2) && !(duza && F[0].p < 5) && !(f !== m && F[0].p < 3) ? wy(F[0]) : null;
    if (!duza && m[0] === 'i' && m.length > 3 && !czeste(m)) { const r = m.slice(1), R = this.formy(f.slice(1)).sort((a, b) => b.p - a.p); if (R.length && !R[0].d && R[0].p >= 6 && (R[0].w === r || R.length < 2 || R[0].p - R[1].p >= 2)) return 'i ' + R[0].w; }
    if (m.length < 5 || duza && !pocz || czeste(m)) return null;
    for (const p of ['nie', 'naj', 'prze', 'przy', 'poza', 'po', 'za', 'wy', 'do', 'na', 'od', 'ob', 'roz', 'super', 'współ', 'anty', 'pod', 'nad']) if (m.startsWith(p) && m.length - p.length > 3 && this.formy(Pisownia.fold(m.slice(p.length))).some(x => x.p >= 1)) return null;
    const K = new Map(), n = f.length, daj = (s, koszt, gdzie) => { if (gdzie === 0) koszt += 2; for (const x of this.formy(s)) { const o = x.p - koszt; if (x.p >= 3 && !(K.get(x.w)?.o >= o)) K.set(x.w, {...x, o}); } }, A = 'abcdefghijklmnoprstuwyz', kon = i => i >= n - 2;
    for (let i = 0; i < n - 1; i++) if (f[i] !== f[i + 1]) daj(f.slice(0, i) + f[i + 1] + f[i] + f.slice(i + 2), 0, i || undefined);
    for (let i = 0; i < n; i++) { const pod = f[i] === f[i + 1], orto = f.slice(i, i + 2) === 'ch' || f.slice(i, i + 2) === 'rz'; if (pod || !kon(i)) daj(f.slice(0, i) + f.slice(i + 1), pod || orto ? 0 : 1, pod || orto ? undefined : i); }
    for (let i = 0; i < n; i++) for (const c of A) if (c !== f[i]) { const orto = f[i] + c === 'uo' || f[i] + c === 'ou'; if (kon(i) && !(orto && i < n - 1)) continue; daj(f.slice(0, i) + c + f.slice(i + 1), orto ? .3 : Pisownia.OBOK[f[i]]?.includes(c) ? .7 : 2, orto ? undefined : i); }
    for (let i = 0; i < n - 1; i++) for (const c of A) { const orto = c === 'c' && f[i] === 'h' || c === 'r' && f[i] === 'z'; daj(f.slice(0, i) + c + f.slice(i), orto ? .3 : 1, orto ? undefined : i); }
    const L = [...K.values()].sort((a, b) => b.o - a.o); if (!L.length || L[0].o < (n < 6 ? 5 : 2.5) || L[1] && L[0].o - L[1].o < 1.5 || duza && L[0].p < 6) return null; return wy(L[0]);
  }
  /* „ze” zamiast „że”: rozstrzyga następne słowo. */
  zeCzyZe(nast) { const m = nast.toLowerCase(); return this.ze.has('-' + m) || !this.ze.has(m) && !/^[sśzźż]/.test(m); }
}
Pisownia.RAZEM = {wogole: 'w ogóle', wogóle: 'w ogóle', napewno: 'na pewno', conajmniej: 'co najmniej', narazie: 'na razie', poprostu: 'po prostu', wkoncu: 'w końcu', wkońcu: 'w końcu', naprzyklad: 'na przykład', naprzykład: 'na przykład', maja: 'mają', beda: 'będą', przedewszystkim: 'przede wszystkim', niewiem: 'nie wiem', niemoge: 'nie mogę', niemogę: 'nie mogę', niechce: 'nie chcę', niechcę: 'nie chcę', odrazu: 'od razu', zpowrotem: 'z powrotem', spowrotem: 'z powrotem', pozatym: 'poza tym', codzien: 'co dzień', naogol: 'na ogół', naogół: 'na ogół', zadużo: 'za dużo', zaduzo: 'za dużo', wsumie: 'w sumie', wkazdym: 'w każdym', niema: 'nie ma', wziąść: 'wziąć', wziasc: 'wziąć', jehowe: 'Jehowę'};
Pisownia.OBOK = {q: 'wa', w: 'qeas', e: 'wrds', r: 'etf', t: 'ryfg', y: 'tuhg', u: 'yijh', i: 'uokj', o: 'iplk', p: 'ol', a: 'qwsz', s: 'awedzx', d: 'serfcx', f: 'drtgvc', g: 'ftyhvb', h: 'gyujbn', j: 'huiknm', k: 'jiolm', l: 'kop', z: 'asx', x: 'zsdc', c: 'xdfv', v: 'cfgb', b: 'vghn', n: 'bhjm', m: 'njk'};
if (typeof module !== 'undefined') module.exports.Pisownia = Pisownia;
/* ---- podłączenie do pól, w których się pisze ---- */
if (typeof document !== 'undefined') {
  let ost = null, wczyt = null; const wl = () => { try { return localStorage.getItem('pisownia') !== '0'; } catch { return true; } };
  const pole = t => t?.id === 'tresc' || t?.id === 'tytul' || t?.tagName === 'TEXTAREA' && !t.readOnly && t.type !== 'search';
  window.pisowniaCzytaj = () => wczyt ||= fetch('pisownia.txt').then(r => r.ok ? r.text() : Promise.reject()).then(t => { const P = new Pisownia(t); try { P.nie = new Set(JSON.parse(localStorage.getItem('pisownia-nie') || '[]')); } catch {} silnik._pis = P; return P; }).catch(() => { wczyt = null; return null; });
  document.addEventListener('focusin', e => { if (e.target.id === 'szukaj' || pole(e.target) && wl()) pisowniaCzytaj(); });
  /* Słowo, którego ktoś sam używa w notatkach, zostaje. */
  const czeste = w => { let ile = 0; const n = normS(w), r = new RegExp('(^|[^a-z])' + n + '($|[^a-z])'); for (const x of silnik.n.values()) if (x.nc.includes(n) && r.test(x.nc) && ++ile > 2) return true; return false; };
  const slowo = (przed, znak) => {
    const P = silnik._pis, m = /(^|[^\p{L}\p{N}_@./#\\-])(\p{L}{2,24})$/u.exec(przed); if (!m) return null; const w = m[2], start = przed.length - w.length;
    if (w.length < 6 && typeof ksiega === 'function' && ksiega(w[0].toUpperCase() + w.slice(1)) && !/^(jesli|jezeli)$/.test(w)) return null;
    const ze = /(^|[\s,(„])([Zz]e) $/.exec(przed.slice(0, start)), nowe = P.popraw(w, czeste, /(^|[.!?…:]\s+|^\s*[-–•*]\s*)$/.test(przed.slice(0, start))); if (znak === '.' && w.length < 6 && nowe && Pisownia.fold(nowe) !== Pisownia.fold(w)) return null;
    if (ze && !P.nie.has('ze') && P.zeCzyZe(nowe || w)) return {start: start - 3, bylo: 'ze', stare: przed.slice(start - 3), nowe: (ze[2] === 'Ze' ? 'Że ' : 'że ') + (nowe || w), co: nowe ? [w, 'ze'] : ['ze']};
    return nowe ? {start, stare: w, nowe, co: [w]} : null;
  };
  /* Słowa wpisane wcześniej: tylko pewne poprawki, czyli brakujące polskie znaki i słowa sklejone. Słowo przy kursorze i wklejony werset zostają. */
  const poprawBlok = b => {
    const P = silnik._pis, g = b.querySelector('b'); if (g && b.textContent.trim().startsWith(g.textContent.trim()) && typeof wersetZ === 'function' && wersetZ(g.textContent.trim())) return [];
    const s = getSelection(), W = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), T = [], Z = []; while (W.nextNode()) if (!W.currentNode.parentElement.closest('a')) T.push(W.currentNode);
    for (const n of T) {
      const kur = s.rangeCount && s.anchorNode === n ? s.anchorOffset : -1; let prz = 0, nk = kur;
      for (const m of [...n.data.matchAll(/(?<![\p{L}\p{N}_@./#\\-])\p{L}{2,24}(?![\p{L}\p{N}_@/\\-]|\.\p{L})/gu)]) {
        const w = m[0], k = m.index + w.length; if (kur >= m.index && kur <= k) continue; const p = slowo(n.data.slice(0, k + prz), n.data[k + prz] || ' '); if (!p || !p.stare.endsWith(w)) continue;
        const nowe = p.nowe.slice(p.stare.length - w.length), sam = p.stare === w ? p.nowe : nowe; if (p.stare !== w || Pisownia.fold(sam) !== Pisownia.fold(w) && !Pisownia.RAZEM[w.toLowerCase()] && sam.replace(/ /g, '') !== w) continue;
        n.replaceData(m.index + prz, w.length, sam); const r = sam.length - w.length; if (kur > m.index) nk += r; Z.push([n, m.index + prz, m.index + prz + sam.length]); prz += r;
      }
      if (nk !== kur) { const r = document.createRange(); r.setStart(n, nk); r.collapse(true); s.removeAllRanges(); s.addRange(r); }
    }
    return Z;
  };
  window.poprawNotatke = async () => { const t = document.getElementById('tresc'), P = await pisowniaCzytaj(); if (!t || !P) return 0; const B = [...t.querySelectorAll('p,li,h2,h3')].filter(b => !b.querySelector('p,li')), Z = (B.length ? B : [t]).flatMap(poprawBlok); swiec(Z); return Z.length; };
  let tBlok = 0; const swiec = Z => { if (!Z.length || !window.Highlight || !CSS.highlights) return; CSS.highlights.set('poprawione', new Highlight(...Z.map(([n, a, b]) => { const r = document.createRange(); r.setStart(n, a); r.setEnd(n, b); return r; }))); clearTimeout(pokaz.t); pokaz.t = setTimeout(() => CSS.highlights.delete('poprawione'), 2500); };
  document.addEventListener('input', e => {
    clearTimeout(tBlok); if (e.target.id !== 'tresc' || !/^insert(Text|Paragraph|LineBreak)$/.test(e.inputType) || !wl()) return; const t = e.target;
    tBlok = setTimeout(() => { const s = getSelection(); if (!silnik?._pis || t !== document.getElementById('tresc') || !s.rangeCount || !s.isCollapsed || !t.contains(s.anchorNode)) return; const b = (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement).closest('p,li,h2,h3,blockquote,div'), Z = b ? poprawBlok(b) : []; if (Z.length) { swiec(Z); zmiana(); } }, 1900);
  });
  const pokaz = (n, a, b) => { if (!window.Highlight || !CSS.highlights) return; const r = document.createRange(); r.setStart(n, a); r.setEnd(n, b); CSS.highlights.set('poprawione', new Highlight(r)); clearTimeout(pokaz.t); pokaz.t = setTimeout(() => CSS.highlights.delete('poprawione'), 1800); };
  document.addEventListener('input', e => {
    ost = null; const t = e.target; if (silnik && !silnik._pis && pole(t) && wl()) pisowniaCzytaj(); if (!silnik?._pis || !pole(t) || e.isComposing || !wl()) return; const akapit = /^insert(Paragraph|LineBreak)$/.test(e.inputType), d = e.data || ''; if (!akapit && !(e.inputType === 'insertText' && /[\s.,;:!?)…]$/.test(d))) return;
    if (t.tagName === 'TEXTAREA') { const k = t.selectionStart, ile = 1, x = t.value.slice(0, k - ile), z = t.value[k - 1], p = slowo(x, z); if (!p) return; t.setRangeText(p.nowe, p.start, p.start + p.stare.length, 'preserve'); const k2 = k + p.nowe.length - p.stare.length; t.setSelectionRange(k2, k2); ost = {t, p, k: k2}; return; }
    const s = getSelection(); if (!s.isCollapsed || !s.anchorNode) return; let n = s.anchorNode, k = s.anchorOffset, z = d.at(-1), tu = true;
    if (akapit) { let b = n.nodeType === 1 ? n : n.parentElement; b = b.closest('p,li,h2,h3,blockquote,div'); const q = b && b !== t && b.previousElementSibling; if (!q) return; const W = document.createTreeWalker(q, NodeFilter.SHOW_TEXT); let o = null; while (W.nextNode()) o = W.currentNode; if (!o) return; n = o; k = o.length + 1; z = ' '; tu = false; }
    if (n.nodeType !== 3 || n.parentElement.closest('a')) return; const p = slowo(n.data.slice(0, k - 1), z); if (!p) return;
    n.replaceData(p.start, p.stare.length, p.nowe); const k2 = k + p.nowe.length - p.stare.length; if (tu) { const r = document.createRange(); r.setStart(n, k2); r.collapse(true); s.removeAllRanges(); s.addRange(r); ost = {t, p, n, k: k2}; } pokaz(n, p.start, p.start + p.nowe.length);
  }, true);
  document.addEventListener('beforeinput', e => {
    const o = ost; ost = null; if (!o || e.inputType !== 'deleteContentBackward' || e.target !== o.t && !o.t.contains(e.target)) return; const {p} = o, P = silnik._pis;
    if (o.n) { const s = getSelection(); if (s.anchorNode !== o.n || s.anchorOffset !== o.k || o.n.data.slice(p.start, p.start + p.nowe.length) !== p.nowe) return; e.preventDefault(); o.n.replaceData(p.start, p.nowe.length, p.stare); const r = document.createRange(); r.setStart(o.n, o.k - p.nowe.length + p.stare.length); r.collapse(true); s.removeAllRanges(); s.addRange(r); }
    else { if (o.t.selectionStart !== o.k || o.t.value.slice(p.start, p.start + p.nowe.length) !== p.nowe) return; e.preventDefault(); o.t.setRangeText(p.stare, p.start, p.start + p.nowe.length, 'preserve'); const k = o.k - p.nowe.length + p.stare.length; o.t.setSelectionRange(k, k); }
    for (const w of p.co) P.nie.add(w.toLowerCase()); try { localStorage.setItem('pisownia-nie', JSON.stringify([...P.nie].slice(-500))); } catch {} o.t.dispatchEvent(new Event('input', {bubbles: true})); dymek('Zostawiam, jak było. Tego słowa już nie poprawię.');
  }, true);
}
