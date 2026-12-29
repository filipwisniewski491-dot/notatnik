'use strict';
/* Dobieranie myśli do przemówienia według sensu, a nie pojedynczych słów.
   Znaczenie słowa program poznaje z tego, na jakich stronach tematów ono występuje: „piekło” skupia się na kilku, a „miejsce” jest wszędzie,
   więc samo nic nie mówi. Z tego powstaje obraz całego przemówienia, części i punktu, i dopiero z nim porównywana jest każda myśl. */
const KONC = /(?:osciami|osciach|oscia|osci|osc|iami|ami|iach|ach|ego|emu|owie|owi|ych|ich|ymi|imi|iem|iej|ej|em|om|ow|ie|ia|iu|a|e|i|o|u|y)$/;
const trzon = w => { if (w.length < 5) return w; for (let i = Math.min(7, w.length - 4); i > 0; i--) if (KONC.exec(w.slice(-i))?.[0].length === i) return w.slice(0, -i).slice(0, 8); return w.slice(0, 8); };
const OGOLNY = 'Do całego przemówienia', PROG = .38;
const PUSTE = new Set('nam lub obecny obecnego obecnie musimy musisz musi musza musieli powinna powinny powinni powinien powinnismy swoim swoimi zgodne zgodnie odpowiednie odpowiedni pewna pewny pewnosc stanowi stanie zostana zostanie zostac wzgledem wzgledu mozliwosci mozliwe niektorzy niektorych niektore rozne roznych czym wielki wielka wielkiej wieksza wiekszosc najwieksza najwiekszy czesto bedziemy bedziesz niej dokladnie dokladna wkrotce podobnie podobne miec wymaga podstawie sytuacji sytuacje chociaz wazne wazna wazny wazniejsze tej bozych boza zarowno calym cala calej cale caly dotyczace dotyczy niezbedne wlasciwe wlasciwie powod powodu wszelkie bardziej przedstawia ostatnie znaczenie znaczenia ciebie praktyczne wskazuje pelne pelna calkowicie calkowita rzeczywistosci rzeczywiscie zdecydowany wprowadza prowadzi prowadza prowadzic zwiazane zwiazanych coraz osobiste osobiscie dzisiejsze dzisiejszym chetnie zadne zadnego chca chcac stosowanie szczegoly szczegolnie kieruje jednak wynik wynika posluguje dziedzinie posrednictwem skorzystac zebysmy oznacza oznaczac traktowac traktuje krotko nalezy ogromne potrafi dal zalezy taki takiej takich takim trwale soba udzial ludzmi podaje nia cie temat istnieje istniec zapewniac nimi przyczyny nowym nowe nowa jedyny jedynie czlonkowie pragnie pragna najlepsze najlepszy zawarte pierwszy pierwszym pierwsi potrzebne codziennie forma formy wydarzenia mialo zle staraj starania pomogl potwierdza wyraznie drugi drugiej drugim pozwoli pozwala pozwolil gleboko uwaza uwazaja opowiedz powszechne rodzaj rodzaje przeszlosci podejmowac dni dniach dowiaduja dowiadujemy dowiedziec zastosowanie badz badzmy ona ono one oni stosunek zachowanie mnostwo latwo latwiej unikaj unikac zachowuj zachowujmy zachowywac zachowac role roli jakies jakas jakim jakich kres fakty faktow prosi dowodzi niezwykle lepiej lepsze informacje pokazuje pokazal pokazac znacznie posluzy oparte opiera opierac niezawodne lecz chodzi kilku kilka mieli przeciwienstwie fizyczne potezne niedlugo udziela konsekwentnie dawne konkretne okazywac okazujemy okazywania okazuje okazywali okazal wylacznie majac dniu glowne krok opisane opisuje artykul nami sami samym samego kraju ogranicza pochodzi wciaz zamiast zbyt razem nastapi trzy bysmy kim powaznie istota chwili prostu proste godne kierowac trwac postepuja postepuj postepowac postepowanie znajduja znajduje cudowne mocno element widac brak koniecznie niewlasciwe ciagle dwa dwoch odnosi wykonywac pozostaje pozostal pomoga wie wiemy zaczela dlugo pieknie liczba zastanawiaj nastawienie nadchodzace szybko ponad zawiera pozniej przynosza wyraza celu niech szukac szuka stac wynikajace pozwalajmy staja umozliwic oddaje oddaja przekazac wyznaczone dowiodl jestes jestesmy rozumie rozumiem zmienil sprowadzic znajdziemy swa rezultaty wystarczy zapisane widoczne zabiegaj pewien przeciw przeciwko rozwijac rozwijaj istotne wyjatkowe trzymac dostrzec dostrzegac oczach slusznie ciagu wielkiego powstrzymac dokonal skutecznie osiagnac czyms kwestie dodatkowe istnienie twoim stawia stosuja stosowac zanim nadal uwaznie wydaje udostepnia robimy robil otwarcie utrzymywac utrzymuja kazdym odniesc ostateczne kluczowe dostepne uczestniczyc budujace skoro ktoremu ktorymi niedawno realne przede fragment podejmuj dzialac tresc dostarcza analizowac okolicznosci uznaje dac dala daja aktywnie zrownowazone uwzgledniac bedac wysoko srodki roznica stosowne poczatku zwlaszcza przyjmuja wplywac wplyw wplywa nadejdzie pojawil sprawil sprawic wyjasnia wspolczesne tysiace przestal ile czuc wychodzi okreslone ogole ukazuje obejmuje mysl stojcie patrzcie patrzmy wam konczy dzieje swiadomy zaspokaja zaspokajac przyszlosci scisle podzial trzymaj przewidziano podane omawiac min punkt punkty ilustracja ilustracje podrecznik strona wyklad wyklady wyglaszajacy przeanalizuj ramka przypis teokratyczna dwa mateusza jana efezjan rzymian koryntian hebrajczykow przyslow psalm izajasza tymoteusza powtorzonego objawienia stale pamietaj pamietac prawdziwy prawdziwa prawdziwe prawdziwych znalezc mozesz nawzajem dniu dnia mowca mowcy uwaga poradz radzic poradzic radzimy zapewnic zapewnia przynosi przyniesc przebywac korzystac dbac robic zrobic  szkic wstep zakonczenie minut odczytaj przeczytaj zobacz omow wyjasnij uwypuklij podkresl wykaz pokaz zachec zachecaj uwydatnij zwroc zwracac uwage przyklad przyklady rowniez moc moze mozna mozemy byc bylo byli bedzie swoj swoje swego swych wlasny inny inne innych wiele wielu osob osoba osoby ludzie ludzi ludziom czlowiek jehowa jehowy jehowie jehowe bog boga bogu bogiem bozy boze bozego bozej bozym chrzescijanin chrzescijanie chrzescijan swiadkowie swiadek swiadkow sposob rzecz rzeczy sprawa sprawy czas czasu dzien dzis dzisiaj teraz rok lat lata raz zawsze nigdy naprawde dlatego poniewaz dzieki wedlug wobec wsrod miedzy podczas kazdy kazdego wszystko wszystkim wszystkich nasz nasze nasza naszych naszego naszym twoj twoje twoja twojego'.split(' ').map(w => trzon(w)));
/* Pojęcia: różne słowa o tej samej treści. „Troski”, „zmartwienia” i „niepokój” liczą się jak jedno. Znak = oznacza całe słowo. */
const POJECIA = `problem klopot trudnosc trudnych przeciwnosc =proba =proby =prob =probie =probach =probami doswiadcza wyzwani ciezk nieszczesc
trosk zmartwien zamartwi martwi niepokoj lek= lekiem= lekow= leku= obaw stres zatroskan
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
swiat_szatan duch_swiata tego_swiata czescia_swiata czesci_swiata wplyw_swiata kochac_swiat swieck swiatow neutral polityk
pieniadz pienied finans zarob material bogact majat ubost bied= bieda biedny dobra_material konsump
prac= praca pracy prace zawod= zawodow pracodaw zatrudn pracown szef
wyksztalc studia uczelni szkol= szkola szkole szkoly uniwers
malzen maz= meza mezu mezowi mezowie mezow mezem mezom zona zony zone zonie zonom zonat zon= wspolmalz slub rozwod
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
mowa= mowy= jezyk_ slowami slowa= slowka slowek mowicie mowienia zranic_slow obmaw plotk oczern obelg
komunik rozmow rozmawi wysluch sluchac slucha=
cel= cele celow priorytet pierwszenst najwazniejsz wazniejsz co_wazne rzeczy_wazne pierwszym_miejsc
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
krytyk osadza osadzan narzek szemra oceniamy oceniam= ocenianie surowi= surowo= bledy_innych bledow_innych wady_innych wad_innych bledy_swoje cudze_bledy cudzych_bled
dotrzym niedotrzym przysieg przysiag zobowiaz slubowan slubowal obiecam obiecuj obiecalem obiecales obiecalismy =slowny =slowni slownosc tak_znaczy_tak nie_znaczy_nie dane_slowo danego_slowa danym_slowie zlaman_obietnic`.split('\n').map(x => x.split(' ').map(p => p.replace(/_/g, ' ')));
const POJ_1 = new Map(), POJ_F = [], pojS = new Map(); POJECIA.forEach((L, i) => { for (const p of L) { const q = p.replace(/^=|=$/g, ''), cale = q !== p; if (q.includes(' ')) POJ_F.push([' ' + q, i]); else { const k = q.slice(0, 3); (POJ_1.get(k) || POJ_1.set(k, []).get(k)).push([q, cale, i]); } } });
const pojecia = w => { let r = pojS.get(w); if (!r) { r = []; for (const [q, cale, i] of POJ_1.get(w.slice(0, 3)) || []) if ((cale ? w === q : w.startsWith(q)) && !r.includes(i)) r.push(i); pojS.set(w, r = r.map(i => '#' + i)); } return r; };
const slowaP = t => { if (t.includes(':')) t = t.replace(WERSET, ' '); if (/[([]/.test(t)) t = t.replace(PRZYP, ' '); t = normS(t); if (t.includes(' sobie')) t = t.replace(/\b(po)?radz(ic|imy|i|a)? sobie\b/g, 'problem'); return t.match(/[a-z0-9]+/g) || []; };
const PRZYP = /\((?:[^()]*\d[^()]*)\)|\[[^\]]*\]/g, bezPrzyp = t => slowaP(t).join(' ');
/* Co znaczy pojedyncze słowo: pojęcia, trzon i waga. Zapamiętane, bo te same słowa wracają tysiące razy. */
const slowoI = new Map(), slowoT = w => { let r = slowoI.get(w); if (r !== undefined) return r; r = null; if (w.length > 2 && !/\d/.test(w)) { const P = pojecia(w); r = P.map(q => [q, 1]); if (!ZBEDNE.has(w) && !POSPOLITE.has(w) && !SZKICOWE.has(w)) { const s = trzon(w); if (!PUSTE.has(s)) r.push([s, czasow(w) ? .45 : P.length ? .7 : 1]); } } slowoI.set(w, r); return r; };
/* Wyrażenia z kilku słów według pierwszego słowa, żeby nie szukać wszystkich w każdej myśli. */
const POJ_P = new Map(); POJ_F.forEach(([q], i) => { const s = q.slice(1), k = s.slice(0, s.indexOf(' ')); (POJ_P.get(k) || POJ_P.set(k, []).get(k)).push([s, i, s.split(' ').length + 1]); });
const slowaT = t => { const M = new Map(), L = slowaP(t); let F = null; for (let i = 0; i < L.length; i++) { const r = slowoT(L[i]), f = POJ_P.get(L[i]); if (f) for (const [s, nr, ile] of f) if (L.slice(i, i + ile).join(' ').startsWith(s)) (F ||= []).push(nr); if (r) for (let j = 0; j < r.length; j++) { const s = r[j][0], k = r[j][1]; if (!(M.get(s) >= k)) M.set(s, k); } } if (F) for (const i of F.sort((a, b) => a - b)) M.set('#' + POJ_F[i][1], 1); return M; };
/* Trzony z polskimi znakami, do pliku ze znaczeniami słów: „wieża” i „więzienie” to różne rzeczy. */
const KONC_P = /(?:ościami|ościach|ością|ości|ość|iami|ami|iach|ach|ego|emu|owie|owi|ych|ich|ymi|imi|iem|iej|ej|em|om|ów|ie|ia|ią|ię|iu|a|ą|e|ę|i|o|u|y)$/;
const trzonP = w => { if (w.length < 5) return w; const m = KONC_P.exec(w); return (m && w.length - m[0].length > 3 ? w.slice(0, -m[0].length) : m && w.length - m[0].length < 4 ? w.slice(0, 4) : w).slice(0, 9); };
const pusteP = new Map(), slowaPL = t => { if (t.includes(':')) t = t.replace(WERSET, ' '); if (/[([]/.test(t)) t = t.replace(PRZYP, ' '); const W = []; for (const w of t.toLowerCase().match(/[a-ząćęłńóśźż]{3,}/g) || []) { let r = pusteP.get(w); if (r === undefined) { const n = normS(w); r = ZBEDNE.has(n) || POSPOLITE.has(n) || PUSTE.has(trzon(n)) ? '' : trzonP(w); pusteP.set(w, r); } if (r) W.push(r); } return W; };
const trzony = t => [...slowaT(t).keys()];

/* Osobne zdania punktu. Odsyłacz albo dwa słowa same nie są zdaniem, więc zostają przy poprzednim. */
const zdaniaP = t => { const Z = []; for (const z of t.split(/(?<=[\p{L}\d)”"][.!?…]+[”"]?)\s+(?=[„"]?\p{Lu})/u)) { const s = ileSlow(z.replace(PRZYP, ' ').replace(WERSET, ' ')); if (Z.length && (s < 3 || /(?:^|\s)(?:np|itd|itp|św|ak|ss?|por|zob|tzn|tj|r|wyd|(?:p\.\s?)?n\.\s?e)\.$/i.test(Z.at(-1)))) Z[Z.length - 1] += ' ' + z; else Z.push(z); } return Z; };

/* Czasowniki mówią o treści mniej niż rzeczowniki: „radzić sobie”, „zapewnia”, „okazujemy”. */
const czasow = w => w.length > 4 && !/osc$/.test(w) && /(ac|ic|yc|ec|uje|aja|uja|eja|aje|emy|amy|imy|ymy|al|ala|ali|il|ila|ili|yl|yla|yli|asz|esz|isz|cie|ajac|ujac|wszy|laby|lby|wia|nia|dza|wi|ni)$/.test(w) && !/(nia|cie|ni|wi)$/.test(w);
const wagiSlow = slowaT;

/* Dla kogo jest przemówienie. Gdy tytuł mówi o małżeństwie albo o młodych, myśl o czym innym nie pasuje, choćby zgadzało się słowo „szacunek”. */
const SCENA = [['malzen'], ['rodzin', 'dzieck'], ['mlodz', 'dzieck'], ['starsz_wiek']].map(L => L.map(w => '#' + POJECIA.findIndex(p => p[0] === w.replace('_', ' '))));

const DO_MOWY = 'Jak wykorzystać to w przemówieniu';
const OSOBNE = new Set(['Poczucie humoru', 'Przysłowia i powiedzenia', 'Historie obrazowe']);
Object.assign(Silnik.prototype, {
  /* Dla każdego słowa: jak bardzo jest znaczące i których tematów dotyczy. */
  znaczenia() {
    const {W} = this.spisSlow(); if (this._zn?.W === W) return this._zn; if (this._znG?.W !== W) this._znG = {W, g: this.liczZnaczenia(W)};
    for (const g = this._znG.g; !g.next().done;); this._znG = null; return this._zn;
  },
  /* To samo po kawałku, w wolnych chwilach, żeby przy pierwszym przemówieniu nie trzeba było czekać. */
  async znaczeniaWTle(wolne, ile = 9) {
    for (;;) { await wolne(); const {W} = this.spisSlow(); if (this._zn?.W === W) return; if (this._znG?.W !== W) this._znG = {W, g: this.liczZnaczenia(W)}; const g = this._znG.g, k = performance.now() + ile; while (performance.now() < k) if (g.next().done) { this._znG = null; return; } }
  },
  *liczZnaczenia(W) {
    let nr = 0; const pam = this._trz ||= new Map(), trz = t => { let a = pam.get(t); if (!a) pam.set(t, a = trzony(t)); return a; }; const G = [], nrG = new Map(), L = [], byly = new Map(), C = new Map(), nG = [];
    for (const l of W) { if (l.g === 'w-ulubione') continue; let g = nrG.get(l.g); if (g === undefined) { nrG.set(l.g, g = G.length); G.push(l.g); nG.push(0); } if (++nr % 40 === 0) yield; const T = trz(l.x), x = {l, g, T, Tp: trz(l.pod)}; nG[g]++; for (const s of T) { let c = C.get(s); if (!c) C.set(s, c = {ile: 0, g: new Map(), L: []}); c.ile++; c.g.set(g, (c.g.get(g) || 0) + 1); if (!byly.has(l.n)) c.L.push(x); } if (!byly.has(l.n)) { byly.set(l.n, x); L.push(x); } }
    // Słowo, które stoi w bardzo wielu różnych szkicach albo ledwie raz w notatkach, mało mówi o temacie.
    const S = [...this.D.szkice.values()], dS = new Map(); for (const w of S) { yield; const X = new Set(); for (const [, t] of w.W) for (const s of trz(t)) X.add(s); for (const s of X) dS.set(s, (dS.get(s) || 0) + 1); }
    const tlo = (s, ile) => { const d = S.length > 40 ? (dS.get(s) || 0) / S.length : 0, poj = s[0] === '#'; return (poj ? Math.max(.6, Math.min(1, 1.25 - d)) : Math.max(.15, Math.min(1, 1.15 - 2.2 * d))) * (poj ? 1 : (ile + 1) / (ile + 4)); };
    const N = W.length, m = 25; for (const [s, c] of C) { if (++nr % 200 === 0) yield; const b = c.ile / N, v = []; let sp = 0; for (const [g, k] of c.g) { const lr = Math.log((k + m * b) / (nG[g] + m) / b); if (lr > .4) v.push([g, lr]); sp += k / c.ile * Math.max(0, lr); } c.idf = Math.log(1 + N / (c.ile + 3)); c.sp = sp; c.v = v.sort((a, b) => b[1] - a[1]).slice(0, 14); c.w = Math.min(5, c.idf) * Math.min(1, Math.max(s[0] === '#' ? .4 : .05, (sp - .25) / 1.1)); c.w0 = c.w; c.w *= tlo(s, c.ile); }
    const Z = {W, G, L, C, N, naz: G.map(g => trzony(this._gal.get(g)?.nazwa || ''))};
    Z.wek = (P, dod) => { const v = new Float32Array(G.length); for (const [s, k] of P) { const c = C.get(s); if (c) { const w = c.w * k, cv = c.v; for (let i = 0; i < cv.length; i++) v[cv[i][0]] += cv[i][1] * w; } } if (dod) dod(v); let d = 0; for (let i = 0; i < v.length; i++) d += v[i] * v[i]; d = Math.sqrt(d) || 1; for (let i = 0; i < v.length; i++) v[i] /= d; return v; };
    for (const x of L) { if (++nr % 100 === 0) yield; x.v = Z.wek([...x.T.map(s => [s, 1]), ...x.Tp.map(s => [s, .7])]); let d = 0; const v = x.v; v[x.g] += .7; for (let i = 0; i < v.length; i++) d += v[i] * v[i]; d = Math.sqrt(d); for (let i = 0; i < v.length; i++) v[i] /= d; }
    this._zn = Z;
  },
  /* Wydarzenia i życiorysy mają zdania o tym, do czego się nadają. Według nich program je dobiera, a do kartki trafia sama historia. */
  doUzycia(Z, wer) {
    const WD = this.meta('wydarzenia')?.T || []; if (Z.uz?.WD === WD) return Z.uz; const nr = new Map(Z.G.map((g, i) => [g, i])), z = Z.G.map(g => this._gal.get(g)?.pien === 'zyc'), L = [];
    const bez = v => { let d = 0; const w = v.slice(); for (let i = 0; i < w.length; i++) { if (z[i]) w[i] = 0; d += w[i] * w[i]; } d = Math.sqrt(d) || 1; for (let i = 0; i < w.length; i++) w[i] /= d; return w; };
    const dod = (u, S, Sg) => L.push({...u, x: {S, Sg}, vb: bez(Z.wek([...[...S].map(s => [s, 1]), ...[...Sg].map(s => [s, .7])]))});
    for (const e of WD) { const V = e.b.flatMap(([, b, c, W]) => W.map(w => [b, c, w].join())), txt = e.o.join(' '); for (const [g, o] of e.u) if (nr.has(g)) dod({r: 'Wydarzenie', id: e.id, nz: e.t, g, gi: nr.get(g), naz: this._gal.get(g).nazwa, o, txt, V}, new Set(slowaT(o).keys()), new Set([...Z.naz[nr.get(g)], ...slowaT(e.t).keys()])); }
    const OS = new Map(); for (const x of Z.L) if (z[x.g]) (OS.get(x.l.g) || OS.set(x.l.g, []).get(x.l.g)).push(x); const zr = /\s*\((?:[^()]*[„”][^()]*|propozycja[^()]*)\)\s*$/;
    for (const [g, X] of OS) {
      const H = X.filter(x => x.l.pod !== DO_MOWY && !/^Kim (był|jest|są)/.test(x.l.pod)), nz = this._gal.get(g).nazwa, imie = new Set(trzony(nz)); if (!H.length) continue;
      const oc = (h, S) => { let k = 0; for (const s of new Set([...h.T, ...h.Tp])) if (S.has(s)) k += Math.min(3, Z.C.get(s)?.idf || 0); return k / Math.sqrt(1 + h.T.length / 30); }, bezI = t => new Set([...slowaT(t).keys()].filter(s => !imie.has(s)));
      for (const x of X) if (x.l.pod === DO_MOWY) {
        const cala = x.l.x.replace(zr, ''), cS = bezI(cala), Zd = zdaniaP(cala).filter(o => ileSlow(o) >= 5 && !(/rozbawi|lekkość/.test(o) && !/pokaż/.test(o)));
        for (const o of Zd) {
          const S = bezI(o), naj = H.map(h => [oc(h, S) + .25 * oc(h, cS), h]).sort((a, b) => b[0] - a[0])[0]; if (naj[0] < 1.8) continue;
          const R = H.filter(h => h.l.pod === naj[1].l.pod), cz = R.reduce((a, h) => a + h.l.x.length, 0) < 1100 ? R : [naj[1]], Zr = cz.map(h => zr.exec(h.l.x)?.[0].trim() || ''), txt = cz.map((h, i) => h.l.x.replace(zr, '') + (Zr[i] && Zr[i] !== Zr[i + 1] ? ' ' + Zr[i] : '')).join(' ');
          const do_ = /^Do [^:]{4,110}:/.exec(o)?.[0], S1 = do_ ? bezI(do_) : S; if (txt.length < 150) continue; dod({r: 'Życiorys', id: g, nz, g, naz: nz, st: x.l.st, o, txt, V: wer(o)}, S1, new Set([...S].filter(s => !S1.has(s))));
        }
      }
    }
    return Z.uz = {WD, L, bez};
  },
  /* Skarbiec: do podanego tekstu dobiera ciekawostki, porównania, humor i przysłowia. Liczą się tematy, do których są przypięte, zdanie o zastosowaniu i wersety. */
  skarbDo(Z) {
    const D = this.meta('skarbiec')?.T || []; if (Z.sk?.D === D) return Z.sk.L; const nr = new Map(Z.G.map((g, i) => [g, i])), L = [];
    for (const e of D) { const fig = e.r === 'Figura', V = new Set(e.b.flatMap(([, b, c, W]) => W.map(w => [b, c, w].join()))), Vr = new Set(e.b.map(([, b, c]) => b + ',' + c)), txt = fig ? '' : e.o.join(' '), wsz = new Set(slowaT(fig ? '' : txt + ' ' + e.t).keys());
      for (const [G, o] of e.u) { if (fig && /^Wzór/.test(o)) continue; const I = G.filter(g => nr.has(g)).map(g => nr.get(g)); if (!I.length) continue; const S = new Set(slowaT(o || txt).keys()), Sg = new Set([...I.flatMap(i => Z.naz[i]), ...wsz]); L.push({e, I, o, S, Sg, V, Vr, vb: Z.wek([...[...S].map(s => [s, 1]), ...[...wsz].map(s => [s, .5])], v => { let m = 1; for (const x of v) if (x > m) m = x; for (const i of I) v[i] += m * .8; }), txt: (o ? (txt + ' ' + o).trim() : txt) + (e.r === 'Opowiastka' ? ' (historia wymyślona, nie z publikacji)' : '')}); } }
    Z.sk = {D, L}; return L;
  },
  /* C: części tekstu {t: tekst, n: śródtytuł}. Każda pozycja trafia tylko do jednej części. */
  pomysly(C, tytul, {nie = new Set(), razem = 9, rodz} = {}) {
    const Z = this.znaczenia(), U = this.skarbDo(Z), nG = Z.G.length, waz = s => Z.C.get(s)?.w || 0, cos = (a, b) => { let s = 0; for (let i = 0; i < nG; i++) s += a[i] * b[i]; return s > 0 ? s : 0; }, MAX = {Ciekawostka: 2, 'Słowo': 2, 'Porównanie': 2, Humor: 2, 'Historia': 1, Opowiastka: 1, 'Przysłowie': 1, Figura: 1, 'Wstęp': 0, 'Dla dzieci': 0, ...rodz}, WY = C.map(() => []), X = [], bezZ = C.map(c => bolesne([tytul, c.n, c.t.slice(0, 1200)].filter(Boolean).join('. ')));
    const slowaM = (t, k, M) => { for (const [s, c] of slowaT(t)) if (waz(s)) M.set(s, Math.max(M.get(s) || 0, k * c)); return M; }, vT = tytul ? Z.wek(slowaM(tytul, 1, new Map())) : new Float32Array(nG), mT = Math.max(.01, ...vT), kl0 = u => u.e.r === 'Figura' ? u.txt : u.e.id, odrz = new Set(U.filter(u => nie.has(normS(u.txt))).map(kl0));
    C.forEach((c, k) => {
      const M = slowaM(c.t, c.n ? .55 : 1, new Map()); if (c.n) slowaM(c.n, 1, M); if (!M.size) return; const v = Z.wek(M), m = Math.max(.01, ...v), Q = [...M].map(([s, x]) => [s, x * waz(s)]).sort((a, b) => b[1] - a[1]).slice(0, 10), d = Q.slice(0, 4).reduce((a, x) => a + x[1], 0) || 1, W = new Set(wersetyW(c.t).flatMap(x => x.W.map(w => [x.b, x.c, w].join()))), Wr = new Set([...W].map(x => x.slice(0, x.lastIndexOf(',')))), naj = new Map();
      for (const u of U) { if (odrz.has(kl0(u)) || bezZ[k] && u.e.r === 'Humor') continue; let g = 0, tg = 0; for (const i of u.I) { g = Math.max(g, v[i] / m); tg = Math.max(tg, vT[i] / mT); } let w = 0; for (const [s, x] of Q) w += u.S.has(s) ? x : u.Sg.has(s) ? x * .6 : 0; w = Math.min(1, w / d); let ws = 0; for (const x of W) if (u.V.has(x)) { ws = 1; break; } if (!ws) for (const x of Wr) if (u.Vr.has(x)) { ws = .25; break; }
        if (!ws && g < .3 && w < .3) continue; const s = .36 * g + .32 * w + .24 * cos(u.vb, v) + .2 * ws + .16 * tg; if (!(naj.get(u.e.id)?.s >= s)) naj.set(u.e.id, {u, s, k}); }
      for (const o of naj.values()) if (o.s > .42) X.push(o);
    });
    const byly = new Set(), ile = new Map(); for (const {u, s, k} of X.sort((a, b) => b.s - a.s)) { const r = u.e.r, kl = k + r, n = ile.get(kl) || 0; if (byly.has(u.e.id) || n >= MAX[r] || WY[k].length >= razem) continue; byly.add(u.e.id); ile.set(kl, n + 1); const i = u.I[0], g = Z.G[i]; WY[k].push({guid: '', gal: g, temat: this._gal.get(g).nazwa, tekst: u.txt, rodzaj: r === 'Opowiastka' ? 'Historia' : r, s, o: u.o, nz: u.e.t, sk: u.e.id}); }
    // Na wierzchu po jednej pozycji każdego rodzaju, od najlepiej dopasowanej.
    return WY.map(L => { const n = new Map(); for (const m of L) { m.kol = n.get(m.rodzaj) || 0; n.set(m.rodzaj, m.kol + 1); } return L.sort((a, b) => a.kol - b.kol || b.s - a.s); });
  },
  /* Gotowe pary: wstęp i zakończenie, które do niego wraca. */
  paryMowy(tekst, tytul) {
    const D = new Map((this.meta('skarbiec')?.T || []).filter(x => x.para).map(x => [x.id, x])); if (!D.size) return [];
    const Z = Object.fromEntries(['Ciekawostka', 'Słowo', 'Porównanie', 'Humor', 'Historia', 'Opowiastka', 'Przysłowie', 'Figura', 'Dla dzieci'].map(k => [k, 0]));
    const L = this.pomysly([{n: tytul, t: tekst.slice(0, 3000)}], tytul, {razem: 6, rodz: {...Z, 'Wstęp': 6}})[0].map(m => D.get(m.sk)), byl = [...D.values()].filter(x => tekst.includes(x.para[0]));
    return [...new Set([...byl, ...L])];
  },
  /* Myśli do przemówienia. Liczą się cztery rzeczy naraz: temat całości, śródtytuł, samo zdanie i treść podanych przy nim wersetów.
     Temat całości działa jak sito: myśl, która zgadza się tylko jednym słowem, a mówi o czym innym, nie przechodzi. */
  dobierz({tekst, tytul, zapas, nie = [], id, _proba}) {
    const U = {a: .7, w: .35, kot: .65, se: .35, cp: .3, ex: 1.1, ..._proba?.par}, Z = this.znaczenia(), {C, L} = Z, P = this.szkicMowy(tekst, tytul), nG = Z.G.length, waz = s => C.get(s)?.w || 0;
    const cos = (a, b) => { let s = 0; for (let i = 0; i < nG; i++) s += a[i] * b[i]; return s > 0 ? s : 0; }, wer = t => wersetyW(t).flatMap(x => x.W.map(w => [x.b, x.c, w].join()));
    if (!Z.wer) { Z.wer = new Map(); for (const x of L) if (x.l.x.includes(':')) for (const k of new Set(wer(x.l.x))) { const a = Z.wer.get(k); a ? a.push(x) : Z.wer.set(k, [x]); } }
    if (!Z.ok) { Z.ok = L.filter(x => x.l.x.length <= 900 && x.T.length >= 3 && x.l.pod !== DO_MOWY && x.l.sek !== 'Wykłady i dłuższe notatki' && !OSOBNE.has(x.l.sek) && x.l.x !== x.l.x.toUpperCase()); for (const x of L) { x.ok = false; x.S = new Set(x.T); x.Sg = new Set([...x.Tp, ...Z.naz[x.g]]); } for (const x of Z.ok) x.ok = true; }
    // Ile z podanych słów i pojęć jest w myśli. Nazwa tematu i podtytuł, pod którym myśl stoi, też o niej mówią.
    const pokr = (x, Q) => { let s = 0; for (const [q, k] of Q) s += x.S.has(q) ? k : x.Sg.has(q) ? k * .7 : 0; return s; };
    const slowaP = (t, k = 1, M = new Map()) => { for (const [s, c] of slowaT(t)) if (waz(s)) M.set(s, Math.max(M.get(s) || 0, k * c)); return M; };
    const naj = (M, n) => { const Q = [...M].map(([s, k]) => [s, k * waz(s)]).filter(x => x[1] > .15).sort((a, b) => b[1] - a[1]).slice(0, n), d = Q.slice(0, 4).reduce((a, x) => a + x[1], 0) || 1; return Q.map(([s, k]) => [s, k / d]); };

    // Tekst wersetu mówi, o co chodzi w punkcie, w którym stoi tylko „Mt 8:20”. Bez wczytanej Biblii ten krok nic nie robi.
    const bib = k => { const [b, c, w] = k.split(','); return typeof Biblia !== 'undefined' && !_proba?.bezBib && Biblia.d?.R[b - 1]?.[c - 1]?.w[w] || ''; };
    // 1. O czym jest całość: najpierw tytuł, potem śródtytuły i słowa, do których szkic wraca.
    const K = new Map(), dodK = (t, k) => { for (const [s, c] of slowaT(t)) K.set(s, (K.get(s) || 0) + k * c); }, ilePkt = P.filter(p => !p.info).length || 1;
    dodK(tytul || '', 5); for (const p of P) if (!p.info) dodK(p.t, p.nag ? 2 : 1); const wTyt = slowaT(tytul || '');
    const pelna = new Map([...K].map(([s, k]) => [s, Math.sqrt(k) * (k > 1.5 ? 1 : .15) * (wTyt.has(s) ? s[0] === '#' ? 2 * Math.min(2, Math.max(1, 1.8 / (waz(s) || 1))) : 1.4 : 1)])), vT = Z.wek(pelna), Q0 = naj(pelna, 16);
    // Kotwica: pojęcie, do którego szkic wraca przez cały czas („mąż”, „żona”, „małżeństwo”). Myśl bez niego zwykle jest o czym innym.
    const PK = P.filter(p => !p.info), czest = new Map(); for (const p of PK) for (const s of new Set([...slowaT(p.t), ...slowaT(p.nag ? tytul || '' : '')].map(x => x[0]))) czest.set(s, (czest.get(s) || 0) + 1);
    const kot = Q0.slice(0, 6).filter(([s]) => s[0] === '#' && wTyt.has(s) && waz(s) > 1.2).map(([s]) => [s, czest.get(s) / ilePkt * Math.min(1, waz(s) / 3)]).sort((a, b) => b[1] - a[1]), SC = SCENA.find(L => L.some(s => wTyt.has(s))), K1 = SC ? new Set(SC) : kot.length && kot[0][1] >= .22 ? new Set(kot.filter(x => x[1] > kot[0][1] * .75).map(x => x[0])) : null; if (_proba?.pisz) console.log('klucze', Q0.slice(0, 7).map(([s, k]) => (s[0] === '#' ? POJECIA[+s.slice(1)][0] : s) + ' ' + k.toFixed(2)).join(', '), '| kotwica', K1 && [...K1].map(s => POJECIA[+s.slice(1)][0]), kot.map(x => x[1].toFixed(2)).join());
    for (const x of L) x.tal = x.ok ? (.5 * cos(x.v, vT) + .5 * Math.min(1, pokr(x, Q0))) * (K1 && ![...K1].some(s => x.S.has(s) || x.Sg.has(s)) ? (SC ? U.kot * .8 : U.kot) : 1) : 0;
    const por = Float32Array.from(Z.ok, x => x.tal).sort(), skala = por[Math.max(0, por.length - 60)] || 1; for (const x of L) { x.tal = Math.min(1.15, x.tal / skala); x.ct = x.tal; }
    // „Nie pasuje”: odrzucona myśl nie wraca, a podobne do niej i te, które odpadały w innych przemówieniach, spadają niżej.
    const odrz = new Set(nie.map(normS)), OD = L.filter(x => odrz.has(x.l.n)), czeste = this.odrzucane(id), zT = new Map(); for (const x of OD) zT.set(x.g, (zT.get(x.g) || 0) + 1);
    if (OD.length || czeste.size) for (const x of L) { let k = czeste.has(x.l.n) ? .6 : 1; if (zT.get(x.g) > 1) k *= .85; for (const o of OD) { let w = 0; for (const s of o.S) if (x.S.has(s)) w++; if (w > 1 && w / Math.min(o.S.size, x.S.size) > .4) { k *= .6; break; } } x.tal *= k; }

    // 2. Części, punkty i pojedyncze zdania.
    let cz = {t: '', P: []}; const CZ = [cz], wy = P.map((p, i) => { if (p.nag && !p.info) CZ.push(cz = {t: p.t, P: []}); const o = {...p, i, czesc: p.nag ? '' : cz.t, prop: [], cz}; if (!p.nag && !p.info) cz.P.push(o); return o; });
    for (const c of CZ) { const M = slowaP(c.t); for (const p of c.P) for (const [s, k] of slowaT(p.t)) if (waz(s)) M.set(s, Math.min(1, (M.get(s) || 0) + k * .22)); c.v = Z.wek(M); c.Q = naj(M, 12); }
    const J = []; for (const p of wy) { if (p.info || p.nag && p.cz.P.length) continue; const zd = zdaniaP(p.t); (zd.length > 1 ? zd : [p.t]).forEach((t, n) => J.push({p, t, z: zd.length > 1 ? n : -1, M: new Map()})); if (zd.length > 1) p.zd = zd; }
    const N = Z.ok.filter(x => x.tal > .5).sort((a, b) => b.tal - a.tal).slice(0, 1800); for (const x of Z.ok) x.sek = null;
    for (const j of J) {
      const M = slowaP(j.t), WP = new Set(wer(j.t)); if (j.z >= 0) slowaP(j.p.t, .4, M); for (const k of [...WP].slice(0, 8)) if (bib(k)) slowaP(bib(k), M.size < 4 ? U.a : U.w, M);
      let Q = naj(M, 14); const V = new Set(_proba?.bezWer ? [] : WP), kand = new Set(N); for (const [s, k] of Q) if (k > .12) for (const x of C.get(s)?.L || []) if (x.ok && x.tal > .3) kand.add(x); for (const k of V) for (const x of Z.wer.get(k) || []) if (x.ok) kand.add(x);
      const v = Z.wek(M), licz = Q => { const O = []; for (const x of kand) { const lex = Math.min(1, pokr(x, Q)) / Math.sqrt(1 + Math.max(0, x.T.length - 16) / 30), cp = cos(x.v, v), se = .5 * cos(x.v, j.p.cz.v) + .5 * Math.min(1, pokr(x, j.p.cz.Q)); let w = 0; if (V.size && x.l.x.includes(':')) for (const k of V) if (Z.wer.get(k)?.includes(x)) { w = 1; break; } O.push([x, lex, cp, se, w]); } return O; };
      const oc = ([x, lex, cp, se, w]) => { const sito = Math.min(1, x.tal), dop = lex * 1 + cp * U.cp + w * .55; return {x, dop, s: (dop + se * U.se) * (.1 + .9 * Math.pow(sito, U.ex)) + (w ? .12 : 0), lex, w}; };
      j.O = licz(Q).map(oc).sort((a, b) => b.s - a.s); j.O.length = Math.min(j.O.length, _proba ? 1e5 : 160);
    }
    if (_proba?.surowe) return J;

    // Czy myśl naprawdę mówi o tym punkcie. Słowa tematu („Jezus”, „małżeństwo”) są w każdej myśli na ten temat, więc o trafności punktu nic nie mówią:
    // liczą się pozostałe ważne słowa punktu i to, jaka część samej myśli dotyczy przemówienia, a nie czegoś innego.
    const wart = s => Math.max(0, Math.min(3.2, C.get(s)?.w0 || 0) - .5), tem = new Set([...wTyt.keys(), ...(K1 || [])]), T0 = new Set(Q0.map(x => x[0]));
    const gest = (x, D) => { let a = 0, b = .6; for (const s of x.S) { const k = wart(s); b += k; if (D.has(s) || T0.has(s)) a += k; } return a / b; };
    // Każde ważne słowo liczy się raz, choćby pasowało i dosłownie, i znaczeniem.
    const grupy = t => { const n = ' ' + bezPrzyp(t), G = new Map(); for (const w of n.split(' ')) { const r = (w && slowoT(w) || []).filter(([s, k]) => k > .4 && wart(s) > .35).map(x => x[0]); if (r.length) G.set(r[0], new Set([...(G.get(r[0]) || []), ...r])); } for (const [f, i] of POJ_F) if (n.includes(f) && wart('#' + i) > .35 && ![...G.values()].some(g => g.has('#' + i))) G.set('#' + i, new Set(['#' + i])); return [...G.values()].map(g => ({g: [...g], w: Math.max(...[...g].map(wart))})); };
    const ma = (x, G) => { let c = 0, n = 0; for (const {g, w} of G) if (g.some(s => x.S.has(s))) { c += w; n++; } return [c, n]; }, zTem = (x, G) => { const N = new Set(Z.naz[x.g]); let n = 0, w = 0; for (const {g} of G) { const a = g.some(s => x.S.has(s)); if (a) w = 1; if (a || g.some(s => N.has(s))) n++; } return w ? n : 0; }, GT = grupy(tytul || '');
    for (const j of J) {
      const A = grupy(j.t), B = A.filter(o => !o.g.some(s => tem.has(s))).sort((a, b) => b.w - a.w).slice(0, 7), T = A.filter(o => !B.includes(o) && o.g.some(s => tem.has(s))), suma = B.reduce((a, o) => a + o.w, 0) || 1, GC = [...GT, ...grupy(j.p.cz.t).filter(o => !o.g.some(s => tem.has(s)))], D = new Set([...A, ...GC].flatMap(o => o.g));
      for (const o of j.O) {
        const [c, n] = ma(o.x, B), [, nt] = ma(o.x, T), [, nc] = ma(o.x, GC); o.po = c / suma; o.ge = gest(o.x, D);
        o.traf = o.w ? o.x.tal > .35 || o.po > .2 : o.x.tal >= .6 && (n >= 2 && o.po >= .34 && o.ge >= .36 || n === 1 && nc + nt >= 1 && c >= 1.3 && o.po >= .45 && o.ge >= .42 || T.length && nt >= Math.min(2, T.length) && zTem(o.x, GC) >= Math.min(2, GC.length) && o.x.tal >= .7 && o.ge >= .3);
        o.s2 = o.po + o.ge * .8 + nc * .15 + (o.w ? .9 : 0) + Math.min(1, o.x.tal) * .5;
      }
      j.O.sort((a, b) => (b.traf - a.traf) || (a.traf ? b.s2 - a.s2 : b.s - a.s));
    }
    // 3. Podział. Każda myśl trafia do jednego miejsca, a każde zdanie dostaje swoje. „Blisko” znaczy: pasuje do śródtytułu i tematu, a nie wprost do zdania.
    const zaj = new Set(OD), wz = [...OD], po = (a, b) => { let k = 0; const [m, d] = a.T.length < b.T.length ? [a, b] : [b, a]; for (const q of m.T) if (d.S.has(q)) k++; return k / m.T.length > .65; };
    const dod = (p, o, z) => { zaj.add(o.x); wz.push(o.x); p.prop.push({guid: o.x.l.st, gal: o.x.l.g, temat: this._gal.get(o.x.l.g).nazwa, tekst: o.x.l.x, rodzaj: rodzajM(o.x.l), s: o.s, ...(z >= 0 ? {z} : {}), ...(o.traf ? {} : {blisko: 1})}); };
    for (const j of J) { j.n = 0; j.k = 0; } for (let ile = 1; ile <= 9; ile++) {
      const wolne = new Set(J.filter(j => j.n < ile)); while (wolne.size) {
        let naj = null; for (const j of wolne) { while (j.k < j.O.length && zaj.has(j.O[j.k].x)) j.k++; const o = j.O[j.k]; if (!o || (ile > 3 ? o.s < .5 || o.dop < .42 : o.s < (ile > 1 ? .3 : .2))) { wolne.delete(j); continue; } const m = o.traf ? 5 + o.s2 : o.s; if (!naj || m > naj[2]) naj = [j, o, m]; }
        if (!naj) break; const [j, o] = naj; j.k++; if (wz.some(y => po(o.x, y))) { zaj.add(o.x); continue; } dod(j.p, o, j.z); j.n++; wolne.delete(j);
      }
    }
    for (const p of wy) { p.prop.sort((a, b) => (a.z ?? 0) - (b.z ?? 0) || (a.blisko || 0) - (b.blisko || 0) || b.s - a.s); delete p.cz; }
    // Zapas dla Claude: następne w kolejności myśli do każdego punktu.
    if (zapas) for (const j of J) { const jest = new Set(j.p.prop.map(m => m.tekst)); (j.p.zapas ||= []).push(...j.O.filter(o => !jest.has(o.x.l.x)).slice(0, 12).map(o => ({guid: o.x.l.st, gal: o.x.l.g, temat: this._gal.get(o.x.l.g).nazwa, tekst: o.x.l.x, rodzaj: rodzajM(o.x.l), s: o.s}))); }
    // „Do całego przemówienia” tylko wtedy, gdy tytuł dotyczy tematu, który program rozpoznaje na pewno.
    const O0 = {t: OGOLNY, nag: false, ogolny: true, czesc: '', prop: []}; if (tytul && P.length > 1 && typeof doPytania === 'function') for (const x of doPytania(tytul)) { if (O0.prop.length >= 8) break; if (!zaj.has(x) && !wz.some(y => po(x, y))) dod(O0, {x, s: 1, traf: 1}); }
    // Humor, przysłowia i historie nie mieszają się z myślami do punktów. Po kilka z najbliższych tematów stoi na początku, przy całym przemówieniu.
    if (tytul && P.length > 1) {
      const T = new Map(); for (const x of [...Z.ok].sort((a, b) => b.tal - a.tal).slice(0, 60)) T.set(x.g, (T.get(x.g) || 0) + x.tal); const naj3 = [...T].sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
      const oc = L.filter(x => OSOBNE.has(x.l.sek)).map(x => ({x, s: .5 * cos(x.v, vT) + .5 * Math.min(1, pokr(x, Q0)) + (naj3.includes(x.g) ? .5 - naj3.indexOf(x.g) * .1 : 0)})).sort((a, b) => b.s - a.s);
      // Przysłowie albo historia, która pasuje do śródtytułu, stoi od razu przy tej części.
      for (const c of CZ) { const h = wy.find(p => p.nag && !p.info && p.t === c.t); if (!h || !c.t) continue; const Mh = slowaP(c.t), Qh = naj(Mh, 6), vh = Z.wek(Mh), mh = Math.max(.01, ...vh), p4 = new Set([...Mh.keys()].filter(s => s[0] !== '#' && s.length > 4).map(s => s.slice(0, 4))); for (const k of ['Przysłowia i powiedzenia', 'Historie obrazowe']) { for (const o of oc.filter(o => o.x.l.sek === k && !zaj.has(o.x)).map(o => ({...o, c: .3 * cos(o.x.v, vh) + .35 * Math.min(1, pokr(o.x, Qh)) + .45 * Math.max(0, vh[o.x.g]) / mh + Math.min(.15, o.s * .2)})).filter(o => o.c > .52 && (k[0] === 'P' || o.s > .08) && (pokr(o.x, Qh) > .15 || Z.naz[o.x.g].some(s => p4.has(s.slice(0, 4))))).sort((a, b) => b.c - a.c).slice(0, k[0] === 'P' ? 2 : 1)) { if (_proba?.pisz2) console.log('   h', o.c.toFixed(2), 'tem', o.s.toFixed(2), o.x.l.x.slice(0, 40), '|', c.t); dod(h, {...o, s: o.c, traf: 1}); }; } }
      for (const [k, ile] of [['Przysłowia i powiedzenia', 5], ['Historie obrazowe', 3], ['Poczucie humoru', 4]]) for (const o of oc.filter(o => o.x.l.sek === k && !zaj.has(o.x) && o.s > (k[0] === 'H' ? .5 : .35)).slice(0, ile)) dod(O0, {...o, traf: 1});
    }
    // Prawdziwe wydarzenia i życiorysy: przy śródtytule najwyżej dwa wydarzenia i jedna osoba, a gdy szkic nie ma śródtytułów, to samo do całości. Nic nie stoi w przemówieniu dwa razy.
    if (tytul) {
      const U = this.doUzycia(Z, wer), byly = new Set(), tb = U.bez(vT), mT = Math.max(.01, ...vT), roz = k => k.slice(0, k.lastIndexOf(','));
      const WU = [], wybU = (c, h) => {
        const M = slowaP(c.t); for (const p of c.P) for (const [s, k] of slowaT(p.t)) if (waz(s)) M.set(s, Math.max(M.get(s) || 0, k * .5)); const Q = naj(M, 10), v = Z.wek(M), m = Math.max(.01, ...v), vb = U.bez(v), V = new Set(c.P.flatMap(p => wer(p.t))), Vr = new Set([...V].map(roz)), N = new Map();
        for (const u of U.L) {
          if (odrz.has(normS(u.txt))) continue; const w = Math.min(1, pokr(u.x, Q)), ws = u.V.some(k => V.has(k)) ? 1 : u.V.some(k => Vr.has(roz(k))) ? .3 : 0, cs = cos(u.vb, vb), g = u.gi === undefined ? 0 : v[u.gi] / m;
          if (!ws && (w < .12 || (u.gi === undefined ? w < .3 : g < .25))) continue; if (ws && w < .05 && cs < .12 && g < .15 || u.r === 'Życiorys' && !ws && cos(u.vb, tb) < .2) continue;
          const wz = w < .05 ? .18 : .25, s = u.gi === undefined ? .45 * w + .4 * cs + wz * ws + .3 * cos(u.vb, tb) : .4 * Math.max(0, g) + .35 * w + .2 * cs + wz * ws + .15 * Math.max(0, vT[u.gi]) / mT; if (!(N.get(u.id)?.s >= s)) N.set(u.id, {u, s, d: [w, cs, ws, cos(u.vb, tb)].map(x => x.toFixed(2)).join(' ')});
        }
        for (const o of N.values()) if (o.s > (o.u.r === 'Życiorys' ? _proba?.zyc ?? .5 : _proba?.wyd ?? .57)) WU.push({...o, h});
      };
      let byl = false; for (const c of CZ) { const h = c.t && wy.find(p => p.nag && !p.info && p.t === c.t); if (h) { byl = true; wybU(c, h); } } if (!byl) wybU({t: tytul, P: PK}, O0);
      const ileU = new Map(); for (const {u, s, h, d} of WU.sort((a, b) => b.s - a.s)) { const k = h.t + u.r, n = ileU.get(k) || 0; if (byly.has(u.id) || n >= (u.r === 'Życiorys' ? 1 : 2)) continue; byly.add(u.id); ileU.set(k, n + 1); h.prop.push({guid: u.st || '', gal: u.g, temat: u.naz, tekst: u.txt, rodzaj: u.r, s, o: u.o, nz: u.nz, ...(_proba ? {d} : {})}); }
    }
    // Skarbiec: do każdej części, a gdy wklejony tekst nie ma śródtytułów, do każdego dłuższego akapitu. Reszta do całości.
    if (this.meta('skarbiec')?.T?.length) {
      const H = CZ.map(c => [c, c.t && wy.find(p => p.nag && !p.info && p.t === c.t)]).filter(x => x[1]), A = H.length ? H.map(([c, h]) => [h, {n: c.t, t: c.P.map(p => p.t).join(' ')}]) : wy.filter(p => !p.info && !p.nag && ileSlow(p.t) > 5).map(p => [p, {t: p.t}]), W = this.pomysly(A.map(x => x[1]), tytul, {nie: odrz, razem: H.length ? 9 : 5, ...(H.length ? {} : {rodz: {Ciekawostka: 1, 'Słowo': 1, 'Porównanie': 1, Humor: 1}})}), jest = new Set(W.flat().map(m => m.sk));
      A.forEach(([p], i) => p.prop.push(...W[i])); if (tytul && P.length > 1) O0.prop.push(...this.pomysly([{n: tytul, t: PK.map(p => p.t).join(' ').slice(0, 3000)}], tytul, {nie: odrz, razem: 30, rodz: {Ciekawostka: 6, 'Słowo': 3, 'Porównanie': 6, Humor: 6, Historia: 3, Opowiastka: 3, 'Przysłowie': 4, Figura: 4}})[0].filter(m => !jest.has(m.sk)).slice(0, 14));
    }
    if (O0.prop.length) wy.unshift(O0); wy.forEach((p, i) => p.i = i); return wy;
  },
  /* Kafelki mają nazwy Twoich tematów, podtytułów i etykiet, w mianowniku. Słowo ze szkicu, które nie prowadzi do żadnej z nich („czyichś”, „wiąże”), kafelka nie dostaje. */
  nazwyHasel() {
    const {W} = this.spisSlow(); if (this._nh?.W === W) return this._nh; const N = new Map(), P = new Map(), klucz = x => slowa(x).filter(w => !tylkoTlo(w)).map(trzon).sort().join(' ');
    const dod = (x, z) => { x = x.trim(); const S = slowa(x), k = klucz(x); if (!k || S.length > 3 || k.split(' ').length !== S.length || !/^\p{L}{3}/u.test(x)) return; const n = x.replace(/\p{L}/u, l => l.toUpperCase()), a = N.get(k); if (!a || z > a.z) N.set(k, {n, z}); if (z > 2 && S.length === 1) { const Q = new Set(pojecia(S[0])); if (Q.size === 1 && !/^(gorliwosc|odwaga|plotki)$/.test(S[0])) { const [q] = Q, b = P.get(q); if (!b || z > b.z || z === b.z && n.length < b.n.length) P.set(q, {n, z}); } } };
    for (const g of this._gal.values()) if (this.stronaT(g.id)) { dod(g.nazwa, 5); for (const c of g.nazwa.split(/,| i | oraz |:| – /)) dod(c, 4); } for (const s of STUDIUM) dod(s.tytul, 4);
    const E = new Map(), pod = new Map(); for (const n of this.n.values()) for (const e of n.tagi) if (!OGOLNE.test(normS(e))) E.set(e, (E.get(e) || 0) + 1); for (const [e, i] of E) if (i > 1) dod(e, i > 2 ? 3 : 2);
    for (const l of W) if (l.pod && l.pod.length < 30) { if (!pod.has(l.pod)) pod.set(l.pod, new Set()); pod.get(l.pod).add(l.st); } for (const [p, S] of pod) if (S.size > 1) dod(p, 2); return this._nh = {W, N, P, klucz};
  },
  haslaMowy(t) {
    const {N, P, klucz} = this.nazwyHasel(), wy = new Map(), dod = x => x && wy.size < 5 && !wy.has(x.n) && wy.set(x.n, {q: x.n, nazwa: x.n}), H = this.haslaW(t), przym = w => /(ny|na|ne|nych|nej|nym|nego|ska|ski|skie|skich|ty|tych|tym|tego|tej)$/.test(w);
    for (const h of H) if (!h.w) { const c = N.get(klucz(h.q)); if (c && slowa(h.q).length > 1) { dod(c); continue; } for (const w of slowa(h.q)) { if (ZBEDNE.has(w) || tylkoTlo(w)) continue; const x = N.get(trzon(w)); if (x && !(przym(w) && !przym(slowa(x.n)[0]))) dod(x); else for (const q of pojecia(w)) if (P.has(q)) { dod(P.get(q)); break; } } }
    return [...wy.values(), ...H.filter(h => h.w)];
  },
  /* Kolejność na stronie hasła: najpierw to, co łączy się z punktem i z całym przemówieniem. */
  wedlugMowy(M, punkt) {
    const Z = this.znaczenia(), v = Z.wek([...slowaT(punkt)]), N = Z.poN ||= new Map(Z.L.map(x => [x.l.n, x])), oc = new Map(M.map(m => { const x = N.get(normS(m.tekst)); let s = 0; if (x) for (let i = 0; i < v.length; i++) s += x.v[i] * v[i]; return [m, x ? (x.ct || 0) + s * .6 : .1]; }));
    return [...M].sort((a, b) => oc.get(b) - oc.get(a));
  }
});
