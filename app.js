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
function dymek(t, cofnij, napis = 'Cofnij', ile = 12000) {
  const e = $('#dymek'); e.textContent = t; clearTimeout(e.t);
  if (cofnij) { const b = document.createElement('button'); b.textContent = napis; b.onclick = bezp(async () => { if (typeof cofnij === 'function') { e.className = ''; return cofnij(); } const w = await zrob('cofnij'); dymek('Cofnięto: ' + w.opis); await odswiez(); if (EKRANY[filtr.widok]) EKRANY[filtr.widok](); else if (akt) otworz(akt.guid); }); e.append(b); }
  e.className = 'on'; e.t = setTimeout(() => e.className = '', cofnij ? ile : 4500);
}
const bezp = f => async (...a) => { try { return await f(...a); } catch (e) { dymek(e.message); } };

/* Gdy urządzenia są połączone, notatki są też w bezpiecznym miejscu w sieci, więc o kopię nie trzeba przypominać. */
const laczyS = () => typeof czytajL === 'function' && !!czytajL() && !bladL, trzebaKopii = () => !laczyS() && stan.zmiany > 0 && Date.now() - (Date.parse(stan.wlasna) || 0) > 7 * 864e5;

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
  $('#drzewo').innerHTML = h; for (const b of document.querySelectorAll('[data-ek]')) { const o = b.dataset.ek === (['mowa', 'haslo', 'wyklady'].includes(filtr.widok) ? 'wyklady' : ['biblia', 'zmiany', 'potrzeby', 'sprawy', 'starsi', 'zbiorki', 'obsluga', 'wizyta', 'pasterskie'].includes(filtr.widok) ? (filtr.widok === 'zmiany' ? 'drzewo' : filtr.widok === 'biblia' || !b.closest('#zakladki,#gora') ? filtr.widok : 'zbor') : filtr.gal || filtr.widok !== 'pisz' && EKRANY[filtr.widok] ? 'drzewo' : 'lista'); b.classList.toggle('on', o); o ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); }
  document.body.classList.toggle('kopia', trzebaKopii()); document.body.classList.toggle('pisanie', filtr.widok === 'pisz'); document.body.dataset.ekr = filtr.widok || '';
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
function param(od = 0, guidy) { const p = new URLSearchParams({q: $('#szukaj').value, sort: $('#sort').value, od}); for (const k of ['widok', 'gal', 'tag', 'dzial', 'ks', 'roz', 'pub']) if (filtr[k] !== undefined) p.set(k, filtr[k]); if (guidy) p.set('guidy', 1); if (zeStarymi && $('#szukaj').value.trim()) p.set('stare', 1); if (myslowe()) p.set('bezstron', 1);
  if (filtr.widok === 'wszystkie' && !p.get('q').trim() && !p.get('sort')) { p.set('sort', 'zmienione'); p.set('bezstron', 1); }  // w Notatkach najpierw ostatnie, bez stron tematów
  return p; }
/* Szukanie po myślach działa wszędzie poza etykietami, księgami i koszem. */
const myslowe = () => !!$('#szukaj').value.trim() && !zazn && (filtr.widok === 'wszystkie' || EKRANY[filtr.widok] || filtr.gal && filtr.gal !== '?' && temat(filtr.gal));
let wynM = null, ileM = 12, ileCz = 6, ileSe = 6, wszMi = false, ostS = '';
let zeStarymi = false;
let tSens;
function ileWynikow() { const ileW = wynM.mysli.length + (wynM.czesc || []).length + (wynM.odp || []).length + wynM.sens.length; $('#ile').textContent = [ileW ? odm(ileW, 'myśl', 'myśli', 'myśli') : '', razem ? notatek(razem) : ''].filter(Boolean).join(' i ') || 'Brak wyników'; if (!filtr.gal) $('#gdzie').textContent = 'Wyniki'; }
async function wczytaj(dalej) {
  if (!stan.gotowe || filtr.widok === 'pisz') return;
  const nr = ++nrListy, m = myslowe(), q = $('#szukaj').value.trim(), w = await api('/api/lista?' + param(dalej ? lista.length : 0)), wm = !m ? null : dalej ? wynM : await api('/api/szukaj?' + new URLSearchParams({q, gal: filtr.gal || ''})); if (nr !== nrListy) return;
  if (!dalej && q !== ostS) { ileM = 12; ileCz = ileSe = 6; wszMi = false; } ostS = q; wynM = wm; if (wm && !dalej) { wm.sens ||= []; wm.inne = filtr.gal ? [] : inneDzialy(wm.T, '', q); } $('#sort').hidden = $('#zaznacz').hidden = !!wm; clearTimeout(tSens); if (wm && !dalej && q.length > 2) tSens = setTimeout(async () => { const stop = () => nr !== nrListy || wynM !== wm; if (stop() || !await silnik.grzejTresc(q, stop)) return; if (await znaczenia() && !await silnik.slowaZ(stop) || stop()) return; wm.inne = filtr.gal ? [] : inneDzialy(wm.T, q); Object.assign(wm, silnik.szukajInaczej(q, filtr.gal || '', wm)); if (wm.odp) { const O = new Set(wm.odp.map(m => m.tekst)); if (wm.luzne) wm.mysli = []; wm.mysli = wm.mysli.filter(m => !O.has(m.tekst)); wm.czesc = []; wm.luzne = false; wm.inne = wm.inne.filter(x => x.k !== 'sk'); } const y = $('#wyniki').scrollTop; ileWynikow(); rysuj(); $('#wyniki').scrollTop = y; }, 350);
  w.notatki.forEach(n => n.skrot &&= n.skrot.replace(/ ?↗/g, '')); lista = dalej ? lista.concat(w.notatki) : w.notatki; razem = w.razem;
  const nad = temat(filtr.gal)?.pien.nazwa || filtr.tag && stan.tagi.find(t => t.nazwa === filtr.tag)?.dzial; $('#skad').textContent = nad || ''; $('#skad').hidden = !nad;
  $('#gdzie').textContent = filtr.tag?.trim() || filtr.dzial || filtr.nazwa || {wszystkie: 'Wszystkie notatki', pisz: 'Wszystkie notatki', przypiete: 'Przypięte', bez: 'Bez etykiety', puste: 'Puste', kosz: 'Kosz', porzadki: 'Wszystkie notatki', drzewo: 'Wszystkie notatki', przeglad: 'Wszystkie notatki', nowe: 'Wszystkie notatki', praca: 'Wszystkie notatki', ai: 'Wszystkie notatki'}[filtr.widok]; galazAkcje();
  if (wynM) ileWynikow();
  else $('#ile').textContent = notatek(razem) + (w.luzne ? ' – nie ma notatki ze wszystkimi słowami, pokazuję najbliższe' : '');
  rysuj(); if (!dalej) $('#wyniki').scrollTop = 0;
}
function podsw(t, S) {
  const sl = S || (wynM?.pods?.length ? wynM.pods : (norm($('#szukaj').value).match(/[a-z0-9]{3,}/g) || []).map(s => s.length > 6 ? s.slice(0, -2) : s.length > 4 ? s.slice(0, -1) : s)); if (!sl.length) return esc(t);
  return t.split(/([\p{L}\p{N}]+)/u).map(c => sl.some(s => norm(c).startsWith(s) && (s.length > 3 || norm(c).length <= s.length + 3)) ? `<mark>${esc(c)}</mark>` : esc(c)).join('');
}
/* To, co jest poza tematami: zbiórki, potrzeby zboru, trudne sprawy, wydarzenia i tematy dla starszych. Liczy się nazwa i krótki opis. */
let inneS = null, inneZ = null;
function inneDzialy(T, q = '', wpis = q) {
  if (!T?.length || T.every(t => /^\d/.test(t.r))) return []; const z = [silnik.D.bogata.get(silnik.stronaT('potrzeby')), silnik.D.bogata.get(silnik.stronaT('sprawy')), silnik.meta('zbiorki'), silnik.meta('wydarzenia'), silnik.meta('skarbiec'), silnik.meta('starsi'), zbSwoje().map(x => x.kiedy).join()], pl = s => ' ' + normS(s).replace(/[^\p{L}\d]+/gu, ' ');
  if (!inneS || z.some((x, i) => x !== inneZ[i])) { inneZ = z; const w = (rodz, k, id, n, o) => ({rodz, k, id, n, t: pl(n), o: pl(o), z: n + ' ' + o.slice(0, 500)}); inneS = [...zbD().map(x => w('Zbiórka', 'zb', x.id, x.t, x.o + ' ' + x.k)), ...(potrzebyDane()?.L || []).map(x => w('Potrzeba zboru', 'po', x.id, x.nazwa, x.kat)), ...(sprawyDane()?.L || []).map(x => w('Trudna sprawa', 'sp', x.nazwa, x.nazwa, x.szukaj.join(' '))), ...wydD().map(x => w('Wydarzenie', 'wy', x.id, x.t, x.k + ' ' + x.kiedy + ' ' + x.o.join(' '))), ...skD().map(x => w(x.r, 'sk', x.id, x.t, x.o.join(' '))), ...(silnik.meta('starsi')?.T || []).map(x => w('Dla starszych', 'st', x.id, x.t, x.k)), ...(silnik.meta('skarbiec')?.R || []).map(x => w('Rozmowa pasterska', 'pa', x.id, x.t, [x.o, x.h].flat().filter(Boolean).join(' ')))]; }
  const suma = T.reduce((a, t) => a + t.w, 0) || 1, ma = (s, t) => s.includes(' ' + t.r), W = inneS.map(x => { let n = 0, o = 0; for (const t of T) if (ma(x.t, t)) n += t.w; else if (ma(x.o, t)) o += t.w; return [x, n / suma, o / suma]; }).filter(([, n, o]) => n >= .6 || n + o > .99).sort((a, b) => b[1] - a[1] || b[2] - a[2] || a[0].t.length - b[0].t.length), ile = {};
  const P = q && silnik._wek && silnik.pytZ(q), byl = new Set(W.map(x => x[0]));
  if (P?.T?.length) { const S = []; for (const x of inneS) { if (byl.has(x)) continue; x.nr ||= silnik.numeryZ(x.z); const s = silnik.ocenaZ(P, x.nr) * (1 + .02 * Math.max(0, x.nr.length - 14) / (1 + x.nr.length / 60)); if (s > .62) S.push([x, s]); } S.sort((a, b) => b[1] - a[1]); W.push(...S.slice(0, 5)); }
  const powaga = bolesne(wpis || T.map(t => t.r).join(' ')); return W.map(x => x[0]).filter(x => !(powaga && x.rodz === 'Humor') && (ile[x.k] = (ile[x.k] || 0) + 1) < 3).slice(0, 5);
}
async function otworzInne({k, id}) {
  if (k === 'pa') return pasterskieEkran(id);
  if (k === 'zb') { zbZ = {q: '', f: '', id, y: 0}; return zbiorkiEkran(); } if (k === 'po') { potZ = {q: '', id, y: 0, u: potZ.u}; return potrzebyEkran(); } if (k === 'wy') return wydarzeniaEkran({id}); if (k === 'sk') return skarbiecEkran({id});
  if (k === 'st') { stZ = {q: '', id, ag: false, y: 0}; return starsiEkran(); } sprZ = {...sprPuste(), lista: true, karta: id}; return sprawyEkran();
}
/* Długą myśl pokazuje od miejsca, w którym jest szukane słowo. */
const okolica = (t, S) => { if (t.length < 260) return podsw(t, S); const h = podsw(t, S), i = h.indexOf('<mark>'); if (i < 0) return esc(t.slice(0, 240)) + '…'; const ile = h.slice(0, i).replace(/&#\d+;/g, 'x').length, od = ile < 120 ? 0 : t.indexOf(' ', ile - 90) + 1; return (od ? '…' : '') + podsw(t.slice(od, od + 240), S) + (od + 240 < t.length ? '…' : ''); };
function wynikiMysli() {
  const w = wynM, g = filtr.gal && temat(filtr.gal), gdzie = m => [m.temat.nazwa, m.pod || (m.sekcja === 'Perły' ? '' : m.sekcja)].filter(Boolean).join(' › ') + (m.tez.length ? ` · też: ${m.tez.slice(0, 2).map(t => t.nazwa).join(', ')}${m.tez.length > 2 ? ` i ${m.tez.length - 2}` : ''}` : '');
  const grupa = (n, L, ile, d, wi, S) => L?.length ? `<h2 class="gw">${n}</h2>${L.slice(0, ile).map((m, i) => `<button class="mw" data-${d}="${i}"><span>${okolica(m.tekst, S)}</span><small>${esc(gdzie(m))}</small></button>`).join('')}${L.length > ile ? `<button class="zw szer" data-${wi}="1">Pokaż więcej (${L.length - ile})</button>` : ''}` : '';
  const O = grupa('Najlepiej pasuje', w.odp, ileM, 'mo', 'wm'), M = grupa(w.luzne ? 'Pasuje część słów' : w.odp ? 'Mają te słowa' : 'Myśli', w.mysli, ileM, 'm', 'wm'), C = grupa('Pasuje część słów', w.czesc, ileCz, 'mc', 'wcz'), S = grupa(w.mysli.length && !w.luzne ? 'To samo innymi słowami' : 'Najbliższe sensem', w.sens, ileSe, 'ms', 'wse', w.podsS);
  const cel = [...(w.czesci || []).map((c, i) => [`data-cz="${i}"`, c.pod, `${c.temat} · ${odm(c.ile, 'myśl', 'myśli', 'myśli')}`, i]), ...(w.inne || []).map((x, i) => [`data-in="${i}"`, x.n, x.rodz, i])].sort((a, b) => a[3] - b[3]);
  return (g ? `<button class="zw szer" data-wsz="1">Szukaj we wszystkich tematach</button>` : '') + (w.popr ? `<p class="male inf">Nie ma takiego słowa. Pokazuję wyniki dla: <b>${esc(w.popr)}</b></p>` : w.luzne && !w.sens.length ? '<p class="male inf">Żadna myśl nie ma wszystkich tych słów. Pokazuję najbliższe.</p>' : '') +
    (w.tematy.length ? `<h2 class="gw">Tematy</h2><div class="tw">${w.tematy.map(t => `<button data-str="${esc(t.strona)}">${esc(t.nazwa)}</button>`).join('')}</div>` : '') +
    (cel.length ? `<h2 class="gw">Prosto do miejsca</h2><div class="cel">${cel.slice(0, wszMi ? 99 : 4).map(([a, n, o]) => `<button ${a}><b>${podsw(n)}</b><small>${esc(o)}</small></button>`).join('')}${cel.length > 4 && !wszMi ? `<button class="link" data-celw="1">Więcej miejsc (${cel.length - 4})</button>` : ''}</div>` : '') + O + (w.luzne ? S + M : M + C + S) + (lista.length ? '<div class="rz"><h2 class="gw">Notatki</h2><span class="od"></span><button class="link" data-zkl="1">Zaznacz kilka</button></div>' : '');
}
const ostatnieS = () => { try { return JSON.parse(localStorage.szukane || '[]'); } catch { return []; } };
function pamietaj() { const q = $('#szukaj').value.trim(); if (q.length < 3) return; try { localStorage.szukane = JSON.stringify([q, ...ostatnieS().filter(x => norm(x) !== norm(q))].slice(0, 8)); } catch {} }
function podpowiedzi() {
  const e = $('#podp'), O = ostatnieS(); e.hidden = !!$('#szukaj').value.trim() || document.activeElement !== $('#szukaj') || !stan.gotowe; if (e.hidden) return;
  e.innerHTML = `<div class="rz"><b>${O.length ? 'Ostatnio szukane' : 'Jak szukać'}</b><span class="od"></span>${O.length ? '<button class="link" data-czysc="1">Wyczyść</button>' : ''}<button class="iks" data-x="1" aria-label="Zamknij">×</button></div>` + (O.length ? `<div class="tw">${O.map(x => `<button data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : '') + '<p class="male">Wpisz słowo, temat albo werset, na przykład „Jana 3:16”. Dokładne zdanie weź w cudzysłów.</p>';
}
/* Na stronie myśl ma na końcu strzałkę do źródła, więc porównuje same litery i cyfry. */
const znajdzWiersz = tekst => { const f = t => t.replace(/[^\p{L}\p{N}]/gu, ''), a = f(tekst), L = [...$('#tresc').querySelectorAll('li,p')]; return L.find(x => f(x.textContent) === a) || L.find(x => f(x.textContent).startsWith(a)); };
async function doMysli(guid, tekst, zeSladem) {
  await otworz(guid, zeSladem); const c = znajdzWiersz(tekst), wq = wersetZ($('#szukaj').value); if (wq) return pokazWTekscie(wq, c); if (c) { c.scrollIntoView({block: 'center'}); c.animate?.([{background: '#ffd46b88'}, {background: 'transparent'}], 2600); }
}
/* Otwiera stronę tematu od razu na podanym śródtytule. */
async function doCzesci({id, sek, pod}) {
  const g = temat(id); let s = '', nr = -1; g.spis.forEach(([p, t], i) => { if (p === 2) s = t; else if (nr < 0 && t === pod && (s === sek || !sek)) nr = i; }); if (nr < 0) nr = g.spis.findIndex(x => x[1] === pod);
  await otworz(g.strona); const e = $('#tresc')?.querySelectorAll('h2,h3')[nr]; if (e) { $('#edytor').scrollTop += e.getBoundingClientRect().top - podSpisem() - 8; e.animate?.([{background: '#ffd46b88'}, {background: 'transparent'}], 2600); }
}
const ciecie = t => t.length <= 70 ? t.length : (t.lastIndexOf(' ', 70) > 20 ? t.lastIndexOf(' ', 70) : 70);
function rysuj() {
  const gora = wynM ? wynikiMysli() : '';
  $('#wyniki').innerHTML = gora + (lista.map(n => `<button class="poz ${akt?.guid === n.guid && !zazn || zazn?.has(n.guid) ? 'on' : ''}" data-g="${esc(n.guid)}">${zazn ? `<small>${zazn.has(n.guid) ? '☑ zaznaczona' : '☐'}</small>` : ''}<b>${n.kolor ? `<span class="kol k${+n.kolor}"></span>` : ''}${podsw(n.tytul || n.skrot.slice(0, ciecie(n.skrot)) || 'Pusta notatka')}</b>${n.tytul && n.skrot ? `<p>${podsw(n.skrot)}</p>` : n.skrot.length > 70 ? `<p>${podsw(n.skrot.slice(ciecie(n.skrot)))}</p>` : ''}${n.pewna === false ? '<small class="propoz">propozycja</small>' : ''}${n.strona ? '<small class="propoz">Strona tematu</small>' : ''}<small>${esc([n.zrodlo, data(n.zmieniono)].filter(Boolean).join(' · '))}</small>${n.tagi.length ? `<small>${esc(n.tagi.map(t => t.trim()).join(', '))}</small>` : ''}</button>`).join('') || gora && (wynM.mysli.length || wynM.odp?.length || wynM.sens.length || wynM.tematy.length || wynM.inne?.length ? ' ' : '') || '<p class="male" style="padding:14px">Nic tu nie ma. Spróbuj krótszego słowa albo innego działu.</p>');
  if (stan.stare?.schowane && !zeStarymi && $('#szukaj').value.trim() && lista.length >= razem && (filtr.gal || ['wszystkie', 'bez', 'puste'].includes(filtr.widok))) $('#wyniki').insertAdjacentHTML('beforeend', '<button class="zw szer" data-stare="1">Szukaj też w starych notatkach</button>');
  const z = $('#zbiorcze'); z.hidden = !zazn; $('#zaznacz').textContent = zazn ? 'Zakończ zaznaczanie' : 'Zaznacz kilka'; $('#zaznacz').hidden = filtr.widok === 'kosz' || !!wynM;
  if (zazn) z.innerHTML = `<button class="zw" data-z="wsz">Zaznacz ${razem}</button>` + (zazn.size ? `<button class="zw" data-z="tag">Dodaj etykietę (${zazn.size})</button><button class="zw" data-z="szkic">Zbierz w jeden szkic</button><button class="zw" data-z="kosz">Do kosza</button>` : '');
}
$('#wyniki').onclick = bezp(async e => {
  if (e.target.closest('[data-stare]')) { zeStarymi = true; return wczytaj(); }
  if (e.target.closest('[data-wsz]')) { filtr = {widok: 'wszystkie'}; bok(); return wczytaj(); } if (e.target.closest('[data-wm], [data-wse], [data-wcz]')) { if (e.target.closest('[data-wm]')) ileM += 30; else if (e.target.closest('[data-wcz]')) ileCz += 20; else ileSe += 20; const y = $('#wyniki').scrollTop; rysuj(); $('#wyniki').scrollTop = y; return; }
  if (e.target.closest('[data-celw]')) { wszMi = true; const y = $('#wyniki').scrollTop; rysuj(); $('#wyniki').scrollTop = y; return; } if (e.target.closest('[data-zkl]')) return $('#zaznacz').click(); if (wynM) pamietaj(); const dz = e.target.closest('[data-cz], [data-in]')?.dataset; if (dz?.in) return otworzInne(wynM.inne[+dz.in]); if (dz) return doCzesci(wynM.czesci[+dz.cz]); const str = e.target.closest('[data-str]'); if (str) return otworz(str.dataset.str); const mw = e.target.closest('[data-m], [data-ms], [data-mc], [data-mo]'); if (mw) { const m = mw.dataset.mo ? wynM.odp[+mw.dataset.mo] : mw.dataset.mc ? wynM.czesc[+mw.dataset.mc] : mw.dataset.ms ? wynM.sens[+mw.dataset.ms] : wynM.mysli[+mw.dataset.m]; return doMysli(m.guid, m.tekst); }
  const g = e.target.closest('.poz')?.dataset.g; if (!g) return;
  if (zazn) { zazn.has(g) ? zazn.delete(g) : zazn.add(g); return rysuj(); }
  if (filtr.widok === 'kosz') return okno('<h2>Przywrócić notatkę?</h2><p>Wróci na swoje miejsce razem z etykietami.</p>', 'Przywróć', async () => { await zrob('przywroc', {guid: g}); await odswiez(); await otworz(g); });
  await otworz(g); const wq = wersetZ($('#szukaj').value); if (wq) pokazWTekscie(wq);
});
$('#wyniki').onscroll = bezp(async e => { const t = e.target; if (lista.length < razem && !t.w && t.scrollTop + t.clientHeight > t.scrollHeight - 500) { t.w = 1; try { await wczytaj(true); } finally { t.w = 0; } } });
$('#szukaj').onfocus = podpowiedzi; $('#szukaj').onblur = () => setTimeout(podpowiedzi, 150); $('#szukaj').onkeydown = e => { if (e.key === 'Enter') { pamietaj(); e.target.blur(); } };
$('#podp').onpointerdown = e => e.preventDefault(); $('#podp').onclick = bezp(async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) { $('#szukaj').blur(); $('#podp').hidden = true; return; } if (b.dataset.czysc) { localStorage.removeItem('szukane'); return podpowiedzi(); } $('#szukaj').value = b.dataset.q; $('#szukaj').blur(); podpowiedzi(); await wczytaj(); });
let tSz; $('#szukaj').oninput = () => { podpowiedzi(); if (!$('#szukaj').value) zeStarymi = false; clearTimeout(tSz); tSz = setTimeout(bezp(() => wczytaj()), 160); };
$('#sort').onchange = bezp(() => wczytaj());
$('#zaznacz').onclick = bezp(async () => { zazn = zazn ? null : new Set(); if ($('#szukaj').value.trim()) await wczytaj(); else rysuj(); });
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
      if (d.nodeType === 3) dop(d.data.replace(/\u200b/g, '').replace(/\u00a0/g, ' ')); 
      else if (d.nodeName === 'BR') { if (d.nextSibling || cur === null) { cur ??= ''; if (d.nextSibling) kon(); } }
      else if (BLOK.test(d.nodeName)) {
        kon(); const li = d.nodeName === 'LI', lista = /^[UO]L$/.test(d.nodeName);
        if (li) { const r = d.parentNode; dop('  '.repeat(Math.max(0, gl - 1)) + (r.nodeName === 'OL' ? [...r.children].indexOf(d) + 1 + '. ' : r.className === 'zad' ? (d.className === 'ok' ? '☑ ' : '☐ ') : '• ')); }
        idz(d, gl + lista); kon();
      } else idz(d, gl);
    }
  })(k, 0); kon(); return lin.join('\n');
}
/* W życiorysie to samo źródło pod kolejnymi akapitami widać raz, pod ostatnim. Tylko wygląd: klasa nie trafia do zapisu (oczysc). */
function razZrodlo() { const z = l => l?.querySelector(':scope > .r-1:last-child a')?.href; for (const l of document.querySelectorAll('#tresc.opow > ul > li')) if (z(l) && z(l) === z(l.nextElementSibling)) l.classList.add('pow'); }
function oczysc(html) {  // tylko dozwolone znaczniki i atrybuty
  const zr = new DOMParser().parseFromString(html, 'text/html').body, ok = {B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', P: 'p', DIV: 'p', H1: 'h2', H2: 'h2', H3: 'h3', BLOCKQUOTE: 'blockquote', UL: 'ul', OL: 'ol', LI: 'li', BR: 'br', MARK: 'mark', A: 'a'};
  const wy = document.createElement('div');
  (function idz(z, d) {
    for (const w of z.childNodes) {
      if (w.nodeType === 3) { d.append(w.data.replace(/\u200b/g, '')); continue; } if (w.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(w.nodeName)) continue;
      let n = ok[w.nodeName]; const tlo = w.nodeName === 'SPAN' && KOL[w.style.backgroundColor];
      if (tlo) n = 'mark'; if (n === 'a' && !w.dataset.note && !JWORG.test(w.getAttribute('href') || '')) n = null; if (n === 'p' && [...w.children].some(c => BLOK.test(c.nodeName))) n = null;
      const st = w.nodeName === 'SPAN' && !tlo ? [...w.classList].filter(c => STYL.test(c)) : []; if (st.length) n = 'span';
      if (!n) { idz(w, d); continue; }
      const e = document.createElement(n); if (st.length) e.className = st.join(' ');
      if (n === 'mark') e.className = tlo || (/^c[1-4]$/.test(w.className) ? w.className : 'c1'); if (n === 'a') { if (w.dataset.note) e.dataset.note = w.dataset.note; else { e.href = w.getAttribute('href'); e.target = '_blank'; e.rel = 'noopener noreferrer'; } }
      if (n === 'p' && w.className === 'werT') e.className = 'werT'; if (n === 'ul' && w.className === 'zad') e.className = 'zad'; if (n === 'li' && w.className === 'ok') e.className = 'ok';
      d.append(e); idz(w, e);
    }
  })(zr, wy); for (const p of wy.querySelectorAll('p')) if (!p.firstChild) p.remove(); return wy.innerHTML;
}
/* Klikalne są tylko te adresy: jw.org, a w ciekawostkach także strony z badaniami. */
const JWORG = /^https:\/\/((www\.|wol\.|docs\.)?jw\.org|doi\.org|pubmed\.ncbi\.nlm\.nih\.gov|www\.scientificamerican\.com)\/[^\s"'<>]*$/;
const STYL = /^(f-[a-z]{2}|r-[1-3]|k-[1-5])$/;
const KOL = {'rgb(255, 226, 122)': 'c1', 'rgb(185, 232, 176)': 'c2', 'rgb(180, 220, 247)': 'c3', 'rgb(249, 193, 214)': 'c4'}, BARWA = Object.fromEntries(Object.entries(KOL).map(([a, b]) => [b, a]));

/* ---- edytor ---- */
const NARZ = [['bold', '<b>B</b>', 'Pogrubienie (⌘B)'], ['italic', '<i>I</i>', 'Kursywa (⌘I)'], ['underline', '<u>U</u>', 'Podkreślenie (⌘U)'], ['h2', 'Nagłówek', 'Nagłówek'], ['h3', 'Podtytuł', 'Podtytuł'], ['p', 'Zwykły tekst', 'Zwykły tekst'], ['blockquote', 'Cytat', 'Cytat'], ['ul', '• Lista', 'Lista punktowana'], ['ol', '1. Lista', 'Lista numerowana'], ['zad', '☐ Zadania', 'Lista do odhaczania']];
/* Na tablecie jest miejsce na kartkę i klawiaturę naraz, więc Notatki otwierają się od razu do pisania. */
const naTab = navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) >= 700;
const naMacu = matchMedia('(hover:hover) and (pointer:fine)').matches && !navigator.maxTouchPoints;
function pusto() {
  akt = null; document.body.classList.remove('skup', 'nota', 'ekran');
  if (stan.gotowe && (naMacu || naTab) && !waski.matches && !filtr.gal && filtr.widok !== 'kosz') return kartaNotatki({...NOWA_K(), nowyTag: filtr.tag}, '', 'lista'), naKoniecT();
  $('#edytor').innerHTML = stan.gotowe ? `<div class="pusto"><h1>Wybierz notatkę</h1><p>Możesz też wpisać w wyszukiwarkę słowo albo werset, na przykład „Jana 3:16”.</p></div>`
    : `<div class="pusto">${naMacu ? `<h1>Wczytaj swoje notatki</h1><p>Wybierz kopię Notatnika, na przykład plik „Ostatnia kopia.notatnik.zip”. Pasuje też kopia z JW Library. Notatki zostaną tylko na tym komputerze.</p><input type="file" id="plik" aria-label="Plik kopii">${samodzielna ? '' : '<div class="uw"><b>Wygodniej jako osobny program</b><p>W Safari wybierz u góry ekranu Plik, potem „Dodaj do Docka”. Otwórz Notatnik z Docka i dopiero tam wczytaj kopię, bo program z Docka ma osobną pamięć. W samym Safari notatki mogą zniknąć po tygodniu nieużywania.</p></div>'}</div>` : `<h1>Wczytaj notatki z JW Library</h1><p>W JW Library zrób kopię zapasową i zapisz ją w Plikach. Potem wybierz ją tutaj. Notatki zostaną tylko na tym urządzeniu.</p><input type="file" id="plik" aria-label="Plik kopii"><p class="male">Możesz też wybrać kopię Notatnika z drugiego urządzenia.</p>${samodzielna ? '' : `<div id="instal" class="uw"><b>Najpierw dodaj Notatnik do ekranu początkowego</b><ol><li>W Safari dotknij przycisku Udostępnij.</li><li>Wybierz „Do ekranu początkowego”.</li><li>Otwórz Notatnik z nowej ikony i dopiero tam wczytaj kopię.</li></ol>Safari i ikona mają osobną pamięć, a w samym Safari notatki mogą zniknąć po tygodniu nieużywania.</div>`}</div>`}`;
  $('#plik')?.addEventListener('change', e => importuj(e.target.files[0]));
  if (!stan.gotowe) { $('#edytor .pusto').insertAdjacentHTML('beforeend', '<p><button class="link" id="do-lacza">Mam już notatki na innym urządzeniu</button></p>'); $('#do-lacza').onclick = laczeKod; }
}
/* Skupienie: na ekranie zostaje sam tekst, a pasek narzędzi pojawia się dopiero podczas pisania. */
function skupienie(tak) { document.body.classList.toggle('skup', tak); const b = $('#skup'); if (!b) return; b.innerHTML = tak ? '×' : 'Skupienie'; b.className = tak ? 'iks' : ''; b.setAttribute('aria-label', tak ? 'Zakończ skupienie' : 'Skupienie'); if ($('#panel')) panel(''); }
addEventListener('keydown', e => { if (e.key !== 'Escape' || $('#okno').open) return; if ($('#panel') && !$('#panel').hidden) panel(''); else if (document.body.classList.contains('menu')) document.body.classList.remove('menu'); else if (document.body.classList.contains('skup')) skupienie(false); });
const samodzielna = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, waski = matchMedia('(max-width:700px),(max-height:480px) and (orientation:landscape)');
function wejdz() { document.body.classList.remove('ekran'); if (waski.matches && !history.state?.nota) history.pushState({nota: 1}, ''); document.body.classList.add('nota'); }
async function naListe() { await zapisz(); if (slad.length) { const s = slad.pop(); await otworz(s.guid, true); $('#edytor').scrollTop = s.y; return; } document.body.classList.remove('nota', 'skup'); if (powrot) { const p = powrot; powrot = ''; akt = null; if (p === 'haslo') haslo = hasloW; await EKRANY[p](); if (p === 'drzewo' && !dzialO) $('#edytor').scrollTop = drzewoY; return; } if (EKRANY[filtr.widok]) { filtr = {widok: 'wszystkie'}; pusto(); } await odswiez(); }
const wroc = () => history.state?.nota ? history.back() : bezp(naListe)();
addEventListener('popstate', () => { if (document.body.classList.contains('nota')) bezp(naListe)(); });
/* Skąd przyszedłeś, gdy z okienka wersetu przechodzisz do innej notatki. */
/* Pasek narzędzi i zachowanie pola do pisania: te same w notatce i w przemówieniu. */
const narzH = juz => `<div class="narz"><div id="wnast" hidden><span></span><button data-wn="-1" aria-label="Poprzednie miejsce">‹</button><button data-wn="1" aria-label="Następne miejsce">›</button><button class="iks" data-wx="1" aria-label="Zgaś podświetlenie">×</button></div>${juz ? `<div id="juz" hidden><button data-pokaz="1"></button><button class="iks" data-x="1" aria-label="Zamknij">×</button></div>` : ''}<div id="panel" hidden></div><div class="guz"><button data-k="-1" aria-label="Cofnij" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11H9"/></svg></button><button data-k="1" aria-label="Ponów" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m16 5 4 4-4 4M20 9H10a5.5 5.5 0 0 0 0 11h5"/></svg></button><button data-p="aa" aria-label="Czcionka, rozmiar i tło">Aa</button><button data-n="bold" aria-label="Pogrubienie"><b>B</b></button><button data-p="farby" aria-label="Zakreślacz"><span class="zakr">A</span></button><button data-n="ul" aria-label="Lista punktowana">•&thinsp;—</button>${juz ? `<button data-nagr="1" aria-label="Nagraj notatkę"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>` : ''}<button data-p="wiecej" aria-label="Więcej">•••</button></div></div>`;
function podlaczEdytor() {
  $('.guz').addEventListener('click', e => { if (e.target.closest('[data-nagr]')) { panel(''); document.activeElement?.blur(); return bezp(nagrajOkno)(); } const k = e.target.closest('[data-k]'); if (k) { panel(''); return cofnij(+k.dataset.k); } const p = e.target.closest('[data-p]')?.dataset.p; panel(p && $('#panel').dataset.co !== p ? p : ''); });
  $('#tytul').oninput = () => { wys(); zmiana(); }; $('#tytul').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#tresc').focus(); } };
  const t = $('#tresc'); t.oninput = e => { if (!$('#panel').hidden) panel(''); if (e.inputType === 'insertParagraph') bezZakreslacza(); else if (!e.isComposing) bezZnaku(); czyPusta(); zmiana(); }; t.onfocus = () => panel(''); document.execCommand('defaultParagraphSeparator', false, 'p');
  t.onpaste = e => { e.preventDefault(); const h = e.clipboardData.getData('text/html'), x = e.clipboardData.getData('text/plain'); document.execCommand('insertHTML', false, h ? oczysc(h) : x.includes('\n') ? naHtml(x) : esc(x)); if (x.length > 25 || /\d:\d/.test(x)) { const n = akt; setTimeout(() => { if (akt === n) bezp(porzadkujT)(false, true); }, 250); } };
  t.onclick = bezp(async e => { const a = e.target.closest('a[data-note]'); if (a) { const m = akt.mowa; await otworz(a.dataset.note); if (m) powrot = 'mowa'; return; } const zew = e.target.closest('a[href]'); if (zew && JWORG.test(zew.getAttribute('href'))) { e.preventDefault(); window.open(zew.href, '_blank', 'noopener'); return; } const li = e.target.closest('ul.zad > li'); if (li && e.offsetX < 26 && e.target === li) { li.classList.toggle('ok'); if (!li.className) li.removeAttribute('class'); zmiana(); } });
  t.addEventListener('beforeinput', e => { if (/^history/.test(e.inputType)) { e.preventDefault(); cofnij(e.inputType === 'historyUndo' ? -1 : 1); } });
  t.onkeydown = e => { if (e.key === 'Tab' && document.queryCommandState('insertUnorderedList') | document.queryCommandState('insertOrderedList')) { e.preventDefault(); document.execCommand(e.shiftKey ? 'outdent' : 'indent'); } };
}
let slad = [];
const LUPA = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>', KROPKI = k => `<button class="iko ${k}" data-wiecej="1" aria-label="Kopie i ustawienia"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg></button>`;
/* Notatki to czysta kartka. Wpis powstaje dopiero z pierwszym słowem, więc puste notatki się nie zbierają.
   Po zajrzeniu do Biblii czy tematu wraca ta sama kartka; ponowne dotknięcie Notatek daje nową. */
let kartkaG = '';
async function czysta(swieza) {
  await zapisz(); if (swieza) kartkaG = ''; else if (kartkaG && (!silnik.n.has(kartkaG) || silnik.n.get(kartkaG).kosz)) kartkaG = '';
  powrot = ''; filtr = {widok: 'pisz'}; $('#szukaj').value = ''; bok(); await otworz(kartkaG, false, true); if (naMacu) $('#tresc').focus(); else if (naTab) piszOdRazu();
}
/* iPad wysuwa klawiaturę tylko wtedy, gdy pole dostaje kursor w chwili dotknięcia. Kartka powstaje chwilę później,
   więc kursor czeka w ukrytym polu, a potem przechodzi na kartkę i klawiatura zostaje. */
function piszOdRazu() { if (!akt || akt.guid || akt.mowa || $('#okno').open || !$('#tresc') || document.hidden) return; naKoniecT(true); }
if (naTab) {
  document.body.insertAdjacentHTML('beforeend', '<input id="czeka" tabindex="-1" aria-hidden="true" autocomplete="off">');
  document.addEventListener('click', e => { if (!stan.gotowe || $('#okno').open || !e.target.closest('#zakladki [data-ek=lista], #nowa, #nowa2')) return; $('#czeka').focus({preventScroll: true}); setTimeout(() => { if (document.activeElement?.id === 'czeka') $('#czeka').blur(); }, 1500); }, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && stan.gotowe) setTimeout(() => { if (document.activeElement === document.body) piszOdRazu(); }, 150); });
  document.addEventListener('click', e => { if (akt && !akt.guid && !akt.mowa && e.target.matches('#edytor, .kartka')) naKoniecT(true); });
}
/* Szukanie z każdego ekranu. Pole dostaje kursor od razu, bo inaczej iPhone nie wysunie klawiatury. */
function szukajTu() {
  if (document.body.classList.contains('ekran')) { const p = [...document.querySelectorAll('#edytor .por input[type=search]:not(#bi-q,#wy-q)')].find(e => e.offsetParent); if (p) { p.focus(); p.select(); $('#edytor').scrollTop += p.getBoundingClientRect().top - $('#edytor').getBoundingClientRect().top - 16; return; } }
  const g = akt?.stronaTematu && stan.drzewo?.flatMap(p => p.g).find(x => x.strona === akt.guid); if (g) return bezp(async () => { await zapisz(); powrot = ''; await tematEkran({gal: g.id}); $('#tm-q').focus(); })();
  return szukajWszedzie();
}
/* Szukanie otwarte z innego ekranu niż Notatki zajmuje całą szerokość. */
const szeroko = tak => { document.body.classList.toggle('wszSz', tak); $('#szwr').hidden = !tak; };
function szukajWszedzie(slowo = '') {
  szeroko(document.body.classList.contains('ekran') || document.body.classList.contains('spisT') || document.body.classList.contains('wszSz'));
  const z = zapisz(); document.body.classList.remove('nota', 'ekran', 'menu', 'skup', 'pisanie', 'spisT'); $('#szukaj').value = slowo; $('#szukaj').focus();
  return bezp(async () => { await z; powrot = ''; filtr = {widok: 'wszystkie'}; pusto(); await odswiez(); })();
}
/* Wygląd całego programu: tło i wielkość tekstu. Zmiana działa od razu i zostaje na tym urządzeniu. */
function wygladOkno() {
  const g = (k, L, n) => `<h3>${n}</h3><div class="segT wygl" role="group" aria-label="${n}">${L.map(([v, t]) => `<button data-wy="${k}" data-v="${v}" class="${String(wyglad[k]) === String(v) ? 'on' : ''}" aria-pressed="${String(wyglad[k]) === String(v)}">${t}</button>`).join('')}</div>`;
  const tr = () => `<h2>Wygląd</h2>${g('tlo', Object.entries(TLA), 'Tło')}${g('sk', SKALE, 'Wielkość tekstu')}<p>Tak będzie wyglądał tekst w całym programie.</p>${g('pis', [['1', 'Tak'], ['0', 'Nie']], 'Poprawiaj błędy podczas pisania')}<p class="male">Backspace zaraz po poprawce przywraca Twoje słowo.</p>${g('wer', [['1', 'Tak'], ['0', 'Nie']], 'Wstawiaj treść wersetów')}<p class="male">Treść wersetu ze środka zdania pojawia się pod akapitem.</p>`;
  okno(`<div id="wygl">${tr()}</div>`, null, null, async e => {
    const b = e.target.closest('[data-wy]'); if (!b) return; const {wy, v} = b.dataset; wyglad[wy] = wy === 'sk' ? +v : v; if (wy === 'pis' || wy === 'wer') try { localStorage.setItem(wy === 'pis' ? 'pisownia' : 'wersety', v); } catch {} if (wy === 'sk') wyglad.roz = Math.round(18 * v);
    try { localStorage.setItem('wyglad', JSON.stringify(wyglad)); } catch {} ustawWyglad(); $('#wygl').innerHTML = tr(); $(`#wygl [data-wy="${wy}"][data-v="${v}"]`)?.focus();
  });
}
function wiecejMenu() {
  if (!stan.gotowe) return; const s = stan.stare, L = [['wyglad', 'Wygląd i pisanie', TLA[wyglad.tlo] + '. Tekst: ' + (SKALE.find(x => x[0] === +wyglad.sk)?.[1] || 'Zwykła').toLowerCase()], ['kopie', 'Kopie', laczyS() ? 'Cały Notatnik w jednym pliku' + (stan.wlasna ? '. Ostatni: ' + data(stan.wlasna) : '') : (stan.wlasna ? 'Ostatnia: ' + data(stan.wlasna) : 'Nie masz jeszcze kopii') + (trzebaKopii() ? '. Pora na nową' : '')], ['lacze', 'Te same notatki wszędzie', opisL()], ['ai', 'Claude', ust.klucz ? `Włączony. W tym miesiącu: ${dol(wydano())}` : 'Wyłączony. Może sam rozkładać nowe notatki do tematów'], ['porzadki', 'Porządki w etykietach', 'Połącz podobne i usuń nieużywane'], ...(s.ile ? [['stare', 'Stare notatki', (s.schowane ? 'Schowane: ' : 'Widoczne: ') + s.ile.toLocaleString('pl-PL')]] : []), ['kosz', 'Kosz', notatek(stan.licz.kosz)]];
  okno(`<h2>Więcej</h2>${L.map(([k, n, o]) => `<button class="wiersz" data-mm="${k}"><span><b>${n}</b>${o ? `<small>${o}</small>` : ''}</span><i>›</i></button>`).join('')}`, null, null, bezp(async e => {
    const k = e.target.closest('[data-mm]')?.dataset.mm; if (!k) return; $('#okno').close(); if (k === 'wyglad') return wygladOkno(); if (k === 'kopie') return kopieOkno(); if (k === 'lacze') return laczeOkno(); if (k === 'stare') return stareOkno(); if (k === 'porzadki') return porzadki(); if (k === 'ai') { aiZ = 'menu'; return aiEkran(); } await doListy({widok: 'kosz'});
  }));
}
async function doListy(f) { szeroko(false); await zapisz(); powrot = ''; filtr = f; $('#szukaj').value = ''; pusto(); await odswiez(); }
document.addEventListener('click', e => { if (e.target.closest('#szwr')) { szeroko(false); $('#szukaj').value = ''; bezp(drzewoEkran)(); } else if (e.target.closest('.szukB')) szukajWszedzie(); else if (e.target.closest('[data-szuk]')) szukajTu(); else if (e.target.closest('[data-wiecej]')) wiecejMenu(); });
async function otworz(g, zeSladem, kartka) {
  if (!zeSladem) slad = []; celW = null;
  await zapisz(); if (!kartka && filtr.widok === 'pisz') { filtr = {widok: 'wszystkie'}; bok(); await wczytaj(); }
  const n = g ? await api('/api/notatka?guid=' + encodeURIComponent(g)) : NOWA_K(); if (kartka) { document.body.classList.remove('ekran', 'menu'); document.body.classList.add('nota'); } else wejdz();
  kartaNotatki(n, g, kartka); if (g && naMacu && !n.stronaTematu && !celW) naKoniecT();
}
const NOWA_K = () => ({guid: '', tytul: '', tresc: '', html: '', tagi: [], historia: [], propozycje: [], wersety: []});
/* Na Macu kursor od razu stoi na końcu tekstu, więc można pisać bez klikania. Szukanie zachowuje swój kursor. */
function naKoniecT(zostaw) {
  const t = $('#tresc'); if (!t || document.activeElement?.matches('input:not(#czeka),textarea') || $('#okno').open) return; t.focus({preventScroll: true});
  const o = t.lastElementChild, z = document.createRange(); z.selectNodeContents(o && /^(P|H2|H3|BLOCKQUOTE)$/.test(o.nodeName) ? o : t); z.collapse(false); const w = getSelection(); w.removeAllRanges(); w.addRange(z); if (!zostaw) $('#edytor').scrollTop = 0; else if (t.textContent.length > 400) o?.scrollIntoView({block: 'nearest'});
}
function kartaNotatki(n, g, kartka) {
  akt = n; akt.brudna = false;
  $('#edytor').innerHTML = `<div class="pasek">${kartka ? `<button class="iko tel" data-szuk="1" aria-label="Szukaj">${LUPA}</button>` : '<button id="wroc">‹ Wróć</button>'}<span class="od"></span><span id="zapis">${g ? 'Zapisane' : ''}</span>${n.stronaTematu ? '' : '<button id="rozdziel" title="Rozdziel myśli do tematów">Rozdziel</button>'}${kartka ? '<button id="nkart">Nowa kartka</button>' : ''}<button id="skup">Skupienie</button><button class="iko nmenu" id="nmenu" aria-label="Opcje notatki">${LUPA.replace(/<circle.*4"\/>/, '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>')}</button></div><nav id="spis" aria-label="Działy w tej notatce" hidden></nav>
  <div class="kartka"><textarea id="tytul" rows="1" placeholder="Tytuł" aria-label="Tytuł"></textarea>
  ${n.zrodlo ? `<div class="meta"><span>${esc(n.zrodlo)}</span>${n.url ? `<a href="${esc(n.app)}">Otwórz w JW Library</a><a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">jw.org</a>` : ''}</div>` : ''}
  <div id="wbib" class="wbib" hidden></div>
  <div id="tresc" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Treść notatki" data-pusta="Zacznij pisać"></div></div>
  <div class="et${g ? '' : ' pust'}" id="et"></div><div class="boczne${g ? '' : ' pust'}" id="boczne"></div>${narzH(true)}`;
  $('#tytul').value = n.tytul; $('#tresc').innerHTML = n.html ? oczysc(n.html) : naHtml(n.tresc); $('#tresc').classList.toggle('tmat', !!n.stronaTematu); $('#tresc').classList.toggle('opow', !!n.stronaTematu && !!stan.drzewo?.find(p => p.id === 'zyc')?.g.some(x => x.strona === n.guid)); razZrodlo(); if ($('#tresc').classList.contains('opow')) { const o = stan.drzewo.find(p => p.id === 'zyc').g.find(x => x.strona === n.guid).id; $('#tresc').insertAdjacentHTML('beforebegin', znakiH(o)); $('#tresc').insertAdjacentHTML('afterend', znakiH(o)); } wys(); if (g) { etykiety(); boczne(); } czyPusta(); noweKroki(); $('#rozdziel')?.toggleAttribute('hidden', !g); if (kartka) { $('#nkart').hidden = !g; $('#nkart').onclick = bezp(async () => { if (kartka !== 'lista') return czysta(true); await zapisz(); pusto(); await odswiez(); }); }
  $('#wnast').onclick = e => { const b = e.target.closest('button'); if (!b || !celW) return; if (b.dataset.wx) { celW = null; return zolte(); } const ile = trafW().length; celW.i = (celW.i + +b.dataset.wn + ile) % ile; doSzukanego(); };
  if ($('#rozdziel')) $('#rozdziel').onclick = bezp(rozdziel); $('#nmenu').onclick = notatkaMenu; $('#nmenu').classList.toggle('bezn', !g);
  $('#skup').onclick = () => skupienie(!document.body.classList.contains('skup')); skupienie(document.body.classList.contains('skup'));
  $('#edytor').scrollTop = 0; if ($('#wroc')) $('#wroc').onclick = wroc; if ((slad.length || document.body.classList.contains('wszSz')) && $('#wroc')) { $('#wroc').textContent = '‹ Wróć'; $('#wroc').classList.add('zawsze'); }
  podlaczEdytor();
  for (const p of document.querySelectorAll('.poz')) p.classList.toggle('on', p.dataset.g === g);
  spisLewy(n);
}
/* Na szerokim ekranie obok strony tematu stoją tematy z tego działu i działy otwartej strony. */
function spisLewy(n) {
  const g = n.stronaTematu && stan.drzewo?.flatMap(p => p.g.map(g => ({...g, pien: p}))).find(x => x.strona === n.guid), el = $('#spisl'); document.body.classList.toggle('spisT', !!g); if (!g) { el.innerHTML = ''; return; } pamietajTemat(g.id);
  el.innerHTML = `<button class="link" data-s="tematy">‹ Tematy</button><h2>${esc(g.pien.nazwa)}</h2>` + g.pien.g.map(x => x.id !== g.id ? `<button data-s="t" data-id="${x.id}">${esc(x.nazwa)}</button>` : `<button class="on" aria-current="page" data-s="gora">${esc(x.nazwa)}</button><div class="spisy">${g.spis.map(([p, t], i) => `<button class="p${p}" data-s="n" data-nr="${i}">${esc(t)}</button>`).join('')}</div>`).join('') + `<button class="link" data-s="notatki" data-id="${g.id}">Notatki z tego tematu</button>`;
  el.querySelector('.on').scrollIntoView({block: 'nearest'});
}
$('#spisl').onclick = bezp(async e => {
  const x = e.target.closest('button')?.dataset; if (!x) return; if (x.s === 'tematy') { await zapisz(); dzialO = ''; return drzewoEkran(); } if (x.s === 't') return doTematu(x.id); if (x.s === 'gora') return $('#edytor').scrollTo({top: 0});
  if (x.s === 'notatki') { document.body.classList.remove('spisT'); return doGalezi(x.id, temat(x.id).nazwa); }
  const h = $('#tresc')?.querySelectorAll('h2,h3')[+x.nr]; if (h) $('#edytor').scrollTop += h.getBoundingClientRect().top - podSpisem() - 8;
});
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
  poCofnieciu();
  krok(); if (!kroki[ktory + w]) return; const k = w < 0 ? kroki[ktory].przed : kroki[ktory + 1].po, n = kroki[ktory += w];
  $('#tytul').value = n.y; if ($('#tresc').innerHTML !== n.h) $('#tresc').innerHTML = n.h; zakres = null; ustawKursor(k); wys(); czyPusta(); zmiana(true); przyciskiK();
}
$('#edytor').addEventListener('beforeinput', e => { if (!tKrok && !przedZm && e.target.closest('#tresc,#tytul')) przedZm = kursor(); });
addEventListener('keydown', e => { if (!(e.metaKey || e.ctrlKey) || e.altKey || !document.activeElement?.closest('#tresc,#tytul')) return; const z = e.key.toLowerCase(); if (z === 'z' || z === 'y' && e.ctrlKey) { e.preventDefault(); cofnij(z === 'y' || e.shiftKey ? 1 : -1); } });
/* Miejsce, w którym się pisze, ma być widoczne nad klawiaturą, w każdym polu. */
let dotyk = null, palec = false;  // ostatnie dotknięcie: wysokość w treści, a nie na ekranie
addEventListener('touchstart', () => { palec = true; }, {passive: true, capture: true}); for (const z of ['touchend', 'touchcancel']) addEventListener(z, () => { palec = false; }, {passive: true, capture: true});
addEventListener('pointerdown', e => { const p = przewija(e.target); dotyk = p && {p, y: e.clientY - p.getBoundingClientRect().top + p.scrollTop, kiedy: Date.now()}; }, {passive: true, capture: true});
const przewija = e => e?.closest?.('#okno') || e?.closest?.('#edytor');
function gdzieKursor(a, p, miejsca) {
  // Tuż po dotknięciu Safari potrafi jeszcze pokazywać kursor na początku notatki; wtedy ważniejsze jest miejsce dotknięcia.
  const tkn = dotyk?.p === p && Date.now() - dotyk.kiedy < 1500 ? dotyk.y - p.scrollTop + p.getBoundingClientRect().top : null, blisko = q => tkn === null || Math.abs(q.top - tkn) < 220;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(a.nodeName)) { const q = a.getBoundingClientRect(); if (q.height <= miejsca) return q; }
  else if (a.isContentEditable) {
    const s = getSelection(); if (s.rangeCount && a.contains(s.focusNode) && (s.focusNode !== a || !a.firstElementChild || a.scrollHeight < miejsca)) {
      const w = s.focusNode, o = s.focusOffset, r = document.createRange(), dobry = q => q && q.height ? q : null; r.setStart(w, o); let q = dobry([...r.getClientRects()].at(-1));
      // Safari nie zawsze podaje miejsce samego kursora, dlatego mierzę sąsiednią literę, a nie cały akapit.
      if (!q && w.nodeType === 3 && w.data.length) { const x = Math.min(o, w.data.length - 1); r.setStart(w, x); r.setEnd(w, x + 1); q = dobry([...r.getClientRects()].at(-1)); }
      if (!q && w.nodeType === 1 && w !== a) { const x = w.getBoundingClientRect(); if (x.height < 90) q = dobry(x); } if (q && blisko(q)) return q;
    }
  }
  return tkn === null ? null : {top: tkn - 14, bottom: tkn + 14};
}
function widac() {
  const a = document.activeElement, p = przewija(a); if (!p || palec || !document.body.classList.contains('klaw')) return; const r = p.getBoundingClientRect(), e = x => { const y = p.querySelector(x); return y && y.offsetHeight ? y.getBoundingClientRect() : null; };
  if (p.id === 'edytor' && a.closest('.pisz')) return;
  const okno = p.id === 'okno', dol = Math.min(r.bottom, ...(okno ? [] : [a.id === 'tresc' ? e('.guz') : null, e('.pisz')]).filter(Boolean).map(x => x.top)) - 14, gora = Math.max(r.top, ...(okno ? [e('.uchw')] : [e('.pasek'), e('#spis')]).filter(Boolean).map(x => x.bottom)) + 8;
  const q = gdzieKursor(a, p, dol - gora); if (!q) return; if (q.bottom > dol) p.scrollTop += q.bottom - dol; else if (q.top < gora) p.scrollTop -= gora - q.top;
}
/* Klawiatura wysuwa się przez chwilę, więc sprawdzam kilka razy, a potem już nie ruszam ekranu. */
let tWid = []; function widacZaraz() { tWid.forEach(clearTimeout); tWid = [0, 90, 260, 480].map(m => setTimeout(widac, m)); }
addEventListener('focusin', widacZaraz); addEventListener('touchmove', () => { tWid.forEach(clearTimeout); }, {passive: true, capture: true});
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
  zolte();
}
/* ---- szukany werset ----
   Otwiera notatkę w miejscu wersetu i zaznacza go na żółto. To też nakładka, treść notatki się nie zmienia. */
let celW = null;
const tenW = x => x.b === celW.w.b && x.c === celW.w.c && x.W.some(v => celW.w.W.includes(v)), trafW = () => celW ? miejscaW.filter(x => tenW(x[1])).map(x => x[0]) : [];
function zolte() {
  const T = trafW(), e = $('#wnast'); if (celW && celW.i >= T.length) celW.i = 0;
  if (window.Highlight && CSS.highlights) { const t = T[celW?.i]; CSS.highlights.set('szukane', new Highlight(...T.filter(x => x !== t))); const b = new Highlight(...(t ? [t] : [])); b.priority = 2; CSS.highlights.set('szukany', b); }
  if (e) { e.hidden = !T.length; if (T.length) { $('#wnast span').textContent = celW.w.nazwa + (T.length > 1 ? ` · ${celW.i + 1} z ${T.length}` : ''); for (const b of e.querySelectorAll('[data-wn]')) b.hidden = T.length < 2; } }
  return T;
}
function doSzukanego() {
  const r = zolte()[celW?.i], p = $('#edytor'); if (!r) return; const q = r.getBoundingClientRect(), o = p.getBoundingClientRect(); p.scrollTop += q.top - o.top - p.clientHeight * .3;
  if (!window.Highlight || !CSS.highlights) r.startContainer.parentElement.closest('p,li,h2,h3,blockquote')?.animate?.([{background: '#ffd84d'}, {background: 'transparent'}], 4000);
}
/* „wiersz” to stuknięta myśl: najpierw werset w niej, dopiero potem pozostałe miejsca. */
function pokazWTekscie(w, wiersz) {
  celW = {w, i: 0}; podkresl(); const T = trafW(), i = wiersz ? T.findIndex(r => wiersz.contains(r.startContainer)) : 0;
  if (i < 0 || !T.length) { wiersz?.scrollIntoView({block: 'center'}); if (i < 0) zolte(); return; } celW.i = i; doSzukanego(); requestAnimationFrame(() => celW && doSzukanego());
}
const wersetZ = q => { const t = (q || '').trim().replace(/\p{L}/u, l => l.toUpperCase()), w = wersetyW(t)[0]; return w && w.i === 0 && w.k === t.length ? w : null; };
/* Fragment notatki wokół wersetu, z wersetem na żółto. */
const zWersetem = (t, w) => { const x = wersetyW(t).find(x => x.b === w.b && x.c === w.c && x.W.some(v => w.W.includes(v))); return x ? esc(t.slice(0, x.i)) + '<mark class="zol">' + esc(t.slice(x.i, x.k)) + '</mark>' + esc(t.slice(x.k)) : esc(t); };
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
/* Bez tekstu Biblii mówi wprost, czego brakuje, i od razu pozwala wybrać kopię. */
const BRAK_B = () => '<div class="masz">Na tym urządzeniu nie ma jeszcze treści wersetów. Wczytaj najnowszą kopię Notatnika, ma Biblię w środku.<label class="zw szer plikS">Wybierz kopię<input type="file" data-kopb="1" aria-label="Kopia z Biblią"></label></div>';
document.addEventListener('change', bezp(async e => { if (!e.target.dataset?.kopb) return; const f = e.target.files[0]; if (!f) return; const zB = filtr.widok === 'biblia' && !akt; $('#okno').close(); await importuj(f); if (!await Biblia.wez()) throw Error('W tym pliku nie ma Biblii. Wybierz najnowszą kopię Notatnika.'); if (zB && !$('#okno').open) await EKRANY.biblia(); }));
async function pokazWerset(w) {
  const pyt = () => api('/api/werset?' + new URLSearchParams({b: w.b, c: w.c, w: w.W.join(), poza: w.zTej ? '' : akt?.guid || ''})), bylBib = filtr.widok === 'biblia' && !akt; let r = await pyt(), ileM = 6, ileN = 4, dop = '', nowaG = '';
  const TW = (await Promise.all(w.W.slice(0, 12).map(async x => [x, await Biblia.werset(w.b, w.c, x)]))).filter(x => x[1]), stud = 'finder?wtlocale=P&pub=nwtsty&bible=' + bibl(w.b, w.c, w.W[0]);
  const tekstW = TW.length ? `<div class="bwt">${TW.map(([x, t]) => `<p>${TW.length > 1 ? `<sup>${x}</sup> ` : ''}${esc(t.t).replace(/\n/g, '<br>')}</p>`).join('')}</div>${TW.some(([, t]) => t.f.length) ? `<div class="bwp">${TW.flatMap(([, t]) => t.f.filter(f => !/^Zob\. Słowniczek pojęć\.$/.test(f)).map(f => `<p>* ${esc(f)}</p>`)).join('')}${TW.flatMap(([, t]) => t.s).filter(s => s[0]).map(s => `<details><summary>${esc(s[0])} (słowniczek)</summary><p>${esc(s[1])}</p></details>`).join('')}</div>` : ''}` : '';
  const wiecej = (n, k) => n > 0 ? `<button class="link" data-w="${k}">Pokaż jeszcze ${n}</button>` : '';
  const rys = () => `<h2>${esc(w.nazwa)}</h2>${tekstW || (Biblia.d ? '' : BRAK_B())}<div class="wer-a">${TW.length ? '' : `<a class="gl" href="${esc(w.app)}">Czytaj w JW Library</a>`}<a class="zw" href="jwlibrary:///${esc(stud)}">Komentarze w JW Library</a><a class="zw" href="https://www.jw.org/${esc(stud)}" target="_blank" rel="noopener noreferrer">jw.org</a>${w.b > 39 ? `<a class="zw" href="https://wol.jw.org/en/wol/b/r1/lp-e/int/${w.b}/${w.c}#v=${w.b}:${w.c}:${w.W[0]}" target="_blank" rel="noopener noreferrer">Greka słowo po słowie (ang.)</a>` : ''}</div>
    ${nowaG ? `<p class="bzap">✓ Zapisane. <button class="link" data-roz="1">Rozdziel do tematów</button></p>` : ''}<textarea id="bw-t" rows="3" placeholder="Twoja myśl do tego wersetu" aria-label="Twoja myśl do tego wersetu">${esc(dop)}</textarea><button class="gl szer" data-dod="1">Dodaj notatkę</button>`
    + (r.noty.length ? `<h3>Twoje komentarze (${r.noty.length})</h3>${r.noty.slice(0, ileN).map((n, i) => { const t = n.tekst || n.tytul, dl = t.length > 460; return `<article class="kom"><small>${esc([n.tytul && n.tekst ? n.tytul : 'Notatka', n.przy ? '' : 'fragment'].filter(Boolean).join(' · '))}</small><p>${dl ? `${zWersetem(t.slice(0, t.lastIndexOf(' ', 400)), w)}…` : zWersetem(t, w)}</p>${dl ? `<button class="link" data-cal="${i}">Pokaż całość</button>` : ''}<button class="link" data-o="${i}">Otwórz notatkę</button></article>`; }).join('')}${wiecej(r.noty.length - ileN, 'n')}` : '')
    + (r.mysli.length ? `<h3>Myśli z ${akt ? 'innych' : 'Twoich'} tematów (${r.mysli.length})</h3><div class="wyb">${r.mysli.slice(0, ileM).map((m, i) => `<button data-m="${i}">${zWersetem(m.tekst, w)}<small>${esc(m.temat)}</small></button>`).join('')}</div>${wiecej(r.mysli.length - ileM, 'm')}` : '')
    + (r.mysli.length + r.noty.length ? '' : `<p class="male">Nie masz jeszcze ${akt ? 'innych ' : ''}notatek do tego wersetu.</p>`);
  const klik = bezp(async e => {
    const b = e.target.closest('button'); if (!b) return; dop = $('#bw-t')?.value || '';
    if (b.dataset.dod) { if (!dop.trim()) { $('#bw-t').focus(); throw Error('Najpierw wpisz myśl.'); } b.disabled = true; try { await zapisz(); const x = await zrob('do_wersetu', {nazwa: w.nazwa, tekst: dop}); nowaG = x.guid; if (x.bylo) dymek('Ta myśl już tu jest'); dop = ''; if (akt?.guid === x.guid) await otworz(x.guid, true); r = await pyt(); } finally { b.disabled = false; } okno(rys(), null, null, klik); if (bylBib) { const y = $('#edytor').scrollTop; await bibliaEkran(); $('#edytor').scrollTop = y; } else await odswiez(true); return; }
    if (b.dataset.roz) { $('#okno').close(); if (akt) slad.push({guid: akt.guid, y: $('#edytor').scrollTop}); else bib.y = $('#edytor').scrollTop; await otworz(nowaG, true); if (bylBib) powrot = 'biblia'; return rozdziel(); }
    if (b.dataset.cal) { b.previousElementSibling.innerHTML = zWersetem(r.noty[b.dataset.cal].tekst, w); return b.remove(); }
    if (b.dataset.w) { b.dataset.w === 'm' ? ileM = 1e4 : ileN = 1e4; const y = $('#okno').scrollTop; okno(rys(), null, null, klik); $('#okno').scrollTop = y; return; }
    const m = r.mysli[b.dataset.m], n = r.noty[b.dataset.o]; if (!m && !n) return; $('#okno').close(); if (akt) slad.push({guid: akt.guid, y: $('#edytor').scrollTop}); else bib.y = $('#edytor').scrollTop; await otworz((m || n).guid, true); if (bylBib) powrot = 'biblia';
    pokazWTekscie(w, m && znajdzWiersz(m.tekst));
  });
  okno(rys(), null, null, klik); $('#okno').classList.add('ow'); $('#okno').onclose = () => $('#okno').classList.remove('ow'); $('#okno').scrollTop = 0;
}
// Niewidoczny znak znika, gdy tylko obok pojawi się prawdziwy tekst.
function bezZnaku() { const s = getSelection(), w = s.anchorNode; if (!s.isCollapsed || w?.nodeType !== 3 || w.data.length < 2) return; const i = w.data.indexOf('\u200b'); if (i < 0) return; const o = s.anchorOffset; w.deleteData(i, 1); s.collapse(w, o > i ? o - 1 : o); }
// Nowa linia po zakreślonym tekście zaczyna się bez zakreślacza.
function bezZakreslacza() {
  const s = getSelection(); let w = s.anchorNode; w = w?.nodeType === 3 ? w.parentElement : w; const b = w?.closest('p,li,h2,h3,div:not(#tresc)');
  if (!b || !$('#tresc').contains(b) || /[^\s\u200b]/.test(b.textContent) || !([...b.querySelectorAll('mark,span')].some(jestTlo) || w.closest('mark') || jestTlo(w))) return;
  b.innerHTML = '<br>'; s.collapse(b, 0); if (document.queryCommandValue('backColor') in KOL) document.execCommand('removeFormat');
}
const czyPusta = () => { spis(); clearTimeout(tWer); if (document.activeElement === $('#tresc')) tWer = setTimeout(podkresl, 400); else podkresl(); return $('#tresc').classList.toggle('pusta', !/[^\s\u200b]/.test($('#tresc').textContent) && !$('#tresc').querySelector('li')); };
/* Spis działów: dotknięcie przewija do nagłówka. Pojawia się od trzech nagłówków. */
const nagl2 = () => [...$('#tresc').querySelectorAll('h2')].filter(h => h.textContent.trim());
function spis() {
  const s = $('#spis'), H = nagl2(); if (!s) return; s.hidden = H.length < 3; if (s.hidden) { s.dataset.k = ''; return; }
  const O = H.map(h => { let n = 0; for (let e = h.nextElementSibling; e && e.nodeName !== 'H2'; e = e.nextElementSibling) if (/^[UO]L$/.test(e.nodeName)) n += e.children.length; return [h.textContent.trim(), n]; }), k = JSON.stringify(O);
  if (s.dataset.k !== k) { s.dataset.k = k; s.innerHTML = O.map(([t, n], i) => `<button data-i="${i}">${esc(krotkiN(t))}${n ? ` <small>${n}</small>` : ''}</button>`).join(''); } gdzieSpis();
}
const podSpisem = () => $('#spis').getBoundingClientRect().bottom;
function gdzieSpis() {
  const s = $('#spis'); if (!s || s.hidden) return; s.style.top = $('.pasek').offsetHeight + 'px'; const H = nagl2(), ed = $('#edytor'), y = podSpisem() + 24; let i = H.findLastIndex(h => h.getBoundingClientRect().top <= y); if (ed.scrollTop + ed.clientHeight >= ed.scrollHeight - 2 && s.dataset.cel) i = +s.dataset.cel;
  for (const b of s.children) { const on = +b.dataset.i === i; if (on === b.classList.contains('on')) continue; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); if (on) s.scrollTo({left: b.offsetLeft - s.clientWidth / 2 + b.offsetWidth / 2}); }
}
$('#edytor').addEventListener('scroll', () => { if ($('#spis') && !$('#spis').hidden) requestAnimationFrame(gdzieSpis); }, {passive: true});
$('#edytor').addEventListener('click', e => { const b = e.target.closest('#spis button'); if (!b) return; const h = nagl2()[b.dataset.i]; if (!h) return; $('#spis').dataset.cel = b.dataset.i; document.activeElement?.blur(); $('#edytor').scrollTo({top: $('#edytor').scrollTop + h.getBoundingClientRect().top - podSpisem() - 8, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); });
/* ---- wygląd: czcionka, rozmiar, tło ---- */
const CZCIONKI = {in: ['Inter', '"N Inter",system-ui,sans-serif'], ro: ['Roboto', '"N Roboto",system-ui,sans-serif'], os: ['Open Sans', '"N Open Sans",system-ui,sans-serif'], la: ['Lato', '"N Lato",system-ui,sans-serif'], mo: ['Montserrat', '"N Montserrat",system-ui,sans-serif'], po: ['Poppins', '"N Poppins",system-ui,sans-serif'], nu: ['Nunito', '"N Nunito",system-ui,sans-serif'], ny: ['New York', 'ui-serif,"New York",Charter,"Iowan Old Style",Georgia,serif'], sf: ['San Francisco', 'system-ui,-apple-system,sans-serif'], ok: ['Zaokrąglona', 'ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",system-ui,sans-serif'], ge: ['Georgia', 'Georgia,serif'], av: ['Avenir', '"Avenir Next",Avenir,sans-serif'], ch: ['Charter', 'Charter,"Iowan Old Style",Georgia,serif'], no: ['Odręczna', 'Noteworthy,"Bradley Hand",cursive'], am: ['Maszynowa', '"American Typewriter",Courier,serif']};
/* Na liście jest pięć podstawowych i ta, która jest teraz ustawiona. Pozostałe działają dalej w starszych notatkach. */
const PODST = ['sf', 'in', 'ro', 'ny', 'ge'], listaCz = () => [...new Set([...PODST, wyglad.cz])].filter(k => CZCIONKI[k]).map(k => [k, CZCIONKI[k]]);
const ROZMIARY = [16, 18, 20, 23, 27], TLA = {auto: 'Jak w urządzeniu', jasne: 'Jasne', kremowe: 'Kremowe', ciemne: 'Ciemne'};
const SKALE = [[.9, 'Mała'], [1, 'Zwykła'], [1.12, 'Większa'], [1.25, 'Duża'], [1.4, 'Największa']], wyglad = {cz: 'ny', roz: 18, tlo: 'auto', sk: 1, pis: '1', wer: '1'}; try { Object.assign(wyglad, JSON.parse(localStorage.getItem('wyglad') || '{}')); } catch {}
function ustawWyglad() { const d = document.documentElement; d.style.setProperty('--cz', (CZCIONKI[wyglad.cz] || CZCIONKI.ny)[1]); d.style.setProperty('--roz', (+wyglad.roz || 18) + 'px'); d.style.setProperty('--sk', +wyglad.sk || 1); d.dataset.tlo = wyglad.tlo; const m = $('meta[name=theme-color]'); if (m) m.content = getComputedStyle($('#lista')).backgroundColor; }
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => ustawWyglad());
ustawWyglad();
{ const e = document.createElement('style'); e.textContent = Object.entries(CZCIONKI).map(([k, [, f]]) => `.f-${k}{font-family:${f}}`).join(''); document.head.append(e); }
/* Styl zaznaczonego fragmentu: f = czcionka, r = rozmiar, k = kolor. Pusta wartość przywraca zwykły tekst. */
let zakres = null, tryb = 'zazn';
document.addEventListener('selectionchange', () => { const s = getSelection(), t = $('#tresc'); if (t && s.rangeCount && t.contains(s.anchorNode) && t.contains(s.focusNode)) zakres = s.getRangeAt(0).cloneRange(); });
const maZazn = () => !!(zakres && !zakres.collapsed && $('#tresc')?.contains(zakres.commonAncestorContainer) && zakres.toString().trim());
/* Bez zaznaczenia: w miejscu kursora powstaje pusty fragment w wybranym stylu i od razu pisze się w nim dalej. Niewidoczny znak \u200b trzyma w nim kursor i nie trafia do zapisu. */
const wTresci = () => !!(zakres && $('#tresc')?.contains(zakres.commonAncestorContainer));
function tuPisz() {
  const t = $('#tresc'), s = getSelection(); t.focus({preventScroll: true});
  // Włączone przed chwilą pogrubienie, kursywa i podkreślenie mają zostać także po zmianie koloru czy rozmiaru.
  const chce = [['bold', 'B', /^(B|STRONG)$/], ['italic', 'I', /^(I|EM)$/], ['underline', 'U', /^U$/]].map(x => [...x, document.queryCommandState(x[0])]);
  if (!wTresci()) { let k = t.lastElementChild; if (!k) { t.innerHTML = '<p><br></p>'; k = t.firstChild; } while (/^(UL|OL)$/.test(k.nodeName) && k.lastElementChild) k = k.lastElementChild; zakres = document.createRange(); zakres.selectNodeContents(k); zakres.collapse(false); if (k.lastChild?.nodeName === 'BR') zakres.setStartBefore(k.lastChild), zakres.collapse(true); }
  if (zakres.startContainer === t) { let k = t.childNodes[zakres.startOffset] || t.lastChild; if (!k) { t.innerHTML = '<p><br></p>'; k = t.firstChild; } if (k.nodeType === 1 && k.nodeName !== 'BR') { while (/^(UL|OL)$/.test(k.nodeName) && k.firstElementChild) k = k.firstElementChild; zakres.setStart(k, 0); zakres.collapse(true); } }
  const w = zakres.startContainer, e = document.createElement('span'); if (w.nodeType === 3 && w.data === '\u200b') { w.before(e); e.append(w); } else { e.append('\u200b'); zakres.insertNode(e); }
  for (const [, tag, re, tak] of chce) {
    let jest = false; for (let o = e.parentElement; o && o !== t; o = o.parentElement) if (re.test(o.nodeName) || tag === 'B' && /^H[23]$/.test(o.nodeName)) jest = true;
    if (jest && !tak) wyjmij(e, o => re.test(o.nodeName), x => x.replaceWith(...x.childNodes)); else if (tak && !jest) { const b = document.createElement(tag); b.append(...e.childNodes); e.append(b); }
  }
  return e;
}
/* Wyjmuje fragment z otaczającego stylu, dzieląc ten styl na część przed i po. */
function wyjmij(e, pasuje, bez) {
  const t = $('#tresc'), szuk = () => { for (let o = e.parentElement; o && o !== t && t.contains(o); o = o.parentElement) if (pasuje(o)) return o; };
  for (let o; (o = szuk());) {
    const r = document.createRange(); r.setStartBefore(o); r.setEndBefore(e); const przed = r.extractContents(); o.before(przed);
    const po = o.cloneNode(false); let w = e; while (w.parentNode !== o) { const p = w.parentNode, k = p.cloneNode(false); while (w.nextSibling) k.append(w.nextSibling); po.prepend(k); const q = p.cloneNode(false); p.before(q); q.append(w); p.remove(); w = q; }
    while (w.nextSibling) po.append(w.nextSibling); o.after(po); const sr = o.cloneNode(false); sr.append(w); o.replaceWith(sr); bez(sr);
  }
}
function postaw(e) { const t = $('#tresc'), s = getSelection(); for (const x of [...t.querySelectorAll('span,mark')]) if (!x.textContent && !x.querySelector('br')) x.remove(); let w = e; while (w.firstChild) w = w.firstChild; s.collapse(w, w.data.length); zakres = s.getRangeAt(0).cloneRange(); czyPusta(); krok(); stanB(); }
const jestTlo = o => o.nodeName === 'MARK' || !!o.style?.backgroundColor;
function zakresl(c) { krok(); przedZm = kursor(); let e = tuPisz(); wyjmij(e, jestTlo, x => x.replaceWith(...x.childNodes)); if (c) { const m = document.createElement('mark'); m.className = c; e.replaceWith(m); m.append(...e.childNodes); e = m; } postaw(e); }
function styl(rodz, wart) {
  krok(); przedZm = kursor(); const t = $('#tresc'), s = getSelection(), pisze = !maZazn(); let nowe;
  if (pisze) nowe = [tuPisz()]; else { t.focus(); s.removeAllRanges(); s.addRange(zakres); document.execCommand('styleWithCSS', false, false); document.execCommand('fontName', false, 'notatnik-x'); }
  nowe ||= [...t.querySelectorAll('font[face="notatnik-x"]')].map(f => { const e = document.createElement('span'); e.append(...f.childNodes); f.replaceWith(e); return e; });
  const bez = e => { for (const c of [...e.classList]) if (c.startsWith(rodz + '-')) e.classList.remove(c); if (!e.classList.length && e.nodeName === 'SPAN') e.replaceWith(...e.childNodes); };
  for (const e of nowe) {
    for (const x of [...e.querySelectorAll('span')]) bez(x);
    wyjmij(e, o => o.nodeName === 'SPAN' && [...o.classList].some(c => c.startsWith(rodz + '-')), bez); if (wart) e.className = rodz + '-' + wart;
  }
  if (pisze) return postaw(nowe[0]);
  for (const x of [...t.querySelectorAll('span')]) if (!x.textContent) x.remove();
  const zyw = nowe.filter(e => t.contains(e)); if (zyw.length) { const r = document.createRange(); r.setStartBefore(zyw[0]); r.setEndAfter(zyw.at(-1)); s.removeAllRanges(); s.addRange(r); zakres = r.cloneRange(); }
  t.normalize(); zmiana(); krok();
}
const akcStyl = rodz => { if (!wTresci()) return ''; let w = zakres.startContainer; if (w.nodeType === 1) w = w.childNodes[zakres.startOffset] || w; while (w.firstChild) w = w.firstChild; const e = w.parentElement?.closest(`#tresc span[class*="${rodz}-"]`); return e ? [...e.classList].find(c => c.startsWith(rodz + '-')).slice(2) : ''; };
/* Które przyciski są teraz włączone tam, gdzie stoi kursor. */
function stanB() {
  if (!$('.guz')) return; let w = getSelection().anchorNode; w = w?.nodeType === 3 ? w.parentElement : w; const wT = !!w && $('#tresc').contains(w), f = {bold: 0, italic: 0, underline: 0, insertUnorderedList: 0};
  if (wT) for (const k in f) try { f[k] = document.queryCommandState(k); } catch {}
  let tlo = false; for (let o = w; wT && o !== $('#tresc'); o = o.parentElement) if (jestTlo(o)) tlo = true;
  for (const b of document.querySelectorAll('.narz [data-n]')) { const k = b.dataset.n === 'ul' ? 'insertUnorderedList' : b.dataset.n; if (k in f) { b.classList.toggle('on', !!f[k]); b.setAttribute('aria-pressed', !!f[k]); } }
  $('.guz [data-p=farby]').classList.toggle('on', tlo || $('#panel').dataset.co === 'farby');
}
document.addEventListener('selectionchange', () => { if ($('.guz') && document.activeElement === $('#tresc')) stanB(); });
const GORA = (t = '') => `<div class="uchw"><i></i><b>${t}</b><button class="iks" data-x="1" aria-label="Zamknij">×</button></div>`;
function panel(co) {
  const p = $('#panel'); if (!p) return; p.dataset.co = co; p.hidden = !co; for (const b of document.querySelectorAll('.guz [data-p]')) b.classList.toggle('on', b.dataset.p === co);
  const w = (k, v, t, st = '') => `<button data-w="${k}" data-v="${v}" class="${String(wyglad[k]) === String(v) ? 'on' : ''}" style='${st}'>${t}</button>`;
  if (co === 'aa' && p.dataset.byl !== 'aa') tryb = maZazn() || wTresci() && document.activeElement === $('#tresc') ? 'zazn' : 'wsz'; p.dataset.byl = co;
  const z = (k, v, t, st = '', cl = '') => `<button data-s="${k}" data-v="${v}" class="${cl} ${akcStyl(k) === v ? 'on' : ''}" style='${st}'>${t}</button>`;
  const gora = `<div class="rzad tryb"><button data-t="zazn" class="${tryb === 'zazn' ? 'on' : ''}">${maZazn() ? 'Zaznaczony tekst' : 'Od tego miejsca'}</button><button data-t="wsz" class="${tryb === 'wsz' ? 'on' : ''}">Wszystkie notatki</button></div>`;
  if (co === 'aa' && tryb === 'zazn') p.innerHTML = GORA('Wygląd') + gora + `<div class="cz">${z('f', '', 'Zwykła')}${listaCz().map(([k, [n, f]]) => z('f', k, n, 'font-family:' + f)).join('')}</div><div class="rzad">${[['1', 14], ['', 18], ['2', 23], ['3', 29]].map(([v, x]) => z('r', v, 'A', `font-size:${x}px`)).join('')}</div><div class="rzad">${['', '1', '2', '3', '4', '5'].map(v => z('k', v, `<span class="${v && 'k-' + v}">A</span>`, 'font-size:22px;font-weight:700')).join('')}</div>`;
  if (co === 'aa' && tryb === 'wsz') p.innerHTML = GORA('Wygląd') + gora + `<div class="cz">${listaCz().map(([k, [n, f]]) => w('cz', k, n, 'font-family:' + f)).join('')}</div><div class="rzad">${ROZMIARY.map((x, i) => w('roz', x, 'A', `font-size:${14 + i * 4}px`)).join('')}</div><div class="rzad tla">${Object.entries(TLA).map(([k, n]) => w('tlo', k, n)).join('')}</div>`;
  if (co === 'farby') p.innerHTML = GORA('Zakreślacz') + `<div class="rzad">${[1, 2, 3, 4].map(c => `<button class="farba c${c}" data-n="c${c}" aria-label="Zakreślacz ${c}"></button>`).join('')}<button data-n="tlo0">Bez</button></div>`;
  if (co === 'wiecej') p.innerHTML = GORA('Więcej') + `<div class="cz">${['h2', 'p', 'italic', 'underline', 'zad', 'ol'].map(k => { const [, t, o] = NARZ.find(x => x[0] === k); return `<button data-n="${k}">${/^[iu]/.test(k) ? `${t} ${o.split(' (')[0]}` : t}</button>`; }).join('')}<button data-n="link">Połącz z notatką</button><button data-n="czysc">Wyczyść format</button></div>`;
  stanB();
  p.onclick = e => { if (e.target.closest('[data-x]')) return panel(''); const t = e.target.closest('[data-t]'), q = e.target.closest('[data-s]'); if (t) { tryb = t.dataset.t; return panel('aa'); } if (q) { styl(q.dataset.s, q.dataset.v); return panel('aa'); } const b = e.target.closest('[data-w]'); if (b) { wyglad[b.dataset.w] = b.dataset.w === 'roz' ? +b.dataset.v : b.dataset.v; try { localStorage.setItem('wyglad', JSON.stringify(wyglad)); } catch {} ustawWyglad(); wys(); panel('aa'); } else if (e.target.closest('[data-n]')) setTimeout(() => panel(''), 0); };
}
const wys = () => { const t = $('#tytul'); t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
$('#edytor').addEventListener('mousedown', e => { if (e.target.closest('.narz')) e.preventDefault(); });
$('#edytor').addEventListener('click', bezp(async e => {
  const k = e.target.closest('[data-n]')?.dataset.n; if (!k) return; const x = (a, b) => document.execCommand(a, false, b);
  if (k === 'link') return polaczZ(); krok(); $('#tresc').focus(); przedZm = kursor();
  if (/^(h2|h3|p|blockquote)$/.test(k)) x('formatBlock', '<' + k + '>'); else if (k === 'ul') x('insertUnorderedList'); else if (k === 'ol') x('insertOrderedList');
  else if (k === 'zad') { if (!document.queryCommandState('insertUnorderedList')) x('insertUnorderedList'); let w = getSelection().anchorNode; w = (w?.closest ? w : w?.parentElement)?.closest('ul'); w?.classList.toggle('zad', true); }
  else if (k === 'tlo0' || /^c\d/.test(k)) { if (!maZazn()) return zakresl(k === 'tlo0' ? '' : k); x('styleWithCSS', true); x('hiliteColor', BARWA[k] || 'transparent'); x('styleWithCSS', false); if (k === 'tlo0') { const s = getSelection(); for (const m of [...$('#tresc').querySelectorAll('mark')]) if (s.containsNode(m, true)) m.replaceWith(...m.childNodes); } } else if (k === 'czysc') { if (!maZazn()) { x('removeFormat'); const e = tuPisz(); wyjmij(e, o => /^(MARK|SPAN|B|STRONG|I|EM|U)$/.test(o.nodeName), y => y.replaceWith(...y.childNodes)); e.textContent = '\u200b'; return postaw(e); } x('removeFormat'); const s = getSelection(); if (s.rangeCount) for (const m of [...$('#tresc').querySelectorAll('mark,span')]) if (s.containsNode(m, true)) m.replaceWith(...m.childNodes); } else x(k);
  if (/^(bold|italic|underline)$/.test(k) && getSelection().isCollapsed) return stanB(); czyPusta(); zmiana(); krok(); stanB();
}));
function zmiana(bezKroku) { if (!bezKroku) krokZa(); widac(); clearTimeout(tJuz); tJuz = setTimeout(bezp(sprawdzJuz), 900); akt.brudna = true; $('#zapis').textContent = 'Piszesz…'; clearTimeout(czekaj); czekaj = setTimeout(bezp(zapisz), 700); }
function zapisz() {
  clearTimeout(czekaj); if (!akt?.brudna) return zapisuje; const n = akt, t = $('#tresc'); n.brudna = false;
  if (n.mowa) { if (!t || mowa?.id !== n.mowa) return zapisuje; return zapisuje = Promise.resolve(zapiszKartke()).then(() => { if (akt === n && !n.brudna) $('#zapis').textContent = 'Zapisane'; }); }
  const d = {guid: n.guid, tytul: $('#tytul').value, tresc: naTekst(t), html: oczysc(t.innerHTML)};
  return zapisuje = zapisuje.catch(() => {}).then(async () => {
    try { if (!n.guid) { if (!d.tytul.trim() && !/[^\s\u200b]/.test(d.tresc)) return; const x = await zrob('nowa', {tagi: n.nowyTag ? [n.nowyTag] : []}); Object.assign(n, await api('/api/notatka?guid=' + encodeURIComponent(x.guid)), {brudna: n.brudna}); kartkaG = n.guid; if (akt === n) { for (const e of document.querySelectorAll('#edytor>.pust')) e.classList.remove('pust'); $('#rozdziel').hidden = $('#nkart').hidden = false; $('#nmenu').classList.remove('bezn'); etykiety(); } } d.guid = n.guid;
      const w = await zrob('zapisz', d); if (akt === n) { n.wersety = w.wersety; if (!n.brudna) $('#zapis').textContent = 'Zapisane'; boczne(); } const l = lista.find(x => x.guid === n.guid); if (l) { l.tytul = d.tytul.trim(); l.skrot = d.tresc.slice(0, 190).replace(/\s+/g, ' '); l.zmieniono = w.zmieniono; rysuj(); } odswiez(!!l || !!$('#szukaj').value);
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
  i.oninput = pokaz; i.onblur = () => setTimeout(() => { p.hidden = true; }, 250); i.onkeydown = e => { const c = p.children; if (e.key === 'Enter' && !p.hidden) { e.preventDefault(); c[w]?.click(); } else if (/^Arrow(Up|Down)$/.test(e.key) && !p.hidden) { e.preventDefault(); c[w]?.classList.remove('on'); w = (w + (e.key === 'ArrowDown' ? 1 : c.length - 1)) % c.length; c[w].classList.add('on'); c[w].scrollIntoView({block: 'nearest'}); } else if (e.key === 'Escape') p.hidden = true; };
  $('#et').onclick = bezp(async e => { const b = e.target.closest('button'); if (!b) return; const dod = b.dataset.p !== undefined, t = dod ? b.dataset.p : b.dataset.u; await zrob('tag', {guid: n.guid, nazwa: t, dodaj: dod}); n.tagi = dod ? [...new Set([...n.tagi, t])] : n.tagi.filter(x => x !== t); if (akt === n) { etykiety(); if (dod) $('#nowatag').focus(); } await odswiez(true); const l = lista.find(x => x.guid === n.guid); if (l) { l.tagi = n.tagi; rysuj(); } });
}
/* Notatka sama trafia do Biblii: cała do wersetu z tytułu, a jej fragmenty do wersetów w środku. Tu widać, do których. */
function przyBiblii() {
  const e = $('#wbib'), x = akt?.guid && !akt.stronaTematu && silnik.n.get(akt.guid); if (!e) return; const M = new Map(); if (x) for (const w of silnik.przyWersie(x)) if (!M.has(w.nazwa)) M.set(w.nazwa, w); const L = [...M.values()];
  e.hidden = !L.length; e.innerHTML = L.length ? '<span>W Biblii przy:</span> ' + L.slice(0, 12).map((w, i) => `<button data-i="${i}">${esc(w.nazwa)}</button>`).join('') + (L.length > 12 ? ` <span>i ${L.length - 12} innych</span>` : '') : '';
  e.onclick = bezp(async z => { const b = z.target.closest('button'); if (!b) return; await zapisz(); const w = L[b.dataset.i]; return pokazWerset({...w, zTej: 1, ...adres('bible=' + bibl(w.b, w.c, w.W[0]))}); });
}
function boczne() {
  const n = akt, l = (t, a) => a.length ? `<h2>${t}</h2>` + a.map(x => `<button data-o="${esc(x.guid)}">${esc(x.tytul || 'Bez tytułu')}<small>${esc(x.zrodlo)}</small></button>`).join('') : '';
  przyBiblii();
  const h = (n.wersety.length ? `<h2>Wersety w tej notatce</h2><div class="wer">${n.wersety.map(w => `<a href="${esc(w.app)}">${esc(w.nazwa)}</a>`).join('')}</div>` : '') + l('Notatki, które tu prowadzą', n.wskazuja || []);
  const bylo = $('#boczne details:not(.tezT)')?.open; $('#boczne').innerHTML = h || n.guid ? `<details${bylo ? ' open' : ''}><summary>Wersety i podobne notatki</summary>${h}<div id="podob"></div></details>` : '';
  const galT = n.stronaTematu && silnik.meta('tez') && [...silnik.D.temat].find(([, g]) => g === n.guid)?.[0], tz = galT && silnik.meta('tez').T[galT] ? `<details class="tezT"><summary>Pasuje też z innych tematów</summary><div></div></details>` : ''; if (tz) $('#boczne').insertAdjacentHTML('afterbegin', tz);
  if (tz) $('.tezT').ontoggle = e => { const d = e.target.querySelector('div'); if (!e.target.open || d.innerHTML) return; const L = silnik.tezT(galT); d.innerHTML = L.map((m, i) => `<button class="mw" data-tz="${i}"><span>${esc(m.tekst)}</span><small>${esc([m.temat, m.pod].filter(Boolean).join(' › '))}</small></button>`).join('') || '<p class="male">Nic więcej nie znalazłem.</p>'; d.L = L; };
  // Podobnych szukam dopiero po rozwinięciu, żeby notatka otwierała się od razu.
  const D = $('#boczne details:not(.tezT)'), szuk = () => { if (!D.open || $('#podob').innerHTML) return; const P = silnik.podobneN(n.guid); $('#podob').innerHTML = l('Podobne notatki', P) || (h ? '' : '<p class="male">Nie ma tu wersetów ani podobnych notatek.</p>'); }; if (D) { D.ontoggle = szuk; if (bylo) szuk(); }
  $('#boczne').onclick = bezp(async e => { const z = e.target.closest('[data-tz]'); if (z) { const m = z.closest('div').L[+z.dataset.tz]; slad.push({guid: n.guid, y: $('#edytor').scrollTop}); return doMysli(m.guid, m.tekst, true); } const b = e.target.closest('[data-o]'); if (b) await otworz(b.dataset.o); });
}
/* Wszystko, co można zrobić z notatką, jest pod trzema kropkami. Pod tekstem nie ma przycisków. */
function notatkaMenu() {
  const n = akt; if (!n || !n.guid) return wiecejMenu(); const w = (k, t, o = '', atr = 'a') => `<button class="wiersz" data-${atr}="${k}"><span><b>${t}</b>${o ? `<small>${esc(o)}</small>` : ''}</span><i>›</i></button>`;
  okno(`<h2>Ta notatka</h2>${w('etyk', 'Etykiety', n.tagi.map(t => t.trim()).join(', ') || 'Nie ma')}${w('gal', 'Temat', n.galaz ? n.galaz.pien + ' › ' + n.galaz.nazwa : n.galProp?.length ? 'Może: ' + n.galProp.map(x => x.nazwa).join(', ') : 'Nie wybrano')}${silnik.D.wyklady.has(n.guid) ? w('wyklad', 'Otwórz przy szkicu') : ''}${n.stronaTematu ? '' : w('mowa', 'Ułóż z tego przemówienie')}${w('skup', 'Skupienie', 'Na ekranie zostaje sam tekst')}${w('usun', 'Do kosza')}
  <details class="mwi"><summary>Więcej</summary>${w('wyglos', 'Wygłoś', '', 'nk')}${w('popraw', 'Popraw błędy i wstaw wersety')}${w('druk', 'Drukuj albo zapisz jako PDF', '', 'nk')}${w('wyslij', 'Wyślij na drugie urządzenie', '', 'nk')}${n.stronaTematu ? '' : w('temat', 'Dopisz całość do jednego tematu')}${w('pin', n.przyp ? 'Odepnij' : 'Przypnij')}${n.historia.length ? w('hist', 'Poprzednie wersje', String(n.historia.length)) : ''}</details>${filtr.widok === 'pisz' && matchMedia('(max-width:1050px)').matches ? w('app', 'Kopie i ustawienia') : ''}`, null, null, bezp(async e => { const b = e.target.closest('.wiersz'); if (!b) return; $('#okno').close(); await zapisz(); if (akt === n) await akcjaNotatki(b, n); }));
}
function etykietyOkno() {
  const e = $('#et'), o = $('#okno'); okno('<h2>Etykiety</h2><div id="et-tu"></div>'); $('#et-tu').append(e); etykiety();
  // Zdarzenie zamknięcia poprzedniego okna przychodzi już po otwarciu tego, dlatego sprawdzam, czy okno naprawdę jest zamknięte.
  const wroci = () => { if (o.open) return; o.removeEventListener('close', wroci); if (e.closest('#okno') && $('#boczne')) $('#boczne').before(e); }; o.addEventListener('close', wroci); if (!waski.matches) $('#nowatag').focus();
}
async function akcjaNotatki(b, n) {
    if (b.dataset.nk) return notatkaKlik(b.dataset.nk, n); if (b.dataset.a === 'etyk') return etykietyOkno(); if (b.dataset.a === 'skup') return skupienie(true); if (b.dataset.a === 'app') return wiecejMenu();
    const dajGal = async id => { await zrob('decyzja', {guid: n.guid, galaz: id}); const x = await api('/api/notatka?guid=' + encodeURIComponent(n.guid)); n.galaz = x.galaz; if (akt === n) boczne(); await odswiez(true); };
    if (b.dataset.g) return dajGal(b.dataset.g); if (b.dataset.a === 'gal') return wybierzGalaz(dajGal, n.galaz && (async () => { await zrob('decyzja_cofnij', {guid: n.guid, co: 'galaz'}); n.galaz = null; boczne(); await odswiez(true); }));
    if (b.dataset.a === 'popraw') { if ($('#okno').open) $('#okno').close(); return porzadkujT(true, true); }
    if (b.dataset.a === 'wyklad') { await zapisz(); return sluchaj(silnik.D.wyklady.get(n.guid).nr, n.guid); } if (b.dataset.a === 'rozdziel') return rozdziel(); if (b.dataset.a === 'mowa') { await zapisz(); const x = silnik.n.get(n.guid); if (!x.tresc.trim()) throw Error('Najpierw wklej tu szkic.'); return nowyMowa(x.tytul.trim(), x.tresc); } if (b.dataset.a === 'temat') { if (!ust.klucz) return zbieraj({guid: n.guid}); await zapisz(); if (silnik.aiPrywatna(silnik.n.get(n.guid), frazy())) return zbieraj({guid: n.guid}); return aiPraca('nowe', [{guid: n.guid, nowa: 1}]); } if (b.dataset.a === 'pin') { n.przyp = !n.przyp; await zrob('przypnij', {guid: n.guid, tak: n.przyp}); boczne(); await odswiez(true); }
    if (b.dataset.a === 'usun') { await zapisz(); await zrob('usun_wiele', {guidy: [n.guid]}); akt = null; if (filtr.widok === 'pisz') await czysta(true); else if (powrot) await naListe(); else { pusto(); await odswiez(); } dymek('Notatka jest w koszu', 1); }
    if (b.dataset.a === 'hist') okno(`<h2>Poprzednie wersje</h2>${n.historia.map((h, i) => `<div class="hist"><h3>${new Date(h.kiedy).toLocaleString('pl-PL')} – ${esc(h.powod)}</h3><pre>${esc(h.tytul + '\n' + h.tresc)}</pre><button class="link" data-h="${i}">Przywróć tę wersję</button></div>`).join('') || '<p>Ta notatka nie ma jeszcze wcześniejszych wersji.</p>'}`, null, null, bezp(async e => { const i = e.target.dataset?.h; if (i === undefined) return; $('#tytul').value = n.historia[i].tytul; $('#tresc').innerHTML = naHtml(n.historia[i].tresc); wys(); zmiana(); await zapisz(); $('#okno').close(); }));
}
function polaczZ() {
  const s = getSelection(), r = s.rangeCount && $('#tresc').contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null;
  okno('<h2>Połącz z notatką</h2><input id="pz" type="search" placeholder="Szukaj notatki" aria-label="Szukaj notatki"><div class="wyb" id="pzw"></div>', null, null, e => { const b = e.target.closest('[data-g]'); if (!b) return; $('#okno').close(); $('#tresc').focus(); if (r) { s.removeAllRanges(); s.addRange(r); } else { s.selectAllChildren($('#tresc')); s.collapseToEnd(); } document.execCommand('insertHTML', false, `<a data-note="${esc(b.dataset.g)}">${esc(b.dataset.t)}</a>&nbsp;`); zmiana(); });
  let nr = 0; $('#pz').oninput = bezp(async e => { const x = ++nr, w = await api('/api/lista?' + new URLSearchParams({q: e.target.value})); if (x === nr) $('#pzw').innerHTML = w.notatki.slice(0, 12).map(n => { const t = n.tytul || n.skrot.slice(0, 60); return `<button data-g="${esc(n.guid)}" data-t="${esc(t)}">${esc(t)} <small>${esc(n.zrodlo)}</small></button>`; }).join(''); }); $('#pz').focus();
}
const nowa = bezp(async () => { powrot = ''; document.body.classList.remove('menu'); if (!stan.gotowe) return; if (!filtr.tag) return czysta(true); await zapisz(); const w = await zrob('nowa', {tagi: [filtr.tag]}); $('#szukaj').value = ''; await odswiez(); await otworz(w.guid); $('#tytul').focus(); });
$('#nowa').onclick = $('#nowa2').onclick = nowa;
addEventListener('keydown', e => { if (e.ctrlKey && e.key === 'n') { e.preventDefault(); nowa(); } if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); szukajWszedzie(); } if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); bezp(zapisz)(); } });

/* ---- okna ---- */
function okno(h, tak, f, klik, zostaw) {
  const o = $('#okno'); o.innerHTML = GORA() + h + `<div class="rz"><button class="zw" id="o-nie">${tak ? 'Anuluj' : 'Zamknij'}</button>${tak ? `<button class="gl" id="o-tak">${tak}</button>` : ''}</div>`; o.onclick = klik || null;
  o.querySelector('.iks').onclick = e => { e.stopPropagation(); $('#o-nie').click(); }; o.style.transform = ''; $('#o-nie').onclick = () => o.close(); if (tak) $('#o-tak').onclick = bezp(async () => { await f(); if (!zostaw) o.close(); }); if (!o.open) o.showModal();
}
/* Ściąganie palcem w dół (panel boczny: w lewo) zamyka to, co się rozwinęło. */
function sciagnij(gdzie, znajdz, zamknij, bok) {
  let s = null;
  gdzie.addEventListener('touchstart', e => {
    s = null; const el = znajdz(e.target); if (!el || e.touches.length !== 1 || e.target.closest('textarea,input,select')) return;
    if (!bok) for (let w = e.target; w; w = w.parentElement) { if (w.scrollTop > 0) return; if (w === el) break; }
    s = {el, x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), d: 0, idzie: 0};
  }, {passive: true});
  gdzie.addEventListener('touchmove', e => {
    if (!s) return; const x = e.touches[0].clientX - s.x, y = e.touches[0].clientY - s.y, d = bok ? -x : y, w = bok ? y : x;
    if (!s.idzie) { if (Math.hypot(x, y) < 8) return; if (d <= 0 || Math.abs(w) > d) { s = null; return; } s.idzie = 1; s.el.style.transition = 'none'; }
    e.preventDefault(); s.d = Math.max(0, d); s.el.style.transform = bok ? `translateX(${-s.d}px)` : `translateY(${s.d}px)`;
  }, {passive: false});
  const kon = () => { if (!s) return; const {el, d, t, idzie} = s; s = null; if (!idzie) return; const juz = d > 90 || d > 30 && d / (Date.now() - t) > .5; el.style.transition = ''; el.style.transform = ''; if (juz) zamknij(el); };
  gdzie.addEventListener('touchend', kon); gdzie.addEventListener('touchcancel', () => { if (s) { s.el.style.transition = s.el.style.transform = ''; s = null; } });
}
const wpisane = () => [...document.querySelectorAll('#okno textarea')].some(x => x.value.trim());
sciagnij($('#okno'), () => wpisane() ? null : $('#okno'), () => $('#o-nie').click());
sciagnij($('#edytor'), c => c.closest('#panel'), () => panel(''));
sciagnij($('#bok'), () => document.body.classList.contains('menu') ? $('#bok') : null, () => document.body.classList.remove('menu'), 1);
$('#okno').addEventListener('click', e => { const o = $('#okno'); if (e.target !== o || wpisane()) return; const q = o.getBoundingClientRect(); if (e.clientY < q.top || e.clientY > q.bottom || e.clientX < q.left || e.clientX > q.right) $('#o-nie').click(); });
$('#zamk-bok').onclick = e => { e.stopPropagation(); document.body.classList.remove('menu'); };
$('#wyniki').addEventListener('touchmove', () => { if (document.activeElement === $('#szukaj')) $('#szukaj').blur(); }, {passive: true});
const PROGRAM = 105;  // ten sam numer co w sw.js
async function odswiezProgram() { const r = await navigator.serviceWorker.getRegistration().catch(() => null); await r?.update().catch(() => {}); for (let i = 0; i < 40 && (r?.installing || r?.waiting); i++) await new Promise(x => setTimeout(x, 250)); location.reload(); }
async function importuj(plik, o = {}) {
  if (!plik) return; await zapisz();
  // Starszy program nie zna nowych działów i pominąłby je w kopii, więc najpierw bierze nową wersję.
  if (navigator.onLine && navigator.serviceWorker?.controller) { const t = await fetch('sw.js?' + Date.now(), {cache: 'no-store', signal: AbortSignal.timeout(4000)}).then(r => r.ok ? r.text() : '').catch(() => ''), w = +/notatnik-(\d+)/.exec(t)?.[1]; if (w > PROGRAM) { navigator.serviceWorker.getRegistration().then(r => r?.update()).catch(() => {}); return okno('<h2>Jest nowa wersja programu</h2><p>Odśwież ją, a potem wybierz kopię jeszcze raz. Wtedy wczyta się wszystko, co w niej jest.</p>', 'Odśwież', () => odswiezProgram()); } }
  dymek('Wczytuję…'); await new Promise(r => setTimeout(r, 60));
  try {
    if (plik && await wczytajPrzemowienie(plik)) return;
    const w = await silnik.importuj(new Uint8Array(await plik.arrayBuffer()), o); if ($('#okno').open) $('#okno').close(); akt = null; mowa = null; haslo = null; dzialO = ''; filtr = {widok: 'wszystkie'}; await odswiez(); await drzewoEkran(); navigator.storage?.persist?.().catch(() => {});
    if (w.biblia) return dymek('Biblia jest wczytana');
    if (w.sklej?.length) { await sklej(w.sklej); await odswiez(); }
    if (w.nowe?.length > 300) { okno(`<h2>${notatek(w.nowe.length)} nowych lub zmienionych</h2><p>To dużo jak na jeden raz. Mogę rozłożyć je po tematach albo zostawić do przeglądu.${ust.klucz ? ' Szacowany koszt: około ' + dol(szacunek(silnik.aiZnaki(w.nowe.map(x => x.guid)), w.nowe.length)) + '.' : ''}</p>`, 'Rozłóż po tematach', () => rozloz(w.nowe)); $('#o-nie').textContent = 'Zostaw'; return; }
    if (w.nowe?.length) return await rozloz(w.nowe);
    grzejZnaczenia();
    dymek((w.zNotatnika ? 'Połączono z drugą kopią. ' : 'Wczytano. ') + (w.zBib ? 'Biblia jest wczytana. ' : '') + 'Masz ' + notatek(w.notatek) + (w.konflikty ? `. Zmienione w obu miejscach: ${w.konflikty}, starsze wersje są w historii notatek` : ''), stan.cofnij);
  } catch (e) {
    if (e.kod === 'STARSZA') return okno('<h2>Ta kopia jest starsza</h2><p>Masz już wczytaną nowszą kopię z JW Library. Wczytanie starszej może cofnąć notatki do dawnego stanu.</p>', 'Wczytaj mimo to', () => importuj(plik, {...o, wymus: 1}), null, 1);
    if (e.kod === 'BRAK') return okno(`<h2>Brakuje ${e.ile} ${e.ile === 1 ? 'notatki' : 'notatek'}</h2><p>Masz je w Notatniku, a w tej kopii ich nie ma. Zachowaj je, jeśli kopia jest z innego urządzenia. Usuń, jeśli w JW Library też już ich nie ma.</p><button class="link" id="b-usun">Usuń je też z Notatnika</button>`, 'Zachowaj je', () => importuj(plik, {...o, brak: 'zachowaj'}), x => { if (x.target.id === 'b-usun') importuj(plik, {...o, brak: 'usun'}); }, 1);
    dymek(e.message);
  }
}
/* iOS otwiera arkusz udostępniania tylko od razu po dotknięciu, dlatego plik powstaje najpierw, a wysyła go drugi przycisk. */
function oddajPlik(el, tekst, zrobPlik, po) {
  const b = document.createElement('button'); b.className = 'gl'; b.textContent = tekst; el.replaceChildren(b);
  b.onclick = bezp(async () => {
    b.disabled = true; b.textContent = 'Przygotowuję…'; await zapisz(); await new Promise(r => setTimeout(r, 60));
    try {
      const p = await zrobPlik(), f = new File([p.dane], p.nazwa, {type: p.nazwa.endsWith('.zip') ? 'application/zip' : p.nazwa.endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream'}); b.disabled = false; b.textContent = 'Udostępnij plik'; el.insertAdjacentHTML('beforeend', `<p class="male">${esc(p.nazwa)}, ${p.dane.length < 1e6 ? Math.ceil(p.dane.length / 1024) + ' KB' : (p.dane.length / 1048576).toFixed(1).replace('.', ',') + ' MB'}</p>`);
      b.onclick = bezp(async () => {
        if (navigator.canShare?.({files: [f]})) { try { await navigator.share({files: [f]}); } catch (e) { if (e.name === 'AbortError') return; throw Error('Nie udało się udostępnić pliku: ' + e.message); } }
        else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = p.nazwa; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
        await po?.();
      });
    } catch (e) { b.disabled = false; b.textContent = tekst; throw e; }
  });
}
/* Myśli do przemówień biorą się ze stron tematów. Gdy są notatki, a stron nie ma, sama lista byłaby pusta bez wyjaśnienia. */
const bezTematow = () => silnik.n.size && ![...silnik.D.temat.values()].some(g => silnik.n.has(g)) ? '<div class="brakT"><b>Brakuje tu Twoich tematów</b><p>Notatki są, ale bez ułożonych tematów nie mam skąd wziąć myśli. Wczytaj jeszcze raz swoją kopię Notatnika (plik z końcówką .notatnik.zip). Nic, co tu piszesz, nie zniknie.</p><button class="gl" data-wk="1">Wczytaj kopię</button></div>' : '';
const kopieOkno = bezp(async () => {
  document.body.classList.remove('menu'); await zapisz(); if (!stan.gotowe) return pusto(); await odswiez(true);
  okno(`<h2>Kopie</h2>${await trwaleH()}
  <h3>Wczytaj kopię</h3><p>Wybierz kopię z JW Library albo kopię Notatnika. Nowe notatki same trafią do tematów${ust.klucz ? ' (robi to Claude)' : ''}, a Twoje porządki zostaną. Ostatnio wczytana: ${data(stan.kopia)}.</p><input type="file" id="plik2" aria-label="Plik kopii">
  <h3>Zapisz kopię Notatnika</h3><p>To jedyne miejsce z całością Twoich notatek. Kopia zawiera też kolory, przypięcia, działy i historię. Zapisz ją w Plikach co jakiś czas, bo usunięcie Notatnika z ekranu kasuje notatki. Na drugim urządzeniu wczytaj ją u góry tego okna, a zmiany się połączą. ${stan.wlasna ? 'Ostatnia: ' + data(stan.wlasna) + '.' : 'Nie masz jeszcze żadnej.'}</p><div id="e-wl"></div>
  ${await folderHtml()}
  <h3>Przegląd notatek</h3><p>Przydaje się, gdy z JW Library przyjdzie dużo nowych notatek.</p><button class="zw" id="do-prz">Otwórz przegląd</button>
  <h3>Zacznij od nowa</h3><p>Kasuje wszystkie notatki z Notatnika na tym urządzeniu. JW Library zostaje bez zmian.</p><button class="zw kosz" id="czysc-n">Wyczyść Notatnik</button>`);
  $('#okno').onclick = bezp(async e => { const x = e.target.closest('[data-fo]')?.dataset.fo; if (x) await folderKlik(x); }); $('#czysc-n').onclick = wyczyscNotatnik; $('#do-prz').onclick = bezp(async () => { $('#okno').close(); await EKRANY.przeglad(); });
  $('#plik2').onchange = e => importuj(e.target.files[0]);
  oddajPlik($('#e-wl'), 'Przygotuj kopię Notatnika', () => silnik.kopiaNotatnika(), async () => { await zrob('wlasna'); await odswiez(true); });
});

function wyczyscNotatnik() {
  okno(`<h2>Wyczyścić Notatnik?</h2><p>Zniknie ${notatek(stan.licz.wszystkie + stan.licz.puste + (stan.stare.schowane ? stan.stare.ile : 0))} z tego urządzenia, razem z tym, co tu dopisałeś. <b>Tego nie da się cofnąć.</b></p><p>Najpierw sprawdź, czy masz w Plikach kopię, którą chcesz potem wczytać. Wygląd i klucz do Claude zostaną, a łączenie z innymi urządzeniami się wyłączy.</p>`, 'Wyczyść', async () => {
    await zapisz(); akt = null; await silnik.mag.wyczysc(); zapiszL(null); history.replaceState(null, ''); location.reload();
  });
}
/* ---- stare notatki ---- */
const stareOkno = bezp(async () => {
  document.body.classList.remove('menu'); if (!stan.gotowe) return pusto(); await zapisz(); await odswiez(true); const s = stan.stare, w = n => n.toLocaleString('pl-PL');
  if (!s.ile) return okno('<h2>Stare notatki</h2><p>Nie masz już starych notatek. Zostały strony tematów i to, co dopisujesz.</p>');
  okno(`<h2>Stare notatki</h2><p>To ${notatek(s.ile)} z JW Library, które nie są stroną tematu ani przypięte. Notatki nowsze niż ostatnia wczytana kopia zawsze zostają na wierzchu.</p>
  <button class="gl szer" data-st="${s.schowane ? 'pokaz' : 'schowaj'}">${s.schowane ? 'Pokaż stare notatki' : 'Schowaj stare notatki'}</button><p class="male">${s.schowane ? 'Teraz są schowane. Nadal znajdziesz je przy wersetach, w etykietach i przez „Szukaj też w starych”.' : 'Znikną z list i tematów, a niczego nie stracisz. W każdej chwili możesz je pokazać.'}</p>
  ${s.doKosza ? `<h3>Usuń je z Notatnika</h3><p>Do kosza trafi ${w(s.doKosza)}. ${s.ile - s.doKosza ? `Zostanie ${w(s.ile - s.doKosza)} długich notatek, do których prowadzą odnośniki ze stron tematów. ` : ''}Z kosza można je przywrócić.</p><p class="uw">Jeśli potem przygotujesz plik dla JW Library i go tam przywrócisz, te notatki znikną też z JW Library.</p><button class="zw kosz szer" data-st="kosz">Przenieś do kosza</button>` : ''}`, null, null, bezp(async e => {
    const co = e.target.closest('[data-st]')?.dataset.st; if (!co) return;
    if (co === 'kosz') return okno(`<h2>Przenieść ${notatek(s.doKosza)} do kosza?</h2><p>Zrób wcześniej kopię Notatnika: trzy kropki, potem Kopie. Możesz to też od razu cofnąć.</p>`, 'Przenieś do kosza', async () => { dymek('Przenoszę…'); await new Promise(r => setTimeout(r, 60)); const x = await zrob('stare', {co}); await poStarych(); dymek('W koszu: ' + notatek(x.ile), 1); });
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

/* ---- drzewo myśli ---- */
let powrot = '', sesja = null;
const EKRANY = {obsluga: () => obslugaEkran(), wizyta: () => wizytaEkran(), pasterskie: () => pasterskieEkran(), pisz: () => czysta(), porzadki: () => porzadki(), drzewo: () => drzewoEkran(), temat: () => tematEkran(), przeglad: () => sesja ? karta() : przeglad(), nowe: () => noweEkran(), praca: () => pracaEkran(), ai: () => aiEkran(), biblia: () => bibliaEkran(), haslo: () => hasloEkran(), mowa: () => mowaEkran(), wyklady: () => wykladyEkran(), studium: () => studiumEkran(), artykuly: () => artykulyEkran(), artykul: () => artykulEkran(), listaP: () => listaPEkran(), zmiany: () => zmianyEkran(), starsi: () => starsiEkran(), zbiorki: () => zbiorkiEkran(), wydarzenia: () => wydarzeniaEkran(), skarbiec: () => skarbiecEkran(), potrzeby: () => potrzebyEkran(), sprawy: () => sprawyEkran(), os: () => osEkran(), pytania: () => pytaniaEkran()};
/* Każdy powrót („‹ …”) na górze ekranu to duży przycisk, który zostaje widoczny także po przewinięciu. */
new MutationObserver(() => { for (const b of document.querySelectorAll('#edytor>.por>button.link,#edytor>.por>button.lk')) if (b.textContent.startsWith('‹')) b.classList.add('powr'); }).observe($('#edytor'), {childList: true});
/* Tytuł części pisany samymi wielkimi literami jest na przycisku zwykły i bez czasu, żeby dało się go przeczytać. */
const krotkiN = t => { const x = t.replace(/\s*\(\d+\s*min\.?\)\s*$/i, '').trim() || t, L = x.replace(/[^\p{L}]/gu, ''); return L.length > 5 && L === L.toUpperCase() ? x[0] + x.slice(1).toLowerCase().replace(/(?<!\p{L})(jehow|jezus|bibli|chrystus|bo[gż]|betel)/gu, m => m[0].toUpperCase() + m.slice(1)) : x; };
async function ekran(nazwa, html) {
  osStop(); szeroko(false);  await zapisz(); akt = null; powrot = ''; filtr = {widok: nazwa}; bok(); document.body.classList.remove('menu', 'skup'); document.body.classList.add('nota', 'ekran');
  $('#edytor').innerHTML = html; $('#edytor').scrollTop = 0;
  if (['drzewo', 'wyklady', 'biblia', 'zmiany', 'potrzeby', 'sprawy', 'starsi', 'zbiorki', 'obsluga'].includes(nazwa)) $('#edytor .por>h1:first-child')?.insertAdjacentHTML('afterend', KROPKI('kr'));
}
const doGalezi = async (id, nazwa) => { szeroko(false); filtr = {gal: id, nazwa}; $('#szukaj').value = ''; pusto(); bok(); await wczytaj(); };
let drzewoY = 0, dzialO = '';
/* Życiorysy: przy każdej osobie można zaznaczyć, że jest przeczytana, i dodać ją do ulubionych. Znaki idą na inne urządzenia razem z notatkami. */
const SERCE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 14.8 4 9.2A4.2 4.2 0 0 1 12 7.3 4.2 4.2 0 0 1 20 9.2C20 14.8 12 20 12 20z"/></svg>', PTASZEK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="m8 12.3 2.8 2.7L16 9.5"/></svg>';
let zycF = '';
const znakB = (k, id, napis) => { const on = silnik.znak(k, id), n = k === 'ulub' ? 'Ulubione' : 'Przeczytane'; return `<button class="znak ${k}${on ? ' on' : ''}" data-znak="${k}" data-zid="${id}" aria-pressed="${on}" aria-label="${n}">${k === 'ulub' ? SERCE : PTASZEK}${napis ? `<span>${n}</span>` : ''}</button>`; };
const zycH = G => {
  const cz = G.filter(g => silnik.znak('czyt', g.id)).length, L = G.filter(g => zycF === 'ulub' ? silnik.znak('ulub', g.id) : zycF === 'nowe' ? !silnik.znak('czyt', g.id) : true);
  return `<div class="segT" role="group" aria-label="Które życiorysy">${[['', 'Wszystkie', G.length], ['nowe', 'Nieczytane', G.length - cz], ['ulub', 'Ulubione', G.filter(g => silnik.znak('ulub', g.id)).length]].map(([k, n, i]) => `<button data-zf="${k}" class="${zycF === k ? 'on' : ''}" aria-pressed="${zycF === k}">${n}<small>${i}</small></button>`).join('')}</div>`
    + (L.map(g => `<div class="zycW${silnik.znak('czyt', g.id) ? ' czyt' : ''}"><button class="wiersz" data-gal="${g.id}"><span><b>${esc(g.nazwa)}</b></span></button>${znakB('czyt', g.id)}${znakB('ulub', g.id)}</div>`).join('') || `<p class="male">${zycF === 'ulub' ? 'Dotknij serduszka przy osobie, a pojawi się tutaj.' : 'Wszystkie życiorysy są już przeczytane.'}</p>`);
};
const znakiH = id => `<div class="znaki">${znakB('czyt', id, 1)}${znakB('ulub', id, 1)}</div>`;
document.addEventListener('click', bezp(async e => {
  const b = e.target.closest?.('[data-znak]'); if (!b) return; const {znak: k, zid: id} = b.dataset, tak = !silnik.znak(k, id); await zrob('znak', {k, id, tak});
  for (const x of document.querySelectorAll(`[data-znak="${k}"][data-zid="${id}"]`)) { x.classList.toggle('on', tak); x.setAttribute('aria-pressed', tak); }
  if (b.closest('.drz')) { const y = $('#edytor').scrollTop; await drzewoEkran(); $('#edytor').scrollTop = y; }
}));
const galazW = g => { const n = g.spis.filter(s => s[0] === 3).length; return `<button class="wiersz" data-gal="${g.id}"><span><b>${esc(g.nazwa)}</b><small>${[ostTemat === g.id && 'ostatnio otwarty', g.strona ? n ? podtematow(n) : 'strona gotowa' : 'bez strony', notatek(g.pewne + g.prop)].filter(Boolean).join(', ')}</small></span><i>›</i></button>`; };
/* Drzewo w trzech odsłonach: myśli, przykłady i doświadczenia. Przykłady i doświadczenia można też przeglądać wszystkie naraz. */
const RODZ_T = {m: ['Myśli', 'myśl', 'myśli', 'myśli'], p: ['Przykłady', 'przykład', 'przykłady', 'przykładów'], d: ['Doświadczenia', 'doświadczenie', 'doświadczenia', 'doświadczeń']};
let rodzT = 'm', zbT = null; const ileT = (k, n) => odm(n, ...RODZ_T[k].slice(1));
const segT = (ile, ex = '') => `<div class="segT${ex ? ' cztery' : ''}" role="group" aria-label="Co pokazać">${Object.entries(RODZ_T).map(([k, r]) => `<button data-ro="${k}" aria-pressed="${rodzT === k}" class="${rodzT === k ? 'on' : ''}">${r[0]}${ile ? `<small>${ile[k].toLocaleString('pl-PL')}</small>` : ''}</button>`).join('')}${ex}</div>`;
/* Myśl do czytania: początek wyróżniony, źródło osobno pod spodem, szukane słowa zaznaczone. Treść zostaje ta sama. */
function myslH(x, q) {
  let t = x.replace(/(\s*↗)+\s*$/, ''), zr = ''; const m = t.match(/^(.{12,}?)\s*\(((?:Strażnica|Przebudźcie|mój zapis|jw\.org|Broadcasting|Zgromadzenie|Kongres|Wnikliwe|film|wykład|książka|broszura)[^]*)\)$/i); if (m) { t = m[1]; zr = m[2]; }
  const z = t.match(/^(.{12,110}?[.!?:][”)]?)\s+(?=[\p{Lu}„(])/u), zly = z && /(?:^|[\s(])(?:\p{L}{1,4}|\d+)\.$/u.test(z[1]), d = y => q.length ? podsw(y, q) : esc(y), g = z && !zly && t.length > z[1].length + 25 ? z[1] : '';
  return `<span>${g ? `<b>${d(g)}</b>${d(t.slice(g.length))}` : d(t)}</span>${zr ? `<small>${d(zr)}</small>` : ''}`;
}
async function tematEkran(nowe) {
  if (nowe) zbT = {q: '', b: '', ile: 60, y: 0, ...nowe}; const z = zbT, g = z && z.gal && temat(z.gal); if (!g) return drzewoEkran(); pamietajTemat(g.id);
  const W0 = silnik.linieT(z.gal).L, S = zeSkarbem(z.gal, W0), W = S.flatMap(s => s[1]), ileA = new Set(W.flatMap(l => [...l.x.matchAll(ZRODLO)].map(idArt))).size; let AW = [], L = [], artT = null;  // same artykuły zbieram dopiero po dotknięciu kafelka
  await ekran('temat', `<div class="por tmt"><button class="link" data-c="wroc">‹ ${z.skad === 'wyd' ? 'Wydarzenie' : esc(dzialO ? g.pien.nazwa : 'Tematy')}</button><h1>${esc(g.nazwa)}</h1>
    ${OSIE.some(([k]) => k === z.gal) ? '<button class="gl szer" data-c="os">Pokaż oś czasu</button>' : ''}<div class="tmo">${wydT(z.gal).length ? `<button class="zw" data-c="wyd" aria-label="Prawdziwe wydarzenia do tego tematu: ${wydT(z.gal).length}">Wydarzenia <i>${wydT(z.gal).length}</i></button>` : ''}${skT(z.gal).length ? `<button class="zw" data-c="skarb" aria-label="Skarbiec do tego tematu: ciekawostki, humor, porównania i przysłowia, ${skT(z.gal).length}">Skarbiec <i>${skT(z.gal).length}</i></button>` : ''}</div><div class="srt" role="group" aria-label="Śródtytuły"></div><input id="tm-q" type="search" placeholder="Szukaj tutaj" aria-label="Szukaj tutaj" autocorrect="off" value="${esc(z.q)}"><details class="tspis" hidden><summary>Spis treści</summary><nav aria-label="Spis treści"></nav></details><div id="tm-l"></div><button class="zw szer" data-c="strona">Otwórz całą stronę tematu</button></div>`);
  $('.tspis').open = matchMedia('(min-width:1250px)').matches;
  const rys = () => {
    $('.tspis').hidden = true; $('.tmt .srt').innerHTML = [['', 'Wszystko', W.length], ...S.map(([n, x]) => [n, n, x.length]), ...(ileA ? [['art', 'Artykuły', ileA]] : [])].map(([k, n, ile]) => `<button data-b="${esc(k)}" class="${z.b === k ? 'on' : ['', 'Perły', 'Co mówi Biblia', 'Przykłady'].includes(k) ? '' : 'dal'}" aria-pressed="${z.b === k}">${esc(n)}<i>${ile.toLocaleString('pl-PL')}</i></button>`).join('') + (S.length > 4 ? '<button class="wd" data-wd="1">Więcej działów</button>' : '');
    const q = norm(z.q).split(/\s+/).filter(Boolean).map(s => /^[a-z]+$/.test(s) ? s.length > 9 ? s.slice(0, -4) : s.length > 6 ? s.slice(0, -2) : s.length > 4 ? s.slice(0, -1) : s : s), wszH = z.q ? '<button class="zw szer" data-c="wsz">Szukaj tego we wszystkich tematach i notatkach</button>' : '', wiec = n => n > z.ile ? `<button class="zw szer" data-c="wiec">Pokaż więcej (${(n - z.ile).toLocaleString('pl-PL')})</button>` : '';
    if (z.b === 'art') { artT ||= artykuly().L.filter(a => ['m', 'p', 'd'].some(k => a.R[k].some(x => x.w.some(l => l.g === z.gal)))); AW = artT.filter(a => q.every(s => a.n.includes(s))); $('#tm-l').innerHTML = AW.length ? `<div class="kaf dzi">${AW.slice(0, z.ile).map(kafelA).join('')}</div>${wiec(AW.length)}` : '<p class="male">Nie ma tu takiego artykułu.</p>'; return; }
    L = S.filter(([n]) => !z.b || n === z.b).flatMap(([n, x]) => x.filter(l => q.every(s => l.n.includes(s))).map(l => [l.dz || n, l]));
    let gl = '', pg = ''; $('#tm-l').innerHTML = L.length ? L.slice(0, z.ile).map(([a, l], i) => { let h = ''; if (a !== gl) { h += `<h2 data-h="${i}">${esc(a)}</h2>`; gl = a; pg = ''; } if (l.pod !== pg) { if (l.pod && l.pod !== a) h += `<h3 data-h="${i}">${esc(l.pod)}</h3>`; pg = l.pod; } return h + `<button class="mw" data-i="${i}">${l.sk || l.wy ? skarbH(l, q) : myslH(l.x, q)}</button>`; }).join('') + wiec(L.length) + wszH : '<p class="male">Nic tu nie pasuje do tego słowa.</p>' + wszH;
    const SP = L.flatMap(([a, l], i) => { const p = L[i - 1]; return [...(p?.[0] !== a ? [[2, a, i]] : []), ...(l.pod && l.pod !== a && (p?.[0] !== a || p[1].pod !== l.pod) ? [[3, l.pod, i]] : [])]; }); if (SP.length > 2) { $('.tspis').hidden = false; $('.tspis nav').innerHTML = SP.map(([p, n, i]) => `<button class="p${p}" data-sp="${i}" data-p="${p}">${esc(n)}</button>`).join(''); }
  }; rys(); $('#edytor').scrollTop = z.y;
  $('#tm-q').oninput = e => { z.q = e.target.value.trim(); z.ile = 60; rys(); };
  $('.tmt').onclick = bezp(async e => {
    const b = e.target.closest('button'); if (!b) return; const x = b.dataset, wroc = () => { powrot = 'temat'; $('#wroc').textContent = '‹ Wróć'; $('#wroc').classList.add('zawsze'); };
    if (x.wd) { $('.tmt .srt').classList.add('cale'); return $('.tmt .srt .dal')?.focus(); } if (x.b !== undefined) { z.b = x.b; z.ile = 60; return rys(); } if (x.c === 'wiec') { z.ile += 100; return rys(); } if (x.c === 'wsz') return szukajWszedzie(z.q);
    if (x.sp) { if (+x.sp >= z.ile) { z.ile = +x.sp + 60; rys(); } if (!matchMedia('(min-width:1250px)').matches) $('.tspis').open = false; $(`#tm-l h${x.p}[data-h="${x.sp}"]`)?.scrollIntoView({block: 'start'}); return; }
    if (x.a !== undefined) { z.y = $('#edytor').scrollTop; artA = AW[+x.a]; artA.y = 0; artA.b = ''; artZ.skad = 'temat'; return artykulEkran(); }
    if (x.c === 'wroc') { if (z.skad === 'wyd') return wydarzeniaEkran(); if (z.skad === 'skarb') return skarbiecEkran(); await drzewoEkran(); if (!dzialO) $('#edytor').scrollTop = drzewoY; return; } z.y = $('#edytor').scrollTop; if (x.c === 'wyd') { z.skad = ''; return wydarzeniaEkran({gal: z.gal, skad: 'temat'}); } if (x.c === 'skarb') { z.skad = ''; return skarbiecEkran({gal: z.gal, skad: 'temat'}); } if (x.c === 'os') return osEkran(z.gal); if (x.c === 'strona') { await doTematu(z.gal); return wroc(); }
    if (x.i !== undefined) { const l = L[+x.i][1]; if (l.sk) return skarbiecEkran({gal: z.gal, id: l.sk, skad: 'temat', prosto: 1}); if (l.wy) return wydarzeniaEkran({gal: z.gal, id: l.wy, skad: 'temat', prosto: 1}); await otworz(l.st); wroc(); const c = znajdzWiersz(l.x); if (c) { c.scrollIntoView({block: 'center'}); c.animate?.([{background: '#ffd46b88'}, {background: 'transparent'}], 2600); } }
  });
}
/* Skarbiec i prawdziwe wydarzenia stoją w temacie, w działach, do których pasują, żeby wszystko o temacie było w jednym miejscu. */
const DO_DZIALU = {Ciekawostka: ['Przykłady', 'Ciekawostki'], 'Słowo': ['Definicja', 'Słowa greckie i hebrajskie'], 'Porównanie': ['Przykłady', 'Porównania'], Humor: ['Poczucie humoru', 'Do przemówienia'], 'Przysłowie': ['Przysłowia i powiedzenia', 'Z wnioskiem'], Historia: ['Historie obrazowe', 'Prawdziwe historie'], Opowiastka: ['Historie obrazowe', 'Opowiastki'], Figura: ['Do przemówienia', 'Figury mowy'], 'Wstęp': ['Do przemówienia', 'Wstępy i zakończenia'], 'Dla dzieci': ['Do przemówienia', 'Dla dzieci i młodych']};
function zeSkarbem(gal, W) {
  const M = new Map([...SEKCJE, 'Do przemówienia'].map(n => [n, []])), sa = new Set(W.map(l => l.n)), cale = [...sa].join('\n'); for (const [n, x] of poSekcjach(W, l => l.sek)) M.get(n).push(...x);
  const daj = (x, r, u, id) => { const [n, pod] = DO_DZIALU[r] || ['Do przemówienia', ''], o = x.o.join(' '), p = norm(x.t); if (r === 'Słowo' ? cale.includes(p) : x.o.some(y => sa.has(norm(y)))) return; M.get(n).push({...id, x: '', t: x.t, o, u, kiedy: x.kiedy || '', sek: n, pod, n: norm([x.t, o, u, x.kiedy || ''].join(' '))}); };
  for (const x of wydT(gal)) daj(x, 'Historia', x.u.find(([g]) => g === gal)[1], {wy: x.id}); for (const x of skT(gal)) daj(x, x.r, x.u.find(([G]) => G.includes(gal))[1] || '', {sk: x.id});
  for (const [, L] of M) { const K = [...new Set(L.map(l => (l.dz || '') + '|' + l.pod))]; L.sort((a, b) => K.indexOf((a.dz || '') + '|' + a.pod) - K.indexOf((b.dz || '') + '|' + b.pod)); }
  return [...M].filter(([, L]) => L.length);
}
const skarbH = (l, q) => { const d = y => q.length ? podsw(y, q) : esc(y), o = l.o.length > 260 ? l.o.slice(0, 256).replace(/\s+\S*$/, '') + '…' : l.o; return `<span><b>${d(l.t)}</b> ${d(o)}${l.u && l.u !== l.o ? `<br><br>${d(l.u)}` : ''}</span><small>${esc([l.kiedy, l.wy || l.o.length > 260 ? 'dotknij, żeby przeczytać całość' : 'dotknij, żeby zobaczyć źródło i wersety'].filter(Boolean).join(' · '))}</small>`; };
/* Wpisy pogrupowane według śródtytułów, zawsze w tej samej kolejności. */
const poSekcjach = (W, sek) => SEKCJE.map(n => [n, W.filter(x => (SEKCJE.includes(sek(x)) ? sek(x) : 'Inne myśli') === n)]).filter(([, x]) => x.length);
/* Artykuły jako kafelki: myśli, przykłady i doświadczenia zebrane według źródła zapisanego przy każdej z nich. */
const ZRODLO = /\((Strażnica|Przebudźcie się!)[ ,]+([^„()]{0,45}?)[, ]*„(.+?)”(?=(?:, (?:ak|s)\.[^)]*)?\))(?:, (?:ak|s)\.([^)]*))?\)/g;
const MIES = [/stycz/, /lut/, /mar[zc]/, /kwie/, /\bmaj/, /czerw/, /lip/, /sierp/, /wrze/, /dziern/, /listop/, /grud/];
const datArt = m => { const dz = m[2].trim(); return {dz, rok: +(dz.match(/(19|20)\d\d/) || [0])[0], mc: MIES.findIndex(r => r.test(dz.toLowerCase()))}; }, idArt = m => { const d = datArt(m); return [m[1], d.rok, d.mc, norm(m[3])].join('|'); };
let artC = null, artZ = {q: '', rok: '', ile: 60, y: 0}, artA = null;
function artykuly() {
  const Z = silnik.zbiorR(); if (artC?.W === Z.W) return artC; const A = new Map();
  for (const k of ['m', 'p', 'd']) for (const x of Z[k]) {
    const Zr = [...x.t.matchAll(ZRODLO)]; if (!Zr.length) continue; const txt = x.t.replace(ZRODLO, '').replace(/(\s*↗)+/g, '').trim(), kl = norm(txt);
    for (const m of Zr) {
      const {dz, rok, mc} = datArt(m), id = idArt(m);
      let a = A.get(id); if (!a) A.set(id, a = {tyt: m[3], pub: m[1], dz, rok, mc, R: {m: new Map(), p: new Map(), d: new Map()}});
      const j = a.R[k].get(kl); if (j) j.w.push(...x.w.filter(l => !j.w.some(y => y.g === l.g))); else a.R[k].set(kl, {t: txt, ak: parseInt(m[4]) || 999, w: [...x.w]});
    }
  }
  const L = [...A.values()].sort((a, b) => b.rok - a.rok || b.mc - a.mc || a.tyt.localeCompare(b.tyt, 'pl'));
  for (const a of L) { for (const k in a.R) a.R[k] = [...a.R[k].values()].sort((x, y) => x.ak - y.ak); a.ile = a.R.m.length + a.R.p.length + a.R.d.length; a.n = norm([a.tyt, a.pub, a.dz, ...['m', 'p', 'd'].flatMap(k => a.R[k].map(x => x.t))].join(' ')); a.nt = norm([a.tyt, a.pub, a.dz].join(' ')); }
  return artC = {W: Z.W, L};
}
const kafelA = (a, i) => `<button data-a="${i}"><b>${esc(a.tyt)}</b><small>${esc([a.pub === 'Strażnica' ? '' : a.pub, a.dz].filter(Boolean).join(' '))} · ${a.ile}</small></button>`;
async function artykulyEkran() {
  const {L} = artykuly(), z = artZ, lata = [...new Set(L.map(a => a.rok))];
  await ekran('artykuly', `<div class="por art"><button class="link" data-c="wroc">‹ Tematy</button><h1>Artykuły</h1>
    <input id="ar-q" type="search" placeholder="Tytuł albo słowo z artykułu" aria-label="Znajdź artykuł" autocorrect="off" value="${esc(z.q)}">
    <select id="ar-r" aria-label="Rocznik"><option value="">Wszystkie roczniki</option>${lata.map(r => `<option value="${r}" ${z.rok === String(r) ? 'selected' : ''}>${r || 'Bez daty'}</option>`).join('')}</select><div id="ar-l"></div></div>`);
  let W = []; const rys = () => {
    const q = norm(z.q).split(/\s+/).filter(Boolean), R = L.filter(a => !z.rok || String(a.rok) === z.rok), wT = R.filter(a => q.every(s => a.nt.includes(s)));
    W = q.length ? [...wT, ...R.filter(a => !wT.includes(a) && q.every(s => a.n.includes(s)))] : R;
    let rok, h = '<p class="male">' + odm(W.length, 'artykuł', 'artykuły', 'artykułów') + '</p>';
    W.slice(0, z.ile).forEach((a, i) => { if (!q.length && a.rok !== rok) { h += `${rok === undefined ? '' : '</div>'}<h2>${a.rok || 'Bez daty'}</h2><div class="kaf dzi">`; rok = a.rok; } else if (q.length && !i) h += '<div class="kaf dzi">'; h += kafelA(a, i); });
    $('#ar-l').innerHTML = h + (W.length ? '</div>' : '') + (W.length > z.ile ? `<button class="zw szer" data-c="wiec">Pokaż więcej (${W.length - z.ile})</button>` : '');
  }; rys(); $('#edytor').scrollTop = z.y;
  $('#ar-q').oninput = e => { z.q = e.target.value.trim(); z.ile = 60; rys(); }; $('#ar-r').onchange = e => { z.rok = e.target.value; z.ile = 60; rys(); };
  $('.art').onclick = bezp(async e => {
    const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
    if (x.c === 'wiec') { z.ile += 120; return rys(); } if (x.c === 'wroc') { await drzewoEkran(); if (!dzialO) $('#edytor').scrollTop = drzewoY; return; }
    if (x.a !== undefined) { z.y = $('#edytor').scrollTop; artA = W[+x.a]; artA.y = 0; artA.b = ''; z.skad = ''; return artykulEkran(); }
  });
}
/* Wszystkie przysłowia albo wszystkie historie w jednym miejscu, każda raz, z tematami, do których pasuje. */
const LISTY_P = {p: ['Przysłowia i powiedzenia', 'przysłowie', 'przysłowia', 'przysłów'], h: ['Historie obrazowe', 'historia', 'historie', 'historii']};
let lisZ = {k: 'p', q: '', y: 0};
const lisSa = k => silnik.spisSlow().W.some(l => l.sek === LISTY_P[k][0]);
async function listaPEkran(k) {
  if (k) lisZ = {k, q: '', y: 0}; const z = lisZ, [n, ...il] = LISTY_P[z.k], M = new Map(), pl = new Intl.Collator('pl');
  for (const l of silnik.spisSlow().W) if (l.sek === n) { const x = M.get(l.n), g = temat(l.g)?.nazwa || ''; if (x) x.g.push(g); else M.set(l.n, {l, t: l.x.replace(/(\s*↗)+\s*$/, ''), g: [g]}); }
  const A = [...M.values()].map(x => { const m = /^(.*) \(([^()]*)\)$/s.exec(x.t), s = m ? m[1] : x.t, i = z.k === 'h' ? s.search(/[.!?] /) : -1; return {...x, naz: i > 0 ? s.slice(0, i + (s[i] === '.' ? 0 : 1)) : '', s: i > 0 ? s.slice(i + 2) : s, zr: m ? m[2] : '', n: norm(x.t + ' ' + x.g.join(' '))}; }).sort((a, b) => pl.compare(a.t.replace(/^„/, ''), b.t.replace(/^„/, '')));
  await ekran('listaP', `<div class="por lisp"><button class="link" data-c="wroc">‹ Tematy</button><h1>${n}</h1><input id="li-q" type="search" placeholder="Słowo albo temat" aria-label="Szukaj na liście" autocorrect="off" value="${esc(z.q)}"><div id="li-l"></div></div>`);
  let W = []; const rys = () => { const q = norm(z.q).split(/\s+/).filter(Boolean).map(w => w.length > 5 ? w.slice(0, -2) : w); W = A.filter(x => q.every(w => x.n.includes(w))); $('#li-l').innerHTML = `<p class="male" role="status">${odm(W.length, ...il)}</p>` + W.map((x, i) => `<button class="mw" data-i="${i}"><span>${x.naz ? `<b>${esc(x.naz)}</b><br>` : ''}${esc(x.s)}</span><small>${esc([x.g.join(', '), x.zr].filter(Boolean).join(' · '))}</small></button>`).join(''); }; rys(); $('#edytor').scrollTop = z.y;
  $('#li-q').oninput = e => { z.q = e.target.value.trim(); rys(); };
  $('.lisp').onclick = bezp(async e => { const x = e.target.closest('button')?.dataset; if (!x) return; if (x.c === 'wroc') { await drzewoEkran(); if (!dzialO) $('#edytor').scrollTop = drzewoY; return; } if (x.i === undefined) return; z.y = $('#edytor').scrollTop; const l = W[+x.i].l; await otworz(l.st); powrot = 'listaP'; $('#wroc').textContent = '‹ Wróć'; $('#wroc').classList.add('zawsze'); const c = znajdzWiersz(l.x); if (c) { c.scrollIntoView({block: 'center'}); c.animate?.([{background: '#ffd46b88'}, {background: 'transparent'}], 2600); } });
}
async function artykulEkran() {
  const a = artA; if (!a) return artykulyEkran(); const L = [], S = poSekcjach(['m', 'p', 'd'].flatMap(k => a.R[k]).sort((x, y) => x.ak - y.ak), x => x.w[0].sek);
  await ekran('artykul', `<div class="por art1"><button class="link" data-c="wroc">‹ ${artZ.skad === 'temat' ? 'Temat' : 'Artykuły'}</button><h1>${esc(a.tyt)}</h1><p class="male">${esc(a.pub)}, ${esc(a.dz)}</p><div class="srt" role="group" aria-label="Śródtytuły">${S.length > 1 ? [['', 'Wszystko', a.ile], ...S.map(([n, x]) => [n, n, x.length])].map(([k, n, ile]) => `<button data-b="${esc(k)}" class="${(a.b || '') === k ? 'on' : ''}">${esc(n)}<i>${ile}</i></button>`).join('') : ''}</div>${S.filter(([n]) => !a.b || n === a.b).map(([n, X]) => `<h2>${esc(n)}</h2>${X.map(x => `<button class="mw" data-i="${L.push(x) - 1}"><span>${esc(x.t)}</span><small>${esc([x.ak < 999 ? 'ak. ' + x.ak : '', [...new Set(x.w.map(l => temat(l.g)?.nazwa).filter(Boolean))].slice(0, 3).join(', ')].filter(Boolean).join(' · '))}</small></button>`).join('')}`).join('')}</div>`);
  $('#edytor').scrollTop = a.y;
  $('.art1').onclick = bezp(async e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.b !== undefined) { a.b = b.dataset.b; a.y = 0; return artykulEkran(); } if (b.dataset.c === 'wroc') return artZ.skad === 'temat' ? tematEkran() : artykulyEkran(); if (b.dataset.i === undefined) return;
    const l = L[+b.dataset.i].w[0]; a.y = $('#edytor').scrollTop; await otworz(l.st); powrot = 'artykul'; $('#wroc').textContent = '‹ Wróć'; $('#wroc').classList.add('zawsze');
    const c = znajdzWiersz(l.x); if (c) { c.scrollIntoView({block: 'center'}); c.animate?.([{background: '#ffd46b88'}, {background: 'transparent'}], 2600); }
  });
}
/* Zmiany w wierzeniach i organizacji: strona tematu „zmiany” pokazana rok po roku, z tym, co jest teraz i co było wcześniej. */
let zmZ = {q: '', k: '', y: 0, d: 0, o: false};
function zmianyDane() {
  const st = silnik.stronaT('zmiany'), h = st && silnik.D.bogata.get(st)?.html; if (!h) return null;
  const d = new DOMParser().parseFromString(h, 'text/html'), L = []; let rok = 0, k = '';
  for (const e of d.body.querySelectorAll('h2,h3,li')) {
    if (e.tagName !== 'LI') { const m = e.textContent.match(/^(\d{4}) – (wierzenia|organizacja)/); rok = m ? +m[1] : 0; k = m ? m[2][0] : ''; continue; }
    const zr = e.querySelector('.r-1'), a = zr?.querySelector('a[href^="https://"]'), src = (zr?.textContent || '').trim().replace(/^\(|\)$/g, ''); zr?.remove();
    const t = e.textContent.replace(/(\s*↗)+/g, '').trim(), m = t.match(/^(.+?)\. Teraz: (.+?)(?: Wcześniej: (.+))?$/s);
    L.push({rok, k, tyt: m ? m[1] : '', teraz: m ? m[2] : t, wcz: m?.[3] || '', src, url: a?.getAttribute('href') || '', n: norm(t + ' ' + src + ' ' + rok)});
  }
  return {st, L: L.map((x, i) => [x, i]).sort((a, b) => b[0].rok - a[0].rok || a[1] - b[1]).map(x => x[0])};
}
/* Oś czasu: słupek to wszystkie zmiany do końca danego dziesięciolecia, a jego jasny czubek to te, które doszły. */
function osZmian(L, wyb) {
  const R = L.filter(x => x.rok); if (R.length < 2) return ''; const od = Math.min(...R.map(x => x.rok)), pd = od - od % 10, os = Math.max(...R.map(x => x.rok)), K = []; let suma = 0;
  for (let d = pd; d <= os; d += 10) { const n = R.filter(x => x.rok >= d && x.rok < d + 10).length; K.push({d, n, suma: suma += n}); }
  const lata = wyb ? [...R.filter(x => x.rok - x.rok % 10 === wyb).reduce((m, x) => m.set(x.rok, (m.get(x.rok) || 0) + 1), new Map())].sort((a, b) => a[0] - b[0]) : [];
  return `<details class="osz"${zmZ.o ? ' open' : ''}><summary>Jak rosła liczba zmian</summary><p class="male">Od ${od} roku razem ${suma}. Jasna część to zmiany z danego dziesięciolecia. Dotknij słupka, żeby je zobaczyć.${R.some(x => x.k === 'o') && R.some(x => x.k === 'w') ? ' Zmiany organizacyjne są spisane dokładniej dopiero od 2006 roku, więc do porównania lat lepsze są same „Wierzenia”.' : ''}</p>
    <div class="slz">${K.map(k => `<button data-d="${k.d}" class="${k.d === wyb ? 'on' : ''}" aria-pressed="${k.d === wyb}" aria-label="Lata ${k.d}–${k.d + 9}: ${odm(k.n, 'zmiana', 'zmiany', 'zmian')}, razem ${k.suma}"><b>${k.suma}</b><span style="height:${(k.suma / suma * 100).toFixed(1)}%"><i style="height:${(k.n / (k.suma || 1) * 100).toFixed(1)}%"></i></span><em>${k.n ? '+' + k.n : ''}</em><small>${k.d}</small></button>`).join('')}</div>
    ${wyb ? `<p class="lataz"><b>Lata ${wyb}–${wyb + 9}</b>${lata.map(([r, n]) => `<span>${r}: ${n}</span>`).join('') || '<span>bez zmian</span>'}<button class="link" data-d="${wyb}">Pokaż wszystkie lata</button></p>` : ''}</details>`;
}
async function zmianyEkran() {
  const D = zmianyDane(), z = zmZ, duza = x => x ? x[0].toUpperCase() + x.slice(1) : '';
  if (!D) return ekran('zmiany', '<div class="por zm"><button class="link" data-ek="drzewo">‹ Tematy</button><h1>Zmiany</h1><p>Tutaj pojawią się zmiany w wierzeniach i organizacji. Wczytaj najnowszą kopię notatek.</p></div>');
  await ekran('zmiany', `<div class="por zm"><button class="link" data-ek="drzewo">‹ Tematy</button><h1>Zmiany</h1><p class="male">Wierzenia i organizacja, od najnowszych</p>
    <input id="zm-q" type="search" placeholder="Słowo, werset albo rok" aria-label="Szukaj w zmianach" autocorrect="off" value="${esc(z.q)}">
    <div class="segT" role="group" aria-label="Co pokazać">${[['', 'Wszystkie'], ['w', 'Wierzenia'], ['o', 'Organizacja']].map(([k, n]) => `<button data-k="${k}">${n}</button>`).join('')}</div>
    <div id="zm-o"></div><div id="zm-l"></div><button class="zw szer" data-c="strona">Otwórz jako notatkę</button></div>`);
  const rys = () => {
    for (const b of document.querySelectorAll('.zm [data-k]')) { b.classList.toggle('on', b.dataset.k === z.k); b.setAttribute('aria-pressed', b.dataset.k === z.k); }
    const q = norm(z.q).split(/\s+/).filter(Boolean), P = D.L.filter(x => (!z.k || x.k === z.k) && q.every(s => x.n.includes(s))), W = z.d ? P.filter(x => x.rok - x.rok % 10 === z.d) : P; let rok;
    $('#zm-o').innerHTML = osZmian(P, z.d); $('.osz')?.addEventListener('toggle', e => { z.o = e.target.open; if (!z.o && z.d) { z.d = 0; rys(); } });
    $('#zm-l').innerHTML = `<p class="male" role="status">${odm(W.length, 'zmiana', 'zmiany', 'zmian')}</p>` + W.map(x => `${x.rok !== rok ? `<h2>${(rok = x.rok) || 'Inne'}</h2>` : ''}<article><small>${x.k === 'o' ? 'Organizacja' : x.k ? 'Wierzenia' : ''}</small>${x.tyt ? `<h3>${esc(x.tyt)}</h3>` : ''}<p>${x.tyt ? '<b>Teraz</b> ' : ''}${esc(duza(x.teraz))}</p>${x.wcz ? `<p class="wcz"><b>Wcześniej</b> ${esc(duza(x.wcz))}</p>` : ''}${x.src ? x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.src)}</a>` : `<small>${esc(x.src)}</small>` : ''}</article>`).join('');
  }; rys(); $('#edytor').scrollTop = z.y;
  $('#zm-q').oninput = e => { z.q = e.target.value.trim(); z.y = 0; rys(); };
  $('.zm').onclick = bezp(async e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.k !== undefined) { z.k = b.dataset.k; z.y = 0; return rys(); }
    if (b.dataset.d) { const d = +b.dataset.d; z.d = d === z.d ? 0 : d; z.y = 0; rys(); return $(`#zm-o [data-d="${d}"]`)?.focus({preventScroll: true}); }
    if (b.dataset.c === 'strona') { z.y = $('#edytor').scrollTop; await otworz(D.st); powrot = 'zmiany'; $('#wroc').textContent = '‹ Zmiany'; $('#wroc').classList.add('zawsze'); }
  });
}
/* Potrzeby zboru: gotowe pomysły na dodatek do przemówienia, ułożone według kategorii. Treść jest w temacie „potrzeby”, czyli tylko w notatkach. */
/* Na telefonie: wszystko do obsługi zborów w jednym miejscu. */
const obslugaEkran = () => ekran('obsluga', `<div class="por obs"><h1>Obsługa</h1>${[wizRzad(), ['potrzeby', 'Potrzeby', 'Pomysły na potrzeby zboru', '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 5a3.2 3.2 0 0 1 0 6.2M18 14.300c2.200.700 3.500 2.700 3.500 5.700"/>'], ['sprawy', 'Trudne sprawy', 'Krok po kroku, z publikacjami', '<path d="M12 4v16M7 20h10M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z"/>'], ['zbiorki', 'Zbiórki', 'Gotowe zbiórki do służby', '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.500"/>'], ['starsi', 'Spotkanie starszych', 'Tematy i agenda', '<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>'], ['pasterskie', 'Rozmowy pasterskie', 'O co zapytać i co przeczytać', '<path d="M4 5h16v11H11l-4 4v-4H4zM8 9h8M8 12h5"/>']].map(([k, n, o, i]) => `<button data-ek="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg><span><b>${n}</b><small>${o}</small></span><i>›</i></button>`).join('')}</div>`);
const ZBOR = [['potrzeby', 'Potrzeby'], ['sprawy', 'Sprawy'], ['zbiorki', 'Zbiórki'], ['starsi', 'Starsi']], ZBOR_S = k => `<div class="segT zbs" role="group" aria-label="Obsługa">${ZBOR.map(([i, n]) => `<button data-ek="${i}" class="${i === k ? 'on' : ''}"${i === k ? ' aria-current="page"' : ''}>${n}</button>`).join('')}</div>`;
let potZ = {q: '', id: '', y: 0};
/* Waga spraw według Biblii: od tego, co zagraża przyjaźni z Jehową, do dobrych zwyczajów. */
const WAGI = [['Zagraża przyjaźni z Jehową i czystości zboru', 'Biblia mówi o tym najostrzej. Nie warto z tym czekać.'], ['Może osłabić wiarę', 'Tu ktoś może powoli odpłynąć (Hebrajczyków 2:1).'], ['Miłość i opieka nad braćmi', 'Po miłości poznaje się uczniów Jezusa (Jana 13:35).'], ['Głoszenie, usługiwanie i dojrzałość', 'Zadania, które dał nam Jezus (Mateusza 28:19, 20).'], ['Dobre zwyczaje i porządek', 'Też potrzebne, ale nie kosztem ważniejszych spraw (Mateusza 23:23).']];
function potrzebyDane() {
  const st = silnik.stronaT('potrzeby'), h = st && silnik.D.bogata.get(st)?.html; if (!h) return null;
  const d = new DOMParser().parseFromString(h, 'text/html'), L = []; let p = null;
  for (const e of d.body.querySelectorAll('h2,h3,li')) {
    if (e.tagName === 'H2') continue;
    if (e.tagName === 'H3') { const m = e.textContent.match(/^([^:]+): (.+)$/); L.push(p = {id: norm(e.textContent), kat: m ? m[1].trim() : 'Inne', nazwa: m ? m[2].trim() : e.textContent.trim(), w: []}); continue; }
    if (!p) continue; const zr = e.querySelector('.r-1'), a = zr?.querySelector('a[href^="https://"]'), src = (zr?.textContent || '').trim().replace(/^\(|\)$/g, ''), nota = e.querySelector('a[data-note]')?.dataset.note || ''; zr?.remove();
    const t = e.textContent.replace(/(\s*↗)+/g, '').trim(), m = t.match(/^(Waga|Myśl|Pomysł|Krok|Pytanie|Przykład|Doświadczenie|Z tematów): (.+)$/s);
    if (m?.[1] === 'Waga') { const g = m[2].match(/^(\d)\/(\d+)\. (.+)$/s); if (g) { p.waga = +g[1]; p.kol = +g[2]; p.powod = g[3]; p.zr = {src, url: a?.getAttribute('href') || ''}; } continue; }
    p.w.push({r: m ? m[1] : 'Moje', t: m ? m[2] : t, src: /^opracowanie/.test(src) ? '' : src, url: a?.getAttribute('href') || '', nota});
  }
  for (const x of L) x.n = norm(x.kat + ' ' + x.nazwa + ' ' + x.w.map(y => y.t).join(' '));
  return {st, L};
}
const POT_D = [['Myśl', 'Rzadkie myśli z Biblii'], ['Pomysł', 'Pomysł na punkt'], ['Krok', 'Krok dla zboru'], ['Pytanie', 'Pytania do serca'], ['Doświadczenie', 'Doświadczenia'], ['Przykład', 'Przykłady'], ['Z tematów', 'Z Twoich tematów'], ['Moje', 'Moje dopiski']];
async function potrzebyEkran() {
  const D = potrzebyDane(), z = potZ;
  if (!D) return ekran('potrzeby', `<div class="por pot"><h1>Potrzeby zboru</h1>${ZBOR_S('potrzeby')}<p>Tutaj pojawią się gotowe pomysły na potrzeby zboru. Wczytaj najnowszą kopię notatek.</p></div>`);
  const p = z.id && D.L.find(x => x.id === z.id); if (p) return potrzebaEkran(p, D);
  await ekran('potrzeby', `<div class="por pot"><h1>Potrzeby zboru</h1>${ZBOR_S('potrzeby')}<p class="male">Wybierz potrzebę, a dostaniesz gotowe pomysły na punkt lub dodatek do przemówienia</p>
    ${D.L.some(x => x.waga) ? `<div class="segT" role="group" aria-label="Kolejność">${[['', 'Według działów'], ['w', 'Od najpilniejszych']].map(([k, n]) => `<button data-u="${k}" class="${(z.u || '') === k ? 'on' : ''}" aria-pressed="${(z.u || '') === k}">${n}</button>`).join('')}</div>` : ''}
    <input id="po-q" type="search" placeholder="Na przykład: gościnność, plotki, Tekoa" aria-label="Szukaj potrzeby" autocorrect="off" value="${esc(z.q)}"><div id="po-l"></div><button class="zw szer" data-c="strona">Otwórz jako notatkę</button></div>`);
  const rys = () => {
    const q = norm(z.q).split(/\s+/).filter(Boolean).map(s => s.length > 4 ? s.slice(0, -1) : s), W = D.L.filter(x => q.every(s => x.n.includes(s)) && (!z.u || x.waga));
    if (q.length) W.sort((a, b) => q.filter(s => norm(b.nazwa).includes(s)).length - q.filter(s => norm(a.nazwa).includes(s)).length); const K = [...new Set(W.map(x => x.kat))], wiersz = x => `<button data-p="${esc(x.id)}"><span>${esc(x.nazwa)}${z.u ? `<small>${esc(x.powod)}</small>` : ''}</span><i>›</i></button>`;
    $('#po-l').innerHTML = `<p class="male" role="status">${odm(W.length, 'potrzeba', 'potrzeby', 'potrzeb')}</p><div class="dzialy${z.u ? ' waga' : ''}">` + (z.u ? WAGI.map(([n, o], i) => { const L = W.filter(x => x.waga === i + 1); if (!q.length) L.sort((a, b) => a.kol - b.kol); return L.length ? `<section><h2>${i + 1}. ${n}</h2><p class="male">${o}</p>${L.map(wiersz).join('')}</section>` : ''; }) : K.map(k => `<section><h2>${esc(k)}</h2>${W.filter(x => x.kat === k).map(wiersz).join('')}</section>`)).join('') + '</div>' + (z.u ? '<p class="male">Kolejność to podpowiedź na podstawie Biblii i publikacji. Decyzja zależy od tego, co widzisz w zborze.</p>' : '');
  }; rys(); $('#edytor').scrollTop = z.y;
  $('#po-q').oninput = e => { z.q = e.target.value.trim(); z.y = 0; rys(); };
  $('.pot').onclick = bezp(async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.u !== undefined) { z.u = b.dataset.u; z.y = 0; return potrzebyEkran(); }
    if (b.dataset.p) { z.y = $('#edytor').scrollTop; z.id = b.dataset.p; z.v = 0; return potrzebyEkran(); }
    if (b.dataset.c === 'strona') { z.y = $('#edytor').scrollTop; await otworz(D.st); powrot = 'potrzeby'; $('#wroc').textContent = '‹ Potrzeby'; $('#wroc').classList.add('zawsze'); }
  });
}
/* Wersety w tekście jako przyciski, które otwierają okienko z treścią. */
const zPrzyciskami = (t, Z) => { let o = '', p = 0; for (const w of wersetyW(t)) { if (w.i < p) continue; const n = t[w.i - 1] === '(' && w.i > p; o += esc(t.slice(p, n ? w.i - 1 : w.i)) + '<span class="nw">' + (n ? '(' : '') + `<button class="wl" data-wi="${Z.push(w) - 1}">${esc(t.slice(w.i, w.k))}</button>`; p = w.k + /^[.,:;)?!]*/.exec(t.slice(w.k))[0].length; o += esc(t.slice(w.k, p)) + '</span>'; } return o + esc(t.slice(p)); };
/* Gotowe wstawki: pełny tekst do powiedzenia, kilka wersji do wyboru. Treść jest tylko w notatkach (meta „wstawki”). */
const wstCzas = v => { const m = Math.max(1, Math.round(ileSlow(v.a.join(' ')) / 115 * 2) / 2); return 'około ' + String(m).replace('.', ',') + ' min'; };
function wstawkiH(V, Z) {
  const i = Math.min(potZ.v || 0, V.length - 1), v = V[i];
  return `<section class="wst"><h2>Gotowe wstawki</h2><div class="wstw" role="group" aria-label="Wybierz wersję">${V.map((x, n) => `<button data-v="${n}" class="${n === i ? 'on' : ''}" aria-pressed="${n === i}"><small>${n + 1}</small><span>${esc(x.t)}</span></button>`).join('')}</div>
    <article><h3>${esc(v.t)}</h3><p class="male">${wstCzas(v)} spokojnego mówienia</p><div class="wstt">${v.a.map(t => `<p>${zPrzyciskami(t, Z)}</p>`).join('')}</div>
    <div class="wstp"><button class="gl" data-vk="nota">Otwórz jako notatkę</button><button class="zw" data-vk="kop">Kopiuj</button></div>
    <p class="male">${v.z.map(([n, u]) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>` : esc(n)).join('<br>')}${v.z.length ? '<br>' : ''}Ujęcie, przykłady z życia i zachęty to propozycja, nie z publikacji.</p></article></section>`;
}
async function wstawkaUzyj(p, v, co) {
  if (co === 'kop') { await navigator.clipboard.writeText([v.t, ...v.a, ...v.z.map(x => x[0])].join('\n\n')); return dymek('Skopiowano'); }
  const h = v.a.map(t => `<p>${esc(t)}</p>`).join('') + (v.z.length ? `<p>${v.z.map(x => esc(x[0])).join('; ')}</p>` : ''), d = document.createElement('div'); d.innerHTML = h;
  const r = await zrob('nowa', {tytul: v.t, tresc: naTekst(d), html: h}); await odswiez(true); await otworz(r.guid, true); powrot = 'potrzeby'; $('#wroc').textContent = '‹ Potrzeby'; $('#wroc').classList.add('zawsze');
}
async function potrzebaEkran(p, D) {
  const Z = [], V = silnik.meta('wstawki')?.T?.[p.kat + ': ' + p.nazwa] || [], G = POT_D.map(([r, n]) => [n, p.w.filter(x => x.r === r), r]).filter(x => x[1].length);
  await ekran('potrzeby', `<div class="por pot"><button class="link" data-c="wroc">‹ Potrzeby</button><h1>${esc(p.nazwa)}</h1><p class="male">${esc(p.kat)}</p>${p.waga ? `<article class="p-waga"><small>${esc(WAGI[p.waga - 1]?.[0] || '')}</small><p>${zPrzyciskami(p.powod, Z)}</p>${p.zr.src ? p.zr.url ? `<a href="${esc(p.zr.url)}" target="_blank" rel="noopener">${esc(p.zr.src)}</a>` : `<small>${esc(p.zr.src)}</small>` : ''}</article>` : ''}
    ${V.length ? wstawkiH(V, Z) + '<h2 class="dalej">Więcej materiału do własnej wersji</h2>' : ''}
    ${G.map(([n, W, r]) => `<h2>${n}</h2>` + W.map(x => `<article class="p-${norm(r).split(' ')[0]}"><p>${zPrzyciskami(x.t, Z).replace(/„([^”<]+)”/g, (c, n) => { const o = D.L.find(y => y !== p && esc(y.nazwa) === n); return o ? `<button class="wl" data-p="${esc(o.id)}">${c}</button>` : c; })}</p>${x.src ? x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.src)}</a>` : `<small>${esc(x.src)}</small>` : ''}</article>`).join('')).join('')}
    <p class="male">Myśli z Biblii, pomysły, kroki i pytania są opracowaniem na podstawie Biblii.</p><button class="gl szer" data-c="nota">Zrób z tego notatkę</button></div>`);
  $('.pot').onclick = bezp(async e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.wi) return pokazWerset(Z[b.dataset.wi]); if (b.dataset.vk) return wstawkaUzyj(p, V[potZ.v || 0], b.dataset.vk); if (b.dataset.v !== undefined) { potZ.v = +b.dataset.v; const y = $('#edytor').scrollTop; await potrzebaEkran(p, D); $('#edytor').scrollTop = y; return $(`.wst [data-v="${potZ.v}"]`)?.focus({preventScroll: true}); } if (b.dataset.p) { potZ.id = b.dataset.p; potZ.v = 0; return potrzebyEkran(); } if (b.dataset.c === 'wroc') { potZ.id = ''; return potrzebyEkran(); }
    if (b.dataset.c === 'nota') {
      b.disabled = true; const h = G.map(([n, W]) => `<h2>${n}</h2><ul>${W.map(x => `<li>${esc(x.t)}${x.src ? ` (${esc(x.src)})` : ''}</li>`).join('')}</ul>`).join(''), d = document.createElement('div'); d.innerHTML = h;
      const r = await zrob('nowa', {tytul: 'Potrzeba: ' + p.nazwa, tresc: naTekst(d), html: h}); await odswiez(true); await otworz(r.guid, true); powrot = 'potrzeby'; $('#wroc').textContent = '‹ Potrzeby'; $('#wroc').classList.add('zawsze');
    }
  });
}
/* Ostatnio otwierane tematy, pamiętane na tym urządzeniu. */
const ostatnie = () => { try { return JSON.parse(localStorage.getItem('ostTematy')) || []; } catch { return []; } };
const pamietajTemat = id => localStorage.setItem('ostTematy', JSON.stringify([id, ...ostatnie().filter(x => x !== id)].slice(0, 6)));
/* Drzewo myśli: w każdym dziale od razu widać trzy największe tematy. */
const UKLAD = [['Bóg i Biblia', ['jehowa', 'jezus', 'nauki', 'proroctwa']], ['Ludzie', ['postacie', 'zyc']], ['Życie z Jehową', ['cechy', 'wiez', 'pokrzepienie']], ['Codzienność i trudności', ['zycie', 'walka', 'grzechy']], ['Służba i zbór', ['sluzba', 'zbor']]];
const dzialyH = K => { const P = new Map(stan.drzewo.map(p => [p.id, p])), znane = new Set(UKLAD.flatMap(u => u[1])), G = [...UKLAD, ['Inne', [...P.keys()].filter(k => !znane.has(k))]];
  const karta = p => { const g = p.g.filter(g => K[g.id]).sort((a, b) => K[b.id] - K[a.id]); return g.length ? `<section><button class="dnag" data-pien="${p.id}"><b>${esc(p.nazwa)}</b><small>${tematow(g.length)} ›</small></button>${g.slice(0, 5).map(x => `<button class="dt" data-gal="${x.id}"><span>${esc(x.nazwa)}</span></button>`).join('')}${g.length > 5 ? `<button class="link" data-pien="${p.id}">Wszystkie (${g.length}) ›</button>` : ''}</section>` : ''; };
  return G.map(([n, D]) => { const h = D.map(k => P.get(k)).filter(Boolean).map(karta).join(''); return h ? `<h2 class="grupa">${n}</h2><div class="dzialy">${h}</div>` : ''; }).join(''); };
async function drzewoEkran() {
  const K = silnik.licznikT(), ma = Object.keys(K).length > 0, inne = ma && rodzT !== 'm'; if (inne) { for (const k in K) delete K[k]; const Z = silnik.zbiorR(); for (const k of ['m', 'p', 'd']) for (const x of Z[k]) { for (const g of new Set(x.w.map(l => l.g))) K[g] = (K[g] || 0) + 1; for (const d of new Set(x.w.map(l => Z.kol.get(l.g)[1]))) K['#' + d] = (K['#' + d] || 0) + 1; } }
  const wszT = (n, t) => `<button class="wiersz" data-zb="1"><span><b>${t}</b><small>${ileT(rodzT, n || 0)}</small></span><i>›</i></button>`;
  const p = stan.drzewo.find(p => p.id === dzialO);
  if (p) await ekran('drzewo', `<div class="por drz"><button class="link" data-c="wroc">‹ Tematy</button><h1>${esc(p.nazwa)}</h1>${inne ? wszT(K['#' + p.id], 'Wszystkie z tego działu') + p.g.filter(g => K[g.id]).map(g => `<button class="wiersz" data-gal="${g.id}"><span><b>${esc(g.nazwa)}</b><small>${ileT(rodzT, K[g.id])}</small></span><i>›</i></button>`).join('') : p.id === 'zyc' ? zycH(p.g) : p.g.map(galazW).join('')}<div class="pcz"><button class="zw" data-nowa="${p.id}">Nowy temat</button><button class="zw" data-prz="${p.id}">Przejrzyj notatki z tego działu</button></div></div>`);
  else {
    const O = (await api('/api/lista?' + new URLSearchParams({widok: 'wszystkie', sort: 'zmienione', bezstron: 1}))).notatki.slice(0, 3);
    const R = ostatnie().map(temat).filter(Boolean), dol = `${dzisH()}
    ${O.length ? `<h2>Ostatnie notatki</h2>${O.map(n => `<button class="wiersz ost" data-ost="${esc(n.guid)}"><span><b>${esc(n.tytul || n.skrot.slice(0, 80) || 'Pusta notatka')}</b><small>${esc([data(n.zmieniono), n.tytul && n.skrot.slice(0, 90)].filter(Boolean).join(' · '))}</small></span><i>›</i></button>`).join('')}` : ''}<button class="link" data-c="wszystkie">Wszystkie notatki (${stan.licz.wszystkie.toLocaleString('pl-PL')})</button>`;
    await ekran('drzewo', `<div class="por drz"><h1>Tematy</h1><button class="szukB" data-szuk="1">${LUPA}Szukaj myśli, tematu albo wersetu</button>${R.length ? `<h2>Ostatnio otwierane</h2><div class="osttem">${R.map(g => `<button data-gal="${g.id}">${esc(g.nazwa)}</button>`).join('')}</div>` : ''}${ma ? `<div class="bibl" role="group" aria-label="Zbiory">${[['art', '1', 'Artykuły', 1], ['skarb', '1', 'Skarbiec', skD().length], ['wyd', '1', 'Wydarzenia', wydD().length], ['lip', 'p', 'Przysłowia', lisSa('p')], ['lip', 'h', 'Historie', lisSa('h')], ['os', '1', 'Oś czasu', osSa().length], ['ek', 'zmiany', 'Zmiany', 1]].filter(x => x[3]).map(([d, v, n]) => `<button data-${d}="${v}"><b>${n}</b></button>`).join('')}</div>` : ''}${bezTematow()}
    ${inne ? wszT(silnik.zbiorR()[rodzT].length, 'Wszystkie ' + RODZ_T[rodzT][0].toLowerCase()) : ''}${ma ? dzialyH(K) : `<div class="kaf dzi">${stan.drzewo.filter(p => !inne || K['#' + p.id]).map(p => `<button data-pien="${p.id}"><b>${esc(p.nazwa)}</b><small>${inne ? ileT(rodzT, K['#' + p.id]) : tematow(p.g.length)}</small></button>`).join('')}</div>`}<div class="pcz"><button class="zw" data-mysl="1">Dopisz myśl do tematu</button><button class="zw" data-nowa="1">Nowy temat</button></div>
    ${dol}
    <h2>Do studium</h2>${[['studium', 'Pomysły na studium', 'Tematy, o których masz najmniej myśli'], ['zebranie', 'Przygotuj się do zebrania', 'Myśli do materiału z zebrania'], ['sluzba', 'Pytania w służbie', 'Odpowiedzi z Twoich notatek']].map(([k, n, o]) => `<button class="wiersz" data-st="${k}"><span><b>${n}</b><small>${o}</small></span><i>›</i></button>`).join('')}
    ${stan.nieznane ? `<button class="link" data-gal="?" data-nz="Bez rozpoznanego tematu">Bez rozpoznanego tematu (${stan.nieznane.toLocaleString('pl-PL')})</button>` : ''}</div>`);
  }
  $('.drz').onclick = bezp(async e => {
    const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
    if (x.znak || x.ek) return; if (x.zf !== undefined) { zycF = x.zf; return drzewoEkran(); }
    if (x.lip) { drzewoY = $('#edytor').scrollTop; return listaPEkran(x.lip); } if (x.wyd) { drzewoY = $('#edytor').scrollTop; return wydarzeniaEkran({}); } if (x.skarb) { drzewoY = $('#edytor').scrollTop; return skarbiecEkran({}); }
    if (x.ro) { rodzT = x.ro; const y = $('#edytor').scrollTop; await drzewoEkran(); $('#edytor').scrollTop = y; return; } if (x.zb) { if (!dzialO) drzewoY = $('#edytor').scrollTop; return tematEkran({pien: dzialO}); }
    if (x.wk) return kopieOkno(); if (x.art) { drzewoY = $('#edytor').scrollTop; return artykulyEkran(); } if (x.os) { drzewoY = $('#edytor').scrollTop; return osEkran(); } if (x.md) { await dzisKlik(x.md); if (x.md === 'otworz') powrot = 'drzewo'; return; }
    if (x.pien) { drzewoY = $('#edytor').scrollTop; dzialO = x.pien; return drzewoEkran(); } if (x.c === 'wroc') { dzialO = ''; await drzewoEkran(); $('#edytor').scrollTop = drzewoY; return; } if (x.c === 'wszystkie') return doListy({widok: 'wszystkie'});
    if (x.ost) { drzewoY = $('#edytor').scrollTop; await otworz(x.ost); powrot = 'drzewo'; return; } if (x.st) return x.st === 'studium' ? studiumEkran() : pytaniaEkran(x.st);
    if (x.mysl) return nowaMysl(); if (x.gal === '?') return doGalezi(x.gal, x.nz); if (x.gal) { const s = $('#edytor').scrollTop, st = temat(x.gal).strona; if (st && ma && temat(x.gal).pien?.id !== 'zyc') { if (!dzialO) drzewoY = s; ostTemat = x.gal; return tematEkran({gal: x.gal}); } await doTematu(x.gal); if (st) { powrot = 'drzewo'; if (!dzialO) drzewoY = s; } return; } if (x.prz) await zacznij('pien-' + x.prz); if (x.nowa) nowaGalaz(x.nowa === '1' ? '' : x.nowa, async id => { const g = temat(id), n = g.pewne + g.prop; drzewoY = $('#edytor').scrollTop; await doGalezi(id, g.nazwa); dymek(n ? `Dodano temat. Pasuje do niego ${notatek(n)}` : 'Dodano temat'); });
  });
}
/* Nowy temat można dodać wszędzie tam, gdzie wybiera się temat. Dział jest podpowiedziany, żeby wystarczyły dwa dotknięcia. */
let ostPien = 'cechy';
function nowaGalaz(pien, po, nazwa = '') {
  if (!stan.drzewo.some(p => p.id === pien)) pien = ostPien;
  okno(`<h2>Nowy temat</h2><label class="pole">Nazwa<input id="ng" value="${esc(nazwa)}" placeholder="Na przykład: Asertywność" autocomplete="off"></label><div id="ng-juz" class="mo2"></div><label class="pole">Dział<select id="ng-p">${stan.drzewo.map(p => `<option value="${p.id}" ${p.id === pien ? 'selected' : ''}>${esc(p.nazwa)}</option>`).join('')}</select></label><label class="pole">Słowa pokrewne (nie musisz)<input id="ng-s" placeholder="Na przykład: stanowczość, odmawianie" autocomplete="off"></label><p class="male">Myśli z nazwą tematu albo z tymi słowami będą się tu same dopisywać, gdy rozdzielisz notatkę.</p>`, 'Dodaj temat', async () => {
    const p = $('#ng-p').value, w = await zrob('galaz_zapisz', {nazwa: $('#ng').value, pien: p, slowa: $('#ng-s').value}); ostPien = p; await odswiez(true); $('#okno').close(); await po(w.id);
  }, null, 1); if (!nazwa) $('#ng').focus();
  // Zanim powstanie nowy temat, pokazuje podobne, które już są, żeby się nie dublowały.
  const juz = () => { const P = silnik.podobneT($('#ng').value); $('#ng-juz').innerHTML = P.length ? `<p class="male">Masz już podobne. Dotknij, żeby użyć:</p>` + P.map(p => `<button type="button" class="prop" data-juz="${p.g}">${esc(nazwaGal(p.g))}${p.pod ? `<small> › ${esc(p.pod)}</small>` : ''}</button>`).join('') : ''; };
  $('#ng').oninput = juz; juz(); $('#ng-juz').onclick = bezp(async e => { const b = e.target.closest('[data-juz]'); if (!b) return; e.preventDefault(); $('#okno').close(); await po(b.dataset.juz); });
}
function wybierzGalaz(f, zdejmij, pien, bliskie = []) {
  const gB = (g, o = '') => `<button data-g="${g.id}">${esc(g.nazwa)}${o ? `<small> › ${esc(o)}</small>` : ''}</button>`;
  const rys = () => {
    const w = $('#wg').value.trim(), q = norm(w), B = q ? [] : bliskie.map(temat).filter(Boolean), O = q ? [] : ostatnie().map(temat).filter(g => g && !bliskie.includes(g.id)).slice(0, 4), jest = q && stan.drzewo.some(p => p.g.some(g => norm(g.nazwa) === q));
    $('#wgw').innerHTML = (jest ? '' : `<button class="nowyT" data-nt="1">+ ${w ? `Dodaj nowy temat „${esc(w)}”` : 'Dodaj nowy temat'}</button>`) + (B.length ? `<h3>Pasują też</h3>${B.map(g => gB(g)).join('')}` : '') + (O.length ? `<h3>Ostatnio otwierane</h3>${O.map(g => gB(g)).join('')}` : '') + stan.drzewo.map(p => { const g = p.g.filter(g => !q || norm(g.nazwa + ' ' + p.nazwa).includes(q)); return g.length ? `<h3>${esc(p.nazwa)}</h3>` + g.map(g => gB(g)).join('') : ''; }).join('') + (q.length > 2 ? (L => L.length ? `<h3>Mają taki śródtytuł</h3>${L.map(x => gB(...x)).join('')}` : '')(stan.drzewo.flatMap(p => p.g.filter(g => !norm(g.nazwa + ' ' + p.nazwa).includes(q)).flatMap(g => { const s = g.spis.find(([n, t]) => n === 3 && norm(t).includes(q)); return s ? [[g, s[1]]] : []; })).slice(0, 12)) : '');
  };
  okno(`<h2>Wybierz temat</h2><input id="wg" type="search" placeholder="Znajdź temat albo wpisz nowy" aria-label="Znajdź temat albo wpisz nowy">${zdejmij ? '<button class="link" data-zd="1">Zdejmij z drzewa</button>' : ''}<div class="wyb" id="wgw"></div>`, null, null, bezp(async e => {
    const b = e.target.closest('[data-g],[data-zd],[data-nt]'); if (!b) return; if (b.dataset.nt) { const w = $('#wg').value.trim(); return nowaGalaz(pien, f, w && w[0].toUpperCase() + w.slice(1)); } $('#okno').close(); await (b.dataset.zd ? zdejmij() : f(b.dataset.g));
  })); $('#wg').oninput = rys; rys();
}
/* Przyciski nad listą, gdy oglądasz jedną gałąź. */
function galazAkcje() {
  const e = $('#gal-akcje'), g = filtr.gal && filtr.gal !== '?' && stan.drzewo.flatMap(p => p.g).find(g => g.id === filtr.gal); e.hidden = !filtr.gal; if (!filtr.gal) return;
  e.innerHTML = `<button class="link" data-x="wroc">‹ Tematy</button>${g ? `<button class="gl" data-x="zbierz">${g.strona ? 'Uzupełnij stronę tematu' : 'Zbierz w jedną stronę'}</button>` : ''}${g?.prop ? `<button class="link" data-x="zatw">Zatwierdź ${notatek(g.prop)}</button>` : ''}${g ? '<button class="link" data-x="nazwa">Zmień nazwę</button>' : ''}${g?.moj ? '<button class="link" data-x="slowa">Słowa pokrewne</button>' : ''}${g?.wlasna ? '<button class="link" data-x="usun">Usuń temat</button>' : ''}`;
  e.onclick = bezp(async v => {
    const x = v.target.dataset.x; if (x === 'wroc') return drzewoEkran(); if (x === 'zbierz') return zbieraj({gal: g.id});
    if (x === 'zatw') okno(`<h2>Zatwierdzić ${notatek(g.prop)}?</h2><p>Zostaną w gałęzi „${esc(g.nazwa)}” i nie pojawią się już w przeglądzie. Możesz to cofnąć.</p>`, 'Zatwierdź', async () => { const w = await zrob('zatwierdz', {id: g.id}); await odswiez(); dymek('Zatwierdzono: ' + w.ile, 1); });
    if (x === 'nazwa') okno(`<h2>Nazwa tematu</h2><input id="ng" aria-label="Nazwa tematu" value="${esc(g.nazwa)}">`, 'Zapisz', async () => { const nazwa = $('#ng').value.trim(); await zrob('galaz_zapisz', {id: g.id, nazwa}); filtr.nazwa = nazwa; await odswiez(); });
    if (x === 'slowa') okno(`<h2>Słowa pokrewne</h2><p>Po tych słowach też rozpoznam temat „${esc(g.nazwa)}”. Rozdziel je przecinkami.</p><input id="ng" aria-label="Słowa pokrewne" value="${esc(g.slowa || '')}">`, 'Zapisz', async () => { await zrob('galaz_zapisz', {id: g.id, nazwa: g.nazwa, slowa: $('#ng').value}); await odswiez(); });
    if (x === 'usun') okno('<h2>Usunąć temat?</h2><p>Notatki zostaną i dostaną nowe propozycje.</p>', 'Usuń', async () => { await zrob('usun_galaz', {id: g.id}); await odswiez(true); await drzewoEkran(); });
  });
}

/* ---- przegląd ---- */
const GRUPY = {pewne: ['Puste i powtórzone', 'Bez etykiety, nic w nich nie ma albo są drugi raz w tym samym miejscu'], program: ['Program zebrań', 'Nazwiska i krótkie wpisy'], tytul: ['Sam tytuł', 'Zaznaczony fragment bez Twojej myśli'], krotkie: ['Bardzo krótkie', 'Do 8 słów, bez etykiety'], reszta: ['Bez rozpoznanego tematu', 'Sam wybierasz temat']}, PORCJA = 20;
async function przeglad() {
  sesja = null; const p = await api('/api/przeglad'), g = p.grupy, zost = Object.values(g).reduce((a, b) => a + b, 0), proc = Math.floor(100 * p.zrobione / Math.max(1, p.zrobione + zost));
  const w = (k, n, o) => g[k] ? `<button class="wiersz" data-gr="${k}"><span><b>${esc(n)}</b>${o ? `<small>${esc(o)}</small>` : ''}</span><i>${g[k].toLocaleString('pl-PL')}</i></button>` : '';
  await ekran('przeglad', `<div class="por prz"><h1>Przegląd</h1><p>Zobaczysz jedną notatkę naraz, po ${PORCJA} w porcji. Usunięte trafiają do kosza.</p>
  <div class="post" role="img" aria-label="Przejrzane ${proc} procent"><span style="width:${proc}%"></span></div><p class="male">Przejrzane: ${p.zrobione.toLocaleString('pl-PL')}. Zostało: ${zost.toLocaleString('pl-PL')}. W koszu: ${p.kosz.toLocaleString('pl-PL')}.</p>${stan.praca ? `<button class="wiersz" data-praca="1"><span><b>${idzie ? 'Claude czyta notatki' : 'Dokończ pracę Claude'}</b><small>Zostało: ${stan.praca.zostalo.toLocaleString('pl-PL')}</small></span><i>›</i></button>` : ''}<button class="wiersz" data-ai="1"><span><b>${ust.klucz ? 'Claude' : 'Podłącz Claude'}</b><small>${ust.klucz ? 'Ustawienia, próba i dotychczasowe notatki' : 'Sam rozłoży nowe notatki po tematach'}</small></span><i>›</i></button>${stan.nowe?.ile ? `<button class="wiersz" data-nowe="1"><span><b>Nowe z JW Library</b><small>${data(stan.nowe.kiedy)}${stan.nowe.bez ? ', bez tematu: ' + stan.nowe.bez : ''}</small></span><i>${stan.nowe.ile}</i></button>` : ''}
  ${g.pewne ? `<div class="uw"><b>${notatek(g.pewne)} bez treści lub powtórzone</b><p>Nie mają etykiety. Możesz usunąć je od razu.</p><button class="gl" data-pewne="1">Przenieś do kosza</button> <button class="link" data-gr="pewne">Zobacz</button></div>` : ''}
  ${g.program + g.tytul + g.krotkie ? '<h2>Zacznij od tych</h2>' : ''}${['program', 'tytul', 'krotkie'].map(k => w(k, ...GRUPY[k])).join('')}
  <h2>Według tematu</h2>${p.pnie.map(x => w('pien-' + x.id, x.nazwa)).join('')}${w('reszta', ...GRUPY.reszta)}</div>`);
  $('.prz').onclick = bezp(async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.nowe) return noweEkran(); if (b.dataset.praca) return pracaEkran(); if (b.dataset.ai) { aiZ = ''; return aiEkran(); } if (b.dataset.gr) return zacznij(b.dataset.gr);
    if (b.dataset.pewne) okno(`<h2>Przenieść do kosza ${notatek(g.pewne)}?</h2><p>Możesz to cofnąć albo przywrócić je z kosza.</p>`, 'Przenieś', async () => { const r = await zrob('usun_pewne'); await odswiez(); await przeglad(); dymek('Do kosza: ' + notatek(r.ile), 1); }); });
}
async function zacznij(gr) { const w = await api('/api/kolejka?grupa=' + encodeURIComponent(gr)); sesja = {gr, k: w.guidy, i: 0, w: [], porcja: 0, n: {kosz: 0, zostaw: 0, galaz: 0}}; await karta(); }
const nazwaGr = gr => GRUPY[gr]?.[0] || stan.drzewo.find(p => 'pien-' + p.id === gr)?.nazwa || '';
async function karta() {
  const s = sesja; let n = null; while (s.i < s.k.length && !(n = await api('/api/karta?guid=' + encodeURIComponent(s.k[s.i])))) s.i++;
  const gora = `<div class="kg"><button class="link" data-c="koniec">‹ Przegląd</button><span class="male">${esc(nazwaGr(s.gr))}, zostało ${(s.k.length - s.i).toLocaleString('pl-PL')}</span><button class="link" data-c="cofnij" ${s.w.length ? '' : 'disabled'}>Cofnij</button></div>`;
  if (!n || s.porcja >= PORCJA) await ekran('przeglad', `<div class="karty">${gora}<div class="pusto"><h1>${n ? 'Porcja gotowa' : 'Ta grupa jest gotowa'}</h1><p>Do kosza: ${s.n.kosz}. Zostawione: ${s.n.zostaw}. Na drzewie: ${s.n.galaz}.</p>${n ? `<button class="gl" data-c="dalej">Następne ${Math.min(PORCJA, s.k.length - s.i)}</button> ` : ''}<button class="zw" data-c="koniec">Zakończ</button></div></div>`);
  else await ekran('przeglad', `<div class="karty">${gora}<article class="karta" id="karta"><small>${esc([n.zrodlo, data(n.utworzono)].filter(Boolean).join(' · '))}</small>${n.tytul ? `<h1>${esc(n.tytul)}</h1>` : ''}<div class="kt">${n.tresc ? naHtml(n.tresc) : '<p class="male">Bez treści</p>'}</div>${n.tagi.length ? `<p class="male">Etykiety: ${esc(n.tagi.map(t => t.trim()).join(', '))}</p>` : ''}${n.podobna ? `<p class="masz"><b>Masz już podobną (${n.podobna.ile}%):</b> ${esc(zdanie(n.podobna.tekst))}</p>` : ''}<button class="link" data-c="otworz">Otwórz i popraw</button></article>
  <div class="kd"><div class="kgal">${n.prop.map((x, i) => `<button class="${i ? 'prop' : 'gl'}" data-gal="${x.id}">${esc(x.nazwa)}</button>`).join('')}<button class="prop" data-c="inna">${n.prop.length ? 'Inny temat' : 'Wybierz temat'}</button></div><div class="kp"><button class="zw kosz" data-c="kosz">Do kosza</button><button class="zw" data-c="pomin">Później</button><button class="zw" data-c="zostaw">Zostaw</button></div></div></div>`);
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
document.addEventListener('click', bezp(async e => {
  const b = e.target.closest?.('[data-ek]'); if (!b) return; if (!stan.gotowe) return pusto(); const c = b.dataset.ek; await zapisz(); powrot = ''; if (c === 'drzewo') { dzialO = ''; return drzewoEkran(); } if (c === 'wyklady') return wykladyEkran(); if (c === 'zbor') return obslugaEkran(); if (c === 'wizyta') return wizytaEkran(''); if (c === 'pasterskie') { paZ = {id: '', q: '', y: 0}; return pasterskieEkran(); } if (c === 'potrzeby') { if (filtr.widok === 'potrzeby') potZ = {q: '', id: '', y: 0, u: potZ.u}; return potrzebyEkran(); } if (c === 'zbiorki') { zbZ = filtr.widok === 'zbiorki' ? {q: '', f: '', id: '', y: 0} : zbZ; return zbiorkiEkran(); } if (c === 'starsi') { stZ = filtr.widok === 'starsi' ? {q: '', id: '', ag: false, y: 0} : {...stZ, ag: false}; return starsiEkran(); } if (c === 'sprawy') { if (filtr.widok === 'sprawy') sprZ = {opis: '', wyb: null, y: 0, wynik: null, nowe: ''}; else sprZ.y = 0; return sprawyEkran(); } if (c === 'zmiany') { if (filtr.widok === 'zmiany') zmZ = {q: '', k: '', y: 0}; return zmianyEkran(); } if (c === 'biblia') { if (filtr.widok === 'biblia') bib = {}; return bibliaEkran(); }
  return listaNotatek();
}));
/* Notatki to lista. Czysta kartka jest pod plusem i pod przyciskiem „Nowa notatka”. */
async function listaNotatek() {
  szeroko(false); await zapisz(); slad = []; powrot = ''; document.body.classList.remove('menu', 'spisT'); filtr = {widok: 'wszystkie'}; $('#szukaj').value = ''; pusto(); bok(); await wczytaj();
}

/* ---- strony tematów ---- */
const zdanie = t => t.length > 420 ? t.slice(0, t.lastIndexOf(' ', 420)) + '…' : t;
const tekstLi = m => m.link ? m.nazwa + (m.zrodlo ? ` (${m.zrodlo})` : '') : m.tekst + (m.zrodlo && !m.tekst.includes(m.zrodlo) ? ` (${m.zrodlo})` : '');
/* Dopisuje myśli do działów strony i zostawia resztę tekstu bez zmian. Zwraca nowy HTML. */
function wstawMysli(html, mysli, gal) {
  const d = document.createElement('div'); d.innerHTML = html; const SL = t => new Set(norm(t).match(/[a-z0-9]{5,}/g)?.map(x => x.slice(0, 6)) || []);
  const zn = new WeakMap(), SE = e => { let x = zn.get(e); if (!x) zn.set(e, x = SL(e.textContent)); return x; }, linki = new Set([...d.querySelectorAll('a[data-note]')].map(e => e.dataset.note));
  const nagl = () => [...d.children].filter(e => SEKCJE.includes(e.textContent.trim()));
  for (const m of mysli) {
    const podt = m.pody?.[gal], h3 = podt && [...d.children].find(e => e.nodeName === 'H3' && e.textContent.trim() === podt.pod && (() => { let x = e; while (x && !SEKCJE.includes(x.textContent.trim())) x = x.previousElementSibling; return !x || x.textContent.trim() === podt.sek; })());
    if (h3) {
      const w = []; for (let e = h3.nextElementSibling; e && !/^H[23]$/.test(e.nodeName) && !SEKCJE.includes(e.textContent.trim()); e = e.nextElementSibling) w.push(e);
      const li = document.createElement('li'); li.textContent = tekstLi(m); let ul = w.filter(e => e.nodeName === 'UL' && e.className !== 'zad').at(-1); if (!ul) { ul = document.createElement('ul'); (w.at(-1) || h3).after(ul); } ul.append(li); continue;
    }
    let h = nagl().find(e => e.textContent.trim() === m.sekcja);
    if (!h) { h = document.createElement('h2'); h.textContent = m.sekcja; const po = nagl().find(e => SEKCJE.indexOf(e.textContent.trim()) > SEKCJE.indexOf(m.sekcja)); po ? po.before(h) : d.append(h); }
    const w = []; for (let e = h.nextElementSibling; e && !SEKCJE.includes(e.textContent.trim()); e = e.nextElementSibling) w.push(e);
    const li = document.createElement('li'); if (m.link) { if (linki.has(m.guid)) continue; linki.add(m.guid); const x = document.createElement('a'); x.dataset.note = m.guid; x.textContent = tekstLi(m); li.append(x); } else if (m.html) li.innerHTML = m.html; else li.textContent = tekstLi(m);
    // Myśl trafia obok najbardziej podobnej w tym samym dziale.
    const a = SL(m.tekst); let naj = 1, obok = null; for (const e of w.flatMap(e => e.nodeName === 'UL' ? [...e.children] : [])) { const b = SE(e), k = [...a].filter(x => b.has(x)).length; if (k > naj) { naj = k; obok = e; } }
    if (obok) { obok.after(li); continue; } let ul = w.filter(e => e.nodeName === 'UL' && e.className !== 'zad').at(-1); if (!ul) { ul = document.createElement('ul'); (w.filter(e => e.textContent.trim()).at(-1) || h).after(ul); } ul.append(li);
  }
  return d.innerHTML;
}
/* Cała notatka na stronie tematu: śródtytuł z jej nazwą, pod nim akapity, a na końcu ↗ do oryginału. Dopisana drugi raz tylko uzupełnia zmiany. */
const akapityN = t => t.split('\n').map(l => l.replace(/^[•☐☑\-–\s]+/, '').replace(/\s+/g, ' ').trim()).filter(Boolean), tytulCal = w => w.nazwa.replace(/[.\s]+$/, '').slice(0, 85);
const gdzieCal = (d, w) => { const a = [...d.querySelectorAll('li a[data-note]')].find(a => a.dataset.note === w.guid && a.textContent.trim() === '↗'), ul = a?.closest('ul'), h = ul?.previousElementSibling; return ul && h?.nodeName === 'H3' ? {ul, h} : null; };
function wstawCala(html, w) {
  const d = document.createElement('div'); d.innerHTML = html; const A = akapityN(w.tekst), li = t => { const e = document.createElement('li'); e.textContent = t; return e; }, znak = ul => { for (const a of ul.querySelectorAll('a[data-note]')) if (a.dataset.note === w.guid) a.remove(); const x = document.createElement('a'); x.dataset.note = w.guid; x.textContent = '↗'; ul.lastElementChild.append(' ', x); };
  const j = gdzieCal(d, w), czysty = e => e.textContent.replace(/\s*↗\s*$/, '').trim();
  if (j) {
    const S = t => new Set(norm(t).match(/[a-z0-9]{4,}/g) || []), wolne = [...j.ul.children].filter(e => !A.includes(czysty(e)));
    for (const t of A) if (![...j.ul.children].some(e => czysty(e) === t)) { const s = S(t), k = wolne.findIndex(e => { const b = S(czysty(e)); return [...b].filter(x => s.has(x)).length > .6 * Math.min(b.size, s.size || 1); }); if (k >= 0) wolne.splice(k, 1)[0].textContent = t; else j.ul.append(li(t)); }
    znak(j.ul); return d.innerHTML;
  }
  const sek = w.sekcja || 'Inne myśli', nagl = [...d.children].filter(e => SEKCJE.includes(e.textContent.trim())); let h = nagl.find(e => e.textContent.trim() === sek);
  if (!h) { h = document.createElement('h2'); h.textContent = sek; const po = nagl.find(e => SEKCJE.indexOf(e.textContent.trim()) > SEKCJE.indexOf(sek)); po ? po.before(h) : d.append(h); }
  let k = h; while (k.nextElementSibling && !SEKCJE.includes(k.nextElementSibling.textContent.trim())) k = k.nextElementSibling;
  const h3 = document.createElement('h3'), ul = document.createElement('ul'); h3.textContent = tytulCal(w); ul.append(...A.map(li)); znak(ul); k.after(h3, ul); return d.innerHTML;
}
function zdejmijCala(html, w) {
  const d = document.createElement('div'); d.innerHTML = html; const j = gdzieCal(d, w); if (!j) throw Error('Ta notatka jest na stronie tematu ułożona inaczej. Popraw ją tam.'); const p = j.h.previousElementSibling; j.h.remove(); j.ul.remove();
  if (p && SEKCJE.includes(p.textContent.trim()) && (!p.nextElementSibling || SEKCJE.includes(p.nextElementSibling.textContent.trim()))) p.remove(); return d.innerHTML;
}
const htmlStrony = async gal => { const g = stan.drzewo.flatMap(p => p.g).find(x => x.id === gal); if (!g?.strona) return ''; const n = await api('/api/notatka?guid=' + encodeURIComponent(g.strona)); return n.html ? oczysc(n.html) : naHtml(n.tresc); };
const jakoTekst = html => { const d = document.createElement('div'); d.innerHTML = html; return naTekst(d); };
const nazwaGal = id => stan.drzewo.flatMap(p => p.g).find(g => g.id === id)?.nazwa || '';
/* ---- nowe z JW Library ---- */
async function rozloz(lista) {
  if (ust.klucz) return aiPraca('nowe', lista.map(x => ({...x, nowa: 1}))); const wpisy = await api('/api/plan', {lista}), G = new Map(); for (const w of wpisy) if (w.stan === 'dopisz') for (const g of w.gale) { if (!G.has(g)) G.set(g, []); G.get(g).push(w); }
  const strony = []; for (const [gal, M] of G) { const html = wstawMysli(await htmlStrony(gal), M, gal); strony.push({gal, html, tresc: jakoTekst(html)}); }
  await zrob('auto_dopisz', {strony, wpisy}); await odswiez(true); await noweEkran('nowe'); if (strony.length) dymek('Dopisano: ' + wpisy.filter(w => w.stan === 'dopisz').length, 1);
}
/* Łączy różne wersje tej samej strony, żeby nie zginęła żadna myśl. */
async function sklej(L) {
  for (const {gal, tresc, html: H} of L) {
    // Z formatowania drugiej strony biorę odnośniki ↗ do całych notatek i pomijam podtytuły.
    const d = document.createElement('div'), F = new Map(), klF = t => t.replace(/[↗•☐☑\s]+/g, ' ').trim(); d.innerHTML = H ? oczysc(H) : ''; for (const e of d.querySelectorAll('li')) F.set(klF(e.textContent), e.innerHTML); const pod = new Set([...d.querySelectorAll('h3')].map(e => klF(e.textContent)));
    let sekcja = 'Inne myśli'; const M = []; for (const l of tresc.split('\n')) { const t = l.replace(/^[•☐☑\s]+/, '').trim(); if (SEKCJE.includes(t)) sekcja = t; else if (t && !pod.has(klF(t))) M.push({tekst: t, zrodlo: '', sekcja, html: F.get(klF(t))}); }
    const B = await api('/api/brak', {gal, mysli: M}); if (!B.length) continue; const html = wstawMysli(await htmlStrony(gal), B); await zrob('auto_dopisz', {cicho: 1, strony: [{gal, html, tresc: jakoTekst(html)}]});
  }
}
/* ---- Biblia: księgi, rozdziały, wersety ---- */
let bib = {};  // k: księga, r: rozdział, moje: tylko wersety z własnymi myślami, y: przewinięcie
/* W rozdziale: same numery wersetów albo tekst. Wybór zostaje zapamiętany. */
const widB = () => { try { return localStorage.widokB || 'nr'; } catch { return 'nr'; } };
async function bibliaEkran() {
  const A = silnik.przyWersetach(), B = await Biblia.wez().catch(() => null), {k, r} = bib, ile = (...p) => A.get(p.join()) || 0, naz = k && (k === 19 ? 'Psalm' : KSIEGI[k - 1]), y = bib.y; bib.y = 0;
  const sumy = f => { const S = new Map(); for (const [x, n] of A) { const g = f(x.split(',').map(Number)); if (g && n) S.set(g, (S.get(g) || 0) + 1); } return S; };
  if (!k) {
    const S = sumy(x => x[0]), kaf = (od, d) => `<div class="kaf ks">${KSIEGI.slice(od, d).map((n, i) => `<button data-k="${od + i + 1}" data-s="${esc(norm(n))}"><b>${esc(n)}</b>${S.get(od + i + 1) ? `<small>${S.get(od + i + 1).toLocaleString('pl-PL')}</small>` : ''}</button>`).join('')}</div>`;
    await ekran('biblia', `<div class="por bib"><h1>Biblia</h1><input id="bi-q" type="search" placeholder="Księga albo werset, np. Mat. 5:3" aria-label="Znajdź księgę albo werset" autocorrect="off" enterkeyhint="go">${B ? '' : BRAK_B()}<p class="male">Liczba mówi, przy ilu wersetach masz już swoje myśli.</p><h2>Pisma Hebrajskie</h2>${kaf(0, 39)}<h2>Pisma Greckie</h2>${kaf(39, 66)}</div>`);
    const skok = () => { const t = $('#bi-q').value.trim(), w = wersetyW(t.replace(/\p{L}/u, l => l.toUpperCase()))[0], m = /^(\d?\s?\p{L}[\p{L}. ]*?)\.?\s*(\d{1,3})$/u.exec(t); if (w && w.W[0] <= (LICZBA_W[w.b - 1][w.c - 1] || 0)) return [w.b, w.c, w]; const g = m && ksiega(m[1][0].toUpperCase() + m[1].slice(1)); return g && LICZBA_W[g - 1][m[2] - 1] ? [g, +m[2]] : null; };
    $('#bi-q').oninput = e => { const q = norm(e.target.value.trim()).replace(/[\d:.,\s]+$/, ''); for (const b of document.querySelectorAll('.ks button')) b.hidden = !!q && !b.dataset.s.includes(q) && ksiega(q[0].toUpperCase() + q.slice(1)) !== +b.dataset.k; };
    $('#bi-q').onkeydown = bezp(async e => { if (e.key !== 'Enter') return; const s = skok(), W = [...document.querySelectorAll('.ks button:not([hidden])')]; if (!s && W.length !== 1) throw Error('Nie ma takiego miejsca w Biblii.'); e.target.blur(); bib = s ? {k: s[0], r: s[1]} : {k: +W[0].dataset.k}; await bibliaEkran(); if (s?.[2]) { doWersu(s[2].W[0]); await pokazWerset(s[2]); } });
  } else if (!r) {
    if (LICZBA_W[k - 1].length === 1) { bib.r = 1; return bibliaEkran(); } const S = sumy(x => x[0] === k && x[1]);
    await ekran('biblia', `<div class="por bib"><button class="link" data-c="ksiegi">‹ Księgi</button><h1>${esc(KSIEGI[k - 1])}</h1><p>Wybierz rozdział.</p><div class="kaf rz1">${LICZBA_W[k - 1].map((_, i) => `<button data-r="${i + 1}"><b>${i + 1}</b>${S.get(i + 1) ? `<small>${S.get(i + 1)}</small>` : ''}</button>`).join('')}</div></div>`);
  } else {
    const n = LICZBA_W[k - 1][r - 1], T = B?.R[k - 1][r - 1].w, jeden = LICZBA_W[k - 1].length === 1, W = Array.from({length: n}, (_, i) => i + 1), moje = W.filter(w => ile(k, r, w)), lista = bib.moje && moje.length ? moje : W, tekstem = widB() === 'tekst';
    const wers = w => { const t = T[w], i = ile(k, r, w); if (t === undefined) return ''; return `${/^\n/.test(t) && !bib.moje || bib.moje ? '<br class="ak">' : ''}<span class="bv${i ? ' ma' : ''}" role="button" tabindex="0" data-v="${w}"><sup>${w}</sup>${esc(t.trim() || '—').replace(/\n/g, '<br>')}${i ? `<b class="ilm" aria-label="Twoje myśli: ${i}">${i}</b>` : ''}</span> `; };
    await ekran('biblia', `<div class="por bib"><button class="link" data-c="${jeden ? 'ksiegi' : 'rozdzialy'}">‹ ${jeden ? 'Księgi' : esc(KSIEGI[k - 1])}</button><h1>${esc(naz)}${jeden ? '' : ' ' + r}</h1><div class="tw"><button data-wid="nr" class="${tekstem ? '' : 'on'}" aria-pressed="${!tekstem}">Numery</button><button data-wid="tekst" class="${tekstem ? 'on' : ''}" aria-pressed="${tekstem}">Tekst</button>${moje.length ? `<button data-m="${bib.moje ? '' : 1}" class="${bib.moje ? 'on' : ''}" aria-pressed="${!!bib.moje}">Z moimi myślami (${moje.length})</button>` : ''}</div><p class="male">Stuknij werset, żeby dodać notatkę${moje.length ? ' albo zobaczyć swoje myśli' : ''}.</p>
    ${tekstem && !T ? BRAK_B() : ''}${tekstem && T ? `<div class="btx">${T[0] && !bib.moje ? `<p class="nadp">${esc(T[0].trim())}</p>` : ''}${lista.map(wers).join('')}</div>` : `<div class="kaf rz1">${lista.map(w => `<button data-v="${w}"><b>${w}</b>${ile(k, r, w) ? `<small>${ile(k, r, w)}</small>` : ''}</button>`).join('')}</div>`}
    <div class="stp">${r > 1 ? `<button class="zw" data-r="${r - 1}">‹ Rozdział ${r - 1}</button>` : ''}${r < LICZBA_W[k - 1].length ? `<button class="zw" data-r="${r + 1}">Rozdział ${r + 1} ›</button>` : ''}</div></div>`);
  }
  if (y) $('#edytor').scrollTop = y;
  const klik = bezp(async e => {
    const b = e.target.closest('button,[data-v]'), x = b?.dataset; if (!b) return;
    if (x.v) { const w = +x.v; return pokazWerset({b: k, c: r, W: [w], nazwa: `${KSIEGI[k - 1]} ${r}:${w}`, ...adres('bible=' + bibl(k, r, w))}); }
    if (x.wid) { try { localStorage.widokB = x.wid; } catch {} } else if (x.m !== undefined) bib.moje = !!x.m; else if (x.k) bib = {k: +x.k}; else if (x.r) bib = {k, r: +x.r}; else if (x.c === 'ksiegi') bib = {}; else if (x.c === 'rozdzialy') bib = {k}; else return; await bibliaEkran();
  });
  $('.bib').onclick = klik; $('.bib').onkeydown = e => { if (e.target.dataset.v && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); klik(e); } };
}
const doWersu = w => { const e = document.querySelector(`.bib [data-v="${w}"]`); if (e) { e.scrollIntoView({block: 'center'}); e.animate?.([{background: '#ffd46b88'}, {background: 'transparent'}], 2200); } };
/* ---- wykłady: szkic i notatki razem ---- */
let szukW = '';
let ileMow = 5;
const nowaMowa = () => { mowaRob = null; mowa = null; mowaZap(); return mowaEkran(); };
let szkiceO = false;
async function wykladyEkran() {
  // Przemówienie zaczęte w starszej wersji Notatnika było tylko jedno i bez listy.
  try { const s = JSON.parse(localStorage.mowa || 'null'); if (s?.tekst && !s.id) { s.id = crypto.randomUUID(); s.kiedy = new Date().toISOString(); await zrob('mowa_zapisz', s); localStorage.mowa = JSON.stringify(s); } } catch {}
  await mowaKol; const Z = silnik.mowy();
  const {szkice: S, moje: M} = await api('/api/szkice'), wiersze = () => { const q = norm(szukW); if (!q && !szkiceO) return `<button class="link" data-szk="1">Pokaż całą listę (${S.length})</button>`; const L = S.filter(s => !q || String(s.nr).startsWith(q) || q.split(' ').every(w => norm(s.tytul).includes(w))); return L.map(s => { const m = M.filter(x => x.nr === s.nr); return `<button class="wiersz" data-nr="${s.nr}"><span><b>${s.nr}. ${esc(s.tytul)}</b>${m.length ? `<small>Masz notatki: ${esc(m.flatMap(x => x.dni.map(data)).join(', '))}</small>` : ''}</span><i>›</i></button>`; }).join('') + (q ? '' : '<button class="link" data-szk="">Zwiń listę</button>') || '<p class="male">Nie ma takiego wykładu.</p>'; };
  await ekran('wyklady', `<div class="por wyk"><h1>Przemówienia</h1><section class="blok"><h2>Moje przemówienia</h2><button class="gl szer" data-c="mowa">Napisz nowe przemówienie</button>
  ${Z.length ? `<h3>Zaczęte</h3>${Z.slice(0, ileMow).map(m => `<div class="zacz"><button class="wiersz" data-mow="${esc(m.id)}"><span><b>${esc(m.tytul || 'Przemówienie')}</b><small>${esc([data(m.kiedy), m.html ? odm(ileSlow(jakoTekst(m.html)), 'słowo', 'słowa', 'słów') : m.wyb.length ? 'wybrane i napisane: ' + m.wyb.length : 'nic jeszcze nie wybrane'].join(' · '))}</small></span></button><button class="iks" data-mu="${esc(m.id)}" aria-label="Usuń z zaczętych: ${esc(m.tytul)}">×</button></div>`).join('')}${Z.length > ileMow ? `<button class="link" data-mw="1">Pokaż wszystkie (${Z.length})</button>` : ''}` : ''}
  </section>${(w => w ? `<section class="blok">${w}</section>` : '')(wygloszH())}
  <section class="blok"><h2>Słucham wykładu</h2><p class="male">Wybierz wykład, a otworzy się miejsce na notatki do każdego punktu.</p>${M.length ? `<h3>Ostatnie notatki</h3>${M.slice(0, 3).map(m => `<button class="wiersz" data-moj="${esc(m.guid)}" data-n="${m.nr}"><span><b>${m.nr}. ${esc(m.tytul)}</b><small>${esc([m.dni.map(data).join(', '), odm(m.ile, 'myśl', 'myśli', 'myśli')].filter(Boolean).join(' · '))}</small></span><i>›</i></button>`).join('')}` : ''}
  ${S.length ? `<h3>Wybierz wykład</h3><input id="wy-q" type="search" placeholder="Numer albo tytuł" aria-label="Znajdź szkic" value="${esc(szukW)}" autocorrect="off"><div id="wy-l">${wiersze()}</div>` : '<p>Lista szkiców pojawi się, gdy wczytasz kopię Notatnika ze szkicami.</p>'}</section></div>`);
  $('#mo-w2').onchange = bezp(async e => { const f = e.target.files[0]; e.target.value = ''; if (f && !await wczytajPrzemowienie(f)) throw Error('To nie jest plik z przemówieniem. Całą kopię wczytasz w „Kopie”.'); });
  if (S.length) $('#wy-q').oninput = e => { szukW = e.target.value; $('#wy-l').innerHTML = wiersze(); };
  $('.wyk').onclick = bezp(async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.szk !== undefined) { szkiceO = !!b.dataset.szk; $('#wy-l').innerHTML = wiersze(); if (!szkiceO) $('#wy-q').scrollIntoView({block: 'center'}); return; } if (b.dataset.c) { if (!mowaRob || mowa) return nowaMowa(); return mowaEkran(); }
    if (b.dataset.wg) return pokazWygl(b.dataset.wg); if (b.dataset.mow) return wrocDoMowy(b.dataset.mow); if (b.dataset.mw) { ileMow = 1e4; return wykladyEkran(); }
    if (b.dataset.mu) { const m = Z.find(x => x.id === b.dataset.mu); return okno(`<h2>Usunąć z zaczętych?</h2><p>„${esc(m.tytul)}” i zaznaczenia znikną z tej listy. Twoje myśli w tematach zostaną.</p>`, 'Usuń', async () => { await zrob('mowa_zapisz', {id: m.id, usun: 1}); if (mowa?.id === m.id) mowa = null; try { if (JSON.parse(localStorage.mowa || 'null')?.id === m.id) localStorage.removeItem('mowa'); } catch {} await wykladyEkran(); }, null, 1); }
    if (b.dataset.moj) return sluchaj(+b.dataset.n, b.dataset.moj); if (b.dataset.nr) { szukW = ''; return sluchaj(+b.dataset.nr); } });
}
async function sluchaj(nr, guid) {
  guid ||= (await api('/api/szkice')).moje.find(x => x.nr === nr)?.guid;
  const sz = await api('/api/szkic?nr=' + nr), w = guid && await api('/api/wyklad?guid=' + encodeURIComponent(guid)); if (!sz) throw Error('Nie ma szkicu tego wykładu.'); const klS = 'szkicW' + nr;
  let U = (w?.uwagi || []).map(u => ({...u})), dzis = new Date().toLocaleDateString('sv'), pkt = U.filter(u => u.d === dzis).at(-1)?.i ?? 0, mowcy = {...w?.mowcy}, kolej = Promise.resolve();
  const uw = i => U.map((u, k) => [u, k]).filter(x => x[0].i === i).map(([u, k], j, L) => `${u.d !== dzis && u.d !== L[j - 1]?.[0].d ? `<small class="kd">${esc([data(u.d), mowcy[u.d]].filter(Boolean).join(', '))}</small>` : u.d === dzis && j && L[j - 1][0].d !== dzis ? '<small class="kd">Dziś</small>' : ''}<textarea class="un" rows="1" data-k="${k}" aria-label="Twoja myśl">${esc(u.t)}</textarea>`).join('');
  const wys1 = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }, odrys = i => { const e = $(`.uwg[data-u="${i}"]`); e.innerHTML = uw(i); e.querySelectorAll('.un').forEach(wys1); };
  const zap = () => { $('#sl-st').textContent = 'Zapisuję…'; const d = {nr, mowcy, uwagi: U.map(u => ({...u}))}; return kolej = kolej.catch(() => {}).then(async () => { if (!guid && !d.uwagi.length) return; const x = await zrob('wyklad', {...d, guid}); guid = x.guid; if ($('#sl-st')) $('#sl-st').textContent = x.reczna ? 'Zapisane na końcu notatki' : 'Zapisane'; }); };
  const wybierz = i => { pkt = i; for (const b of document.querySelectorAll('.slu [data-i]')) b.classList.toggle('on', +b.dataset.i === i); $('#sl-gdzie').textContent = i < 0 ? 'Myśl ogólna' : 'Do punktu: ' + sz.W[i][1]; };
  await ekran('wyklady', `<div class="por slu"><div class="rz"><button class="link" data-c="wroc">‹ Przemówienia</button><span id="sl-st" class="male"></span><button class="link" data-c="kon">Notatka</button></div><h1>${nr}. ${esc(sz.tytul)}</h1><input id="sl-m" placeholder="Mówca (jeśli chcesz)" aria-label="Mówca" value="${esc(mowcy[dzis] || '')}">${sz.dawne.length ? `<p class="male">Wcześniejsze notatki o tym wykładzie:</p>${sz.dawne.map(n => `<button class="wiersz" data-dawna="${esc(n.guid)}"><span><b>${esc(n.tytul)}</b><small>${data(n.kiedy)}</small></span><i>›</i></button>`).join('')}` : ''}
  <div class="szk">${sz.W.map(([p, t], i) => `<button class="p${p}" data-i="${i}">${esc(t)}</button><div class="uwg" data-u="${i}">${uw(i)}</div>`).join('')}<button class="p0" data-i="-1">Myśli ogólne</button><div class="uwg" data-u="-1">${uw(-1)}</div></div>
  <div class="mo2"><button class="zw" data-c="roz">Rozdziel myśli do tematów</button><button class="zw" data-c="mowa">Ułóż przemówienie z tego szkicu</button></div>
  <form class="pisz"><small id="sl-gdzie"></small><div><textarea id="sl-t" rows="1" placeholder="Zapisz myśl" aria-label="Zapisz myśl" enterkeyhint="send"></textarea><button class="gl" aria-label="Dodaj myśl">Dodaj</button></div></form></div>`);
  document.querySelectorAll('.un').forEach(wys1); wybierz(pkt); const t = $('#sl-t'); try { t.value = localStorage[klS] || ''; } catch {} wys1(t);
  const dodaj = async mimo => { const x = t.value.replace(/\s+/g, ' ').trim(); if (!x) return;
    const pow = mimo === true ? null : await api('/api/jestw', {tekst: x, lista: U.map(u => u.t)}); if (pow) { const e = $(`.un[data-k="${pow.k}"]`); e.scrollIntoView({block: 'center'}); e.animate?.([{background: '#ffd46b'}, {background: 'transparent'}], 2200); okno(`<h2>To już masz</h2><p>${esc(pow.t)}</p><p>Jeśli nowa myśl wnosi coś więcej, dopisz ją mimo to.</p>`, 'Dopisz mimo to', async () => dodaj(true)); return false; }
    U.push({i: pkt, t: x, d: dzis}); t.value = ''; try { localStorage.removeItem(klS); } catch {} wys1(t); odrys(pkt); $(`.uwg[data-u="${pkt}"]`).lastElementChild.scrollIntoView({block: 'nearest'}); bezp(zap)(); };
  t.oninput = () => { wys1(t); try { localStorage[klS] = t.value; } catch {} }; t.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); bezp(dodaj)(); } };
  $('.pisz').onsubmit = e => { e.preventDefault(); bezp(dodaj)(); }; $('.pisz .gl').onpointerdown = e => e.preventDefault(); $('#sl-m').onchange = e => { mowcy[dzis] = e.target.value.trim(); if (!mowcy[dzis]) delete mowcy[dzis]; if (guid || U.length) bezp(zap)(); };
  $('.szk').oninput = e => { if (e.target.matches('.un')) wys1(e.target); }; $('.szk').onchange = e => { if (!e.target.matches('.un')) return; const k = +e.target.dataset.k, i = U[k].i, x = e.target.value.replace(/\s+/g, ' ').trim(); if (x) U[k].t = x; else U.splice(k, 1); if (!x) for (const j of new Set([i, ...U.map(u => u.i)])) odrys(j); bezp(zap)(); };
  $('.slu').onclick = bezp(async e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.dawna) { await kolej; await otworz(b.dataset.dawna); powrot = 'wyklady'; return; } if (b.dataset.i !== undefined) { wybierz(+b.dataset.i); return t.focus({preventScroll: true}); } const c = b.dataset.c; if (!c) return; if (t.value.trim() && await dodaj() === false) return; await kolej;
    if (c === 'wroc') { await odswiez(true); return wykladyEkran(); } if (c === 'mowa') { mowaRob = null; return mowaZeSzkicu(sz.tytul, sz.W.map(x => x[1]).join('\n')); } if (!guid) throw Error('Najpierw zapisz jakąś myśl.'); await odswiez(true); await otworz(guid); powrot = 'wyklady'; if (c === 'roz') await rozdziel();
  });
}
/* ---- przemówienie ze szkicu ----
   Każde zaczęte przemówienie zapisuje się samo razem z wyborem i miejscem, więc można mieć ich kilka i wracać do nich. */
let mowa = null; const RODZ = ['Przykład', 'Doświadczenie', 'Perełka', 'Werset', 'Myśl', 'Przysłowie', 'Historia', 'Humor', 'Porównanie', 'Ciekawostka', 'Słowo', 'Figura', 'Wydarzenie', 'Życiorys'];
let mowaKol = Promise.resolve();
const daneMowy = kiedy => ({id: mowa.id, tytul: mowa.tytul, tekst: mowa.tekst, wyb: [...mowa.wyb], poz: mowa.poz || 0, otw: [...mowa.otw], wid: mowa.wid, notatki: mowa.notatki, wst: mowa.wst, zak: mowa.zak, ai: mowa.ai, html: mowa.html, przed: mowa.przed, nie: mowa.nie, ile: mowa.P.filter(p => !p.nag && !p.ogolny && !p.info).length, kiedy: kiedy || new Date().toISOString()});
const mowaZap = () => {
  if (!mowa) { try { localStorage.removeItem('mowa'); } catch {} return; }
  const d = daneMowy();
  try { localStorage.mowa = JSON.stringify(d); } catch {} mowaKol = mowaKol.then(() => zrob('mowa_zapisz', d)).catch(e => dymek(e.message)); return mowaKol;
};
async function wrocDoMowy(id) {
  await mowaKol; const z = silnik.mowy().find(x => x.id === id); if (!z) throw Error('Nie ma już tego przemówienia.'); mowaRob = null; await nowyMowa(z.tytul, z.tekst, z.wyb, z); doMiejscaMowy();
}
const naglowek = p => p.nag || p.ogolny;
/* Ten sam szkic otwarty drugi raz prowadzi do tego, co już jest zaczęte. */
const mowaZeSzkicu = async (tytul, tekst) => { await mowaKol; const z = silnik.mowy().find(x => x.tekst === tekst); return z ? wrocDoMowy(z.id) : nowyMowa(tytul, tekst); };
async function nowyMowa(tytul, tekst, wyb = [], z = {}) {
  tytul ||= tytulSzkicu(tekst); const ile = podzielSzkic(tekst).length; if (!ile) throw Error('W tym szkicu nie ma tekstu.'); if (ile > 150) throw Error('To za dużo jak na jeden szkic. Zostaw tylko tę część, którą chcesz omówić.');
  await przygotuj(); await Biblia.wez().catch(() => null);  // treść podanych wersetów pomaga zrozumieć punkt
  const P = await api('/api/dobierz', {tytul, tekst, nie: z.nie, id: z.id}), W = new Map(), odrz = new Set(z.nie || []); if (z.ai) for (const p of P) if (z.ai[p.t]) p.prop = [...z.ai[p.t], ...p.prop.filter(m => !z.ai[p.t].some(y => y.tekst === m.tekst)).map(m => m.nz ? m : {...m, blisko: 1})];
  if (z.ai) for (const p of P) p.prop = p.prop.filter(m => !odrz.has(m.tekst));
  // Po poprawieniu szkicu zaznaczone myśli idą za swoim punktem. Żadna nie znika, nawet gdy nie pasuje już do niczego.
  const dawne = [];
  for (const [, w] of wyb) { if (w.wlasne) { dawne.push(w); continue; } let p = P[w.i]?.t === w.pkt ? P[w.i] : P.find(p => p.t === w.pkt); if (p && !p.prop.some(m => m.tekst === w.tekst)) p.prop.push({tekst: w.tekst, rodzaj: w.rodzaj, temat: w.temat || ''}); p ||= P.find(p => p.prop.some(m => m.tekst === w.tekst)); if (!p) { p = P.find(p => p.t === w.pkt) || P[Math.min(w.i, P.length - 1)]; p.prop.push({tekst: w.tekst, rodzaj: w.rodzaj, temat: w.temat || ''}); } if (p.info) { p = P.find(x => x.ogolny) || P.find(x => !x.info) || p; if (!p.prop.some(m => m.tekst === w.tekst)) p.prop.push({tekst: w.tekst, rodzaj: w.rodzaj, temat: w.temat || ''}); } W.set(p.i + '|' + w.tekst, {...w, i: p.i, pkt: p.t}); }
  // Własne słowa zostają przy swoim punkcie. Gdy punkt zniknął ze szkicu, dołączają do najbliższego.
  for (const w of dawne) { const p = (P[w.i]?.t === w.pkt ? P[w.i] : P.find(p => p.t === w.pkt)) || P.slice(0, w.i + 1).reverse().find(p => !p.info) || P.find(p => !p.info) || P[0], k = p.i + '|~', o = W.get(k); W.set(k, {i: p.i, pkt: p.t, wlasne: 1, rodzaj: 'Własne', tekst: o ? o.tekst + '\n' + w.tekst : w.tekst}); }
  const html = z.html ? z.dawneP ? przelozKartke(z.html, z.dawneP, P) : z.html : zbudujKartke(P, W, z), przed = z.przed || (!z.html && (dawne.length || z.wst || z.zak || z.notatki) ? {wyb: [...wyb], wst: z.wst, zak: z.zak, notatki: z.notatki} : undefined); for (const [k, w] of W) if (w.wlasne) W.delete(k);
  mowaRob = null; mowa = {html, przed, nie: z.nie || [], id: z.id || crypto.randomUUID(), wid: z.wid || 'wybor', notatki: z.notatki || '', wst: z.wst || '', zak: z.zak || '', otw: new Set(z.otw || (z.poz ? P.slice(0, z.poz + 1).filter(naglowek).slice(-1).map(p => p.t) : [])), poz: z.poz || 0, tytul, tekst, wyb: W, P, wiecej: {}, rodz: '', ai: z.ai}; if (!z.kiedy) mowaZap(); else try { localStorage.mowa = JSON.stringify(daneMowy(z.kiedy)); } catch {} await mowaEkran();
}
/* ---- hasła w szkicu ----
   Kafelek pod punktem otwiera stronę ze wszystkim na ten temat. Zaznaczona myśl trafia do punktu, z którego przyszło hasło. */
const kafleH = p => { p.has ||= silnik.haslaMowy(p.t); return p.has.length ? `<div class="khs">${p.has.map((h, j) => `<button data-h="${p.i}|${j}">${esc(h.nazwa)} ›</button>`).join('')}</div>` : ''; };
const DZIALY_H = [['Perełka', 'Główne myśli'], ['Przykład', 'Przykłady'], ['Doświadczenie', 'Doświadczenia'], ['Werset', 'Co mówi Biblia'], ['Myśl', 'Inne myśli'], ['Przysłowie', 'Przysłowia i powiedzenia'], ['Historia', 'Historie obrazowe'], ['Humor', 'Poczucie humoru']];
let haslo = null, hasloW = null;  // otwarta strona hasła i strona, do której wraca się po przeczytaniu tematu
async function hasloEkran() { if (!haslo || !mowa) return mowaEkran(); return pokazHaslo(haslo); }
async function pokazHaslo(h) {
  h = {wiec: {}, y: 0, ...h}; haslo = h; const {P, wyb} = mowa, bib = h.w && await Biblia.werset(h.w.b, h.w.c, h.w.W[0]).catch(() => null), r = await api('/api/haslo', {q: h.q, w: h.w}), M = r.mysli;
  const gdzie = m => [...wyb].find(([, x]) => !x.wlasne && x.tekst === m.tekst), zazn = t => h.w ? zWersetem(t, h.w) : t.split(/([\p{L}\p{N}]+)/u).map(c => r.pods.some(s => norm(c).startsWith(s) && (s.length > 3 || norm(c).length <= s.length + 3)) ? `<mark>${esc(c)}</mark>` : esc(c)).join('');
  if (!h.w) M.splice(0, M.length, ...silnik.wedlugMowy(M, P[h.i].t)); const poz = j => { const m = M[j], g = gdzie(m); return `<div class="mysl ${g ? 'on' : ''}"><button class="mz" data-d="${j}" role="checkbox" aria-checked="${!!g}"><span class="kw2"></span><span>${zazn(m.tekst)}${padlo(m.tekst)}${g && g[1].i !== h.i ? `<small>Dodana przy: ${esc(g[1].pkt.slice(0, 60))}</small>` : ''}</span></button><button class="link hcz" data-cz="${j}">${esc(m.temat)} ›</button></div>`; };
  const D = DZIALY_H.map(([k, n]) => [k, n, M.map((m, j) => j).filter(j => M[j].rodzaj === k)]).filter(x => x[2].length);
  const tresc = () => D.map(([k, n, L]) => { const ile = 5 + (h.wiec[k] || 0) * 15; return `<section id="ha-${k}"><h2>${n} <small>${L.length}</small></h2>${L.slice(0, ile).map(poz).join('')}${L.length > ile ? `<button class="link" data-hw="${k}">Pokaż więcej (${L.length - ile})</button>` : ''}</section>`; }).join('') || '<p>Nie masz jeszcze myśli na ten temat.</p>';
  const stopka = () => `<button class="gl" data-c="wroc">Wróć do przemówienia</button>`;
  await ekran('haslo', `<div class="por zb hsl"><button class="link" data-c="wroc">‹ Przemówienie</button><h1>${esc(h.nazwa)}</h1>${bib ? `<div class="bwt"><p>${esc(bib.t).replace(/\n/g, '<br>')}</p></div>` : ''}<p>Zaznaczona myśl trafi do punktu: „${esc(P[h.i].t.length > 90 ? P[h.i].t.slice(0, 90) + '…' : P[h.i].t)}”</p>${D.length > 1 ? `<div class="tw">${D.map(([k, n, L]) => `<button data-do="${k}">${n} (${L.length})</button>`).join('')}</div>` : ''}<div id="ha-l">${tresc()}</div>${r.tematy.length ? `<h2>Cały temat</h2>${r.tematy.map(t => `<button class="wiersz" data-tem="${esc(t.strona)}"><span><b>${esc(t.nazwa)}</b></span><i>›</i></button>`).join('')}` : ''}<h2>Szukaj innego hasła</h2><input id="ha-q" type="search" placeholder="Słowo, temat albo werset" aria-label="Szukaj innego hasła" autocorrect="off" enterkeyhint="search"><div class="zbd">${stopka()}</div></div>`);
  $('#edytor').scrollTop = h.y;
  const czytaj = async (guid, m) => { h.y = $('#edytor').scrollTop; await otworz(guid); hasloW = h; powrot = 'haslo'; $('#wroc').textContent = '‹ ' + h.nazwa; $('#wroc').classList.add('zawsze'); const c = m && znajdzWiersz(m.tekst); if (h.w && m) pokazWTekscie(h.w, c); else if (c) { c.scrollIntoView({block: 'center'}); c.animate?.([{background: '#ffd46b88'}, {background: 'transparent'}], 2600); } };
  $('#ha-q').onkeydown = bezp(async e => { if (e.key !== 'Enter') return; const q = e.target.value.trim(), w = wersetZ(q); if (q.length < 3) return; e.target.blur(); await pokazHaslo({i: h.i, ey: h.ey, q, w, nazwa: w ? w.nazwa : q.replace(/\p{L}/u, l => l.toUpperCase())}); });
  $('.hsl').onclick = bezp(async e => {
    const b = e.target.closest('button'), x = b?.dataset; if (!b) return; if (x.c === 'wroc') { haslo = null; await mowaEkran(); $('#edytor').scrollTop = h.ey || 0; return; }
    if (x.do) return document.getElementById('ha-' + x.do).scrollIntoView({block: 'start', behavior: 'smooth'}); if (x.hw) { h.wiec[x.hw] = (h.wiec[x.hw] || 0) + 1; $('#ha-l').innerHTML = tresc(); return; }
    if (x.tem) return czytaj(x.tem); if (x.cz) return czytaj(M[x.cz].guid, M[x.cz]); if (!x.d) return; const m = M[x.d], g = gdzie(m);
    if (g) await zdejmijMysl(g[0]); else { const p = P[h.i]; if (!p.prop.some(y => y.tekst === m.tekst)) p.prop.unshift({guid: m.guid, temat: m.temat, tekst: m.tekst, rodzaj: m.rodzaj}); await wstawMysl(h.i, m); }
     b.closest('.mysl').outerHTML = poz(+x.d); $('.zbd').innerHTML = stopka();
  });
}
/* Znaczenia słów liczą się w tle, gdy nic innego się nie dzieje i nikt nie pisze. */
let grzeje = 0; /* Gdy ktoś wejdzie w przemówienie, zanim to się skończy, ekran nie zamiera, tylko mówi, na co czeka. */
async function przygotuj() { if (silnik._zn && silnik._zn.W === silnik.spisSlow().W) return; const e = $('#dymek'); dymek('Przygotowuję Twoje myśli. To potrwa kilka sekund.'); clearTimeout(e.t); document.body.inert = true; try { const c = new MessageChannel(); await silnik.znaczeniaWTle(() => new Promise(r => { c.port1.onmessage = r; c.port2.postMessage(0); }), 60); c.port1.close(); } finally { document.body.inert = false; e.className = ''; } }
function grzejZnaczenia() { if (matchMedia('(pointer: coarse)').matches) return; const ten = ++grzeje, s = silnik; setTimeout(() => s.znaczeniaWTle(() => new Promise((ok, zle) => { const c = () => ten !== grzeje || s !== silnik ? zle() : document.hidden || document.activeElement?.matches?.('input,textarea,[contenteditable]') ? setTimeout(c, 1500) : ok(); setTimeout(c, 14); })).catch(() => {}), 500); }
let mowaRob = null;  // szkic wpisywany albo poprawiany, jeszcze nieprzeszukany
async function mowaEkran() {
  if (!mowa) { let z = null; try { z = JSON.parse(localStorage.mowa || 'null'); } catch {} if (z) { await nowyMowa(z.tytul, z.tekst, z.wyb, z.id ? z : {}); return doMiejscaMowy(); } }
  if (!mowa || mowaRob) {
    const r = mowaRob || {tytul: '', tekst: ''}, szukaj = async (tyt, t) => { if (!t.trim()) throw Error('Najpierw wklej szkic albo wybierz plik.'); await nowyMowaZ(tyt.trim(), t); };
    const nowyMowaZ = async (tyt, t) => { const W = mowa ? [...mowa.wyb] : []; mowaRob = null; try { mowa ? await nowyMowa(tyt, t, W, {id: mowa.id, otw: [...mowa.otw], wid: mowa.wid, notatki: mowa.notatki, wst: mowa.wst, zak: mowa.zak, ai: mowa.ai, html: mowa.html, przed: mowa.przed, nie: mowa.nie, dawneP: mowa.P}) : await mowaZeSzkicu(tyt, t); if (!mowa.poz) $('#edytor').scrollTop = 0; } catch (e) { mowaRob = {tytul: tyt, tekst: t}; throw e; } };
    await ekran('mowa', `<div class="por mow"><button class="link" id="mo-w">‹ ${mowa ? 'Wróć bez zmian' : 'Przemówienia'}</button><h1>Napisz przemówienie</h1><p>Wklej szkic albo wybierz plik. Sam podzielę go na myśli i do każdej poszukam przykładów, doświadczeń, perełek i wersetów z Twoich tematów.</p><label class="zw szer plikS">Wybierz plik ze szkicem<input type="file" id="mo-p" accept=".pdf,.docx,.rtf,.odt,.txt,.md,.html,.htm,application/pdf,text/plain"></label><p class="male">Word, PDF albo zwykły tekst. Plik zostaje na tym urządzeniu.</p><textarea id="mo-s" rows="10" placeholder="Albo wklej szkic tutaj" aria-label="Szkic">${esc(r.tekst)}</textarea><input id="mo-t" placeholder="Temat (jeśli nie ma go w szkicu)" aria-label="Temat przemówienia" value="${esc(r.tytul)}"><button class="gl szer" id="mo-go">Podziel i znajdź materiał</button></div>`);
    $('#mo-w').onclick = bezp(async () => { const byl = !!mowa; mowaRob = null; return byl ? mowaEkran() : wykladyEkran(); }); $('#mo-go').onclick = bezp(() => szukaj($('#mo-t').value, $('#mo-s').value));
    $('#mo-s').oninput = $('#mo-t').oninput = () => { mowaRob = {tytul: $('#mo-t').value, tekst: $('#mo-s').value}; };
    $('#mo-p').onchange = bezp(async e => { const f = e.target.files[0]; if (!f) return; e.target.value = ''; const t = await szkicZPliku(f); $('#mo-s').value = t; mowaRob = {tytul: '', tekst: t}; $('#mo-t').value = ''; await szukaj('', t); }); return;
  }
  return kartkaEkran();
}
/* ---- jedna notatka, wiele tematów ---- */
let klNowe = 'nowe', rozdziela = false;
/* ---- pomysły na studium ---- */
let stGr = '', stIle = 10;
const ileMysli = n => n ? 'Masz: ' + odm(n, 'myśl', 'myśli', 'myśli') : 'Jeszcze nic nie masz';
async function studiumEkran() {
  const {studia: S, luki: L} = await api('/api/studia'), wol = S.filter(s => !s.stan && !s.guid), zacz = S.filter(s => s.guid || s.stan === 'ok');
  if (stGr === 'z' && !zacz.length) stGr = ''; const rosn = X => [...X].sort((a, b) => a.ile - b.ile);
  // Polecane: na zmianę z każdej grupy, zawsze najpierw to, czego jest najmniej.
  const G = Object.keys(GRUPY_ST).map(g => rosn(wol.filter(s => s.gr === g))), pol = []; for (let i = 0; i < S.length; i++) for (const g of G) if (g[i]) pol.push(g[i]);
  const X = stGr === 'z' ? zacz : stGr ? rosn(wol.filter(s => s.gr === stGr)) : pol;
  const w = s => `<button class="wiersz st" data-s="${s.id}"><span><b>${s.stan === 'ok' ? '✓ ' : ''}${esc(s.tytul)}</b><em>${esc(s.cel)}</em><small>${s.stan === 'ok' ? 'Zrobione · ' : s.guid ? 'Zaczęte · ' : ''}${ileMysli(s.ile)}</small></span><i>›</i></button>`;
  await ekran('studium', `<div class="por stu"><button class="link" data-ws="1">‹ Tematy</button><h1>Pomysły na studium</h1><p>Na górze jest to, o czym masz najmniej myśli.</p><div class="tw">${[['', 'Polecane'], ...Object.entries(GRUPY_ST), ...(zacz.length ? [['z', 'Zaczęte']] : [])].map(([k, n]) => `<button data-gr="${k}" class="${stGr === k ? 'on' : ''}" aria-pressed="${stGr === k}">${n}</button>`).join('')}</div>
  <input id="st-q" type="search" placeholder="Znajdź hasło" aria-label="Znajdź hasło" autocorrect="off"><div id="st-w"></div><div id="st-l">${X.slice(0, stIle).map(w).join('') || '<p>Wszystko z tej grupy masz już zaczęte albo odłożone.</p>'}${X.length > stIle ? `<button class="zw szer" data-wiec="1">Pokaż więcej</button>` : ''}
  ${!stGr && L.length ? `<h2>Czego brakuje w Twoich tematach</h2>${L.map((l, i) => `<button class="wiersz st" data-l="${i}"><span><b>${esc(l.nazwa)}</b><small>${esc([l.brak.length ? 'Brakuje: ' + l.brak.map(b => b === 'Co mówi Biblia' ? 'wersety' : b.toLowerCase()).join(', ') : 'Mało treści', ileMysli(l.ile)].join(' · '))}</small></span><i>›</i></button>`).join('')}` : ''}
  ${S.some(s => s.stan === 'nie') ? '<button class="link" data-przyw="1">Przywróć odłożone pomysły</button>' : ''}</div></div>`);
  $('#st-q').oninput = e => { const q = norm(e.target.value.trim()), W = q ? S.filter(s => q.split(' ').every(x => norm(s.tytul + ' ' + s.cel + ' ' + s.rx.source).includes(x))) : []; $('#st-l').hidden = !!q; $('#st-w').innerHTML = W.map(w).join('') || (q ? '<p class="male">Nie mam takiego hasła.</p>' : ''); };
  $('.stu').onclick = bezp(async e => {
    const b = e.target.closest('button'), x = b?.dataset; if (!b) return; if (x.ws) return drzewoEkran(); if (x.gr !== undefined) { stGr = x.gr; stIle = 10; return studiumEkran(); }
    if (x.wiec) { const y = $('#edytor').scrollTop; stIle += 15; await studiumEkran(); $('#edytor').scrollTop = y; return; }
    if (x.przyw) { for (const s of S) if (s.stan === 'nie') await zrob('studium_stan', {id: s.id}); return studiumEkran(); }
    if (x.s) return pokazPomysl(S.find(s => s.id === x.s)); if (x.l) return pokazLuke(L[x.l]);
  });
}
const doStudium = async (g, tekst) => { $('#okno').close(); await otworz(g); powrot = 'studium'; const c = tekst && znajdzWiersz(tekst); if (c) { c.scrollIntoView({block: 'center'}); c.animate?.([{background: '#ffd46b88'}, {background: 'transparent'}], 2200); } };
async function zacznijStudium(s) {
  const li = a => a.map(t => `<li>${esc(t)}</li>`).join(''), h = `<h2>Co zgłębić</h2><p>${esc(s.cel)}</p><ul>${li(s.pyt)}</ul>${s.wer.length ? `<h2>Wersety</h2><ul>${li(s.wer)}</ul>` : ''}<h2>${ST_MOJE}</h2><p><br></p><h2>${ST_ZROBIE}</h2><ul class="zad">${li([s.prakt])}</ul>`;
  const d = document.createElement('div'); d.innerHTML = h; const r = await zrob('nowa', {tytul: ST_TYT + s.tytul, tresc: naTekst(d), html: h}); if (s.id && s.stan) await zrob('studium_stan', {id: s.id}); await odswiez(true); await doStudium(r.guid);
  const p = [...$('#tresc').querySelectorAll('h2')].find(x => x.textContent === ST_MOJE)?.nextElementSibling; if (p) { $('#tresc').focus({preventScroll: true}); getSelection().collapse(p, 0); p.scrollIntoView({block: 'center'}); }
}
async function pokazPomysl(s) {
  const M = await api('/api/moje?id=' + s.id);
  okno(`<h2>${esc(s.tytul)}</h2><p>${esc(s.cel)}</p><h3>Pytania</h3><ul>${s.pyt.map(p => `<li>${esc(p)}</li>`).join('')}</ul><h3>Przeczytaj w JW Library</h3><div class="wer">${s.wer.map(v => { const w = wersetyW(v)[0]; return w ? `<a href="${esc(w.app)}">${esc(v)}</a>` : esc(v); }).join('')}</div><h3>W praktyce</h3><p>${esc(s.prakt)}</p>
  ${M.length ? `<h3>Co już masz (${s.ile})</h3><div class="wyb">${M.map((m, i) => `<button data-m="${i}">${esc(zdanie(m.tekst))}<small>${esc(m.temat)}</small></button>`).join('')}</div>` : ''}
  <div class="stp"><button class="gl" data-c="start">${s.guid ? 'Otwórz moje studium' : 'Zacznij studium'}</button><button class="zw" data-c="ok">${s.stan === 'ok' ? 'Jeszcze nie skończone' : 'Zrobione'}</button>${s.guid || s.stan ? '' : '<button class="zw" data-c="nie">Nie teraz</button>'}</div>`, null, null, bezp(async e => {
    const b = e.target.closest('button'), x = b?.dataset; if (!b) return; if (x.m) return doStudium(M[x.m].guid, M[x.m].tekst); if (x.c === 'start') return s.guid ? doStudium(s.guid) : zacznijStudium(s);
    if (x.c) { const y = $('#edytor').scrollTop; await zrob('studium_stan', {id: s.id, stan: s.stan === x.c ? '' : x.c}); $('#okno').close(); await studiumEkran(); $('#edytor').scrollTop = y; if (x.c === 'nie') dymek('Odłożone'); }
  })); $('#okno').classList.add('ow'); $('#okno').onclose = () => $('#okno').classList.remove('ow'); $('#okno').scrollTop = 0;
}
function pokazLuke(l) {
  const P = {'Co mówi Biblia': 'Które trzy wersety mówią o tym wprost?', 'Przykłady': 'Kto w Biblii to pokazał, a komu tego zabrakło?', 'Doświadczenia': 'Kto przeżył coś takiego? Poszukaj doświadczenia w publikacjach albo zapytaj kogoś ze zboru.', 'Próby': 'Kiedy jest mi z tym najtrudniej i co wtedy pomaga?'}, pyt = l.brak.map(b => P[b]);
  for (const x of ['Jak opiszę to jednym zdaniem?', P['Przykłady'], P['Próby']]) if (pyt.length < 3 && !pyt.includes(x)) pyt.push(x);
  const s = {tytul: l.nazwa, cel: l.brak.length ? 'Uzupełnij to, czego jeszcze nie ma na stronie tego tematu.' : 'O tym temacie masz na razie niewiele.', pyt, wer: [], prakt: 'Zapisz jedną rzecz, którą zrobisz w tym tygodniu.'}, juz = [...silnik.n.values()].find(n => n.tytul.trim() === ST_TYT + l.nazwa)?.guid;
  okno(`<h2>${esc(l.nazwa)}</h2><p>${esc(s.cel)}</p><ul>${pyt.map(p => `<li>${esc(p)}</li>`).join('')}</ul><div class="stp"><button class="gl" data-c="start">${juz ? 'Otwórz moje studium' : 'Zacznij studium'}</button><button class="zw" data-c="temat">Otwórz temat</button></div>`, null, null, bezp(async e => { const c = e.target.closest('button')?.dataset.c; if (c === 'start') return juz ? doStudium(juz) : zacznijStudium(s); if (c === 'temat') { $('#okno').close(); await doTematu(l.gal); powrot = 'studium'; } }));
}
/* Plik ze znaczeniami słów czyta się dopiero przy pierwszym rozdzielaniu albo szukaniu. Bez niego wszystko działa po staremu. */
let znacz = null; const znaczenia = async () => { if (!znacz) znacz = fetch('slowa.bin').then(r => { if (!r.ok) throw Error('brak'); return r.arrayBuffer(); }).catch(() => { znacz = null; return null; }); const b = await znacz; if (b && !silnik._wek) silnik.wczytajZnaczenia(b); return !!silnik._wek; };
async function rozdziel() {
  const n = akt; if (!n || rozdziela) return; await zapisz(); if (!silnik.n.get(n.guid)?.tresc.trim()) throw Error('Najpierw coś napisz.'); rozdziela = true; document.activeElement?.blur(); const b = $('#rozdziel'); if (b) b.disabled = true;
  try {
    let W = null, ai = 0, uwaga = '';
    if (ust.klucz && !silnik.n.get(n.guid).tytul.startsWith(ST_TYT) && wydano() < ust.limit && !silnik.aiPrywatna(silnik.n.get(n.guid), frazy())) {
      dymek('Claude rozdziela myśli…');
      try { const przed = wydano(); W = await aiRozloz(silnik, {tryb: 'mysl', czeka: [{guid: n.guid}], ile: 1, wpisy: [], koszt: 0}, {u: {klucz: ust.klucz, model: ust.model}, prywatne: frazy(), licz, stop: () => false, zapisz: async () => {}, postep: () => {}}); ai = wydano() - przed; } catch (e) { W = null; uwaga = ' Bez pomocy Claude: ' + e.message; }
    }
    if (!silnik._strI) { dymek('Czytam Twoje tematy…'); await new Promise(r => setTimeout(r, 30)); } await znaczenia(); if (!silnik._wzor) { dymek('Uczę się Twoich tematów…'); await Promise.race([silnik.uczTematy(), new Promise(r => setTimeout(r, 25000))]); } await silnik.indeksStronW(); silnik._werL = await wstawioneW(silnik.n.get(n.guid).tresc);
    const P = W && W.some(w => w.cal) ? null : await api('/api/rozdziel', {guid: n.guid}); if (W) for (const w of W) if (!w.cal && w.tekst) w.prop = [...new Set([...(w.gale || []), ...silnik.tematyMysli(w.tekst, new Map()).map(x => x.g)])].slice(0, 4);
    if (W) for (const w of W) if (w.tekst) w.nowy ||= w.gale?.length ? '' : silnik.zyciowe(w.tekst).find(x => !x.juz)?.nazwa || '';
    if (!W) W = P; else if (P?.[0]?.cal) W.unshift(P[0]); if (!W.length) throw Error('Nie widzę tu myśli do rozdzielenia.');
    const strony = await stronyZ(W); await zrob('auto_dopisz', {strony, wpisy: W, ai, kl: 'rozdz'}); await odswiez(true); await noweEkran('rozdz');
    const d = W.filter(w => w.stan === 'dopisz' && !w.cal).length, c = W.find(w => w.cal && w.gale.length); dymek(([c && 'Notatka: ' + c.gale.map(nazwaGal).join(', '), d && 'Przydzielone myśli: ' + d].filter(Boolean).join('. ') || 'Wybierz temat notatki') + uwaga, strony.length);
  } finally { rozdziela = false; if (b?.isConnected) b.disabled = false; }
}
/* Linijki, które są samą treścią wersetu z Biblii, także te wstawione dawniej bez cudzysłowu. */
async function wstawioneW(t) { const S = new Set(), lit = x => x.toLowerCase().replace(/[^\p{L}]/gu, ''); if (!await Biblia.wez().catch(() => null)) return S; for (const l0 of t.split('\n').slice(0, 400)) { const l = l0.trim(), w = /\d:\d/.test(l) && wersetyW(l)[0]; if (!w || w.i || l.length < w.k + 12) continue; const x = lit(await wersetDoTresci(w)); if (x && lit(l.slice(w.k)) === x) S.add(l); } return S; }
async function noweEkran(kl = klNowe) {
  klNowe = kl; const zN = kl === 'rozdz', o = await api('/api/ostatnie?kl=' + kl); if (!o) return przeglad(); const W = o.wpisy, ile = s => W.filter(w => w.stan === s).length;
  const poz = (w, i) => { const g = w.gale || [], T = [...new Set([...g, ...(w.prop || [])])].filter(nazwaGal), pt = x => w.pody?.[x] ? `<small> › ${esc(w.pody[x].pod)}</small>` : ''; return `<div class="mysl">${w.link ? '<small class="propoz">Dłuższa notatka, na stronie będzie odnośnik do całości</small>' : ''}<p class="nt">${esc(w.link ? w.nazwa : zdanie(w.tekst))}</p><small class="male">${esc([w.zrodlo, ...(w.etyk || [])].filter(Boolean).join(' · '))}</small>${w.pryw ? '<p class="propoz">Prywatna, nie wysłałem jej</p>' : ''}${w.stan === 'jest' ? `<p class="masz"><b>Już jest w „${esc(nazwaGal(w.byla))}”:</b> ${esc(zdanie(w.naj))}</p>` : ''}<div class="mo2">${T.map(x => `<button class="prop ${g.includes(x) ? 'on' : ''}" aria-pressed="${g.includes(x)}" data-t="${x}" data-i="${i}">${g.includes(x) ? '✓' : '+'} ${esc(nazwaGal(x))}${pt(x)}</button>`).join('')}${w.stan === 'bez' && w.nowy ? `<button class="prop" data-nowy="${i}">+ Nowy temat: ${esc(w.nowy)}</button>` : ''}<button class="prop" data-inny="${i}">Inny temat</button></div><div class="mo2">${zN ? '' : `<button class="link" data-org="${esc(w.guid)}">Otwórz notatkę</button>`}${w.link ? `<button class="link" data-mysli="${esc(w.guid)}">Wybierz z niej myśli</button>` : ''}</div></div>`; };
  const zCal = zN && W[0]?.cal, wB = zCal && silnik.n.get(W[0].guid) ? [...new Set(silnik.przyWersie(silnik.n.get(W[0].guid)).map(x => x.nazwa))] : [], chip = (x, i, g) => `<button class="prop ${g.includes(x) ? 'on' : ''}" aria-pressed="${g.includes(x)}" data-t="${x}" data-i="${i}">${g.includes(x) ? '✓' : '+'} ${esc(nazwaGal(x))}</button>`;
  const cal = () => { const w = W[0], g = w.gale, T = [...new Set([...g, ...w.prop])].filter(nazwaGal), k = akapityN(w.tekst).length; return `${wB.length ? `<p class="masz"><b>W Biblii już jest przy:</b> ${esc(wB.slice(0, 8).join(', '))}</p>` : ''}<h2>Cała notatka</h2><p class="male">${g.length ? 'Jest w tym temacie razem, pod śródtytułem „' + esc(tytulCal(w)) + '”.' : `${W.some(x => !x.cal && x.gale?.length) ? 'Myśli są już przydzielone osobno. Jeśli chcesz mieć też całość w jednym temacie, wybierz go.' : 'Wybierz jej temat.'} Trafi tam razem (${odm(k, 'akapit', 'akapity', 'akapitów')}), pod śródtytułem „${esc(tytulCal(w))}”.`}</p><div class="mo2 calT">${T.map(x => chip(x, 0, g)).join('')}${w.nowy && !g.length ? `<button class="prop" data-nowy="0">+ Nowy temat: ${esc(w.nowy)}</button>` : ''}<button class="prop" data-inny="0">Inny temat</button></div>`; };
  const wolna = w => w && !w.cal && !w.link && !(w.gale || []).length && w.stan !== 'krotkie';
  const mys = (w, i) => { if (w.cal || w.stan === 'krotkie') return ''; const c = W[0].gale, g = w.gale || [], T = [...new Set([...g, ...(w.prop || [])])].filter(x => nazwaGal(x) && (g.includes(x) || !c.includes(x))).slice(0, Math.max(3, g.length)); return `<div class="mysl"><p class="nt">${esc(zdanie(w.tekst))}</p>${w.stan === 'jest' ? `<p class="masz"><b>Już jest w „${esc(nazwaGal(w.byla))}”</b></p>` : w.wCal && c.length && !g.length ? `<p class="masz"><b>Jest w „${esc(nazwaGal(c[0]))}”</b> razem z całą notatką</p>` : ''}<div class="mo2">${T.map(x => chip(x, i, g)).join('')}${w.nowy && !g.length && w.nowy !== W[0].nowy && W.findIndex(y => !y.cal && y.nowy === w.nowy && !y.gale?.length) === i ? `<button class="prop" data-nowy="${i}">+ Nowy temat: ${esc(w.nowy)}</button>` : ''}<button class="prop" data-inny="${i}">${T.length ? 'Inny temat' : 'Wybierz temat'}</button></div>${wolna(w) ? `<div class="mo2 dzl">${silnik.zdaniaZ(w.tekst, 1).length > 1 ? `<button class="link" data-dziel="${i}">Podziel</button>` : ''}${wolna(W[i - 1]) ? `<button class="link" data-lacz="${i}">Połącz z poprzednią</button>` : ''}</div>` : ''}</div>`; };
  const pierwszy = w => wolna(w) && w.stan === 'bez' && !w.wCal ? (w.prop || []).find(g => nazwaGal(g) && !W[0].gale.includes(g)) : '', doP = zCal ? W.filter(pierwszy).length : 0;
  const gr = (s, n, op, zw) => ile(s) ? `<details data-gr="${s}" ${zw ? '' : 'open'}><summary><h2>${n} (${ile(s)})</h2></summary>${op ? `<p class="male">${op}</p>` : ''}${W.map((w, i) => w.stan === s ? poz(w, i) : '').join('')}</details>` : '', sc = $('.nowe') ? $('#edytor').scrollTop : 0, otw = $('.nowe') && new Set([...document.querySelectorAll('.nowe details[open]')].map(e => e.dataset.gr));
  if (zCal) await ekran('nowe', `<div class="por zb nowe"><button class="link" data-c="wroc">‹ Notatka</button><h1>${esc(W[0].nazwa)}</h1>${cal()}${W.some((w, i) => mys(w, i)) ? `<h2>Myśli z tej notatki</h2><p class="male">Tematy z ✓ są już przydzielone. Dotknij ✓, żeby zdjąć myśl z tematu, albo +, żeby dodać następny.${o.ai ? ` Koszt: ${dol(o.ai)}.` : ''}</p>${doP > 1 ? `<button class="zw szer" data-pierw="1">Dopisz resztę do pierwszego tematu (${doP})</button>` : ''}${W.map(mys).join('')}` : ''}</div>`);
  else await ekran('nowe', `<div class="por zb nowe"><button class="link" data-c="wroc">${zN ? '‹ Notatka' : '‹ Przegląd'}</button><h1>${zN ? 'Rozdzielone myśli' : o.ai ? 'Co dopisał Claude' : 'Nowe z JW Library'}</h1><p>${W.length ? `Dopisane do tematów: ${ile('dopisz')}. Powtórki: ${ile('jest')}. Bez tematu: ${ile('bez')}. Bez treści: ${ile('krotkie')}.${ile('slabe') ? ` Mniej ważne: ${ile('slabe')}.` : ''}${o.ai ? ` Koszt: ${dol(o.ai)}.` : ''}` : 'Nie ma nowych myśli.'} ${zN ? 'Twoja notatka została bez zmian.' : 'Notatki z JW Library zostały bez zmian.'}</p>
  ${gr('bez', 'Wybierz temat', 'Tu nie mam pewności. Dotknij tematu, a dopiszę pod wskazany podtytuł. Możesz wybrać kilka.')}${gr('dopisz', 'Dopisane', '')}${gr('slabe', 'Mniej ważne', 'Nie dopisałem ich do tematów.', 1)}${gr('jest', 'Powtórki', 'Nie dopisałem ich drugi raz.', 1)}${gr('krotkie', 'Bez treści', 'Pominąłem je.', 1)}</div>`);
  if (otw) for (const e of document.querySelectorAll('.nowe details')) e.open = otw.has(e.dataset.gr); $('#edytor').scrollTop = sc;
  /* Dodaje myśl do tematu albo ją zdejmuje. Jedna myśl może być w kilku tematach. */
  const przelacz = async (i, gal) => {
    const w = W[i], ma = (w.gale || []).includes(gal), strony = []; let html = await htmlStrony(gal);
    if (w.cal) { html = ma ? zdejmijCala(html, w) : wstawCala(html, w); strony.push(html.trim() ? {gal, html, tresc: jakoTekst(html)} : {gal, pusta: 1}); }
    else if (ma) { const d = document.createElement('div'); d.innerHTML = html; const li = [...d.querySelectorAll('li,p')].find(e => e.textContent.trim() === tekstLi(w).trim());
      if (li) { const ul = li.closest('ul'); li.remove(); if (ul && !ul.children.length) { const h = ul.previousElementSibling; ul.remove(); if (h && SEKCJE.includes(h.textContent.trim()) && (!h.nextElementSibling || SEKCJE.includes(h.nextElementSibling.textContent.trim()))) h.remove(); } strony.push(d.textContent.trim() ? {gal, html: d.innerHTML, tresc: naTekst(d)} : {gal, pusta: 1}); } else if (d.textContent.trim()) throw Error('Ta myśl jest już zmieniona na stronie tematu. Popraw ją tam.'); }
    else if (w.stan !== 'jest' && !w.link && !(await api('/api/brak', {gal, mysli: [{tekst: w.tekst}]})).length) { await zrob('auto_dopisz', {kl, strony: [], kiedy: o.kiedy, wpisy: W.map((x, j) => j === i && !(w.gale || []).length ? {...x, stan: 'jest', naj: x.tekst, byla: gal} : x)}); await odswiez(true); await noweEkran(); return dymek('Ta myśl już jest w: ' + nazwaGal(gal)); }
    else { html = wstawMysli(html, [{...w, sekcja: w.sekcja || 'Inne myśli'}], gal); strony.push({gal, html, tresc: jakoTekst(html)}); }
    silnik.zdjete(w.guid, w.cal ? 'cala' : w.tekst, gal, ma); const gale = ma ? w.gale.filter(x => x !== gal) : [...(w.gale || []), gal], et = zN ? null : await api('/api/etucz', {guid: w.guid});
    await zrob('auto_dopisz', {kl, strony, kiedy: o.kiedy, ucz: et ? {et, gal, tak: !ma} : null, wpisy: W.map((x, j) => j === i ? {...x, sekcja: x.sekcja || 'Inne myśli', gale, stan: gale.length ? 'dopisz' : 'bez'} : x)});
    await odswiez(true); await noweEkran(); dymek((ma ? 'Zdjęto z: ' : 'Dopisano do: ') + nazwaGal(gal) + (et && !ma ? `. Zapamiętam to dla etykiety „${et.trim()}”` : ''), 1);
  };
  /* Zmienia tylko podział na tej liście. Notatka i strony tematów zostają bez zmian. */
  const podmien = async (od, ile, T) => { const y = $('#edytor').scrollTop; await zrob('auto_dopisz', {kl, strony: [], kiedy: o.kiedy, wpisy: [...W.slice(0, od), ...T.map(t => silnik.myslNowa(W[od], t)), ...W.slice(od + ile)]}); await odswiez(true); await noweEkran(); $('#edytor').scrollTop = y; };
  const dzielOkno = i => { const Z = silnik.zdaniaZ(W[i].tekst, 1).map(z => z.trim()); okno(`<h2>Podziel myśl</h2><p>Dotknij zdania, od którego zaczyna się nowa myśl.</p><div class="dzO"><p>${esc(Z[0])}</p>${Z.slice(1).map((z, k) => `<button data-od="${k + 1}">${esc(z)}</button>`).join('')}</div>`, null, null, bezp(async e => { const b = e.target.closest('[data-od]'); if (!b) return; $('#okno').close(); await podmien(i, 1, [Z.slice(0, +b.dataset.od).join(' '), Z.slice(+b.dataset.od).join(' ')]); })); };
  $('.nowe').onclick = bezp(async e => { const b = e.target.closest('button'); if (!b) return; const x = b.dataset; if (x.dziel) return dzielOkno(+x.dziel); if (x.lacz) return podmien(+x.lacz - 1, 2, [W[+x.lacz - 1].tekst.replace(/([^.!?…:;,”"])$/, '$1.') + ' ' + W[+x.lacz].tekst]);
    if (x.pierw) { b.disabled = true; const N = W.map(w => { const g = pierwszy(w); return g ? {...w, sekcja: w.sekcja || 'Inne myśli', gale: [g], stan: 'dopisz'} : w; }), strony = await stronyZ(N.filter((w, i) => w !== W[i])); await zrob('auto_dopisz', {kl, strony, kiedy: o.kiedy, wpisy: N}); await odswiez(true); await noweEkran(); return dymek('Dopisano: ' + odm(doP, 'myśl', 'myśli', 'myśli'), 1); } if (x.c === 'wroc') return zN ? otworz(W[0].guid) : przeglad(); if (x.t) return przelacz(+x.i, x.t); if (x.nowy !== undefined) return nowaGalaz((q => ['grzechy', 'postacie', 'zyc'].includes(q) ? 'cechy' : q)(temat((W[+x.nowy].prop || [])[0])?.pien.id), g => (W[+x.nowy].gale || []).includes(g) ? null : przelacz(+x.nowy, g), W[+x.nowy].nowy); if (x.inny !== undefined) return wybierzGalaz(async g => { if ((W[+x.inny].gale || []).includes(g)) return; await przelacz(+x.inny, g); }, null, temat((W[+x.inny].gale || [])[0] || (W[+x.inny].prop || [])[0])?.pien.id, silnik.bliskieT(W[+x.inny])); if (x.mysli) return zbieraj({guid: x.mysli});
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
async function stronyZ(wpisy) { const G = new Map(), strony = []; for (const w of wpisy) if (w.stan === 'dopisz') for (const g of w.gale) { if (!G.has(g)) G.set(g, []); G.get(g).push(w); } for (const [gal, M] of G) { let html = await htmlStrony(gal); const C = M.filter(w => w.cal), R = M.filter(w => !w.cal && !C.some(c => c.guid === w.guid)); for (const w of C) html = wstawCala(html, w); if (R.length) html = wstawMysli(html, R, gal); strony.push({gal, html, tresc: jakoTekst(html)}); await new Promise(r => setTimeout(r)); } return strony; }
async function aiKoniec(W, model) {
  const p = praca, otwarta = akt?.guid, naPracy = filtr.widok === 'praca'; await zapisz(); if (p.znaki > 20000) zapiszAI({stawka: {...ust.stawka, [model]: p.koszt / p.znaki}});
  if ($('#ai-post')) $('#ai-post').textContent = 'Zapisuję na stronach tematów…'; const strony = await stronyZ(W), n = s => W.filter(w => w.stan === s).length; praca = null; await zrob('ai_stan', {praca: null}); await zrob('auto_dopisz', {strony, ai: p.koszt, ...(p.tryb === 'wszystko' ? {} : {wpisy: W})}); await odswiez(true);
  if (p.tryb === 'wszystko') { if (naPracy) await drzewoEkran(); else if (otwarta) await otworz(otwarta); return okno(`<h2>Gotowe</h2><p>Claude przeczytał ${notatek(p.ile)}. Dopisał ${n('dopisz').toLocaleString('pl-PL')} myśli na ${strony.length} stronach tematów. Pominął powtórki (${n('jest')}), mniej ważne (${n('slabe')}) i zapiski bez treści (${n('krotkie')}).</p><p>Oryginały zostały bez zmian. Koszt: ${dol(p.koszt)}.</p><button class="link" id="ai-cof">Cofnij całość</button>`, null, null, bezp(async e => { if (e.target.id === 'ai-cof') { $('#okno').close(); await zrob('cofnij'); await odswiez(true); await drzewoEkran(); dymek('Cofnięto'); } })); }
  if (naPracy) await noweEkran('nowe'); else if (otwarta) await otworz(otwarta); dymek('Claude dopisał: ' + n('dopisz') + (n('jest') ? ', powtórki: ' + n('jest') : ''), strony.length);
}
const pracaPostep = () => { const e = $('#ai-post'); if (!e || !praca) return; const zr = praca.ile - praca.czeka.length, proc = praca.faza === 2 ? 90 + 10 * praca.krok / Math.max(1, praca.kroki) : 90 * zr / Math.max(1, praca.ile); $('#ai-pasek').style.width = proc + '%'; e.textContent = (praca.faza === 2 ? 'Sprawdzam powtórki…' : `Przeczytane: ${zr.toLocaleString('pl-PL')} z ${praca.ile.toLocaleString('pl-PL')}.`) + ' Koszt: ' + dol(praca.koszt) + '.'; };
async function pracaEkran() {
  if (!praca) return przeglad(); await ekran('praca', `<div class="por prac"><button class="link" data-c="wroc">‹ Przegląd</button><h1>${idzie ? 'Claude czyta notatki' : 'Praca zatrzymana'}</h1><div class="post"><span id="ai-pasek"></span></div><p id="ai-post" role="status"></p>${praca.blad ? `<p class="uw">${esc(praca.blad)}</p>` : ''}<p>${idzie ? 'Zostaw Notatnik otwarty. Możesz w tym czasie czytać i pisać.' : 'To, co już przeczytane, jest zapisane. Nic jeszcze nie trafiło na strony tematów.'}</p>${idzie ? '<button class="zw" data-c="stop">Zatrzymaj</button>' : '<button class="gl" data-c="dalej">Dokończ</button> <button class="zw" data-c="ust">Ustawienia</button> <button class="link" data-c="porzuc">Porzuć</button>'}</div>`); pracaPostep();
  $('.prac').onclick = bezp(async e => { const c = e.target.closest('button')?.dataset.c; if (c === 'wroc') return przeglad(); if (c === 'stop') { przerwij = true; e.target.disabled = true; e.target.textContent = 'Zatrzymuję…'; } if (c === 'ust') return aiEkran();
    if (c === 'dalej') { if (!ust.klucz) return aiEkran(); if (praca.granica && praca.koszt >= praca.granica) praca.granica = praca.koszt + Math.max(1, praca.granica / 2); return aiRusz(); }
    if (c === 'porzuc') okno('<h2>Porzucić tę pracę?</h2><p>Notatki zostaną bez zmian. Koszt, który już powstał, nie wróci.</p>', 'Porzuć', async () => { praca = null; await zrob('ai_stan', {praca: null}); await odswiez(true); await przeglad(); }); });
}
let aiZ = '';
async function aiEkran() {
  const ma = !!ust.klucz, L = silnik.aiWszystkie(), zn = silnik.aiZnaki(L), ukr = () => { const P = frazy(); return P.length ? [...silnik.n.values()].filter(n => silnik.aiPrywatna(n, P)).length : 0; };
  await ekran('ai', `<div class="por aiu"><button class="link" data-c="wroc">‹ ${aiZ ? 'Notatki' : 'Przegląd'}</button><h1>Claude</h1><p>Claude czyta nowe notatki i sam dopisuje je do pasujących tematów. Pomija powtórki, także zapisane innymi słowami.</p>
  <h2>Klucz</h2>${ma ? `<p>Klucz jest zapisany na tym urządzeniu (…${esc(ust.klucz.slice(-4))}).</p><button class="zw" data-c="usunk">Usuń klucz</button>` : `<ol><li>Wejdź na <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener">platform.claude.com</a> i załóż konto.</li><li>Doładuj je w części Billing. To osobna płatność, poza abonamentem Claude.</li><li>W części API keys utwórz klucz i wklej go tutaj.</li></ol><input id="ai-klucz" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="sk-ant-…" aria-label="Klucz Claude"><button class="gl" data-c="klucz">Sprawdź i zapisz</button><p class="male">Treść notatek będzie wysyłana do firmy Anthropic. Klucz zostaje tylko tutaj, nie trafia do żadnej kopii. Nikomu go nie pokazuj.</p>`}
  <h2>Prywatne</h2><p>Notatek z tymi etykietami program nigdy nie wyśle. Wpisz jedną w wierszu, wystarczy fragment.</p><textarea id="ai-pryw" rows="4" aria-label="Prywatne etykiety" placeholder="Na przykład:
wizyta pasterska">${esc(ust.prywatne.join('\n'))}</textarea><p class="male" id="ai-ukr">Ukryte notatki: ${ukr()}.</p>
  <h2>Dokładność i koszt</h2><div class="mo2">${Object.entries(AI_MODELE).map(([k, m]) => `<button class="prop ${ust.model === k ? 'on' : ''}" aria-pressed="${ust.model === k}" data-model="${k}">${m.nazwa}<small> ${m.opis}</small></button>`).join('')}</div>
  <p>Limit na miesiąc: <select id="ai-limit" aria-label="Limit kosztów na miesiąc">${[1, 2, 5, 10, 20].map(x => `<option value="${x}" ${x === ust.limit ? 'selected' : ''}>${x} $</option>`).join('')}</select> W tym miesiącu: ${dol(wydano())}.</p>
  ${ma ? `<h2>Dotychczasowe notatki</h2><p>Najpierw wypróbuj na 100 i oceń wynik. Potem Claude może przeczytać wszystkie ${L.length.toLocaleString('pl-PL')} i zebrać z nich najlepsze myśli na stronach tematów.</p><button class="gl" data-c="proba">Wypróbuj na 100 notatkach</button> <button class="zw" data-c="wszystko">Przeczytaj wszystkie</button><p class="male">Szacowany koszt wszystkich: około ${dol(szacunek(zn, L.length))}.</p>` : ''}</div>`);
  $('#ai-pryw').onchange = e => { zapiszAI({prywatne: e.target.value.split('\n').map(x => x.trim()).filter(Boolean)}); const kr = ust.prywatne.filter(x => norm(x).length < 3); $('#ai-ukr').textContent = 'Ukryte notatki: ' + ukr() + '.' + (kr.length ? ' Za krótkie, wpisz co najmniej 3 litery: ' + kr.join(', ') : ''); };
  $('#ai-limit').onchange = e => zapiszAI({limit: +e.target.value});
  $('.aiu').onclick = bezp(async e => {
    const b = e.target.closest('button'); if (!b) return; const c = b.dataset.c; if (c === 'wroc') { if (!aiZ) return przeglad(); aiZ = ''; return listaNotatek(); } if (b.dataset.model) { zapiszAI({model: b.dataset.model}); const sc = $('#edytor').scrollTop; await aiEkran(); $('#edytor').scrollTop = sc; return; }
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
  await ekran('drzewo', `<div class="por zb"><button class="link" data-c="wroc">‹ Tematy</button><h1>${malo ? 'Do których tematów?' : esc(w.gal.nazwa)}</h1>
  <p>${malo ? 'Sprawdziłem, czy masz to już zapisane.' : `Przejrzałem ${notatek(w.notatek)} z tej gałęzi. Na górze są najlepiej zapowiadające się. Zaznacz, co ma trafić na stronę tematu, a perły oznacz gwiazdką.`} </p>${malo ? `<div class="mo2 tem">${[...new Set([...zbior.gale, ...(w.prop || [])])].map(x => `<button class="prop ${zbior.gale.has(x) ? 'on' : ''}" aria-pressed="${zbior.gale.has(x)}" data-t="${x}">${zbior.gale.has(x) ? '✓' : '+'} ${esc(nazwaGal(x))}</button>`).join('')}<button class="prop" data-c="temat">Inny temat</button></div>` : ''}
  ${gr('perla', malo ? 'Nowe myśli' : 'Warte uwagi', '', 99)}${gr('nowe', 'Pozostałe', '', il, 1)}${gr('jest', 'Już to masz', 'Te myśli się powtarzają, więc ich nie zaznaczyłem.', il, !malo)}${gr('slabe', 'Dawne i krótkie', 'Z lat 2017–2019 albo bardzo krótkie.', il, 1)}
  ${w.mysli.length ? '' : '<p class="uw">Nie ma tu jeszcze żadnych myśli.</p>'}<div class="zbd"><button class="gl" data-c="dopisz" ${wyb.size && zbior.gale.size ? '' : 'disabled'}>${malo ? (zbior.gale.size > 1 ? 'Dopisz do ' + zbior.gale.size + ' tematów' : 'Dopisz do tematu') : w.strona ? 'Dopisz do strony' : 'Utwórz stronę tematu'} (${wyb.size})</button></div></div>`);
  if (bylo) { for (const e of document.querySelectorAll('.zb details')) e.open = otw.has(e.dataset.gr); $('#edytor').scrollTop = sc; }
  $('.zb').onchange = e => { const i = e.target.dataset.s; if (i !== undefined) w.mysli[i].sekcja = e.target.value; };
  $('.zb').onclick = bezp(async e => {
    const b = e.target.closest('button'); if (!b) return; const c = b.dataset.c; if (b.dataset.i !== undefined) { const i = +b.dataset.i; wyb.has(i) ? wyb.delete(i) : wyb.add(i); return zbiorEkran(); }
    if (b.dataset.p !== undefined) { const i = +b.dataset.p, m = w.mysli[i]; if (wyb.has(i) && m.sekcja === 'Perły') m.sekcja = m.byla || 'Inne myśli'; else { m.byla = m.sekcja; m.sekcja = 'Perły'; wyb.add(i); } return zbiorEkran(); }
    if (c === 'wroc') return drzewoEkran(); if (c === 'wiecej') { zbior.wiecej++; return zbiorEkran(); } if (c === 'temat') return wybierzGalaz(id => { zbior.gale.add(id); return zbiorEkran(); }, null, temat([...zbior.gale][0] || (w.prop || [])[0])?.pien.id); if (b.dataset.t) { const x = b.dataset.t; zbior.gale.has(x) ? zbior.gale.delete(x) : zbior.gale.add(x); return zbiorEkran(); }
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
function nowaMysl(gal) { okno(`<h2>Dopisz myśl</h2><p>${ust.klucz ? 'Claude sam wybierze tematy i sprawdzi, czy już ją masz.' : 'Sprawdzę, czy już ją masz, i podpowiem temat.'}</p><textarea id="nm" rows="6" aria-label="Twoja myśl" placeholder="Na przykład: Pokorny człowiek chętnie słucha rad"></textarea>${zdjecieH()}`, ust.klucz ? 'Dopisz' : 'Sprawdź', async () => { const tekst = $('#nm').value.trim(); if (!tekst) throw Error('Wpisz myśl.'); $('#okno').close(); if (ust.klucz) await dopiszAI(tekst, gal); else await zbieraj({tekst, gal}); }, null, 1); $('#nm').focus(); const z = $('#nm-z'); if (z) z.onchange = bezp(e => e.target.files[0] && zeZdjecia(e.target.files[0])); }
/* Podczas pisania: czy ta myśl nie jest już zapisana gdzie indziej? */
let tJuz; async function sprawdzJuz() {
  const n = akt, e = $('#juz'); if (!n || !e) return; let w = getSelection().anchorNode; w = w?.nodeType === 3 ? w.parentElement : w; const b = w?.closest?.('#tresc p,#tresc li,#tresc h2,#tresc h3'), t = (b && $('#tresc').contains(b) ? b : $('#tresc')).textContent.trim();
  const W = t.length > 15 ? await api('/api/juz', {tekst: t, guid: n.guid}) : []; if (akt !== n) return; e.hidden = !W.length || e.dataset.nie === t; e.firstChild.textContent = W.length === 1 ? 'Masz już podobną myśl' : 'Masz już podobne myśli: ' + W.length;
  e.lastChild.onclick = () => { e.hidden = true; e.dataset.nie = t; };
  e.firstChild.onclick = () => okno('<h2>Podobne zapisy</h2>' + W.map(x => `<div class="mysl"><p>${esc(zdanie(x.tekst))}</p><small class="male">${esc([x.tytul, x.zrodlo, data(x.kiedy)].filter(Boolean).join(' · '))}</small><button class="link" data-g="${esc(x.guid)}">Otwórz</button></div>`).join(''), null, null, bezp(async v => { const g = v.target.dataset.g; if (g) { $('#okno').close(); await otworz(g); } }));
}

/* ---- start ---- */
const vv = window.visualViewport;  // klawiatura iOS nie może zasłaniać paska edytora; przybliżenie palcami to nie klawiatura
if (vv) { let bylaW = 0; const dop = () => { if (vv.scale > 1.02) return; const k = innerHeight - vv.height > 120, s = document.body.style; document.body.classList.toggle('klaw', k); s.setProperty('--kl', k ? Math.max(0, innerHeight - vv.height - vv.offsetTop) + 'px' : '0px'); s.height = k ? vv.height + 'px' : ''; s.top = k ? vv.offsetTop + 'px' : ''; if (k) { if (scrollY) scrollTo(0, 0); if (Math.abs(vv.height - bylaW) > 1) widacZaraz(); } bylaW = k ? vv.height : 0; }; vv.addEventListener('resize', dop); vv.addEventListener('scroll', dop); addEventListener('orientationchange', () => setTimeout(dop, 350)); }
{ let byl = !!navigator.serviceWorker?.controller; navigator.serviceWorker?.addEventListener('controllerchange', () => { if (byl && (!akt || !akt.guid && !akt.brudna && !akt.mowa) && !$('#okno').open && filtr.widok !== 'przeglad' && !idzie && filtr.widok !== 'ai') location.reload(); else if (byl) dymek('Jest nowa wersja Notatnika.', async () => { await zapisz(); location.reload(); }, 'Odśwież', 9e5); byl = true; }); }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
/* Okno otwarte od rana też ma dostać nową wersję, więc sprawdza ją po każdym powrocie, najwyżej raz na 10 minut. */
{ let kiedySW = Date.now(); document.addEventListener('visibilitychange', () => { if (document.hidden || Date.now() - kiedySW < 6e5) return; kiedySW = Date.now(); navigator.serviceWorker?.getRegistration().then(r => r?.update()).catch(() => {}); }); }
/* Przeglądarka może sama kasować dane stron, gdy brakuje miejsca albo gdy długo się ich nie otwiera. Prośba o trwałe miejsce to wyłącza. */
const trwale = async prosba => { const m = navigator.storage; if (!m?.persisted) return null; try { return await m.persisted() || (prosba && m.persist ? await m.persist() : false); } catch { return null; } };
const trwaleH = async () => { const t = await trwale(true), z = matchMedia('(display-mode:standalone)').matches || navigator.standalone, e = await navigator.storage?.estimate?.().catch(() => null), mb = e?.usage ? ` Zajmuje ${Math.max(1, Math.round(e.usage / 1048576)).toLocaleString('pl-PL')} MB.` : '';
  return `<p class="trw ${t ? 'ok' : ''}" role="status"><b>${t ? 'Notatki są zapisane na stałe' : 'Notatki nie są jeszcze zabezpieczone'}</b>${t ? 'To urządzenie nie skasuje ich samo, nawet gdy zabraknie miejsca.' : z ? 'To urządzenie może je skasować, gdy zabraknie miejsca. Zapisuj kopię co jakiś czas.' : 'Dodaj Notatnik do ekranu początkowego albo do Docka i otwieraj go stamtąd. W zwykłej karcie przeglądarka może je skasować.'}${mb}</p>`; };
function start() {
  return (async () => {
    try { const SQL = initSqlJs({locateFile: f => f}); SQL.catch(() => {}); silnik = new Silnik(null, new MagazynIDB()); await silnik.start(SQL); silnik.SQL = await SQL; setTimeout(() => silnik.mag.archiwum().catch(e => console.error(e)), 8000); history.replaceState(null, ''); await odswiez(); if (stan.gotowe) trwale(true); setTimeout(() => stan.gotowe && silnik.spisSlow().V, 900); grzejZnaczenia(); if (stan.gotowe) await listaNotatek(); else pusto(); praca = silnik.meta('ai_praca') || null; if (praca && ust.klucz && praca.tryb === 'nowe') aiRusz().catch(e => dymek(e.message)); }
    catch (e) { console.error(e); $('#edytor').innerHTML = `<div class="pusto"><h1>Nie udało się otworzyć notatek</h1><p>${esc(e.message)}</p><p>Spróbuj jeszcze raz. Jeśli to nie pomoże, wyłącz i włącz telefon. <b>Nie usuwaj Notatnika z ekranu</b>, bo to skasowałoby notatki z tego urządzenia.</p><button class="gl" id="jeszcze">Spróbuj jeszcze raz</button></div>`; $('#jeszcze').onclick = () => location.reload(); }
  })();
}
// Dwie otwarte karty nadpisywałyby sobie zmiany.
if (navigator.locks) navigator.locks.request('notatnik', {ifAvailable: true}, async l => { if (!l) { $('#edytor').innerHTML = '<div class="pusto"><h1>Notatnik jest już otwarty</h1><p>Zamknij drugą kartę i odśwież tę stronę.</p></div>'; return; } await start(); await new Promise(() => {}); }); else start();
