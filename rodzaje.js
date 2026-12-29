'use strict';
/* Drugie menu: wszystkie myśli według rodzaju, niezależnie od tematu. Do tego ulubione i usunięte myśli. Znaki idą na inne urządzenia razem z notatkami. */
const RODZAJE = [
  ['Do przemówienia i rozmowy', [
    ['humor', 'Poczucie humoru', {s: 'Poczucie humoru', r: ['Humor']}], ['hist', 'Historie i opowieści', {s: 'Historie obrazowe', r: ['Opowiastka', 'Historia'], w: 1}], ['wyd', 'Prawdziwe wydarzenia', {r: ['Historia'], w: 1}],
    ['dosw', 'Doświadczenia', {s: 'Doświadczenia'}], ['przyk', 'Przykłady i porównania', {s: 'Przykłady', r: ['Porównanie']}], ['przys', 'Przysłowia i powiedzenia', {s: 'Przysłowia i powiedzenia', r: ['Przysłowie']}],
    ['ciek', 'Ciekawostki', {r: ['Ciekawostka'], g: 'n-ciekawostki'}], ['wst', 'Wstępy i zakończenia', {r: ['Wstęp']}], ['fig', 'Figury mowy', {r: ['Figura']}], ['dzie', 'Dla dzieci i młodych', {r: ['Dla dzieci']}], ['jak', 'Jak wykorzystać to w przemówieniu', {p: ['Jak wykorzystać to w przemówieniu']}]]],
  ['Myśli i Biblia', [
    ['perly', 'Perły', {s: 'Perły'}], ['bibl', 'Co mówi Biblia', {s: 'Co mówi Biblia'}], ['wers', 'Ważne wersety', {p: ['Ważne wersety']}], ['ludz', 'Ludzie z Biblii', {p: ['Ludzie z Biblii']}],
    ['def', 'Definicje', {s: 'Definicja', bez: 1}], ['slow', 'Słowa greckie i hebrajskie', {p: ['Słowa greckie i hebrajskie', 'Słowa, które warto znać'], r: ['Słowo']}], ['pyt', 'Pytania w głąb', {s: 'Pytania w głąb'}],
    ['prob', 'Próby', {s: 'Próby'}], ['codz', 'Jak to zrobić na co dzień', {p: ['Jak to zrobić na co dzień']}], ['kurs', 'Z materiałów kursowych', {p: ['Z materiałów kursowych', 'Całe materiały z kursów i przemówień']}], ['wykl', 'Wykłady i dłuższe notatki', {s: 'Wykłady i dłuższe notatki'}], ['inne', 'Inne myśli', {s: 'Inne myśli'}]]]
];
const RODZ_W = new Map(RODZAJE.flatMap(g => g[1]).map(x => [x[0], x])), SLOWA_P = ['Słowa greckie i hebrajskie', 'Słowa, które warto znać'];
const pasujeR = (l, o) => !!(o.s && l.sek === o.s && !(o.bez && SLOWA_P.includes(l.pod)) || o.p?.includes(l.pod) || o.g && l.g === o.g);
let rodzC = null;
/* Ile czego jest: liczy się raz dla danego stanu notatek. */
function rodzIle() {
  const {W} = silnik.spisSlow(), wer = silnik.usmWer; if (rodzC?.W === W && rodzC.wer === wer) return rodzC.ile; const O = [...RODZ_W.values()], Z = O.map(() => new Set());
  for (const l of W) for (let i = 0; i < O.length; i++) if (pasujeR(l, O[i][2])) Z[i].add(l.n);
  const S = skD(), ile = {}; O.forEach(([k, , o], i) => { ile[k] = Z[i].size + S.filter(x => o.r?.includes(x.r)).length + (o.w ? wydD().length : 0); }); rodzC = {W, wer, ile, L: {}}; return ile;
}
const zeSk = x => ({sk: x.id, x: '', t: x.t, o: x.o.join(' '), u: '', kiedy: '', G: [...new Set(x.u.flatMap(u => u[0]))]}), zeWy = x => ({wy: x.id, x: '', t: x.t, o: x.o.join(' '), u: '', kiedy: x.kiedy || '', G: [...new Set(x.u.map(u => u[0]))]});
const zNazwami = x => { x.G = x.G.filter(temat); x.nt = norm(x.G.map(g => temat(g).nazwa).join(' ')); x.n ||= norm([x.t, x.o, x.kiedy].join(' ')); return x; };
function rodzLista(k) {
  rodzIle(); if (rodzC.L[k]) return rodzC.L[k]; const o = RODZ_W.get(k)[2], M = new Map();
  for (const l of silnik.spisSlow().W) if (pasujeR(l, o)) { const x = M.get(l.n); if (x) { if (!x.G.includes(l.g)) x.G.push(l.g); } else M.set(l.n, {x: l.x, n: l.n, l, G: [l.g]}); }
  return rodzC.L[k] = [...skD().filter(x => o.r?.includes(x.r)).map(zeSk), ...(o.w ? wydD().map(zeWy) : []), ...M.values()].map(zNazwami);
}
const menuRodz = () => { const I = rodzIle(), b = (d, n, i) => `<button ${d}><b>${n}</b>${i ? `<small>${i.toLocaleString('pl-PL')}</small>` : ''}</button>`;
  return `<h2 class="men2">Według rodzaju</h2><p class="male">Te same myśli, tylko ułożone inaczej. Tu znajdziesz na przykład jeden żart albo jedną historię.</p>` + RODZAJE.map(([n, L]) => { const h = L.filter(x => I[x[0]]).map(([k, t]) => b(`data-rodz="${k}"`, t, I[k])).join(''); return h ? `<h2 class="grupa">${n}</h2><div class="rodz">${h}</div>` : ''; }).join('')
    + `<h2 class="grupa">Do studium i służby</h2><div class="rodz">${b('data-ulu="1"', 'Ulubione', ulubione().ile)}${b('data-st="studium"', 'Pomysły na studium')}${b('data-st="sluzba"', 'Pytania w służbie')}${b('data-art="1"', 'Artykuły')}${osSa().length ? b('data-os="1"', 'Oś czasu') : ''}${b('data-ek="zmiany"', 'Zmiany')}</div>`; };

/* ---- jedna myśl na karcie: serce i kosz ---- */
const KOSZ_I = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 4h4M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5"/></svg>';
const lubi = x => x.sk || x.wy ? silnik.znak('ulub', x.sk || x.wy) : silnik.mysl('ulm', x.n);
const kartaM = (x, i, q, dop = '') => `<div class="mwk"><button class="mw" data-i="${i}">${x.sk || x.wy ? skarbH(x, q) : myslH(x.x, q)}${dop ? `<small>${esc(dop)}</small>` : ''}</button><div class="mwa"><button class="znak ulub${lubi(x) ? ' on' : ''}" data-um="${i}" aria-pressed="${lubi(x)}" aria-label="Ulubione">${SERCE}</button><button class="znak kosz" data-us="${i}" aria-label="Usuń myśl">${KOSZ_I}</button></div></div>`;
/* Dotknięcie serca albo kosza. Zwraca prawdę, gdy to było to. */
async function klikMysl(b, L, odnow) {
  const d = b.dataset, x = L[+(d.um ?? d.us)]; if (d.um === undefined && d.us === undefined || !x) return false; const m = {n: x.n, id: x.sk || x.wy || '', x: x.x || x.t, g: x.g || x.G?.[0] || x.l?.g || ''};
  if (d.um !== undefined) { const tak = !lubi(x); await (m.id ? zrob('znak', {k: 'ulub', id: m.id, tak}) : zrob('mysl_znak', {k: 'ulm', ...m, tak})); b.classList.toggle('on', tak); b.setAttribute('aria-pressed', tak); dymek(tak ? 'Dodano do ulubionych' : 'Zdjęto z ulubionych'); return true; }
  await zrob('mysl_znak', {k: 'usm', ...m, tak: true}); const y = $('#edytor').scrollTop, w = filtr.widok; await odnow(); $('#edytor').scrollTop = y;
  dymek('Myśl usunięta', async () => { await zrob('mysl_znak', {k: 'usm', ...m, tak: false}); if (filtr.widok === w && !akt) { const y2 = $('#edytor').scrollTop; await odnow(); $('#edytor').scrollTop = y2; } dymek('Myśl wróciła'); }); return true;
}
async function otworzMysl(x, skad) {
  if (x.sk) return skarbiecEkran({id: x.sk, skad, prosto: 1}); if (x.wy) return wydarzeniaEkran({id: x.wy, skad, prosto: 1});
  const l = x.l || silnik.spisSlow().W.find(l => l.n === x.n); if (!l) throw Error('Tej myśli nie ma już w temacie.'); await otworz(l.st); powrot = skad; $('#wroc').textContent = '‹ Wróć'; $('#wroc').classList.add('zawsze'); const c = znajdzWiersz(l.x); if (c) { c.scrollIntoView({block: 'center'}); c.animate?.([{background: '#ffd46b88'}, {background: 'transparent'}], 2600); }
}
const tematyNap = G => { const N = G.map(g => temat(g)?.nazwa).filter(Boolean); return N.slice(0, 3).join(', ') + (N.length > 3 ? ` i ${N.length - 3} więcej` : ''); };
const wrocGora = async () => { dzialO = ''; await drzewoEkran(); $('#edytor').scrollTop = drzewoY; };

/* ---- ekran jednego rodzaju ---- */
let rodzZ = {k: 'humor', q: '', gal: '', ile: 60, y: 0};
async function rodzEkran(k) {
  if (k) rodzZ = {k, q: '', gal: '', ile: 60, y: 0}; const z = rodzZ; let A = rodzLista(z.k); const T = new Map(); for (const x of A) for (const g of x.G) T.set(g, (T.get(g) || 0) + 1); const pl = new Intl.Collator('pl');
  await ekran('rodz', `<div class="por tmt rdz"><button class="link" data-c="wroc">‹ Tematy</button><h1>${RODZ_W.get(z.k)[1]}</h1><input id="ro-q" type="search" placeholder="Słowo albo temat" aria-label="Szukaj tutaj" autocorrect="off" value="${esc(z.q)}"><select id="ro-g" aria-label="Temat"><option value="">Wszystkie tematy</option>${[...T].sort((a, b) => pl.compare(temat(a[0]).nazwa, temat(b[0]).nazwa)).map(([g, n]) => `<option value="${g}"${z.gal === g ? ' selected' : ''}>${esc(temat(g).nazwa)} (${n})</option>`).join('')}</select><div id="tm-l"></div></div>`);
  let L = []; const rys = () => {
    const q = norm(z.q).split(/\s+/).filter(Boolean).map(w => w.length > 5 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w), B = A.filter(x => (!z.gal || x.G.includes(z.gal)) && q.every(w => x.n.includes(w) || x.nt.includes(w))), wT = x => q.every(w => x.n.includes(w)); L = q.length ? [...B.filter(wT), ...B.filter(x => !wT(x))] : B;
    $('#tm-l').innerHTML = `<p class="male" role="status">${L.length ? 'Znalezione: ' + L.length.toLocaleString('pl-PL') : 'Nic takiego tu nie ma. Spróbuj innego słowa.'}</p>` + L.slice(0, z.ile).map((x, i) => kartaM(x, i, q, tematyNap(x.G))).join('') + (L.length > z.ile ? `<button class="zw szer" data-c="wiec">Pokaż więcej (${(L.length - z.ile).toLocaleString('pl-PL')})</button>` : '');
  }; rys(); $('#edytor').scrollTop = z.y;
  $('#ro-q').oninput = e => { z.q = e.target.value.trim(); z.ile = 60; rys(); }; $('#ro-g').onchange = e => { z.gal = e.target.value; z.ile = 60; rys(); };
  $('.rdz').onclick = bezp(async e => { const b = e.target.closest('button'); if (!b) return; const x = b.dataset; if (x.c === 'wroc') return wrocGora(); if (x.c === 'wiec') { z.ile += 100; return rys(); }
    if (await klikMysl(b, L, async () => { if (z.k && $('.rdz')) { A = rodzLista(z.k); rys(); } })) return; if (x.i !== undefined) { z.y = $('#edytor').scrollTop; return otworzMysl(L[+x.i], 'rodz'); } });
}

/* ---- ulubione: tematy i myśli zaznaczone sercem oraz te, które były ulubione już w notatkach ---- */
function ulubione() {
  const S = new Map(skD().map(x => [x.id, x])), Y = new Map(wydD().map(x => [x.id, x])), T = [], M = [];
  for (const [k, v] of silnik.D.przejrzane) { if (k.startsWith('ulub:')) { const id = k.slice(5); if (temat(id)) T.push(temat(id)); else if (S.has(id)) M.push(zeSk(S.get(id))); else if (Y.has(id)) M.push(zeWy(Y.get(id))); } else if (k.startsWith('ulm:') && v?.tak && !silnik.usmMa(v.n)) M.push({x: v.x, n: v.n, G: [v.g], kd: v.kiedy}); }
  M.sort((a, b) => (b.kd || '') > (a.kd || '') ? 1 : -1); return {T, M: M.map(zNazwami), ile: T.length + M.length};
}
const ulubH = () => { const {T, M} = ulubione(); return `<h2 class="men2">Ulubione</h2>${T.length ? `<div class="osttem">${T.map(g => `<button data-gal="${g.id}">${esc(g.nazwa)}</button>`).join('')}</div>` : ''}${M.slice(0, 5).map((x, i) => `<button class="wiersz" data-ulm="${i}"><span><b>${esc((x.t || x.x).slice(0, 110))}${(x.t || x.x).length > 110 ? '…' : ''}</b><small>${esc(tematyNap(x.G))}</small></span><i>›</i></button>`).join('')}${T.length + M.length ? '' : '<p class="male">Dotknij serca przy temacie albo przy myśli, a pojawi się tutaj.</p>'}<button class="zw szer" data-ulu="1">Wszystkie ulubione</button>`; };
let uluZ = {q: '', y: 0, ile: 60};
async function uluEkran(nowe) {
  if (nowe) uluZ = {q: '', y: 0, ile: 60}; const z = uluZ;
  await ekran('ulubione', `<div class="por tmt ulb"><button class="link" data-c="wroc">‹ Tematy</button><h1>Ulubione</h1><input id="ro-q" type="search" placeholder="Słowo albo temat" aria-label="Szukaj w ulubionych" autocorrect="off" value="${esc(z.q)}"><div id="tm-l"></div></div>`);
  let L = []; const rys = () => {
    const q = norm(z.q).split(/\s+/).filter(Boolean).map(w => w.length > 5 ? w.slice(0, -2) : w), jest = x => q.every(w => x.n.includes(w) || x.nt.includes(w)), {T, M} = ulubione(), sa = new Set(M.map(x => x.n)), D = new Map(); for (const l of silnik.spisSlow().W) if ((l.g === 'w-ulubione' || l.pod === 'Ulubione myśli') && !sa.has(l.n)) { const x = D.get(l.n); if (x) x.G.push(l.g); else D.set(l.n, {x: l.x, n: l.n, l, G: [l.g]}); }
    const M1 = M.filter(jest), M2 = [...D.values()].map(zNazwami).filter(jest), T1 = T.filter(g => q.every(w => norm(g.nazwa).includes(w))); L = [...M1, ...M2.slice(0, z.ile)];
    $('#tm-l').innerHTML = (T1.length ? `<h2>Tematy</h2><p class="osttem">${T1.map(g => `<button data-gal="${g.id}">${esc(g.nazwa)}</button>`).join('')}</p>` : '') + `<h2>Zaznaczone sercem</h2>` + (M1.map((x, i) => kartaM(x, i, q, tematyNap(x.G))).join('') || `<p class="male">${q.length ? 'Nie ma tu takiej myśli.' : 'Dotknij serca przy myśli, a pojawi się tutaj.'}</p>`) + (M2.length ? `<h2>Ulubione z moich notatek</h2>` + M2.slice(0, z.ile).map((x, i) => kartaM(x, M1.length + i, q, tematyNap(x.G.filter(g => g !== 'w-ulubione')))).join('') + (M2.length > z.ile ? `<button class="zw szer" data-c="wiec">Pokaż więcej (${M2.length - z.ile})</button>` : '') : '');
  }; rys(); $('#edytor').scrollTop = z.y; $('#ro-q').oninput = e => { z.q = e.target.value.trim(); z.ile = 60; rys(); };
  $('.ulb').onclick = bezp(async e => { const b = e.target.closest('button'); if (!b) return; const x = b.dataset; if (x.c === 'wroc') return wrocGora(); if (x.c === 'wiec') { z.ile += 100; return rys(); } z.y = $('#edytor').scrollTop; if (x.gal) return temat(x.gal).strona && temat(x.gal).pien?.id !== 'zyc' ? tematEkran({gal: x.gal, skad: 'ulubione'}) : (await doTematu(x.gal), powrot = 'ulubione');
    if (await klikMysl(b, L, async () => { if ($('.ulb')) rys(); })) { if (x.um !== undefined) { const y = z.y; rys(); $('#edytor').scrollTop = y; } return; } if (x.i !== undefined) return otworzMysl(L[+x.i], 'ulubione'); });
}

/* ---- usunięte myśli: można je przywrócić ---- */
async function usmEkran() {
  const L = silnik.usunieteM(), y = filtr.widok === 'usuniete' ? $('#edytor').scrollTop : 0;
  await ekran('usuniete', `<div class="por tmt usn"><button class="link" data-c="wroc">‹ Tematy</button><h1>Usunięte myśli</h1><p class="male">${L.length ? 'Nie ma ich w tematach ani w szukaniu. Możesz je przywrócić.' : 'Nie ma tu żadnej myśli.'}</p><div id="tm-l">${L.map((v, i) => `<div class="mwk"><div class="mw">${myslH(v.x, [])}<small>${esc(temat(v.g)?.nazwa || '')}</small></div><div class="mwa"><button class="zw" data-pr="${i}">Przywróć</button></div></div>`).join('')}</div></div>`); $('#edytor').scrollTop = y;
  $('.usn').onclick = bezp(async e => { const x = e.target.closest('button')?.dataset; if (!x) return; if (x.c === 'wroc') return wrocGora(); if (x.pr !== undefined) { await zrob('mysl_znak', {k: 'usm', ...L[+x.pr], tak: false}); await usmEkran(); dymek('Myśl wróciła do tematu'); } });
}
/* Na całej stronie tematu usuniętych myśli też nie widać. Tekst strony zostaje, więc można je przywrócić. */
function schowajUsm() { if (!silnik.usmIle()) return; for (const e of $('#tresc').querySelectorAll('li,p')) if (silnik.usmMa(normS(e.textContent.replace(/^[•☐☑\s]+/, '').trim()))) e.hidden = true; }
