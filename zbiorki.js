'use strict';
/* Zbiórki do służby: lista, a każda zbiórka na osobnej stronie do prowadzenia z telefonu. Treść jest tylko w notatkach (meta „zbiorki”), tu jest sam ekran. */
let zbZ = {q: '', f: '', id: '', y: 0};
/* Zmienione i własne zbiórki są zapisane osobno, więc nowa kopia ich nie nadpisze, a do pierwotnej wersji zawsze można wrócić. */
const zbSwoje = () => [...silnik.D.przejrzane].filter(([k]) => k.startsWith('zbm:')).map(x => x[1]), zbSz = new WeakMap();
const zbD = () => { const M = new Map(zbSwoje().map(x => [x.id, x])), T = silnik.meta('zbiorki')?.T || [], J = new Set(T.map(x => x.id)); return !M.size ? T : [...[...M.values()].filter(x => !J.has(x.id)).sort((a, b) => a.id < b.id ? 1 : -1), ...T.map(x => M.get(x.id) || x)]; };
const zbCz = N => (N[1] ? 'pozycje ' : 'pozycja ') + (N[1] ? N.slice(0, -1).join(', ') + ' i ' + N.at(-1) : N[0]);
/* Co odpalić: playlista, numer i nazwa dokładnie takie, jak na niej. Gdy filmu na niej nie ma, mówi to wprost. */
const zbNazwy = s => s[7].map(x => x[1]).join(' + ');
const zbGdzie = s => s[8] ? `Playlista „${s[8]}”` + ((N => N.length ? ', ' + zbCz(N) : '')(s[7].map(x => x[0]).filter(Boolean))) : s[1][0] < 200 ? `Twoja playlista, ${zbCz(s[1])}` : s[1][0] ? 'Nie ma go na Twoich playlistach' : 'Bez playlisty';
/* Wybrane na obsługę: w kolejności dodania, każda z filmami do odtworzenia. */
const KALEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14v15H5zM5 10h14M9 3v4M15 3v4M12 12.500v5M9.500 15h5"/></svg>';
const zbObs = () => zbD().filter(x => silnik.znak('obs', x.id)).sort((a, b) => silnik.D.przejrzane.get('obs:' + a.id) - silnik.D.przejrzane.get('obs:' + b.id));
const obsB = (id, napis) => { const on = silnik.znak('obs', id), n = on ? 'Wybrana na obsługę' : 'Wybierz na obsługę'; return `<button class="znak obsz${on ? ' on' : ''}" data-ob="${esc(id)}" aria-pressed="${on}" aria-label="${n}" title="${n}">${KALEND}${napis ? `<span>${n}</span>` : ''}</button>`; };
const zbFilmy = t => t.s.filter(s => s[0] === 'F').map(s => `<li>${(s[7] || []).length ? s[7].map(([nr, n]) => `<b>${esc(s[8] === 'ZSNO' || !nr ? n : nr + '. ' + n)}</b>`).join('') : `<b>${esc(s[5])}</b>`}<small>${esc(zbGdzie(s))} · ${esc(s[2])}${s[4] ? ' · tylko ' + esc(s[4]) : ''}</small></li>`).join('');
const obsH = L => L.length ? `<p class="male">Filmy do odtworzenia, w tej kolejności.</p>${L.map((x, i) => `<section class="blok obk${silnik.znak('czyt', x.id) ? ' czyt' : ''}"><button class="wiersz" data-w="${esc(x.id)}"><span><b>${i + 1}. ${esc(x.t)}</b><small>${esc(x.k)} · ${x.m}</small></span><i>›</i></button><ol>${zbFilmy(x)}</ol><div class="znaki">${znakB('czyt', x.id, 1).replace('Przeczytane<', 'Użyta<')}<button class="link" data-ob="${esc(x.id)}">Zdejmij z listy</button></div></section>`).join('')}<div class="wstp"><button class="zw" data-obk="kop">Kopiuj listę filmów</button>${L.length > 1 ? '<button class="zw" data-obk="czysc">Wyczyść listę</button>' : ''}</div>` : '<p class="male" role="status">Dotknij kalendarza przy zbiórce, a trafi na tę listę razem z tytułami filmów.</p>';
const zbGl = x => x.s.filter(s => s[0] === 'W' && s[1][0]).map(s => s[1][0]).join('; ');
/* Pełny tekst wersetu z Biblii w aplikacji. Gdy nie jest wczytana, zostaje cytat zapisany przy zbiórce. */
const zbTekst = async ([, b, c, L]) => !b ? '' : (await Promise.all(L.map(n => Biblia.werset(b, c, n)))).filter(Boolean).map(x => x.t.replace(/\*/g, '').replace(/\s*[\u0590-\u05FF]\s*\[[^\]]*\]\s*$/, '').replace(/\s+/g, ' ').trim()).join(' ');
const zbZap = t => { const [a, b] = String(t.m || '').split(':').map(Number), r = 300 - (a * 60 + (b || 0)); return r > 29 ? `Do 5 minut zostaje około ${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}.` : 'Ta zbiórka zajmuje już cały czas, więc werset dodaj zamiast jednego pytania.'; };
async function zbiorkiEkran() {
  const z = zbZ, D = zbD(), t = z.id && D.find(x => x.id === z.id); if (t && !z.ed) return zbiorkaEkran(t);
  if (z.ed) return zbiorkaEdycja(z.ed);
  if (!D.length) return ekran('zbiorki', `<div class="por pot"><h1>Zbiórki</h1>${ZBOR_S('zbiorki')}<p>Tutaj pojawią się zbiórki do służby. Wczytaj najnowszą kopię notatek.</p></div>`);
  for (const x of D) if (!zbSz.has(x)) zbSz.set(x, ' ' + norm([x.k, x.t, x.o, x.g, ...x.s.flatMap(s => s.filter(v => typeof v === 'string')), ...x.s.filter(s => s[0] === 'W').map(s => s[1][0]), ...(x.w || []).flatMap(w => [w[0][0], w[1]])].join(' ')).replace(/[^\p{L}\d]+/gu, ' '));
  await ekran('zbiorki', `<div class="por pot wyd zbi"><h1>Zbiórki</h1>${ZBOR_S('zbiorki')}<p class="male">Każda trwa z odpowiedziami do 5 minut. Zostaje minuta na grupy, teren i modlitwę.</p><input id="po-q" type="search" placeholder="Na przykład: telefon, odwiedziny, strach" aria-label="Szukaj zbiórki" autocorrect="off" value="${esc(z.q)}"><div class="wstp"><button class="zw" data-nz="1">Dodaj własną zbiórkę</button></div><div id="po-l"></div></div>`);
  const jest = {'': () => true, obs: x => silnik.znak('obs', x.id), nowe: x => !silnik.znak('czyt', x.id), ulub: x => silnik.znak('ulub', x.id)}, rys = () => {
    const q = norm(z.q).replace(/[^\p{L}\d]+/gu, ' ').split(/\s+/).filter(Boolean).map(w => ' ' + (w.length > 6 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w)), W = D.filter(x => jest[z.f](x) && (!z.kat || x.k === z.kat) && q.every(w => zbSz.get(x).includes(w)));
    const w = x => `<div class="zycW${silnik.znak('czyt', x.id) ? ' czyt' : ''}"><button class="wiersz" data-w="${esc(x.id)}"><span><b>${esc(x.t)}</b><small>${esc([x.o, zbGl(x), x.m, x.kiedy && !x.wl && 'zmieniona przez Ciebie'].filter(Boolean).join(' · '))}</small>${wizZb(x.id)}</span></button>${obsB(x.id)}${znakB('czyt', x.id)}${znakB('ulub', x.id)}</div>`;
    $('#po-l').innerHTML = `<div class="segT" role="group" aria-label="Które zbiórki">${[['', 'Wszystkie'], ['obs', 'Na obsługę'], ['nowe', 'Nieużyte'], ['ulub', 'Ulubione']].map(([k, n]) => `<button data-f="${k}" class="${z.f === k ? 'on' : ''}" aria-pressed="${z.f === k}">${n}<small>${D.filter(jest[k]).length}</small></button>`).join('')}</div>`
      + (z.kat ? `<button class="link" data-kat="">‹ Wszystkie działy</button>` : z.f || q.length ? '' : `<div class="zbk" role="group" aria-label="Działy">${[...new Set(D.map(x => x.k))].map(k => `<button data-kat="${esc(k)}"><b>${esc(k)}</b><small>${D.filter(x => x.k === k).length}</small></button>`).join('')}</div>`)
      + (z.f === 'obs' ? obsH(zbObs().filter(x => W.includes(x))) : [...new Set(W.map(x => x.k))].map(k => `<section class="blok"><h2>${esc(k)}</h2>${W.filter(x => x.k === k).map(w).join('')}</section>`).join('') || `<p class="male" role="status">${z.f === 'ulub' && !q.length ? 'Dotknij serduszka przy zbiórce, a pojawi się tutaj.' : 'Nie ma tu takiej zbiórki.'}</p>`);
  }; rys(); $('#edytor').scrollTop = z.y;
  $('#po-q').oninput = e => { z.q = e.target.value.trim(); rys(); };
  $('.zbi').onclick = bezp(async e => {
    const x = e.target.closest('button')?.dataset; if (!x || x.znak || x.ek) return; if (x.f !== undefined) { z.f = x.f; return rys(); } if (x.kat !== undefined) { z.kat = x.kat; rys(); $('#edytor').scrollTop = 0; return; }
    if (x.nz) { z.ed = {id: 'zb-w' + Date.now(), k: 'Własne', t: '', o: '', g: '', s: [['O', ''], ['Q', '', ''], ['W', ['', 0, 0, []], '', ''], ['D', '']], z: [], m: '', n: '', wl: 1}; z.y = 0; return zbiorkiEkran(); }
    if (x.ob) { const y = $('#edytor').scrollTop; await zrob('znak', {k: 'obs', id: x.ob, tak: !silnik.znak('obs', x.ob)}); rys(); $('#edytor').scrollTop = y; return; }
    if (x.obk === 'kop') { await navigator.clipboard.writeText(zbObs().map((t, i) => `${i + 1}. ${t.t}\n` + t.s.filter(s => s[0] === 'F').map(s => `   ${s[7]?.length ? s[8] === 'ZSNO' ? zbNazwy(s) : s[7].map(([nr, n]) => (nr ? nr + '. ' : '') + n).join(' + ') : s[5]} (${zbGdzie(s)})`).join('\n')).join('\n\n')); return dymek('Skopiowano'); }
    if (x.obk === 'czysc') { for (const t of zbObs()) await zrob('znak', {k: 'obs', id: t.id, tak: false}); return rys(); }
    if (x.w) { z.y = $('#edytor').scrollTop; z.id = x.w; return zbiorkiEkran(); }
  });
}
async function zbiorkaEkran(t) {
  const G = t.s.filter(s => s[0] === 'W').map(s => s[1]), P = t.w || silnik.meta('zbiorki')?.T.find(x => x.id === t.id)?.w || [], R = [...G, ...P.map(w => w[0])], W = R.map(r => r[1] ? wersetSt(r) : null), X = await Promise.all(R.map(r => zbTekst(r).catch(() => ''))); let wi = 0;
  const krok = s => ({
    O: () => `<p>${esc(s[1])}</p>`, P: () => `<p>${esc(s[1])}</p>`,
    F: () => `<article class="zbf"><small>▶ Odpal film${s[2] ? ' · ' + s[2] : ''}</small>${(s[7] || []).length ? s[7].map(([nr, n]) => `<b>${esc(s[8] === 'ZSNO' || !nr ? n : nr + '. ' + n)}</b>`).join('') : `<b>${esc(s[5])}</b>`}<small>${esc(zbGdzie(s))}</small>${s[8] === 'ZSNO' ? `<small>Film: ${esc(s[5])}</small>` : ''}${s[4] ? `<p>Pokaż tylko ${esc(s[4].replace('–', ' do ').replace(/^/, 'od '))}.</p>` : ''}${s[3] ? `<p>Zwróćmy uwagę: ${esc(s[3])}</p>` : ''}${s[1][0] >= 200 && s[6] ? `<a href="${esc(s[6])}" target="_blank" rel="noopener">Otwórz film</a>` : ''}</article>`,
    Q: () => `<div class="zbq"><p><b>${esc(s[1])}</b></p><p>${esc(s[2])}</p></div>`,
    W: () => { const i = wi++; return `<article class="zbw"><small>Przeczytajmy werset</small>${s[1][1] ? `<button class="wl" data-wi="${i}">${esc(s[1][0])}</button>` : `<b>${esc(s[1][0])}</b>`}${X[i] || s[2] ? `<p>${esc(X[i] || s[2])}</p>` : ''}</article>${s[3] ? `<p>${esc(s[3])}</p>` : ''}`; },
    D: () => s[1] ? `<h2>Na dziś</h2><p>${esc(s[1])}</p>` : '', E: () => s[1] ? `<h2>Na koniec</h2><p>${esc(s[1])}</p>` : ''
  })[s[0]]();
  await ekran('zbiorki', `<div class="por pot wyd zbi zb1"><button class="link" data-c="wroc">‹ Zbiórki</button><h1>${esc(t.t)}</h1><p class="male">${esc([t.o, t.m && `około ${t.m} z odpowiedziami`, t.kiedy && !t.wl && 'zmieniona przez Ciebie'].filter(Boolean).join(' · '))}</p>${wizZb(t.id)}${znakiH(t.id).replace('Przeczytane<', 'Użyta<').replace('<div class="znaki">', '<div class="znaki">' + obsB(t.id, 1))}
    <p class="zbg">${esc(t.g)}</p>${t.s.map(krok).join('')}
    ${P.length ? `<section class="blok zbp"><h2>Jeśli starczy czasu</h2><p class="male">${zbZap(t)} Propozycje wersetów, wybierz najwyżej jeden.</p>${P.map((w, i) => `<div><small>${w[2] === 'r' ? 'Do rozmowy na terenie' : 'Dla nas, na zbiórkę'}</small><button class="wl" data-wi="${G.length + i}">${esc(w[0][0])}</button>${X[G.length + i] ? `<p>${esc(X[G.length + i])}</p>` : ''}<p>${esc(w[1])}</p></div>`).join('')}</section>` : ''}
    <div class="wstp"><button class="gl" data-c="edytuj">Zmień tekst</button><button class="zw" data-c="kopiuj">Kopiuj tekst</button>${t.kiedy && !t.wl ? '<button class="zw" data-c="pierw">Przywróć pierwotną wersję</button>' : ''}${t.wl ? '<button class="zw" data-c="usun">Usuń zbiórkę</button>' : ''}</div><p class="male">${t.n ? esc(t.n) + '<br>' : ''}${t.z.map(([n, u]) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>` : esc(n)).join('<br>')}</p>
    <p class="male">${t.wl ? '' : 'Treść scen pochodzi z filmów. Obrazy z życia, pytania, możliwe odpowiedzi, przejścia i czasy to propozycja, nie z publikacji.'}</p></div>`);
  $('.zbi').onclick = bezp(async e => {
    const x = e.target.closest('button')?.dataset; if (!x || x.znak) return; if (x.ob) { await zrob('znak', {k: 'obs', id: x.ob, tak: !silnik.znak('obs', x.ob)}); const y = $('#edytor').scrollTop; await zbiorkaEkran(t); $('#edytor').scrollTop = y; return; } if (x.wi) return pokazWerset(W[x.wi]); if (x.c === 'wroc') { zbZ.id = ''; if (zbZ.wiz) { zbZ.wiz = 0; return wizytaEkran(); } return zbiorkiEkran(); }
    if (x.c === 'edytuj') { zbZ.ed = structuredClone(t); return zbiorkiEkran(); }
    if (x.c === 'pierw' || x.c === 'usun') return okno(x.c === 'usun' ? `<h2>Usunąć zbiórkę?</h2><p>„${esc(t.t)}” zniknie na zawsze.</p>` : '<h2>Przywrócić pierwotną wersję?</h2><p>Twoje zmiany w tej zbiórce znikną.</p>', x.c === 'usun' ? 'Usuń' : 'Przywróć', async () => { await zrob('zbiorka_zapisz', {id: t.id}); if (x.c === 'usun') { await zrob('znak', {k: 'obs', id: t.id, tak: false}); zbZ.id = ''; } await zbiorkiEkran(); });
    if (x.c === 'kopiuj') { await navigator.clipboard.writeText([t.t, t.g, ...t.s.map(s => ({F: () => `[Film: ${s[7]?.length && s[8] !== 'ZSNO' ? zbNazwy(s) : s[5]} (${zbGdzie(s)}), ${s[2]}${s[4] ? ', pokaż ' + s[4] : ''}] ${s[3]}`, Q: () => `${s[1]}\n(${s[2]})`, W: () => `${s[1][0]}: ${s[2]}. ${s[3]}`, D: () => 'Na dziś: ' + s[1]})[s[0]]?.() ?? s[1]), ...(P.length ? ['Jeśli starczy czasu:\n' + P.map(w => `${w[0][0]} (${w[2] === 'r' ? 'do rozmowy' : 'dla nas'}): ${w[1]}`).join('\n')] : [])].join('\n\n')); return dymek('Skopiowano'); }
  });
}
/* Zmienianie i pisanie zbiórki. Każda część to osobne pole, a wszystko zapisuje się samo. */
const ZB_CZ = {O: ['Początek', [[1, 'Tekst']]], P: ['Tekst', [[1, 'Tekst']]], F: ['Film', [['n', 'Tytuł filmu, taki jak na playliście'], [8, 'Playlista'], [2, 'Czas trwania, na przykład 1:20'], [4, 'Tylko fragment, na przykład 0:30–1:10'], [3, 'Na co zwrócić uwagę']]], Q: ['Pytanie', [[1, 'Pytanie'], [2, 'Możliwa odpowiedź']]], W: ['Werset', [['w', 'Werset, na przykład Jakuba 1:19'], [2, 'Tekst wersetu'], [3, 'Myśl do wersetu']]], D: ['Na dziś', [[1, 'Tekst']]], E: ['Na koniec', [[1, 'Tekst']]]};
const zbPuste = k => ({F: ['F', [], '', '', '', '', '', [], ''], Q: ['Q', '', ''], W: ['W', ['', 0, 0, []], '', '']})[k] || [k, ''];
const zbDaj = (s, p) => p === 'n' ? s[7]?.length ? s[7].map(([nr, n]) => (nr ? nr + '. ' : '') + n).join('\n') : s[5] : p === 'w' ? s[1][0] : s[p] || '';
function zbWstaw(s, p, v) {
  if (p === 'n') { const L = v.split('\n').map(x => x.trim()).filter(Boolean).map(x => { const m = /^(\d{1,3})\.\s+(.+)$/.exec(x); return m ? [+m[1], m[2]] : [0, x]; }); s[7] = L; s[1] = L.map(x => x[0]).filter(Boolean); if (!s[5] || !s[6]) s[5] = L.map(x => x[1]).join(' + '); return; }
  if (p === 'w') { const x = wersetyW(zDuzej(v.trim()))[0]; s[1] = x ? [x.nazwa, x.b, x.c, x.W] : [v.trim(), 0, 0, []]; return; } s[p] = v;
}
async function zbiorkaEdycja(t) {
  const wlasna = !!t.wl; let czek = 0, cof = null, kol = Promise.resolve(); const pelna = () => !!(t.t.trim() || t.g.trim() || t.s.some(s => zbDaj(s, s[0] === 'F' ? 'n' : s[0] === 'W' ? 'w' : 1).trim()));
  const zap = () => { clearTimeout(czek); if (!pelna()) return kol; t.t = t.t.trim() ? t.t : 'Zbiórka bez tytułu'; t.kiedy = new Date().toISOString(); const kopia = structuredClone(t); return kol = kol.then(() => zrob('zbiorka_zapisz', {id: t.id, z: kopia})); };
  const pole = (n, a, v, ma) => `<label><span>${n}</span><textarea rows="1" ${a}${ma ? ` placeholder="${ma}"` : ''}>${esc(v)}</textarea></label>`;
  const rys = () => {
    $('#zbe').innerHTML = t.s.map((s, i) => `<section class="blok" data-i="${i}"><div class="zbeg"><h2>${ZB_CZ[s[0]][0]}</h2><button data-r="gora" aria-label="Przesuń wyżej"${i ? '' : ' disabled'}>↑</button><button data-r="dol" aria-label="Przesuń niżej"${i < t.s.length - 1 ? '' : ' disabled'}>↓</button><button data-r="usun" aria-label="Usuń tę część">×</button></div>${ZB_CZ[s[0]][1].map(([p, n]) => pole(n, `data-p="${p}"`, zbDaj(s, p))).join('')}${s[0] === 'W' ? '<p class="male" data-info></p>' : ''}</section>`).join('')
      + `<section class="blok"><h2>Dodaj część</h2><div class="wstp">${['P', 'Q', 'W', 'F', 'D', 'E'].map(k => `<button class="zw" data-dod="${k}">${ZB_CZ[k][0]}</button>`).join('')}${cof ? '<button class="link" data-cof="1">Przywróć usuniętą część</button>' : ''}</div></section>`;
    for (const x of document.querySelectorAll('.zbe textarea')) zbWys(x);
  };
  await ekran('zbiorki', `<div class="por pot wyd zbi zbe"><button class="link" data-c="gotowe">‹ Gotowe</button><h1>${wlasna ? 'Własna zbiórka' : 'Zmień zbiórkę'}</h1><p class="male">Zapisuje się samo.${wlasna ? '' : ' Do pierwotnej wersji zawsze możesz wrócić.'}</p><section class="blok">${pole('Tytuł', 'data-g="t"', t.t)}${pole('Temat w kilku słowach', 'data-g="o"', t.o)}${pole('Główna myśl', 'data-g="g"', t.g)}</section><div id="zbe"></div><button class="gl szer" data-c="gotowe">Gotowe</button></div>`);
  rys(); for (const x of document.querySelectorAll('.zbe textarea')) zbWys(x);
  $('.zbe').oninput = e => {
    const x = e.target; if (x.tagName !== 'TEXTAREA') return; zbWys(x); if (x.dataset.g) t[x.dataset.g] = x.value; else zbWstaw(t.s[+x.closest('[data-i]').dataset.i], x.dataset.p === 'n' || x.dataset.p === 'w' ? x.dataset.p : +x.dataset.p, x.value); clearTimeout(czek); czek = setTimeout(() => zap().catch(e => dymek(e.message)), 700);
  };
  $('.zbe').onchange = bezp(async e => {
    if (e.target.dataset.p !== 'w') return; const b = e.target.closest('[data-i]'), s = t.s[+b.dataset.i], [, k, r, W] = s[1]; if (!k) { b.querySelector('[data-info]').textContent = e.target.value.trim() ? 'Nie rozpoznaję tego wersetu.' : ''; return; }
    b.querySelector('[data-info]').textContent = ''; if (s[2].trim()) return; const T = (await Promise.all(W.slice(0, 6).map(w => Biblia.werset(k, r, w)))).filter(Boolean); if (!T.length) return;
    s[2] = '„' + T.map(x => x.t.replace(/\*/g, '').replace(/\s+/g, ' ')).join(' ') + '”'; const p = b.querySelector('[data-p="2"]'); p.value = s[2]; zbWys(p); await zap();
  });
  $('.zbe').onclick = bezp(async e => {
    const x = e.target.closest('button')?.dataset; if (!x) return;
    if (x.c === 'gotowe') { const p = pelna(); if (p) await zap(); zbZ.ed = null; zbZ.id = p ? t.id : ''; await zbiorkiEkran(); $('#edytor').scrollTop = 0; return; }
    const y = $('#edytor').scrollTop; if (x.cof) { t.s.splice(cof[0], 0, cof[1]); cof = null; rys(); $('#edytor').scrollTop = y; return zap(); } if (x.dod) { t.s.push(zbPuste(x.dod)); rys(); const n = $(`#zbe [data-i="${t.s.length - 1}"] textarea`); n.focus(); n.scrollIntoView({block: 'center'}); return; }
    if (!x.r) return; const i = +e.target.closest('[data-i]').dataset.i; if (x.r === 'usun') { cof = [i, t.s.splice(i, 1)[0]]; rys(); $('#edytor').scrollTop = y; return zap(); }
    
    const j = i + (x.r === 'gora' ? -1 : 1); [t.s[i], t.s[j]] = [t.s[j], t.s[i]]; rys(); $('#edytor').scrollTop = y; $(`#zbe [data-i="${j}"] [data-r="${x.r}"]`)?.focus({preventScroll: true}); await zap();
  });
}
const zbWys = x => { x.style.height = 'auto'; x.style.height = x.scrollHeight + 2 + 'px'; };
