'use strict';
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const norm = s => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, '').trim();
const data = s => { const d = new Date((s || '').replace(/([+-]\d\d)(\d\d)$/, '$1:$2')); return isNaN(d) ? '' : d.toLocaleDateString('pl-PL', {day: 'numeric', month: 'short', year: 'numeric'}); };
const odm = (n, a, b, c) => n.toLocaleString('pl-PL') + ' ' + (n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c);
const notatek = n => odm(n, 'notatka', 'notatki', 'notatek');
let stan = {}, filtr = {widok: 'wszystkie'}, akt = null, lista = [], razem = 0, zakl = 'tematy', otwDz = '', otwSek = -1, ostTemat = '', zazn = null, czekaj = null, zapisuje = Promise.resolve(), nrListy = 0;

let silnik = null;
const api = (url, body) => silnik.api(url, body);
const zrob = (co, d = {}) => api('/api/do/' + co, d);
function dymek(t, cofnij) {
  const e = $('#dymek'); e.textContent = t; clearTimeout(e.t);
  if (cofnij) { const b = document.createElement('button'); b.textContent = 'Cofnij'; b.onclick = bezp(async () => { const w = await zrob('cofnij'); dymek('Cofnięto: ' + w.opis); await odswiez(); if (EKRANY[filtr.widok]) EKRANY[filtr.widok](); else if (akt) otworz(akt.guid); }); e.append(b); }
  e.className = 'on'; e.t = setTimeout(() => e.className = '', cofnij ? 12000 : 4500);
}
const bezp = f => async (...a) => { try { return await f(...a); } catch (e) { dymek(e.message); } };

const trzebaKopii = () => stan.zmiany > 0 && Date.now() - (Date.parse(stan.wlasna) || 0) > 7 * 864e5;

/* ---- panel boczny ---- */
async function odswiez(tylkoStan) { stan = await api('/api/stan'); bok(); if (!tylkoStan) await wczytaj(); }
const przyc = (tekst, ile, f, on, cls = '') => `<button class="${on ? 'on' : ''} ${cls}" data-f="${esc(JSON.stringify(f))}"><span>${esc(tekst)}</span><i>${ile.toLocaleString('pl-PL')}</i></button>`;
const tematow = n => odm(n, 'temat', 'tematy', 'tematów'), podtematow = n => odm(n, 'podtemat', 'podtematy', 'podtematów');
const temat = id => { for (const p of stan.drzewo || []) for (const g of p.g) if (g.id === id) return {...g, pien: p}; };
/* Jeden dział w panelu. Zwinięty mówi, co jest w środku, a gdy jesteś w jednym z jego tematów, także w którym. */
const dzialP = (id, nazwa, ile, wsrodku, tu, srodek) => { const o = otwDz === id; return `<section class="dz ${o ? 'otw' : ''} ${tu ? 'tu' : ''}"><button data-dz="${esc(id)}" aria-expanded="${o}"><span><b>${esc(nazwa)}</b>${o ? '' : `<small>${tu ? '<em>Jesteś tu: ' + esc(tu) + '</em>' : esc(wsrodku)}</small>`}</span><i>${ile}</i></button>${o ? `<div class="pod">${srodek()}</div>` : ''}</section>`; };
const tematP = g => { const on = filtr.gal === g.id; return `<button class="${on ? 'on' : ''}" ${on ? 'aria-current="page"' : ''} data-gal="${g.id}"><span>${esc(g.nazwa)}</span><i>${(g.pewne + g.prop).toLocaleString('pl-PL')}</i></button>` + (on ? spisP(g) : ''); };
/* Działy otwartej strony. Dział z podtematami rozwija się po dotknięciu. */
function spisP(g) {
  let h = '', sek = -1; const ile = i => { let n = 0; while (g.spis[i + 1 + n]?.[0] === 3) n++; return n; };
  g.spis.forEach(([p, t], i) => { if (p === 2) { sek = i; const n = ile(i); h += `<button data-gal="${g.id}" data-nr="${i}" ${n ? `aria-expanded="${otwSek === i}"` : ''}><span>${esc(t)}</span>${n ? `<i>${podtematow(n)}</i>` : ''}</button>`; } else if (sek === otwSek) h += `<button class="pt" data-gal="${g.id}" data-nr="${i}"><span>${esc(t)}</span></button>`; });
  return h && `<div class="spisp" aria-label="Na tej stronie">${h}</div>`;
}
function szukajTematu(f) {
  let ile = 0, h = ''; const ma = t => norm(t).includes(f);
  for (const p of stan.drzewo) {
    let x = ''; for (const g of p.g) { const S = g.spis.map((s, i) => [...s, i]).filter(([poz, t]) => poz === 3 && ma(t)); if (!S.length && !ma(g.nazwa) && !ma(p.nazwa)) continue; ile++;
      x += `<button class="${filtr.gal === g.id ? 'on' : ''}" data-gal="${g.id}"><span>${esc(g.nazwa)}</span></button>` + (S.length ? `<div class="spisp">${S.map(([, t, i]) => `<button class="pt" data-gal="${g.id}" data-nr="${i}"><span>${esc(t)}</span></button>`).join('')}</div>` : ''); }
    if (x) h += `<section class="dz"><h3>${esc(p.nazwa)}</h3><div class="pod">${x}</div></section>`;
  }
  return ile ? h : '<p class="brak">Nie ma takiego tematu. Słów z treści notatek szukaj w polu „Szukaj” nad listą.</p>';
}
function bok() {
  document.body.classList.toggle('gotowe', !!stan.gotowe); if (!stan.gotowe) { $('#widoki').innerHTML = $('#drzewo').innerHTML = ''; return; }
  const l = stan.licz, widoki = w => w.map(([k, n]) => przyc(n, l[k], {widok: k}, filtr.widok === k)).join('');
  $('#widoki').innerHTML = widoki([['wszystkie', 'Wszystkie'], ['przypiete', 'Przypięte']]);
  for (const z of ZAKL) { const b = $('#z-' + z); b.className = zakl === z ? 'on' : ''; b.setAttribute('aria-pressed', zakl === z); }
  const f = norm($('#filtr').value); let h = '';
  $('#filtr').placeholder = {tematy: 'Znajdź temat lub podtemat', etykiety: 'Znajdź etykietę', zrodla: 'Znajdź księgę lub publikację'}[zakl]; $('#filtr').setAttribute('aria-label', $('#filtr').placeholder);
  if (zakl === 'tematy') h = f ? szukajTematu(f) : stan.drzewo.map(p => dzialP(p.id, p.nazwa, tematow(p.g.length), p.g.map(g => g.nazwa).join(', '), p.g.find(g => g.id === filtr.gal)?.nazwa, () => p.g.map(tematP).join(''))).join('') + `<button class="${filtr.gal === '?' ? 'on' : ''}" data-f="${esc(JSON.stringify({gal: '?', nazwa: 'Bez rozpoznanego tematu'}))}"><span>Bez rozpoznanego tematu</span><i>${stan.nieznane.toLocaleString('pl-PL')}</i></button>`;
  else if (zakl === 'etykiety') {
    const et = t => przyc(t.nazwa.trim(), t.ile, {tag: t.nazwa}, filtr.tag === t.nazwa);
    if (f) h = stan.tagi.filter(t => norm(t.nazwa).includes(f)).map(et).join('') || '<p class="brak">Nie ma takiej etykiety.</p>';
    else for (const d of stan.dzialy) {
      const t = stan.tagi.filter(t => t.dzial === d).sort((a, b) => b.ile - a.ile); if (!t.length) continue;
      h += dzialP('e:' + d, d, odm(t.length, 'etykieta', 'etykiety', 'etykiet'), t.slice(0, 8).map(t => t.nazwa.trim()).join(', '), filtr.dzial === d ? 'cały dział' : t.find(t => t.nazwa === filtr.tag)?.nazwa.trim(), () => `<button class="${filtr.dzial === d ? 'on' : ''}" data-f="${esc(JSON.stringify({dzial: d}))}"><span>Cały dział</span></button>` + t.map(et).join(''));
    }
  } else {
    const b = stan.biblia.filter(k => !f || norm(k.nazwa).includes(f)), p = stan.publikacje.filter(k => !f || norm(k.nazwa).includes(f));
    h = b.map(k => przyc(k.nazwa, k.ile, {ks: k.nr, nazwa: k.nazwa}, filtr.ks === k.nr) + (filtr.ks === k.nr ? `<div class="rozdz">${k.rozdz.map(([r, i]) => `<button class="${filtr.roz === r ? 'on' : ''}" title="${notatek(i)}" data-f="${esc(JSON.stringify({ks: k.nr, roz: r, nazwa: k.nazwa + ' ' + r}))}">${r}</button>`).join('')}</div>` : '')).join('') + '<hr>' + p.map(k => przyc(k.nazwa, k.ile, {pub: k.k, nazwa: k.nazwa}, filtr.pub === k.k)).join('');
  }
  if (!f) h += `<div class="inne">${widoki([['bez', 'Bez etykiety'], ['puste', 'Puste'], ['kosz', 'Kosz']])}</div>`;
  $('#drzewo').innerHTML = h; for (const b of document.querySelectorAll('[data-ek]')) { const o = b.dataset.ek === (['nowe', 'praca', 'ai'].includes(filtr.widok) ? 'przeglad' : EKRANY[filtr.widok] && filtr.widok !== 'porzadki' ? filtr.widok : 'lista'); b.classList.toggle('on', o); o ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); }
  $('#stare-stan').textContent = !stan.stare.ile ? 'nie ma' : (stan.stare.schowane ? 'schowane: ' : 'widoczne: ') + stan.stare.ile.toLocaleString('pl-PL');
  $('#jw-stan').textContent = stan.zmiany ? odm(stan.zmiany, 'zmiana czeka', 'zmiany czekają', 'zmian czeka') + ' na przeniesienie' : 'Kopia z ' + data(stan.kopia);
  if (stan.gotowe && trzebaKopii()) $('#jw-stan').textContent += '. Pora na kopię Notatnika';
}
const ZAKL = ['tematy', 'etykiety', 'zrodla'];
/* Otwiera temat: gotową stronę, a gdy jej nie ma, listę notatek. nr to numer nagłówka, do którego przewinąć. */
async function doTematu(id, nr) {
  const g = temat(id); if (!g) return; const h = nr === undefined ? null : g.spis[nr];
  if (filtr.gal !== id) otwSek = -1; otwDz = g.pien.id; ostTemat = id; if (h) { let i = nr; while (i > 0 && g.spis[i][0] !== 2) i--; otwSek = h[0] === 2 && otwSek === i ? -1 : i; }
  if (filtr.gal === id && akt && akt.guid === g.strona) { bok(); wejdz(); } else { await doGalezi(id, g.nazwa); if (g.strona) await otworz(g.strona); }
  if (h) { const e = $('#tresc')?.querySelectorAll('h2,h3')[nr]; if (e) $('#edytor').scrollTop += e.getBoundingClientRect().top - podSpisem() - 8; }
}
const pokazGdzie = () => $('#drzewo [aria-current],#drzewo .on')?.scrollIntoView({block: 'center'});
$('#bok').onclick = bezp(async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.dz) { const d = b.dataset.dz; otwDz = otwDz === d ? '' : d; bok(); const s = $('#drzewo .dz.otw'); if (s) $('#drzewo').scrollTop = s.offsetTop; const x = [...document.querySelectorAll('#drzewo [data-dz]')].find(x => x.dataset.dz === d); x?.focus({preventScroll: true}); return; }
  if (b.dataset.gal) { document.body.classList.remove('menu'); return doTematu(b.dataset.gal, b.dataset.nr === undefined ? undefined : +b.dataset.nr); }
  if (b.dataset.f) { await zapisz(); filtr = JSON.parse(b.dataset.f); $('#szukaj').value = ''; document.body.classList.remove('menu', 'nota', 'ekran'); powrot = ''; bok(); if (!akt) pusto(); await wczytaj(); }
});
$('#filtr').oninput = () => { bok(); $('#drzewo').scrollTop = 0; };
for (const z of ZAKL) $('#z-' + z).onclick = () => { zakl = z; $('#filtr').value = ''; bok(); $('#drzewo').scrollTop = 0; pokazGdzie(); };
$('#menu').onclick = e => { e.stopPropagation(); if (document.body.classList.toggle('menu')) pokazGdzie(); };
// composedPath, bo panel przerysowuje się przy dotknięciu i sam przycisk może już nie być w dokumencie.
document.addEventListener('click', e => { if (!e.composedPath().includes($('#bok'))) document.body.classList.remove('menu'); });

/* ---- lista ---- */
function param(od = 0, guidy) { const p = new URLSearchParams({q: $('#szukaj').value, sort: $('#sort').value, od}); for (const k of ['widok', 'gal', 'tag', 'dzial', 'ks', 'roz', 'pub']) if (filtr[k] !== undefined) p.set(k, filtr[k]); if (guidy) p.set('guidy', 1); if (zeStarymi && $('#szukaj').value.trim()) p.set('stare', 1); return p; }
let zeStarymi = false;
async function wczytaj(dalej) {
  if (!stan.gotowe) return;
  const nr = ++nrListy, w = await api('/api/lista?' + param(dalej ? lista.length : 0)); if (nr !== nrListy) return;
  lista = dalej ? lista.concat(w.notatki) : w.notatki; razem = w.razem;
  const nad = temat(filtr.gal)?.pien.nazwa || filtr.tag && stan.tagi.find(t => t.nazwa === filtr.tag)?.dzial; $('#skad').textContent = nad || ''; $('#skad').hidden = !nad;
  $('#gdzie').textContent = filtr.tag?.trim() || filtr.dzial || filtr.nazwa || {wszystkie: 'Wszystkie', przypiete: 'Przypięte', bez: 'Bez etykiety', puste: 'Puste', kosz: 'Kosz', porzadki: 'Wszystkie', drzewo: 'Wszystkie', przeglad: 'Wszystkie', nowe: 'Wszystkie', praca: 'Wszystkie', ai: 'Wszystkie'}[filtr.widok]; galazAkcje();
  $('#ile').textContent = notatek(razem) + (w.luzne ? ' – nie ma notatki ze wszystkimi słowami, pokazuję najbliższe' : '');
  rysuj(); if (!dalej) $('#wyniki').scrollTop = 0;
}
function podsw(t) {
  const sl = norm($('#szukaj').value).match(/[a-z0-9]{3,}/g); if (!sl) return esc(t);
  return t.split(/([\p{L}\p{N}]+)/u).map(c => sl.some(s => norm(c).startsWith(s.length > 6 ? s.slice(0, -2) : s.length > 4 ? s.slice(0, -1) : s)) ? `<mark>${esc(c)}</mark>` : esc(c)).join('');
}
const ciecie = t => t.length <= 70 ? t.length : (t.lastIndexOf(' ', 70) > 20 ? t.lastIndexOf(' ', 70) : 70);
function rysuj() {
  $('#wyniki').innerHTML = lista.map(n => `<button class="poz ${akt?.guid === n.guid && !zazn || zazn?.has(n.guid) ? 'on' : ''}" data-g="${esc(n.guid)}">${zazn ? `<small>${zazn.has(n.guid) ? '☑ zaznaczona' : '☐'}</small>` : ''}<b>${n.kolor ? `<span class="kol k${+n.kolor}"></span>` : ''}${podsw(n.tytul || n.skrot.slice(0, ciecie(n.skrot)) || 'Pusta notatka')}</b>${n.tytul && n.skrot ? `<p>${podsw(n.skrot)}</p>` : n.skrot.length > 70 ? `<p>${podsw(n.skrot.slice(ciecie(n.skrot)))}</p>` : ''}${n.pewna === false ? '<small class="propoz">propozycja</small>' : ''}${n.strona ? '<small class="propoz">Strona tematu</small>' : ''}<small>${esc([n.zrodlo, data(n.zmieniono)].filter(Boolean).join(' · '))}</small>${n.tagi.length ? `<small>${esc(n.tagi.map(t => t.trim()).join(', '))}</small>` : ''}</button>`).join('') || '<p class="male" style="padding:14px">Nic tu nie ma. Spróbuj krótszego słowa albo innego działu.</p>';
  if (stan.stare?.schowane && !zeStarymi && $('#szukaj').value.trim() && lista.length >= razem && (filtr.gal || ['wszystkie', 'bez', 'puste'].includes(filtr.widok))) $('#wyniki').insertAdjacentHTML('beforeend', '<button class="zw szer" data-stare="1">Szukaj też w starych notatkach</button>');
  const z = $('#zbiorcze'); z.hidden = !zazn; $('#zaznacz').textContent = zazn ? 'Zakończ zaznaczanie' : 'Zaznacz kilka'; $('#zaznacz').hidden = filtr.widok === 'kosz';
  if (zazn) z.innerHTML = `<button class="zw" data-z="wsz">Zaznacz ${razem}</button>` + (zazn.size ? `<button class="zw" data-z="tag">Dodaj etykietę (${zazn.size})</button><button class="zw" data-z="szkic">Zbierz w jeden szkic</button><button class="zw" data-z="kosz">Do kosza</button>` : '');
}
$('#wyniki').onclick = bezp(async e => {
  if (e.target.closest('[data-stare]')) { zeStarymi = true; return wczytaj(); }
  const g = e.target.closest('.poz')?.dataset.g; if (!g) return;
  if (zazn) { zazn.has(g) ? zazn.delete(g) : zazn.add(g); return rysuj(); }
  if (filtr.widok === 'kosz') return okno('<h2>Przywrócić notatkę?</h2><p>Wróci na swoje miejsce razem z etykietami.</p>', 'Przywróć', async () => { await zrob('przywroc', {guid: g}); await odswiez(); await otworz(g); });
  await otworz(g);
});
$('#wyniki').onscroll = bezp(async e => { const t = e.target; if (lista.length < razem && !t.w && t.scrollTop + t.clientHeight > t.scrollHeight - 500) { t.w = 1; try { await wczytaj(true); } finally { t.w = 0; } } });
let tSz; $('#szukaj').oninput = () => { if (!$('#szukaj').value) zeStarymi = false; clearTimeout(tSz); tSz = setTimeout(bezp(() => wczytaj()), 160); };
$('#sort').onchange = bezp(() => wczytaj());
$('#zaznacz').onclick = () => { zazn = zazn ? null : new Set(); rysuj(); };
$('#zbiorcze').onclick = bezp(async e => {
  const z = e.target.dataset.z, guidy = [...(zazn || [])]; if (!z) return;
  if (z === 'wsz') { zazn = new Set((await api('/api/lista?' + param(0, 1))).guidy); return rysuj(); }
  if (z === 'tag') return okno(`<h2>Etykieta dla ${guidy.length} zaznaczonych</h2><input id="ot" list="otl" aria-label="Etykieta"><datalist id="otl">${stan.tagi.map(t => `<option value="${esc(t.nazwa)}">`).join('')}</datalist>`, 'Dodaj', async () => { const n = $('#ot').value.trim(); if (!n) throw Error('Wpisz nazwę etykiety.'); await zrob('tag_wielu', {guidy, nazwa: n}); zazn = null; await odswiez(); dymek('Dodano etykietę „' + n + '”', 1); });
  if (z === 'kosz') { await zrob('usun_wiele', {guidy}); zazn = null; if (guidy.includes(akt?.guid)) { akt = null; pusto(); } await odswiez(); dymek('Przeniesiono do kosza: ' + guidy.length, 1); }
  if (z === 'szkic') {
    const w = await zrob('szkic', {guidy});
    const h = w.notatki.map(n => `<h2>${esc(n.tytul || n.zrodlo || 'Notatka')}</h2>${naHtml(n.tresc)}<p>Źródło: <a data-note="${esc(n.guid)}">${esc(n.zrodlo || n.tytul || 'notatka')}</a></p><p><br></p>`).join('');
    const d = document.createElement('div'); d.innerHTML = h; const r = await zrob('nowa', {tytul: 'Szkic z ' + guidy.length + ' notatek', tresc: naTekst(d), html: h}); zazn = null; await odswiez(); await otworz(r.guid);
  }
});

/* ---- treść: HTML <-> zwykły tekst dla JW Library ---- */
const naHtml = t => (t || '').split(/\r\n|\r|\n|\u2028/).map(l => `<p>${esc(l) || '<br>'}</p>`).join('');
const BLOK = /^(P|DIV|H1|H2|H3|BLOCKQUOTE|LI|UL|OL)$/;
function naTekst(k) {
  const lin = []; let cur = null;
  const dop = t => cur = (cur ?? '') + t, kon = () => { if (cur !== null) { lin.push(cur); cur = null; } };
  (function idz(w, gl) {
    for (const d of w.childNodes) {
      if (d.nodeType === 3) dop(d.data.replace(/\u00a0/g, ' ')); 
      else if (d.nodeName === 'BR') { if (d.nextSibling || cur === null) { cur ??= ''; if (d.nextSibling) kon(); } }
      else if (BLOK.test(d.nodeName)) {
        kon(); const li = d.nodeName === 'LI', lista = /^[UO]L$/.test(d.nodeName);
        if (li) { const r = d.parentNode; dop('  '.repeat(Math.max(0, gl - 1)) + (r.nodeName === 'OL' ? [...r.children].indexOf(d) + 1 + '. ' : r.className === 'zad' ? (d.className === 'ok' ? '☑ ' : '☐ ') : '• ')); }
        idz(d, gl + lista); kon();
      } else idz(d, gl);
    }
  })(k, 0); kon(); return lin.join('\n');
}
function oczysc(html) {  // tylko dozwolone znaczniki i atrybuty
  const zr = new DOMParser().parseFromString(html, 'text/html').body, ok = {B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', P: 'p', DIV: 'p', H1: 'h2', H2: 'h2', H3: 'h3', BLOCKQUOTE: 'blockquote', UL: 'ul', OL: 'ol', LI: 'li', BR: 'br', MARK: 'mark', A: 'a'};
  const wy = document.createElement('div');
  (function idz(z, d) {
    for (const w of z.childNodes) {
      if (w.nodeType === 3) { d.append(w.data); continue; } if (w.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(w.nodeName)) continue;
      let n = ok[w.nodeName]; const tlo = w.nodeName === 'SPAN' && KOL[w.style.backgroundColor];
      if (tlo) n = 'mark'; if (n === 'a' && !w.dataset.note) n = null; if (n === 'p' && [...w.children].some(c => BLOK.test(c.nodeName))) n = null;
      const st = w.nodeName === 'SPAN' && !tlo ? [...w.classList].filter(c => STYL.test(c)) : []; if (st.length) n = 'span';
      if (!n) { idz(w, d); continue; }
      const e = document.createElement(n); if (st.length) e.className = st.join(' ');
      if (n === 'mark') e.className = tlo || (/^c[1-4]$/.test(w.className) ? w.className : 'c1'); if (n === 'a') e.dataset.note = w.dataset.note;
      if (n === 'ul' && w.className === 'zad') e.className = 'zad'; if (n === 'li' && w.className === 'ok') e.className = 'ok';
      d.append(e); idz(w, e);
    }
  })(zr, wy); for (const p of wy.querySelectorAll('p')) if (!p.firstChild) p.remove(); return wy.innerHTML;
}
const STYL = /^(f-[a-z]{2}|r-[1-3]|k-[1-5])$/;
const KOL = {'rgb(255, 226, 122)': 'c1', 'rgb(185, 232, 176)': 'c2', 'rgb(180, 220, 247)': 'c3', 'rgb(249, 193, 214)': 'c4'}, BARWA = Object.fromEntries(Object.entries(KOL).map(([a, b]) => [b, a]));

/* ---- edytor ---- */
const NARZ = [['bold', '<b>B</b>', 'Pogrubienie (⌘B)'], ['italic', '<i>I</i>', 'Kursywa (⌘I)'], ['underline', '<u>U</u>', 'Podkreślenie (⌘U)'], ['h2', 'Nagłówek', 'Nagłówek'], ['h3', 'Podtytuł', 'Podtytuł'], ['p', 'Tekst', 'Zwykły tekst'], ['blockquote', 'Cytat', 'Cytat'], ['ul', '• Lista', 'Lista punktowana'], ['ol', '1. Lista', 'Lista numerowana'], ['zad', '☐ Zadania', 'Lista do odhaczania']];
function pusto() {
  akt = null; document.body.classList.remove('skup', 'nota', 'ekran');
  $('#edytor').innerHTML = stan.gotowe ? `<div class="pusto"><h1>Wybierz notatkę albo napisz nową</h1><p>Szukaj zwykłymi słowami, z polskimi znakami lub bez. Możesz też wpisać werset, na przykład „Jana 3:16”.</p><button class="gl" id="p-nowa">Nowa notatka</button></div>`
    : `<div class="pusto"><h1>Wczytaj notatki z JW Library</h1><p>W JW Library zrób kopię zapasową i zapisz ją w Plikach. Potem wybierz ją tutaj. Notatki zostaną tylko na tym urządzeniu.</p><input type="file" id="plik" aria-label="Plik kopii"><p class="male">Możesz też wybrać kopię Notatnika z drugiego urządzenia.</p>${samodzielna ? '' : `<div id="instal" class="uw"><b>Najpierw dodaj Notatnik do ekranu początkowego</b><ol><li>W Safari dotknij przycisku Udostępnij.</li><li>Wybierz „Do ekranu początkowego”.</li><li>Otwórz Notatnik z nowej ikony i dopiero tam wczytaj kopię.</li></ol>Safari i ikona mają osobną pamięć, a w samym Safari notatki mogą zniknąć po tygodniu nieużywania.</div>`}</div>`;
  $('#p-nowa')?.addEventListener('click', nowa); $('#plik')?.addEventListener('change', e => importuj(e.target.files[0]));
}
const samodzielna = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, waski = matchMedia('(max-width:700px),(max-height:480px) and (orientation:landscape)');
function wejdz() { document.body.classList.remove('ekran'); if (waski.matches && !history.state?.nota) history.pushState({nota: 1}, ''); document.body.classList.add('nota'); }
async function naListe() { await zapisz(); if (slad.length) { const s = slad.pop(); await otworz(s.guid, true); $('#edytor').scrollTop = s.y; return; } document.body.classList.remove('nota', 'skup'); if (powrot) { const p = powrot; powrot = ''; akt = null; await EKRANY[p](); if (p === 'drzewo') $('#edytor').scrollTop = drzewoY; return; } if (EKRANY[filtr.widok]) { filtr = {widok: 'wszystkie'}; pusto(); } await odswiez(); }
const wroc = () => history.state?.nota ? history.back() : bezp(naListe)();
addEventListener('popstate', () => { if (document.body.classList.contains('nota')) bezp(naListe)(); });
/* Skąd przyszedłeś, gdy z okienka wersetu przechodzisz do innej notatki. */
let slad = [];
async function otworz(g, zeSladem) {
  if (!zeSladem) slad = [];
  await zapisz(); const n = await api('/api/notatka?guid=' + encodeURIComponent(g)); akt = n; akt.brudna = false; wejdz();
  $('#edytor').innerHTML = `<div class="pasek"><button id="wroc">‹ Lista</button><span class="od"></span><span id="zapis">Zapisane</span><button id="skup">Skupienie</button></div><nav id="spis" aria-label="Działy w tej notatce" hidden></nav>
  <div class="kartka"><textarea id="tytul" rows="1" placeholder="Tytuł" aria-label="Tytuł"></textarea>
  ${n.zrodlo ? `<div class="meta"><span>${esc(n.zrodlo)}</span>${n.url ? `<a href="${esc(n.app)}">Otwórz w JW Library</a><a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">jw.org</a>` : ''}</div>` : ''}
  <div id="tresc" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Treść notatki" data-pusta="Zacznij pisać"></div></div>
  <div class="et" id="et"></div><div class="boczne" id="boczne"></div>
  <div class="narz"><button id="juz" hidden></button><div id="panel" hidden></div><div class="guz"><button data-k="-1" aria-label="Cofnij" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11H9"/></svg></button><button data-k="1" aria-label="Ponów" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m16 5 4 4-4 4M20 9H10a5.5 5.5 0 0 0 0 11h5"/></svg></button><button data-p="aa" aria-label="Czcionka, rozmiar i tło">Aa</button><button data-n="bold" aria-label="Pogrubienie"><b>B</b></button><button data-p="farby" aria-label="Zakreślacz"><span class="zakr">A</span></button><button data-n="zad" aria-label="Lista do odhaczania"><span class="kw"></span></button><button data-n="ul" aria-label="Lista punktowana">•&thinsp;—</button><button data-p="wiecej" aria-label="Więcej">•••</button></div></div>`;
  $('#tytul').value = n.tytul; $('#tresc').innerHTML = n.html ? oczysc(n.html) : naHtml(n.tresc); wys(); etykiety(); boczne(); czyPusta(); noweKroki();
  $('#skup').onclick = () => $('#skup').textContent = document.body.classList.toggle('skup') ? 'Zakończ skupienie' : 'Skupienie'; if (document.body.classList.contains('skup')) $('#skup').textContent = 'Zakończ skupienie';
  $('.guz').addEventListener('click', e => { const k = e.target.closest('[data-k]'); if (k) { panel(''); return cofnij(+k.dataset.k); } const p = e.target.closest('[data-p]')?.dataset.p; panel(p && $('#panel').dataset.co !== p ? p : ''); });
  $('#edytor').scrollTop = 0; $('#wroc').onclick = wroc; if (slad.length) { $('#wroc').textContent = '‹ Wróć'; $('#wroc').classList.add('zawsze'); }
  $('#tytul').oninput = () => { wys(); zmiana(); }; $('#tytul').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#tresc').focus(); } };
  const t = $('#tresc'); t.oninput = e => { if (e.inputType === 'insertParagraph') bezZakreslacza(); czyPusta(); zmiana(); }; t.onfocus = () => panel(''); document.execCommand('defaultParagraphSeparator', false, 'p');
  t.onpaste = e => { e.preventDefault(); const h = e.clipboardData.getData('text/html'), x = e.clipboardData.getData('text/plain'); document.execCommand('insertHTML', false, h ? oczysc(h) : x.includes('\n') ? naHtml(x) : esc(x)); };
  t.onclick = bezp(async e => { const a = e.target.closest('a[data-note]'); if (a) return otworz(a.dataset.note); const li = e.target.closest('ul.zad > li'); if (li && e.offsetX < 26 && e.target === li) { li.classList.toggle('ok'); if (!li.className) li.removeAttribute('class'); zmiana(); } });
  t.addEventListener('beforeinput', e => { if (/^history/.test(e.inputType)) { e.preventDefault(); cofnij(e.inputType === 'historyUndo' ? -1 : 1); } });
  t.onkeydown = e => { if (e.key === 'Tab' && document.queryCommandState('insertUnorderedList') | document.queryCommandState('insertOrderedList')) { e.preventDefault(); document.execCommand(e.shiftKey ? 'outdent' : 'indent'); } };
  for (const p of document.querySelectorAll('.poz')) p.classList.toggle('on', p.dataset.g === g);
}
/* ---- cofanie ----
   Przeglądarka gubi własne cofanie, gdy program zmienia tekst (zakreślacz, czcionki, odhaczanie), dlatego kroki pamięta Notatnik.
   Krok to cała notatka i miejsce kursora przed zmianą i po niej. Pisanie dzieli się na kroki po krótkiej przerwie albo po około dwóch sekundach. */
let kroki = [], ktory = 0, tKrok = 0, odKiedy = 0, przedZm = null;
const droga = (w, i) => { const t = $('#tresc'), D = [i]; for (; w !== t; w = w.parentNode) { if (!w) return null; D.unshift([...w.parentNode.childNodes].indexOf(w)); } return D; };
function kursor() {
  const a = document.activeElement, s = getSelection(), t = $('#tresc'); if (a?.id === 'tytul') return {t: a.selectionStart};
  if (a !== t || !s.rangeCount || !t.contains(s.anchorNode)) return null; return {a: droga(s.anchorNode, s.anchorOffset), f: droga(s.focusNode, s.focusOffset)};
}
function ustawKursor(k) {
  if (!k) return; const y = $('#tytul'), t = $('#tresc'); if (k.t !== undefined) { if (document.activeElement === y) y.setSelectionRange(k.t, k.t); return; }
  if (document.activeElement !== t || !k.a || !k.f) return;
  const gdzie = D => { let w = t; for (const i of D.slice(0, -1)) { if (!w.childNodes[i]) break; w = w.childNodes[i]; } return [w, Math.min(D.at(-1), w.nodeType === 3 ? w.data.length : w.childNodes.length)]; };
  getSelection().setBaseAndExtent(...gdzie(k.a), ...gdzie(k.f));
}
const przyciskiK = () => { for (const b of document.querySelectorAll('.guz [data-k]')) b.disabled = b.dataset.k === '1' ? ktory >= kroki.length - 1 : !ktory && !tKrok; };
function noweKroki() { clearTimeout(tKrok); tKrok = 0; przedZm = null; kroki = [{y: $('#tytul').value, h: $('#tresc').innerHTML}]; ktory = 0; przyciskiK(); }
function krokZa() { const teraz = Date.now(); if (!tKrok) odKiedy = teraz; clearTimeout(tKrok); tKrok = setTimeout(krok, teraz - odKiedy > 2000 ? 0 : 450); przyciskiK(); }
function krok() {
  clearTimeout(tKrok); tKrok = 0; if (!$('#tresc') || !kroki.length) return; const n = {y: $('#tytul').value, h: $('#tresc').innerHTML, przed: przedZm, po: kursor()}, o = kroki[ktory];
  przedZm = null; if (n.y !== o.y || n.h !== o.h) { kroki.length = ktory + 1; kroki.push(n); let ile = 0, i = kroki.length; while (i-- && (ile += kroki[i].h.length) < 2e7 && kroki.length - i < 200); if (i > 0) kroki.splice(0, Math.min(i, kroki.length - 2)); ktory = kroki.length - 1; } przyciskiK();
}
function cofnij(w) {
  krok(); if (!kroki[ktory + w]) return; const k = w < 0 ? kroki[ktory].przed : kroki[ktory + 1].po, n = kroki[ktory += w];
  $('#tytul').value = n.y; if ($('#tresc').innerHTML !== n.h) $('#tresc').innerHTML = n.h; zakres = null; ustawKursor(k); wys(); czyPusta(); zmiana(true); przyciskiK();
}
$('#edytor').addEventListener('beforeinput', e => { if (!tKrok && !przedZm && e.target.closest('#tresc,#tytul')) przedZm = kursor(); });
addEventListener('keydown', e => { if (!(e.metaKey || e.ctrlKey) || e.altKey || !document.activeElement?.closest('#tresc,#tytul')) return; const z = e.key.toLowerCase(); if (z === 'z' || z === 'y' && e.ctrlKey) { e.preventDefault(); cofnij(z === 'y' || e.shiftKey ? 1 : -1); } });
/* Linijka z kursorem nie może się schować pod paskiem nad klawiaturą. */
function widac() {
  if (!document.body.classList.contains('klaw') || document.activeElement !== $('#tresc')) return; const s = getSelection(); if (!s.rangeCount) return;
  let q = s.getRangeAt(0).getClientRects()[0]; if (!q) { const w = s.focusNode; q = (w.nodeType === 1 ? w.childNodes[s.focusOffset]?.getBoundingClientRect ? w.childNodes[s.focusOffset] : w : w.parentElement).getBoundingClientRect(); }
  const e = $('#edytor'), dol = $('.guz').getBoundingClientRect().top - 14, gora = $('.pasek').getBoundingClientRect().bottom + 8;
  if (q.bottom > dol) e.scrollTop += q.bottom - dol; else if (q.top < gora) e.scrollTop -= gora - q.top;
}
/* ---- wersety w tekście ----
   Podkreślenie to nakładka przeglądarki, a nie zmiana treści, więc nic z tego nie trafia do notatki ani do kopii. */
let miejscaW = [], tWer = 0;
const blokiW = () => [...$('#tresc').querySelectorAll('p,li,h2,h3,blockquote')].filter(e => !e.querySelector('p,li,h2,h3,blockquote'));
function podkresl() {
  miejscaW = []; const t = $('#tresc'); if (!t) return;
  for (const e of blokiW()) {
    if (!/\d:\d/.test(e.textContent)) continue; const W = wersetyW(e.textContent); if (!W.length) continue;
    const T = [], tw = document.createTreeWalker(e, 4); let p = 0, x; while (x = tw.nextNode()) { T.push([x, p]); p += x.data.length; }
    const gdzie = i => { const y = T.findLast(([, s]) => s <= i) || T[0]; return [y[0], i - y[1]]; }, koniec = i => { const y = T.findLast(([, s]) => s < i) || T[0]; return [y[0], i - y[1]]; };
    for (const w of W) { const r = document.createRange(); r.setStart(...gdzie(w.i)); r.setEnd(...koniec(w.k)); if (!r.startContainer.parentElement.closest('a')) miejscaW.push([r, w]); }
  }
  if (window.Highlight && CSS.highlights) CSS.highlights.set('werset', new Highlight(...miejscaW.map(x => x[0])));
}
const wersetTu = (x, y) => miejscaW.find(([r]) => [...r.getClientRects()].some(q => x >= q.left - 3 && x <= q.right + 3 && y >= q.top - 4 && y <= q.bottom + 4))?.[1];
/* Podczas pisania dotknięcie wersetu ma ustawiać kursor, a nie otwierać okienko. */
{
  const ed = $('#edytor'), pisze = () => document.activeElement === $('#tresc'); let start = null;
  ed.addEventListener('touchstart', e => { const d = e.touches[0]; start = e.touches.length === 1 && e.target.closest('#tresc') && !pisze() ? [d.clientX, d.clientY, Date.now()] : null; }, {passive: true});
  ed.addEventListener('touchend', e => { const s = start, d = e.changedTouches[0]; start = null; if (!s || Math.hypot(d.clientX - s[0], d.clientY - s[1]) > 10 || Date.now() - s[2] > 450) return; const w = wersetTu(d.clientX, d.clientY); if (w) { e.preventDefault(); bezp(pokazWerset)(w); } }, {passive: false});
  let mysz = null; ed.addEventListener('pointerdown', e => { mysz = e.pointerType === 'mouse' && e.button === 0 && e.target.closest('#tresc') ? wersetTu(e.clientX, e.clientY) : null; });
  ed.addEventListener('click', e => { const w = mysz; mysz = null; if (w && getSelection().isCollapsed && wersetTu(e.clientX, e.clientY) === w) bezp(pokazWerset)(w); });
  ed.addEventListener('mousemove', e => { const t = e.target.closest('#tresc'); if (t) t.style.cursor = wersetTu(e.clientX, e.clientY) ? 'pointer' : ''; });
}
async function pokazWerset(w) {
  const r = await api('/api/werset?' + new URLSearchParams({b: w.b, c: w.c, w: w.W.join(), poza: akt?.guid || ''})); let ileM = 6, ileN = 6;
  const wiecej = (n, k) => n > 0 ? `<button class="link" data-w="${k}">Pokaż jeszcze ${n}</button>` : '';
  const rys = () => `<h2>${esc(w.nazwa)}</h2><div class="wer-a"><a class="gl" href="${esc(w.app)}">Czytaj w JW Library</a><a class="zw" href="${esc(w.url)}" target="_blank" rel="noopener noreferrer">jw.org</a></div>`
    + (r.mysli.length ? `<h3>Myśli z innych tematów (${r.mysli.length})</h3><div class="wyb">${r.mysli.slice(0, ileM).map((m, i) => `<button data-m="${i}">${esc(m.tekst)}<small>${esc(m.temat)}</small></button>`).join('')}</div>${wiecej(r.mysli.length - ileM, 'm')}` : '')
    + (r.noty.length ? `<h3>Twoje notatki (${r.noty.length})</h3><div class="wyb">${r.noty.slice(0, ileN).map((n, i) => `<button data-o="${i}">${n.tytul ? `<b>${esc(n.tytul)}</b> ` : ''}${esc(n.skrot)}<small>${n.przy ? 'zapisana przy tym wersecie' : 'wymienia ten werset'}</small></button>`).join('')}</div>${wiecej(r.noty.length - ileN, 'n')}` : '')
    + (r.mysli.length + r.noty.length ? '' : '<p>Nie masz innych notatek do tego wersetu.</p>');
  const klik = bezp(async e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.w) { b.dataset.w === 'm' ? ileM = 1e4 : ileN = 1e4; const y = $('#okno').scrollTop; okno(rys(), null, null, klik); $('#okno').scrollTop = y; return; }
    const m = r.mysli[b.dataset.m], n = r.noty[b.dataset.o]; if (!m && !n) return; $('#okno').close(); if (akt) slad.push({guid: akt.guid, y: $('#edytor').scrollTop}); await otworz((m || n).guid, true);
    if (m) { const c = [...$('#tresc').querySelectorAll('li,p')].find(x => x.textContent.trim() === m.tekst.trim()); if (c) { c.scrollIntoView({block: 'center'}); c.animate?.([{background: '#ffd46b88'}, {background: 'transparent'}], 2200); } }
  });
  okno(rys(), null, null, klik); $('#okno').classList.add('ow'); $('#okno').onclose = () => $('#okno').classList.remove('ow'); $('#okno').scrollTop = 0;
}
// Nowa linia po zakreślonym tekście zaczyna się bez zakreślacza.
function bezZakreslacza() {
  const s = getSelection(); let w = s.anchorNode; w = w?.nodeType === 3 ? w.parentElement : w; const b = w?.closest('p,li,h2,h3,div:not(#tresc)');
  if (!b || !$('#tresc').contains(b) || b.textContent.trim() || !(b.querySelector('mark,span') || w.closest('mark,span'))) return;
  b.innerHTML = '<br>'; s.collapse(b, 0); if (document.queryCommandValue('backColor') in KOL) document.execCommand('removeFormat');
}
const czyPusta = () => { spis(); clearTimeout(tWer); if (document.activeElement === $('#tresc')) tWer = setTimeout(podkresl, 400); else podkresl(); return $('#tresc').classList.toggle('pusta', !$('#tresc').textContent.trim() && !$('#tresc').querySelector('li')); };
/* Spis działów: dotknięcie przewija do nagłówka. Pojawia się od trzech nagłówków. */
const nagl2 = () => [...$('#tresc').querySelectorAll('h2')].filter(h => h.textContent.trim());
function spis() {
  const s = $('#spis'), H = nagl2(); if (!s) return; s.hidden = H.length < 3; if (s.hidden) { s.dataset.k = ''; return; }
  const O = H.map(h => { let n = 0; for (let e = h.nextElementSibling; e && e.nodeName !== 'H2'; e = e.nextElementSibling) if (/^[UO]L$/.test(e.nodeName)) n += e.children.length; return [h.textContent.trim(), n]; }), k = JSON.stringify(O);
  if (s.dataset.k !== k) { s.dataset.k = k; s.innerHTML = O.map(([t, n], i) => `<button data-i="${i}">${esc(t)}${n ? ` <small>${n}</small>` : ''}</button>`).join(''); } gdzieSpis();
}
const podSpisem = () => $('#spis').getBoundingClientRect().bottom;
function gdzieSpis() {
  const s = $('#spis'); if (!s || s.hidden) return; s.style.top = $('.pasek').offsetHeight + 'px'; const H = nagl2(), ed = $('#edytor'), y = podSpisem() + 24; let i = H.findLastIndex(h => h.getBoundingClientRect().top <= y); if (ed.scrollTop + ed.clientHeight >= ed.scrollHeight - 2 && s.dataset.cel) i = +s.dataset.cel;
  for (const b of s.children) { const on = +b.dataset.i === i; if (on === b.classList.contains('on')) continue; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); if (on) s.scrollTo({left: b.offsetLeft - s.clientWidth / 2 + b.offsetWidth / 2}); }
}
$('#edytor').addEventListener('scroll', () => { if ($('#spis') && !$('#spis').hidden) requestAnimationFrame(gdzieSpis); }, {passive: true});
$('#edytor').addEventListener('click', e => { const b = e.target.closest('#spis button'); if (!b) return; const h = nagl2()[b.dataset.i]; if (!h) return; $('#spis').dataset.cel = b.dataset.i; document.activeElement?.blur(); $('#edytor').scrollTo({top: $('#edytor').scrollTop + h.getBoundingClientRect().top - podSpisem() - 8, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); });
/* ---- wygląd: czcionka, rozmiar, tło ---- */
const CZCIONKI = {in: ['Inter', '"N Inter",system-ui,sans-serif'], ro: ['Roboto', '"N Roboto",system-ui,sans-serif'], os: ['Open Sans', '"N Open Sans",system-ui,sans-serif'], la: ['Lato', '"N Lato",system-ui,sans-serif'], mo: ['Montserrat', '"N Montserrat",system-ui,sans-serif'], po: ['Poppins', '"N Poppins",system-ui,sans-serif'], nu: ['Nunito', '"N Nunito",system-ui,sans-serif'], ny: ['New York', 'ui-serif,"New York",Georgia,serif'], sf: ['San Francisco', 'system-ui,-apple-system,sans-serif'], ok: ['Zaokrąglona', 'ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",system-ui,sans-serif'], ge: ['Georgia', 'Georgia,serif'], av: ['Avenir', '"Avenir Next",Avenir,sans-serif'], ch: ['Charter', 'Charter,"Iowan Old Style",Georgia,serif'], no: ['Odręczna', 'Noteworthy,"Bradley Hand",cursive'], am: ['Maszynowa', '"American Typewriter",Courier,serif']};
const ROZMIARY = [16, 18, 20, 23, 27], TLA = {auto: 'Jak w telefonie', jasne: 'Jasne', kremowe: 'Kremowe', ciemne: 'Ciemne'};
const wyglad = {cz: 'ny', roz: 18, tlo: 'auto'}; try { Object.assign(wyglad, JSON.parse(localStorage.getItem('wyglad') || '{}')); } catch {}
function ustawWyglad() { const d = document.documentElement; d.style.setProperty('--cz', (CZCIONKI[wyglad.cz] || CZCIONKI.ny)[1]); d.style.setProperty('--roz', (+wyglad.roz || 18) + 'px'); d.dataset.tlo = wyglad.tlo; const m = $('meta[name=theme-color]'); if (m) m.content = getComputedStyle($('#lista')).backgroundColor; }
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => ustawWyglad());
ustawWyglad();
{ const e = document.createElement('style'); e.textContent = Object.entries(CZCIONKI).map(([k, [, f]]) => `.f-${k}{font-family:${f}}`).join(''); document.head.append(e); }
/* Styl zaznaczonego fragmentu: f = czcionka, r = rozmiar, k = kolor. Pusta wartość przywraca zwykły tekst. */
let zakres = null, tryb = 'zazn';
document.addEventListener('selectionchange', () => { const s = getSelection(), t = $('#tresc'); if (t && s.rangeCount && t.contains(s.anchorNode) && t.contains(s.focusNode)) zakres = s.getRangeAt(0).cloneRange(); });
const maZazn = () => !!(zakres && !zakres.collapsed && $('#tresc')?.contains(zakres.commonAncestorContainer) && zakres.toString().trim());
function styl(rodz, wart) {
  if (!maZazn()) return; krok(); przedZm = kursor(); const t = $('#tresc'), s = getSelection(); t.focus(); s.removeAllRanges(); s.addRange(zakres);
  document.execCommand('styleWithCSS', false, false); document.execCommand('fontName', false, 'notatnik-x');
  const nowe = [...t.querySelectorAll('font[face="notatnik-x"]')].map(f => { const e = document.createElement('span'); e.append(...f.childNodes); f.replaceWith(e); return e; });
  const bez = e => { for (const c of [...e.classList]) if (c.startsWith(rodz + '-')) e.classList.remove(c); if (!e.classList.length && e.nodeName === 'SPAN') e.replaceWith(...e.childNodes); };
  for (const e of nowe) {
    for (const x of [...e.querySelectorAll('span')]) bez(x);
    if (wart) { e.className = rodz + '-' + wart; continue; }
    // Powrót do zwykłego tekstu wewnątrz większego fragmentu: rozdziel otaczający styl.
    for (let o; (o = e.parentElement?.closest(`span[class*="${rodz}-"]`)) && t.contains(o);) {
      const r = document.createRange(); r.setStartBefore(o); r.setEndBefore(e); const przed = r.extractContents(); o.before(przed);
      const po = o.cloneNode(false); let w = e; while (w.parentNode !== o) { const p = w.parentNode, k = p.cloneNode(false); while (w.nextSibling) k.append(w.nextSibling); po.prepend(k); const q = p.cloneNode(false); p.before(q); q.append(w); p.remove(); w = q; }
      while (w.nextSibling) po.append(w.nextSibling); o.after(po); const sr = o.cloneNode(false); sr.append(w); o.replaceWith(sr); bez(sr);
    }
  }
  for (const x of [...t.querySelectorAll('span')]) if (!x.textContent) x.remove();
  const zyw = nowe.filter(e => t.contains(e)); if (zyw.length) { const r = document.createRange(); r.setStartBefore(zyw[0]); r.setEndAfter(zyw.at(-1)); s.removeAllRanges(); s.addRange(r); zakres = r.cloneRange(); }
  t.normalize(); zmiana(); krok();
}
const akcStyl = rodz => { if (!maZazn()) return ''; let w = zakres.startContainer; if (w.nodeType === 1) w = w.childNodes[zakres.startOffset] || w; while (w.firstChild) w = w.firstChild; const e = w.parentElement?.closest(`#tresc span[class*="${rodz}-"]`); return e ? [...e.classList].find(c => c.startsWith(rodz + '-')).slice(2) : ''; };
function panel(co) {
  const p = $('#panel'); if (!p) return; p.dataset.co = co; p.hidden = !co; for (const b of document.querySelectorAll('.guz [data-p]')) b.classList.toggle('on', b.dataset.p === co);
  const w = (k, v, t, st = '') => `<button data-w="${k}" data-v="${v}" class="${String(wyglad[k]) === String(v) ? 'on' : ''}" style='${st}'>${t}</button>`;
  if (co === 'aa' && p.dataset.byl !== 'aa') tryb = maZazn() ? 'zazn' : 'wsz'; p.dataset.byl = co;
  const z = (k, v, t, st = '', cl = '') => `<button data-s="${k}" data-v="${v}" class="${cl} ${akcStyl(k) === v ? 'on' : ''}" style='${st}'>${t}</button>`;
  const gora = `<div class="rzad tryb"><button data-t="zazn" class="${tryb === 'zazn' ? 'on' : ''}">Zaznaczony tekst</button><button data-t="wsz" class="${tryb === 'wsz' ? 'on' : ''}">Wszystkie notatki</button></div>`;
  if (co === 'aa' && tryb === 'zazn') p.innerHTML = gora + (maZazn() ? `<div class="cz">${z('f', '', 'Zwykła')}${Object.entries(CZCIONKI).map(([k, [n, f]]) => z('f', k, n, 'font-family:' + f)).join('')}</div><div class="rzad">${[['1', 14], ['', 18], ['2', 23], ['3', 29]].map(([v, x]) => z('r', v, 'A', `font-size:${x}px`)).join('')}</div><div class="rzad">${['', '1', '2', '3', '4', '5'].map(v => z('k', v, `<span class="${v && 'k-' + v}">A</span>`, 'font-size:22px;font-weight:700')).join('')}</div>` : '<p class="male" style="padding:8px">Najpierw zaznacz w notatce słowo albo zdanie.</p>');
  if (co === 'aa' && tryb === 'wsz') p.innerHTML = gora + `<div class="cz">${Object.entries(CZCIONKI).map(([k, [n, f]]) => w('cz', k, n, 'font-family:' + f)).join('')}</div><div class="rzad">${ROZMIARY.map((x, i) => w('roz', x, 'A', `font-size:${14 + i * 4}px`)).join('')}</div><div class="rzad tla">${Object.entries(TLA).map(([k, n]) => w('tlo', k, n)).join('')}</div>`;
  if (co === 'farby') p.innerHTML = `<div class="rzad">${[1, 2, 3, 4].map(c => `<button class="farba c${c}" data-n="c${c}" aria-label="Zakreślacz ${c}"></button>`).join('')}<button data-n="czysc">Usuń</button></div>`;
  if (co === 'wiecej') p.innerHTML = `<div class="cz">${NARZ.filter(x => !['bold', 'zad', 'ul'].includes(x[0])).map(([k, t, o]) => `<button data-n="${k}">${/^[biu]/.test(k) && k !== 'blockquote' ? `${t} ${o.split(' (')[0]}` : t}</button>`).join('')}<button data-n="czysc">Wyczyść format</button><button data-n="link">Połącz z notatką</button></div>`;
  p.onclick = e => { const t = e.target.closest('[data-t]'), q = e.target.closest('[data-s]'); if (t) { tryb = t.dataset.t; return panel('aa'); } if (q) { styl(q.dataset.s, q.dataset.v); return panel('aa'); } const b = e.target.closest('[data-w]'); if (b) { wyglad[b.dataset.w] = b.dataset.w === 'roz' ? +b.dataset.v : b.dataset.v; try { localStorage.setItem('wyglad', JSON.stringify(wyglad)); } catch {} ustawWyglad(); wys(); panel('aa'); } else if (e.target.closest('[data-n]')) setTimeout(() => panel(''), 0); };
}
const wys = () => { const t = $('#tytul'); t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
$('#edytor').addEventListener('mousedown', e => { if (e.target.closest('.narz')) e.preventDefault(); });
$('#edytor').addEventListener('click', bezp(async e => {
  const k = e.target.closest('[data-n]')?.dataset.n; if (!k) return; const x = (a, b) => document.execCommand(a, false, b);
  if (k === 'link') return polaczZ(); krok(); $('#tresc').focus(); przedZm = kursor();
  if (/^(h2|h3|p|blockquote)$/.test(k)) x('formatBlock', '<' + k + '>'); else if (k === 'ul') x('insertUnorderedList'); else if (k === 'ol') x('insertOrderedList');
  else if (k === 'zad') { if (!document.queryCommandState('insertUnorderedList')) x('insertUnorderedList'); let w = getSelection().anchorNode; w = (w?.closest ? w : w?.parentElement)?.closest('ul'); w?.classList.toggle('zad', true); }
  else if (/^c\d/.test(k)) { x('styleWithCSS', true); x('hiliteColor', BARWA[k]); x('styleWithCSS', false); } else if (k === 'czysc') { x('removeFormat'); const s = getSelection(); if (s.rangeCount) for (const m of [...$('#tresc').querySelectorAll('mark,span')]) if (s.containsNode(m, true)) m.replaceWith(...m.childNodes); } else x(k);
  czyPusta(); zmiana(); krok();
}));
function zmiana(bezKroku) { if (!bezKroku) krokZa(); widac(); clearTimeout(tJuz); tJuz = setTimeout(bezp(sprawdzJuz), 900); akt.brudna = true; $('#zapis').textContent = 'Piszesz…'; clearTimeout(czekaj); czekaj = setTimeout(bezp(zapisz), 700); }
function zapisz() {
  clearTimeout(czekaj); if (!akt?.brudna) return zapisuje; const n = akt, t = $('#tresc'); n.brudna = false;
  const d = {guid: n.guid, tytul: $('#tytul').value, tresc: naTekst(t), html: oczysc(t.innerHTML)};
  return zapisuje = zapisuje.catch(() => {}).then(async () => {
    try { const w = await zrob('zapisz', d); if (akt === n) { n.wersety = w.wersety; if (!n.brudna) $('#zapis').textContent = 'Zapisane'; boczne(); } const l = lista.find(x => x.guid === n.guid); if (l) { l.tytul = d.tytul.trim(); l.skrot = d.tresc.slice(0, 190).replace(/\s+/g, ' '); l.zmieniono = w.zmieniono; rysuj(); } odswiez(!!l || !!$('#szukaj').value);
      if (!n.tagi.length) { const x = await api('/api/notatka?guid=' + encodeURIComponent(n.guid)); if (akt === n && !n.tagi.length) { n.propozycje = x.propozycje; if (document.activeElement?.id !== 'nowatag') etykiety(); } } }
    catch (e) { n.brudna = true; if (akt === n) $('#zapis').textContent = 'Nie zapisano!'; throw e; }
  });
}
for (const z of ['pagehide', 'visibilitychange']) addEventListener(z, () => { if (akt?.brudna) zapisz().catch(() => {}); });
function etykiety() {
  const n = akt;
  $('#et').innerHTML = n.tagi.map(t => `<span>${esc(t.trim())}<button data-u="${esc(t)}" aria-label="Zdejmij etykietę ${esc(t)}">×</button></span>`).join('') + `<div class="dod"><input id="nowatag" placeholder="Dodaj etykietę" autocomplete="off" aria-label="Dodaj etykietę"><div class="podp" hidden></div></div>` + n.propozycje.filter(t => !n.tagi.includes(t)).slice(0, waski.matches ? 3 : 5).map(t => `<button class="prop" data-p="${esc(t)}" title="Propozycja na podstawie treści">+ ${esc(t.trim())}</button>`).join('');
  const i = $('#nowatag'), p = $('#et .podp'); let w = 0;
  const pokaz = () => { const f = norm(i.value); if (!f) return p.hidden = true; const t = stan.tagi.filter(t => norm(t.nazwa).includes(f) && !n.tagi.includes(t.nazwa)).sort((a, b) => norm(b.nazwa).startsWith(f) - norm(a.nazwa).startsWith(f) || b.ile - a.ile).slice(0, 9); const jest = stan.tagi.some(t => norm(t.nazwa) === f);
    p.innerHTML = t.map(t => `<button data-p="${esc(t.nazwa)}">${esc(t.nazwa.trim())} (${t.ile})</button>`).join('') + (jest ? '' : `<button data-p="${esc(i.value.trim())}">Utwórz „${esc(i.value.trim())}”</button>`); w = 0; p.hidden = false; p.children[0]?.classList.add('on'); };
  i.oninput = pokaz; i.onkeydown = e => { const c = p.children; if (e.key === 'Enter' && !p.hidden) { e.preventDefault(); c[w]?.click(); } else if (/^Arrow(Up|Down)$/.test(e.key) && !p.hidden) { e.preventDefault(); c[w]?.classList.remove('on'); w = (w + (e.key === 'ArrowDown' ? 1 : c.length - 1)) % c.length; c[w].classList.add('on'); c[w].scrollIntoView({block: 'nearest'}); } else if (e.key === 'Escape') p.hidden = true; };
  $('#et').onclick = bezp(async e => { const b = e.target.closest('button'); if (!b) return; const dod = b.dataset.p !== undefined, t = dod ? b.dataset.p : b.dataset.u; await zrob('tag', {guid: n.guid, nazwa: t, dodaj: dod}); n.tagi = dod ? [...new Set([...n.tagi, t])] : n.tagi.filter(x => x !== t); if (akt === n) { etykiety(); if (dod) $('#nowatag').focus(); } await odswiez(true); const l = lista.find(x => x.guid === n.guid); if (l) { l.tagi = n.tagi; rysuj(); } });
}
function boczne() {
  const n = akt, l = (t, a) => a.length ? `<h2>${t}</h2>` + a.map(x => `<button data-o="${esc(x.guid)}">${esc(x.tytul || 'Bez tytułu')}<small>${esc(x.zrodlo)}</small></button>`).join('') : '';
  $('#boczne').innerHTML = `<div class="gal"><b>Drzewo myśli</b>${n.galaz ? `<button class="zw on" data-a="gal">${esc(n.galaz.pien)} › ${esc(n.galaz.nazwa)}</button>` : (n.galProp || []).map(x => `<button class="prop" data-g="${x.id}">+ ${esc(x.nazwa)}</button>`).join('') + '<button class="prop" data-a="gal">Wybierz gałąź</button>'}${n.stronaTematu ? '' : '<button class="zw" data-a="temat">Dopisz do strony tematu</button>'}</div>` + `<div class="rz" style="justify-content:flex-start"><button class="zw" style="width:auto" data-a="pin">${n.przyp ? 'Odepnij' : 'Przypnij'}</button><button class="zw" style="width:auto" data-a="hist">Poprzednie wersje (${n.historia.length})</button><button class="zw" style="width:auto" data-a="usun">Do kosza</button></div>` +
    (n.wersety.length ? `<h2>Wersety w tej notatce</h2><div class="wer">${n.wersety.map(w => `<a href="${esc(w.app)}">${esc(w.nazwa)}</a>`).join('')}</div>` : '') + l('Notatki, które tu prowadzą', n.wskazuja) + l('Podobne notatki', n.podobne);
  $('#boczne').onclick = bezp(async e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.o) return otworz(b.dataset.o);
    const dajGal = async id => { await zrob('decyzja', {guid: n.guid, galaz: id}); const x = await api('/api/notatka?guid=' + encodeURIComponent(n.guid)); n.galaz = x.galaz; if (akt === n) boczne(); await odswiez(true); };
    if (b.dataset.g) return dajGal(b.dataset.g); if (b.dataset.a === 'gal') return wybierzGalaz(dajGal, n.galaz && (async () => { await zrob('decyzja_cofnij', {guid: n.guid, co: 'galaz'}); n.galaz = null; boczne(); await odswiez(true); }));
    if (b.dataset.a === 'temat') { if (!ust.klucz) return zbieraj({guid: n.guid}); await zapisz(); if (silnik.aiPrywatna(silnik.n.get(n.guid), frazy())) return zbieraj({guid: n.guid}); return aiPraca('nowe', [{guid: n.guid, nowa: 1}]); } if (b.dataset.a === 'pin') { n.przyp = !n.przyp; await zrob('przypnij', {guid: n.guid, tak: n.przyp}); boczne(); await odswiez(true); }
    if (b.dataset.a === 'usun') { await zapisz(); await zrob('usun_wiele', {guidy: [n.guid]}); pusto(); await odswiez(); dymek('Notatka jest w koszu', 1); }
    if (b.dataset.a === 'hist') okno(`<h2>Poprzednie wersje</h2>${n.historia.map((h, i) => `<div class="hist"><h3>${new Date(h.kiedy).toLocaleString('pl-PL')} – ${esc(h.powod)}</h3><pre>${esc(h.tytul + '\n' + h.tresc)}</pre><button class="link" data-h="${i}">Przywróć tę wersję</button></div>`).join('') || '<p>Ta notatka nie ma jeszcze wcześniejszych wersji.</p>'}`, null, null, bezp(async e => { const i = e.target.dataset?.h; if (i === undefined) return; $('#tytul').value = n.historia[i].tytul; $('#tresc').innerHTML = naHtml(n.historia[i].tresc); wys(); zmiana(); await zapisz(); $('#okno').close(); }));
  });
}
function polaczZ() {
  const s = getSelection(), r = s.rangeCount && $('#tresc').contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null;
  okno('<h2>Połącz z notatką</h2><input id="pz" type="search" placeholder="Szukaj notatki" aria-label="Szukaj notatki"><div class="wyb" id="pzw"></div>', null, null, e => { const b = e.target.closest('[data-g]'); if (!b) return; $('#okno').close(); $('#tresc').focus(); if (r) { s.removeAllRanges(); s.addRange(r); } else { s.selectAllChildren($('#tresc')); s.collapseToEnd(); } document.execCommand('insertHTML', false, `<a data-note="${esc(b.dataset.g)}">${esc(b.dataset.t)}</a>&nbsp;`); zmiana(); });
  let nr = 0; $('#pz').oninput = bezp(async e => { const x = ++nr, w = await api('/api/lista?' + new URLSearchParams({q: e.target.value})); if (x === nr) $('#pzw').innerHTML = w.notatki.slice(0, 12).map(n => { const t = n.tytul || n.skrot.slice(0, 60); return `<button data-g="${esc(n.guid)}" data-t="${esc(t)}">${esc(t)} <small>${esc(n.zrodlo)}</small></button>`; }).join(''); }); $('#pz').focus();
}
const nowa = bezp(async () => { powrot = ''; document.body.classList.remove('menu'); if (!stan.gotowe) return; await zapisz(); const w = await zrob('nowa', {tagi: filtr.tag ? [filtr.tag] : []}); if (!filtr.tag) filtr = {widok: 'wszystkie'}; $('#szukaj').value = ''; await odswiez(); await otworz(w.guid); $('#tytul').focus(); });
$('#nowa').onclick = $('#nowa2').onclick = nowa;
addEventListener('keydown', e => { if (e.ctrlKey && e.key === 'n') { e.preventDefault(); nowa(); } if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); $('#szukaj').select(); } if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); bezp(zapisz)(); } });

/* ---- okna ---- */
function okno(h, tak, f, klik, zostaw) {
  const o = $('#okno'); o.innerHTML = h + `<div class="rz"><button class="zw" id="o-nie">${tak ? 'Anuluj' : 'Zamknij'}</button>${tak ? `<button class="gl" id="o-tak">${tak}</button>` : ''}</div>`; o.onclick = klik || null;
  $('#o-nie').onclick = () => o.close(); if (tak) $('#o-tak').onclick = bezp(async () => { await f(); if (!zostaw) o.close(); }); if (!o.open) o.showModal();
}
async function importuj(plik, o = {}) {
  if (!plik) return; await zapisz(); dymek('Wczytuję…'); await new Promise(r => setTimeout(r, 60));
  try {
    const w = await silnik.importuj(new Uint8Array(await plik.arrayBuffer()), o); if ($('#okno').open) $('#okno').close(); akt = null; filtr = {widok: 'wszystkie'}; await odswiez(); pusto(); navigator.storage?.persist?.().catch(() => {});
    if (w.sklej?.length) { await sklej(w.sklej); await odswiez(); }
    if (w.nowe?.length > 300) { okno(`<h2>${notatek(w.nowe.length)} nowych lub zmienionych</h2><p>To dużo jak na jeden raz. Mogę rozłożyć je po tematach albo zostawić do przeglądu.${ust.klucz ? ' Szacowany koszt: około ' + dol(szacunek(silnik.aiZnaki(w.nowe.map(x => x.guid)), w.nowe.length)) + '.' : ''}</p>`, 'Rozłóż po tematach', () => rozloz(w.nowe)); $('#o-nie').textContent = 'Zostaw'; return; }
    if (w.nowe?.length) return await rozloz(w.nowe);
    dymek((w.zNotatnika ? 'Połączono z drugą kopią. ' : 'Wczytano. ') + 'Masz ' + notatek(w.notatek) + (w.konflikty ? `. Zmienione w obu miejscach: ${w.konflikty}, starsze wersje są w historii notatek` : ''), stan.cofnij);
  } catch (e) {
    if (e.kod === 'STARSZA') return okno('<h2>Ta kopia jest starsza</h2><p>Masz już wczytaną nowszą kopię z JW Library. Wczytanie starszej może cofnąć notatki do dawnego stanu.</p>', 'Wczytaj mimo to', () => importuj(plik, {...o, wymus: 1}), null, 1);
    if (e.kod === 'BRAK') return okno(`<h2>Brakuje ${e.ile} ${e.ile === 1 ? 'notatki' : 'notatek'}</h2><p>Masz je w Notatniku, a w tej kopii ich nie ma. Zachowaj je, jeśli kopia jest z innego urządzenia. Usuń, jeśli skasowałeś je w JW Library.</p><button class="link" id="b-usun">Usuń je też z Notatnika</button>`, 'Zachowaj je', () => importuj(plik, {...o, brak: 'zachowaj'}), x => { if (x.target.id === 'b-usun') importuj(plik, {...o, brak: 'usun'}); }, 1);
    dymek(e.message);
  }
}
/* iOS otwiera arkusz udostępniania tylko od razu po dotknięciu, dlatego plik powstaje najpierw, a wysyła go drugi przycisk. */
function oddajPlik(el, tekst, zrobPlik, po) {
  const b = document.createElement('button'); b.className = 'gl'; b.textContent = tekst; el.replaceChildren(b);
  b.onclick = bezp(async () => {
    b.disabled = true; b.textContent = 'Przygotowuję…'; await zapisz(); await new Promise(r => setTimeout(r, 60));
    try {
      const p = await zrobPlik(), f = new File([p.dane], p.nazwa, {type: p.nazwa.endsWith('.zip') ? 'application/zip' : 'application/octet-stream'}); b.disabled = false; b.textContent = 'Udostępnij plik'; el.insertAdjacentHTML('beforeend', `<p class="male">${esc(p.nazwa)}, ${(p.dane.length / 1048576).toFixed(1).replace('.', ',')} MB</p>`);
      b.onclick = bezp(async () => {
        if (navigator.canShare?.({files: [f]})) { try { await navigator.share({files: [f]}); } catch (e) { if (e.name === 'AbortError') return; throw Error('Nie udało się udostępnić pliku: ' + e.message); } }
        else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = p.nazwa; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
        await po?.();
      });
    } catch (e) { b.disabled = false; b.textContent = tekst; throw e; }
  });
}
$('#jw').onclick = bezp(async () => {
  document.body.classList.remove('menu'); await zapisz(); if (!stan.gotowe) return pusto(); await odswiez(true);
  okno(`<h2>JW Library i kopie</h2>
  <h3>1. Wczytaj świeżą kopię z JW Library</h3><p>Zrób w JW Library kopię zapasową, zapisz ją w Plikach i wybierz tutaj. Nowe notatki same trafią do tematów${ust.klucz ? ' (robi to Claude)' : ''}, a Twoje porządki zostaną. Ostatnio wczytana: ${data(stan.kopia)}.</p><input type="file" id="plik2" aria-label="Plik kopii">
  <h3>2. Przekaż notatki do JW Library</h3><p>${stan.zmiany ? 'Do przeniesienia: ' + odm(stan.zmiany, 'zmieniona notatka', 'zmienione notatki', 'zmienionych notatek') + '.' : 'Nie ma nowych zmian do przeniesienia.'} Po udostępnieniu wybierz JW Library i potwierdź przywrócenie.</p><div id="e-jw"></div>
  <p class="uw">Przywracanie zastępuje wszystkie notatki i podkreślenia w JW Library na tym urządzeniu. Zawsze zaczynaj od kroku 1 i zachowaj tamtą kopię.</p>
  <h3>Kopia Notatnika</h3><p>Zawiera też kolory, przypięcia, działy i historię. Zapisz ją w Plikach co jakiś czas, bo usunięcie Notatnika z ekranu kasuje notatki. Na drugim urządzeniu wczytaj ją w kroku 1, a zmiany się połączą. ${stan.wlasna ? 'Ostatnia: ' + data(stan.wlasna) + '.' : 'Nie masz jeszcze żadnej.'}</p><div id="e-wl"></div>
  <h3>Zacznij od nowa</h3><p>Kasuje wszystkie notatki z Notatnika na tym urządzeniu. JW Library zostaje bez zmian.</p><button class="zw kosz" id="czysc-n">Wyczyść Notatnik</button>`);
  $('#czysc-n').onclick = wyczyscNotatnik;
  $('#plik2').onchange = e => importuj(e.target.files[0]);
  oddajPlik($('#e-jw'), 'Przygotuj plik dla JW Library', () => silnik.eksportuj());
  oddajPlik($('#e-wl'), 'Przygotuj kopię Notatnika', () => silnik.kopiaNotatnika(), async () => { await zrob('wlasna'); await odswiez(true); });
});

function wyczyscNotatnik() {
  okno(`<h2>Wyczyścić Notatnik?</h2><p>Zniknie ${notatek(stan.licz.wszystkie + stan.licz.puste + (stan.stare.schowane ? stan.stare.ile : 0))} z tego urządzenia, razem z tym, co tu dopisałeś. <b>Tego nie da się cofnąć.</b></p><p>Najpierw sprawdź, czy masz w Plikach kopię, którą chcesz potem wczytać. Wygląd i klucz do Claude zostaną.</p>`, 'Wyczyść', async () => {
    await zapisz(); akt = null; await silnik.mag.wyczysc(); history.replaceState(null, ''); location.reload();
  });
}
/* ---- stare notatki ---- */
$('#stare').onclick = bezp(async () => {
  document.body.classList.remove('menu'); if (!stan.gotowe) return pusto(); await zapisz(); await odswiez(true); const s = stan.stare, w = n => n.toLocaleString('pl-PL');
  if (!s.ile) return okno('<h2>Stare notatki</h2><p>Nie masz już starych notatek. Zostały strony tematów i to, co dopisujesz.</p>');
  okno(`<h2>Stare notatki</h2><p>To ${notatek(s.ile)} z JW Library, które nie są stroną tematu ani przypięte. Notatki nowsze niż ostatnia wczytana kopia zawsze zostają na wierzchu.</p>
  <button class="gl szer" data-st="${s.schowane ? 'pokaz' : 'schowaj'}">${s.schowane ? 'Pokaż stare notatki' : 'Schowaj stare notatki'}</button><p class="male">${s.schowane ? 'Teraz są schowane. Nadal znajdziesz je przy wersetach, w etykietach i przez „Szukaj też w starych”.' : 'Znikną z list i tematów, a niczego nie stracisz. W każdej chwili możesz je pokazać.'}</p>
  ${s.doKosza ? `<h3>Usuń je z Notatnika</h3><p>Do kosza trafi ${w(s.doKosza)}. ${s.ile - s.doKosza ? `Zostanie ${w(s.ile - s.doKosza)} długich notatek, do których prowadzą odnośniki ze stron tematów. ` : ''}Z kosza można je przywrócić.</p><p class="uw">Jeśli potem przygotujesz plik dla JW Library i go tam przywrócisz, te notatki znikną też z JW Library.</p><button class="zw kosz szer" data-st="kosz">Przenieś do kosza</button>` : ''}`, null, null, bezp(async e => {
    const co = e.target.closest('[data-st]')?.dataset.st; if (!co) return;
    if (co === 'kosz') return okno(`<h2>Przenieść ${notatek(s.doKosza)} do kosza?</h2><p>Zrób wcześniej kopię Notatnika w zakładce Kopie. Możesz to też od razu cofnąć.</p>`, 'Przenieś do kosza', async () => { dymek('Przenoszę…'); await new Promise(r => setTimeout(r, 60)); const x = await zrob('stare', {co}); await poStarych(); dymek('W koszu: ' + notatek(x.ile), 1); });
    await zrob('stare', {co}); $('#okno').close(); await poStarych(); dymek(co === 'schowaj' ? 'Stare notatki są schowane.' : 'Stare notatki są znowu widoczne.', 1);
  }));
});
async function poStarych() { akt = null; filtr = {widok: 'wszystkie'}; $('#szukaj').value = ''; pusto(); await odswiez(); }

/* ---- porządki ---- */
async function porzadki() {
  await zapisz(); const p = await api('/api/porzadki'); akt = null; filtr = {widok: 'porzadki'}; bok(); wejdz(); document.body.classList.remove('menu');
  const gr = (g, i, r) => `<div class="gr" data-r="${r}" data-i="${i}">${g.map(t => `<label><input type="checkbox" ${r === 'identyczne' ? 'checked' : ''} value="${esc(t.nazwa)}"><span>${esc(t.nazwa)}</span><i>${t.ile}</i></label>`).join('')}<div class="rz"><input value="${esc(g[0].nazwa.trim())}" aria-label="Nazwa po połączeniu"><button class="zw" data-c="polacz">Połącz zaznaczone</button></div></div>`;
  $('#edytor').innerHTML = `<div class="por"><button id="wroc">‹ Lista</button><h1>Porządki w etykietach</h1><p>Masz ${odm(stan.tagi.length, 'etykietę', 'etykiety', 'etykiet')}, z czego ${p.pojedyncze} użyto tylko raz. Łączenie nie zmienia treści notatek i można je od razu cofnąć.</p>
  ${p.puste.length ? `<h2>Nieużywane (${p.puste.length})</h2><p>${esc(p.puste.map(t => t.trim()).join(', '))}</p><button class="zw" data-c="puste">Usuń nieużywane</button>` : ''}
  ${p.identyczne.length ? `<h2>Takie same, różnie zapisane (${p.identyczne.length})</h2><p>Różnią się tylko wielkością liter, spacją lub znakiem.</p><button class="gl" data-c="wszystkie">Połącz wszystkie ${p.identyczne.length}</button>${p.identyczne.map((g, i) => gr(g, i, 'identyczne')).join('')}` : ''}
  ${p.podobne.length ? `<h2>Bardzo podobne (${p.podobne.length})</h2><p>To tylko podpowiedzi. Zaznacz te, które znaczą to samo.</p>${p.podobne.map((g, i) => gr(g, i, 'podobne')).join('')}` : ''}
  <h2>Zmień pojedynczą etykietę</h2><div class="gr"><input id="pe" list="pel" placeholder="Wybierz etykietę" aria-label="Etykieta" style="width:100%"><datalist id="pel">${stan.tagi.map(t => `<option value="${esc(t.nazwa)}">`).join('')}</datalist><div class="rz"><input id="pn" placeholder="Nowa nazwa" aria-label="Nowa nazwa"><button class="zw" data-c="nazwa">Zmień nazwę</button></div><div class="rz"><select id="pd" aria-label="Dział">${stan.dzialy.map(d => `<option>${esc(d)}</option>`).join('')}</select><button class="zw" data-c="dzial">Przenieś do działu</button><button class="zw" data-c="usun">Usuń etykietę</button></div></div></div>`;
  $('#wroc').classList.add('zawsze'); $('#wroc').onclick = wroc;
  $('#pe').onchange = e => { const t = stan.tagi.find(t => t.nazwa === e.target.value); if (t) { $('#pd').value = t.dzial; $('#pn').value = t.nazwa.trim(); } };
  $('.por').onclick = bezp(async e => {
    const c = e.target.dataset.c; if (!c) return; const g = e.target.closest('.gr'), przew = $('#edytor').scrollTop; let kom = 'Gotowe';
    const wyb = () => { const t = stan.tagi.find(t => t.nazwa === $('#pe').value); if (!t) throw Error('Najpierw wybierz etykietę z listy.'); return t.nazwa; };
    if (c === 'polacz') { const z = [...g.querySelectorAll(':checked')].map(x => x.value), cel = g.querySelector('.rz input').value.trim(); if (z.length < 2) throw Error('Zaznacz co najmniej dwie etykiety.'); await zrob('polacz', {zrodla: z, cel}); kom = 'Połączono w „' + cel + '”'; }
    if (c === 'wszystkie') { await zrob('polacz_wiele', {grupy: p.identyczne.map(g => ({zrodla: g.map(t => t.nazwa), cel: g[0].nazwa.trim()}))}); kom = 'Połączono takie same etykiety'; }
    if (c === 'puste') { await zrob('usun_puste_tagi'); kom = 'Usunięto nieużywane etykiety'; }
    if (c === 'nazwa') { const n = $('#pn').value.trim(); await zrob('polacz', {zrodla: [wyb()], cel: n}); kom = 'Nowa nazwa: „' + n + '”'; }
    if (c === 'usun') { await zrob('usun_tag', {nazwa: wyb()}); kom = 'Usunięto etykietę, notatki zostały'; }
    if (c === 'dzial') { await zrob('dzial', {nazwa: wyb(), dzial: $('#pd').value}); kom = 'Przeniesiono do działu „' + $('#pd').value + '”'; }
    await odswiez(); await porzadki(); $('#edytor').scrollTop = przew; dymek(kom, c !== 'dzial');
  });
}
$('#porzadki').onclick = bezp(() => stan.gotowe ? porzadki() : pusto());

/* ---- drzewo myśli ---- */
let powrot = '', otwarte = new Set(), sesja = null;
const EKRANY = {porzadki: () => porzadki(), drzewo: () => drzewoEkran(), przeglad: () => sesja ? karta() : przeglad(), nowe: () => noweEkran(), praca: () => pracaEkran(), ai: () => aiEkran()};
async function ekran(nazwa, html) {
  await zapisz(); akt = null; powrot = ''; filtr = {widok: nazwa}; bok(); document.body.classList.remove('menu', 'skup'); document.body.classList.add('nota', 'ekran');
  $('#edytor').innerHTML = html; $('#edytor').scrollTop = 0;
}
const doGalezi = async (id, nazwa) => { filtr = {gal: id, nazwa}; $('#szukaj').value = ''; pusto(); bok(); await wczytaj(); };
let drzewoY = 0;
async function drzewoEkran() {
  await ekran('drzewo', `<div class="por drz"><h1>Drzewo myśli</h1><p>${stan.drzewo.length} działów, a w nich ${tematow(stan.drzewo.reduce((a, p) => a + p.g.length, 0))}. Dotknij działu, żeby go otworzyć.</p><button class="gl szer mys" data-mysl="1">Dopisz myśl</button>
  ${stan.drzewo.map(p => { const o = otwarte.has(p.id); return `<section class="pien ${o ? 'otw' : ''}"><button class="pien-n" data-pien="${p.id}" aria-expanded="${o}"><span><b>${esc(p.nazwa)}</b>${o ? '' : `<small>${esc(p.g.map(g => g.nazwa).join(', '))}</small>`}</span><i>${tematow(p.g.length)}</i></button>${o ? `<div class="galezie">${p.g.map(g => { const n = g.spis.filter(s => s[0] === 3).length; return `<button class="${ostTemat === g.id ? 'ost' : ''}" data-gal="${g.id}"><span>${esc(g.nazwa)}<small>${[ostTemat === g.id && 'ostatnio otwarty', g.strona ? n ? podtematow(n) : 'strona gotowa' : 'bez strony', notatek(g.pewne + g.prop)].filter(Boolean).join(', ')}</small></span></button>`; }).join('')}<div class="pien-a"><button class="link" data-prz="${p.id}">Przejrzyj ten dział</button><button class="link" data-nowa="${p.id}">Nowa gałąź</button></div></div>` : ''}</section>`; }).join('')}
  <button class="zw szer" data-gal="?" data-nz="Bez rozpoznanego tematu">Bez rozpoznanego tematu (${stan.nieznane.toLocaleString('pl-PL')})</button></div>`);
  $('.drz').onclick = bezp(async e => {
    const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
    if (x.pien) { const s = $('#edytor').scrollTop; otwarte.has(x.pien) ? otwarte.delete(x.pien) : otwarte.add(x.pien); await drzewoEkran(); $('#edytor').scrollTop = s; }
    if (x.mysl) return nowaMysl(); if (x.gal === '?') return doGalezi(x.gal, x.nz); if (x.gal) { drzewoY = $('#edytor').scrollTop; const st = temat(x.gal).strona; await doTematu(x.gal); if (st) powrot = 'drzewo'; return; } if (x.prz) await zacznij('pien-' + x.prz); if (x.nowa) nowaGalaz(x.nowa, async () => { await odswiez(true); await drzewoEkran(); });
  });
}
function nowaGalaz(pien, po) { okno(`<h2>Nowa gałąź</h2><p>W dziale „${esc(stan.drzewo.find(p => p.id === pien).nazwa)}”. Notatnik sam podpowie notatki, w których są słowa z nazwy.</p><input id="ng" aria-label="Nazwa gałęzi" placeholder="Na przykład: Pokora Mojżesza">`, 'Dodaj', async () => { const w = await zrob('galaz_zapisz', {nazwa: $('#ng').value, pien}); await po(w.id); }); $('#ng').focus(); }
function wybierzGalaz(f, zdejmij) {
  const rys = () => { const q = norm($('#wg').value); $('#wgw').innerHTML = stan.drzewo.map(p => { const g = p.g.filter(g => !q || norm(g.nazwa + ' ' + p.nazwa).includes(q)); return g.length ? `<h3>${esc(p.nazwa)}</h3>` + g.map(g => `<button data-g="${g.id}">${esc(g.nazwa)}</button>`).join('') : ''; }).join('') || '<p class="male">Nie ma takiej gałęzi. Nową dodasz w Drzewie.</p>'; };
  okno(`<h2>Wybierz gałąź</h2><input id="wg" type="search" placeholder="Znajdź gałąź" aria-label="Znajdź gałąź">${zdejmij ? '<button class="link" data-zd="1">Zdejmij z drzewa</button>' : ''}<div class="wyb" id="wgw"></div>`, null, null, bezp(async e => { const b = e.target.closest('[data-g],[data-zd]'); if (!b) return; $('#okno').close(); await (b.dataset.zd ? zdejmij() : f(b.dataset.g)); })); $('#wg').oninput = rys; rys();
}
/* Przyciski nad listą, gdy oglądasz jedną gałąź. */
function galazAkcje() {
  const e = $('#gal-akcje'), g = filtr.gal && filtr.gal !== '?' && stan.drzewo.flatMap(p => p.g).find(g => g.id === filtr.gal); e.hidden = !filtr.gal; if (!filtr.gal) return;
  e.innerHTML = `<button class="link" data-x="wroc">‹ Drzewo</button>${g ? `<button class="gl" data-x="zbierz">${g.strona ? 'Uzupełnij stronę tematu' : 'Zbierz w jedną stronę'}</button>` : ''}${g?.prop ? `<button class="link" data-x="zatw">Zatwierdź ${notatek(g.prop)}</button>` : ''}${g ? '<button class="link" data-x="nazwa">Zmień nazwę</button>' : ''}${g?.wlasna ? '<button class="link" data-x="usun">Usuń gałąź</button>' : ''}`;
  e.onclick = bezp(async v => {
    const x = v.target.dataset.x; if (x === 'wroc') return drzewoEkran(); if (x === 'zbierz') return zbieraj({gal: g.id});
    if (x === 'zatw') okno(`<h2>Zatwierdzić ${notatek(g.prop)}?</h2><p>Zostaną w gałęzi „${esc(g.nazwa)}” i nie pojawią się już w przeglądzie. Możesz to cofnąć.</p>`, 'Zatwierdź', async () => { const w = await zrob('zatwierdz', {id: g.id}); await odswiez(); dymek('Zatwierdzono: ' + w.ile, 1); });
    if (x === 'nazwa') okno(`<h2>Nazwa gałęzi</h2><input id="ng" aria-label="Nazwa gałęzi" value="${esc(g.nazwa)}">`, 'Zapisz', async () => { const nazwa = $('#ng').value.trim(); await zrob('galaz_zapisz', {id: g.id, nazwa}); filtr.nazwa = nazwa; await odswiez(); });
    if (x === 'usun') okno('<h2>Usunąć gałąź?</h2><p>Notatki zostaną i dostaną nowe propozycje.</p>', 'Usuń', async () => { await zrob('usun_galaz', {id: g.id}); await odswiez(true); await drzewoEkran(); });
  });
}

/* ---- przegląd ---- */
const GRUPY = {pewne: ['Puste i powtórzone', 'Bez etykiety, nic w nich nie ma albo są drugi raz w tym samym miejscu'], program: ['Program zebrań', 'Nazwiska i krótkie wpisy'], tytul: ['Sam tytuł', 'Zaznaczony fragment bez Twojej myśli'], krotkie: ['Bardzo krótkie', 'Do 8 słów, bez etykiety'], reszta: ['Bez rozpoznanego tematu', 'Sam wybierasz gałąź']}, PORCJA = 20;
async function przeglad() {
  sesja = null; const p = await api('/api/przeglad'), g = p.grupy, zost = Object.values(g).reduce((a, b) => a + b, 0), proc = Math.floor(100 * p.zrobione / Math.max(1, p.zrobione + zost));
  const w = (k, n, o) => g[k] ? `<button class="wiersz" data-gr="${k}"><span><b>${esc(n)}</b>${o ? `<small>${esc(o)}</small>` : ''}</span><i>${g[k].toLocaleString('pl-PL')}</i></button>` : '';
  await ekran('przeglad', `<div class="por prz"><h1>Przegląd</h1><p>Zobaczysz jedną notatkę naraz, po ${PORCJA} w porcji. Usunięte trafiają do kosza.</p>
  <div class="post" role="img" aria-label="Przejrzane ${proc} procent"><span style="width:${proc}%"></span></div><p class="male">Przejrzane: ${p.zrobione.toLocaleString('pl-PL')}. Zostało: ${zost.toLocaleString('pl-PL')}. W koszu: ${p.kosz.toLocaleString('pl-PL')}.</p>${stan.praca ? `<button class="wiersz" data-praca="1"><span><b>${idzie ? 'Claude czyta notatki' : 'Dokończ pracę Claude'}</b><small>Zostało: ${stan.praca.zostalo.toLocaleString('pl-PL')}</small></span><i>›</i></button>` : ''}<button class="wiersz" data-ai="1"><span><b>${ust.klucz ? 'Claude' : 'Podłącz Claude'}</b><small>${ust.klucz ? 'Ustawienia, próba i dotychczasowe notatki' : 'Sam rozłoży nowe notatki po tematach'}</small></span><i>›</i></button>${stan.nowe?.ile ? `<button class="wiersz" data-nowe="1"><span><b>Nowe z JW Library</b><small>${data(stan.nowe.kiedy)}${stan.nowe.bez ? ', bez tematu: ' + stan.nowe.bez : ''}</small></span><i>${stan.nowe.ile}</i></button>` : ''}
  ${g.pewne ? `<div class="uw"><b>${notatek(g.pewne)} bez treści lub powtórzone</b><p>Nie mają etykiety. Możesz usunąć je od razu.</p><button class="gl" data-pewne="1">Przenieś do kosza</button> <button class="link" data-gr="pewne">Zobacz</button></div>` : ''}
  ${g.program + g.tytul + g.krotkie ? '<h2>Zacznij od tych</h2>' : ''}${['program', 'tytul', 'krotkie'].map(k => w(k, ...GRUPY[k])).join('')}
  <h2>Według tematu</h2>${p.pnie.map(x => w('pien-' + x.id, x.nazwa)).join('')}${w('reszta', ...GRUPY.reszta)}</div>`);
  $('.prz').onclick = bezp(async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.nowe) return noweEkran(); if (b.dataset.praca) return pracaEkran(); if (b.dataset.ai) return aiEkran(); if (b.dataset.gr) return zacznij(b.dataset.gr);
    if (b.dataset.pewne) okno(`<h2>Przenieść do kosza ${notatek(g.pewne)}?</h2><p>Możesz to cofnąć albo przywrócić je z kosza.</p>`, 'Przenieś', async () => { const r = await zrob('usun_pewne'); await odswiez(); await przeglad(); dymek('Do kosza: ' + notatek(r.ile), 1); }); });
}
async function zacznij(gr) { const w = await api('/api/kolejka?grupa=' + encodeURIComponent(gr)); sesja = {gr, k: w.guidy, i: 0, w: [], porcja: 0, n: {kosz: 0, zostaw: 0, galaz: 0}}; await karta(); }
const nazwaGr = gr => GRUPY[gr]?.[0] || stan.drzewo.find(p => 'pien-' + p.id === gr)?.nazwa || '';
async function karta() {
  const s = sesja; let n = null; while (s.i < s.k.length && !(n = await api('/api/karta?guid=' + encodeURIComponent(s.k[s.i])))) s.i++;
  const gora = `<div class="kg"><button class="link" data-c="koniec">‹ Przegląd</button><span class="male">${esc(nazwaGr(s.gr))}, zostało ${(s.k.length - s.i).toLocaleString('pl-PL')}</span><button class="link" data-c="cofnij" ${s.w.length ? '' : 'disabled'}>Cofnij</button></div>`;
  if (!n || s.porcja >= PORCJA) await ekran('przeglad', `<div class="karty">${gora}<div class="pusto"><h1>${n ? 'Porcja gotowa' : 'Ta grupa jest gotowa'}</h1><p>Do kosza: ${s.n.kosz}. Zostawione: ${s.n.zostaw}. Na drzewie: ${s.n.galaz}.</p>${n ? `<button class="gl" data-c="dalej">Następne ${Math.min(PORCJA, s.k.length - s.i)}</button> ` : ''}<button class="zw" data-c="koniec">Zakończ</button></div></div>`);
  else await ekran('przeglad', `<div class="karty">${gora}<article class="karta" id="karta"><small>${esc([n.zrodlo, data(n.utworzono)].filter(Boolean).join(' · '))}</small>${n.tytul ? `<h1>${esc(n.tytul)}</h1>` : ''}<div class="kt">${n.tresc ? naHtml(n.tresc) : '<p class="male">Bez treści</p>'}</div>${n.tagi.length ? `<p class="male">Etykiety: ${esc(n.tagi.map(t => t.trim()).join(', '))}</p>` : ''}${n.podobna ? `<p class="masz"><b>Masz już podobną (${n.podobna.ile}%):</b> ${esc(zdanie(n.podobna.tekst))}</p>` : ''}<button class="link" data-c="otworz">Otwórz i popraw</button></article>
  <div class="kd"><div class="kgal">${n.prop.map((x, i) => `<button class="${i ? 'prop' : 'gl'}" data-gal="${x.id}">${esc(x.nazwa)}</button>`).join('')}<button class="prop" data-c="inna">${n.prop.length ? 'Inna gałąź' : 'Wybierz gałąź'}</button></div><div class="kp"><button class="zw kosz" data-c="kosz">Do kosza</button><button class="zw" data-c="pomin">Później</button><button class="zw" data-c="zostaw">Zostaw</button></div></div></div>`);
  let zaj = false; const guid = n?.guid;
  const dec = async (co, galaz) => { if (zaj) return; zaj = true; try { await zrob('decyzja', {guid, co, galaz}); s.w.push({guid, co}); s.n[co]++; s.porcja++; s.i++; stan = await api('/api/stan'); await karta(); } finally { zaj = false; } };
  $('.karty').onclick = bezp(async e => {
    const b = e.target.closest('button'); if (!b || zaj) return; const c = b.dataset.c; if (b.dataset.gal) return dec('galaz', b.dataset.gal);
    if (c === 'kosz' || c === 'zostaw') return dec(c); if (c === 'inna') return wybierzGalaz(id => dec('galaz', id));
    if (c === 'pomin') { s.k.push(...s.k.splice(s.i, 1)); return karta(); } if (c === 'dalej') { s.porcja = 0; return karta(); }
    if (c === 'koniec') { await odswiez(); return przeglad(); } if (c === 'otworz') { await otworz(guid); powrot = 'przeglad'; return; }
    if (c === 'cofnij' && s.w.length) { const x = s.w.at(-1); await zrob('decyzja_cofnij', x); s.w.pop(); s.n[x.co]--; s.porcja = Math.max(0, s.porcja - 1); s.k = s.k.filter((g, i) => i < s.i || g !== x.guid); const j = s.k.indexOf(x.guid); if (j >= 0) { s.k.splice(j, 1); s.i--; } s.k.splice(s.i, 0, x.guid); stan = await api('/api/stan'); return karta(); }
  });
  const k = $('#karta'); if (!k) return; let x0 = null, y0, dx = 0;  // w lewo: kosz, w prawo: zostaw
  k.onpointerdown = e => { if (e.pointerType !== 'mouse') { x0 = e.clientX; y0 = e.clientY; dx = 0; } }; k.onpointermove = e => { if (x0 === null) return; dx = e.clientX - x0; if (Math.abs(dx) > 12) { k.style.transform = `translateX(${dx}px) rotate(${dx / 40}deg)`; k.dataset.ruch = Math.abs(dx) < 100 ? '' : dx < 0 ? 'kosz' : 'zostaw'; } };
  k.onpointerup = bezp(async () => { const d = dx; x0 = null; dx = 0; if (Math.abs(d) >= 100) return dec(d < 0 ? 'kosz' : 'zostaw'); k.style.transform = ''; k.dataset.ruch = ''; }); k.onpointercancel = () => { x0 = null; dx = 0; k.style.transform = ''; k.dataset.ruch = ''; };
}
for (const b of document.querySelectorAll('[data-ek]')) b.onclick = bezp(async () => {
  if (!stan.gotowe) return pusto(); const c = b.dataset.ek; await zapisz(); powrot = ''; if (c === 'drzewo') return drzewoEkran(); if (c === 'przeglad') return EKRANY.przeglad(); if (c === 'kopie') return $('#jw').onclick();
  filtr = {widok: 'wszystkie'}; $('#szukaj').value = ''; pusto(); await odswiez();
});

/* ---- strony tematów ---- */
const zdanie = t => t.length > 420 ? t.slice(0, t.lastIndexOf(' ', 420)) + '…' : t;
const tekstLi = m => m.link ? m.nazwa + (m.zrodlo ? ` (${m.zrodlo})` : '') : m.tekst + (m.zrodlo && !m.tekst.includes(m.zrodlo) ? ` (${m.zrodlo})` : '');
/* Dopisuje myśli do działów strony i zostawia resztę tekstu bez zmian. Zwraca nowy HTML. */
function wstawMysli(html, mysli) {
  const d = document.createElement('div'); d.innerHTML = html; const SL = t => new Set(norm(t).match(/[a-z0-9]{5,}/g)?.map(x => x.slice(0, 6)) || []);
  const zn = new WeakMap(), SE = e => { let x = zn.get(e); if (!x) zn.set(e, x = SL(e.textContent)); return x; }, linki = new Set([...d.querySelectorAll('a[data-note]')].map(e => e.dataset.note));
  const nagl = () => [...d.children].filter(e => SEKCJE.includes(e.textContent.trim()));
  for (const m of mysli) {
    let h = nagl().find(e => e.textContent.trim() === m.sekcja);
    if (!h) { h = document.createElement('h2'); h.textContent = m.sekcja; const po = nagl().find(e => SEKCJE.indexOf(e.textContent.trim()) > SEKCJE.indexOf(m.sekcja)); po ? po.before(h) : d.append(h); }
    const w = []; for (let e = h.nextElementSibling; e && !SEKCJE.includes(e.textContent.trim()); e = e.nextElementSibling) w.push(e);
    const li = document.createElement('li'); if (m.link) { if (linki.has(m.guid)) continue; linki.add(m.guid); const x = document.createElement('a'); x.dataset.note = m.guid; x.textContent = tekstLi(m); li.append(x); } else li.textContent = tekstLi(m);
    // Myśl trafia obok najbardziej podobnej w tym samym dziale.
    const a = SL(m.tekst); let naj = 1, obok = null; for (const e of w.flatMap(e => e.nodeName === 'UL' ? [...e.children] : [])) { const b = SE(e), k = [...a].filter(x => b.has(x)).length; if (k > naj) { naj = k; obok = e; } }
    if (obok) { obok.after(li); continue; } let ul = w.filter(e => e.nodeName === 'UL' && e.className !== 'zad').at(-1); if (!ul) { ul = document.createElement('ul'); (w.filter(e => e.textContent.trim()).at(-1) || h).after(ul); } ul.append(li);
  }
  return d.innerHTML;
}
const htmlStrony = async gal => { const g = stan.drzewo.flatMap(p => p.g).find(x => x.id === gal); if (!g?.strona) return ''; const n = await api('/api/notatka?guid=' + encodeURIComponent(g.strona)); return n.html ? oczysc(n.html) : naHtml(n.tresc); };
const jakoTekst = html => { const d = document.createElement('div'); d.innerHTML = html; return naTekst(d); };
const nazwaGal = id => stan.drzewo.flatMap(p => p.g).find(g => g.id === id)?.nazwa || '';
/* ---- nowe z JW Library ---- */
async function rozloz(lista) {
  if (ust.klucz) return aiPraca('nowe', lista.map(x => ({...x, nowa: 1}))); const wpisy = await api('/api/plan', {lista}), G = new Map(); for (const w of wpisy) if (w.stan === 'dopisz') for (const g of w.gale) { if (!G.has(g)) G.set(g, []); G.get(g).push(w); }
  const strony = []; for (const [gal, M] of G) { const html = wstawMysli(await htmlStrony(gal), M); strony.push({gal, html, tresc: jakoTekst(html)}); }
  await zrob('auto_dopisz', {strony, wpisy}); await odswiez(true); await noweEkran(); if (strony.length) dymek('Dopisano: ' + wpisy.filter(w => w.stan === 'dopisz').length, 1);
}
/* Łączy różne wersje tej samej strony, żeby nie zginęła żadna myśl. */
async function sklej(L) {
  for (const {gal, tresc} of L) {
    let sekcja = 'Inne myśli'; const M = []; for (const l of tresc.split('\n')) { const t = l.replace(/^[•☐☑\s]+/, '').trim(); if (SEKCJE.includes(t)) sekcja = t; else if (t) M.push({tekst: t, zrodlo: '', sekcja}); }
    const B = await api('/api/brak', {gal, mysli: M}); if (!B.length) continue; const html = wstawMysli(await htmlStrony(gal), B); await zrob('auto_dopisz', {cicho: 1, strony: [{gal, html, tresc: jakoTekst(html)}]});
  }
}
async function noweEkran() {
  const o = await api('/api/ostatnie'); if (!o) return przeglad(); const W = o.wpisy, ile = s => W.filter(w => w.stan === s).length;
  const poz = (w, i) => { const g = w.gale || [], T = [...new Set([...g, ...(w.prop || [])])]; return `<div class="mysl">${w.link ? '<small class="propoz">Dłuższa notatka, na stronie będzie odnośnik do całości</small>' : ''}<p class="nt">${esc(w.link ? w.nazwa : zdanie(w.tekst))}</p><small class="male">${esc([w.zrodlo, ...(w.etyk || [])].filter(Boolean).join(' · '))}</small>${w.pryw ? '<p class="propoz">Prywatna, nie wysłałem jej</p>' : ''}${w.stan === 'jest' ? `<p class="masz"><b>Już jest w „${esc(nazwaGal(w.byla))}”:</b> ${esc(zdanie(w.naj))}</p>` : ''}<div class="mo2">${T.map(x => `<button class="prop ${g.includes(x) ? 'on' : ''}" aria-pressed="${g.includes(x)}" data-t="${x}" data-i="${i}">${g.includes(x) ? '✓' : '+'} ${esc(nazwaGal(x))}</button>`).join('')}<button class="prop" data-inny="${i}">Inny temat</button></div><div class="mo2"><button class="link" data-org="${esc(w.guid)}">Otwórz notatkę</button>${w.link ? `<button class="link" data-mysli="${esc(w.guid)}">Wybierz z niej myśli</button>` : ''}</div></div>`; };
  const gr = (s, n, op, zw) => ile(s) ? `<details data-gr="${s}" ${zw ? '' : 'open'}><summary><h2>${n} (${ile(s)})</h2></summary>${op ? `<p class="male">${op}</p>` : ''}${W.map((w, i) => w.stan === s ? poz(w, i) : '').join('')}</details>` : '', sc = $('.nowe') ? $('#edytor').scrollTop : 0, otw = $('.nowe') && new Set([...document.querySelectorAll('.nowe details[open]')].map(e => e.dataset.gr));
  await ekran('nowe', `<div class="por zb nowe"><button class="link" data-c="wroc">‹ Przegląd</button><h1>${o.ai ? 'Co dopisał Claude' : 'Nowe z JW Library'}</h1><p>${W.length ? `Dopisane do tematów: ${ile('dopisz')}. Powtórki: ${ile('jest')}. Bez tematu: ${ile('bez')}. Bez treści: ${ile('krotkie')}.${ile('slabe') ? ` Mniej ważne: ${ile('slabe')}.` : ''}${o.ai ? ` Koszt: ${dol(o.ai)}.` : ''}` : 'Nie ma nowych myśli.'} Notatki z JW Library zostały bez zmian.</p>
  ${gr('bez', 'Wybierz temat', 'Tu nie mam pewności. Dotknij tematu, a dopiszę. Możesz wybrać kilka.')}${gr('dopisz', 'Dopisane', '')}${gr('slabe', 'Mniej ważne', 'Nie dopisałem ich do tematów.', 1)}${gr('jest', 'Powtórki', 'Nie dopisałem ich drugi raz.', 1)}${gr('krotkie', 'Bez treści', 'Pominąłem je.', 1)}</div>`);
  if (otw) for (const e of document.querySelectorAll('.nowe details')) e.open = otw.has(e.dataset.gr); $('#edytor').scrollTop = sc;
  /* Dodaje myśl do tematu albo ją zdejmuje. Jedna myśl może być w kilku tematach. */
  const przelacz = async (i, gal) => {
    const w = W[i], ma = (w.gale || []).includes(gal), strony = []; let html = await htmlStrony(gal);
    if (ma) { const d = document.createElement('div'); d.innerHTML = html; const li = [...d.querySelectorAll('li,p')].find(e => e.textContent.trim() === tekstLi(w).trim());
      if (li) { const ul = li.closest('ul'); li.remove(); if (ul && !ul.children.length) { const h = ul.previousElementSibling; ul.remove(); if (h && SEKCJE.includes(h.textContent.trim()) && (!h.nextElementSibling || SEKCJE.includes(h.nextElementSibling.textContent.trim()))) h.remove(); } strony.push(d.textContent.trim() ? {gal, html: d.innerHTML, tresc: naTekst(d)} : {gal, pusta: 1}); } else if (d.textContent.trim()) throw Error('Ta myśl jest już zmieniona na stronie tematu. Popraw ją tam.'); }
    else if (w.stan !== 'jest' && !w.link && !(await api('/api/brak', {gal, mysli: [{tekst: w.tekst}]})).length) { await zrob('auto_dopisz', {strony: [], kiedy: o.kiedy, wpisy: W.map((x, j) => j === i && !(w.gale || []).length ? {...x, stan: 'jest', naj: x.tekst, byla: gal} : x)}); await odswiez(true); await noweEkran(); return dymek('Ta myśl już jest w: ' + nazwaGal(gal)); }
    else { html = wstawMysli(html, [{...w, sekcja: w.sekcja || 'Inne myśli'}]); strony.push({gal, html, tresc: jakoTekst(html)}); }
    const gale = ma ? w.gale.filter(x => x !== gal) : [...(w.gale || []), gal], et = await api('/api/etucz', {guid: w.guid});
    await zrob('auto_dopisz', {strony, kiedy: o.kiedy, ucz: et ? {et, gal, tak: !ma} : null, wpisy: W.map((x, j) => j === i ? {...x, sekcja: x.sekcja || 'Inne myśli', gale, stan: gale.length ? 'dopisz' : 'bez'} : x)});
    await odswiez(true); await noweEkran(); dymek((ma ? 'Zdjęto z: ' : 'Dopisano do: ') + nazwaGal(gal) + (et && !ma ? `. Zapamiętam to dla etykiety „${et.trim()}”` : ''), 1);
  };
  $('.nowe').onclick = bezp(async e => { const b = e.target.closest('button'); if (!b) return; const x = b.dataset; if (x.c === 'wroc') return przeglad(); if (x.t) return przelacz(+x.i, x.t); if (x.inny !== undefined) return wybierzGalaz(g => (W[+x.inny].gale || []).includes(g) ? null : przelacz(+x.inny, g)); if (x.mysli) return zbieraj({guid: x.mysli});
    if (x.org) { await otworz(x.org); powrot = 'nowe'; } });
}
/* ---- Claude ---- */
const AI0 = {klucz: '', model: 'dokladny', prywatne: [], limit: 5, wydane: {}, stawka: {}}, wczytajAI = () => { try { return {...AI0, ...JSON.parse(localStorage.getItem('notatnik-ai') || '{}')}; } catch { return {...AI0}; } };
let ust = wczytajAI(), praca = null, idzie = false, przerwij = false; const zapiszAI = z => { ust = {...ust, ...z}; localStorage.setItem('notatnik-ai', JSON.stringify(ust)); };
const mies = () => new Date().toISOString().slice(0, 7), wydano = () => ust.wydane[mies()] || 0, dol = x => x < .01 ? 'mniej niż 0,01 $' : x.toFixed(2).replace('.', ',') + ' $', frazy = () => ust.prywatne.map(norm).filter(p => p.length > 2);
const licz = usd => { zapiszAI({wydane: {[mies()]: wydano() + usd}}); if (praca) praca.koszt += usd; };
/* Szacunek dla wielu notatek. Po pierwszej pracy liczy z prawdziwego kosztu. */
function szacunek(znaki, ile, model = ust.model) { const m = AI_MODELE[model]; if (ust.stawka[model]) return znaki * ust.stawka[model]; return (znaki / 2.2 * 1.8 * m.we + znaki / 12000 * 2500 * m.cz + ile * 130 * m.wy) / 1e6; }
async function aiPraca(tryb, lista, granica) {
  if (idzie || praca) { if (!praca) throw Error('Claude już pracuje.'); praca.czeka.push(...lista); praca.ile += lista.length; return aiRusz(); }
  praca = {tryb, czeka: lista, ile: lista.length, znaki: silnik.aiZnaki(lista.map(x => x.guid)), wpisy: [], koszt: 0, granica: granica || null, faza: 1, od: new Date().toISOString()}; await zrob('ai_stan', {praca}); await aiRusz();
}
async function aiRusz() {
  if (idzie) return pracaEkran(); idzie = true; przerwij = false; let blokada = null, blad = null, W = null, zapis = Promise.resolve(), kiedyZapis = 0; praca.blad = null; praca.faza = 1; navigator.wakeLock?.request('screen').then(b => blokada = b).catch(() => {}); await pracaEkran();
  const model = ust.model, naLimicie = () => praca.granica ? praca.koszt >= praca.granica : wydano() >= ust.limit;
  try {
    W = await aiRozloz(silnik, praca, {u: {klucz: ust.klucz, model}, prywatne: frazy(), licz, stop: () => przerwij || naLimicie(), postep: pracaPostep,
      zapisz: () => { if (Date.now() - kiedyZapis < 4000 && praca.czeka.length) return zapis; kiedyZapis = Date.now(); return zapis = zapis.then(() => zrob('ai_stan', {praca})); }});
  } catch (e) { blad = e; }
  blokada?.release().catch(() => {}); idzie = false; await zapis.catch(() => {});
  if (blad) { praca.blad = blad.kod === 'stop' ? naLimicie() ? 'Osiągnięto limit kosztów.' : 'Zatrzymano.' : blad.message; if (!blad.kod) console.error(blad); await zrob('ai_stan', {praca}); await odswiez(true); if (filtr.widok === 'praca') await pracaEkran(); else dymek(praca.blad + ' Dokończysz w Przeglądzie.'); return; }
  await aiKoniec(W, model);
}
async function stronyZ(wpisy) { const G = new Map(), strony = []; for (const w of wpisy) if (w.stan === 'dopisz') for (const g of w.gale) { if (!G.has(g)) G.set(g, []); G.get(g).push(w); } for (const [gal, M] of G) { const html = wstawMysli(await htmlStrony(gal), M); strony.push({gal, html, tresc: jakoTekst(html)}); await new Promise(r => setTimeout(r)); } return strony; }
async function aiKoniec(W, model) {
  const p = praca, otwarta = akt?.guid, naPracy = filtr.widok === 'praca'; await zapisz(); if (p.znaki > 20000) zapiszAI({stawka: {...ust.stawka, [model]: p.koszt / p.znaki}});
  if ($('#ai-post')) $('#ai-post').textContent = 'Zapisuję na stronach tematów…'; const strony = await stronyZ(W), n = s => W.filter(w => w.stan === s).length; praca = null; await zrob('ai_stan', {praca: null}); await zrob('auto_dopisz', {strony, ai: p.koszt, ...(p.tryb === 'wszystko' ? {} : {wpisy: W})}); await odswiez(true);
  if (p.tryb === 'wszystko') { if (naPracy) await drzewoEkran(); else if (otwarta) await otworz(otwarta); return okno(`<h2>Gotowe</h2><p>Claude przeczytał ${notatek(p.ile)}. Dopisał ${n('dopisz').toLocaleString('pl-PL')} myśli na ${strony.length} stronach tematów. Pominął powtórki (${n('jest')}), mniej ważne (${n('slabe')}) i zapiski bez treści (${n('krotkie')}).</p><p>Oryginały zostały bez zmian. Koszt: ${dol(p.koszt)}.</p><button class="link" id="ai-cof">Cofnij całość</button>`, null, null, bezp(async e => { if (e.target.id === 'ai-cof') { $('#okno').close(); await zrob('cofnij'); await odswiez(true); await drzewoEkran(); dymek('Cofnięto'); } })); }
  if (naPracy) await noweEkran(); else if (otwarta) await otworz(otwarta); dymek('Claude dopisał: ' + n('dopisz') + (n('jest') ? ', powtórki: ' + n('jest') : ''), strony.length);
}
const pracaPostep = () => { const e = $('#ai-post'); if (!e || !praca) return; const zr = praca.ile - praca.czeka.length, proc = praca.faza === 2 ? 90 + 10 * praca.krok / Math.max(1, praca.kroki) : 90 * zr / Math.max(1, praca.ile); $('#ai-pasek').style.width = proc + '%'; e.textContent = (praca.faza === 2 ? 'Sprawdzam powtórki…' : `Przeczytane: ${zr.toLocaleString('pl-PL')} z ${praca.ile.toLocaleString('pl-PL')}.`) + ' Koszt: ' + dol(praca.koszt) + '.'; };
async function pracaEkran() {
  if (!praca) return przeglad(); await ekran('praca', `<div class="por prac"><button class="link" data-c="wroc">‹ Przegląd</button><h1>${idzie ? 'Claude czyta notatki' : 'Praca zatrzymana'}</h1><div class="post"><span id="ai-pasek"></span></div><p id="ai-post" role="status"></p>${praca.blad ? `<p class="uw">${esc(praca.blad)}</p>` : ''}<p>${idzie ? 'Zostaw Notatnik otwarty. Możesz w tym czasie czytać i pisać.' : 'To, co już przeczytane, jest zapisane. Nic jeszcze nie trafiło na strony tematów.'}</p>${idzie ? '<button class="zw" data-c="stop">Zatrzymaj</button>' : '<button class="gl" data-c="dalej">Dokończ</button> <button class="zw" data-c="ust">Ustawienia</button> <button class="link" data-c="porzuc">Porzuć</button>'}</div>`); pracaPostep();
  $('.prac').onclick = bezp(async e => { const c = e.target.closest('button')?.dataset.c; if (c === 'wroc') return przeglad(); if (c === 'stop') { przerwij = true; e.target.disabled = true; e.target.textContent = 'Zatrzymuję…'; } if (c === 'ust') return aiEkran();
    if (c === 'dalej') { if (!ust.klucz) return aiEkran(); if (praca.granica && praca.koszt >= praca.granica) praca.granica = praca.koszt + Math.max(1, praca.granica / 2); return aiRusz(); }
    if (c === 'porzuc') okno('<h2>Porzucić tę pracę?</h2><p>Notatki zostaną bez zmian. Koszt, który już powstał, nie wróci.</p>', 'Porzuć', async () => { praca = null; await zrob('ai_stan', {praca: null}); await odswiez(true); await przeglad(); }); });
}
async function aiEkran() {
  const ma = !!ust.klucz, L = silnik.aiWszystkie(), zn = silnik.aiZnaki(L), ukr = () => { const P = frazy(); return P.length ? [...silnik.n.values()].filter(n => silnik.aiPrywatna(n, P)).length : 0; };
  await ekran('ai', `<div class="por aiu"><button class="link" data-c="wroc">‹ Przegląd</button><h1>Claude</h1><p>Claude czyta nowe notatki i sam dopisuje je do pasujących tematów. Pomija powtórki, także zapisane innymi słowami.</p>
  <h2>Klucz</h2>${ma ? `<p>Klucz jest zapisany na tym urządzeniu (…${esc(ust.klucz.slice(-4))}).</p><button class="zw" data-c="usunk">Usuń klucz</button>` : `<ol><li>Wejdź na <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener">platform.claude.com</a> i załóż konto.</li><li>Doładuj je w części Billing. To osobna płatność, poza abonamentem Claude.</li><li>W części API keys utwórz klucz i wklej go tutaj.</li></ol><input id="ai-klucz" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="sk-ant-…" aria-label="Klucz Claude"><button class="gl" data-c="klucz">Sprawdź i zapisz</button><p class="male">Treść notatek będzie wysyłana do firmy Anthropic. Klucz zostaje tylko tutaj, nie trafia do żadnej kopii. Nikomu go nie pokazuj.</p>`}
  <h2>Prywatne</h2><p>Notatek z tymi etykietami program nigdy nie wyśle. Wpisz jedną w wierszu, wystarczy fragment.</p><textarea id="ai-pryw" rows="4" aria-label="Prywatne etykiety" placeholder="Na przykład:
wizyta pasterska">${esc(ust.prywatne.join('\n'))}</textarea><p class="male" id="ai-ukr">Ukryte notatki: ${ukr()}.</p>
  <h2>Dokładność i koszt</h2><div class="mo2">${Object.entries(AI_MODELE).map(([k, m]) => `<button class="prop ${ust.model === k ? 'on' : ''}" aria-pressed="${ust.model === k}" data-model="${k}">${m.nazwa}<small> ${m.opis}</small></button>`).join('')}</div>
  <p>Limit na miesiąc: <select id="ai-limit" aria-label="Limit kosztów na miesiąc">${[1, 2, 5, 10, 20].map(x => `<option value="${x}" ${x === ust.limit ? 'selected' : ''}>${x} $</option>`).join('')}</select> W tym miesiącu: ${dol(wydano())}.</p>
  ${ma ? `<h2>Dotychczasowe notatki</h2><p>Najpierw wypróbuj na 100 i oceń wynik. Potem Claude może przeczytać wszystkie ${L.length.toLocaleString('pl-PL')} i zebrać z nich najlepsze myśli na stronach tematów.</p><button class="gl" data-c="proba">Wypróbuj na 100 notatkach</button> <button class="zw" data-c="wszystko">Przeczytaj wszystkie</button><p class="male">Szacowany koszt wszystkich: około ${dol(szacunek(zn, L.length))}.</p>` : ''}</div>`);
  $('#ai-pryw').onchange = e => { zapiszAI({prywatne: e.target.value.split('\n').map(x => x.trim()).filter(Boolean)}); const kr = ust.prywatne.filter(x => norm(x).length < 3); $('#ai-ukr').textContent = 'Ukryte notatki: ' + ukr() + '.' + (kr.length ? ' Za krótkie, wpisz co najmniej 3 litery: ' + kr.join(', ') : ''); };
  $('#ai-limit').onchange = e => zapiszAI({limit: +e.target.value});
  $('.aiu').onclick = bezp(async e => {
    const b = e.target.closest('button'); if (!b) return; const c = b.dataset.c; if (c === 'wroc') return przeglad(); if (b.dataset.model) { zapiszAI({model: b.dataset.model}); const sc = $('#edytor').scrollTop; await aiEkran(); $('#edytor').scrollTop = sc; return; }
    if (c === 'klucz') { const klucz = $('#ai-klucz').value.trim(); if (!klucz) throw Error('Wklej klucz.'); b.disabled = true; b.textContent = 'Sprawdzam…'; try { await sprawdzKlucz({klucz, model: ust.model}); } finally { b.disabled = false; b.textContent = 'Sprawdź i zapisz'; } zapiszAI({klucz}); await aiEkran(); return dymek('Klucz działa'); }
    if (c === 'usunk') return okno('<h2>Usunąć klucz z tego urządzenia?</h2><p>Nowe notatki znów będą rozkładane bez Claude. Klucz możesz też wyłączyć na platform.claude.com.</p>', 'Usuń', async () => { zapiszAI({klucz: ''}); await aiEkran(); });
    if ((c === 'proba' || c === 'wszystko') && praca) { dymek('Najpierw dokończ rozpoczętą pracę'); return pracaEkran(); }
    if (c === 'proba') { const N = L.filter(g => +String(silnik.n.get(g).utworzono).slice(0, 4) >= 2020), k = Math.max(1, N.length / 100); return aiPraca('proba', Array.from({length: Math.min(100, N.length)}, (_, i) => ({guid: N[Math.floor(i * k)]}))); }
    if (c === 'wszystko') { const sz = szacunek(zn, L.length), gr = Math.ceil(sz * 1.5); okno(`<h2>Przeczytać ${notatek(L.length)}?</h2><p>Szacowany koszt to około ${dol(sz)}. Praca zatrzyma się sama przy ${gr} $. Miesięczny limit jej nie dotyczy.</p><p>Potrwa to co najmniej kilkadziesiąt minut. Notatnik musi być otwarty, ale możesz przerwać i dokończyć później.</p><p class="male">Oryginały zostaną bez zmian.</p>`, 'Zacznij', async () => { $('#okno').close(); aiPraca('wszystko', L.map(guid => ({guid})), gr).catch(e => dymek(e.message)); }); }
  });
}
/* Jedna myśl wpisana w Notatniku: Claude sam wybiera tematy. */
async function dopiszAI(tekst, gal) {
  if (wydano() >= ust.limit) throw Error('Osiągnięto miesięczny limit kosztów. Zmienisz go w ustawieniach Claude.'); dymek('Claude szuka miejsca…'); const W = await aiRozloz(silnik, {tryb: 'mysl', czeka: [{tekst}], ile: 1, wpisy: [], koszt: 0}, {u: {klucz: ust.klucz, model: ust.model}, prywatne: frazy(), licz, stop: () => false, zapisz: async () => {}, postep: () => {}});
  if (gal) for (const w of W) if (w.stan === 'bez' || w.stan === 'krotkie' || w.stan === 'dopisz' && !w.gale.includes(gal)) { w.gale = [gal, ...(w.gale || [])]; w.stan = 'dopisz'; w.sekcja ||= 'Inne myśli'; }
  const D = W.filter(w => w.stan === 'dopisz'), J = W.find(w => w.stan === 'jest'); if (!D.length && !J) return zbieraj({tekst, gal});
  if (!D.length) return okno(`<h2>Masz już tę myśl</h2><p>Strona „${esc(nazwaGal(J.byla))}”: ${esc(zdanie(J.naj))}</p>`, 'Dopisz mimo to', async () => { $('#okno').close(); await zbieraj({tekst, gal: gal || J.byla}); });
  const strony = await stronyZ(D); await zrob('auto_dopisz', {strony}); await odswiez(true); const T = [...new Set(D.flatMap(w => w.gale))]; await otworz(stan.drzewo.flatMap(p => p.g).find(x => x.id === (gal || T[0])).strona); powrot = 'drzewo'; dymek('Dopisano do: ' + T.map(nazwaGal).join(', '), 1);
}
let zbior = null;
async function zbieraj(src) { await zapisz(); const w = await api('/api/zbierz', src); zbior = {src, w, gale: new Set(w.gal ? [w.gal.id] : []), wyb: new Set(w.mysli.map((m, i) => m.stan === 'perla' && !(src.gal && !src.guid && src.tekst === undefined) ? i : -1).filter(i => i >= 0)), wiecej: 0}; await zbiorEkran(); }
async function zbiorEkran() {
  const {w, wyb, src} = zbior, malo = src.gal === undefined || src.guid || src.tekst !== undefined;
  const poz = (m, i) => `<div class="mysl ${wyb.has(i) ? 'on' : ''}"><button class="mz" data-i="${i}" role="checkbox" aria-checked="${wyb.has(i)}"><span class="kw2"></span><span>${esc(zdanie(m.tekst))}<small>${esc([m.zrodlo, m.rok].filter(Boolean).join(' · '))}</small></span></button>${m.naj ? `<p class="masz"><b>${m.stan === 'jest' ? (m.naStronie ? 'Już jest na stronie:' : 'Powtórka:') : 'Podobne:'}</b> ${esc(zdanie(m.naj))}</p>` : ''}<div class="mo"><button class="gwi ${wyb.has(i) && m.sekcja === 'Perły' ? 'on' : ''}" data-p="${i}" aria-pressed="${wyb.has(i) && m.sekcja === 'Perły'}">${wyb.has(i) && m.sekcja === 'Perły' ? '★' : '☆'} Perła</button>${wyb.has(i) ? `<select data-s="${i}" aria-label="Dział">${SEKCJE.map(s => `<option ${s === m.sekcja ? 'selected' : ''}>${s}</option>`).join('')}</select>` : ''}</div></div>`;
  const gr = (st, n, o, ile, zwin) => { const L = w.mysli.map((m, i) => [m, i]).filter(x => x[0].stan === st); if (!L.length) return ''; return `<details ${zwin ? '' : 'open'} data-gr="${st}"><summary><h2>${n} (${L.length})</h2></summary>${o ? `<p class="male">${o}</p>` : ''}${L.slice(0, ile).map(x => poz(...x)).join('')}${L.length > ile ? '<button class="zw" data-c="wiecej">Pokaż więcej</button>' : ''}</details>`; }, il = 15 + zbior.wiecej * 30;
  const otw = new Set([...document.querySelectorAll('.zb details[open]')].map(e => e.dataset.gr)), bylo = !!$('.zb'), sc = $('#edytor').scrollTop;
  await ekran('drzewo', `<div class="por zb"><button class="link" data-c="wroc">‹ Drzewo</button><h1>${malo ? 'Do których tematów?' : esc(w.gal.nazwa)}</h1>
  <p>${malo ? 'Sprawdziłem, czy masz to już zapisane.' : `Przejrzałem ${notatek(w.notatek)} z tej gałęzi. Na górze są najlepiej zapowiadające się. Zaznacz, co ma trafić na stronę tematu, a perły oznacz gwiazdką.`} </p>${malo ? `<div class="mo2 tem">${[...new Set([...zbior.gale, ...(w.prop || [])])].map(x => `<button class="prop ${zbior.gale.has(x) ? 'on' : ''}" aria-pressed="${zbior.gale.has(x)}" data-t="${x}">${zbior.gale.has(x) ? '✓' : '+'} ${esc(nazwaGal(x))}</button>`).join('')}<button class="prop" data-c="temat">Inny temat</button></div>` : ''}
  ${gr('perla', malo ? 'Nowe myśli' : 'Warte uwagi', '', 99)}${gr('nowe', 'Pozostałe', '', il, 1)}${gr('jest', 'Już to masz', 'Te myśli się powtarzają, więc ich nie zaznaczyłem.', il, !malo)}${gr('slabe', 'Dawne i krótkie', 'Z lat 2017–2019 albo bardzo krótkie.', il, 1)}
  ${w.mysli.length ? '' : '<p class="uw">Nie ma tu jeszcze żadnych myśli.</p>'}<div class="zbd"><button class="gl" data-c="dopisz" ${wyb.size && zbior.gale.size ? '' : 'disabled'}>${malo ? (zbior.gale.size > 1 ? 'Dopisz do ' + zbior.gale.size + ' tematów' : 'Dopisz do tematu') : w.strona ? 'Dopisz do strony' : 'Utwórz stronę tematu'} (${wyb.size})</button></div></div>`);
  if (bylo) { for (const e of document.querySelectorAll('.zb details')) e.open = otw.has(e.dataset.gr); $('#edytor').scrollTop = sc; }
  $('.zb').onchange = e => { const i = e.target.dataset.s; if (i !== undefined) w.mysli[i].sekcja = e.target.value; };
  $('.zb').onclick = bezp(async e => {
    const b = e.target.closest('button'); if (!b) return; const c = b.dataset.c; if (b.dataset.i !== undefined) { const i = +b.dataset.i; wyb.has(i) ? wyb.delete(i) : wyb.add(i); return zbiorEkran(); }
    if (b.dataset.p !== undefined) { const i = +b.dataset.p, m = w.mysli[i]; if (wyb.has(i) && m.sekcja === 'Perły') m.sekcja = m.byla || 'Inne myśli'; else { m.byla = m.sekcja; m.sekcja = 'Perły'; wyb.add(i); } return zbiorEkran(); }
    if (c === 'wroc') return drzewoEkran(); if (c === 'wiecej') { zbior.wiecej++; return zbiorEkran(); } if (c === 'temat') return wybierzGalaz(id => { zbior.gale.add(id); return zbiorEkran(); }); if (b.dataset.t) { const x = b.dataset.t; zbior.gale.has(x) ? zbior.gale.delete(x) : zbior.gale.add(x); return zbiorEkran(); }
    if (c === 'dopisz') { b.disabled = true; await dopiszWybrane(); }
  });
}
async function dopiszWybrane() {
  const {w, wyb, gale} = zbior, M = [...wyb].map(i => w.mysli[i]).sort((a, b) => b.p - a.p), strony = []; let ile = 0;
  for (const gal of gale) { const N = gale.size > 1 || gal !== w.gal?.id ? await api('/api/brak', {gal, mysli: M}) : M; if (!N.length) continue; ile++; const html = wstawMysli(await htmlStrony(gal), N); strony.push({gal, html, tresc: jakoTekst(html)}); }
  if (!strony.length) throw Error('Wszystko już jest w tych tematach.'); await zrob('auto_dopisz', {strony});
  // Oryginał można odłożyć tylko wtedy, gdy wszystkie jego myśli są już na stronie albo się powtarzają.
  const los = new Map(); w.mysli.forEach((m, i) => { if (m.guid) los.set(m.guid, (los.get(m.guid) ?? true) && (wyb.has(i) || m.stan === 'jest' && m.naStronie)); }); const g = [...los].filter(x => x[1]).map(x => x[0]);
  zbior = null; await odswiez(true); const pierw = strony[0].gal; await otworz(stan.drzewo.flatMap(p => p.g).find(x => x.id === pierw).strona); powrot = 'drzewo'; dymek('Dopisano: ' + M.length + (ile > 1 ? ', tematów: ' + ile : ''), 1);
  if (g.length) okno(`<h2>Co z oryginałami?</h2><p>${notatek(g.length)}: cała treść jest już na stronie tematu. Możesz przenieść oryginały do kosza, żeby się nie powtarzały.</p><p class="male">Podkreślenia zostaną. Notatki znikną sprzed wersetów w JW Library dopiero, gdy przywrócisz tam nową kopię.</p>`, 'Przenieś do kosza', async () => { await zrob('usun_wiele', {guidy: g}); await odswiez(true); dymek('W koszu: ' + notatek(g.length), 1); }); if (g.length) $('#o-nie').textContent = 'Zostaw';
}
function nowaMysl(gal) { okno(`<h2>Dopisz myśl</h2><p>${ust.klucz ? 'Claude sam wybierze tematy i sprawdzi, czy już ją masz.' : 'Sprawdzę, czy już ją masz, i podpowiem temat.'}</p><textarea id="nm" rows="6" aria-label="Twoja myśl" placeholder="Na przykład: Pokorny człowiek chętnie słucha rad"></textarea>`, ust.klucz ? 'Dopisz' : 'Sprawdź', async () => { const tekst = $('#nm').value.trim(); if (!tekst) throw Error('Wpisz myśl.'); $('#okno').close(); if (ust.klucz) await dopiszAI(tekst, gal); else await zbieraj({tekst, gal}); }, null, 1); $('#nm').focus(); }
/* Podczas pisania: czy ta myśl nie jest już zapisana gdzie indziej? */
let tJuz; async function sprawdzJuz() {
  const n = akt, e = $('#juz'); if (!n || !e) return; let w = getSelection().anchorNode; w = w?.nodeType === 3 ? w.parentElement : w; const b = w?.closest?.('#tresc p,#tresc li,#tresc h2,#tresc h3'), t = (b && $('#tresc').contains(b) ? b : $('#tresc')).textContent.trim();
  const W = t.length > 15 ? await api('/api/juz', {tekst: t, guid: n.guid}) : []; if (akt !== n) return; e.hidden = !W.length; e.textContent = W.length === 1 ? 'Masz już podobną myśl' : 'Masz już podobne myśli: ' + W.length;
  e.onclick = () => okno('<h2>Podobne zapisy</h2>' + W.map(x => `<div class="mysl"><p>${esc(zdanie(x.tekst))}</p><small class="male">${esc([x.tytul, x.zrodlo, data(x.kiedy)].filter(Boolean).join(' · '))}</small><button class="link" data-g="${esc(x.guid)}">Otwórz</button></div>`).join(''), null, null, bezp(async v => { const g = v.target.dataset.g; if (g) { $('#okno').close(); await otworz(g); } }));
}

/* ---- start ---- */
const vv = window.visualViewport;  // klawiatura iOS nie może zasłaniać paska edytora; przybliżenie palcami to nie klawiatura
if (vv) { const dop = () => { if (vv.scale > 1.02) return; const k = innerHeight - vv.height > 120, s = document.body.style; document.body.classList.toggle('klaw', k); s.height = k ? vv.height + 'px' : ''; s.top = k ? vv.offsetTop + 'px' : ''; if (k) { scrollTo(0, 0); requestAnimationFrame(widac); } }; vv.addEventListener('resize', dop); vv.addEventListener('scroll', dop); addEventListener('orientationchange', () => setTimeout(dop, 350)); }
{ let byl = !!navigator.serviceWorker?.controller; navigator.serviceWorker?.addEventListener('controllerchange', () => { if (byl && !akt && !$('#okno').open && filtr.widok !== 'przeglad' && !idzie && filtr.widok !== 'ai') location.reload(); byl = true; }); }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
function start() {
  return (async () => {
    try { const SQL = await initSqlJs({locateFile: f => f}); silnik = new Silnik(SQL, new MagazynIDB()); await silnik.start(); history.replaceState(null, ''); await odswiez(); pusto(); praca = silnik.meta('ai_praca') || null; if (praca && ust.klucz && praca.tryb === 'nowe') aiRusz().catch(e => dymek(e.message)); }
    catch (e) { console.error(e); $('#edytor').innerHTML = `<div class="pusto"><h1>Nie udało się otworzyć notatek</h1><p>${esc(e.message)}</p><p>Zamknij Notatnik i otwórz go ponownie. Potrzebny jest iOS 16.4 lub nowszy.</p></div>`; }
  })();
}
// Dwie otwarte karty nadpisywałyby sobie zmiany.
if (navigator.locks) navigator.locks.request('notatnik', {ifAvailable: true}, async l => { if (!l) { $('#edytor').innerHTML = '<div class="pusto"><h1>Notatnik jest już otwarty</h1><p>Zamknij drugą kartę i odśwież tę stronę.</p></div>'; return; } await start(); await new Promise(() => {}); }); else start();
