'use strict';
/* Strony tematów: dzieli notatki na myśli, wykrywa powtórki po słowach, ocenia wartość i proponuje dział. */
const SEKCJE = ['Perły', 'Definicja', 'Co mówi Biblia', 'Przykłady', 'Doświadczenia', 'Próby', 'Inne myśli'];
const POSPOLITE = new Set('jest jego jemu jezeli jesli kiedy ktory ktora ktore ktorzy ktorych ktorym ktorej ktorego bedzie beda bylo byla byly bardzo tego temu tych tymi tylko takze takie taki taka rowniez przez przed poniewaz dlatego dlaczego oraz albo moze moga mozna mozemy mamy mial miala swoje swoja swoj swoich swojego naszego nasze nasza naszych nasz siebie sobie sposob wszystko wszyscy wszystkich innych inni inne inny czyli wiec wtedy teraz zawsze nigdy nawet jeszcze juz jako jaki jaka jakie jakis cos ktos czego czemu gdzie gdyby zeby aby chce chcemy trzeba powinnismy powinien robic zrobic kazdy kazda wiele duzo mysle jehowa jehowy jehowie jehowe'.split(' '));
const WZORY = {
  def: /\b(definicj|oznacza\b|to znaczy|czym jest|co to jest|slowo (hebr|grec)|hebrajsk|greck|pochodzi od|polega na|bywa tlumacz|doslownie)/,
  dos: /\b(doswiadczeni|pewien|pewna (siostr|kobiet|osob|dziewcz)|pewne malzen|opowiad|opowiedz|przezyci|wspomina|byl[ea]m\b|mial[ea]m\b|broadcast)/,
  prz: /\b(przyklad|ilustracj|wyobraz|porownan|porownaj|podobnie jak|tak jak|jak gdyby|niczym)/,
  pro: /\b(prob[ayei]\b|proby|wyproba|wyprob|trudnosc|trudne|przeszkod|pokus|walk[ai]|walcz|pych[aiyoe]|pyszn|zmaga|przesladow|cierpi)/
};
const LUDZIE = new RegExp('\\b(' + DRZEWO.find(p => p[0] === 'postacie')[2].flatMap(g => g[2].split(' ')).filter(s => s[0] === '!').map(s => s.replace(/^!=?/, '')).filter(s => s.length > 3).join('|') + ')');
const DAWNE = 2020;  // notatki sprzed tego roku trafiają niżej, do przejrzenia
const ileSlow = t => (t.match(/[\p{L}\p{N}]+/gu) || []).length;
const rdzenie = t => new Set(slowa(t).filter(w => w.length >= 4 && !POSPOLITE.has(w)).map(w => rdzen(w).slice(0, 6)));

Object.assign(Silnik.prototype, {
  /* Krótka notatka to jedna myśl; długa dzieli się na akapity po najwyżej ok. 70 słów. */
  mysliZ(tytul, tresc) {
    const T = (tytul || '').trim(), L = (tresc || '').split(/\r\n|\r|\n|\u2028/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean), W = []; if (!L.length) return [];
    let b = []; const kon = () => { if (b.length) W.push(b.reduce((a, l) => a + (/[.!?:;,…–-]$/.test(a) ? ' ' : '. ') + l)); b = []; }, razem = ileSlow(L.join(' '));
    for (const l of L) { if (razem > 70 && b.length && ileSlow(b.join(' ') + l) > 70) kon(); if (ileSlow(l) > 110) { kon(); for (const z of l.match(/[^.!?]+[.!?]*\s*/g) || [l]) { if (b.length && ileSlow(b.join(' ') + z) > 70) kon(); b.push(z.trim()); } kon(); } else b.push(l); } kon();
    if (T && (T.endsWith('?') || ileSlow(W[0]) < 10)) W[0] = T + (/[?!.:]$/.test(T) ? ' ' : ': ') + W[0]; return W;
  },
  mysliN(n) { return n.my ||= this.mysliZ(n.tytul, n.tresc).map(t => ({n, t, r: rdzenie(t)})); },
  indeksMysli() {
    if (this._mi) return this._mi; const I = this._mi = {p: new Map(), ile: 0}; for (const n of this.n.values()) this.doIndeksu(n); return I;
  },
  doIndeksu(n) { const I = this._mi; if (!I) return; for (const m of this.mysliN(n)) { I.ile++; for (const r of m.r) { const x = I.p.get(r); if (x) x.push(m); else I.p.set(r, [m]); } } },
  waga(r) { const I = this.indeksMysli(); return Math.log(1 + I.ile / (1 + (I.p.get(r)?.length || 0))); },
  /* Jaka część myśli a (ważona rzadkością słów) jest już w b. */
  podob(a, b) { let w = 0, s = 0, k = 0; for (const r of a) { const x = this.waga(r); s += x; if (b.has(r)) { w += x; k++; } } return a.size < 3 || k < Math.min(4, a.size) ? 0 : w / s; },
  znajdzMysl(t, bez, ile = 3, prog = .5) {
    const I = this.indeksMysli(), a = rdzenie(t), P = new Map(); if (a.size < 3) return [];
    for (const r of [...a].sort((x, y) => this.waga(y) - this.waga(x)).slice(0, 14)) for (const m of I.p.get(r) || []) if (m.n.guid !== bez && this.n.get(m.n.guid) === m.n) P.set(m, (P.get(m) || 0) + 1);
    return [...P].filter(x => x[1] >= Math.min(3, a.size)).map(([m]) => [m, this.podob(a, m.r)]).filter(x => x[1] >= prog).sort((x, y) => y[1] - x[1]).slice(0, ile).map(([m, s]) => ({guid: m.n.guid, tekst: m.t, zrodlo: m.n.zrodlo, tytul: m.n.tytul.trim(), ile: Math.round(s * 100), kiedy: m.n.utworzono}));
  },
  sekcjaDla(t, n) { const s = normS(t); return WZORY.def.test(s) ? 'Definicja' : WZORY.dos.test(s) ? 'Doświadczenia' : WZORY.prz.test(s) || LUDZIE.test(normS(t.replace(WERSET, ' '))) ? 'Przykłady' : WZORY.pro.test(s) ? 'Próby' : n?.ref?.lok?.BookNumber || wersety(t).length ? 'Co mówi Biblia' : 'Inne myśli'; },
  /* Punktuje to, co da się zmierzyć: długość, wersety, przykład, zastosowanie, ulubione i datę. */
  wartosc(t, n, gal, dl = 0) {
    const l = ileSlow(t), s = normS(t); let p = l < 8 ? -4 : l < 14 ? 0 : l <= 90 ? 2 : 1; const w = wersety(t).length; p += Math.min(2, w * .8);
    if (WZORY.prz.test(s) || WZORY.dos.test(s)) p += 1; if (WZORY.def.test(s)) p += 1; if (/\b(dlatego|dzieki temu|to uczy|uczy nas|wniosek|chce |moge |postar|pomaga)/.test(s)) p += .7; if (/\?$/.test(t.trim())) p -= 1;
    if (/^(\d+ \d|\d+ [\p{Lu}„])/u.test(t)) p -= 3; if (/^(piesn|referat|przemowienie|czytanie bibl)|\(\d+ min/.test(s)) p -= 4; if (/^[\p{Ll}]|^(A|Ale|Poza tym|Dlatego|Także|Ponadto|Oprócz tego) /u.test(t)) p -= 1.2; if (dl > 180) p -= 2;  // wklejone i wyrwane fragmenty
    if (gal && this.propozycje({ne: '', nt: '', nc: s, k: null}).includes(gal)) p += 1.5;
    if (n) { if (n.k === 'mwb') p -= 1; if (this.D.przypiete.has(n.guid) || /ulubion|perl/.test(n.ne)) p += 3; const r = +String(n.utworzono).slice(0, 4); if (r && r < DAWNE) p -= 3; else if (r) p += Math.min(1, (r - DAWNE) / 6); } else p += 1; return p;
  },
  stronaT(gal) { const g = this.D.temat.get(gal); return g && this.n.has(g) ? g : null; },
  /* src: {gal} cała gałąź, {guid} jedna notatka, {tekst} świeżo wpisana myśl. */
  zbierz({gal, guid: jedna, tekst}) {
    this.drzewo(); let N; const wybrany = gal;
    if (tekst !== undefined) { const p = {tytul: '', tresc: tekst, ne: '', nt: '', nc: normS(tekst), k: null, tagi: new Set()}; gal ||= this.propozycje(p)[0]; N = [[null, this.mysliZ('', tekst)]]; }
    else if (jedna) { const n = this.n.get(jedna); if (!n) throw Error('Nie ma takiej notatki.'); gal ||= this.galazN(n).id; N = [[n, this.mysliN(n).map(m => m.t)]]; }
    else { const st = this.stronaT(gal); N = [...this.n.values()].filter(n => n.guid !== st && this.galazN(n).id === gal).map(n => [n, this.mysliN(n).map(m => m.t)]); }
    // Pojedyncza myśl: szukaj jej na wszystkich stronach tematów, nie tylko w zgadniętym.
    const malo = !!jedna || tekst !== undefined, naStr = new Map(); if (malo) { const T = new Map([...this.D.temat].map(([a, b]) => [b, a])); for (const t of N[0][1]) { const x = this.znajdzMysl(t, jedna, 8, .75).find(x => T.has(x.guid)); if (x) naStr.set(t, {tekst: x.tekst, gal: T.get(x.guid)}); } const p = [...naStr.values()][0]; if (p && !wybrany) gal = p.gal; }
    const st = gal && this.stronaT(gal), mam = []; if (st && st !== jedna) for (const l of this.n.get(st).tresc.split('\n')) { const t = l.replace(/^[•☐☑\s]+/, '').trim(); if (t && !SEKCJE.includes(t)) mam.push({t, r: rdzenie(t)}); }
    const K = N.flatMap(([n, W]) => W.map(t => ({n, t, r: rdzenie(t), p: this.wartosc(t, n, gal, n ? n.dl ??= ileSlow(n.tresc) : 0)}))).sort((a, b) => b.p - a.p), wy = [], wziete = [];
    for (const k of K) {
      let naj = 0, z = null, naStronie = false; for (const [A, s] of [[mam, true], [wziete, false]]) for (const m of A) { const x = k.r.size < 3 ? +(normS(k.t) === normS(m.t)) : this.podob(k.r, m.r); if (x > naj) { naj = x; z = m; naStronie = s; } }
      const inna = naStr.get(k.t); if (inna && naj < .75) { naj = 1; naStronie = true; const a = [...k.r], L = this.n.get(this.stronaT(inna.gal)).tresc.split('\n').map(l => ({t: l.replace(/^[•\s]+/, ''), r: rdzenie(l)})); z = L.sort((x, y) => a.filter(r => y.r.has(r)).length - a.filter(r => x.r.has(r)).length)[0]; }
      const stan = naj >= .75 ? 'jest' : k.p < 0 && !malo ? 'slabe' : 'nowe'; if (stan !== 'jest') wziete.push(k);
      wy.push({guid: k.n?.guid ?? null, tekst: k.t, zrodlo: k.n?.zrodlo || '', rok: k.n ? String(k.n.utworzono).slice(0, 4) : '', stan, naj: naj >= .42 ? z.t : '', naStronie, sekcja: this.sekcjaDla(k.t, k.n), p: k.p});
    }
    let i = 0; const zN = new Map(); for (const w of wy) if (w.stan === 'nowe') { if (malo) w.stan = 'perla'; else if (i < 12 && w.p >= 2.5 && !w.naj && (zN.get(w.guid) || 0) < 2) { w.stan = 'perla'; zN.set(w.guid, (zN.get(w.guid) || 0) + 1); i++; } }
    return {gal: gal ? this.opisG(gal) : null, strona: st || null, notatek: N.length, mysli: wy};
  },
  temat_dopisz(d) {
    let g = this.stronaT(d.gal); this.drzewo(); const op = this._gal.get(d.gal); if (!op) throw Error('Wybierz temat.'); const t = teraz();
    if (!g) { g = guid(); this.wstaw(g, op.nazwa, d.tresc, t, t, null, new Set()); this.dziennik(g, {}); this.tag(g, 'Tematy', true); this.ust('temat', d.gal, g); this.ust('galaz', g, d.gal); this.ust('bogata', g, {html: d.html, tekst: d.tresc}); }
    else this.rob('zapisz', {guid: g, tytul: this.n.get(g).tytul, tresc: d.tresc, html: d.html});
    return {guid: g};
  }
});
if (typeof module !== 'undefined') Object.assign(module.exports, {SEKCJE});
