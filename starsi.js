'use strict';
/* Spotkanie starszych: gotowe tematy ze wskazówkami i linkami, a z zaznaczonych powstaje agenda w PDF. Treść jest tylko w notatkach (meta „starsi”), tu jest sam ekran. */
let stZ = {q: '', kat: '', id: '', ag: false, y: 0};
const starsiStan = () => { try { const s = JSON.parse(localStorage.getItem('starsi')); if (s?.L) return s; } catch {} return {L: [], zbor: '', data: '', uz: {}}; };
const starsiPisz = s => localStorage.setItem('starsi', JSON.stringify(s));
const DATA_PL = d => { const [r, m, k] = d.split('-').map(Number); return r && m && k ? `${k} ${['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'][m - 1]} ${r}` : ''; };
/* Wskazówek dla nadzorców obwodów nie pokazuje się nikomu, więc takie tematy nie wchodzą do agendy ani do PDF. */
const tylkoNO = t => t.z.some(x => /\(tg\)/.test(x[1]));
/* Listy „Czy to robimy?”: co zrobione, osobno dla każdego zboru. */
const zrobSt = (s, t) => (s.zr?.[s.zbor || '']?.[t.id] || []).filter(x => t.z.some(y => y[0] === x));
const zrobStP = (t, f) => { const s = starsiStan(), z = ((s.zr ||= {})[s.zbor || ''] ||= {}); z[t.id] = f(zrobSt(s, t)); if (!z[t.id].length) delete z[t.id]; starsiPisz(s); };
/* Źródło w skrócie, tak jak na jw.org: „w13 15.11 s. 17, ak. 14”. Symbol i strony daje strony.json. */
let STRONY = null;
const wczytajStrony = async () => { if (!STRONY) try { const r = await fetch('strony.json'); if (!r.ok) throw 0; STRONY = new Map(Object.entries(await r.json()).flatMap(([s, L]) => L.map(l => { const [i, z, p, o] = l.split(' '), [a, b] = z.split('-').map(Number); return [i, {s, a, b, o: +o || 0, p: p ? p.split(',').map(Number) : null}]; }))); } catch { STRONY = null; } };
const stronaSt = (w, ak) => { if (!ak || !w.p || ak > w.o) return ''; let k = -1; w.p.forEach((n, i) => { if (n && n <= ak) k = i; }); return k < 0 ? '' : w.a + k; };
const MIESZ = {styczeń: 1, luty: 2, marzec: 3, kwiecień: 4, maj: 5, czerwiec: 6, lipiec: 7, sierpień: 8, wrzesień: 9, październik: 10, listopad: 11, grudzień: 12}, MIESD = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
function skrotZr([, zr, u, sym]) {
  if (/^(Moja wskazówka|Propozycja)/.test(zr)) return null;
  const w = STRONY?.get((u || '').match(/lp-p\/(\d+)/)?.[1]);
  if (w) { const n = +(zr.match(/, akapit (\d+)/) || [])[1] || 0, s = stronaSt(w, n); return n ? [`${w.s}${s ? ' s. ' + s : ''}`, ', ak. ' + n] : [`${w.s} ${w.b > w.a ? `ss. ${w.a}-${w.b}` : 's. ' + w.a}`, '']; }
  const ak = (zr.match(/, (?:akapit|strona) ([\d.]+)/) || [])[1] || '', pp = (zr.match(/podpunkt (\d+)/) || [])[1], nr = ak && ak + (pp ? '.' + pp : ''), g = (b, s = ', ak. ') => [b, nr && s + nr], r2 = zr.match(/(?:^| )(?:19|20)(\d\d)(?=[, ]|$)/)?.[1] || '', mies = MIESZ[zr.match(/, (\p{L}+) \d{4}/u)?.[1]], roz = zr.match(/(?:rozdz\.|lekcja) (\d+)/)?.[1]; let m;
  if (/^Strażnica/.test(zr)) return g(sym || 'w' + r2);
  if (/^„Przebudźcie/.test(zr)) return g(sym || `g ${mies}/${r2}`);
  if (/^Nasza Służba/.test(zr)) return g(`nsk ${mies}/${r2}`);
  if (/^Program zebrań/.test(zr)) return g(`mwb${r2}.${String(mies).padStart(2, '0')}`);
  if (/^„Paście”/.test(zr)) return roz ? g('sfl rozdz. ' + roz) : g(/Polski/.test(zr) ? 'sfl dod. PL' : 'sfl dod. A');
  if (/^„Zorganizowani/.test(zr)) return g('od rozdz. ' + roz);
  if (/Czytanie i nauczanie/.test(zr)) return g('th lekcja ' + roz);
  if (/^„Już zawsze/.test(zr)) return g('lff ' + (roz ? 'lekcja ' + roz : 'dod. ' + zr.match(/dodatek (\d+)/)?.[1]));
  if (/^Biblia, wydanie/.test(zr)) return g('nwtsty ' + zr.split('komentarz do ')[1]);
  if ((m = zr.match(/^(Ogłoszenie|List) z (\d+) (\p{L}+) (\d{4})/u))) return g(`${m[1]} ${m[2]}.${MIESD.indexOf(m[3]) + 1}.${m[4]}`);
  if ((m = zr.match(/\(((?:S|TO)-\d+b?)\)/))) return g(m[1] + (m[1] === 'S-147' ? ` ${mies}.${r2}` : '') + (zr.match(/, (dodatek \p{L})/u) ? ' ' + zr.match(/, (dodatek \p{L})/u)[1] : ''), /, strona/.test(zr) ? ' s. ' : ', ak. ');
  return g(zr.replace(/, akapit.*$/, ''));
}
/* To samo wydanie zbiera się w jedno miejsce: „sfl rozdz. 2, ak. 11, 12”. Każdy akapit ma swój link. */
const skrotySt = Z => { const M = new Map(); for (const q of Z) { const k = skrotZr(q); if (!k) continue; if (!M.has(k[0])) M.set(k[0], new Map()); const n = M.get(k[0]); if (!n.has(k[1])) n.set(k[1], q[2]); } return [...M].map(([b, N]) => { const L = [...N].sort((a, c) => parseFloat(a[0].replace(/^\D+/, '') || 0) - parseFloat(c[0].replace(/^\D+/, '') || 0)); return L.map(([n, u], i) => [i ? n.replace(/^(?:, ak\. | s\. )/, '') : b + n, u]).filter(x => x[0]); }); };
const wersetSt = ([nazwa, b, c, W]) => ({b, c, W, nazwa, ...adres('bible=' + bibl(b, c, W[0]) + (W.length > 1 ? '-' + bibl(b, c, W.at(-1)) : ''))});
async function starsiEkran() {
  const D = silnik.meta('starsi')?.T, z = stZ;
  if (!D) return ekran('starsi', `<div class="por pot"><h1>Spotkanie starszych</h1>${ZBOR_S('starsi')}<p>Tutaj pojawią się tematy na spotkanie starszych i agenda. Wczytaj najnowszą kopię notatek.</p></div>`);
  if (z.ag) return agendaEkran(D); const t = z.id && D.find(x => x.id === z.id); if (t) return starsiTemat(t);
  for (const x of D) x.n ||= norm([x.k, x.t, ...x.z.map(y => y[0]), ...x.b.map(y => y[0])].join(' '));
  await ekran('starsi', `<div class="por pot sta"><h1>Spotkanie starszych</h1>${ZBOR_S('starsi')}<p class="male">Zaznacz tematy. Dotknij nazwy, żeby zobaczyć wskazówki i dodać wersety.</p><input id="po-q" type="search" placeholder="Na przykład: wózek, szkolenie, datki" aria-label="Szukaj tematu" autocorrect="off" value="${esc(z.q)}"><div id="po-l"></div></div>${pasekSt()}`);
  const rys = () => {
    const s = starsiStan(), wyb = new Set(s.L.map(x => x.id)), q = norm(z.q).split(/\s+/).filter(Boolean).map(w => w.length > 4 ? w.slice(0, -1) : w), W = D.filter(x => (q.length || !z.kat || x.k === z.kat) && q.every(w => x.n.includes(w)));
    if (q.length) W.sort((a, b) => q.filter(w => norm(b.t).includes(w)).length - q.filter(w => norm(a.t).includes(w)).length);
    const w = x => `<div class="stw">${tylkoNO(x) ? '<label></label>' : `<label><input type="checkbox" data-z="${esc(x.id)}" aria-label="Dodaj do agendy: ${esc(x.t)}"${wyb.has(x.id) ? ' checked' : ''}></label>`}<button data-p="${esc(x.id)}"><span>${esc(x.t)}${x.l && zrobSt(s, x).length ? `<small>${zrobSt(s, x).length} z ${x.z.length} zrobione</small>` : ''}${s.uz?.[x.id] ? `<small>${esc(s.uz[x.id])}</small>` : ''}</span><i>›</i></button></div>`;
    const dz = [...new Set(W.map(x => x.k))]; $('#po-l').innerHTML = `<p class="male" role="status">${odm(W.length, 'temat', 'tematy', 'tematów')}</p>${!q.length && z.kat ? '<button class="link" data-dz="">‹ Wszystkie działy</button>' : ''}${!q.length && dz.length > 3 ? `<div class="zbk" role="group" aria-label="Działy">${dz.map(k => `<button data-dz="${esc(k)}"><b>${esc(k)}</b><small>${W.filter(x => x.k === k).length}</small></button>`).join('')}</div>` : ''}<div class="dzialy">${[...new Set(W.map(x => x.k))].map(k => `<section><h2>${esc(k)}</h2>${W.filter(x => x.k === k).map(w).join('')}</section>`).join('')}</div>`;
  }; rys(); $('#edytor').scrollTop = z.y;
  $('#po-q').oninput = e => { z.q = e.target.value.trim(); z.y = 0; rys(); };
  $('.sta').onchange = e => { const id = e.target.dataset?.z; if (id) { const t = D.find(x => x.id === id), Z = t.l ? zrobSt(starsiStan(), t) : []; starsiWybierz(id, e.target.checked, x => { x.bez = Z.length < t.z.length ? Z : []; }); pasekSt(true); } };
  $('.sta').onclick = bezp(async e => { const d = e.target.closest('[data-dz]'); if (d) { z.kat = d.dataset.dz; rys(); $('#edytor').scrollTop = 0; return; } const b = e.target.closest('button[data-p]'); if (b) { z.y = $('#edytor').scrollTop; z.id = b.dataset.p; return starsiEkran(); } }); pasekKlik();
}
function starsiWybierz(id, tak, zm) { const s = starsiStan(); let x = s.L.find(y => y.id === id); if (tak && !x) s.L.push(x = {id, min: 5, bez: [], w: []}); if (!tak) s.L = s.L.filter(y => y.id !== id); if (x && zm) zm(x); starsiPisz(s); }
/* Pasek na dole: ile tematów i ile to potrwa. */
function pasekSt(odswiez) {
  const L = starsiStan().L, h = L.length ? `<span>${odm(L.length, 'temat', 'tematy', 'tematów')}, ${L.reduce((a, x) => a + x.min, 0)} min</span><button class="gl" data-ag="1">Agenda spotkania</button>` : '';
  if (odswiez) { const p = $('#sta-p'); p.innerHTML = h; p.hidden = !h; return pasekKlik(); } return `<div id="sta-p" role="status"${h ? '' : ' hidden'}>${h}</div>`;
}
const pasekKlik = () => { const b = $('#sta-p [data-ag]'); if (b) b.onclick = bezp(async () => { if (!stZ.id) stZ.y = $('#edytor').scrollTop; stZ.ag = true; return starsiEkran(); }); };
async function starsiTemat(t) {
  const no = tylkoNO(t), W = t.b.map(wersetSt), s0 = () => starsiStan().L.find(x => x.id === t.id), T = await Promise.all(W.map(w => trescWersetu(w).catch(() => '')));
  const rys = async y => {
    const s = s0(), st = starsiStan(), Z = t.l ? zrobSt(st, t) : [], wAg = x => s && !s.bez.includes(x);
    const punkt = ([x, zr, u], i) => `<article class="stz">${no ? '' : `<label><input type="checkbox" data-${t.l ? 'r' : 'h'}="${i}" aria-label="${t.l ? 'Zrobione' : `Wskazówka ${i + 1} w agendzie`}"${(t.l ? Z.includes(x) : wAg(x)) ? ' checked' : ''}></label>`}<div><p${Z.includes(x) ? ' class="zrob"' : ''}>${esc(x)}</p>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(zr)}</a>` : `<small>${esc(zr)}</small>`}${t.l ? `<button class="stag${wAg(x) ? ' on' : ''}" data-a="${i}" aria-pressed="${!!wAg(x)}">${wAg(x) ? '✓ W agendzie' : '+ Do agendy'}</button>` : ''}</div></article>`;
    await ekran('starsi', `<div class="por pot sta"><button class="link" data-c="wroc">‹ Tematy</button><h1>${esc(t.t)}</h1><p class="male">${esc(t.k)}</p>
      ${t.l ? `<div class="stp"><label>Zbór<input id="st-z" value="${esc(st.zbor || '')}" autocorrect="off" placeholder="Każdy zbór ma osobną listę"></label></div><p role="status">Zaznacz to, co jest zrobione. <b>${Z.length} z ${t.z.length}</b></p>` : no ? '<p>Tylko dla Ciebie. Ten temat nie trafia do agendy ani do PDF.</p>' : `<label class="stt"><input type="checkbox" data-t="1"${s ? ' checked' : ''}> <b>W agendzie</b></label>`}${s ? minutySt(s) : ''}
      <h2>${t.l ? 'Do sprawdzenia' : 'Na co zwrócić uwagę'}</h2>${t.z.map(punkt).join('')}${t.l ? `${Z.length < t.z.length ? '<button class="gl szer" data-c="reszta">Dodaj niezrobione do agendy</button>' : ''}${Z.length ? '<button class="zw szer" data-c="odnowa">Zacznij od nowa</button>' : ''}` : ''}
      ${W.length ? `<h2>${no ? 'Wersety' : 'Wersety do wyboru'}</h2>${W.map((w, i) => `<article class="stz">${no ? '' : `<label><input type="checkbox" data-w="${i}" aria-label="${esc(w.nazwa)} w agendzie"${s?.w.includes(w.nazwa) ? ' checked' : ''}></label>`}<div><button class="wl" data-wi="${i}">${esc(w.nazwa)}</button>${T[i]}</div></article>`).join('')}` : ''}
      <p class="male">Wskazówki to streszczenie wskazanych akapitów. Wybór tematów i wersetów jest opracowaniem.</p></div>${pasekSt()}`);
    if (y) $('#edytor').scrollTop = y; pasekKlik();
    $('.sta').onchange = bezp(async e => {
      const d = e.target.dataset, on = e.target.checked, bylo = !!s0(); if (e.target.id === 'st-z') { const q = starsiStan(); q.zbor = e.target.value.trim(); starsiPisz(q); return rys($('#edytor').scrollTop); } if (e.target.type !== 'checkbox') return;
      if (d.r) { const n = t.z[d.r][0]; zrobStP(t, L => on ? [...L, n] : L.filter(q => q !== n)); return rys($('#edytor').scrollTop); }
      if (d.t) starsiWybierz(t.id, on);
      else starsiWybierz(t.id, true, x => { if (!bylo) x.bez = d.h ? t.z.map(q => q[0]) : []; if (d.h) x.bez = on ? x.bez.filter(q => q !== t.z[d.h][0]) : [...x.bez, t.z[d.h][0]]; else { const n = W[d.w].nazwa; x.w = on ? [...x.w, n] : x.w.filter(q => q !== n); } });
      return rys($('#edytor').scrollTop);
    });
    $('.sta').onclick = bezp(async e => {
      const b = e.target.closest('button'); if (!b) return; if (b.dataset.wi) return pokazWerset(W[b.dataset.wi]); if (b.dataset.c === 'wroc') { stZ.id = ''; return starsiEkran(); }
      const {a, c} = b.dataset, y = $('#edytor').scrollTop, W0 = t.z.map(q => q[0]), byl = !!s0();
      if (a) { starsiWybierz(t.id, true, x => { if (!byl) x.bez = W0; x.bez = x.bez.includes(W0[a]) ? x.bez.filter(q => q !== W0[a]) : [...x.bez, W0[a]]; }); const n = s0(); if (W0.every(q => n.bez.includes(q)) && !n.w.length) starsiWybierz(t.id, false); return rys(y); }
      if (c === 'reszta') { const Z = zrobSt(starsiStan(), t); starsiWybierz(t.id, true, x => { x.bez = Z; }); return rys(y); }
      if (c === 'odnowa') return b.dataset.pewny ? (zrobStP(t, () => []), rys(0)) : void (b.dataset.pewny = 1, b.textContent = 'Na pewno usunąć zaznaczenia? Dotknij jeszcze raz');
      if (b.dataset.m) { starsiWybierz(t.id, true, x => { x.min = Math.max(1, zmMin(x.min, +b.dataset.m)); }); return rys($('#edytor').scrollTop); }
    });
  }; await rys();
}
const zmMin = (m, d) => d > 0 ? (m < 5 ? 5 : m + 5) : m > 5 ? m - 5 : m - 1;
const minutySt = x => `<div class="stm" role="group" aria-label="Czas"><button data-m="-1" data-id="${esc(x.id)}" aria-label="Krócej">−</button><b>${x.min} min</b><button data-m="1" data-id="${esc(x.id)}" aria-label="Dłużej">+</button></div>`;
async function agendaEkran(D) {
  const M = new Map(D.map(t => [t.id, t])); let s = starsiStan(); if (s.L.some(x => !M.has(x.id) || tylkoNO(M.get(x.id)))) { s.L = s.L.filter(x => M.has(x.id) && !tylkoNO(M.get(x.id))); starsiPisz(s); }
  if (!s.L.length) { stZ.ag = false; return starsiEkran(); }
  await ekran('starsi', `<div class="por pot sta"><button class="link" data-c="wroc">‹ Tematy</button><h1>Agenda spotkania</h1><div class="stp"><label>Zbór<input id="st-z" value="${esc(s.zbor || '')}" autocorrect="off"></label><label>Data<input id="st-d" type="date" value="${esc(s.data || '')}"></label></div><p class="male">${odm(s.L.length, 'temat', 'tematy', 'tematów')}, razem ${s.L.reduce((a, x) => a + x.min, 0)} min</p>
    ${s.L.map((x, i) => { const t = M.get(x.id), n = t.z.filter(q => !x.bez.includes(q[0])).length; return `<article><button class="wl" data-p="${esc(x.id)}">${i + 1}. ${esc(t.t)}</button><small>${odm(n, 'wskazówka', 'wskazówki', 'wskazówek')}${x.w.length ? ', ' + odm(x.w.length, 'werset', 'wersety', 'wersetów') : ''}</small><div class="stn">${minutySt(x)}<button data-g="-1" data-id="${esc(x.id)}" aria-label="Wyżej"${i ? '' : ' disabled'}>↑</button><button data-g="1" data-id="${esc(x.id)}" aria-label="Niżej"${i < s.L.length - 1 ? '' : ' disabled'}>↓</button><button data-u="${esc(x.id)}" aria-label="Usuń z agendy">×</button></div></article>`; }).join('')}
    <h2>Gotowa agenda</h2><div class="segT" role="group" aria-label="Wersja agendy">${[['', 'Dla braci'], ['1', 'Dla mnie']].map(([v, n]) => `<button data-wer="${v}" class="${(s.moja || '') === v ? 'on' : ''}" aria-pressed="${(s.moja || '') === v}">${n}</button>`).join('')}</div><p class="male">${s.moja ? 'Pełna: wszystkie wskazówki, wersety i rozwinięte źródła. Zostaje u Ciebie.' : 'Krótka: tylko punkt główny, czas i źródła w skrócie. Podkreślony skrót otwiera źródło.'}</p><button class="gl szer" data-c="kopiuj">Kopiuj z linkami</button><p class="male">Potem wklej do swojego dokumentu. Linki zostaną.</p><div id="st-pdf"></div><button class="zw szer" data-c="czysc">Wyczyść agendę</button></div>`);
  const bylo = async () => { const a = starsiStan(); if (a.moja) return; a.uz ||= {}; for (const x of a.L) a.uz[x.id] = 'Było: ' + ([a.zbor, DATA_PL(a.data || new Date().toLocaleDateString('sv'))].filter(Boolean).join(', ')); starsiPisz(a); };
  oddajPlik($('#st-pdf'), s.moja ? 'Utwórz PDF dla mnie' : 'Utwórz PDF dla braci', async () => { const a = starsiStan(), dane = await agendaPDF(a, M); return {dane, nazwa: `Agenda spotkania${a.data ? ' ' + a.data : ''}${a.moja ? ' (moja wersja)' : ''}.pdf`}; }, bylo);
  const odN = f => { const y = $('#edytor').scrollTop; s = starsiStan(); f(s); starsiPisz(s); return agendaEkran(D).then(() => { $('#edytor').scrollTop = y; }); };
  $('#st-z').onchange = e => odN(a => { a.zbor = e.target.value.trim(); }); $('#st-d').onchange = e => odN(a => { a.data = e.target.value; });
  $('.sta').onclick = bezp(async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, i = s.L.findIndex(x => x.id === (d.id || d.u));
    if (d.c === 'wroc') { stZ.ag = false; stZ.id = ''; return starsiEkran(); } if (d.wer !== undefined) return odN(a => { a.moja = d.wer; }); if (d.p) { stZ.ag = false; stZ.id = d.p; return starsiEkran(); }
    if (d.c === 'kopiuj') {  // Safari wymaga zapisu od razu po dotknięciu, więc treść idzie do schowka jako obietnica
      const w = agendaTekst(starsiStan(), M), bl = (k, typ) => w.then(q => new Blob([q[k]], {type: typ})); await navigator.clipboard.write([new ClipboardItem({'text/html': bl('html', 'text/html'), 'text/plain': bl('tekst', 'text/plain')})]); await bylo(); return dymek('Skopiowano. Wklej do swojego dokumentu');
    }
    if (d.c === 'czysc') return b.dataset.pewny ? odN(a => { a.L = []; }) : void (b.dataset.pewny = 1, b.textContent = 'Na pewno wyczyścić? Dotknij jeszcze raz');
    if (d.m) return odN(a => { a.L[i].min = Math.max(1, zmMin(a.L[i].min, +d.m)); }); if (d.g) return odN(a => { const [x] = a.L.splice(i, 1); a.L.splice(i + +d.g, 0, x); }); if (d.u) return odN(a => { a.L.splice(i, 1); });
  });
}
/* Agenda do wklejenia do własnego dokumentu: bez nagłówka i kroju pisma, żeby przejęła wygląd dokumentu. Linki zostają klikalne. */
async function agendaTekst(s, M) {
  await wczytajStrony(); const H = [], T = [], od = (n, u) => u ? `<a href="${esc(u)}">${esc(n)}</a>` : esc(n);
  for (const [i, x] of s.L.filter(x => !tylkoNO(M.get(x.id))).entries()) {
    const t = M.get(x.id), Z = t.z.filter(q => !x.bez.includes(q[0])), W = t.b.filter(q => x.w.includes(q[0])).map(wersetSt); H.push(`<p><b>${i + 1}. ${esc(t.t)}</b> – ${x.min} min`); T.push(`${i + 1}. ${t.t} – ${x.min} min`);
    if (!s.moja) { const O = [...skrotySt(Z), ...W.map(w => [[w.nazwa, w.url]])]; H.push((O.length ? '<br>' + O.map(K => K.map(([n, u]) => od(n, u)).join(', ')).join(' • ') : '') + '</p>'); T.push(...(O.length ? [O.map(K => K.map(q => q[0]).join(', ')).join(' • ')] : []), ''); continue; }
    H.push('</p><ul>'); for (const [tx, zr, u] of Z) { H.push(`<li>${esc(tx)} (${od(zr, u)})</li>`); T.push(`• ${tx} (${zr})`); }
    for (const w of W) { const V = (await Promise.all(w.W.slice(0, 20).map(async n => [n, await Biblia.werset(w.b, w.c, n)]))).filter(q => q[1]).map(([n, q], _, A) => (A.length > 1 ? n + ' ' : '') + q.t.replace(/\*/g, '')).join(' '); H.push(`<li>${od(w.nazwa, w.url)}${V ? ': ' + esc(V) : ''}</li>`); T.push(`• ${w.nazwa}${V ? ': ' + V : ''}`); }
    H.push('</ul>'); T.push('');
  }
  return {html: H.join(''), tekst: T.join('\n').trim()};
}
/* PDF powstaje tutaj, a nie przez drukowanie, bo wydruk na iPhonie gubi klikalne linki. */
async function agendaPDF(s, M) {
  await wczytajStrony();
  s = {...s, L: s.L.filter(x => !tylkoNO(M.get(x.id)))};
  const F = await (agendaPDF.f ||= fetch('czcionki/agenda.json').then(r => { if (!r.ok) throw Error('Nie udało się wczytać kroju pisma.'); return r.json(); }).catch(e => { agendaPDF.f = null; throw e; })), Z = new Map([...F.z].map((c, i) => [c, [F.g[i], F.w[i]]]));
  const P = [], SZ = 595, WY = 842, L = 54, SR = SZ - 2 * L; let str, y;
  const cz = t => [...String(t).replace(/[‛’‘]/g, '’').replace(/[\s ]+/g, ' ').trim()].filter(c => Z.has(c)).join(''), szer = (t, r) => [...t].reduce((a, c) => a + Z.get(c)[1], 0) * r / 1000, hex = t => [...t].map(c => Z.get(c)[0].toString(16).padStart(4, '0')).join('');
  const nowa = () => { P.push(str = {o: '', a: []}); y = WY - 56; }; nowa();
  const linia = (t, x, yy, r, o = {}) => { str.o += `BT /F ${r} Tf ${o.k || '0.13 0.13 0.13'} rg ${o.b ? `${o.k || '0.13 0.13 0.13'} RG ${(r * .035).toFixed(2)} w 2 Tr` : '0 Tr'} 1 0 0 1 ${x.toFixed(1)} ${yy.toFixed(1)} Tm <${hex(t)}> Tj ET\n`; if (o.u) { const w = szer(t, r); str.o += `${o.k} RG 0.5 w ${x.toFixed(1)} ${(yy - 1.8).toFixed(1)} m ${(x + w).toFixed(1)} ${(yy - 1.8).toFixed(1)} l S\n`; str.a.push([x, yy - 4, x + w, yy + r, o.u]); } };
  const lam = (t, r, w) => { const O = []; let l = ''; for (const s of cz(t).split(' ')) { if (l && szer(l + ' ' + s, r) > w) { O.push(l); l = s; } else l = l ? l + ' ' + s : s; } if (l) O.push(l); return O; };
  const blok = (t, r, o = {}) => { const x = L + (o.x || 0), l = lam(t, r, o.w || SR - (o.x || 0)), h = r * 1.42; if (o.razem && y - h * Math.min(l.length, 4) - o.razem < 60) nowa(); for (const q of l) { if (y - h < 56) nowa(); y -= h; linia(q, x, y, r, o); } y -= o.po || 0; };
  const AK = '0.55 0.11 0.25', SZARY = '0.4 0.4 0.4', razem = s.L.reduce((a, x) => a + x.min, 0);
  blok('Agenda spotkania', 23, {b: 1, po: 3}); blok([s.zbor && 'Zbór: ' + s.zbor, DATA_PL(s.data || ''), s.moja && `Czas: ${razem} min`].filter(Boolean).join('   •   '), 11, {k: SZARY, po: 4}); if (s.moja) blok('Moja wersja, z pełnymi wskazówkami.', 11, {k: SZARY}); y -= s.moja ? 10 : 4;
  for (const [i, x] of s.L.entries()) {
    const t = M.get(x.id), m = `${x.min} min`, r = s.moja ? 14.5 : 13; if (y < 150) nowa(); const yp = y, st = str; blok(`${i + 1}. ${t.t}`, r, {b: 1, w: SR - 60, razem: 60, po: s.moja ? 5 : 0}); const yy = (str === st ? yp : WY - 56) - r * 1.42; linia(m, SZ - L - szer(m, 11.5), yy, 11.5, {k: SZARY});
    if (!s.moja) {
      const O = [...skrotySt(t.z.filter(q => !x.bez.includes(q[0]))), ...t.b.filter(q => x.w.includes(q[0])).map(v => { const w = wersetSt(v); return [[w.nazwa, w.url]]; })], r = 11, h = r * 1.45; let px = L + 14; if (O.length) y -= h;
      for (const [i, K] of O.entries()) for (const [j, [n, u]] of K.entries()) {
        const tx = cz(n), p = j ? ', ' : i ? '   •   ' : '', od = szer(p, r); if (px + od + szer(tx, r) > SZ - L && px > L + 14) { if (y - h < 56) { nowa(); y -= h; } else y -= h; px = L + 14; } else if (p) { linia(p, px, y, r, {k: SZARY}); px += od; }
        linia(tx, px, y, r, u ? {k: AK, u} : {}); px += szer(tx, r);
      }
      y -= 8; continue;
    }
    for (const [tx, zr, u] of t.z.filter(q => !x.bez.includes(q[0]))) { blok('•', 11.5, {razem: 30}); y += 11.5 * 1.42; blok(tx, 11.5, {x: 13, razem: 16, po: 1}); blok(zr, 10.5, {x: 13, k: AK, u, po: 6}); }
    for (const v of t.b.filter(q => x.w.includes(q[0]))) { const w = wersetSt(v), T = (await Promise.all(w.W.slice(0, 20).map(async n => [n, await Biblia.werset(w.b, w.c, n)]))).filter(q => q[1]); blok(w.nazwa, 11.5, {x: 13, k: AK, u: w.url, razem: 30, po: 1}); if (T.length) blok(T.map(([n, q]) => (T.length > 1 ? n + ' ' : '') + q.t.replace(/\*/g, '')).join(' '), 11, {x: 13, k: '0.25 0.25 0.25', po: 6}); else y -= 5; }
    y -= 10;
  }
  P.forEach((p, i) => { str = p; linia(s.moja ? 'Tylko dla mnie' : 'Tylko dla grona starszych', L, 34, 9, {k: SZARY}); const n = `${i + 1} / ${P.length}`; linia(n, SZ - L - szer(n, 9), 34, 9, {k: SZARY}); });
  const E = new TextEncoder(), C = []; let dl = 0; const poz = [], dod = b => { b = typeof b === 'string' ? E.encode(b) : b; C.push(b); dl += b.length; }, ob = (n, ...b) => { poz[n] = dl; dod(`${n} 0 obj\n`); b.forEach(dod); dod('\nendobj\n'); }, ttf = Uint8Array.from(atob(F.ttf), c => c.charCodeAt(0));
  const uni = [...Z].map(([c, [g]]) => `<${g.toString(16).padStart(4, '0')}> <${c.charCodeAt(0).toString(16).padStart(4, '0')}>`), cm = `/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /U def /CMapType 2 def 1 begincodespacerange <0000> <ffff> endcodespacerange\n${Array.from({length: Math.ceil(uni.length / 100)}, (_, i) => { const u = uni.slice(i * 100, i * 100 + 100); return `${u.length} beginbfchar\n${u.join('\n')}\nendbfchar`; }).join('\n')}\nendcmap CMapName currentdict /CMap defineresource pop end end`;
  let nr = 9; const nS = P.map(() => nr++), nT = P.map(() => nr++), nA = P.map(p => p.a.map(() => nr++)), utf = t => 'FEFF' + [...t].map(c => c.charCodeAt(0).toString(16).padStart(4, '0')).join('');
  dod('%PDF-1.5\n'); dod(new Uint8Array([37, 226, 227, 207, 211, 10])); ob(1, '<</Type/Catalog/Pages 2 0 R/Lang(pl)>>'); ob(2, `<</Type/Pages/Count ${P.length}/Kids[${nS.map(n => n + ' 0 R').join(' ')}]>>`);
  ob(3, '<</Type/Font/Subtype/Type0/BaseFont/AAAAAA+NAgenda/Encoding/Identity-H/DescendantFonts[4 0 R]/ToUnicode 7 0 R>>'); ob(4, `<</Type/Font/Subtype/CIDFontType2/BaseFont/AAAAAA+NAgenda/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor 5 0 R/CIDToGIDMap/Identity/DW 500/W[${[...Z.values()].map(([g, w]) => `${g}[${w}]`).join(' ')}]>>`);
  ob(5, `<</Type/FontDescriptor/FontName/AAAAAA+NAgenda/Flags 4/FontBBox[${F.bb.join(' ')}]/ItalicAngle 0/Ascent ${F.asc}/Descent ${F.desc}/CapHeight 720/StemV 80/FontFile2 6 0 R>>`); ob(6, `<</Length ${ttf.length}/Length1 ${ttf.length}>>\nstream\n`, ttf, '\nendstream'); ob(7, `<</Length ${cm.length}>>\nstream\n${cm}\nendstream`); ob(8, `<</Title<${utf('Agenda spotkania')}>/Creator(Notatnik)>>`);
  P.forEach((p, i) => { ob(nS[i], `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${SZ} ${WY}]/Resources<</Font<</F 3 0 R>>>>/Contents ${nT[i]} 0 R/Annots[${nA[i].map(n => n + ' 0 R').join(' ')}]>>`); ob(nT[i], `<</Length ${p.o.length}>>\nstream\n${p.o}\nendstream`); p.a.forEach(([a, b, c, d, u], j) => ob(nA[i][j], `<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${[a, b, c, d].map(v => v.toFixed(1)).join(' ')}]/A<</S/URI/URI(${encodeURI(u).replace(/[()\\]/g, '\\$&')})>>>>`)); });
  const x0 = dl; dod(`xref\n0 ${nr}\n0000000000 65535 f \n${Array.from({length: nr - 1}, (_, i) => String(poz[i + 1]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${nr}/Root 1 0 R/Info 8 0 R>>\nstartxref\n${x0}\n%%EOF`);
  const w = new Uint8Array(dl); let o = 0; for (const b of C) { w.set(b, o); o += b.length; } return w;
}
