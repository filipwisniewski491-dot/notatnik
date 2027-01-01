'use strict';
/* Biblia z greką: po lewej tekst, po prawej (na telefonie u dołu) greka i znaczenia wybranego słowa albo wyrażenia.
   Dane każdej księgi są w osobnym pliku. Tekstu przekładu tam nie ma, są tylko numery słów. Sam tekst pochodzi z pamięci urządzenia. */
const Greka = {
  k: 40, kd: 0, d: null,
  /* Księgi: ile rozdziałów jest gotowych (albo lista ich numerów) i znak wydania danych. */
  ks: {40: [28, '56dc3935'], 41: [16, 'cd9a42c5'], 42: [24, 'b3d5ea74'], 43: [21, 'a179e439'], 44: [28, 'ecc68e55'], 45: [16, '4cc8204d'], 46: [16, 'c9a92702'], 47: [13, '7836b932'], 48: [6, '3d3af039'], 49: [6, '02e78c32'], 50: [4, '64dd151f'], 51: [4, 'ac201ec3'], 52: [5, '67e3abbd'], 53: [3, '1d474cde'], 54: [6, 'bbfba008'], 55: [4, '9c49f44e'], 56: [3, '29904ab8'], 57: [1, 'd050365d'], 58: [13, 'e3b18a3d'], 59: [5, '682d9331'], 60: [5, 'c6ef40be'], 61: [3, 'f4dabd4d'], 62: [5, 'ae8a92cd'], 63: [1, '35b9686c'], 64: [1, '903c49b6'], 65: [1, '806d5eed'], 66: [22, 'a7ab8e66']},
  plik(b) { return `greka${b === 40 ? '' : b}.json?w=${this.ks[b][1]}`; },
  async wez(b = this.k) { if (this.kd !== b || !this.d) { this.kd = b; const d = await fetch(this.plik(b)).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => null); if (this.kd === b) this.d = d; } return this.d; },
  /* Po starcie programu dane wszystkich ksiąg trafiają do pamięci urządzenia, żeby działały też bez internetu. */
  async pobierz() { if (!navigator.serviceWorker?.controller) return; try { const c = await caches.open('greka'); for (const b in this.ks) if (!await c.match(this.plik(+b))) await fetch(this.plik(+b)); } catch {} },
  naz(b = this.k) { return KSIEGI[b - 1]; },
  /* Kod formy na zwykłe słowa, na przykład V-PAI-3S. */
  forma(k) {
    const [r, a = '', b = ''] = k.split('-'), P = {N: 'mianownik', G: 'dopełniacz', D: 'celownik', A: 'biernik', V: 'wołacz'}, L = {S: 'liczba pojedyncza', P: 'liczba mnoga'}, R = {M: 'rodzaj męski', F: 'rodzaj żeński', N: 'rodzaj nijaki'}, pr = s => [P[s[0]], L[s[1]], R[s[2]]];
    const st = {N: 'rzeczownik', A: 'przymiotnik', T: 'rodzajnik', V: 'czasownik', P: 'zaimek', D: 'zaimek wskazujący', R: 'zaimek względny', I: 'zaimek pytający', F: 'zaimek zwrotny', ADV: 'przysłówek', HEB: 'słowo hebrajskie zapisane po grecku', ARAM: 'słowo aramejskie zapisane po grecku', COND: 'spójnik', INJ: 'wykrzyknik', CONJ: 'spójnik', PREP: 'przyimek', PRT: 'partykuła'}[r] || '';
    if (r === 'N' && (a === 'PRI' || a === 'OI')) return a === 'PRI' ? 'imię lub nazwa własna' : 'litera albo liczba'; if (/^(ADV|CONJ|PREP|PRT|HEB|ARAM|COND|INJ)$/.test(r)) return st;
    if (r !== 'V') return [st, .../^\d/.test(a) ? [a[0] + '. osoba', a.length > 2 ? P[a[1]] : '', L[a.at(-1)]] : pr(a), b === 'C' ? 'stopień wyższy' : b === 'S' ? 'stopień najwyższy' : ''].filter(Boolean).join(', ');
    const f = a.replace(/^2/, ''), C = {P: 'czas teraźniejszy', I: 'imperfekt (czynność trwająca w przeszłości)', F: 'czas przyszły', A: 'aoryst (czynność ujęta jako całość)', R: 'perfekt (skutek trwa)', L: 'zaprzeszły'}, S = {A: 'strona czynna', M: 'strona medialna', P: 'strona bierna', D: 'forma medialna o znaczeniu czynnym', O: 'forma bierna o znaczeniu czynnym', N: 'forma medialna o znaczeniu czynnym', E: 'strona medialna lub bierna'}, T = {I: 'tryb oznajmujący', S: 'tryb przypuszczający', O: 'tryb życzący', M: 'tryb rozkazujący', N: 'bezokolicznik', P: 'imiesłów'};
    return [st, C[f[0]], S[f[1]], T[f[2]], .../^\d/.test(b) ? [b[0] + '. osoba', L[b[1]]] : b.length === 3 ? pr(b) : []].filter(Boolean).join(', ');
  },
  tutaj(s, g, k) { return this.d.T[`${k}:${s}:${g}`] || this.d.T[`${k}:${s}`]; },
  krotko(s, g, k) { const T = this.tutaj(s, g, k); return T ? T[0] : /^ἰδο[ύὺ]/u.test(g) ? 'oto' : s === 3588 ? 'ten' : this.d.S[s][2]; },
  roz(b) { const r = this.ks[b]?.[0] || []; return Array.isArray(r) ? r : Array.from({length: r}, (_, i) => i + 1); },
  /* Gotowe rozdziały słowami, na przykład „1–3, 5”. */
  gotowe(b) { const R = this.roz(b), o = []; R.forEach((r, i) => { if (i && r === R[i - 1] + 1) o.at(-1)[1] = r; else o.push([r, r]); }); return o.map(([p, q]) => p === q ? p : p + '–' + q).join(', '); },
  jest(b, c, w) { return this.roz(b).includes(+c) && (!w || w >= 1); },
  slowa: /[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu,
  /* Połączenie słów polskich z greckimi. Gdy na urządzeniu jest inne wydanie tekstu, liczba kontrolna się nie zgadza i zostaje sam werset. */
  lacz(c, w, t) { const L = this.d.L[`${this.k}:${c}:${w}`], m = t.trim().match(this.slowa) || []; let s = 7; for (const z of m.join(' ')) s = (s * 31 + z.codePointAt(0)) % 99991; return L && L[0] === m.length && L[1] === s ? L[2] : null; },
  zrodlo(q) { return `<details class="gzr"><summary><small>${esc(q.n)}</small><b>${esc(q.p)}</b></summary>${q.q ? `<p class="zro" lang="en">“${esc(q.q)}”</p>` : ''}${q.u ? `<p>${esc(q.u)}</p>` : ''}${q.i ? `<p class="male">Inne znaczenia w tym haśle: ${esc(q.i)}.</p>` : ''}<p class="male">${esc([q.r, q.h && 'hasło ' + q.h, q.m].filter(Boolean).join(', '))}${q.l ? ` · <a href="${esc(q.l)}" target="_blank" rel="noopener noreferrer">Pokaż źródło</a>` : ''}</p></details>`; },
  /* Słowa przekładu, których nie ma w tekście Westcotta i Horta, a mają je inne rękopisy. */
  brakuje(w, t) { const n = s => s.toLowerCase().match(this.slowa) || [], x = n(t), b = (this.d.B?.[`${this.k}:${this.st.c}:${w}`] || []).find(([p]) => n(p).some(z => x.includes(z))); return b ? `<p>${esc(b[1])}</p>` : ''; },
  /* Jedno greckie słowo: znaczenie, nasze publikacje, słowniki. */
  slowo(k, i) {
    const s = this.d.W[k][i], LP = this.para(k, i), [lem, wym, zn] = this.d.S[s[2]], Q = this.d.Q.filter(q => q.s.includes(s[2])), tu = q => q.v.includes(k), uw = this.uwagi(k, LP), nw = norm(wym).replace(/[^a-z]/g, ''), sk = nw.length > 3 ? skD().filter(x => x.r === 'Słowo' && norm(x.t).split(/[^\p{L}]+/u).includes(nw)) : [], M = Object.entries(this.d.W).filter(([x, T]) => x !== k && T.some(y => y[2] === s[2])).map(x => x[0]);
    const roz = k.replace(/\d+$/, ''), wol = q => tu(q) || q.a === 1 || q.a === 2 && q.v.some(v => v.startsWith(roz)); /* uwaga z innego wersetu tylko wtedy, gdy mówi o samym słowie */
    const pub = [...Q, ...LP[1] ? this.d.Q.filter(q => q.s.includes(LP[1]) && tu(q)) : []].filter(q => q.t === 'pub' && wol(q)).sort((a, b) => tu(b) - tu(a)), G = new Map(); for (const q of Q.filter(q => q.t !== 'pub' && (!q.x || tu(q)))) { const kl = q.n + q.h; if (!G.has(kl) || tu(q) && !tu(G.get(kl))) G.set(kl, q); } const cz = (t, n) => { const X = [...G.values()].filter(q => q.t === t); return X.length ? `<h3>${n}</h3>${X.map(q => this.zrodlo(q)).join('')}` : ''; };
    return `<p class="ggr"><span lang="grc">${esc(s[0])}</span> <em>${esc(s[1])}</em></p><p class="gzn">${esc(this.krotko(s[2], s[0], k))}</p>${this.tutaj(s[2], s[0], k) ? `<p>${esc(this.tutaj(s[2], s[0], k)[1])}</p>` : ''}<p class="male">${lem === s[0] ? '' : `Forma podstawowa: <span lang="grc">${esc(lem)}</span> (${esc(wym)}). `}${esc(zDuzej(this.forma(s[3])))}.</p>
      ${pub.length || uw ? `<h3>Nasze publikacje</h3>${pub.map(q => this.publ(q)).join('')}${uw}` : ''}${sk.map(x => `<button class="zw szer" data-grsk="${esc(x.id)}">${esc(x.t)} ›</button>`).join('')}${this.inne(k, LP)}${this.wyrazenia(k, [i])}
      ${cz('sw', 'Słowniki niezależne')}${this.gramatyka(k, s)}${this.wydania(k, s[2])}${cz('he', 'Hebrajskie tło').replace('</h3>', '</h3><p class="male">Tekst tej księgi jest grecki. Hebrajskie słowo pokazuje, skąd pochodzi imię lub zwrot.</p>')}${cz('ko', 'Źródła religijne')}${cz('po', 'Skąd pochodzi to słowo').replace('</h3>', '</h3><p class="male">To historia słowa. O znaczeniu w wersecie decyduje kontekst.</p>')}${M.length ? `<h3>To samo słowo</h3><div class="mo2 tem">${M.slice(0, 40).map(x => `<button class="prop" data-grw="${x.slice(3)}">${x.slice(3)}</button>`).join('')}</div>` : ''}${G.size ? '' : `<p class="male">${/^\p{Lu}/u.test(lem) ? 'To nazwa własna. Nie znalazłem jej w żadnym z używanych tu słowników.' : 'Krótkie polskie znaczenie nie pochodzi z publikacji. Tego słowa nie sprawdzałem jeszcze w słownikach.'}</p>`}`;
  },
  /* Wyrażenia, których sens nie jest zwykłą sumą słów, na przykład „mieć w łonie”, czyli być w ciąży. */
  wyrazenia(k, I) {
    const W = this.d.W[k], gdzie = e => { let naj = null; W.forEach((x, i) => { if (x[2] !== e.s[0]) return; const M = [i]; for (const n of e.s.slice(1)) { const j = W.findIndex((y, a) => a > M.at(-1) && y[2] === n); if (j < 0) return; M.push(j); } if (!naj || M.at(-1) - M[0] < naj.at(-1) - naj[0]) naj = M; }); return naj; };
    return this.d.E.filter(e => e.v.includes(k)).map(e => [e, gdzie(e)]).filter(([, M]) => M && I.some(i => M.includes(i))).map(([e, M]) => `<h3>Całe wyrażenie</h3><p class="gli" lang="grc">${M.map((i, a) => (a && i > M[a - 1] + 1 ? '… ' : '') + esc(W[i][0].replace(/[.,;··]+$/, ''))).join(' ')}</p><p class="gwy"><b>${esc(e.p)}</b></p><p>${esc(e.u)}</p>${e.q.map(q => this.zrodlo(q)).join('')}`).join('');
  },
  /* Krótkie zestawienie: dlaczego w tym wersecie pasuje takie znaczenie. */
  /* W Mateusza 21:29 i 30 wydanie Westcotta i Horta ma odpowiedzi synów w odwrotnej kolejności niż przekład. */
  zamiana(w) {
    const S = this.st, z = this.k === 40 && S.c === 21 && {29: [4, 30, 611], 30: [9, 29, 5615]}[w]; if (!z || !S.X || S.X[0] - this.P.findIndex(p => p.w === w) < z[0]) return '';
    const k = `40:21:${w}`; return `<p>W tym greckim wydaniu odpowiedzi synów są w odwrotnej kolejności. Grecki odpowiednik tych słów jest w wersecie ${z[1]}.</p><p><button class="prop" data-gv="${z[1]}">Pokaż werset ${z[1]}</button></p>` + this.czemu(k, [z[2]]) + this.wydania(k, [z[2]]);
  },
/* Nasze publikacje zawsze stoją na początku, a przy każdym zdaniu jest miejsce, z którego pochodzi. */
  gdzie(n, l) { return `<p class="male ggd">Gdzie: ${l ? `<a href="${esc(l)}" target="_blank" rel="noopener noreferrer">${esc(n)}</a>` : esc(n)}</p>`; },
  /* „Syn Człowieczy” i „duch święty” to jedno określenie: wyjaśnienie stoi przy pierwszym słowie, a ma być widoczne po dotknięciu obu. */
  para(k, i) { const T = this.d.W[k], s = T[i][2], b = {444: 5207, 40: 4151}[s]; return b && T.some((x, j) => x[2] === b && Math.abs(j - i) < 4) ? [s, b] : [s]; },
  karty(k, L) { return this.d.C.filter(c => c[0] === k && L.includes(c[1])); },
  uwagi(k, L) { return this.karty(k, L).flatMap(c => c[4]).map(([t, n, l]) => `<div class="gpu"><p>${esc(t)}</p>${this.gdzie(n.startsWith('Biblia') ? n : `Biblia do studium, uwaga do ${this.naz(+k.split(':')[0])} ${k.slice(3)}`, l)}</div>`).join(''); },
  inne(k, L) { const C = this.karty(k, L).filter(c => c[3].length); return C.length ? '<h3>Wyjaśnienie z innych źródeł</h3>' + C.map(c => `<p class="gwy"><b>${esc(c[2])}</b></p><div class="gpu gin">${c[3].map(([n, t, g, E = []]) => `<p>${n ? `<b>${esc(n)}.</b> ` : ''}${esc(t)}</p>${g ? this.gdzie(g) : ''}${E.map(e => this.gdzie(...e)).join('')}`).join('')}<p class="male">Zdania bez podanego miejsca to kontekst z samej Biblii i zestawienie tych źródeł, a nie treść z publikacji.</p></div>`).join('') : ''; },
  publ(q) { return `<div class="gpu"><p>${esc(q.o)}</p>${this.gdzie(/^\d+:/.test(q.h) ? `Biblia do studium, uwaga do ${this.naz()} ${q.h}` : q.h, q.l)}</div>`; },
  czemu(k, L) { const u = this.d.Q.filter(q => q.t === 'pub' && q.v.includes(k) && q.s.some(s => L.includes(s))).map(q => this.publ(q)).join('') + this.uwagi(k, L); return (u ? '<h3>Nasze publikacje</h3>' + u : '') + this.inne(k, L); },
  gramatyka(k, s) {
    const G = 'Cambridge Grammar of Classical Greek, świecka, 2019', N = this.d.N.filter(n => n[0].includes(k) && n[1] === s[2] && !(n[1] === 846 && s[3][2] !== 'N') && !(n[1] === 3588 && s[3][2] !== 'N') && !(k === '40:1:16' && n[1] === 1080 && s[3][3] !== 'P') && !(k === '40:3:15' && s[3].at(-4) !== 'M' && !/M-/.test(s[3]))), F = this.d.F.find(f => new RegExp(f[0]).test(s[3]));
    return N.length || F ? `<h3>Gramatyka</h3>${N.map(n => `<div class="gpu"><p><b>${esc(n[2])}</b><br>${esc(n[3])}</p><p class="male">${G}, ${esc(n[4])}</p></div>`).join('')}${F ? `<details class="gzr"><summary><small>Co mówi sama forma</small><b>${esc(F[1])}</b></summary><p>${esc(F[2])}</p><p class="male">${G}, ${esc(F[3])}. Gramatyka opisuje grekę klasyczną, trochę starszą niż biblijna.</p></details>` : ''}` : '';
  },
  /* Gdzie rękopisy i wydania różnią się między sobą. Stron książki w programie nie ma, są tylko w pamięci urządzenia. */
  wydania(k, n) {
    const R = this.d.R.filter(r => r[0].includes(k) && (n === undefined || [n].flat().includes(r[1]))); if (!R.length) return ''; const st = [...new Set(R.flatMap(r => { const [a, b = a] = r[2].split('–').map(Number); return Array.from({length: b - a + 1}, (_, i) => a + i); }))], sa = st.filter(x => this.sna?.has(x));
    return `<h3>Rękopisy i wydania</h3>${R.map(r => `<div class="gpu"><p><b>${esc(r[3])}</b><br>${esc(r[4])}</p><p class="male">Nestle-Aland, wydanie 28., 2012, s. ${esc(r[2])}</p></div>`).join('')}${sa.map(x => `<button class="prop" data-gna="${x}">Pokaż stronę ${x}</button>`).join(' ')}`;
  },
  async strona(n) { const u = await Biblia.czytaj('na:' + n); if (!u) return; const a = await new Promise((ok, zle) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => zle(r.error); r.readAsDataURL(new Blob([u], {type: 'image/jpeg'})); }); okno(`<h2>Nestle-Aland, strona ${n}</h2><img class="gns" src="${a}" alt="Strona ${n} z wydania Nestle-Aland">`); },
  ile(k, i) { const s = this.d.W[k][i][2]; return new Set(this.d.Q.filter(q => q.t !== 'pub' && q.s.includes(s) && (!q.x || q.v.includes(k))).map(q => q.n)).size; },
  /* Przy wyrażeniu od razu widać, co o każdym słowie mówi każdy słownik. */
  porownaj(L) { return L.map(p => { const s = this.d.W[p[0]][p[1]][2], G = new Map(); for (const q of this.d.Q) if ((q.t === 'sw' || q.t === 'he' && q.v.includes(p[0])) && q.s.includes(s) && (!G.has(q.n) || q.v.includes(p[0]) && !G.get(q.n).v.includes(p[0]))) G.set(q.n, q); return this.wiersze([p]) + `<div class="gpo">${[...G.values()].map(q => this.zrodlo(q)).join('')}</div>`; }).join(''); },
  wiersze(L) { return `<div class="gwi">${L.map(([k, i]) => { const s = this.d.W[k][i]; return `<button data-gr="${k}:${i}"><b lang="grc">${esc(s[0])}</b><i>${esc(s[1])}</i><span>${esc(this.krotko(s[2], s[0], k))}${this.ile(k, i) ? `<small>${odm(this.ile(k, i), 'źródło', 'źródła', 'źródeł')} ›</small>` : ''}</span></button>`; }).join('')}</div>`; },
  /* Źródła, które mówią o wersecie, a nie o jednym słowie. */
  oWersecie(k) { const Q = this.d.Q.filter(q => !q.s.length && q.v.includes(k)); return Q.length ? `<h3>O tym wersecie</h3>${Q.map(q => this.zrodlo(q)).join('')}` : ''; },
  /* Ekran */
  st: {c: 1, a: null, z: null, w: null, g: null, zak: false},
  async otworz(c = 1, w = 0, b = 40) { bib = {k: b, r: c, gr: 1}; await this.ekran(c); if (w) this.werset(w, true); },
  /* Pierwszy ekran: gotowe księgi i ich rozdziały. */
  async spis() {
    const y = bib.y; bib.y = 0; await ekran('biblia', `<div class="por bib gsp"><h1>Tłumaczenie</h1><p>Wybierz rozdział. Potem dotknij słowa, a zobaczysz grekę, znaczenia i źródła.</p>${await Biblia.wez().catch(() => null) ? '' : BRAK_B()}${await Sporne.spis()}<div id="gks"></div>${Object.keys(this.ks).map(b => `<h2>${this.naz(+b)}</h2><div class="kaf rz1">${this.roz(b).map(r => `<button data-gsk="${b}" data-r="${r}" aria-label="${this.naz(+b)} ${r}"><b>${r}</b></button>`).join('')}</div>`).join('')}</div>`);
    if (y) $('#edytor').scrollTop = y; $('.gsp').onclick = bezp(async e => { const k = e.target.closest('[data-skok]')?.dataset.skok; if (k) { const c = document.getElementById(k); c.style.scrollMarginTop = 'calc(env(safe-area-inset-top) + 14px)'; return c.scrollIntoView({block: 'start'}); } const s = e.target.closest('[data-sporny]'); if (s) return Sporne.otworz(s.dataset.sporny); const x = e.target.closest('[data-gsk]')?.dataset; if (x) await this.otworz(+x.r, 0, +x.gsk); });
  },
  async ekran(c) {
    const k = this.k = bib.k; const [, B] = await Promise.all([this.wez(k), Biblia.wez().catch(() => null), Sporne.wez(), Biblia.strony().then(x => { this.sna = x; }).catch(() => {})]), T = B?.R[k - 1][c - 1].w; this.st = {c, a: null, z: null, w: null, g: null, zak: false};
    if (!this.d) throw Error('Nie udało się wczytać greki. Połącz się z internetem i spróbuj jeszcze raz.');
    this.P = []; const W = T ? T.map((t, w) => { if (!w) return ''; const L = this.lacz(c, w, t); let i = -1, o = '', p = 0; const x = t.trim(); for (const m of x.matchAll(this.slowa)) { i++; const g = L?.findIndex(y => y[0].includes(i)) ?? -1; this.P.push({w, i, g: L && g >= 0 ? L[g] : null, L}); o += esc(x.slice(p, m.index)) + `<span class="gs" data-gs="${this.P.length - 1}">${esc(m[0])}</span>`; p = m.index + m[0].length; } o += esc(x.slice(p)); return `${/^\n/.test(t) ? '<br class="ak">' : ''}<span class="gv" data-gvs="${w}"><button class="gnr" data-gv="${w}" aria-label="Cały werset ${w}">${w}</button>${o.replace(/\n/g, '<br>')}</span> `; }).join('') : '';
    await ekran('biblia', `<div class="por bib gbi"><button class="link" data-gc="wroc">‹ Tłumaczenie</button><h1>${this.naz()} ${c}</h1>${Object.keys(this.ks).length > 1 ? `<div class="tw" role="group" aria-label="Księgi">${Object.keys(this.ks).map(b => `<button data-gks="${b}" class="${+b === k ? 'on' : ''}" aria-pressed="${+b === k}">${this.naz(+b)}</button>`).join('')}</div>` : ''}<div class="tw" role="group" aria-label="Rozdziały">${this.roz(k).map(r => `<button data-gr1="${r}" class="${r === c ? 'on' : ''}" aria-pressed="${r === c}" aria-label="Rozdział ${r}">${r}</button>`).join('')}</div>
      ${T ? `<div class="gdw"><div class="btx gtx">${T[0] ? `<p class="nadp">${esc(T[0].trim())}</p>` : ''}${W}</div><aside id="gpa" aria-label="Greka i znaczenia" aria-live="polite"></aside></div>` : BRAK_B()}</div>`);
    if (!T) return; this.panel();
    const E = $('.gbi'); E.onclick = bezp(e => this.klik(e)); const zazn = () => { const s = getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return; const r = s.getRangeAt(0), X = [...document.querySelectorAll('.gtx .gs')].filter(x => r.intersectsNode(x) && this.wZakresie(r, x)); if (X.length > 1 || X.length && s.toString().trim().length > 1) { this.pom = Date.now(); this.wyb(+X[0].dataset.gs, +X.at(-1).dataset.gs); } };
    E.onpointerup = e => { if (e.pointerType === 'mouse') setTimeout(zazn); }; clearTimeout(this.cz); this.sel ||= document.addEventListener('selectionchange', () => { clearTimeout(this.cz); if ($('.gtx') && !getSelection().isCollapsed) this.cz = setTimeout(() => $('.gtx') && this.zazn?.(), 450); }) || 1; this.zazn = zazn;
  },
  /* Słowo tylko dotknięte brzegiem zaznaczenia się nie liczy. */
  wZakresie(r, x) { const p = document.createRange(); p.selectNodeContents(x); return r.compareBoundaryPoints(Range.START_TO_END, p) > 0 && r.compareBoundaryPoints(Range.END_TO_START, p) < 0; },
  /* Dotknięte słowo bierze ze sobą całe wyrażenie, które odpowiada tym samym greckim słowom, na przykład „został ojcem”. */
  wyb(a, z, jeden) {
    const S = this.st, W = this.P; if (z < a) [a, z] = [z, a]; const X = new Set(); for (let j = a; j <= z; j++) { X.add(j); const p = W[j]; if (jeden && p.g) for (let q = 0; q < W.length; q++) if (W[q].w === p.w && W[q].g === p.g) X.add(q); }
    Object.assign(S, {a, z, X: [...X].sort((m, n) => m - n), w: null, g: null, zak: false}); this.znacz(); this.panel();
  },
  werset(w, przew) { Object.assign(this.st, {w, a: null, z: null, X: null, g: null, zak: false}); this.znacz(); this.panel(); if (przew) document.querySelector(`[data-gvs="${w}"]`)?.scrollIntoView({block: 'center'}); },
  znacz() { const S = this.st, X = new Set(S.X || []); for (const e of document.querySelectorAll('.gtx .gs')) e.classList.toggle('on', X.has(+e.dataset.gs)); for (const e of document.querySelectorAll('.gtx .gv')) e.classList.toggle('on', +e.dataset.gvs === S.w); },
  panel() {
    const S = this.st, E = $('#gpa'); if (!E) return; const kl = w => `${this.k}:${S.c}:${w}`, pusto = !S.w && !S.X; E.classList.toggle('otw', !pusto); 
    if (pusto) { E.innerHTML = '<div class="gpt"><h2>Greka i znaczenia</h2><p>Dotknij słowa, a zobaczysz tu, co jest w tekście greckim.</p><p>Możesz też zaznaczyć całe wyrażenie albo dotknąć numeru wersetu.</p></div>'; return; }
    let L = [], tyt = '', brak = false;
    if (S.w) { tyt = `${this.naz()} ${S.c}:${S.w}`; L = (this.d.W[kl(S.w)] || []).map((s, i) => [kl(S.w), i]); }
    else { const by = S.X.map(j => this.P[j]), T = [...document.querySelectorAll('.gtx .gs')]; S.X.forEach((j, n) => { tyt += (n ? j === S.X[n - 1] + 1 ? ' ' : ' … ' : '') + T[j].textContent; }); const juz = new Set(); for (const p of by) if (p.g) for (const i of p.g[1]) { const k = kl(p.w) + ':' + i; if (!juz.has(k)) { juz.add(k); L.push([kl(p.w), i]); } } brak = by.some(p => !p.L); }
    const wazne = L.filter(([k, i]) => this.d.W[k][i][2] !== 3588), D = wazne.length ? wazne : L, jeden = S.g || (D.length === 1 ? D[0] : null), nr = S.w || this.P[S.X[0]].w;
    E.innerHTML = `<div class="ggo"><div><small>${S.w ? 'Cały werset' : `${this.naz()} ${S.c}:${nr}`}</small><h2>${S.w ? esc(tyt) : '„' + esc(tyt) + '”'}</h2></div><button class="iks" data-gc="zamk" aria-label="Zamknij">×</button></div>
      ${S.zak ? '<p class="gpy" role="status">Dotknij ostatniego słowa wyrażenia.</p>' : ''}<div class="gak">${S.g ? `<button class="prop" data-gc="lista">‹ ${S.w ? 'Cały werset' : 'Całe wyrażenie'}</button>` : ''}${S.w ? '' : `<button class="prop${S.zak ? ' on' : ''}" data-gc="zak" aria-pressed="${S.zak}">Zaznacz wyrażenie</button><button class="prop" data-gv="${nr}">Cały werset</button>`}<button class="prop" data-gc="mysli">Moje myśli</button></div>
      ${Sporne.przycisk(kl(nr))}${brak ? '<p>Na tym urządzeniu jest inne wydanie tekstu, więc nie umiem połączyć pojedynczych słów. Dotknij numeru wersetu.</p>' : jeden ? this.slowo(...jeden) : D.length ? `<p class="gli" lang="grc">${L.map(([k, i]) => esc(this.d.W[k][i][0])).join(' ')}</p>${S.w ? this.wiersze(D) + this.wyrazenia(kl(S.w), D.map(x => x[1])) + this.wydania(kl(S.w)) + this.oWersecie(kl(S.w)) : [...new Set(D.map(x => x[0]))].map(k => this.czemu(k, D.filter(x => x[0] === k).map(x => this.d.W[k][x[1]][2])) + this.wyrazenia(k, D.filter(x => x[0] === k).map(x => x[1]))).join('') + '<h3>Słowo po słowie</h3>' + (D.length > 8 ? this.wiersze(D) : this.porownaj(D)) + [...new Set(D.map(x => x[0]))].map(k => this.wydania(k, D.filter(x => x[0] === k).map(x => this.d.W[k][x[1]][2]))).join('')}` : S.w && !this.jest(this.k, S.c) ? '<p>Ten rozdział jest jeszcze w opracowaniu.</p>' : S.w ? `<p>Tego wersetu nie ma w najstarszych i najbardziej wiarygodnych rękopisach, dlatego nie ma go też w tekście. Więcej przeczytasz przy wersecie ${S.w - 1}.</p>` : this.brakuje(nr, tyt) || this.zamiana(nr) || '<p>W tekście greckim nie ma tu osobnego słowa. Dodano je w przekładzie, żeby zdanie było jasne.</p>'}<p class="male gst">Tekst grecki: Westcott i Hort.</p>`;
    E.scrollTop = 0; const Z = $('#zakladki').getBoundingClientRect(); E.style.setProperty('--gzk', Z.height ? innerHeight - Z.top + 'px' : '0px'); if (innerWidth < 760) requestAnimationFrame(() => { const x = $('.gtx .gs.on,.gtx .gv.on'), K = $('#edytor'); if (!x) return; const r = x.getBoundingClientRect(), dol = E.getBoundingClientRect().top - 40; if (r.top > dol - 20 || r.top < 60) K.scrollBy({top: r.top - Math.max(90, dol / 2), behavior: 'smooth'}); });
  },
  async klik(e) {
    const b = e.target.closest('button,.gs'), S = this.st; if (!b) return; const x = b.dataset;
    if (x.gs) { if (Date.now() - (this.pom || 0) < 400) return; const n = +x.gs; if (S.zak && S.a !== null) return this.wyb(S.a, n); return this.wyb(n, n, true); }
    if (x.sporny) return Sporne.otworz(x.sporny); if (x.gks) return this.otworz(this.roz(+x.gks)[0], 0, +x.gks); if (x.gr1) return this.otworz(+x.gr1, 0, this.k); if (x.gv) return this.werset(+x.gv);
    if (x.gr) { const p = x.gr.split(':'); S.g = [p.slice(0, 3).join(':'), +p[3]]; return this.panel(); }
    if (x.grw) { const [c, w] = x.grw.split(':').map(Number); return this.otworz(c, w, this.k); } if (x.grsk) return skarbOkno(x.grsk); if (x.gna) return this.strona(+x.gna);
    if (x.gc === 'wroc') { bib = {tl: 1}; return bibliaEkran(); } if (x.gc === 'zamk') { Object.assign(S, {a: null, X: null, w: null, g: null, zak: false}); getSelection()?.removeAllRanges(); this.znacz(); return this.panel(); }
    if (x.gc === 'lista') { S.g = null; return this.panel(); } if (x.gc === 'zak') { S.zak = !S.zak; return this.panel(); }
    if (x.gc === 'mysli') { const w = S.w || this.P[S.X[0]].w; return pokazWerset({b: this.k, c: S.c, W: [w], nazwa: `${this.naz()} ${S.c}:${w}`, ...adres('bible=' + bibl(this.k, S.c, w))}); }
  }
};
/* Strzałki w lewo i w prawo przechodzą na Macu do sąsiedniego słowa. */
document.addEventListener('keydown', e => { const S = Greka.st; if (!/^Arrow(Left|Right)$/.test(e.key) || e.metaKey || e.altKey || !$('.gtx') || !S.X || $('#okno').open || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return; const n = e.key === 'ArrowRight' ? (e.shiftKey ? S.z : S.X.at(-1)) + 1 : (e.shiftKey ? S.z : S.X[0]) - 1; if (!Greka.P[n]) return; e.preventDefault(); e.shiftKey ? Greka.wyb(S.a, n) : Greka.wyb(n, n, true); });
setTimeout(() => Greka.pobierz(), 9000);
