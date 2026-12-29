'use strict';
/* Kartka przemówienia: jeden swobodny notatnik ze szkicem w środku i myśli obok.
   Pisze się w tym samym edytorze co zwykłe notatki (#tresc). Śródtytuły to h2, punkty szkicu h3, wszystko inne to słowa mówcy. */
const szeroki = () => matchMedia('(min-width:900px) and (min-height:481px)').matches, WST = 'Wstęp', ZAK = 'Zakończenie';
const doPola = html => { const d = document.createElement('div'); d.innerHTML = html || ''; return d; }, jestNag = e => /^H[23]$/.test(e?.nodeName || ''), pusty = e => !/[^\s\u200b]/.test(e.textContent), PUSTY = '<p><br></p>';
const zywa = () => $('#edytor .kmowa #tresc');
const wKartce = p => !p.ogolny && !p.info;

/* Pierwsza kartka: sam szkic z miejscem na pisanie. Przemówienia zaczęte w okienkach wchodzą tu z całą treścią. */
function zbudujKartke(P, W, {wst = '', zak = '', notatki = ''} = {}) {
  const L = [...W.values()]; return `<h2>${WST}</h2>${akapityH(wst) || PUSTY}` + P.map((p, i) => {
    const M = L.filter(w => w.i === p.i), tr = M.filter(w => w.wlasne).map(w => akapityH(w.tekst)).join('') + M.filter(w => !w.wlasne).map(w => `<p>${esc(w.tekst)}</p>`).join('');
    if (p.czyt) return `<p><i>${esc(p.t)}</i></p>` + tr; if (!wKartce(p)) return tr;
    return p.nag ? `<h2>${esc(p.t)}</h2>${tr || (P[i + 1] && !P[i + 1].nag ? '' : PUSTY)}` : `<h3>${esc(p.t)}</h3>${tr || PUSTY}`;
  }).join('') + `<h2>${ZAK}</h2>${akapityH(zak) || PUSTY}` + (notatki.trim() ? `<h2>${ROBOCZE}</h2>${akapityH(notatki)}` : '');
}
/* Który nagłówek kartki to który punkt szkicu. Zmieniony nagłówek poznaję po sąsiadach. */
function oznacz(k, P) {
  const H = [...k.children].filter(jestNag), wolne = new Set(P.filter(wKartce)), nr = new Map(); let ost = -1;
  for (const h of H) { const t = normS(h.textContent), p = [...wolne].find(p => p.i > ost && normS(p.t) === t) || [...wolne].find(p => normS(p.t) === t); if (p) { nr.set(h, p.i); wolne.delete(p); ost = p.i; } }
  H.forEach((h, n) => { if (nr.has(h) || [WST, ZAK, ROBOCZE].includes(h.textContent.trim())) return; const a = n ? nr.get(H[n - 1]) : -1, p = a !== undefined && [...wolne].find(p => p.i > a); if (p && ![...wolne].some(x => x.i > a && x.i < p.i) && !!p.nag === (h.nodeName === 'H2') && P.slice(a + 1, p.i).every(x => !wKartce(x))) { nr.set(h, p.i); wolne.delete(p); } });
  for (const h of H) nr.has(h) ? h.dataset.pp = nr.get(h) : delete h.dataset.pp; return k;
}
/* Po poprawieniu szkicu wszystko, co napisane, zostaje: idzie za swoim punktem, a gdy punktu już nie ma, za poprzednim. */
function przelozKartke(html, stareP, P) {
  const k = oznacz(doPola(html), stareP), S = [{h: null, E: []}]; for (const e of [...k.children]) jestNag(e) ? S.push({h: e, E: []}) : S.at(-1).E.push(e);
  const n = oznacz(doPola(zbudujKartke(P, new Map())), P), cz = E => E.filter(e => !pusty(e) || e.querySelector('li')); let po = null; const koniec = h => { let e = h; while (e.nextElementSibling && !jestNag(e.nextElementSibling)) e = e.nextElementSibling; return e; };
  for (const s of S) {
    const tr = cz(s.E), st = s.h?.dataset.pp !== undefined ? stareP[+s.h.dataset.pp] : null, nazwa = s.h?.textContent.trim();
    let cel = st ? P.find(p => wKartce(p) && normS(p.t) === normS(st.t)) : null, h = cel ? n.querySelector(`[data-pp="${cel.i}"]`) : [WST, ZAK].includes(nazwa) ? [...n.children].find(e => e.nodeName === 'H2' && e.textContent === nazwa) : null;
    const wlasny = s.h && !st && !h;
    if (h) { if (st && normS(nazwa) !== normS(st.t)) h.innerHTML = s.h.innerHTML; po = h; }
    // Wskazówki do odczytania są już w nowej kartce, więc nie wstawiam ich drugi raz.
    const juz = new Set([...n.querySelectorAll('p')].map(e => e.textContent.trim()).filter(Boolean)), E = tr.filter(e => !(e.querySelector('i') && juz.has(e.textContent.trim())));
    if (!E.length && !wlasny) continue; const g = po ? koniec(po) : n.firstElementChild, W = wlasny ? [s.h, ...E] : E; if (g && pusty(g) && !jestNag(g)) g.replaceWith(...W); else po ? g.after(...W) : n.prepend(...W); if (wlasny) po = s.h;
  }
  return oczysc(n.innerHTML);
}

/* ---- miejsce w kartce ---- */
const blokZ = (k, w) => { while (w && w.parentNode !== k) w = w.parentNode; return w?.nodeType === 1 ? w : null; };
const kursorB = k => zakres && k.contains(zakres.startContainer) ? blokZ(k, zakres.startContainer) : null;
const naglowekPrzed = e => { while (e && !jestNag(e)) e = e.previousElementSibling; return e; };
const punktTu = k => { let h = naglowekPrzed(kursorB(k)); return h?.dataset.pp !== undefined ? +h.dataset.pp : null; };
const czescZ = h => { const E = []; for (let e = h.nextElementSibling; e && !jestNag(e); e = e.nextElementSibling) E.push(e); return E; };
/* Zmiana w kartce, która jest na ekranie, albo w zapisanej, gdy właśnie widać co innego. */
async function wKartkeZapisz(f) {
  const z = zywa(); if (z) { krok(); przedZm = kursor(); const r = f(z); czyPusta(); zmiana(true); krok(); return r; }
  const d = oznacz(doPola(mowa.html), mowa.P), r = f(d); mowa.html = oczysc(d.innerHTML); await mowaZap(); return r;
}
function wstawBlok(k, h, tekst) {
  const e = document.createElement('p'); e.textContent = tekst; const tu = kursorB(k), E = h ? czescZ(h) : [];
  let po = tu && (!h || naglowekPrzed(tu) === h) ? tu : h ? E.findLast(x => !pusty(x)) || E[0] || h : k.lastElementChild;
  if (po && pusty(po) && !jestNag(po)) po.replaceWith(e); else if (po) po.after(e); else k.append(e);
  if (zywa() === k) { if (document.activeElement === k) getSelection().collapse(e, e.childNodes.length); else { const r = document.createRange(); r.selectNodeContents(e); r.collapse(false); zakres = r; } e.animate?.([{background: '#ffd46b88'}, {background: 'transparent'}], 1800); const y = e.getBoundingClientRect(), g = $('#edytor').getBoundingClientRect(); if (y.top < g.top + 90 || y.bottom > g.bottom - 90) $('#edytor').scrollTop += y.top - g.top - g.height * .3; }
  return e;
}
const kluczM = (i, m) => i + '|' + m.tekst;
async function wstawMysl(i, m) {
  mowa.wyb.set(kluczM(i, m), {i, tekst: m.tekst, rodzaj: m.rodzaj, temat: m.temat, pkt: mowa.P[i].t}); mowa.tu = i;
  await wKartkeZapisz(k => { const o = mowa.P[i].ogolny; wstawBlok(k, o ? null : k.querySelector(`[data-pp="${i}"]`), m.tekst); });
}
async function zdejmijMysl(kl) {
  const w = mowa.wyb.get(kl); mowa.wyb.delete(kl); mowa.tu = w.i;
  await wKartkeZapisz(k => { const E = [...k.querySelectorAll('p,li')].filter(e => e.textContent.trim() === w.tekst.trim()), h = k.querySelector(`[data-pp="${w.i}"]`), e = E.find(e => naglowekPrzed(blokZ(k, e)) === h) || E[0]; if (!e) return dymek('Ta myśl jest w kartce zmieniona, więc jej nie usuwam.'); const l = e.closest('ul,ol'); if (jestNag(e.previousElementSibling) && (!e.nextElementSibling || jestNag(e.nextElementSibling))) e.replaceWith(doPola(PUSTY).firstChild); else e.remove(); if (l && !l.children.length) l.remove(); });
}
/* Myśl, po której nie ma już śladu w tekście, przestaje być zaznaczona i można ją wstawić od nowa. */
function sprawdzWybrane(k) {
  const sl = t => new Set(normS(t).match(/[a-z0-9]{3,}/g) || []), B = [...k.children].filter(e => !jestNag(e)).flatMap(e => e.querySelector('li') ? [...e.querySelectorAll('li')] : [e]).map(e => sl(e.textContent)); let ile = 0;
  for (const [kl, w] of mowa.wyb) { const S = [...sl(w.tekst)]; if (S.length && !B.some(b => S.filter(x => b.has(x)).length >= S.length * .4)) { mowa.wyb.delete(kl); ile++; } } return ile;
}
function zapiszKartke() {
  const t = zywa(); if (!t || !mowa) return; mowa.html = oczysc(t.innerHTML); mowa.tytul = $('#tytul').value.trim(); const z = sprawdzWybrane(t), r = mowaZap(); odswiezPasek(); if (z) rysMysli(); return r;
}

/* ---- ekran ---- */
/* Na szerokim ekranie najważniejsza jest kartka. Myśli otwierają się obok przyciskiem i program pamięta wybór. */
const mysliObok = tak => { document.body.classList.toggle('zMysl', tak); const b = $('#edytor .kmy'); if (b && szeroki()) b.setAttribute('aria-pressed', tak); try { localStorage.mysliObok = tak ? '1' : ''; } catch {} };
let tPunkt = 0;
document.addEventListener('selectionchange', () => { clearTimeout(tPunkt); tPunkt = setTimeout(() => { const k = mowa && zywa(); if (!k || document.activeElement !== k) return; const i = punktTu(k); if (i === null || i === mowa.tu) return; mowa.tu = i; if (szeroki()) rysMysli(i); }, 220); });
const poSzer = () => { const k = $('#edytor .kmowa'); if (k) document.body.classList.toggle('ekran', !waski.matches); };
async function kartkaEkran() {
  const stary = zywa() ? $('#edytor').scrollTop : null; await zapisz(); powrot = ''; filtr = {widok: 'mowa'}; bok(); document.body.classList.remove('menu', 'skup'); document.body.classList.add('nota'); document.body.classList.toggle('ekran', !waski.matches);
  akt = {mowa: mowa.id, guid: '', tagi: [], historia: [], propozycje: [], brudna: false};
  $('#edytor').innerHTML = `<div class="pasek"><button data-km="wyk" class="kwr">‹ Przemówienia</button><span class="od"></span><span id="zapis">Zapisane</span><button data-km="mysli" class="kmy">Myśli</button><button data-km="wyglos">Wygłoś</button><button data-km="wiecej" aria-label="Więcej">•••</button></div><nav id="spis" aria-label="Części przemówienia" hidden></nav>
  <div class="kartka kmowa"><textarea id="tytul" rows="1" placeholder="Tytuł" aria-label="Tytuł"></textarea><button class="link kczas" data-km="czas" id="m-czas"></button>
  <div id="tresc" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Przemówienie" data-pusta="Zacznij pisać"></div></div>${narzH(false)}`;
  $('#tytul').value = mowa.tytul; $('#tresc').innerHTML = oczysc(mowa.html); oznacz($('#tresc'), mowa.P); zakres = null; wys(); podlaczEdytor(); czyPusta(); noweKroki(); $('#edytor').scrollTop = stary ?? 0; odswiezPasek(); rysMysli(); mysliObok(localStorage.mysliObok === '1');
  for (const b of document.querySelectorAll('#edytor [data-km]')) b.onclick = bezp(() => kartkaKlik(b.dataset.km));
}
const doPunktu = i => { const k = zywa(); if (!k) return; let e = null; for (let n = i; n >= 0 && !e; n--) e = k.querySelector(`[data-pp="${n}"]`); if (e) doElementu(e); };
const doElementu = e => { $('#edytor').scrollTop += e.getBoundingClientRect().top - Math.max($('.pasek').getBoundingClientRect().bottom, $('#spis').hidden ? 0 : podSpisem()) - 12; };
const doMiejscaMowy = () => { if (mowa?.poz) doPunktu(mowa.poz); };
let tMowa = 0; document.addEventListener('scroll', e => {
  if (e.target.id !== 'edytor' || !mowa || !zywa()) return; clearTimeout(tMowa); tMowa = setTimeout(() => { const k = mowa && zywa(); if (!k) return; const g = $('#edytor').getBoundingClientRect().top + 190, h = [...k.querySelectorAll('[data-pp]')].filter(x => x.getBoundingClientRect().top <= g).at(-1), n = $('#edytor').scrollTop < 40 ? 0 : +(h?.dataset.pp || 0); if (n !== (mowa.poz || 0)) { mowa.poz = n; mowaZap(); } }, 600);
}, {passive: true, capture: true});
async function kartkaKlik(co) {
  if (co === 'mysli' && szeroki()) { mysliObok(!document.body.classList.contains('zMysl')); return $('#tresc').focus({preventScroll: true}); } if (co === 'mysli') return szuflada(!$('#mysli').classList.contains('otw'));
  if (co === 'wyk') { await zapisz(); return wykladyEkran(); } if (co === 'czas') { await zapisz(); return oknoCzasu(); }
  if (co !== 'wiecej') { await zapisz(); return mowaKlik(co); }
  const L = [['wersety', 'Wersety', 'Treść wszystkich wersetów z kartki'], ['druk', 'Drukuj albo zapisz jako PDF', ''], ['wyslij', 'Wyślij na drugie urządzenie', ''], ['wst', 'Pomysły na wstęp', 'Z Twoich myśli'], ['zak', 'Pomysły na zakończenie', 'Z Twoich myśli'], ...(ust.klucz ? [['claude', 'Dobierz myśli dokładniej z Claude', '']] : []), ['popraw', 'Zmień szkic', 'To, co napisane, zostanie'], ['uloz', 'Zapisz jako zwykłą notatkę', 'Gdy przemówienie jest gotowe'], ['nowy', 'Nowy szkic', 'To przemówienie zostanie w zaczętych']];
  okno(`<h2>${esc(mowa.tytul || 'Przemówienie')}</h2>${L.map(([k, n, o]) => `<button class="wiersz" data-kw="${k}"><span><b>${n}</b>${o ? `<small>${o}</small>` : ''}</span><i>›</i></button>`).join('')}`, null, null, bezp(async e => {
    const k = e.target.closest('[data-kw]')?.dataset.kw; if (!k) return; $('#okno').close(); await zapisz();
    if (k === 'wst' || k === 'zak') return podpowiedzMowe(k); if (k === 'claude') return dobierzClaude(); if (k === 'popraw') { mowaRob = {tytul: mowa.tytul, tekst: mowa.tekst}; return mowaEkran(); } if (k === 'nowy') return nowaMowa();
    if (k === 'uloz') { const html = htmlMowy(), w = await zrob('nowa', {tytul: mowa.tytul || 'Przemówienie', html, tresc: jakoTekst(html), tagi: ['Przemówienia']}); await mowaKol; await zrob('mowa_zapisz', {id: mowa.id, guid: w.guid}); mowa = null; mowaZap(); await odswiez(true); await otworz(w.guid); powrot = 'wyklady'; return dymek('Przemówienie jest teraz w notatkach'); }
    return mowaKlik(k);
  }));
}
/* Czas każdej części i to, czego jeszcze brakuje. */
function oknoCzasu() {
  const {C, s, plan} = czasyMowy(), B = brakiMowy(C); let ile = 8;
  const rys = () => `<h2>Czas i braki</h2><p>Całość: około <b>${zegar(s)}</b>${plan ? ` z ${plan}:00` : ' min'}</p><ul class="czl">${C.filter(c => c.t).map(c => `<li class="${c.plan && c.s > c.plan * 60 + 20 ? 'po' : ''}">${esc(c.t)}: ${zegar(c.s)}</li>`).join('')}</ul>${B.length ? `<h3>Do uzupełnienia</h3>${B.slice(0, ile).map(([n, co, t]) => `<button class="wiersz" data-br="${n}"><span><b>${co}</b><small>${esc(t.slice(0, 90))}</small></span><i>›</i></button>`).join('')}${B.length > ile ? `<button class="link" data-wb="1">Pokaż wszystkie (${B.length})</button>` : ''}` : ''}`;
  const klik = e => { if (e.target.closest('[data-wb]')) { ile = 1e3; return okno(rys(), null, null, klik); } const n = e.target.closest('[data-br]')?.dataset.br; if (n === undefined) return; $('#okno').close(); const h = [...zywa().querySelectorAll('h2,h3')][n]; if (!h) return; doElementu(h); const cel = h.nextElementSibling && !jestNag(h.nextElementSibling) ? h.nextElementSibling : h; h.animate?.([{background: '#ffd46b88'}, {background: 'transparent'}], 1800); if (!waski.matches) { $('#tresc').focus({preventScroll: true}); getSelection().collapse(cel, cel === h ? h.childNodes.length : 0); } };
  okno(rys(), null, null, klik);
}

/* ---- myśli obok kartki ----
   Na szerokim ekranie stoją z boku i idą za kursorem. Na telefonie wysuwają się z dołu przyciskiem „Myśli”. */
function szuflada(otw) {
  const m = $('#mysli'); if (!m) return; if (otw) { const k = zywa(), i = k && punktTu(k); document.activeElement?.blur(); if (i !== null) mowa.tu = i; else if (mowa.tu === undefined || !zakres) mowa.tu = mowa.poz || mowa.P.find(wKartce)?.i || 0; m.classList.add('otw'); rysMysli(mowa.tu); } else m.classList.remove('otw');
}
function rysMysli(doTu) {
  let a = $('#mysli'); if (!a) { a = document.createElement('aside'); a.id = 'mysli'; a.setAttribute('aria-label', 'Myśli do przemówienia'); $('#edytor').after(a); a.addEventListener('mousedown', e => { if (!e.target.closest('summary')) e.preventDefault(); }); a.onclick = bezp(mysliKlik); }
  const {P, wyb} = mowa, sc = a.querySelector('.mln')?.scrollTop || 0; if (doTu !== undefined) { const h = P.slice(0, doTu + 1).findLast(naglowek); if (h) mowa.otw.add(h.t); }
  const poz = (p, m, j) => { const on = wyb.has(kluczM(p.i, m)); return `<div class="mysl ${on ? 'on' : ''}"><button class="mz" data-w="${p.i}|${j}" role="checkbox" aria-checked="${on}"><span class="kw2"></span><span><em class="ro">${m.rodzaj}</em>${esc(m.tekst)}<small>${esc(m.temat)}</small>${padlo(m.tekst)}</span></button>${on ? '' : `<button class="npas" data-np="${p.i}|${j}" aria-label="Nie pasuje" title="Nie pasuje">×</button>`}</div>`; };
  // Wydarzenie albo życiorys: najpierw do czego pasuje, a całość po rozwinięciu. Do kartki trafia sama historia.
  const karta = (p, m, j) => { const on = wyb.has(kluczM(p.i, m)); return `<div class="mysl hdl ${on ? 'on' : ''}"><button class="mz" data-w="${p.i}|${j}" role="checkbox" aria-checked="${on}"><span class="kw2"></span><span><em class="ro">${m.rodzaj}</em><b>${esc(m.nz)}</b>${m.o ? `<small>Propozycja: ${esc(m.o)}</small>` : ''}</span></button>${on ? '' : `<button class="npas" data-np="${p.i}|${j}" aria-label="Nie pasuje" title="Nie pasuje">×</button>`}<details><summary>Przeczytaj</summary><p>${esc(m.tekst)}</p>${m.sk ? `<button class="link" data-sk="${esc(m.sk)}">Źródło i wersety</button>` : ''}</details></div>`; };
  const pkt = p => {
    if (p.info && !p.prop.some(m => wyb.has(kluczM(p.i, m)))) return P[p.i - 1]?.info ? '' : `<details class="wsk"><summary>Wskazówki dla mówcy</summary>${P.slice(p.i, P.findIndex((x, i) => i > p.i && !x.info) >>> 0).map(x => `<p>${esc(x.t)}</p>`).join('')}</details>`;
    const WW = p.prop.map((m, j) => [m, j]).filter(([m]) => !mowa.rodz || m.rodzaj === mowa.rodz), AK = WW.filter(([m]) => m.ak), W0 = WW.filter(([m]) => !m.ak), DW = W0.filter(([m]) => m.nz && !m.sk), SK = W0.filter(([m]) => m.sk), ws = mowa.rodz || mowa.wiecej['s' + p.i] ? SK.length : 3, L = W0.filter(([m]) => !m.nz), G = grupyM(p, L, m => wyb.has(kluczM(p.i, m)), mowa.wiecej[p.i] || 0), wid = G.reduce((a, g) => a + g.V.length, 0); if (naglowek(p) && !WW.length && !kafleH(p)) return '';
    return `<section class="pk ${p.i === mowa.tu ? 'tu' : ''}" data-pk="${p.i}">${naglowek(p) ? '' : `<h3>${esc(p.t)}</h3>`}${AK.length ? `<p class="bls ak">Do akapitu, który piszesz</p>${AK.map(x => (x[0].nz ? karta : poz)(p, ...x)).join('')}` : ''}${p.ogolny ? '' : kafleH(p)}${G.map(g => `${g.t && g.V.length ? `<p class="zdn">${esc(g.t)}</p>` : ''}${g.V.map((x, n) => (x[0].blisko && !g.V[n - 1]?.[0].blisko ? '<p class="bls">Może Cię zainspirować</p>' : '') + poz(p, ...x)).join('')}`).join('')}${DW.length ? `<p class="bls">Prawdziwe historie do tej części</p>${DW.map(x => karta(p, ...x)).join('')}` : ''}${SK.length ? `<p class="bls">Ze skarbca, żeby ożywić tę część</p>${SK.filter(([m], n) => n < ws || wyb.has(kluczM(p.i, m))).map(x => karta(p, ...x)).join('')}${SK.length > ws ? `<button class="link" data-wi="s${p.i}">Więcej ze skarbca (${SK.length - ws})</button>` : ''}` : ''}<div class="mo2">${!wid && !DW.length && !SK.length && !AK.length && !naglowek(p) ? '<p class="bls">Nie mam tu żadnej myśli. Stuknij hasło wyżej albo poszukaj innego.</p>' : ''}${L.length > wid ? `<button class="link" data-wi="${p.i}">Pokaż więcej (${L.length - wid})</button>` : ''}</div></section>`;
  };
  const CZ = [[null, []]]; for (const p of P) naglowek(p) ? CZ.push([p, [p]]) : CZ.at(-1)[1].push(p); const wCz = CZ.slice(1).filter(([h, L]) => !(h.ogolny && mowa.rodz && !h.prop.some(m => m.rodzaj === mowa.rodz)));
  const licz = L => { const s = new Set(L.map(p => p.i)), n = [...wyb.values()].filter(w => s.has(w.i)).length, d = L.reduce((n, p) => n + p.prop.filter(m => !m.blisko && (!mowa.rodz || m.rodzaj === mowa.rodz)).length, 0); const lu = L.reduce((n, p) => n + p.prop.filter(m => m.blisko && (!mowa.rodz || m.rodzaj === mowa.rodz)).length, 0); return [d || !lu ? odm(d, 'myśl', 'myśli', 'myśli') : '', lu && lu.toLocaleString('pl-PL') + ' do inspiracji', n && 'w kartce: ' + n].filter(Boolean).join(' · '); };
  const czesc = ([h, L]) => { const o = mowa.otw.has(h.t); return `<section class="czm ${o ? 'otw' : ''}" data-cz="${h.i}"><button class="czh" data-ot="${h.i}" aria-expanded="${o}"><span><b>${esc(h.t)}</b><small>${licz(L)}</small></span><i>›</i></button>${o ? L.map(pkt).join('') : ''}</section>`; };
  a.innerHTML = `<div class="mlg"><b>Myśli</b><small>Stuknij, a wstawię do kartki</small><button class="iks" data-c="zamknij" aria-label="Zamknij myśli">×</button><div class="oz2"><button class="zw" data-c="akapit">Pomysły do akapitu</button><button class="zw" data-c="ozyw">Ożyw ten akapit</button></div><div class="mo2 tem">${['', ...RODZ].map(x => `<button class="prop ${mowa.rodz === x ? 'on' : ''}" aria-pressed="${mowa.rodz === x}" data-ro="${x}">${{'': 'Wszystko', 'Przykład': 'Przykłady', 'Doświadczenie': 'Doświadczenia', 'Perełka': 'Perełki', Werset: 'Wersety', 'Myśl': 'Myśli', 'Przysłowie': 'Przysłowia', Historia: 'Historie', Humor: 'Humor', 'Porównanie': 'Porównania', Ciekawostka: 'Ciekawostki', 'Słowo': 'Greka i hebrajski', Figura: 'Figury mowy', Wydarzenie: 'Wydarzenia', 'Życiorys': 'Życiorysy'}[x]}</button>`).join('')}</div></div><div class="mln">${bezTematow()}${CZ[0][1].map(pkt).join('')}${wCz.map(czesc).join('')}</div>`;
  const l = a.querySelector('.mln'); l.scrollTop = sc; if (doTu !== undefined) { const e = l.querySelector(`[data-pk="${doTu}"]`) || l.querySelector(`[data-cz="${doTu}"]`); if (e) l.scrollTop += e.getBoundingClientRect().top - l.getBoundingClientRect().top - (e.matches('.pk') ? e.closest('.czm')?.querySelector('.czh').offsetHeight || 0 : 0); }
}
/* Do własnych słów: bierze akapit, w którym stoi kursor, i szuka do niego w całej bazie. */
async function pomyslyAkapitu() {
  const k = zywa(), b = k && kursorB(k), t = b && !jestNag(b) ? b.textContent.replace(/\s+/g, ' ').trim() : ''; if (ileSlow(t) < 3) return dymek('Postaw kursor w akapicie, do którego szukasz pomysłu.');
  const M = mowa, h = naglowekPrzed(b), nr = h?.dataset.pp, i = nr !== undefined ? +nr : (M.P.find(p => p.ogolny) || M.P[0]).i, p = M.P[i];
  const R = await api('/api/dobierz', {tytul: [M.tytul, h && nr !== undefined ? h.textContent : ''].filter(Boolean).join('. '), tekst: t, nie: M.nie, id: M.id}), W = R.flatMap(x => x.prop); if (mowa !== M) return;
  const S = silnik.pomysly([{t, n: ''}], M.tytul, {nie: new Set(M.nie.map(normS)), razem: 8})[0], N = [...W.filter(m => !m.nz && !m.blisko).slice(0, 5), ...W.filter(m => m.nz && !m.sk).slice(0, 1), ...S], byly = new Set();
  const L = N.filter(m => !byly.has(m.tekst) && byly.add(m.tekst)).map(m => ({...m, ak: 1})); if (!L.length) return dymek('Do tego akapitu nic nie znalazłem. Dopisz jeszcze jedno zdanie.');
  // Ta sama myśl nie stoi w panelu dwa razy: znika z miejsca, w którym była, chyba że jest już w kartce.
  const zazn = new Set([...M.wyb.values()].map(w => w.tekst)), nowe = L.filter(m => !zazn.has(m.tekst)); for (const x of M.P) x.prop = x.prop.filter(m => zazn.has(m.tekst) || !m.ak && !byly.has(m.tekst)); p.prop.unshift(...nowe); if (naglowek(p)) M.otw.add(p.t);
  M.rodz = ''; M.tu = i; rysMysli(i); const e = $('#mysli .ak'), l = $('#mysli .mln'); if (e) l.scrollTop += e.getBoundingClientRect().top - l.getBoundingClientRect().top - 60;
}
async function mysliKlik(e) {
  const b = e.target.closest('button'), x = b?.dataset; if (!b || !mowa) return; const {P, wyb} = mowa;
  if (x.c === 'zamknij') return szuflada(false); if (x.wk) return kopieOkno(); if (x.ro !== undefined) { mowa.rodz = x.ro; return rysMysli(mowa.tu); }
  if (x.ot) { const h = P[+x.ot].t; mowa.otw.has(h) ? mowa.otw.delete(h) : mowa.otw.add(h); rysMysli(); const l = $('#mysli .mln'), s = l.querySelector(`[data-cz="${x.ot}"]`), g = l.getBoundingClientRect().top; if (s.getBoundingClientRect().top < g) l.scrollTop += s.getBoundingClientRect().top - g; return; }
  if (x.np) {
    const [i, j] = x.np.split('|').map(Number), p = P[i], [m] = p.prop.splice(j, 1), M = mowa; M.nie = [...M.nie, m.tekst];
    // Gdy pod punktem robi się pusto, dokładam następne myśli, które do niego pasują i nie stoją jeszcze gdzie indziej.
    if (p.prop.length < 3) { const N = await api('/api/dobierz', {tytul: M.tytul, tekst: M.tekst, nie: M.nie, id: M.id, zapas: 1}), q = N.find(x => x.t === p.t && !!x.ogolny === !!p.ogolny), jest = new Set([...P.flatMap(x => x.prop.map(y => y.tekst)), ...M.nie]); for (const x of [...q?.prop || [], ...q?.zapas || []]) { if (p.prop.length >= 3) break; if (!jest.has(x.tekst)) { jest.add(x.tekst); const {z, ...y} = x; p.prop.push({...y, blisko: 1}); } } }
    rysMysli(); mowaZap();
    return dymek('Ta myśl nie wróci do tego przemówienia', () => { M.nie = M.nie.filter(t => t !== m.tekst); p.prop.splice(j, 0, m); if (mowa === M) { rysMysli(); mowaZap(); } });
  }
  if (x.c === 'akapit') return pomyslyAkapitu(); if (x.c === 'ozyw') return ozywAkapit(); if (x.sk) return skarbOkno(x.sk);
  if (x.wi) { mowa.wiecej[x.wi] = (mowa.wiecej[x.wi] || 0) + 1; return rysMysli(); }
  if (x.h) { const [i, j] = x.h.split('|').map(Number), h = P[i].has[j]; mowa.tu = i; await zapisz(); return pokazHaslo({i, q: h.q, nazwa: h.nazwa, w: h.w, ey: $('#edytor').scrollTop}); }
  if (x.w) { const [i, j] = x.w.split('|').map(Number), m = P[i].prop[j], k = kluczM(i, m); if (wyb.has(k)) await zdejmijMysl(k); else { await wstawMysl(i, m); if (!szeroki()) dymek('Wstawione do kartki'); } rysMysli(); }
}

/* Werset wpisany w notatce albo w przemówieniu, np. „mt 12:41”. Sam w wierszu: treść wchodzi po krótkiej przerwie w pisaniu albo od razu po Enterze. Cofnięcie zostawia sam skrót.
   W środku zdania obok kursora pojawia się przycisk, a na Macu wystarczy Tab. Bez tego wpis zostaje zwykłą wzmianką. */
let wstW = null, wstNr = 0, wstBrak = false;
const schowajWst = () => { wstNr++; wstW = null; const e = document.getElementById('wstw'); if (e) e.hidden = true; };
function wersetPrzed() {
  const s = getSelection(), t = document.getElementById('tresc'); if (!t || !s.rangeCount || !s.isCollapsed || !t.contains(s.anchorNode)) return null;
  const e = s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement, b = e.closest('p,li,h2,h3,blockquote,div'), blok = b && t.contains(b) ? b : t, r = document.createRange(); r.setStart(blok, 0); r.setEnd(s.anchorNode, s.anchorOffset);
  const przed = r.toString().replace(/\u00a0/g, ' ').split('\n').at(-1), m = przed.match(/(?:[^\s(„"\[]+\s+){0,4}[^\s(„"\[]*\d$/u); if (!m || !/[:,.]\d|\d[-–]\d/.test(m[0])) return null;
  for (let q = m[0]; q; q = q.replace(/^\S+\s*/, '')) { const w = wersetZ(q.replace(/^(\d)(?=\p{L})/u, '$1 ')); if (w && w.W?.length && /\p{L}/u.test(q)) return {w, q, sam: przed.trim() === q.trim() && !blok.textContent.replace(/\u00a0/g, ' ').slice(r.toString().length).trim()}; if (!/\s/.test(q)) break; }
  return null;
}
async function wersetDoTresci(w) {
  const L = []; for (const x of w.W.slice(0, 20)) { const t = await Biblia.werset(w.b, w.c, x); if (t) L.push([x, t.t.replace(/\*/g, '').replace(/\s+/g, ' ').trim()]); }
  return L.length ? L.map(([x, t]) => (L.length > 1 ? `(${x}) ` : '') + t).join(' ') : '';
}
/* Wstawiony werset: treść w cudzysłowie, akapit z kreską z boku. Cudzysłowy, które są w samym wersecie, zmieniają się na «», żeby się nie myliły z zewnętrznymi. */
const cytW = t => {
  let g = 0, brak = 0, para = -1; for (let i = 0; i < t.length; i++) if (t[i] === '„') g++; else if (t[i] === '”') { if (g) { if (!--g && t[0] === '„' && para < 0) para = i; } else brak++; }
  if (t[0] === '„' && (para < 0 || para === t.length - 1)) { t = t.slice(1); if (para > 0) t = t.slice(0, -1); else g--; } if (brak && t.at(-1) === '”') { t = t.slice(0, -1); brak--; }
  return '„' + '«'.repeat(brak) + t.replace(/„/g, '«').replace(/”/g, '»') + '»'.repeat(Math.max(0, g)) + '”';
}, htmlW = (w, t) => `<b>${esc(w.nazwa)}</b> ${esc(cytW(t))}`;
/* Własna myśl pisana zaraz za wersetem idzie do nowego akapitu, bez kreski. */
const zaWersetem = () => { const s = getSelection(); if (!s.rangeCount || !s.isCollapsed) return null; const e = s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement, b = e?.closest?.('#tresc p.werT'); if (!b) return null; const r = document.createRange(); r.selectNodeContents(b); r.setStart(s.anchorNode, s.anchorOffset); return !r.toString().trim() && b.textContent.trim().endsWith('”') ? b : null; };
const bezKreski = () => { const s = getSelection(), e = s.anchorNode?.nodeType === 1 ? s.anchorNode : s.anchorNode?.parentElement, b = e?.closest?.('#tresc p.werT'); if (b && !blokWer(b)) b.removeAttribute('class'); };
document.addEventListener('beforeinput', e => {
  if (e.target.id !== 'tresc' || e.inputType !== 'insertText' || e.isComposing || !e.data || /^[.,;:!?)]/.test(e.data) || !zaWersetem()) return;
  if (!e.cancelable) return; e.preventDefault(); document.execCommand('insertParagraph'); bezKreski(); if (document.queryCommandState('bold')) document.execCommand('bold'); if (e.data.trim()) document.execCommand('insertText', false, e.data);
});
document.addEventListener('input', e => {
  if (e.target.id !== 'tresc') return; bezKreski();
  // Po skasowaniu całego tekstu przeglądarka pisałaby dalej pogrubieniem albo kursywą z tego, co skasowano.
  const t = e.target; if (/^delete/.test(e.inputType || '') && !t.textContent.trim()) setTimeout(() => { if (t.isConnected && !t.textContent.trim() && document.activeElement === t) for (const k of ['bold', 'italic', 'underline']) if (document.queryCommandState(k)) document.execCommand(k); });
});
/* Porządki w tekście po wklejeniu i po przerwie w pisaniu: literówki i treść wersetów. Werset ze środka zdania dostaje treść pod akapitem, żeby zdanie zostało całe.
   Wersety w nawiasie i w cudzysłowie zostają same. Co raz wstawiono, a potem usunięto, nie wraca. */
let tPorz = 0; const porzM = new WeakMap(), porzCz = () => { try { return JSON.parse(localStorage.getItem('porzadki') || '{}'); } catch { return {}; } };
const porzN = n => { if (!porzM.has(n)) { const z = n.guid && porzCz()[n.guid]; porzM.set(n, {stop: !!z?.s, w: new Set(z?.w)}); } return porzM.get(n); };
const porzZap = n => { const d = () => { if (!n.guid) return false; const m = porzN(n), P = porzCz(); delete P[n.guid]; P[n.guid] = {s: +m.stop, w: [...m.w]}; try { localStorage.setItem('porzadki', JSON.stringify(Object.fromEntries(Object.entries(P).slice(-80)))); } catch {} return true; }; if (!d()) setTimeout(d, 2500); };
const wersetySame = () => { try { return localStorage.getItem('wersety') !== '0'; } catch { return true; } };
const blokiT = t => [...t.querySelectorAll('p,li,h2,h3,blockquote')].filter(b => !b.querySelector('p,li,h2,h3')), duzeKs = t => t.replace(/(?<![\p{L}\p{N}])((?:[123] ?)?)(\p{Ll}\p{L}{1,14})(?=\.? ?\d{1,3}:\d)/gu, (c, a, k) => { const K = k[0].toUpperCase() + k.slice(1); return !/^(na|do|od|po|za|ok|o)$/.test(k) && ksiega(a + K) ? a + K : c; });
const blokWer = b => { const g = b.querySelector('b'), n = g?.textContent.trim(); return n && b.textContent.trim().startsWith(n) && b.textContent.trim().length > n.length + 5 ? wersetZ(n)?.nazwa : ''; };
async function wersetyPod(B, t, reczne) {
  if (!await Biblia.wez().catch(() => null)) return reczne && B.some(b => wersetyW(duzeKs(b.textContent)).length) ? -1 : 0;
  const n = akt, byl = porzN(n).w, jest = new Set(blokiT(t).map(blokWer).filter(Boolean)), Z = [];
  for (const b of B) {
    if (blokWer(b)) { if (b.nodeName !== 'P' || b.className) continue; const w = wersetZ(b.querySelector('b').textContent.trim()), tx = await wersetDoTresci(w); if (akt !== n) return 0; if (tx && b.textContent.replace(/\s+/g, ' ').trim() === w.nazwa + ' ' + tx && !(getSelection().rangeCount && b.contains(getSelection().anchorNode))) { b.innerHTML = htmlW(w, tx); b.className = 'werT'; } continue; }
    const x = duzeKs(b.textContent.replace(/\u00a0/g, ' ')), s = getSelection(); let kur = -1; if (s.rangeCount && b.contains(s.anchorNode)) { const r = document.createRange(); r.setStart(b, 0); r.setEnd(s.anchorNode, s.anchorOffset); kur = r.toString().length; }
    for (const w of wersetyW(x)) {
      if (!reczne && (byl.has(w.nazwa) || kur >= w.i && kur <= w.k) || jest.has(w.nazwa) || w.W.length > 8 || x.slice(0, w.i).lastIndexOf('(') > x.slice(0, w.i).lastIndexOf(')') || x.slice(0, w.i).lastIndexOf('„') > x.slice(0, w.i).lastIndexOf('”')) continue;
      jest.add(w.nazwa); Z.push([b, w, x.trim() === x.slice(w.i, w.k).trim()]);
    }
  }
  if (!reczne && Z.length > 8) return 0; let ile = 0; const kon = new Map();
  for (const [b, w, sam] of Z) {
    const tx = await wersetDoTresci(w); if (akt !== n || !b.isConnected) return ile; if (!tx) continue; const h = htmlW(w, tx); byl.add(w.nazwa); ile++;
    if (sam) { const s = getSelection(), tu = s.rangeCount && b.contains(s.anchorNode); b.innerHTML = h; if (b.nodeName === 'P') b.className = 'werT'; if (tu) s.collapse(b, b.childNodes.length); continue; }
    const p = document.createElement('p'); p.className = 'werT'; p.innerHTML = h; (kon.get(b) || b.closest('ul,ol') || b).after(p); kon.set(b, p);
  }
  if (ile) porzZap(n); return ile;
}
async function porzadkujT(reczne, wszystko) {
  const t = document.getElementById('tresc'), n = akt; if (!t || !n || !reczne && (porzN(n).stop || n.stronaTematu)) return; let B = blokiT(t);
  if (!wszystko) { const s = getSelection(); if (!s.rangeCount || !s.isCollapsed || !t.contains(s.anchorNode)) return; const b = B.find(x => x.contains(s.anchorNode)); B = b ? [b, B[B.indexOf(b) - 1]].filter(Boolean) : []; }
  const h = t.innerHTML; let ile = 0, wer = 0; if (reczne || poprawiaSam()) for (const b of B.length ? B : wszystko ? [t] : []) ile += await poprawNotatke(b, true); if (akt !== n) return;
  for (const b of B) { const W = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); while (W.nextNode()) { const d = W.currentNode, x = duzeKs(d.data); if (x !== d.data) for (let i = 0; i < x.length; i++) if (x[i] !== d.data[i]) d.replaceData(i, 1, x[i]); } }
  if (reczne || wersetySame()) wer = await wersetyPod(B, t, reczne); if (akt !== n) return; swiecP(); if (t.innerHTML === h) { if (reczne) dymek(wer < 0 ? 'Nie mam tu treści Biblii. Wczytaj ją w zakładce Biblia.' : 'Nie widzę tu błędów, które umiem poprawić na pewno'); return; }
  zmiana(); if (reczne || wer > 0 || ile > 2) dymek([ile && 'Poprawione słowa: ' + ile, wer > 0 && 'Wstawione wersety: ' + wer].filter(Boolean).join('. ') || 'Poprawione', () => { if ($('#tresc') !== t) return; porzN(n).stop = true; porzZap(n); t.innerHTML = h; zmiana(); dymek('Przywrócono tekst'); });
}
/* W świeżej notatce porządki obejmują całość, w starszej tylko akapit, w którym się pisze. */
const swiezaN = n => !n.guid || Date.now() - czas(n.utworzono) < 2 * 864e5;
document.addEventListener('input', e => { clearTimeout(tPorz); if (e.target.id !== 'tresc' || !/^insert(Text|Paragraph|LineBreak)$/.test(e.inputType)) return; const n = akt; tPorz = setTimeout(() => { if (akt === n && naWierzchu()) bezp(porzadkujT)(false, swiezaN(n)); }, 1900); });
const poCofnieciu = () => { clearTimeout(tPorz); clearTimeout(tWst2); if (akt) { porzN(akt).stop = true; porzZap(akt); } if (wstOst) wstNie.add(wstOst); };
async function sprawdzWerset() {
  const p = wersetPrzed(); if (!p) return schowajWst(); const nr = ++wstNr, d = await Biblia.wez().catch(() => null); if (nr !== wstNr) return; if (!d && wstBrak) return;
  const t = d ? await wersetDoTresci(p.w) : ''; if (nr !== wstNr || d && !t) return; const s = getSelection(); if (!s.rangeCount) return; wstW = d ? {...p, t} : null;
  let e = document.getElementById('wstw'); if (!e) { e = document.createElement('button'); e.id = 'wstw'; e.onpointerdown = z => z.preventDefault(); e.onclick = () => { if (wstW) return wstawWerset(); wstBrak = true; schowajWst(); document.querySelector('[data-ek=biblia]')?.click(); }; document.body.append(e); }
  e.innerHTML = d ? `<b>Wstaw ${esc(p.w.nazwa)}</b>${naMacu ? `<kbd>${p.sam ? 'Enter' : 'Tab'}</kbd>` : ''}<small>${esc(t.length > 90 ? t.slice(0, 90) + '…' : t)}</small>` : '<b>Nie mam tu treści Biblii</b><small>Wczytaj ją w zakładce Biblia.</small>'; e.hidden = false;
  const r = s.getRangeAt(0).cloneRange(); let k = r.getBoundingClientRect(); if (!k.height) k = (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement).getBoundingClientRect(); const v = window.visualViewport, dol = (v ? v.offsetTop + v.height : innerHeight) - 8;
  e.style.left = Math.max(10, Math.min(k.left - 20, innerWidth - e.offsetWidth - 10)) + 'px'; e.style.top = (k.bottom + 8 + e.offsetHeight > dol ? Math.max(8, k.top - e.offsetHeight - 8) : k.bottom + 8) + 'px';
}
function wstawWerset(nowy) {
  const p = wersetPrzed(), g = wstW; if (!p || !g || p.w.nazwa !== g.w.nazwa) return false; const s = getSelection(); let ile = p.q.length; schowajWst();
  // Zaznacza sam wpisany skrót, żeby treść weszła w jego miejsce i dała się cofnąć jednym krokiem.
  const t = document.getElementById('tresc'), W = document.createTreeWalker(t, NodeFilter.SHOW_TEXT), T = []; while (W.nextNode()) T.push(W.currentNode); const kon = s.getRangeAt(0), r = document.createRange(); r.setStart(t, 0); r.setEnd(kon.endContainer, kon.endOffset);
  let i = T.indexOf(kon.endContainer), o = kon.endOffset; if (i < 0) { i = T.findLastIndex(x => r.comparePoint(x, x.length) <= 0); if (i < 0) return false; o = T[i].length; } while (ile > o && i > 0) { ile -= o; o = T[--i].length; } r.setStart(T[i], Math.max(0, o - ile)); s.removeAllRanges(); s.addRange(r);
  document.execCommand('insertHTML', false, p.sam ? htmlW(g.w, g.t) : `${esc(g.w.nazwa)}: ${esc(cytW(g.t))}`);
  if (p.sam) { const e = getSelection().anchorNode, b = (e?.nodeType === 1 ? e : e?.parentElement)?.closest('#tresc p'); if (b && blokWer(b)) b.className = 'werT'; }
  if (nowy) { document.execCommand('insertParagraph'); bezKreski(); if (document.queryCommandState('bold')) document.execCommand('bold'); } return true;
}
let tWst = 0, tWst2 = 0, wstNie = new Set();
const wstSam = async t => { if (t !== document.getElementById('tresc') || !wersetySame()) return; const p = wersetPrzed(); if (!p?.sam || !naWierzchu() || wstNie.has(p.w.nazwa)) return; if (!wstW) await sprawdzWerset(); if (wstW?.sam && wstawWerset()) wstOst = p.w.nazwa; };
let wstOst = ''; const naWierzchu = () => document.activeElement?.id === 'tresc';
document.addEventListener('input', e => { if (e.target.id !== 'tresc') return; clearTimeout(tWst); wstNr++; const el = document.getElementById('wstw'); if (el && !el.hidden) { el.hidden = true; } wstW = null; tWst = setTimeout(sprawdzWerset, 160);
  clearTimeout(tWst2); if (e.inputType === 'insertText' && !e.isComposing) tWst2 = setTimeout(wstSam, 1400, e.target); });
document.addEventListener('keydown', e => {
  if (e.target.id !== 'tresc' || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape' && wstW) { e.preventDefault(); return schowajWst(); }
  if (e.shiftKey || e.key !== 'Enter' && e.key !== 'Tab') return; const p = wersetPrzed(); if (!p || e.key === 'Enter' && !p.sam || e.key === 'Tab' && !Biblia.d && !wstW) return; clearTimeout(tWst2);
  const enter = e.key === 'Enter'; if (wstW) { e.preventDefault(); e.stopPropagation(); wstawWerset(enter); return; }
  e.preventDefault(); e.stopPropagation(); clearTimeout(tWst); sprawdzWerset().then(() => { if (wstawWerset(enter) || !enter) return; document.execCommand('insertParagraph'); if (!Biblia.d) dymek('Nie mam tu treści Biblii. Wczytaj ją w zakładce Biblia.'); });
}, true);
document.addEventListener('scroll', () => { if (wstW) schowajWst(); }, {passive: true, capture: true}); document.addEventListener('focusout', e => { if (e.target.id === 'tresc') { clearTimeout(tWst); clearTimeout(tWst2); schowajWst(); } });
document.addEventListener('pointerdown', e => { if (!e.target.closest?.('#wstw')) schowajWst(); });
