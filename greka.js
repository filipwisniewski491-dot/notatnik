'use strict';
/* Porównanie źródeł przy wersecie: tekst grecki słowo po słowie, słowniki, encyklopedie i komentarze. Dane są w greka.json, bez niczego z notatek. */
const Greka = {
  async wez() { return this.d ||= await fetch('greka.json').then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => null); },
  /* Kod formy na zwykłe słowa, na przykład V-PAI-3S. */
  forma(k) {
    const [r, a = '', b = ''] = k.split('-'), P = {N: 'mianownik', G: 'dopełniacz', D: 'celownik', A: 'biernik', V: 'wołacz'}, L = {S: 'liczba pojedyncza', P: 'liczba mnoga'}, R = {M: 'rodzaj męski', F: 'rodzaj żeński', N: 'rodzaj nijaki'}, pr = s => [P[s[0]], L[s[1]], R[s[2]]];
    const st = {N: 'rzeczownik', A: 'przymiotnik', T: 'rodzajnik', V: 'czasownik', P: 'zaimek', D: 'zaimek wskazujący', R: 'zaimek względny', I: 'zaimek pytający', F: 'zaimek zwrotny', ADV: 'przysłówek', CONJ: 'spójnik', PREP: 'przyimek', PRT: 'partykuła'}[r] || '';
    if (r === 'N' && (a === 'PRI' || a === 'OI')) return a === 'PRI' ? 'imię lub nazwa własna' : 'litera albo liczba'; if (/^(ADV|CONJ|PREP|PRT)$/.test(r)) return st;
    if (r !== 'V') return [st, .../^\d/.test(a) ? [a[0] + '. osoba', a.length > 2 ? P[a[1]] : '', L[a.at(-1)]] : pr(a), b === 'C' ? 'stopień wyższy' : b === 'S' ? 'stopień najwyższy' : ''].filter(Boolean).join(', ');
    const f = a.replace(/^2/, ''), C = {P: 'czas teraźniejszy', I: 'imperfekt (czynność trwająca w przeszłości)', F: 'czas przyszły', A: 'aoryst (czynność ujęta jako całość)', R: 'perfekt (skutek trwa)', L: 'zaprzeszły'}, S = {A: 'strona czynna', M: 'strona medialna', P: 'strona bierna', D: 'forma medialna o znaczeniu czynnym', O: 'forma bierna o znaczeniu czynnym', N: 'forma medialna o znaczeniu czynnym', E: 'strona medialna lub bierna'}, T = {I: 'tryb oznajmujący', S: 'tryb przypuszczający', O: 'tryb życzący', M: 'tryb rozkazujący', N: 'bezokolicznik', P: 'imiesłów'};
    return [st, C[f[0]], S[f[1]], T[f[2]], .../^\d/.test(b) ? [b[0] + '. osoba', L[b[1]]] : b.length === 3 ? pr(b) : []].filter(Boolean).join(', ');
  },
  krotko(s, g) { return /^ἰδο[ύὺ]/u.test(g) ? 'oto' : s === 3588 ? 'ten' : this.d.S[s][2].split(/[,;(]/)[0].trim(); },
  karta(q) {
    return `<article class="zrk"><h4>${esc(q.n)}</h4><small>${esc(q.r)}${q.t === 'pub' ? '' : ' · hasło „' + esc(q.h) + '”' + (q.m ? ', ' + esc(q.m) : '')}</small>${q.t === 'pub' ? `<p>${esc(q.o)}</p>` : `<p class="zrp">„${esc(q.p)}”</p>${q.q ? `<p class="zro" lang="en">“${esc(q.q)}”</p>` : ''}${q.u ? `<p class="zru">${esc(q.u)}</p>` : ''}`}${q.l ? `<a class="zw" href="${esc(q.l)}" target="_blank" rel="noopener noreferrer">${q.t === 'pub' ? 'Przeczytaj komentarz' : 'Pokaż źródło'}</a>` : ''}</article>`;
  },
  html(w) {
    if (!this.d) return ''; const L = w.W.map(x => [x, this.d.W[`${w.b}:${w.c}:${x}`]]).filter(x => x[1]); if (!L.length) return ''; const K = L.map(([x]) => `${w.b}:${w.c}:${x}`), Q = this.d.Q.filter(q => q.v.some(v => K.includes(v)));
    const cz = (t, n, o) => { const X = Q.filter(q => q.t === t); return X.length ? `<h3 id="gr-${t}">${n}</h3>${o ? `<p class="male">${o}</p>` : ''}${X.map(q => this.karta(q)).join('')}` : ''; };
    const S = [['pub', 'Nasze publikacje'], ['sw', 'Niezależne'], ['ko', 'Religijne']].filter(([t]) => Q.some(q => q.t === t));
    return `<div class="grk">${S.length ? `<div class="mo2 tem" role="group" aria-label="Źródła">${S.map(([t, n]) => `<button class="prop" data-grj="${t}">${n} ${Q.filter(q => q.t === t).length}</button>`).join('')}</div>` : ''}<h3>Tekst grecki</h3><p class="male">Westcott i Hort. Dotknij słowa.</p>${L.map(([x, T]) => `<div class="grs">${L.length > 1 ? `<sup>${x}</sup>` : ''}${T.map((s, i) => `<button data-gr="${w.b}:${w.c}:${x}:${i}"${Q.some(q => q.s.includes(s[2])) ? ' class="maz"' : ''}><b lang="grc">${esc(s[0])}</b><i>${esc(s[1])}</i><span>${esc(this.krotko(s[2], s[0]))}</span></button>`).join('')}</div>`).join('')}<div id="gr-k" aria-live="polite"></div>
      ${cz('pub', 'Nasze publikacje')}${cz('sw', 'Źródła niezależne', 'Słowniki i encyklopedie, których nie wydała żadna religia. Pokazuję też miejsca, które się z nami nie zgadzają.')}${cz('ko', 'Źródła religijne', 'Pisali je autorzy związani z Kościołami lub judaizmem. Przydatne, gdy rozmówca sam się na nie powołuje. Cytat nie znaczy, że autorzy zgadzają się z nami.')}</div>`;
  },
  slowo(k) {
    const [b, c, w, i] = k.split(':').map(Number), s = this.d.W[`${b}:${c}:${w}`][i], [lem, wym, zn] = this.d.S[s[2]], M = Object.entries(this.d.W).filter(([, T]) => T.some(x => x[2] === s[2])).map(x => x[0]), ile = Object.values(this.d.W).flat().filter(x => x[2] === s[2]).length;
    const ab = this.d.Q.find(q => q.n.startsWith('Abramo') && q.s.includes(s[2]) && !(s[2] === 5547)), pub = [...new Set(this.d.Q.filter(q => q.t === 'pub' && q.s.includes(s[2]) && q.v[0] !== `${b}:${c}:${w}`))], nw = norm(wym).replace(/[^a-z]/g, ''), sk = nw.length > 3 ? skD().filter(x => x.r === 'Słowo' && norm(x.t).split(/[^\p{L}]+/u).includes(nw)) : [], inne = M.filter(x => x !== `${b}:${c}:${w}`);
    return `<article class="zrk grw"><h4><span lang="grc">${esc(lem)}</span> <em>${esc(wym)}</em></h4><p class="zrp">${esc(zn)}</p><small>W tym wersecie: <span lang="grc">${esc(s[0])}</span>, ${esc(this.forma(s[3]))}</small>${ab ? `<h5>Słownik grecko-polski Abramowiczówny</h5><p>${esc(ab.p)} <small>(${esc(ab.m)})</small></p>` : ''}${pub.length ? `<h5>Z naszych publikacji</h5>${pub.slice(0, 3).map(q => `<p>${esc(q.o)} <a href="${esc(q.l)}" target="_blank" rel="noopener noreferrer">Mateusza ${esc(q.h)}</a></p>`).join('')}` : ''}${sk.map(x => `<button class="zw szer" data-grsk="${esc(x.id)}">${esc(x.t)} ›</button>`).join('')}
      <h5>${inne.length ? `To samo słowo w Mateusza 1–3 (${ile})` : 'W Mateusza 1–3 to słowo jest tylko tutaj'}</h5>${inne.length ? `<div class="mo2 tem">${inne.slice(0, 40).map(x => { const [, c, w] = x.split(':'); return `<button class="prop" data-grw="${x}">${c}:${w}</button>`; }).join('')}</div>` : ''}<p class="male">Krótkie polskie znaczenie nie pochodzi z publikacji.</p></article>`;
  },
  /* Zwraca prawdę, gdy dotknięto czegoś z porównania. */
  klik(b) {
    const x = b.dataset; if (x.gr) { const o = b.classList.contains('on'); for (const e of document.querySelectorAll('.grs .on')) e.classList.remove('on'); $('#gr-k')?.remove(); if (o) return true; b.classList.add('on'); const d = document.createElement('div'); d.id = 'gr-k'; d.innerHTML = this.slowo(x.gr); b.closest('.grs').after(d); d.scrollIntoView({block: 'nearest', behavior: 'smooth'}); return true; }
    if (x.grj) { $('#gr-' + x.grj).scrollIntoView({behavior: 'smooth'}); return true; }
    if (x.grw) { const [k, c, w] = x.grw.split(':').map(Number); pokazWerset(wersetSt([`Mateusza ${c}:${w}`, k, c, [w]])); return true; }
    if (x.grsk) { skarbOkno(x.grsk); return true; } return false;
  }
};
