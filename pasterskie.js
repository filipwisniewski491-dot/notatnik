'use strict';
/* Rozmowy pasterskie: jak zacząć, o co zapytać, co przeczytać, w czym pomóc i czego nie mówić. Treść jest tylko w notatkach (meta „skarbiec”, pole R). */
let paZ = {id: '', q: '', y: 0};
const paD = () => silnik.meta('skarbiec')?.R || [];
const paSz = x => x.n ||= norm([x.t, x.o, x.h, ...x.k.flatMap(k => k[1]), ...x.w.flatMap(w => [w[0][0], w[1]])].join(' '));
async function pasterskieEkran(id) {
  if (id !== undefined) paZ.id = id; const D = paD(), t = paZ.id && D.find(x => x.id === paZ.id); if (t) return paJedna(t);
  await ekran('pasterskie', `<div class="por pot wyd pasr"><button class="link" data-c="wroc">‹ Obsługa</button><h1>Rozmowy pasterskie</h1>${D.length ? `<p class="male">Najpierw słuchaj. Wystarczy jedno pytanie i jeden werset.</p><input id="po-q" type="search" placeholder="Na przykład: żałoba, zmęczony, młody" aria-label="Szukaj rozmowy" autocorrect="off" value="${esc(paZ.q)}"><div id="po-l"></div>` : '<p>Tutaj pojawią się rozmowy pasterskie. Wczytaj najnowszą kopię notatek.</p>'}</div>`);
  const rys = () => { const q = norm(paZ.q).split(/\s+/).filter(Boolean).map(w => w.length > 5 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w), W = D.filter(x => q.every(w => paSz(x).includes(w))); $('#po-l').innerHTML = [...new Set(W.map(x => x.g))].map(g => `<section class="blok"><h2>${esc(g)}</h2>${W.filter(x => x.g === g).map(x => `<button class="wiersz" data-w="${esc(x.id)}"><span><b>${esc(x.t)}</b><small>${esc(x.o)}</small></span><i>›</i></button>`).join('')}</section>`).join('') || '<p class="male" role="status">Nie ma takiej rozmowy. Spróbuj innego słowa.</p>'; };
  if (D.length) { rys(); $('#edytor').scrollTop = paZ.y; $('#po-q').oninput = e => { paZ.q = e.target.value.trim(); rys(); }; }
  $('.pasr').onclick = bezp(async e => { const x = e.target.closest('button')?.dataset; if (!x) return; if (x.c === 'wroc') return obslugaEkran(); if (x.w) { paZ.y = $('#edytor').scrollTop; return pasterskieEkran(x.w); } });
}
async function paJedna(t) {
  const W = t.w.map(w => wersetSt(w[0])), T = await Promise.all(W.map(w => trescWersetu(w).catch(() => '')));
  await ekran('pasterskie', `<div class="por pot wyd pasr"><button class="link" data-c="wroc">‹ Rozmowy pasterskie</button><h1>${esc(t.t)}</h1><p class="male">${esc(t.o)}</p>${t.pilne ? `<p class="pilne">${esc(t.pilne)}</p>` : ''}
    ${t.k.map(([n, L]) => `<section class="blok${/^Czego/.test(n) ? ' panie' : ''}"><h2>${esc(n)}</h2><ul>${L.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>${n === 'O co zapytać' ? `<section class="blok"><h2>Co przeczytać</h2><p class="male">Wybierz jeden werset.</p>${W.map((w, i) => `<article><button class="wl" data-wi="${i}">${esc(w.nazwa)}</button>${T[i]}<p>${esc(t.w[i][1])}</p></article>`).join('')}</section>` : ''}`).join('')}
    <button class="zw szer" data-c="kopiuj">Kopiuj</button><p class="male">${t.z.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join('<br>')}</p><p class="male">Myśli opierają się na podanych artykułach. Dobór pytań, przykładowe słowa i kolejność to propozycja, nie z publikacji.</p></div>`);
  $('.pasr').onclick = bezp(async e => {
    const x = e.target.closest('button')?.dataset; if (!x) return; if (x.wi) return pokazWerset(W[x.wi]); if (x.c === 'wroc') return pasterskieEkran('');
    if (x.c === 'kopiuj') { await navigator.clipboard.writeText([t.t, t.pilne || '', ...t.k.flatMap(([n, L]) => [n + '\n' + L.map(y => '– ' + y).join('\n'), n === 'O co zapytać' ? 'Co przeczytać\n' + t.w.map(w => `– ${w[0][0]}: ${w[1]}`).join('\n') : '']), t.z.map(z => z.join(' ')).join('\n')].filter(Boolean).join('\n\n')); return dymek('Skopiowano'); }
  });
}
