'use strict';
/* Strony tematów: dzieli notatki na myśli, wykrywa powtórki po słowach, ocenia wartość i proponuje dział. */
const SEKCJE = ['Perły', 'Definicja', 'Co mówi Biblia', 'Przykłady', 'Doświadczenia', 'Próby', 'Inne myśli', 'Poczucie humoru', 'Przysłowia i powiedzenia', 'Historie obrazowe', 'Wykłady i dłuższe notatki'];
const OGOLNE = /^(ulubion.*|❤.*|przyklad|doswiadczenie|wyklad.*|notatki|wazne|perl.*)$/;  // te etykiety nie mówią o temacie
const POSPOLITE = new Set('jest jego jemu jezeli jesli kiedy ktory ktora ktore ktorzy ktorych ktorym ktorej ktorego bedzie beda bylo byla byly bardzo tego temu tych tymi tylko takze takie taki taka rowniez przez przed poniewaz dlatego dlaczego oraz albo moze moga mozna mozemy mamy mial miala swoje swoja swoj swoich swojego naszego nasze nasza naszych nasz siebie sobie sposob wszystko wszyscy wszystkich innych inni inne inny czyli wiec wtedy teraz zawsze nigdy nawet jeszcze juz jako jaki jaka jakie jakis cos ktos czego czemu gdzie gdyby zeby aby chce chcemy trzeba powinnismy powinien robic zrobic kazdy kazda wiele duzo mysle jehowa jehowy jehowie jehowe'.split(' '));
const WZORY = {
  def: /\b(definicj|oznacza\b|to znaczy|czym jest|co to jest|slowo (hebr|grec)|hebrajsk|greck|pochodzi od|polega na|bywa tlumacz|doslownie)/,
  dos: /\b(doswiadczeni|pewien|pewna (siostr|kobiet|osob|dziewcz)|pewne malzen|opowiad|opowiedz|przezyci|wspomina|byl[ea]m\b|mial[ea]m\b|broadcast)/,
  prz: /\b(przyklad|ilustracj|wyobraz|porownan|porownaj|podobnie jak|tak jak|jak gdyby|niczym)/,
  pro: /\b(prob[ayei]\b|proby|wyproba|wyprob|trudnosc|trudne|przeszkod|pokus|walk[ai]|walcz|pych[aiyoe]|pyszn|zmaga|przesladow|cierpi)/
};
const LUDZIE = new RegExp('\\b(' + DRZEWO.find(p => p[0] === 'postacie')[2].flatMap(g => g[2].split(' ')).filter(s => s[0] === '!').map(s => s.replace(/^!=?/, '')).filter(s => s.length > 3).join('|') + ')');
const LACZNIK = /^(ale|a|i|to|wiec|dlatego|bo|on|ona|oni|jego|jej|ich|tak|taki|taka|takie|ten|ta|te|tam|wtedy|dzieki|czyli|jednak|poniewaz|gdy|tez|podobnie|mimo)\b/;
const ZBEDNE = new Set('jest oraz albo przez dla nie czy jak ale tak ten tego tym aby zeby sie moj moja moje mnie jego jej ich pod nad przy ktory ktora ktore ktorzy jaki jaka jakie gdzie kiedy bardzo tylko juz jeszcze byc bylo byl cos ktos'.split(' '));
/* Początek słowa wspólny dla jego odmian. */
const pien = w => { const x = w.replace(/n(osc|osci|oscia)$/, 'n').replace(/(ami|ach|ego|emu|owi|ych|ymi|iem|iej|anie|enie|ania|enia)$/, m => w.length - m.length > 3 ? '' : m); return x !== w ? x : w.length >= 7 ? w.slice(0, -2) : w.length >= 5 ? w.slice(0, -1) : w; };
const BLISKIE = ['smut przygneb depres zalam', 'zalob zmarl smierc utrat', 'zmartwien martwi zamart niepokoj lek obaw', 'strach bac boi lek obaw', 'gniew zlosc zlosci zdenerw', 'klotni konflikt spor nieporozum', 'radosc rados szczesc', 'pokor skromn', 'pych dum wynios', 'wybacz przebacz', 'cierpliw wielkodus', 'pieniadz pienied material bogact finans ekonomicz ubost', 'wojn przemoc zbrojn', 'sluzb glosze kazan', 'lusterk lustr zwierciad', 'dzieck dzieci corka corki syn', 'maz mezow mezem zona zony zone malzen', 'mlodz nastolat', 'znieche zalam poddac', 'zmecz wyczerp', 'samotn opuszcz', 'plotk obmaw oczern', 'chorob chory chora bol zdrow', 'modlitw modli blaga', 'studiow studium', 'przyjaz przyjaci', 'wdziecz dzieku', 'watpli niepewn', 'kuszen pokus', 'nadziej raj', 'uczciw prawdomow', 'klamst klam oszust', 'zazdros zawis', 'szatan diab demon', 'zmartwych wskrzes'].map(x => x.split(' '));
function odleglosc(a, b, max) { let p = [...Array(b.length + 1).keys()], pp = null; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (pp && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], pp[j - 2] + 1); } if (Math.min(...c) > max) return 9; pp = p; p = c; } return p[b.length]; }
const SZKICOWE = new Set('szkic przemowienie wyklad minut minuty wstep zakonczenie omow omowic odczytaj odczytac przeczytaj uwydatnij podkresl wykaz pokaz zobacz punkt akapit studium ilustracja'.split(' '));
/* Słowa z tytułów, które same nie są hasłem. Liczą się tylko w dłuższym wyrażeniu, na przykład „słowo prorocze”. */
const NIEHASLA = new Set('boga bogu bogiem boze bozy bozego bozej boza jezus jezusa jezusem jezusowi szkic czlowiek ludzi ludzie ludziom ludzmi osoba osoby osobe osob kazdy kazdej kazde czas czasu czasy czasow swiat swiata swiecie zycie zycia zyciu ziemia ziemi ziemie czesc czesci czescia wyklad wyklady wykladu publiczne publiczny ilustracje ilustracji przyklad przyklady przykladu czym inny innymi swoim swojej wyjasnij wyjasnic pomoze pomoz pomoc pomaga pomagac zachec zachecic maja czesto naprawde wobec trzy trzymaj trzymac wykorzystac cechy cecha uczyc uczy wplyw praktyczne biblijnych biblijne biblijna biblijny dobre dobry dobra dobrze nowy nowe nowa rzecz rzeczy sprawa sprawy dzien dnia dzis dzisiaj wazne wazny wielki wielka maly male prawdziwy prawdziwa prawdziwe zachowac zachowaj szukac okazuj okazywac temat tematy slowo slowa slow droga pierwszy pierwsze drugi ostatni mowi mowic mowa robi mysl mysli stary nasz twoj twoje twoja jestes jaka zostac miec dawac daje brac byc zyc szkicu rozne roznych musza musi wiecej niz nam nas sluchaczy sluchacze roku lata materialow materialy wiemy wiedziec dalej istnieje istniec patrzec dzialania dzialac trudne trudnych kierowac kieruja pomoca przykladem potrzeby potrzebuje okazywanie nawzajem uwaga uwage mowcy mowca stanie stan dzieki wielu wiele ludu podzialu wersetow werset wersety oznacza bardziej przynosi mogli zgodnie bez obecnie chodzi regularnie bysmy chociaz mimo wymagania porzadny korzysci korzysc cieszyc minut minuty dbac podstawa wynik skutek sytuacja powod powody kwestia strona strony chwila celu cel wszelkie roznego rodzaju pytanie pytania odpowiedz omowienie zastosuj zastosowanie ciebie tobie wzgledem powinno powinna niektorzy samym samego miedzy nalezy wszystkie zostanie wydarzy dotyczace wiekszosc punkty cele wydarzenia chodzic poznac'.split(' ').map(pien));
const tylkoTlo = w => w.length < 3 || /^\d/.test(w) || /^(ich|nam|nas|was|rok|pan|raz|dwa|sam|ani|tez|lub|gdy|moc|ile|oni|ona|ono|min|nim|nia|nich|niej|niego|zna|tam|tylu|ilu|kto|coz|skad|dokad|bede|bedac|mozna)$/.test(w) || /(aln|arn|ecn|odn|zn|eln|own|atn|etn|yln|ebn|ewn|oln)ie$/.test(w) || NIEHASLA.has(pien(w)) || ZBEDNE.has(w) || POSPOLITE.has(w) || SZKICOWE.has(w);
/* Rodzaj myśli do podpisu w propozycjach. */
const rodzajM = l => l.sek === 'Poczucie humoru' ? 'Humor' : l.sek === 'Przysłowia i powiedzenia' ? 'Przysłowie' : l.sek === 'Historie obrazowe' ? 'Historia' : l.sek === 'Doświadczenia' ? 'Doświadczenie' : l.sek === 'Przykłady' || /\b(jest jak|to jak|podobnie jak|niczym|wyobraz sobie|jak gdyby)\b/.test(l.n) ? 'Przykład' : l.sek === 'Perły' ? 'Perełka' : l.sek === 'Co mówi Biblia' ? 'Werset' : 'Myśl';
const DAWNE = 2020;  // notatki sprzed tego roku trafiają niżej, do przejrzenia
const ileSlow = t => (t.match(/[\p{L}\p{N}]+/gu) || []).length;
const rdzenie = t => new Set(slowa(t).filter(w => w.length >= 4 && !POSPOLITE.has(w)).map(w => rdzen(w).slice(0, 6)));

Object.assign(Silnik.prototype, {
  /* Krótka notatka to jedna myśl; długa dzieli się na akapity po najwyżej ok. 70 słów. */
  mysliZ(tytul, tresc) {
    const T = (tytul || '').trim(), L = (tresc || '').split(/\r\n|\r|\n|\u2028/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean), W = []; if (!L.length) return [];
    let b = []; const kon = () => { if (b.length) W.push(b.reduce((a, l) => a + (/[.!?:;,…–-]$/.test(a) ? ' ' : '. ') + l)); b = []; }, razem = ileSlow(L.join(' '));
    for (const l of L) { if (razem > 70 && b.length && ileSlow(b.join(' ') + l) > 70) kon(); if (ileSlow(l) > 110) { kon(); for (const z of l.match(/[^.!?]+[.!?]*\s*/g) || [l]) { if (b.length && ileSlow(b.join(' ') + z) > 70) kon(); b.push(z.trim()); } kon(); } else b.push(l); } kon();
    if (T && (T.endsWith('?') || ileSlow(W[0]) < 10)) W[0] = T + (/[?!.:]$/.test(T) ? ' ' : ': ') + W[0]; return W;
  },
  mysliN(n) { return n.my ||= this.mysliZ(n.tytul, n.tresc).map(t => ({n, t, r: rdzenie(t)})); },
  indeksMysli() {
    if (this._mi) return this._mi; const I = this._mi = {p: new Map(), ile: 0}; for (const n of this.n.values()) this.doIndeksu(n); return I;
  },
  doIndeksu(n) { const I = this._mi; if (!I) return; for (const m of this.mysliN(n)) { I.ile++; for (const r of m.r) { const x = I.p.get(r); if (x) x.push(m); else I.p.set(r, [m]); } } },
  waga(r) { const I = this.indeksMysli(); return Math.log(1 + I.ile / (1 + (I.p.get(r)?.length || 0))); },
  /* Jaka część myśli a (ważona rzadkością słów) jest już w b. */
  podob(a, b) { let w = 0, s = 0, k = 0; for (const r of a) { const x = this.waga(r); s += x; if (b.has(r)) { w += x; k++; } } return a.size < 3 || k < Math.min(4, a.size) ? 0 : w / s; },
  znajdzMysl(t, bez, ile = 3, prog = .5) {
    const I = this.indeksMysli(), a = rdzenie(t), P = new Map(); if (a.size < 3) return [];
    for (const r of [...a].sort((x, y) => this.waga(y) - this.waga(x)).slice(0, 14)) for (const m of I.p.get(r) || []) if (m.n.guid !== bez && this.n.get(m.n.guid) === m.n) P.set(m, (P.get(m) || 0) + 1);
    return [...P].filter(x => x[1] >= Math.min(3, a.size)).map(([m]) => [m, this.podob(a, m.r)]).filter(x => x[1] >= prog).sort((x, y) => y[1] - x[1]).slice(0, ile).map(([m, s]) => ({guid: m.n.guid, tekst: m.t, zrodlo: m.n.zrodlo, tytul: m.n.tytul.trim(), ile: Math.round(s * 100), kiedy: m.n.utworzono}));
  },
  sekcjaDla(t, n) { const s = normS(t); return WZORY.def.test(s) ? 'Definicja' : WZORY.dos.test(s) ? 'Doświadczenia' : WZORY.prz.test(s) || LUDZIE.test(normS(t.replace(WERSET, ' '))) ? 'Przykłady' : WZORY.pro.test(s) ? 'Próby' : n?.ref?.lok?.BookNumber || wersety(t).length ? 'Co mówi Biblia' : 'Inne myśli'; },
  /* Punktuje to, co da się zmierzyć: długość, wersety, przykład, zastosowanie, ulubione i datę. */
  wartosc(t, n, gal, dl = 0) {
    const l = ileSlow(t), s = normS(t); let p = l < 8 ? -4 : l < 14 ? 0 : l <= 90 ? 2 : 1; const w = wersety(t).length; p += Math.min(2, w * .8);
    if (WZORY.prz.test(s) || WZORY.dos.test(s)) p += 1; if (WZORY.def.test(s)) p += 1; if (/\b(dlatego|dzieki temu|to uczy|uczy nas|wniosek|chce |moge |postar|pomaga)/.test(s)) p += .7; if (/\?$/.test(t.trim())) p -= 1;
    if (/^(\d+ \d|\d+ [\p{Lu}„])/u.test(t)) p -= 3; if (/^(piesn|referat|przemowienie|czytanie bibl)|\(\d+ min/.test(s)) p -= 4; if (/^[\p{Ll}]|^(A|Ale|Poza tym|Dlatego|Także|Ponadto|Oprócz tego) /u.test(t)) p -= 1.2; if (dl > 180) p -= 2;  // wklejone i wyrwane fragmenty
    if (gal && this.propozycje({ne: '', nt: '', nc: s, k: null}).includes(gal)) p += 1.5;
    if (n) { if (n.k === 'mwb') p -= 1; if (this.D.przypiete.has(n.guid) || /ulubion|perl/.test(n.ne)) p += 3; const r = +String(n.utworzono).slice(0, 4); if (r && r < DAWNE) p -= 3; else if (r) p += Math.min(1, (r - DAWNE) / 6); } else p += 1; return p;
  },
  /* Nagłówki strony tematu: [poziom, tekst] w kolejności ze strony. */
  spisT(gal) {
    const st = this.stronaT(gal), b = st && this.D.bogata.get(st), C = this._spisy ||= new Map(), c = C.get(gal); if (b && c?.b === b) return c.w; const html = b?.html; if (!html) return [];
    const zn = {amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' '}, w = [...html.matchAll(/<h([23])\b[^>]*>(.*?)<\/h\1>/gs)].map(m => [+m[1], m[2].replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|nbsp);/g, (_, x) => zn[x]).replace(/&#(\d+);/g, (_, x) => String.fromCodePoint(+x)).trim()]);
    C.set(gal, {b, w}); return w;
  },
  stronaT(gal) { const g = this.D.temat.get(gal); return g && this.n.has(g) ? g : null; },
  /* src: {gal} cała gałąź, {guid} jedna notatka, {tekst} świeżo wpisana myśl. */
  zbierz({gal, guid: jedna, tekst}) {
    this.drzewo(); let N, prop = []; const wybrany = gal;
    if (tekst !== undefined) { const p = {tytul: '', tresc: tekst, ne: '', nt: '', nc: normS(tekst), k: null, tagi: new Set()}; prop = this.propozycje(p); gal ||= prop[0]; N = [[null, this.mysliZ('', tekst)]]; }
    else if (jedna) { const n = this.n.get(jedna); if (!n) throw Error('Nie ma takiej notatki.'); prop = this.propozycje(n); gal ||= this.galazN(n).id; N = [[n, this.mysliN(n).map(m => m.t)]]; }
    else { const st = this.stronaT(gal); N = [...this.n.values()].filter(n => n.guid !== st && this.galazN(n).id === gal).map(n => [n, this.mysliN(n).map(m => m.t)]); }
    // Pojedyncza myśl: szukaj jej na wszystkich stronach tematów, nie tylko w zgadniętym.
    const malo = !!jedna || tekst !== undefined, naStr = new Map(); if (malo) { const T = new Map([...this.D.temat].filter(([a]) => !FILMOWY(a)).map(([a, b]) => [b, a])); for (const t of N[0][1]) { const x = this.znajdzMysl(t, jedna, 8, .75).find(x => T.has(x.guid)); if (x) naStr.set(t, {tekst: x.tekst, gal: T.get(x.guid)}); } const p = [...naStr.values()][0]; if (p && !wybrany) gal = p.gal; }
    const st = gal && this.stronaT(gal), mam = []; if (st && st !== jedna) for (const l of this.n.get(st).tresc.split('\n')) { const t = l.replace(/^[•☐☑\s]+/, '').trim(); if (t && !SEKCJE.includes(t)) mam.push({t, r: rdzenie(t)}); }
    const K = N.flatMap(([n, W]) => W.map(t => ({n, t, r: rdzenie(t), p: this.wartosc(t, n, gal, n ? n.dl ??= ileSlow(n.tresc) : 0)}))).sort((a, b) => b.p - a.p), wy = [], wziete = [];
    for (const k of K) {
      let naj = 0, z = null, naStronie = false; for (const [A, s] of [[mam, true], [wziete, false]]) for (const m of A) { const x = k.r.size < 3 ? +(normS(k.t) === normS(m.t)) : this.podob(k.r, m.r); if (x > naj) { naj = x; z = m; naStronie = s; } }
      const inna = naStr.get(k.t); if (inna && naj < .75) { naj = 1; naStronie = true; const a = [...k.r], L = this.n.get(this.stronaT(inna.gal)).tresc.split('\n').map(l => ({t: l.replace(/^[•\s]+/, ''), r: rdzenie(l)})); z = L.sort((x, y) => a.filter(r => y.r.has(r)).length - a.filter(r => x.r.has(r)).length)[0]; }
      const stan = naj >= .75 ? 'jest' : k.p < 0 && !malo ? 'slabe' : 'nowe'; if (stan !== 'jest') wziete.push(k);
      wy.push({guid: k.n?.guid ?? null, tekst: k.t, zrodlo: k.n?.zrodlo || '', rok: k.n ? String(k.n.utworzono).slice(0, 4) : '', stan, naj: naj >= .42 ? z.t : '', naStronie, sekcja: this.sekcjaDla(k.t, k.n), p: k.p});
    }
    let i = 0; const zN = new Map(); for (const w of wy) if (w.stan === 'nowe') { if (malo) w.stan = 'perla'; else if (i < 12 && w.p >= 2.5 && !w.naj && (zN.get(w.guid) || 0) < 2) { w.stan = 'perla'; zN.set(w.guid, (zN.get(w.guid) || 0) + 1); i++; } }
    return {gal: gal ? this.opisG(gal) : null, prop, strona: st || null, notatek: N.length, mysli: wy};
  },
  /* Które z różnych wersji stron trzeba połączyć (dwa urządzenia albo poprawka w JW Library). */
  sklejki() { const T = new Map([...this.D.temat].map(([a, b]) => [b, a])); return (this._sklej || []).filter(x => T.has(x.guid) && this.n.has(x.guid) && !FILMOWY(T.get(x.guid))).map(x => ({gal: T.get(x.guid), tresc: x.tresc, html: x.html})); },
  myslStrony(gal) { const st = this.stronaT(gal); return st ? this.n.get(st).tresc.split('\n').map(l => l.replace(/^[•☐☑\s]+/, '').trim()).filter(t => t && !SEKCJE.includes(t)).map(t => ({t, r: rdzenie(t)})) : []; },
  jestW(t, L, prog = .75) { const r = rdzenie(t), n = normS(t); return L.find(m => normS(m.t) === n || r.size >= 3 && this.podob(r, m.r) >= prog) || null; },
  /* Myśl z filmu przeniesiona do innego tematu: na starej stronie nie jest zgubiona. */
  kluczP(gal, t) { t = t.replace(/[↗•☐☑\s]+/g, ' ').trim(); return crc32(new TextEncoder().encode(gal + '|' + t)).toString(36) + '.' + t.length; },
  brakMysli(gal, M) { const P = new Set(this.meta('przen')), L = this.myslStrony(gal), goly = t => t.replace(/[↗•☐☑\s]+/g, ' ').trim(), S = new Set((this.n.get(this.stronaT(gal))?.tresc || '').split('\n').map(goly)); return M.filter(m => !S.has(goly(m.tekst)) && !P.has(this.kluczP(gal, goly(m.tekst))) && !this.jestW(m.tekst, L, .92)); },
  /* Plan dla nowych notatek z JW Library: temat z etykiety, potem z treści; powtórki i strzępy pomija. */
  planAuto(lista) {
    this.drzewo(); this.indeksMysli(); const wy = [], S = new Map(), T = new Map([...this.D.temat].filter(([a]) => !FILMOWY(a)).map(([a, b]) => [b, a])), strona = g => { if (!S.has(g)) S.set(g, this.myslStrony(g)); return S.get(g); };
    for (const {guid: g, stare} of lista) {
      const n = this.n.get(g); if (!n) continue; const et = n.ne, tyt = n.tytul.replace(/\s+/g, ' ').trim(), zEt = n.tagi.size > 0, slow = ileSlow(n.tresc); let W = this.mysliZ(n.tytul, n.tresc);
      if (!W.length) W = tyt && (zEt || ileSlow(tyt) >= 6) ? [tyt] : zEt && n.b ? [n.zrodlo] : [];
      const w = {guid: g, tekst: W.join(' ') || tyt || n.zrodlo || 'Pusta notatka', zrodlo: W[0] === n.zrodlo ? '' : n.zrodlo, etyk: [...n.tagi].map(t => t.trim())}; w.prop = this.propozycje(n).slice(0, 3);
      if (stare) { const bylo = [...this.mysliZ(...stare), stare[0]].map(t => ({t, r: rdzenie(t)})); W = W.filter(t => !this.jestW(t, bylo, .95)); if (!W.length) continue; w.tekst = W.join(' '); }
      wy.push(w); if (!W.length || !zEt && (ileSlow(w.tekst) < 5 || n.k === 'mwb' && slow <= 8 || /^(piesn|czytanie biblii)\b/.test(normS(w.tekst)))) { w.stan = 'krotkie'; continue; }
      const dl = ileSlow(w.tekst) > 130, t = w.tekst, pg = this.D.galaz.get(g), P = this.punkty(n), T0 = this.tematyMysli(n.tytul + '. ' + t), gale = pg ? [pg] : P.some(x => x.et || x.p >= 500) ? this.pewne(n, dl) : this.wyrazne(T0); w.prop = [...new Set([...P.filter(x => x.et || x.p >= 500).map(x => x.g), ...T0.filter(x => x.s > T0[0].s * .45).map(x => x.g)])].slice(0, 4); if (dl) { w.link = 1; w.nazwa = tyt || t.slice(0, t.lastIndexOf(' ', 90)) + '…'; w.tekst = t.slice(0, 500); }
      w.sekcja = dl ? 'Wykłady i dłuższe notatki' : /perl|ulubion|❤/.test(et) ? 'Perły' : /doswiadcz/.test(et) ? 'Doświadczenia' : /przyklad|ilustracj/.test(et) ? 'Przykłady' : /definicj|czym jest/.test(et) ? 'Definicja' : this.sekcjaDla(t, n);
      const inne = this.znajdzMysl(t, g, 8, .75).filter(x => T.has(x.guid)).map(x => T.get(x.guid)), co = dl ? w.nazwa : t; w.gale = []; for (const x of new Set([...gale, ...(gale.length ? [] : inne)])) { const m = this.jestW(co, strona(x), dl ? .95 : .75); if (m) { w.naj = m.t; w.byla = x; } else if (gale.includes(x)) { w.gale.push(x); strona(x).push({t: co, r: rdzenie(co)}); } }
      w.stan = w.gale.length ? 'dopisz' : w.naj ? 'jest' : 'bez'; if (w.stan !== 'jest' && !dl) { w.pody = {}; for (const x of new Set([...w.gale, ...w.prop])) { const p = this.podtemat(t, x); if (p) w.pody[x] = p; } if (w.stan === 'bez') w.nowy = this.nowyT(t, n.tytul, T0); }
    }
    for (const w of wy) if (w.stan === 'bez') for (const [g, L] of S) { const m = this.jestW(w.link ? w.nazwa : w.tekst, L, w.link ? .95 : .75); if (m) { w.stan = 'jest'; w.naj = m.t; w.byla = g; break; } }  // powtórka notatki z tej samej kopii
    return wy;
  },
  /* ---- rozdzielanie jednej notatki na różne tematy ---- */
  /* Każdy akapit albo punkt listy to osobna myśl. Nagłówek i urwane zdanie zostają z tym, co po nich, żeby myśl była zrozumiała. */
  mysliOsobne(tresc) {
    const L = (tresc || '').split(/\r\n|\r|\n|\u2028/).map(l => l.replace(/^[•☐☑\-–\s]+/, '').replace(/\s+/g, ' ').trim()).filter(Boolean), W = []; let b = '';
    for (const l of L) { const t = b ? b + (/[.!?:;,…–-]$/.test(b) ? ' ' : ': ') + l : l; if (l !== L.at(-1) && (/[:,–-]$/.test(l) || ileSlow(t) < 4)) { b = t; continue; } b = ''; if (W.length && ileSlow(t) < 4) W[W.length - 1] += ' ' + t; else W.push(t); }
    return W.flatMap(t => this.dzielAkapit(t));
  },
  /* Akapit o kilku sprawach dzieli tylko tam, gdzie temat wyraźnie się zmienia. */
  dzielAkapit(t) {
    const Z = (t.match(/[^.!?…]+(?:[.!?…]+(?=\s+[\p{Lu}„"0-9]|$)|[.!?…]+|$)["”)]*\s*/gu) || [t]).reduce((a, z) => { const p = a.at(-1); if (p !== undefined && (ileSlow(p) < 5 || !/[.!?…]["”)]*\s*$/.test(p) || /\b(np|tj|tzn|itd|por|zob|ks|w|r|\p{L}{2,5}|\d+)\.\s*$/iu.test(p) && !/^\p{Lu}/u.test(z) || /^\d/.test(z))) a[a.length - 1] = p + z; else a.push(z); return a; }, []);
    if (Z.length < 2) return [t]; const W = []; let tem = null;
    for (const z of Z) { const T = this.tematyMysli(z), moc = this.wyrazne(T, 1.2).length ? new Set(T.map(x => x.g)) : null; if (W.length && (!moc || !tem || [...moc].some(x => tem.has(x)) || LACZNIK.test(normS(z)))) { W[W.length - 1] += z; if (moc) tem = tem ? new Set([...tem, ...moc]) : moc; } else { W.push(z); tem = moc; } }
    return W.map(x => x.trim());
  },
  /* Wszystkie myśli ze stron tematów z tematem i podtytułem, pod którym leżą. Słowa o tym samym znaczeniu liczą się jak jedno (slowaT). */
  indeksStron() {
    const C = this._str ||= new Map(), W = this.spisSlow().W; if (this._strI?.W === W) return this._strI; const zrodla = /\s*\([^()]*[„”][^()]*\)\s*$/, D = [], df = new Map(), p = new Map(); let ile = 0;
    for (const l of W) { if (FILMOWY(l.g) || l.g === 'w-ulubione') continue; const k = l.pod + '|' + l.x; let m = C.get(k); if (!m) C.set(k, m = {t: l.x, r: rdzenie(l.x), T: [...slowaT(l.x.replace(zrodla, '') + ' ' + l.pod)]}); if (m.r.size >= 3) { ile++; const x = {t: m.t, r: m.r, g: l.g}; for (const r of m.r) { const y = p.get(r); if (y) y.push(x); else p.set(r, [x]); } } D.push({g: l.g, pk: l.sek + '|' + l.pod, T: m.T}); for (const [r] of m.T) df.set(r, (df.get(r) || 0) + 1); }
    const n = D.length || 1, idf = new Map([...df].map(([r, x]) => [r, Math.log(1 + n / (x + 1))])), G = new Map(), inv = new Map(), dod = (M, k, d) => { let c = M.get(k); if (!c) M.set(k, c = {n: 0, t: new Map(), P: new Map()}); c.n++; for (const [r, w] of d.T) c.t.set(r, (c.t.get(r) || 0) + w); return c; };
    for (const d of D) { const c = dod(G, d.g, d); if (!d.pk.endsWith('|')) dod(c.P, d.pk, d); let q = 0; for (const [r, w] of d.T) { q += (w * idf.get(r)) ** 2; const y = inv.get(r); if (y) y.push([d, w]); else inv.set(r, [[d, w]]); } d.d = Math.sqrt(q) || 1; }
    const wagi = c => { c.v = new Map(); let q = 0; for (const [r, x] of c.t) { const w = Math.log(1 + 1.5 * x / Math.sqrt(c.n)) * idf.get(r); c.v.set(r, w); q += w * w; } c.d = Math.sqrt(q) || 1; }; for (const [g, c] of G) { wagi(c); for (const y of c.P.values()) wagi(y); c.naz = new Set(slowaT(this._gal.get(g)?.nazwa || '').keys()); }
    return this._strI = {W, p, ile, n, df, idf, G, inv};
  },
  /* Jak bardzo myśl pasuje do każdego tematu: słowa typowe dla tematu, jego nazwa i najbliższe myśli, które już tam leżą. */
  ocenyT(t) {
    const I = this.indeksStron(), A = [...slowaT(t)].filter(x => I.idf.has(x[0])), O = new Map(); if (!A.length) return O; let d = 0; for (const [r, w] of A) d += (w * I.idf.get(r)) ** 2; d = Math.sqrt(d) || 1;
    const B = new Map(), N = new Map(); for (const [r, w] of A) { const z = w * I.idf.get(r) ** 2; for (const [m, k] of I.inv.get(r)) B.set(m, (B.get(m) || 0) + z * k); } for (const [m, x] of B) { const c = x / d / m.d; if (c < .1) continue; const L = N.get(m.g); if (L) L.push(c); else N.set(m.g, [c]); }
    for (const [g, c] of I.G) { if (!this._gal.has(g)) continue; let nb = 0, cs = 0, nz = 0; for (const [r, w] of A) { const q = I.df.get(r) / I.n, i = w * I.idf.get(r); nb += w * Math.max(-.7, Math.log(((c.t.get(r) || 0) + 25 * q) / (c.n + 25) / q)); cs += i * (c.v.get(r) || 0); if (c.naz.has(r)) nz += i; } O.set(g, .15 * nb / Math.sqrt(A.length) + 10 * cs / d / c.d + 3 * nz / d + 3 * (N.get(g) || []).sort((x, y) => y - x).slice(0, 5).reduce((s, x, i) => s + x / (i + 1), 0)); }
    return O;
  },
  /* Do których tematów pasuje myśl. Reszta notatki (kon: oceny z ocenyT) podpowiada, o czym jest całość. */
  tematyMysli(t, kon) { this.drzewo(); return [...this.ocenyT(t)].map(([g, s]) => ({g, s: s + (kon ? .6 * (kon.get(g) || 0) : 0)})).sort((x, y) => y.s - x.s).slice(0, 8); },
  /* Podtytuł na stronie tematu, pod który myśl pasuje najlepiej, albo null. */
  podtemat(t, gal) {
    const I = this.indeksStron(), c = I.G.get(gal); if (!c) return null; const A = [...slowaT(t)].filter(x => I.idf.has(x[0])); let d = 0, naj = .2, w = null; for (const [r, k] of A) d += (k * I.idf.get(r)) ** 2; d = Math.sqrt(d) || 1;
    for (const [k, p] of c.P) { const i = k.indexOf('|'), sek = k.slice(0, i); if (sek === 'Wykłady i dłuższe notatki' || /^(z (moich|publikacji|material|biblii|notatek)|cale mater)/.test(normS(k.slice(i + 1)))) continue; let s = 0; for (const [r, x] of A) s += x * I.idf.get(r) * (p.v.get(r) || 0); s /= d * p.d; if (s > naj) { naj = s; w = {sek, pod: k.slice(i + 1)}; } } return w;
  },
  /* Tematy na tyle wyraźne, by dopisać bez pytania: jeden albo dwa, gdy odstają od reszty. */
  wyrazne(T, prog = 2.2) { const s = i => T[i]?.s || 0; return s(0) < 3 ? [] : s(0) - s(1) >= prog ? [T[0].g] : s(1) - s(2) >= prog ? [T[0].g, T[1].g] : []; },
  /* Istniejące tematy i podtytuły podobne do podanej nazwy, żeby nowy temat nie powtarzał tego, co już jest. */
  podobneT(nazwa) {
    this.drzewo(); const kl = t => new Set(slowa(t).filter(w => !tylkoTlo(w) && !/^(radz|dbani|sposob|jak$)/.test(w)).flatMap(w => { const P = pojecia(w); return P.length ? P : [trzon(w)]; })), a = kl(nazwa), W = new Map(); if (!a.size) return [];
    const spr = (t, g, pod) => { const b = kl(t); if (!b.size) return; let k = 0; for (const x of a) if (b.has(x)) k++; const s = .7 * k / a.size + .3 * k / b.size + (pod ? 0 : .1); if (k && s >= .6 && s > (W.get(g)?.s || 0)) W.set(g, {g, pod, s}); };
    for (const x of this._gal.values()) { if (FILMOWY(x.id) || x.id === 'w-ulubione') continue; spr(x.nazwa, x.id, ''); for (const [n, t] of this.spisT(x.id)) if (n === 3) spr(t, x.id, t); } return [...W.values()].sort((x, y) => y.s - x.s).slice(0, 3);
  },
  /* Nazwa nowego tematu dla myśli, do której nic nie pasuje: hasło ze spisu do studium albo krótki tytuł notatki. Tylko gdy takiego tematu ani podtytułu jeszcze nie ma. */
  nowyT(t, tytul, T = []) { const s = normS(t), K = (T[0]?.s || 0) > 3.5 ? [] : STUDIUM.filter(x => x.rx.test(s)).map(x => x.tytul), ty = (tytul || '').trim(); if (ty && ileSlow(ty) <= 4 && !/\d/.test(ty) && !ty.startsWith(ST_TYT)) K.unshift(ty); const p = /^\p{Lu}\p{Ll}{3,}(?:ość|enie|anie|stwo|izm)(?=\s)/u.exec(t); if (p) K.push(p[0]); return K.find(x => !this.podobneT(x).length) || ''; },
  /* Tematy dodane przez użytkownika, których nazwa albo słowa pokrewne padają w myśli. */
  mojeTematy(t, T = []) { const bl = new Set(T.filter(x => x.s > T[0].s * .7).slice(0, 4).map(x => x.g)); return this.propozycje({ne: '', nt: '', nc: normS(t), k: null}).filter(g => this._gal.get(g)?.moj && (!this.stronaT(g) || bl.has(g))); },
  /* Plan rozdzielenia jednej notatki: każda myśl osobno, z tematami albo z powtórką, która już gdzieś jest. */
  planRozdziel(g) {
    const n = this.n.get(g); if (!n) throw Error('Nie ma takiej notatki.'); this.drzewo(); this.indeksMysli(); const I = this.indeksStron(), wy = [], tu = [], kon = this.ocenyT(n.tytul + '. ' + n.tresc.slice(0, 1500)), etyk = [...n.tagi].map(t => t.trim());
    // Myśl zapisana przy wersecie zabiera ze sobą jego adres.
    const aW = wersetyW(n.tytul)[0], zW = aW && aW.i === 0 && aW.k === n.tytul.trim().length ? n.tytul.trim() : '';
    // Odkrycia ze studium idą najpierw do tematu, którego ono dotyczy.
    const stT = n.tytul.startsWith(ST_TYT) ? normS(n.tytul.slice(ST_TYT.length)) : '', stG = stT && [...this._gal.values()].find(x => normS(x.nazwa) === stT && this.stronaT(x.id))?.id;
    const wyk = this.D.wyklady.get(g); for (const t of this.mysliOsobne(wyk && wyk.tekst === n.tresc ? wyk.uwagi.map(u => u.t).join('\n') : n.tytul.startsWith(ST_TYT) ? odkrycia(n.tresc) : n.tresc)) {
      const r = rdzenie(t), w = {guid: g, tekst: t, zrodlo: n.zrodlo || zW, etyk, sekcja: this.sekcjaDla(t, null), gale: []}; wy.push(w); if (ileSlow(t) < 3) { w.stan = 'krotkie'; continue; }
      const P = new Map(); for (const x of r) for (const m of I.p.get(x) || []) P.set(m, (P.get(m) || 0) + 1); let naj = .75, z = null; for (const [m, k] of P) if (k >= Math.min(3, r.size)) { const s = normS(m.t) === normS(t) ? 2 : this.podob(r, m.r); if (s >= naj) { naj = s; z = m; } }
      const u = wyk?.uwagi.find(u => u.t.includes(t)), sz = u && this.D.szkice.get(String(wyk.nr)), T = this.tematyMysli(sz ? [t, u.i >= 0 ? sz.W[u.i][1] : '', sz.tytul].join('. ') : t, kon); w.prop = T.filter(x => x.s > T[0].s * .45).slice(0, 4).map(x => x.g); const moje = this.mojeTematy(t, T); w.prop = [...new Set([...moje, ...w.prop])].slice(0, 4); if (z) { w.stan = 'jest'; w.naj = z.t; w.byla = z.g; continue; }
      const pow = this.jestW(t, tu); if (pow) { w.stan = 'jest'; w.naj = pow.t; w.byla = pow.g; continue; } w.gale = [...new Set([...moje, ...this.wyrazne(T)])].slice(0, 3); if (stG) { w.gale = [...new Set([stG, ...w.gale])].slice(0, 2); w.prop = [...new Set([stG, ...w.prop])].slice(0, 4); } w.stan = w.gale.length ? 'dopisz' : 'bez'; w.pody = {}; for (const x of new Set([...w.gale, ...w.prop])) { const p = this.podtemat(t, x); if (p) w.pody[x] = p; } if (!w.gale.length) w.nowy = this.nowyT(t, n.tytul, T); tu.push({t, r, g: w.gale[0]});
    }
    return wy;
  },
  /* ---- szukanie pojedynczych myśli ---- */
  /* Każda linia strony tematu osobno, razem z tematem, działem i podtytułem, żeby wynik prowadził prosto do myśli. */
  /* Strona tematu jako wiersze [myśl, śródtytuł, podtytuł], bez niczego więcej, żeby samo policzenie myśli nic nie kosztowało. */
  wierszeT(g, f) {
    const st = this.stronaT(g), t = st ? this.n.get(st).tresc : ''; let sek = '', pod = '';
    for (const l of t.split('\n')) { const x = l.replace(/^[•☐☑\s]+/, '').trim(); if (!x || g === 'potrzeby' && x.startsWith('Waga: ')) continue; if (SEKCJE.includes(x)) { sek = x; pod = ''; continue; } if (!/^\s*[•☐☑]/.test(l) && x.length < 90 && !/[.!?…]$/.test(x)) { pod = x; continue; } f(x, sek, pod); }
  },
  /* Ile różnych myśli jest w każdym temacie i dziale. Liczy się raz, a potem tylko dla stron, które się zmieniły. */
  licznikT() {
    const C = this._lic ||= new Map(), K = {}; for (const p of this.drzewo()) { const D = new Set(); for (const {id: g} of p.g) {
      const st = this.stronaT(g); if (!st || g === 'sprawy') continue; const t = this.n.get(st).tresc; let c = C.get(g);
      if (c?.t !== t) { const H = new Set(); this.wierszeT(g, x => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < x.length; i++) { const k = x.charCodeAt(i); a = Math.imul(a ^ k, 2654435761); b = Math.imul(b ^ k, 1597334677); } H.add((a >>> 0) * 2097152 + (b >>> 11)); }); C.set(g, c = {t, H: Float64Array.from(H)}); }
      if (c.H.length) K[g] = c.H.length; for (const h of c.H) D.add(h); } if (D.size) K['#' + p.id] = D.size; }
    return K;
  },
  /* Wiersze jednego tematu. Karty trudnych spraw mają własny ekran i nie mieszają się z myślami do przemówień. */
  linieT(g) {
    const C = this._ssz ||= new Map(), st = this.stronaT(g), t = st && g !== 'sprawy' ? this.n.get(st).tresc : '', c = C.get(g); if (c?.t === t && c.st === st) return c;
    const L = [], P = new Map(); this.wierszeT(t ? g : '', (x, sek, pod) => { let wp = P.get(pod); if (!wp) P.set(pod, wp = new Set(slowa(pod))); L.push({x, sek, pod, g, st, n: normS(x), wp}); }); const w = {t, st, L}; C.set(g, w); return w;
  },
  spisSlow() {
    const C = this._ssz ||= new Map(); this.drzewo(); const zyje = [...this.D.temat.keys()].filter(g => g !== 'sprawy' && this._gal.has(g) && this.stronaT(g)), S = zyje.map(g => this.linieT(g));
    const I = this._sszI; if (I && this._sszS.length === S.length && S.every((c, i) => c === this._sszS[i])) return I;
    this._sszS = S; const V = new Map(), W = []; S.forEach((c, i) => { const naz = new Set(slowa(this._gal.get(zyje[i])?.nazwa || '')); for (const l of c.L) { l.wt = naz; W.push(l); for (const w of new Set(slowa(l.x))) { const y = V.get(w); if (y) y.push(l); else V.set(w, [l]); } } }); return this._sszI = {V, W};
  },
  /* Słowo wpisane → jego odmiany, wyrazy bliskie, a gdy nic nie pasuje, najbliższe słowo mimo literówki. */
  odmiany(w) {
    const {V} = this.spisSlow(), r = pien(w), S = new Map(), dod = (p, waga) => { for (const v of V.keys()) if (v.startsWith(p) && (p.length > 3 || v.length <= p.length + 3)) S.set(v, Math.max(S.get(v) || 0, v === w ? 1 : waga)); }; dod(r, w.length < 4 ? .8 : .9); let popr = '';
    if (!S.size && w.length > 3 && ![...this._gal.values()].some(g => normS(g.nazwa).includes(r))) { let naj = w.length > 7 ? 2.5 : 1.5, ile = 0; for (const [v, L] of V) if (v[0] === w[0] && Math.abs(v.length - w.length) < naj) { const o = odleglosc(v, w, 3); if (o < naj || o === naj && L.length > ile) { naj = o; ile = L.length; popr = v; } } if (popr) dod(pien(popr), .8); }
    const bl = BLISKIE.find(b => b.some(x => r.startsWith(x) || x.startsWith(r) && r.length > 4)), b = new Set(); if (bl) for (const x of bl) if (!r.startsWith(x)) for (const v of V.keys()) if (v.startsWith(x) && !S.has(v)) { S.set(v, .35); b.add(x); }
    return {w, r: popr ? pien(popr) : r, S, popr, b: [...b]};
  },
  /* Myśli, przykłady i doświadczenia osobno. Ta sama rzecz zapisana w kilku tematach jest tu jeden raz, z listą tych tematów. */
  zbiorR() {
    const {W} = this.spisSlow(); if (this._zr?.W === W) return this._zr; const kol = new Map(this.drzewo().flatMap(p => p.g.map(g => [g.id, p.id])).map(([g, p], i) => [g, [g === 'w-ulubione' ? 1e4 : i, p]])), R = {m: new Map(), p: new Map(), d: new Map()};
    W.forEach((l, i) => { l.i = i; }); for (const l of W) { if (!kol.has(l.g)) continue; const r = rodzajM(l), M = R[r === 'Doświadczenie' ? 'd' : r === 'Przykład' || r === 'Historia' ? 'p' : 'm'], x = M.get(l.n); if (x) { if (!x.w.some(y => y.g === l.g)) x.w.push(l); } else M.set(l.n, {t: l.x, n: l.n, w: [l], bib: r === 'Przykład' && (l.pod === 'Z Biblii' || LUDZIE.test(l.n) || kol.get(l.g)[1] === 'postacie' || wersety(l.x).length > 0), por: /\b(jest|sa|to|bywa|dziala|bylo?|czuje sie|wyglada) jak\b|\b(niczym|wyobraz sobie|jak gdyby|przypomina|porownac)\b|\bjak [a-z]+,? (ktor|kt[oó]r)|\b(tak samo|podobnie)\b/.test(l.n)}); }
    const w = {W, kol}; for (const k in R) { for (const x of R[k].values()) x.w.sort((a, b) => kol.get(a.g)[0] - kol.get(b.g)[0]); w[k] = [...R[k].values()].sort((a, b) => kol.get(a.w[0].g)[0] - kol.get(b.w[0].g)[0]); } return this._zr = w;
  },
  /* Ile czego jest w temacie albo dziale. */
  ileR(gdzie) { const Z = this.zbiorR(), w = {}; for (const k of ['m', 'p', 'd']) w[k] = Z[k].filter(x => x.w.some(l => gdzie(l.g, Z.kol.get(l.g)[1]))).length; return w; },
  szukajMysli(q, gal) {
    const {V, W} = this.spisSlow(), cudz = /["„”]([^"„”]+)["„”]/g, frazy = [...q.matchAll(cudz)].map(x => normS(x[1])), wer = /^((?:[123] ?)?[^\d:]+?)\s*(\d{1,3})(?::(\d{1,3}))?$/.exec(q.trim()), b = wer && ksiega(wer[1]);
    const dolacz = L => { const M = new Map(); for (const [l, p] of L) { const x = M.get(l.n); if (x) { if (!x.tez.includes(l.g) && x.gal !== l.g) x.tez.push(l.g); } else M.set(l.n, {guid: l.st, gal: l.g, tekst: l.x, sekcja: l.sek, pod: l.pod, p, tez: []}); } const naz = g => ({id: g, nazwa: this._gal.get(g)?.nazwa || '', strona: this.stronaT(g)}); return [...M.values()].map(x => ({...x, temat: naz(x.gal), tez: x.tez.map(naz)})); };
    if (b) { const c = +wer[2], w = +wer[3] || 0; return {tematy: [], pods: [], mysli: dolacz(W.filter(l => (!gal || l.g === gal) && l.x.includes(c + ':') && wersetyW(l.x).some(y => y.b === b && y.c === c && (!w || y.W.includes(w)))).map(l => [l, 1])), popr: ''}; }
    let T = slowa(q.replace(cudz, ' ')); const wazne = T.filter(w => w.length > 2 && !ZBEDNE.has(w)); if (wazne.length) T = wazne; T = [...new Set(T)].slice(0, 8).map(w => this.odmiany(w)); const P = new Map(), ile = W.length;
    const idf = T.map(t => { let k = 0; for (const v of t.S.keys()) k += V.get(v)?.length || 0; return Math.log(1 + ile / (k + 1)); }), suma = idf.reduce((a, x) => a + x, 0) || 1;
    T.forEach((t, i) => { const naj = new Map(); for (const [v, waga] of t.S) for (const l of V.get(v) || []) if (waga > (naj.get(l) || 0)) naj.set(l, waga); for (const [l, x] of naj) { let a = P.get(l); if (!a) P.set(l, a = []); a[i] = x; } });
    if (!T.length && frazy.length) for (const l of W) P.set(l, []); const wy = [];
    for (const [l, a] of P) {
      if (gal && l.g !== gal || frazy.some(f => !l.n.includes(f))) continue; let s = 0, traf = 0;
      T.forEach((t, i) => { let x = a[i] || 0; if (x < .7 && [...l.wp].some(v => v.startsWith(t.r))) x = .7; if (x < .55 && [...l.wt].some(v => v.startsWith(t.r))) x = .55; if (x) { s += x * idf[i]; traf += idf[i]; } }); const pokr = T.length ? traf / suma : 1; if (pokr < .5) continue;
      if (T.length > 1) { const G = T.map((t, i) => a[i] ? l.n.search(new RegExp('\\b' + t.r)) : -1).filter(x => x >= 0); if (G.length > 1) { const r = Math.max(...G) - Math.min(...G); s += suma * .35 * Math.max(0, 1 - r / 140); } if (l.n.includes(normS(q))) s += suma * .8; }
      s *= pokr * pokr * (1 / (1 + Math.max(0, l.x.length - 260) / 900)) * (l.sek === 'Perły' ? 1.12 : l.sek === 'Wykłady i dłuższe notatki' ? .85 : 1); wy.push([l, s, pokr]);
    }
    wy.sort((x, y) => y[1] - x[1]); const pelne = wy.some(x => x[2] > .99), M = pelne ? wy.filter(x => x[2] > .99) : wy;
    const nq = T.map(t => t.r), tematy = gal || !nq.length || frazy.length ? [] : [...this._gal.values()].map(g => { const S = slowa(g.nazwa), k = nq.filter(r => S.some(v => v.startsWith(r) || pien(v).length > 4 && r.startsWith(pien(v)))).length; return {id: g.id, nazwa: g.nazwa, pien: g.pienNazwa, strona: this.stronaT(g.id), k: k === nq.length ? k + 1 / S.length : 0}; }).filter(g => g.k && g.strona).sort((x, y) => y.k - x.k).slice(0, 6);
    return {tematy, mysli: dolacz(M.slice(0, 600)), popr: T.filter(t => t.popr).map(t => t.popr).join(' '), luzne: !!M.length && !pelne && T.length > 1, pods: [...new Set(T.flatMap(t => [t.r, ...t.b]))].filter(x => x.length > 1), bliskie: T.some(t => t.b.length)};
  },
  /* ---- wykłady ---- */
  /* Myśli z wykładu są przypięte do punktów szkicu (numer wiersza, a -1 to myśl ogólna). Z nich powstaje zwykła notatka: zapisany punkt i pod nim myśli.
     Gdy notatkę poprawiono ręcznie, nowe myśli dopisują się na końcu, a reszta zostaje nietknięta. */
  wykladZapisz({guid: g, nr, mowcy = {}, uwagi}) {
    const e = x => x.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), sz = this.D.szkice.get(String(nr)); if (!sz) throw Error('Nie ma takiego szkicu.'); if (g && !this.n.has(g)) g = null;
    const st = g && this.D.wyklady.get(g), L = [...uwagi].sort((a, b) => (a.i < 0 ? 1e4 : a.i) - (b.i < 0 ? 1e4 : b.i)), W = [], H = []; let i = -2; const dni = [...new Set([...Object.keys(mowcy), ...uwagi.map(u => u.d)])].filter(Boolean).sort(), dzien = d => new Date(d + 'T12:00').toLocaleDateString('pl-PL', {day: 'numeric', month: 'long', year: 'numeric'}); for (const d of dni) { const t = [dzien(d), mowcy[d]].filter(Boolean).join(', '); W.push(t); H.push(`<p>${e(t)}</p>`); }
    for (const u of L) { if (u.i !== i) { if (i > -2) H.push('</ul>'); i = u.i; const t = i < 0 ? 'Myśli ogólne' : sz.W[i][1]; W.push(t); H.push(`<h3>${e(t)}</h3><ul>`); } const t = u.t.replace(/\s+/g, ' ').trim() + (u.d && u.d !== dni[0] ? ` (${dzien(u.d)})` : ''); W.push('• ' + t); H.push(`<li>${e(t)}</li>`); } if (i > -2) H.push('</ul>');
    let tresc = W.join('\n'), html = H.join(''); const tytul = `Wykład ${nr}. ${sz.tytul}`, n = g && this.n.get(g); let reczna = false;
    if (n && st && n.tresc !== st.tekst) { reczna = true; const byly = new Set(st.uwagi.map(u => u.t)), N = L.filter(u => !byly.has(u.t)); tresc = n.tresc + N.map(u => '\n• ' + u.t).join(''); html = (this.D.bogata.get(g)?.html || n.tresc.split('\n').map(l => `<p>${e(l)}</p>`).join('')) + (N.length ? `<ul>${N.map(u => `<li>${e(u.t)}</li>`).join('')}</ul>` : ''); }
    if (!g) g = this.rob('nowa', {tytul, tresc, html, tagi: ['Wykłady']}).guid; else this.rob('zapisz', {guid: g, tytul: n.tytul, tresc, html});
    this.ust('wyklady', g, {nr, mowcy, uwagi, kiedy: new Date().toISOString(), tekst: reczna ? st.tekst : this.n.get(g).tresc}); return {guid: g, reczna};
  },
  szkice() { return [...this.D.szkice.values()].sort((a, b) => a.nr - b.nr).map(s => ({nr: s.nr, tytul: s.tytul})); },
  /* Zwykłe notatki o tym samym wykładzie, zrobione wcześniej poza szkicem. */
  notatkiOWykladzie(nr) { const sz = this.D.szkice.get(String(nr)), t = sz && rdzenie(sz.tytul), nt = normS(sz?.tytul); return !sz ? [] : [...this.n.values()].filter(n => !this.D.wyklady.has(n.guid) && ![...this.D.temat.values()].includes(n.guid) && n.nt && (nt.length > 14 && n.nt.includes(nt) || t.size > 2 && this.podob(rdzenie(n.tytul), t) >= .85)).slice(0, 4).map(n => ({guid: n.guid, tytul: n.tytul.trim(), kiedy: n.zmieniono})); },
  wykladyMoje() { return [...this.D.wyklady].filter(([g]) => this.n.has(g)).map(([guid, w]) => ({guid, nr: w.nr, dni: [...new Set(w.uwagi.map(u => u.d))].sort(), kiedy: w.kiedy, ile: w.uwagi.length, tytul: this.D.szkice.get(String(w.nr))?.tytul || this.n.get(guid).tytul})).sort((a, b) => a.kiedy < b.kiedy ? 1 : -1); },
  /* ---- przemówienie ze szkicu ---- */
  /* Szkic dzieli na punkty. Krótki wiersz z czasem albo samymi wielkimi literami to nagłówek części. */
  szkicMowy(tekst, tytul = '') {
    const L = podzielSzkic(tekst), P = [], nt = normS(tytul); if (nt && L.length > 1 && [normS(L[0].t), normS(L[0].t.replace(/^[^:]{3,25}:\s*/, ''))].includes(nt)) L.shift();
    for (const {t, nag: n0} of L) { const czas = /\(?\b\d{1,2}\s*min\b\.?\)?/i.test(t), bez = t.replace(/\(?\b\d{1,2}\s*min\b\.?\)?/i, '').trim(), nag = n0 || ileSlow(bez) <= 14 && (czas || bez === bez.toUpperCase() && bez.length > 3); const o = P.at(-1);
      if (!nag && o && !o.nag && ileSlow(t.replace(WERSET, ' ')) < 2) { o.t += ' ' + t; continue; } P.push({t, nag}); }
    // Wskazówki dla mówcy: od „Uwaga” do najbliższego śródtytułu oraz całe wiersze w nawiasie kwadratowym. To nie są punkty przemówienia.
    for (let i = 0; i < P.length; i++) { if (/^(\[[^\]]*\]\.?\s*)+$/.test(P[i].t)) { P[i].info = true; if (wersetyW(P[i].t).length) P[i].czyt = true; } if (!/^(uwag[ai]|wskazówk[ai])( dla mówcy)?\s*(:|$)/i.test(P[i].t)) continue; let k = i + 1; while (k < P.length && !P[k].nag) k++; if (k === P.length) k = i + (ileSlow(P[i].t) < 4 ? 2 : 1); for (; i < k && i < P.length; i++) { P[i].info = true; P[i].nag = false; } i--; }
    return P;
  },
  /* Hasła w punkcie szkicu: słowa z nazw tematów, podtytułów, etykiet i pomysłów na studium, o których są myśli, oraz wersety. */
  slownikHasel() {
    const {W} = this.spisSlow(); if (this._has?.W === W) return this._has; const E = new Set(), naz = new Map(), klucz = x => slowa(x).filter(w => !tylkoTlo(w)).map(pien).sort().join(' '), dod = x => { if (!x) return; E.add(normS(x)); const k = klucz(x); if (k && !naz.has(k) && /^\p{L}{3}/u.test(x) && slowa(x).length === k.split(' ').length) naz.set(k, x.trim().replace(/\p{L}/u, l => l.toUpperCase())); }; for (const g of this._gal.values()) if (this.stronaT(g.id)) dod(g.nazwa); for (const l of W) if (l.pod.length < 45) dod(l.pod); for (const s of STUDIUM) dod(s.tytul);
    for (const n of this.n.values()) for (const e of n.tagi) if (!OGOLNE.test(normS(e))) dod(e); const R = new Map(), sam = new Set(); let nr = 0;
    for (const x of E) { nr++; const krotkie = slowa(x).filter(w => w.length > 3).length <= 2; for (const w of slowa(x)) { if (w.length < 3 || ZBEDNE.has(w) || /^\d/.test(w)) continue; const r = pien(w); if (!R.has(r)) R.set(r, new Set()); R.get(r).add(nr); if (krotkie && !tylkoTlo(w)) sam.add(r); } } return this._has = {W, R, sam, naz, klucz, ile: new Map()};
  },
  ileHasla(w) { const {ile} = this.slownikHasel(); if (!ile.has(w)) { const {V} = this.spisSlow(), {S, popr} = this.odmiany(w), L = new Set(); if (!popr) for (const [v, x] of S) if (x > .5) for (const l of V.get(v)) L.add(l.n); ile.set(w, L.size); } return ile.get(w); },
  haslaW(t) {
    const {W, R, sam, naz, klucz} = this.slownikHasel(), byly = new Set(), wer = wersetyW(t), wy = [], X = [], max = W.length * .06;
    const czasownik = n => /(ac|ic|yc|ec|uje|aja|uja|eja|aje|emy|amy|imy|ymy|al|ala|ali|il|ila|ili|yl|yla|yli|asz|esz|isz|cie|ajac|ujac)$/.test(n), przym = n => n.length > 5 && /(ny|na|ne|nych|nej|nym|nego|ska|ski|skie|skich|wy|we|owa|owe|owych)$/.test(n);
    for (const m of t.matchAll(/[\p{L}]{3,}/gu)) { const i = m.index, k = i + m[0].length; if (wer.some(w => i < w.k && k > w.i)) continue; const n = normS(m[0]); if (!ZBEDNE.has(n)) X.push({i, k, n, E: R.get(pien(n)) || new Set(), tlo: tylkoTlo(n), cz: czasownik(n) || /(dz|sz|cz|aj|uj|ej)ą$/u.test(m[0])}); }
    const ok = x => { if (x.tlo) return false; const ile = this.ileHasla(x.n); return ile > 1 && ile < max && (sam.has(pien(x.n)) || x.n.length > 4 && ile > 3 && !x.cz && !przym(x.n)); };
    for (let a = 0; a < X.length; a++) {
      let b = a, E = X[a].E; const obok = b => X[b + 1] && /^[ –-]{1,3}$/.test(t.slice(X[b].k, X[b + 1].i)), pelne = (a, b) => X.slice(a, b + 1).some(x => !x.tlo) && this.szukajMysli(t.slice(X[a].i, X[b].k));
      while (obok(b) && !X[b].cz && !X[b + 1].cz) { const N = new Set([...E].filter(x => X[b + 1].E.has(x))); if (!N.size) break; E = N; b++; }
      while (b > a && !pelne(a, b)?.mysli?.length) b--;
      if (b === a && obok(a) && (przym(X[a].n) !== przym(X[a + 1].n)) && !X[a].cz && !X[a + 1].cz) { const r = pelne(a, a + 1); if (r && r.mysli.length && !r.luzne) b++; }
      if (b === a && !ok(X[a])) continue; const L = X.slice(a, b + 1), kl = L.map(x => pien(x.n)).sort().join(' '); if (byly.has(kl)) { a = b; continue; } byly.add(kl); const s = t.slice(X[a].i, X[b].k); wy.push({q: s, nazwa: naz.get(klucz(s)) || (s === s.toUpperCase() ? s.toLowerCase() : s).replace(/\p{L}/u, l => l.toUpperCase())}); a = b;
    }
    return [...wy.slice(0, 7), ...wer.slice(0, 6).map(w => ({q: w.nazwa, nazwa: w.nazwa, w: {b: w.b, c: w.c, W: w.W, nazwa: w.nazwa}}))];
  },
  /* Myśli do jednego hasła albo wersetu: najpierw z tematów, potem z notatek, których jeszcze nie ma w tematach. */
  mysliHasla({q, w}) {
    const {W} = this.spisSlow(), L = new Map(), M = new Map(W.map(l => [l.n, l])), dod = (tekst, guid, temat, strona) => { const n = normS(tekst); if (tekst.length > 3 && !L.has(n)) L.set(n, {tekst, guid, temat, strona, rodzaj: M.has(n) ? rodzajM(M.get(n)) : 'Myśl'}); }; let r = [], tem = [];
    if (w) { const x = this.werset(w.b, w.c, w.W, ''), S = new Set(w.W); for (const m of x.mysli) dod(m.tekst, m.guid, m.temat, 1); for (const n of x.noty) { const y = this.n.get(n.guid); if (this.ukryta()(y)) continue; for (const m of this.mysliN(y)) if (n.przy || wersetyW(m.t).some(v => v.b === w.b && v.c === w.c && v.W.some(k => S.has(k)))) dod(m.t, n.guid, y.tytul.trim() || y.zrodlo || 'Notatka'); } }
    else {
      const x = this.szukajMysli(q); tem = (x.tematy || []).slice(0, 3); r = x.pods || []; for (const m of x.mysli) dod(m.tekst, m.guid, m.temat.nazwa, 1); const P = slowa(q).filter(w => w.length > 2 && !ZBEDNE.has(w)).map(pien), T = new Set(this.D.temat.values()), ukr = this.ukryta();
      if (P.length) for (const n of this.n.values()) if (!T.has(n.guid) && !ukr(n) && P.every(p => (n.nt + ' ' + n.nc).includes(p))) for (const m of this.mysliN(n)) { const s = slowa(m.t); if (P.every(p => s.some(v => v.startsWith(p)))) dod(m.t, n.guid, n.tytul.trim() || n.zrodlo || 'Notatka'); }
    }
    // Przy dłuższym haśle, które pasuje do niewielu myśli, dokłada myśli o jego pojedynczych słowach.
    if (!w && L.size < 8) { const T = slowa(q).filter(w => !tylkoTlo(w)); if (slowa(q).length > 1) for (const s of T) { const x = this.szukajMysli(s); if (x.popr) continue; r = [...new Set([...r, ...x.pods])]; tem = [...tem, ...x.tematy.filter(y => !tem.some(z => z.id === y.id))].slice(0, 3); for (const m of x.mysli.slice(0, 40)) dod(m.tekst, m.guid, m.temat.nazwa, 1); } }
    return {mysli: [...L.values()], pods: r, tematy: tem};
  },
  auto_dopisz(d) {
    if (d.ucz) { const k = normS(d.ucz.et), s = (this.D.etgal.get(k) || []).filter(x => x !== d.ucz.gal); if (d.ucz.tak) s.push(d.ucz.gal); this.ust('etgal', k, s.length ? s : undefined); this._wer++; }
    for (const x of d.strony) { const g = this.stronaT(x.gal); if (x.pusta) { if (g) this.usun(g); } else this.temat_dopisz(x); }
    if (d.wpisy) { this.ust('meta', d.kl || 'nowe', {kiedy: d.kiedy || new Date().toISOString(), wpisy: d.wpisy, ai: d.ai ?? this.meta(d.kl || 'nowe')?.ai * (d.kiedy ? 1 : 0)}); const Z = new Map(); for (const w of d.wpisy) Z.set(w.guid, (Z.get(w.guid) ?? true) && (w.stan === 'dopisz' || w.stan === 'jest' || w.stan === 'slabe')); for (const [g, ok] of Z) if (ok && this.n.has(g)) this.ust('przejrzane', g, 1); }
  },
  etykietaUczaca(g) { const E = [...(this.n.get(g)?.tagi || [])].filter(t => !OGOLNE.test(normS(t))); return E.length === 1 ? E[0] : null; },
  temat_dopisz(d) {
    let g = this.stronaT(d.gal); this.drzewo(); const op = this._gal.get(d.gal); if (!op) throw Error('Wybierz temat.'); const t = teraz();
    if (!g) { g = guid(); this.wstaw(g, op.nazwa, d.tresc, t, t, null, new Set()); this.dziennik(g, {}); this.tag(g, 'Tematy', true); this.ust('temat', d.gal, g); this.ust('galaz', g, d.gal); this.ust('bogata', g, {html: d.html, tekst: d.tresc}); }
    else this.rob('zapisz', {guid: g, tytul: this.n.get(g).tytul, tresc: d.tresc, html: d.html});
    return {guid: g};
  }
});
if (typeof module !== 'undefined') Object.assign(module.exports, {SEKCJE});
