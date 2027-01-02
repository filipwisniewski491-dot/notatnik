'use strict';
/* Sporne wersety: najpierw nasze publikacje, potem wypowiedzi innych, którzy się z nimi zgadzają, i przekłady. Przy każdym zdaniu stoi miejsce, z którego pochodzi. */
const Sporne = {
  d: null,
  async wez() { return this.d ||= await fetch('sporne.json').then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => null); },
  ma(k) { return this.d?.find(x => x.s[k]); },
  przycisk(k) { const x = this.ma(k); return x ? `<button class="zw szer" data-sporny="${x.k}">Sporny werset: co mówią publikacje i inni ›</button>` : ''; },
  otworz(k) { bib = {tl: 1, sp: k}; return bibliaEkran(); },
  /* Na początku ekranu „Tłumaczenie”. */
  async spis() {
    const D = await this.wez(); if (!D) return ''; const nr = x => x.k.split(':').map(Number), T = new Map(); for (const x of [...D].sort((a, b) => { const p = nr(a), q = nr(b); return p[0] - q[0] || p[1] - q[1] || p[2] - q[2]; })) { const b = nr(x)[0]; T.set(b, [...T.get(b) || [], x]); }
    const K = [...T.keys()], S = [['Pisma Hebrajskie', 1], ['Ewangelie', 40], ['Dzieje i listy', 44], ['Objawienie', 66]].map(([n, o]) => [n, K.find(b => b >= o)]).filter(x => x[1]);
    return `<div class="tw" role="group" aria-label="Przejdź do">${S.map(([n, b]) => `<button data-skok="spk${b}">${n}</button>`).join('')}<button data-skok="gks">Rozdziały z greką</button></div><h2>Sporne wersety</h2><p>Co mówią nasze publikacje i kto spoza nich się z tym zgadza.</p>${[...T].map(([b, X]) => `<h3 id="spk${b}">${esc(KSIEGI[b - 1])}</h3><div class="spl">${X.map(x => `<button data-sporny="${x.k}"><b>${esc(x.naz)}</b><small>${esc(x.tyt)}</small></button>`).join('')}</div>`).join('')}`;
  },
  g(t, l) { return t ? `<p class="male ggd">Gdzie: ${l ? `<a href="${esc(l)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>` : esc(t)}</p>` : ''; },
  glos(x) { return `<div class="spgl"><p class="gwy"><b>${esc(x.t)}</b></p><p class="male">${esc(x.a)}: ${esc(x.kim)}</p><p>${esc(x.arg)}</p>${this.g(x.g, x.l)}</div>`; },
  /* Zdania z naszych publikacji są już przy słowach tego wersetu, więc stąd je bierzemy. */
  async nasze(x) {
    const b = +x.k.split(':')[0]; if (b < 40) return ''; const d = await Greka.wez(b); if (!d) return '<p>Nie udało się wczytać publikacji. Połącz się z internetem i spróbuj jeszcze raz.</p>'; Greka.k = b; const juz = new Set();
    return Object.entries(x.s).flatMap(([k, L]) => L.flatMap(s => d.Q.filter(q => q.t === 'pub' && q.v.includes(k) && q.s.includes(s) && !juz.has(q.o) && juz.add(q.o)).map(q => Greka.publ(q)))).join('');
  },
  /* Pełne opracowanie: o co chodzi w wersecie, a potem argument po argumencie. */
  pelne(x) { return `<h2>O co chodzi</h2><p>${esc(x.kon)}</p><h2>Co mówią nasze publikacje</h2>${x.op.map(([n, t, g, l], i) => `<div class="gpu"><p class="gwy"><b>${i + 1}. ${esc(n)}</b></p><p>${esc(t)}</p>${this.g(g, l)}</div>`).join('')}`; },
  async ekran(k) {
    const D = await this.wez(), x = D?.find(y => y.k === k); if (!x) { bib = {tl: 1}; return Greka.spis(); }
    const [b, c, w] = x.k.split(':').map(Number), tekst = L => L.map(([t, g, l]) => `<div class="gpu"><p>${esc(t)}</p>${this.g(g, l)}</div>`).join('');
    await ekran('biblia', `<div class="por bib gsp spo"><button class="link" data-spw="1">‹ Tłumaczenie</button><h1>${esc(x.naz)}</h1><p class="spt"><b>${esc(x.tyt)}</b></p><div class="gak">${b < 40 ? '' : '<button class="prop" data-spg="1">Greka słowo po słowie</button>'}<button class="prop" data-spm="1">Moje myśli</button></div>
      ${x.op ? this.pelne(x) : `<p>${esc(x.spor)}</p><h2>Nasze publikacje</h2>${await this.nasze(x)}${tekst(x.pub || [])}`}${x.gl.length ? `<h2>Inni też tak uważają</h2><p class="male">To wypowiedzi osób spoza naszych publikacji. W tej sprawie się z nimi zgadzają, ale w innych mogą mieć inne zdanie.</p>${x.gl.map(y => this.glos(y)).join('')}` : ''}${x.pewne.length ? `<h2>Warto wiedzieć</h2>${tekst(x.pewne)}` : ''}${x.prz.length ? `<h2>Inne przekłady</h2>${x.prz.map(([t, kto, g, l]) => `<div class="gpu"><p>${esc(t)}<br><small>${esc(kto)}</small></p>${this.g(g, l)}</div>`).join('')}<p class="male">Przekłady angielskie podaję po polsku, możliwie dosłownie.</p>` : ''}</div>`);
    $('#edytor').scrollTop = 0;
    $('.spo').onclick = bezp(async e => { const z = e.target.closest('button')?.dataset; if (!z) return; if (z.spw) { bib = {tl: 1}; return bibliaEkran(); } if (z.spg) return Greka.otworz(c, w, b); if (z.spm) return pokazWerset({b, c, W: [w], nazwa: `${Greka.naz(b)} ${c}:${w}`, ...adres('bible=' + bibl(b, c, w))}); });
  }
};
