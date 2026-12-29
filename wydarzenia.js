'use strict';
/* Prawdziwe wydarzenia do przemówień: lista, a każde wydarzenie na osobnej stronie. Treść jest tylko w notatkach (meta „wydarzenia”), tu jest sam ekran. */
let wydZ = {q: '', f: '', gal: '', id: '', y: 0, skad: ''};
const wydD = () => silnik.zbiorT('wydarzenia');
const wydT = gal => wydD().filter(x => x.u.some(([g]) => g === gal));
const wydZnak = (k, x) => silnik.znak(k, x.id);
async function wydarzeniaEkran(nowe) {
  if (nowe) wydZ = {q: '', f: '', gal: '', id: '', y: 0, skad: '', ...nowe}; const z = wydZ, D = wydD(), t = z.id && D.find(x => x.id === z.id); if (t) return wydarzenieEkran(t);
  if (!D.length) return ekran('wydarzenia', '<div class="por pot"><h1>Prawdziwe wydarzenia</h1><p>Tutaj pojawią się wydarzenia do przemówień. Wczytaj najnowszą kopię notatek.</p></div>');
  for (const x of D) x.n ||= norm([x.k, x.t, x.kiedy, ...x.o, ...x.u.flatMap(([g, o]) => [temat(g)?.nazwa || '', o]), ...x.b.map(b => b[0])].join(' '));
  await ekran('wydarzenia', `<div class="por pot wyd"><button class="link" data-c="wroc">‹ ${z.skad === 'temat' ? 'Temat' : 'Tematy'}</button><h1>Prawdziwe wydarzenia</h1>${z.gal ? `<p class="male">Do tematu: ${esc(temat(z.gal)?.nazwa || '')}</p>` : ''}<input id="po-q" type="search" placeholder="Na przykład: statek, ostrzeżenie, modlitwa" aria-label="Szukaj wydarzenia" autocorrect="off" value="${esc(z.q)}"><div id="po-l"></div>${z.gal ? '<button class="zw szer" data-c="wszystkie">Pokaż wszystkie wydarzenia</button>' : ''}</div>`);
  const rys = () => {
    const A = z.gal ? wydT(z.gal) : D, q = norm(z.q).split(/\s+/).filter(Boolean).map(w => w.length > 5 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w), jest = {'': () => true, nowe: x => !wydZnak('czyt', x), ulub: x => wydZnak('ulub', x)}, W = A.filter(x => jest[z.f](x) && q.every(w => x.n.includes(w)));
    const w = x => `<div class="zycW${wydZnak('czyt', x) ? ' czyt' : ''}"><button class="wiersz" data-w="${esc(x.id)}"><span><b>${esc(x.t)}</b><small>${esc(x.kiedy)}</small></span></button>${znakB('czyt', x.id)}${znakB('ulub', x.id)}</div>`;
    $('#po-l').innerHTML = `<div class="segT" role="group" aria-label="Które wydarzenia">${[['', 'Wszystkie'], ['nowe', 'Nieczytane'], ['ulub', 'Ulubione']].map(([k, n]) => `<button data-f="${k}" class="${z.f === k ? 'on' : ''}" aria-pressed="${z.f === k}">${n}<small>${A.filter(jest[k]).length}</small></button>`).join('')}</div>`
      + ([...new Set(W.map(x => x.k))].map(k => `<h2>${esc(k)}</h2>${W.filter(x => x.k === k).map(w).join('')}`).join('') || `<p class="male" role="status">${z.f === 'ulub' && !q.length ? 'Dotknij serduszka przy wydarzeniu, a pojawi się tutaj.' : 'Nie ma tu takiego wydarzenia.'}</p>`);
  }; rys(); $('#edytor').scrollTop = z.y;
  $('#po-q').oninput = e => { z.q = e.target.value.trim(); rys(); };
  $('.wyd').onclick = bezp(async e => {
    const x = e.target.closest('button')?.dataset; if (!x || x.znak) return; if (x.f !== undefined) { z.f = x.f; return rys(); }
    if (x.w) { z.y = $('#edytor').scrollTop; z.id = x.w; return wydarzeniaEkran(); } if (x.c === 'wszystkie') return wydarzeniaEkran({});
    if (x.c === 'wroc') { if (z.skad === 'temat') return tematEkran(); await drzewoEkran(); if (!dzialO) $('#edytor').scrollTop = drzewoY; }
  });
}
async function wydarzenieEkran(t) {
  const W = t.b.map(wersetSt), T = await Promise.all(W.map(w => trescWersetu(w).catch(() => ''))), U = t.u.filter(([g]) => temat(g)), zg = wydZ.gal; if (zg) U.sort((a, b) => (b[0] === zg) - (a[0] === zg));
  await ekran('wydarzenia', `<div class="por pot wyd"><button class="link" data-c="wroc">‹ ${wydZ.skad === 'rodz' || wydZ.skad === 'ulubione' ? 'Wróć' : wydZ.prosto ? 'Temat' : 'Wydarzenia'}</button><h1>${esc(t.t)}</h1><p class="male">${esc(t.kiedy)}</p>${znakiH(t.id)}
    ${t.o.map(p => `<p>${esc(p)}</p>`).join('')}<p class="male">${t.z.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join('<br>')}</p>
    <h2>Do czego użyć</h2>${U.map(([g, o]) => `<article><button class="wl" data-t="${esc(g)}">${esc(temat(g).nazwa)}</button><p>${esc(o)}</p></article>`).join('')}
    <h2>Wersety</h2>${W.map((w, i) => `<article><button class="wl" data-wi="${i}">${esc(w.nazwa)}</button>${T[i]}</article>`).join('')}
    <button class="zw szer" data-c="kopiuj">Kopiuj opowiadanie</button><p class="male">Fakty pochodzą z podanych artykułów. Zastosowanie i dobór wersetów to propozycja, nie z publikacji.</p></div>`);
  $('.wyd').onclick = bezp(async e => {
    const x = e.target.closest('button')?.dataset; if (!x || x.znak) return; if (x.wi) return pokazWerset(W[x.wi]); if (x.c === 'wroc') { if (wydZ.skad === 'rodz' || wydZ.skad === 'ulubione') return EKRANY[wydZ.skad](); if (wydZ.skad === 'drzewo') return wrocGora(); wydZ.id = ''; return wydZ.prosto ? tematEkran() : wydarzeniaEkran(); }
    if (x.c === 'kopiuj') { await navigator.clipboard.writeText([t.t, t.kiedy, '', ...t.o, '', ...t.z.map(q => q.join(' '))].join('\n')); return dymek('Skopiowano'); }
    if (x.t) return temat(x.t).strona ? tematEkran({gal: x.t, skad: 'wyd'}) : doTematu(x.t);
  });
}
