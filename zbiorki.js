'use strict';
/* Zbiórki do służby: lista, a każda zbiórka na osobnej stronie do prowadzenia z telefonu. Treść jest tylko w notatkach (meta „zbiorki”), tu jest sam ekran. */
let zbZ = {q: '', f: '', id: '', y: 0};
const zbD = () => silnik.meta('zbiorki')?.T || [], zbCz = N => (N[1] ? 'pozycje ' : 'pozycja ') + (N[1] ? N.slice(0, -1).join(', ') + ' i ' + N.at(-1) : N[0]);
/* Co odpalić: playlista, numer i nazwa dokładnie takie, jak na niej. Gdy filmu na niej nie ma, mówi to wprost. */
const zbNazwy = s => s[7].map(x => x[1]).join(' + ');
const zbGdzie = s => s[8] ? `Playlista „${s[8]}”, ${zbCz(s[7].map(x => x[0]))}` : s[1][0] < 200 ? `Twoja playlista, ${zbCz(s[1])}` : 'Nie ma go na Twoich playlistach';
async function zbiorkiEkran() {
  const z = zbZ, D = zbD(), t = z.id && D.find(x => x.id === z.id); if (t) return zbiorkaEkran(t);
  if (!D.length) return ekran('zbiorki', `<div class="por pot"><h1>Zbiórki</h1>${ZBOR_S('zbiorki')}<p>Tutaj pojawią się zbiórki do służby. Wczytaj najnowszą kopię notatek.</p></div>`);
  for (const x of D) x.sz ||= ' ' + norm([x.k, x.t, x.o, x.g, ...x.s.flatMap(s => s.filter(v => typeof v === 'string')), ...x.s.filter(s => s[0] === 'W').map(s => s[1][0])].join(' ')).replace(/[^\p{L}\d]+/gu, ' ');
  await ekran('zbiorki', `<div class="por pot wyd zbi"><h1>Zbiórki</h1>${ZBOR_S('zbiorki')}<p class="male">Każda trwa z odpowiedziami do 5 minut. Zostaje minuta na grupy, teren i modlitwę.</p><input id="po-q" type="search" placeholder="Na przykład: telefon, odwiedziny, strach" aria-label="Szukaj zbiórki" autocorrect="off" value="${esc(z.q)}"><div id="po-l"></div></div>`);
  const jest = {'': () => true, nowe: x => !silnik.znak('czyt', x.id), ulub: x => silnik.znak('ulub', x.id)}, rys = () => {
    const q = norm(z.q).replace(/[^\p{L}\d]+/gu, ' ').split(/\s+/).filter(Boolean).map(w => ' ' + (w.length > 6 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w)), W = D.filter(x => jest[z.f](x) && q.every(w => x.sz.includes(w)));
    const w = x => `<div class="zycW${silnik.znak('czyt', x.id) ? ' czyt' : ''}"><button class="wiersz" data-w="${esc(x.id)}"><span><b>${esc(x.t)}</b><small>${esc(x.o)} · ${x.m}</small></span></button>${znakB('czyt', x.id)}${znakB('ulub', x.id)}</div>`;
    $('#po-l').innerHTML = `<div class="segT" role="group" aria-label="Które zbiórki">${[['', 'Wszystkie'], ['nowe', 'Nieużyte'], ['ulub', 'Ulubione']].map(([k, n]) => `<button data-f="${k}" class="${z.f === k ? 'on' : ''}" aria-pressed="${z.f === k}">${n}<small>${D.filter(jest[k]).length}</small></button>`).join('')}</div>`
      + ([...new Set(W.map(x => x.k))].map(k => `<h2>${esc(k)}</h2>${W.filter(x => x.k === k).map(w).join('')}`).join('') || `<p class="male" role="status">${z.f === 'ulub' && !q.length ? 'Dotknij serduszka przy zbiórce, a pojawi się tutaj.' : 'Nie ma tu takiej zbiórki.'}</p>`);
  }; rys(); $('#edytor').scrollTop = z.y;
  $('#po-q').oninput = e => { z.q = e.target.value.trim(); rys(); };
  $('.zbi').onclick = bezp(async e => {
    const x = e.target.closest('button')?.dataset; if (!x || x.znak || x.ek) return; if (x.f !== undefined) { z.f = x.f; return rys(); }
    if (x.w) { z.y = $('#edytor').scrollTop; z.id = x.w; return zbiorkiEkran(); }
  });
}
async function zbiorkaEkran(t) {
  const W = t.s.filter(s => s[0] === 'W').map(s => wersetSt(s[1])); let wi = 0;
  const krok = s => ({
    O: () => `<p>${esc(s[1])}</p>`, P: () => `<p>${esc(s[1])}</p>`,
    F: () => `<article class="zbf"><small>▶ Odpal film · ${s[2]}</small>${(s[7] || []).length ? s[7].map(([nr, n]) => `<b>${esc(s[8] === 'ZSNO' ? n : nr + '. ' + n)}</b>`).join('') : `<b>${esc(s[5])}</b>`}<small>${esc(zbGdzie(s))}</small>${s[8] === 'ZSNO' ? `<small>Film: ${esc(s[5])}</small>` : ''}${s[4] ? `<p>Pokaż tylko ${esc(s[4].replace('–', ' do ').replace(/^/, 'od '))}.</p>` : ''}<p>Zwróćmy uwagę: ${esc(s[3])}</p>${s[1][0] >= 200 && s[6] ? `<a href="${esc(s[6])}" target="_blank" rel="noopener">Otwórz film</a>` : ''}</article>`,
    Q: () => `<div class="zbq"><p><b>${esc(s[1])}</b></p><p>${esc(s[2])}</p></div>`,
    W: () => `<p><button class="wl" data-wi="${wi++}">${esc(s[1][0])}</button>: ${esc(s[2])}. ${esc(s[3])}</p>`,
    D: () => `<h2>Na dziś</h2><p>${esc(s[1])}</p>`, E: () => `<h2>Na koniec</h2><p>${esc(s[1])}</p>`
  })[s[0]]();
  await ekran('zbiorki', `<div class="por pot wyd zbi zb1"><button class="link" data-c="wroc">‹ Zbiórki</button><h1>${esc(t.t)}</h1><p class="male">${esc(t.o)} · około ${t.m} z odpowiedziami</p>${znakiH(t.id).replace('Przeczytane<', 'Użyta<')}
    <p class="zbg">${esc(t.g)}</p>${t.s.map(krok).join('')}
    <button class="zw szer" data-c="kopiuj">Kopiuj tekst</button><p class="male">${t.n ? esc(t.n) + '<br>' : ''}${t.z.map(([n, u]) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>` : esc(n)).join('<br>')}</p>
    <p class="male">Treść scen pochodzi z filmów. Obrazy z życia, pytania, możliwe odpowiedzi, przejścia i czasy to propozycja, nie z publikacji.</p></div>`);
  $('.zbi').onclick = bezp(async e => {
    const x = e.target.closest('button')?.dataset; if (!x || x.znak) return; if (x.wi) return pokazWerset(W[x.wi]); if (x.c === 'wroc') { zbZ.id = ''; return zbiorkiEkran(); }
    if (x.c === 'kopiuj') { await navigator.clipboard.writeText([t.t, t.g, ...t.s.map(s => ({F: () => `[Film: ${s[7]?.length && s[8] !== 'ZSNO' ? zbNazwy(s) : s[5]} (${zbGdzie(s)}), ${s[2]}${s[4] ? ', pokaż ' + s[4] : ''}] ${s[3]}`, Q: () => `${s[1]}\n(${s[2]})`, W: () => `${s[1][0]}: ${s[2]}. ${s[3]}`, D: () => 'Na dziś: ' + s[1]})[s[0]]?.() ?? s[1])].join('\n\n')); return dymek('Skopiowano'); }
  });
}
