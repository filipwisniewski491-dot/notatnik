'use strict';
/* Skarbiec: krótkie rzeczy, które ożywiają przemówienie. Ciekawostki, słowa z greckiego i hebrajskiego, humor, porównania, historie i przysłowia.
   Treść jest tylko w notatkach (meta „skarbiec”), tu jest sam ekran. */
const SKR = [['Ciekawostka', 'Ciekawostki'], ['Słowo', 'Greka i hebrajski'], ['Porównanie', 'Porównania'], ['Humor', 'Humor'], ['Historia', 'Historie'], ['Opowiastka', 'Opowiastki'], ['Przysłowie', 'Przysłowia'], ['Figura', 'Figury mowy'], ['Wstęp', 'Wstępy i zakończenia'], ['Dla dzieci', 'Dla dzieci i młodych']];
let skZ = {q: '', f: '', r: '', gal: '', id: '', y: 0, ile: 40, skad: ''};
const skD = () => silnik.zbiorT('skarbiec');
const skT = gal => skD().filter(x => x.u.some(([G]) => G.includes(gal)));
const SK_POD = {'Wstęp': 'Wstęp i pasujące do niego zakończenie to propozycja, nie z publikacji.', 'Dla dzieci': 'Pomysł i wniosek to propozycja, nie z publikacji. Pokaż to najpierw samemu sobie, a przy dzieciach bądź obok.', Historia: 'Fakty pochodzą z podanych artykułów. Zastosowanie i wersety to propozycja, nie z publikacji.', Opowiastka: 'Opowiadanie wymyślone jako ilustracja. To propozycja, nie z publikacji.', 'Słowo': 'Znaczenie słowa jest z podanego hasła. Wniosek i dobór wersetów to propozycja, nie z publikacji.', Figura: 'Gotowe zdania i wzory to propozycja, nie z publikacji. Zdania „o mnie” powiedz tylko wtedy, gdy są prawdziwe.', Ciekawostka: 'Fakt pochodzi z podanego źródła. Zastosowanie i wersety to propozycja, nie z publikacji.'};
async function skarbiecEkran(nowe) {
  if (nowe) skZ = {q: '', f: '', r: '', gal: '', id: '', y: 0, ile: 40, skad: '', ...nowe}; const z = skZ, D = skD(), t = z.id && D.find(x => x.id === z.id); if (t) return skarbEkran(t);
  if (!D.length) return ekran('skarbiec', '<div class="por pot"><h1>Skarbiec</h1><p>Tutaj pojawią się ciekawostki, humor, porównania i przysłowia do przemówień. Wczytaj najnowszą kopię notatek.</p></div>');
  for (const x of D) x.n ||= norm([x.r, x.t, ...x.o, ...x.u.flatMap(([G, o]) => [...G.map(g => temat(g)?.nazwa || ''), o]), ...x.b.map(b => b[0])].join(' '));
  await ekran('skarbiec', `<div class="por pot wyd skb"><button class="link" data-c="wroc">‹ ${z.skad === 'temat' ? 'Temat' : 'Tematy'}</button><h1>Skarbiec</h1><p class="male">${z.gal ? 'Do tematu: ' + esc(temat(z.gal)?.nazwa || '') : 'To, co ożywia przemówienie i zostaje w pamięci.'}</p><input id="po-q" type="search" placeholder="Na przykład: łzy, cierpliwość, mrówki" aria-label="Szukaj w skarbcu" autocorrect="off" value="${esc(z.q)}"><div id="po-l"></div>${z.gal ? '<button class="zw szer" data-c="wszystkie">Pokaż cały skarbiec</button>' : ''}</div>`);
  const rys = () => {
    const A = z.gal ? skT(z.gal) : D, q = norm(z.q).split(/\s+/).filter(Boolean).map(w => w.length > 5 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w), jest = {'': () => true, nowe: x => !wydZnak('czyt', x), ulub: x => wydZnak('ulub', x)}, B = A.filter(x => q.every(w => x.n.includes(w))), W = B.filter(x => jest[z.f](x) && (!z.r || x.r === z.r));
    const w = x => `<div class="zycW${wydZnak('czyt', x) ? ' czyt' : ''}"><button class="wiersz" data-w="${esc(x.id)}"><span><b>${esc(x.t)}</b><small>${esc(x.o[0].length > 110 ? x.o[0].slice(0, 108).replace(/\s+\S*$/, '') + '…' : x.o[0])}</small></span></button>${znakB('czyt', x.id)}${znakB('ulub', x.id)}</div>`;
    let zost = z.ile; const G = SKR.map(([r, n]) => { const X = W.filter(x => x.r === r), V = X.slice(0, zost); zost -= V.length; return V.length ? `<h2>${n} (${X.length})</h2>${V.map(w).join('')}` : ''; }).join('');
    $('#po-l').innerHTML = `<div class="mo2 tem" role="group" aria-label="Rodzaj">${[['', 'Wszystko'], ...SKR].map(([k, n]) => [k, n, k ? B.filter(x => x.r === k).length : B.length]).filter(x => !x[0] || x[2] || z.r === x[0]).map(([k, n, i]) => `<button class="prop ${z.r === k ? 'on' : ''}" data-r="${k}" aria-pressed="${z.r === k}">${n} ${i}</button>`).join('')}</div><div class="segT" role="group" aria-label="Które pozycje">${[['', 'Wszystkie'], ['nowe', 'Nieczytane'], ['ulub', 'Ulubione']].map(([k, n]) => `<button data-f="${k}" class="${z.f === k ? 'on' : ''}" aria-pressed="${z.f === k}">${n}</button>`).join('')}</div>`
      + (G || `<p class="male" role="status">${z.f === 'ulub' && !q.length ? 'Dotknij serduszka, a pozycja pojawi się tutaj.' : 'Nic takiego tu nie ma. Spróbuj innego słowa.'}</p>`) + (W.length > z.ile ? `<button class="zw szer" data-c="wiecej">Pokaż więcej (${W.length - z.ile})</button>` : '');
  }; rys(); $('#edytor').scrollTop = z.y;
  $('#po-q').oninput = e => { z.q = e.target.value.trim(); z.ile = 40; rys(); };
  $('.skb').onclick = bezp(async e => {
    const x = e.target.closest('button')?.dataset; if (!x || x.znak) return; if (x.f !== undefined) { z.f = x.f; z.ile = 40; return rys(); } if (x.r !== undefined) { z.r = x.r; z.ile = 40; return rys(); }
    if (x.w) { z.y = $('#edytor').scrollTop; z.id = x.w; return skarbiecEkran(); } if (x.c === 'wiecej') { z.ile += 80; return rys(); } if (x.c === 'wszystkie') return skarbiecEkran({});
    if (x.c === 'wroc') { if (z.skad === 'temat') return tematEkran(); await drzewoEkran(); if (!dzialO) $('#edytor').scrollTop = drzewoY; }
  });
}
async function skarbEkran(t) {
  const W = t.b.map(wersetSt), T = await Promise.all(W.map(w => trescWersetu(w).catch(() => ''))), zg = skZ.gal, U = t.u.map(([G, o]) => [G.filter(temat), o]).filter(([G]) => G.length).sort((a, b) => b[0].includes(zg) - a[0].includes(zg));
  await ekran('skarbiec', `<div class="por pot wyd skb"><button class="link" data-c="wroc">‹ ${skZ.skad === 'rodz' || skZ.skad === 'ulubione' ? 'Wróć' : skZ.prosto ? 'Temat' : 'Skarbiec'}</button><h1>${esc(t.t)}</h1><p class="male">${esc(t.k || SKR.find(x => x[0] === t.r)?.[1] || '')}</p>${znakiH(t.id)}
    ${t.o.map(p => `<p>${esc(p)}</p>`).join('')}${t.z.length ? `<p class="male">${t.z.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join('<br>')}</p>` : ''}
    <h2>${t.r === 'Figura' ? 'Przykłady' : t.r === 'Wstęp' ? 'Do tematu' : 'Do czego użyć'}</h2>${U.map(([G, o]) => `<article>${o ? `<p>${esc(o)}</p>` : ''}<div class="mo2 tem">${G.map(g => `<button class="prop" data-t="${esc(g)}">${esc(temat(g).nazwa)}</button>`).join('')}</div></article>`).join('')}
    ${W.length ? `<h2>Wersety</h2>${W.map((w, i) => `<article><button class="wl" data-wi="${i}">${esc(w.nazwa)}</button>${T[i]}</article>`).join('')}` : ''}
    <button class="zw szer" data-c="kopiuj">Kopiuj</button><p class="male">${SK_POD[t.r] || 'To propozycja, nie z publikacji.'}</p></div>`);
  $('.skb').onclick = bezp(async e => {
    const x = e.target.closest('button')?.dataset; if (!x || x.znak) return; if (x.wi) return pokazWerset(W[x.wi]); if (x.c === 'wroc') { if (skZ.skad === 'rodz' || skZ.skad === 'ulubione') return EKRANY[skZ.skad](); if (skZ.skad === 'drzewo') return wrocGora(); skZ.id = ''; return skZ.prosto ? tematEkran() : skarbiecEkran(); }
    if (x.c === 'kopiuj') { await navigator.clipboard.writeText([t.t, '', ...t.o, ...U.map(u => u[1]).filter(Boolean), '', W.map(w => w.nazwa).join('; '), ...t.z.map(q => q.join(' '))].join('\n')); return dymek('Skopiowano'); }
    if (x.t) return temat(x.t).strona ? tematEkran({gal: x.t, skad: 'skarb'}) : doTematu(x.t);
  });
}
/* Szybki podgląd przy pisaniu: skąd jest pozycja i jakie ma wersety. Przemówienie zostaje otwarte. */
function skarbOkno(id) {
  const t = skD().find(x => x.id === id); if (!t) throw Error('Nie ma już tej pozycji.'); const W = t.b.map(wersetSt);
  okno(`<h2>${esc(t.t)}</h2>${t.o.map(p => `<p>${esc(p)}</p>`).join('')}${t.z.length ? `<p class="male">${t.z.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join('<br>')}</p>` : ''}${W.map((w, i) => `<button class="wiersz" data-wi="${i}"><span><b>${esc(w.nazwa)}</b></span><i>›</i></button>`).join('')}<p class="male">${SK_POD[t.r] || 'To propozycja, nie z publikacji.'}</p>`, null, null, bezp(async e => { const i = e.target.closest('[data-wi]')?.dataset.wi; if (i !== undefined) { $('#okno').close(); return pokazWerset(W[i]); } }));
}
