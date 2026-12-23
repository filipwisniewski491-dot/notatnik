'use strict';
/* Dobieranie myśli do przemówienia według sensu, a nie pojedynczych słów.
   Znaczenie słowa program poznaje z tego, na jakich stronach tematów ono występuje: „piekło” skupia się na kilku, a „miejsce” jest wszędzie,
   więc samo nic nie mówi. Z tego powstaje obraz całego przemówienia, części i punktu, i dopiero z nim porównywana jest każda myśl. */
const KONC = /(?:osciami|osciach|oscia|osci|osc|iami|ami|iach|ach|ego|emu|owie|owi|ych|ich|ymi|imi|iem|iej|ej|em|om|ow|ie|ia|iu|a|e|i|o|u|y)$/;
const trzon = w => { if (w.length < 5) return w; for (let i = Math.min(7, w.length - 4); i > 0; i--) if (KONC.exec(w.slice(-i))?.[0].length === i) return w.slice(0, -i).slice(0, 8); return w.slice(0, 8); };
const OGOLNY = 'Do całego przemówienia', PROG = .38;
const PUSTE = new Set('stale pamietaj pamietac prawdziwy prawdziwa prawdziwe prawdziwych znalezc mozesz nawzajem dniu dnia mowca mowcy uwaga poradz radzic poradzic radzimy zapewnic zapewnia przynosi przyniesc przebywac korzystac dbac robic zrobic  szkic wstep zakonczenie minut odczytaj przeczytaj zobacz omow wyjasnij uwypuklij podkresl wykaz pokaz zachec zachecaj uwydatnij zwroc zwracac uwage przyklad przyklady rowniez moc moze mozna mozemy byc bylo byli bedzie swoj swoje swego swych wlasny inny inne innych wiele wielu osob osoba osoby ludzie ludzi ludziom czlowiek jehowa jehowy jehowie jehowe bog boga bogu bogiem bozy boze bozego bozej bozym chrzescijanin chrzescijanie chrzescijan swiadkowie swiadek swiadkow sposob rzecz rzeczy sprawa sprawy czas czasu dzien dzis dzisiaj teraz rok lat lata raz zawsze nigdy naprawde dlatego poniewaz dzieki wedlug wobec wsrod miedzy podczas kazdy kazdego wszystko wszystkim wszystkich nasz nasze nasza naszych naszego naszym twoj twoje twoja twojego'.split(' ').map(w => trzon(w)));
/* Pojęcia: różne słowa o tej samej treści. „Troski”, „zmartwienia” i „niepokój” liczą się jak jedno. Znak = oznacza całe słowo. */
const POJECIA = `problem klopot trudnosc trudnych przeciwnosc =proba =proby =prob =probie =probach =probami doswiadcza wyzwani ciezk nieszczesc
trosk zmartwien zamartwi martwi niepokoj lek= obaw stres zatroskan
strach =bac =boi =boje =bojmy =bali =bal przeraz odwag odwazn smial
smut przygneb depres zalam rozpacz placz plak lzy lzami przybit
zalob zmarl utrat bliskiej pogrzeb osieroc wdow
pociesz pociech pokrzep otuch wsparc wspier podtrzym krzepi dodaje dodal zachet
pomoc pomag pomoz ratun wybaw ocal ratow wyzwol
smierc umier umrz umarl smiertel zgon grob
piekl hades szeol gehenn mek= meki mekach meczarn ognist
zmartwychw wskrzes
dusza duszy dusze niesmierteln
raj= raju nowy_swiat nowym_swiecie nowego_swiata przyszlosc wieczn wiecznie
krolestw rzad= rzady rzadu rzadow rzadz krol= krola krolem krolow panowan panuje wladca wladcy
okup odkup ofiara ofiary ofiare zaplacil wykup
grzech grzesz wykrocz przewinien wystepk zlych_czyn upadl
skruch zalow zalowal nawroc powrot wrocil skruszon
przebacz wybacz odpuszcz daruj uraz= urazy uraze pojedna
milosc milosci milosci= kocha kochaj milowac miluj umilow
dobroc dobroci dobrotl zyczliw uprzejm serdeczn cieplo cieple przyjazny
wspolczu empat litos milosierdz milosiern zmilow
goscin goscmi =goscie =gosci zaprosz zapros poczest
hojn szczodr dawan ofiarnosc ofiarn dzielic dzieli_sie wspanialomysl
pokor uniz skromn ponizyc
pych duma= dumy dumny dumni wynios zarozum wywyzsz
cierpliw wielkodusz czekac czeka= czekan wyczekiw
wytrwal wytrwac wytrzym przetrwa nie_poddaj wytrwaj
pokoj= pokoju pokojow zgod= zgoda zgody jednosc jednosci zjednocz jednomysl
spor= spory sporow klotni konflikt nieporozum zatarg niezgod sprzecz
gniew zlosc= zlosci zdenerw oburz wybuch nerwow opanowan
nienawis przemoc agres brutal zemst zemsc msci
wojn= wojna wojny wojen wojnie zolnierz walki zbrojn armi= armia armii
radosc radosci rados cieszyc ciesz szczesc szczesl uszczesl
wdziecz dziek= dziekowac podziek dzieku doceni
nadziej obietnic obiec oczekiwan spodziew
wiara wiary wiare wiarg uwierz wierzy= wierzyc
ufnosc ufac ufaj ufam zaufan zaufac zaufaj zawierz poleg
watpli niepewn watpic niedowier
modlitw modli blaga modlic
studium studiow czytan rozwazan rozmysl medyt zglebia
biblia biblii biblie biblijn slowo_boze pismo_swiete pisma_swietego
proroct prorock zapowiedz przepowied przepowiad spelni
imie_boze imienia_bozego imie_jehow swiec_sie uswiec
stworc stwarz stworzy stworzen przyrod wszechswiat kosmos ewolucj projekt
wladz zwierzchn autorytet podporzadk uleg poddan
posluszen posluch przestrzeg podporz przykazan
przykaz prawo= prawa_moj prawo_moj zasad= zasady zasad zasadom mierni wymagan norm=
sumien
szatan diabel diabl diabol demon zlych_duch zlych_duchow przeciwnik
okulty spiryt wrozb magi= magia magii czary horoskop
pokus kusz kuszen pozadan zlych_pragn zle_pragn zladz
niemoral rozpust cudzol nierzad pornograf wszeteczn czystosc_moral seks
alkohol pijanst narkot nalog uzalez tyton pali
rozryw film muzyk gry= gier= internet telewiz serial portale
towarzyst rowiesnik zle_towarz przyjaciol przyjaciel przyjazn przyjaci kolega koledz
swiat_szatan duch_swiata tego_swiata swieck swiatow neutral polityk
pieniadz pienied finans zarob material bogact majat ubost bied= bieda biedny dobra_material konsump
prac= praca pracy prace zawod= zawodow pracodaw zatrudn pracown szef
wyksztalc studia uczelni szkol= szkola szkole szkoly uniwers
malzen maz= mezowie mezow mezem zona zony zone zon= wspolmalz slub rozwod
rodzin rodzic ojciec= ojcow ojca= matka matki matke wychow
dzieck dzieci syn= syna synow corka corki corke
mlodz mlodzi nastolat mlody mloda
starsz_wiek podeszly podeszlym sedziw starosc
chorob chory chora choruj zdrow leczen szpital niepelnospr
zmecz wyczerp przemecz odpocz sily= sil= slabosc
znieche zniech rozczar zawiedz zwatpi
samotn opuszcz odizol osamotn
bezwartos poczucie_winy niska_wartosc wartosciow cenn= cenny cenni
niesprawied krzywd skrzywdz zranien zranil zrani zraniony
sprawiedl bezstron stronnicz uprzedz dyskrymin rasow narodow
sad= sadu sadny dzien_sadu sedzia osadz rozlicz rozliczen odpowiemy
klamst klama oszust oszuk nieuczc zwodz podstep
prawdomow uczciw szczer prawde_mow kradz krasc
prawda prawdy prawde prawdziw
trojc
religi kosciol kosciel wyznan duchown obludn falszyw
wielbien wielbic wielbi czcic oddawac_czesc czci_ czcz wizerun obraz_kult balwoch bozk
zebran zgromadz kongres wspolne
zbor= zboru zborze zborem bracia= braci= braterstw wspolwyznawc wspolwierz siostr
starsi= starszy_zbor starszych_zbor pasters nadzor
organizacj cialo_kierow niewolnik wskazow kierownictw
gloszen glosic glosi sluzba_kazn kazania kaznodz dobra_nowin dobrej_nowin swiadcz ewangel
uczniow pozyskiw studentow kurs_bibl kursy_bibl nauczan nauczac nauczy
pionier
chrzest chrztu ochrzc oddani= oddanie oddal_sie poswiecil
rada= rady rade= porad napom skarcen skarci korygow
decyzj wybor= wybory wybrac wybiera postanow
madrosc madrosci madry madrze rozsad roztrop rozwag rozezn
glup= glupi glupot nierozsad lekkomysl
mowa= mowy= jezyk_ slowami obmaw plotk oczern obelg
komunik rozmow rozmawi wysluch sluchac slucha=
cel= cele celow priorytet pierwszenst najwazniejsz
sens_zycia sens= cel_zycia sensu
czujn czuwa obudz przygotowa gotowi= gotowosc
dni_ostatn ostatnich_dni koniec_swiata koniec= konca= znak_czas znak= bliskosc_kon
armaged dzien_jehowy dnia_jehowy dniu_jehowy dniem_jehowy dzien_jehowa wielki_ucisk ucisk zaglad zniszcz zglad
potop noe= noego= arka= arki=
adam= adama= ewa= ewy= eden
jezus= jezusa= chrystus mesjasz
nasladow wzor= wzorem wzoruj sladami na_wzor
duch_swiety ducha_swietego duchem_swietym duchowi_swietemu owoc_ducha owoce_ducha
aniol
czystosc czysty czyste nieczyst oczyszcz skalan
serce= serca= sercu sercem pobudk motyw
umysl mysleni sposob_mysl poglad
wierno lojaln niezlomn nieskazit prawosc prawy= oddany
przesladow uwiez wiezien zakaz= przeciwnic
nagrod blogoslaw poblogos korzysc korzysci pozytk
cierpien cierpi= cierpia bol= bolu= udrek
zlo= dopuszcz zla= dlaczego_bog
klesk trzesien glod= glodu katastrof
ziemi= ziemia ziemie= planet srodowisk
lenist leniw odklada pracowit piln= pilnie gorliw zapal
zazdro zawis porown rywaliz wspolzawod
chciw zachlann samolub egoiz siebie_samych
zadowol poprzesta proste_zycie upraszcz
bezpiecz schronien ochron ochrani twierdz chroni
wiez_z przyjaciel_boga zblizyc zbliza zblizanie bliskosc przyjaciolmi_boga
krew= krwi= transfuz
pamiatk pomazan niebianskie_powol
wolnosc wolna_wola wolnej_woli wolni=
sluzyc sluzba= sluzbe= sluzby= uslug sluga slugami poslugiw
bojazn bojazni czesc_dla szacun szacunk szanow uszanow respekt
krytyk osadza osadzan narzek szemra`.split('\n').map(x => x.split(' ').map(p => p.replace(/_/g, ' ')));
const POJ_1 = new Map(), POJ_F = [], pojS = new Map(); POJECIA.forEach((L, i) => { for (const p of L) { const q = p.replace(/^=|=$/g, ''), cale = q !== p; if (q.includes(' ')) POJ_F.push([' ' + q, i]); else { const k = q.slice(0, 3); (POJ_1.get(k) || POJ_1.set(k, []).get(k)).push([q, cale, i]); } } });
const pojecia = w => { let r = pojS.get(w); if (!r) { r = []; for (const [q, cale, i] of POJ_1.get(w.slice(0, 3)) || []) if ((cale ? w === q : w.startsWith(q)) && !r.includes(i)) r.push(i); pojS.set(w, r = r.map(i => '#' + i)); } return r; };
const PRZYP = /\((?:[^()]*\d[^()]*)\)|\[[^\]]*\]/g, bezPrzyp = t => normS(t.replace(WERSET, ' ').replace(PRZYP, ' ')).replace(/\b(po)?radz(ic|imy|i|a)? sobie\b/g, 'problem').replace(/[^a-z0-9]+/g, ' ');
const slowaT = t => { const M = new Map(), n = ' ' + bezPrzyp(t), dod = (s, k) => M.set(s, Math.max(M.get(s) || 0, k)); for (const w of n.split(' ')) { if (w.length < 3 || /\d/.test(w)) continue; const P = pojecia(w); for (const q of P) dod(q, 1); if (ZBEDNE.has(w) || POSPOLITE.has(w) || SZKICOWE.has(w)) continue; const s = trzon(w); if (!PUSTE.has(s)) dod(s, czasow(w) ? .45 : P.length ? .7 : 1); } for (const [f, i] of POJ_F) if (n.includes(f)) dod('#' + i, 1); return M; };
const trzony = t => [...slowaT(t).keys()];

/* Czasowniki mówią o treści mniej niż rzeczowniki: „radzić sobie”, „zapewnia”, „okazujemy”. */
const czasow = w => w.length > 4 && !/osc$/.test(w) && /(ac|ic|yc|ec|uje|aja|uja|eja|aje|emy|amy|imy|ymy|al|ala|ali|il|ila|ili|yl|yla|yli|asz|esz|isz|cie|ajac|ujac|wszy|laby|lby|wia|nia|dza|wi|ni)$/.test(w) && !/(nia|cie|ni|wi)$/.test(w);
const wagiSlow = slowaT;

Object.assign(Silnik.prototype, {
  /* Dla każdego słowa: jak bardzo jest znaczące i których tematów dotyczy. */
  znaczenia() {
    const {W} = this.spisSlow(); if (this._zn?.W === W) return this._zn; const G = [], nrG = new Map(), L = [], byly = new Map(), C = new Map(), nG = [];
    for (const l of W) { if (l.g === 'w-ulubione') continue; let g = nrG.get(l.g); if (g === undefined) { nrG.set(l.g, g = G.length); G.push(l.g); nG.push(0); } const T = trzony(l.x), x = {l, g, T, Tp: trzony(l.pod)}; nG[g]++; for (const s of T) { let c = C.get(s); if (!c) C.set(s, c = {ile: 0, g: new Map(), L: []}); c.ile++; c.g.set(g, (c.g.get(g) || 0) + 1); if (!byly.has(l.n)) c.L.push(x); } if (!byly.has(l.n)) { byly.set(l.n, x); L.push(x); } }
    const N = W.length, m = 25; for (const [s, c] of C) { const b = c.ile / N, v = []; let sp = 0; for (const [g, k] of c.g) { const lr = Math.log((k + m * b) / (nG[g] + m) / b); if (lr > .4) v.push([g, lr]); sp += k / c.ile * Math.max(0, lr); } c.idf = Math.log(1 + N / (c.ile + 3)); c.sp = sp; c.v = v.sort((a, b) => b[1] - a[1]).slice(0, 14); c.w = Math.min(5, c.idf) * Math.min(1, Math.max(s[0] === '#' ? .4 : .05, (sp - .25) / 1.1)); }
    const Z = this._zn = {W, G, L, C, N, naz: G.map(g => trzony(this._gal.get(g)?.nazwa || ''))};
    Z.wek = (P, dod) => { const v = new Float32Array(G.length); for (const [s, k] of P) { const c = C.get(s); if (c) for (const [g, x] of c.v) v[g] += x * c.w * k; } if (dod) dod(v); let d = 0; for (const x of v) d += x * x; d = Math.sqrt(d) || 1; for (let i = 0; i < v.length; i++) v[i] /= d; return v; };
    for (const x of L) { x.v = Z.wek([...x.T.map(s => [s, 1]), ...x.Tp.map(s => [s, .7])]); let d = 0; x.v[x.g] += .7; for (const q of x.v) d += q * q; d = Math.sqrt(d); x.v = x.v.map(q => q / d); }
    return Z;
  },
  dobierz({tekst, tytul}) {
    const Z = this.znaczenia(), {C, L, G} = Z, P = this.szkicMowy(tekst, tytul), cos = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
    const wer = t => wersetyW(t).flatMap(x => x.W.map(w => [x.b, x.c, w].join())); if (!Z.wer) { Z.wer = new Map(); for (const x of L) if (x.l.x.includes(':')) for (const k of new Set(wer(x.l.x))) { const a = Z.wer.get(k); a ? a.push(x) : Z.wer.set(k, [x]); } }
    // O czym jest całe przemówienie: tytuł waży najwięcej, potem nagłówki i słowa, do których szkic wraca.
    const K = new Map(), tT = new Set([...slowaT(tytul || '')].filter(([s, k]) => k > .5 && (C.get(s)?.w || 0) >= 1.5).map(x => x[0])), dodK = (t, k) => { for (const [s, c] of wagiSlow(t)) K.set(s, (K.get(s) || 0) + k * c); }; dodK(tytul || '', 4); for (const p of P) if (!p.info) dodK(p.t, p.nag ? 2 : 1);
    const pelna = [...K].map(([s, k]) => [s, Math.sqrt(k) * (k > 1.5 ? 1 : .2)]), vT = Z.wek(pelna), klucz = pelna.map(([s, k]) => [s, k * (C.get(s)?.w || 0)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 14), sk = klucz.slice(0, 3).reduce((a, x) => a + x[1], 0) || 1, mK = new Map(klucz);
    let czesc = ''; const wy = P.map((p, i) => { if (p.nag) czesc = p.t; return {...p, i, czesc: p.nag ? '' : czesc, prop: []}; });
    for (const x of L) { let k = 0; for (const s of x.T) k += mK.get(s) || 0; x.cv = Math.max(0, cos(x.v, vT)); x.ct = .55 * x.cv + .45 * Math.min(1, k / sk); }
    const wszy = []; 
    for (const p of wy) {
      if (p.nag && wy[p.i + 1] && !wy[p.i + 1].nag && !wy[p.i + 1].info) continue; if (p.info) continue; const WS = wagiSlow(p.t), T = [...WS.keys()], R = WS, waz = s => C.get(s)?.w || 0, vP = Z.wek([...WS, ...trzony(p.czesc).map(s => [s, .5])]), suma = T.map(s => waz(s) * WS.get(s)).sort((a, b) => b - a).slice(0, 4).reduce((a, x) => a + x, 0) + 2.5, M = new Map();
      for (const [s, k] of R) for (const x of C.get(s)?.L || []) { const o = M.get(x) || {s: 0, v: 0}; o.s += waz(s) * k; M.set(x, o); }
      for (const k of new Set(wer(p.t))) for (const x of Z.wer.get(k) || []) { const o = M.get(x) || {s: 0, v: 0}; o.v = 1; M.set(x, o); }
      const O = []; for (const [x, o] of M) { if (x.l.x.length > 900 || x.T.length < 3 || x.l.sek === 'Wykłady i dłuższe notatki') continue; const lex = Math.min(1, o.s / suma) / Math.sqrt(1 + Math.max(0, x.T.length - 14) / 20), cp = Math.max(0, cos(x.v, vP)), s = (lex * .9 + o.v * .5 + cp * .45) * (.25 + x.ct); O.push([x, s, lex, cp, o.v]); }
      O.sort((a, b) => b[1] - a[1]); for (const [x, s, ...o] of O.slice(0, 40)) if (s >= O[0][1] * .45 && s >= (x.ct > .42 ? PROG - .03 : PROG)) wszy.push([p, x, s, o]);
    }
    // Każda myśl trafia do jednego punktu. Gdy pasuje prawie tak samo do kilku, bierze ją ten, który ma mniej.
    const zaj = new Set(), po = (a, b) => { let k = 0; for (const q of a.T) if (b.T.includes(q)) k++; return k / Math.min(a.T.length, b.T.length) > .65; }, wziete = [], dod = (p, x, s, o) => { zaj.add(x); wziete.push(x); (p.wz ||= []).push(x); p.prop.push({guid: x.l.st, gal: x.l.g, temat: this._gal.get(x.l.g).nazwa, tekst: x.l.x, rodzaj: rodzajM(x.l), s}); };
    for (let ile = 0; ile < 10; ile++) { const T = wszy.map(k => [k, k[2] / (1 + .06 * k[0].prop.length)]).sort((a, b) => b[1] - a[1]), by = new Set(); let co = 0; for (const [[p, x, s, o]] of T) { if (by.has(p) || zaj.has(x) || p.prop.length > ile) continue; by.add(p); if (wziete.some(y => po(x, y))) { zaj.add(x); by.delete(p); continue; } dod(p, x, s, o); co++; } if (!co) break; }
    for (const p of wy) { p.prop.sort((a, b) => b.s - a.s); delete p.wz; }
    const mx = Math.max(...L.map(x => x.ct)), og = L.filter(x => !zaj.has(x) && x.ct > Math.max(.33, mx * .55) && x.cv > .4 && (tT.size && x.T.some(s => tT.has(s))) && x.T.length > 3 && x.l.x.length < 600 && x.l.sek !== 'Wykłady i dłuższe notatki').sort((a, b) => b.ct * (b.l.sek === 'Perły' ? 1.1 : 1) - a.ct * (a.l.sek === 'Perły' ? 1.1 : 1)), O0 = {t: OGOLNY, nag: false, ogolny: true, czesc: '', prop: []}; for (const x of og) { if (O0.prop.length >= 14) break; if (!wziete.some(y => po(x, y))) dod(O0, x, x.ct); }
    delete O0.wz; if (O0.prop.length) wy.unshift(O0); wy.forEach((p, i) => p.i = i); return wy;
  },
  /* Kafelki tylko dla słów, które coś znaczą. „Nawzajem” czy „Biblia” są w notatkach wszędzie. */
  haslaMowy(t) { const {C} = this.znaczenia(), H = this.haslaW(t), moc = h => h.w ? 9 : Math.max(0, ...trzony(h.q).map(s => C.get(s)?.w || 0)); return H.filter(h => moc(h) >= 1.9); },
  /* Kolejność na stronie hasła: najpierw to, co łączy się z punktem i z całym przemówieniem. */
  wedlugMowy(M, punkt) {
    const Z = this.znaczenia(), v = Z.wek([...slowaT(punkt)]), N = Z.poN ||= new Map(Z.L.map(x => [x.l.n, x])), oc = new Map(M.map(m => { const x = N.get(normS(m.tekst)); let s = 0; if (x) for (let i = 0; i < v.length; i++) s += x.v[i] * v[i]; return [m, x ? (x.ct || 0) + s * .6 : .1]; }));
    return [...M].sort((a, b) => oc.get(b) - oc.get(a));
  }
});
