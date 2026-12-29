'use strict';
/* Oś czasu: strona tematu (lista wydarzeń z rokiem na początku) pokazana jako animacja rok po roku i jako lista. Treść jest tylko w notatkach. */
const OSIE = [['oshistoria', 'Organizacja'], ['osbiblia', 'Biblia']];
let osZ = {gal: '', k: '', q: '', y: 0, i: 0}, osT = 0, osL = 0;
const osSa = () => OSIE.filter(([g]) => silnik.stronaT(g));
function osDane(gal) {
  const st = silnik.stronaT(gal), h = st && silnik.D.bogata.get(st)?.html; if (!h) return null;
  const d = new DOMParser().parseFromString(h, 'text/html'), L = []; let okres = '';
  for (const e of d.body.querySelectorAll('h3,li')) {
    if (e.tagName === 'H3') { okres = e.textContent.trim(); continue; }
    const zr = e.querySelector('.r-1'), a = zr?.querySelector('a[href^="https://"]'), src = (zr?.textContent || '').trim().replace(/^\(|\)$/g, ''); zr?.remove();
    let t = e.textContent.replace(/(\s*↗)+/g, '').trim(); const p = t.split(' · '); if (p.length < 4) continue;
    const m = p[0].match(/^(ok\. )?(\d+)( p\.n\.e\.)?(?:, (.+))?$/); if (!m) continue;
    let co = p.slice(3).join(' · '), gl = 0, ter = '', wcz = '', x;
    if (x = co.match(/ Głosiciele: ([\d  ]+)\.$/)) { gl = +x[1].replace(/\D/g, ''); co = co.slice(0, x.index); }
    if (x = co.match(/ (?:Później|Odtąd): /)) { ter = co.slice(x.index + x[0].length); co = co.slice(0, x.index); }
    if (x = co.match(/ Wcześniej: /)) { wcz = co.slice(x.index + x[0].length); co = co.slice(0, x.index); }
    L.push({okres, rok: +m[2] * (m[3] ? -1 : 1), rokT: (m[1] || '') + m[2] + (m[3] || ''), kiedy: m[4] || '', k: p[1], tyt: p[2], co, wcz, ter, gl, src, url: a?.getAttribute('href') || '', n: norm(t + ' ' + src)});
  }
  let g = 0, gr = ''; for (const x of L) { if (x.gl && x.k !== 'Polska') { g = x.gl; gr = x.rokT; } x.suma = g; x.sumaR = gr; }
  return {st, L};
}
const osStop = () => { clearTimeout(osT); osT = 0; cancelAnimationFrame(osL); };
const osKarta = x => `<small>${esc([x.kiedy, x.k].filter(Boolean).join(' · '))}</small><h3>${esc(x.tyt)}</h3><p>${esc(x.co)}</p>${x.wcz ? `<p class="wcz"><b>Wcześniej</b>${esc(x.wcz)}</p>` : ''}${x.ter ? `<p class="ter"><b>${x.wcz ? 'Później' : 'Odtąd'}</b>${esc(x.ter)}</p>` : ''}${x.gl && x.k === 'Polska' ? `<p class="ile">${x.gl.toLocaleString('pl-PL')} głosicieli w Polsce</p>` : ''}${x.src ? x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.src)}</a>` : `<small>${esc(x.src)}</small>` : ''}`;
async function osEkran(gal) {
  osStop(); const S = osSa(); if (gal && gal !== osZ.gal) osZ = {gal, k: '', q: '', y: 0, i: 0}; if (!osZ.gal) osZ.gal = S[0]?.[0] || ''; const z = osZ, D = osZ.gal && osDane(z.gal);
  if (!D || !D.L.length) return ekran('os', '<div class="por os"><h1>Oś czasu</h1><p>Tutaj pojawi się oś czasu. Wczytaj najnowszą kopię notatek.</p></div>');
  const K = [...new Set(D.L.map(x => x.k))], cicho = matchMedia('(prefers-reduced-motion:reduce)').matches; let W = [], rokN = null, glN = 0;
  await ekran('os', `<div class="por os"><button class="link" data-c="wroc">‹ Tematy</button><h1>${esc(temat(z.gal)?.nazwa || 'Oś czasu')}</h1>
    ${S.length > 1 ? `<div class="segT" role="group" aria-label="Która oś czasu">${S.map(([g, n]) => `<button data-g="${g}" class="${g === z.gal ? 'on' : ''}" aria-pressed="${g === z.gal}">${n}</button>`).join('')}</div>` : ''}
    <section class="osS" aria-label="Animacja"><div class="osG"><div class="osR" aria-hidden="true"></div><div class="osI"></div></div><div class="osK"></div>
      <input type="range" class="osP" min="0" step="1" aria-label="Przesuń po osi czasu">
      <div class="osB"><button data-c="wstecz" aria-label="Poprzednie wydarzenie">‹</button><button class="gl" data-c="graj">Odtwórz</button><button data-c="dalej" aria-label="Następne wydarzenie">›</button></div></section>
    <div class="srt" role="group" aria-label="Co pokazać">${[['', 'Wszystko', D.L.length], ...K.map(k => [k, k, D.L.filter(x => x.k === k).length])].map(([k, n, i]) => `<button data-k="${esc(k)}">${esc(n)}<i>${i}</i></button>`).join('')}</div>
    <input id="os-q" type="search" placeholder="Rok, osoba albo słowo" aria-label="Szukaj na osi czasu" autocorrect="off" value="${esc(z.q)}"><div id="os-l"></div>${D.L.some(x => x.gl && x.k !== 'Polska') ? '<p class="male">Liczby głosicieli pochodzą z rocznych sprawozdań i z książki „Świadkowie Jehowy — głosiciele Królestwa Bożego”, rozdział <a href="https://wol.jw.org/pl/wol/d/r12/lp-p/1101993046" target="_blank" rel="noopener">„Ważne wydarzenia w nowożytnej historii Świadków Jehowy”</a>.</p>' : ''}<button class="zw szer" data-c="strona">Otwórz jako notatkę</button></div>`);
  const $o = s => document.querySelector('.os ' + s);
  /* Rok i liczba głosicieli dochodzą płynnie do nowej wartości. */
  const licz = (x, plynnie) => {
    cancelAnimationFrame(osL); const r0 = rokN ?? x.rok, g0 = glN, r1 = x.rok, g1 = x.suma; rokN = r1; glN = g1;
    const pok = (r, g, kon) => { const R = $o('.osR'), I = $o('.osI'); if (!R) return; R.textContent = kon ? x.rokT : r < 0 ? -r + ' p.n.e.' : r || 1; I.innerHTML = g ? `<b>${g.toLocaleString('pl-PL')}</b> głosicieli${x.sumaR === x.rokT ? '' : ` (${esc(x.sumaR)})`}` : esc(x.okres.replace(/:.*/, '')); };
    if (!plynnie || cicho) return pok(r1, g1, true); const t0 = performance.now(), krok = t => { const u = Math.min(1, (t - t0) / 700), e = 1 - (1 - u) ** 3; pok(Math.round(r0 + (r1 - r0) * e), Math.round(g0 + (g1 - g0) * e), u === 1); if (u < 1) osL = requestAnimationFrame(krok); }; osL = requestAnimationFrame(krok);
  };
  const pokaz = (i, plynnie) => {
    if (!W.length) return; z.i = Math.max(0, Math.min(W.length - 1, i)); const x = W[z.i], k = $o('.osK'), p = $o('.osP'); if (!k) return osStop();
    k.innerHTML = `<div class="osW">${osKarta(x)}</div>`; if (plynnie && !cicho) k.firstChild.animate?.([{opacity: 0, transform: 'translateY(14px)'}, {opacity: 1, transform: 'none'}], {duration: 450, easing: 'ease-out'});
    p.max = W.length - 1; p.value = z.i; p.style.setProperty('--ile', (W.length > 1 ? z.i / (W.length - 1) * 100 : 100) + '%'); p.setAttribute('aria-valuetext', x.rokT + ', ' + x.tyt); licz(x, plynnie);
  };
  const graj = () => { const b = $o('[data-c=graj]'); if (!b) return osStop(); b.textContent = osT ? 'Zatrzymaj' : z.i >= W.length - 1 ? 'Od początku' : 'Odtwórz'; };
  /* Dłuższy tekst zostaje na ekranie dłużej. */
  const nast = () => { const x = W[z.i]; if (!x) return; osT = setTimeout(() => { if (!$o('.osK')) return osStop(); if (z.i >= W.length - 1) { osStop(); return graj(); } pokaz(z.i + 1, true); nast(); }, Math.min(15000, 2200 + (x.tyt + x.co + x.wcz + x.ter).length * 48)); };
  const rys = () => {
    for (const b of document.querySelectorAll('.os [data-k]')) { b.classList.toggle('on', b.dataset.k === z.k); b.setAttribute('aria-pressed', b.dataset.k === z.k); }
    const q = norm(z.q).split(/\s+/).filter(Boolean); W = D.L.filter(x => (!z.k || x.k === z.k) && q.every(s => x.n.includes(s))); let o, r;
    $o('.osS').hidden = !W.length;
    $('#os-l').innerHTML = W.length ? W.map((x, i) => { const h = `${x.okres !== o ? `${o === undefined ? '' : '</ol>'}<h2>${esc(o = x.okres)}</h2><ol>` : ''}<li class="${x.rokT === r ? 'ten' : ''}"><button class="osN" data-i="${i}" aria-label="Pokaż rok ${esc(x.rokT)} w animacji">${esc(x.rokT)}</button><article>${osKarta(x)}</article></li>`; r = x.rokT; return h; }).join('') + '</ol>' : '<p class="male">Nie ma tu takiego wydarzenia.</p>';
    pokaz(Math.min(z.i, W.length - 1)); graj();
  }; rys(); $('#edytor').scrollTop = z.y;
  $('#os-q').oninput = e => { osStop(); z.q = e.target.value.trim(); z.i = 0; rokN = null; rys(); };
  $o('.osP').oninput = e => { osStop(); pokaz(+e.target.value); graj(); };
  $('.os').onclick = bezp(async e => {
    const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
    if (x.k !== undefined) { osStop(); z.k = x.k; z.i = 0; rokN = null; return rys(); }
    if (x.g) return x.g === z.gal ? null : osEkran(x.g);
    if (x.i !== undefined) { osStop(); pokaz(+x.i, true); graj(); return $o('.osS').scrollIntoView({block: 'start', behavior: cicho ? 'auto' : 'smooth'}); }
    if (x.c === 'graj') { if (osT) osStop(); else { pokaz(z.i >= W.length - 1 ? 0 : z.i, true); nast(); } return graj(); }
    if (x.c === 'dalej' || x.c === 'wstecz') { osStop(); pokaz(z.i + (x.c === 'dalej' ? 1 : -1), true); return graj(); }
    osStop(); if (x.c === 'wroc') { await drzewoEkran(); if (!dzialO) $('#edytor').scrollTop = drzewoY; return; }
    if (x.c === 'strona') { z.y = $('#edytor').scrollTop; await otworz(D.st); powrot = 'os'; $('#wroc').textContent = '‹ Oś czasu'; $('#wroc').classList.add('zawsze'); }
  });
}
