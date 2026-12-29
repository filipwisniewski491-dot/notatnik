'use strict';
/* Strony tematów: dzieli notatki na myśli, wykrywa powtórki po słowach, ocenia wartość i proponuje dział. */
const SEKCJE = ['Perły', 'Definicja', 'Pytania w głąb', 'Co mówi Biblia', 'Przykłady', 'Doświadczenia', 'Próby', 'Inne myśli', 'Poczucie humoru', 'Przysłowia i powiedzenia', 'Historie obrazowe', 'Wykłady i dłuższe notatki'];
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
const LACZY = /^(ale|a|i|to|wiec|dlatego|bo|on|ona|oni|jego|jej|ich|tak|taki|taka|takie|ten|ta|te|tam|wtedy|dzieki|czyli|jednak|poniewaz|gdy|tez|podobnie|mimo|cos podobnego|swoje|ostatecznie|chca)\b/;
/* Zdanie z niedomkniętym nawiasem jeszcze się nie skończyło. */
const OTWARTY = /\([^)]*$/;
/* Wagi przy dzieleniu notatki, dobrane na prawdziwych notatkach. */
const PEWNE = 4, DLA_STARSZYCH = /jak pomoc|dla starszego|^uslugiwanie starszych|^powazne sprawy|^wizyty pasterskie/;
/* Zdanie, które bez poprzedniego jest niezrozumiałe. */
const ZALEZNE = /^(ale|lecz|jednak|a |i |wiec|dlatego|dzieki temu|przez to|to |ten |ta |te |tak |tym|tego|temu|takie|taki|on |ona |oni |one |jego |jej |ich |mu |potem|pozniej|wtedy|dopiero|tam |stad|poza tym|ponadto|takze|tez |rowniez|nie ma |nie jest|chodzi o|wystarczy|czyli|inaczej|na przyklad|np|zamiast|moze |zapyta|odpowiedz|powiedzia|okazalo|dzis |po (latach|chwili|roku)|w ten sposob|za to|zrobil|mial |miala |chcial|byl |byla |bylo )/;
/* Słowa, którymi w notatce z wykładu przechodzi się do nowej sprawy: „potem było o…”, „kolejna myśl”, „i na koniec”. */
const PRZEJSCIE = /^(?:(?:i |a )?(?:potem|pozniej|nastepnie|dalej)(?: (?:bylo|byla|mowil|mowila|mowili|brat|mowca))* (?:o|ze)\b|(?:i |a )?(?:jeszcze )?(?:kolejna|nastepna|druga|trzecia|czwarta|inna|ostatnia|nowa) (?:mysl|rzecz|sprawa|lekcja)|(?:i |a )?jeszcze (?:jedno|jedna|mysl|o)\b|(?:i |a )?na (?:koniec|zakonczenie)\b(?! swiata)|z innej beczki|(?:inny|nowy|kolejny) temat|poza tym (?:bylo|mowil))/;
/* Linijka zapisana jako punkt listy. */
const PUNKT_M = /^\s*(?:[-=]>|[-–—•*>→▪◦](?![-–—*])|\d{1,2}[.)](?=\s))\s*(?=\S)/;
const PODZIAL = {kMin: 10, kMin2: 5, kPr3: .35, lista: 1.3, kProg: .8, kSl: .02, kT: 2, kPr2: .75, wiele: .3, dlug: .06, zn: 1.7, sr: .35, aZn: 2.5, aLacz: .02, aPyt: .3, aRow: .1, aWer: .15, aMax: 72, aMin: 19, aOkno: 3, max: 95, duzo: 42, nad: .006, cos: 1.9, k8: .7, k15: .2, k25: .05, dwu: .5, pyt: .15, nag: .4, lacz: .12, ciag: .02, pusta: .3, odW: .3, przedN: .25, prog: .4};
const PODZIAL_BEZ = {wiele: 0, dlug: 0, aLacz: .25, aMax: 85, aMin: 28, aOkno: 4, duzo: 60, nad: .004, cos: 2.35, k8: .6, k15: .12, k25: .15, pyt: .3, lacz: .15, ciag: .3, prog: .42};  // gdy nie ma pliku ze znaczeniami
const ZBEDNE = new Set('jest oraz albo przez dla nie czy jak ale tak ten tego tym aby zeby sie moj moja moje mnie jego jej ich pod nad przy ktory ktora ktore ktorzy jaki jaka jakie gdzie kiedy bardzo tylko juz jeszcze byc bylo byl cos ktos'.split(' '));
/* Początek słowa wspólny dla jego odmian. */
/* Od którego miejsca w myśli zaczyna się podane źródło. Słowo tylko z tytułu artykułu nie znaczy, że myśl o tym mówi. */
const poczZr = l => { if (l.zi === undefined) { const m = /\s\((?:[^()„]{0,60}„|film |wykład|materiały |mój zapis)[^]*$/.exec(l.x); l.zi = m ? normS(l.x.slice(0, m.index)).length : 1e9; } return l.zi; };
const pien = w => { const x = w.replace(/n(osc|osci|oscia)$/, 'n').replace(/(ami|ach|ego|emu|owi|ych|ymi|iem|iej|anie|enie|ania|enia)$/, m => w.length - m.length > 3 ? '' : m); return x !== w ? x : w.length >= 7 ? w.slice(0, -2) : w.length >= 5 ? w.slice(0, -1) : w; };
const BLISKIE = ['smut przygneb depres zalam', 'zalob zmarl smierc utrat', 'zmartwien martwi zamart niepokoj lek obaw', 'strach bac boi lek obaw', 'gniew zlosc zlosci zdenerw', 'klotni konflikt spor nieporozum', 'radosc rados szczesc', 'pokor skromn', 'pych dum wynios', 'wybacz przebacz', 'cierpliw wielkodus', 'pieniadz pienied material bogact finans ekonomicz ubost', 'wojn przemoc zbrojn', 'sluzb glosze kazan', 'lusterk lustr zwierciad', 'dzieck dzieci corka corki syn', 'maz mezow mezem zona zony zone malzen', 'mlodz nastolat', 'znieche zalam poddac', 'zmecz wyczerp', 'samotn opuszcz', 'plotk obmaw oczern', 'chorob chory chora bol zdrow', 'modlitw modli blaga', 'studiow studium', 'przyjaz przyjaci', 'wdziecz dzieku', 'watpli niepewn', 'kuszen pokus', 'nadziej raj', 'uczciw prawdomow', 'klamst klam oszust', 'zazdros zawis', 'szatan diab demon', 'zmartwych wskrzes'].map(x => x.split(' '));
function odleglosc(a, b, max) { let p = [...Array(b.length + 1).keys()], pp = null; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (pp && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], pp[j - 2] + 1); } if (Math.min(...c) > max) return 9; pp = p; p = c; } return p[b.length]; }
const SZKICOWE = new Set('szkic przemowienie wyklad minut minuty wstep zakonczenie omow omowic odczytaj odczytac przeczytaj uwydatnij podkresl wykaz pokaz zobacz punkt akapit studium ilustracja'.split(' '));
/* Słowa z tytułów, które same nie są hasłem. Liczą się tylko w dłuższym wyrażeniu, na przykład „słowo prorocze”. */
const NIEHASLA = new Set('boga bogu bogiem boze bozy bozego bozej boza jezus jezusa jezusem jezusowi szkic czlowiek ludzi ludzie ludziom ludzmi osoba osoby osobe osob kazdy kazdej kazde czas czasu czasy czasow swiat swiata swiecie zycie zycia zyciu ziemia ziemi ziemie czesc czesci czescia wyklad wyklady wykladu publiczne publiczny ilustracje ilustracji przyklad przyklady przykladu czym inny innymi swoim swojej wyjasnij wyjasnic pomoze pomoz pomoc pomaga pomagac zachec zachecic maja czesto naprawde wobec trzy trzymaj trzymac wykorzystac cechy cecha uczyc uczy wplyw praktyczne biblijnych biblijne biblijna biblijny dobre dobry dobra dobrze nowy nowe nowa rzecz rzeczy sprawa sprawy dzien dnia dzis dzisiaj wazne wazny wielki wielka maly male prawdziwy prawdziwa prawdziwe zachowac zachowaj szukac okazuj okazywac temat tematy slowo slowa slow droga pierwszy pierwsze drugi ostatni mowi mowic mowa robi mysl mysli stary nasz twoj twoje twoja jestes jaka zostac miec dawac daje brac byc zyc szkicu rozne roznych musza musi wiecej niz nam nas sluchaczy sluchacze roku lata materialow materialy wiemy wiedziec dalej istnieje istniec patrzec dzialania dzialac trudne trudnych kierowac kieruja pomoca przykladem potrzeby potrzebuje okazywanie nawzajem uwaga uwage mowcy mowca stanie stan dzieki wielu wiele ludu podzialu wersetow werset wersety oznacza bardziej przynosi mogli zgodnie bez obecnie chodzi regularnie bysmy chociaz mimo wymagania porzadny korzysci korzysc cieszyc minut minuty dbac podstawa wynik skutek sytuacja powod powody kwestia strona strony chwila celu cel wszelkie roznego rodzaju pytanie pytania odpowiedz omowienie zastosuj zastosowanie ciebie tobie wzgledem powinno powinna niektorzy samym samego miedzy nalezy wszystkie zostanie wydarzy dotyczace wiekszosc punkty cele wydarzenia chodzic poznac'.split(' ').map(pien));
const tylkoTlo = w => w.length < 3 || /^\d/.test(w) || /^(ich|nam|nas|was|rok|pan|raz|dwa|sam|ani|tez|lub|gdy|moc|ile|oni|ona|ono|min|nim|nia|nich|niej|niego|zna|tam|tylu|ilu|kto|coz|skad|dokad|bede|bedac|mozna)$/.test(w) || /(aln|arn|ecn|odn|zn|eln|own|atn|etn|yln|ebn|ewn|oln)ie$/.test(w) || NIEHASLA.has(pien(w)) || ZBEDNE.has(w) || POSPOLITE.has(w) || SZKICOWE.has(w);
/* Rodzaj myśli do podpisu w propozycjach. */
const rodzajM = l => l.sek === 'Poczucie humoru' ? 'Humor' : l.sek === 'Przysłowia i powiedzenia' ? 'Przysłowie' : l.sek === 'Historie obrazowe' ? 'Historia' : l.sek === 'Doświadczenia' ? 'Doświadczenie' : l.sek === 'Przykłady' || /\b(jest jak|to jak|podobnie jak|niczym|wyobraz sobie|jak gdyby)\b/.test(l.n) ? 'Przykład' : l.sek === 'Perły' ? 'Perełka' : l.sek === 'Co mówi Biblia' ? 'Werset' : 'Myśl';
/* Życiowe tematy, o których często są komentarze: nazwa # po czym je poznać (bez polskich znaków) # temat najbliższy z tych, które już są.
   Służą tylko do podpowiedzi. Nazwę można zmienić przed dodaniem. */
const ZYCIOWE = String.raw`
Dotrzymywanie słowa # dotrzym\w* (dan\w+ )?(slow|obietn|umow|przysieg)|niedotrzym|obiec(alem|ales|alismy|amy|ujemy|uje)\b|tak (to|znaczy|bedzie znaczyc) tak|nie (to|znaczy) nie\b|przysieg|zlaman\w* obietn|danego slowa|na slowie # Prawdomówność i kłamstwo
Patrzenie na błędy innych # (bled\w*|wad\w*|potkniec\w*|niedoskonalosc\w*) (swoje|swoich|innych|brat\w*|drugi\w*)|(cudz\w*|innych) (bled\w*|wad\w*)|ocenia\w* (innych|inaczej)|slomk|belk[aeiu]\b|patrz\w* na (innych|brac) # Krytykowanie i osądzanie
Skupienie na tym, co ważne # wazniejsz|pierwszym miejscu|na pierwszym planie|priorytet|co (jest )?najwazniejsze|najpierw krolestwo # Skupienie na tym, co ważne
Zmiana planów # zmian\w* plan|(zmienic|zrewidowac|zmieniac) plan|plany sie|elastyczn # Rozsądek i równowaga
Punktualność # punktualn|spoznia|spoznien|na czas\b # Szacunek
Pierwsze wrażenie i pozory # pozor|pierwsze wrazenie|z wygladu|po wygladzie # Bezstronność
Przyznanie się do błędu # przyzna\w* sie do (bled|win)|nie mialem racji|przyznac racje # Pokora i skromność
Przepraszanie # przepros|przepraszam|przeprosin # Pokora i skromność
Proszenie o pomoc # (prosic|poprosic|prosze|poprosil\w*) o pomoc|przyjmowa\w* pomoc|przyjac pomoc # Pokora i skromność
Umiejętność odmawiania # odmawia\w*|odmowic|powiedziec nie\b|asertywn # Rozsądek i równowaga
Czas z telefonem # telefon\w* (zabier|w rece|przy)|scrol|media\w* spolecznosc|przed ekran|smartfon|serial # Rozrywka i internet
Odpoczynek # odpocz|wypoczyn|relaks|urlop # Przemęczenie i nadmiar zadań
Milczenie w dobrym momencie # milcz|przemilcz|ugryzc sie w jezyk|nic nie mowic|zachowac dla siebie # Mowa i siła słów
Ton głosu # ton\w* glosu|jak to mowimy|podniesiony glos|krzycz # Mowa i siła słów
Zachowanie tajemnicy # tajemnic|dyskrecj|poufn|powiedzial\w* w zaufaniu # Mowa i siła słów
Małe rzeczy # mal\w* (rzecz|gest|spraw)|drobiazg|drobn\w* (rzecz|gest|spraw) # Życzliwość i empatia
Pamiętanie o ludziach # pamieta\w* o (brac|innych|ludzi|kims)|zadzwon\w* do|odezw # Życzliwość i empatia
Obojętność # obojetn|nie obchodzi|wszystko mi jedno|letni\b # Gorliwość
Rutyna # rutyn|z przyzwyczajenia|mechaniczn|na autopilocie # Gorliwość
Dobre nawyki # nawyk|zwyczaj\w* duchow|codziennie rano|regularn # Cele i rozwój duchowy
Drugie szanse # drug\w* szans|jeszcze jedn\w* szans|zaczac od nowa|zaczac na nowo # Przebaczanie
Nadmierne oczekiwania wobec innych # (wymaga|oczekuj)\w* (za duzo|zbyt wiele|od innych)|zbyt wymagajac|perfekcj # Rozsądek i równowaga
Rozczarowanie ludźmi # rozczarow\w* (sie )?(innymi|ludzmi|brac)|zawiodl\w* (mnie|nas)|zawiedli # Rozczarowanie i zawiedzione oczekiwania
Wytrwanie przy przyjacielu # (zostal\w*|trwa\w*|stal\w*) (przy|do konca)|opuscil\w* (przyjaciel|go)|zostawil\w* przyjaciel|przyjaciel na dobre # Lojalność i wierność
Zmiana zdania o kimś # zmien\w* zdanie|uprzedz|zaszufladk|przyklei\w* etykiet # Bezstronność
Docenianie zwyczajnych dni # zwyczajn\w* dzien|codziennosc|zwykl\w* dni # Radość i wdzięczność
Ciche podziwianie i zachwyt # zachwyt|zachwyc|podziwia # Stwórca i stworzenie
Czekanie # czeka\w* (na|az)|poczeka|kolejk|niecierpliw # Cierpliwość i czekanie
Dawanie z siebie wszystkiego # daje\w* z siebie|na pol gwizdka|z calej duszy|z calego serca|ze wszystkich sil # Gorliwość`.trim().split('\n').map(l => { const [nazwa, r, blisko] = l.split(' # '); return {nazwa, blisko, rx: new RegExp('\\b(?:' + r + ')', 'g')}; });
const DAWNE = 2020;  // notatki sprzed tego roku trafiają niżej, do przejrzenia
const ileSlow = t => (t.match(/[\p{L}\p{N}]+/gu) || []).length;
const rdzenie = t => new Set(slowa(t).filter(w => w.length >= 4 && !POSPOLITE.has(w)).map(w => rdzen(w).slice(0, 6)));

/* Tematy delikatne albo łatwe do pomylenia program podpowiada tylko wtedy, gdy w myśli jest o tym słowo. */
/* Postać z Biblii wymieniona z imienia to mocna wskazówka. Imiona, które nosi też kto inny, liczą się tylko z czymś charakterystycznym obok. */
const rozdzialW = v => v.split(',').slice(0, 2).join();
const OGOLNY_T = /^(sedziowie i krolowie|apostolowie i pierwsi|zycie i przyklad jezusa|prorocy i sludzy|kobiety w biblii|biblia . slowo boze|sposoby gloszenia|cele i rozwoj|od adama do)/;
const POSTAC = [['Abigail', /^abigail/], ['Abraham i Sara', /^(abraham|sar[aeyo])/], ['Adam i Ewa', /^(adam|ew[aeyo]$)/, /eden|raj|ogrod|owoc|waz/], ['Anna, matka Samuela', /^(ann[aeyo]$|elkan)/, /elkan|samuel|penin|sylo|heli/], ['Daniel', /^daniel/, /babilon|\blwo?[aiyw]|nebukad|dariusz|jaskin|prorok|modli/], ['Dawid', /^dawid/, /krol|goliat|saul|batszeb|psalm|jonatan|pasterz/], ['Eliasz', /^eliasz/], ['Elizeusz', /^elizeusz/], ['Estera i Mardocheusz', /^(ester|mardochej|mardocheusz)/], ['Ezdrasz', /^ezdrasz/], ['Ezechiasz', /^ezechiasz/], ['Ezechiel', /^ezechiel/], ['Gedeon', /^gedeon/], ['Izajasz', /^izajasz/], ['Jakub, syn Izaaka', /^jakub/, /ezaw|izaak|laban|rachel|\blei|\blea/], ['Jan Chrzciciel', /^(jan|chrzciciel)/, /chrzciciel/], ['Jeremiasz', /^jeremiasz/], ['Jonasz', /^jonasz/], ['Jonatan', /^jonatan/], ['Józef', /^jozef/, /potyfar|egip|faraon|brac|wiezien/], ['Jozjasz', /^jozjasz/], ['Jozue i Kaleb', /^(jozue|kaleb)/], ['Lot', /^lot(a|em|owi)?$/, /sodom|zon|abraham/], ['Marta i Maria', /^mart[aeyo]/, /mari[aieo]/], ['Mojżesz', /^mojzesz/], ['Nehemiasz', /^nehemiasz/], ['Noe', /^noe(go|mu|m)?$/], ['Paweł', /^pawe?l(a|em|owi)?$/], ['Piotr', /^piotr/, /jezus|apostol|zapar|kornel|jan/], ['Rut i Noemi', /^(rut$|noemi)/], ['Salomon', /^salomon/], ['Samson', /^samson/], ['Samuel', /^samuel/], ['Król Saul', /^saul/], ['Tymoteusz', /^tymoteusz/], ['Hiob', /^hiob/], ['Sędziowie i królowie', /^(achaz|achasz|jotam|uzzjasz|manasses|jehoszafat|rechoboam|jeroboam|asa$|asie$|debor|barak|jeft|achab|jehu$|joasz)/]];
/* Słowa, które mówią o temacie wprost, i takie, które tylko go udają („dziesięcioplemienne królestwo” to nie Królestwo Boże). */
const WSKAZ = [['Choroba i starszy wiek', /diagnoz|\b(za)?chorowal|\brak(a|iem|owi)\b|lekarz|chemioterap|szpital|operacj/, 1.3], ['Królestwo Boże i raj', /plemienn\w* krolestw|krolestw\w* (judzk|izraelsk|polnocn|poludniow|perskie|babilonsk)/, -2.5], ['Rodzina i wychowanie dzieci', /^(?=.*dziecinstw)(?!.*\b(dziec(i|ko|ka|ku|mi|iom)\b|rodzic|wychow|syn|cork))/, -2.5], ['Odstępstwo i zwodzenie', /^(?=.*(krol|achaz|achasz|manasses))(?!.*odstepc)/, -1.5]];
const TYLKO_GDY = {
  'n-zona': /[^z] zona\b|mezowi|mezem|\bmeza\b|dobr\w+ zon|dzieln\w+ zon|zony (powin|wobec|okaz)/,
  'n-wykorzystanie': /wykorzyst\w* (seks|dzie|mal|nielet)|gwalt|molest|pedofil|seksualn/, 'w-pornografia': /porno|nieczyst|masturb|erotyc|nagosc|nagie|brudn/, 'n-masturbacja': /masturb|nieczyst/, 'n-homoseksualizm': /homoseks|lesb|gej|tej samej plci|jednoplci/,
  'n-aborcja': /aborc|ciaz|nienarodz|poron|w lonie/, 'n-morderstwo': /mord|zabi|zaboj|krwi/, 'n-dlugi': / dlug(?!o|i czas|ie )|pozycz|kredyt| raty | na raty|wierzyciel| umow(a|e|y|ie|om)? (?!sie)|splac/, 'n-niemoralnosc': /niemoral|cudzo|rozpust|zdrad|wspolzy|seks|jozef|potyfar/, 'n-hazard': /hazard|loteri|zaklady|obstawi|kasyn|gra na pieni/,
  'n-spirytyzm': /spiryt|okult|magi|demon|wroz|horoskop|czar|astrolog|duchami/, 'n-bluznierstwo': /bluzn|niewybacz|przeciw duchowi/, 'n-kradziez': /krad|zlodz|okra|achan/, 'n-narkotyki': /narkot|marihuan|heroin|kokain|odurz|uzywk/, 'n-palenie': /palen|pali|tyton|papieros|nikotyn/, 'n-alkohol': /alkohol|pijan|upij|upil| wino| wina |wodk|piwo|piwa|kielisz|trzezw|drink|napoj/, 'n-flirt': /flirt|sekst|niemoral|zalotn|wiadomosc|podryw/
};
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
  waga(r) { if (!this._mi && this._strI) return Math.log(1 + r.length) * (this._strI.idf.get(trzon(r)) || 4); const I = this.indeksMysli(); return Math.log(1 + I.ile / (1 + (I.p.get(r)?.length || 0))); },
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
  /* Dzieli notatkę na całe myśli. Linijki o tym samym łączy: pytanie zostaje z odpowiedzią, werset i nagłówek z tym, co po nich, a krótki dopisek z poprzednim zdaniem.
     Rozdziela tam, gdzie zmienia się treść, zaczyna się nowy werset albo jest pusta linijka. */
  mysliOsobne(tresc) {
    const U = [], jeden = (tresc || '').split(/[\r\n\u2028]+/).filter(l => ileSlow(l) > 2).length === 1; let pusta = false;
    for (const l0 of (tresc || '').split(/\r\n|\r|\n|\u2028/)) {
      const l = l0.replace(/^\s*[-=]?>\s*/, '').replace(/^[\s•☐☑*_=~–—→▪◦-]+:?\s*/, '').replace(/[\s_=~–—-]{3,}$/, '').replace(/\s+/g, ' ').trim(); if (!l) { pusta = true; continue; }
      const nowa = pusta || /[–—_=-]{3,}/.test(l0) || /^\s*\d{1,2}[.)]\s/.test(l0), pk = PUNKT_M.test(l0); pusta = false;
      const kr = ileSlow(l) <= PODZIAL.aMax; for (const [i, t] of this.dzielAkapit(l, jeden).entries()) U.push({t, p: i ? 0 : nowa ? 1 : 0, c: i ? 1 : 0, tw: i > 0 && kr || i > 0 && PRZEJSCIE.test(normS(t)), pk: pk && !i, nz: !/[.!?…:;,)”"]$/.test(l)});
    }
    if (U.length < 2) return U.map(u => u.t);
    // Lista punktów: po zdaniu z dwukropkiem lub pytaniem należy do niego, a bez takiego wstępu każdy punkt jest osobną myślą. To samo z linijkami bez kropek na końcu.
    for (let i = 0; i < U.length; i++) { const k = U[i].pk ? 'pk' : U[i].nz && !U[i].c ? 'nz' : ''; if (!k) continue; let j = i; while (j + 1 < U.length && U[j + 1][k] && !U[j + 1].c) j++; const prz = U[i - 1], wst = k === 'nz' ? null : prz && /[:?]["”)]*$/.test(prz.t) ? prz : null; if (j > i) for (let x = i; x <= j; x++) { if (wst) U[x].pod = 1; else { U[x].li = 1; if (x > i) U[x].od = 1; } } i = j; }
    const idf = this.indeksStron().idf;
    const goly = t => t.replace(WERSET, ' ').replace(/[^\p{L}]+/gu, ' ').trim(), W = U.map(u => { const s = goly(u.t), n = ileSlow(u.t), v = new Map(); for (const [r, w] of slowaT(u.t)) v.set(r, w * (idf.get(r) || 3)); const w = u.t.search(WERSET); WERSET.lastIndex = 0;
      return {t: u.t, od: u.od, li: u.li, pod: u.pod, sl: this._wek ? slowaPL(u.t) : [], n, p: u.p, c: u.c, tw: u.tw, v, wer: ileSlow(s) < (u.li ? 2 : 3) && /\d/.test(u.t), odW: w >= 0 && w < 4, lacz: LACZY.test(normS(u.t)), nag: !u.li && n < 9 && !/[.!?…,;)”"]$/.test(u.t) && !/\d:\d/.test(u.t), kon: u.t, zd: (u.t.match(/\p{L}{3,}[.!?…]+["”)]*(?=\s+[\p{Lu}„"]|$)/gu) || []).length, m: 1}; });
    const cos = (A, B) => { let s = 0, a = 0, c = 0; for (const x of A.values()) a += x * x; for (const [r, x] of B) { c += x * x; s += x * (A.get(r) || 0); } return s / (Math.sqrt(a * c) || 1); }, P = this._wek ? PODZIAL : {...PODZIAL, ...PODZIAL_BEZ};
    const ocen = (a, z) => { if (z.tw || PRZEJSCIE.test(normS(z.t))) return -9; if (z.pod && z.sam) return a.n + z.n > P.max * 1.5 ? -9 : 9; const n = a.n + z.n, m = Math.min(a.n, z.n); if (n > P.max && m > 7 || n > P.max * 1.5) return -9; const dwukr = /[:,–-]$/.test(a.kon);
      return P.cos * cos(a.v, z.v) + (this._wek ? P.zn * (this.bliskoZ(a, z) - P.sr) : 0) + (m < 8 ? P.k8 : m < 15 ? P.k15 : m < 25 ? P.k25 : 0) + (dwukr ? P.dwu : 0) + (/\?["”)]*$/.test(a.kon) ? P.pyt : 0) + (a.sam && a.nag ? P.nag : 0) + (z.lacz ? P.lacz : 0) - (z.od && z.sam && !z.lacz && !/[:,]$/.test(a.kon) ? P.lista : 0) + (z.c ? -P.ciag : 0) - (z.p ? P.pusta : 0) - (z.c ? 0 : ((a.zd > 1) + (z.zd > 1)) * P.wiele + ((a.sam && a.n > 15) + (z.sam && z.n > 15)) * P.dlug) - (z.odW && !(a.sam && a.nag) ? P.odW : 0) - (z.nag && z.sam && !dwukr ? P.przedN : 0) - Math.max(0, n - P.duzo) * P.nad; };
    const zlacz = i => { const a = W[i], z = W[i + 1], v = new Map(a.v); for (const [r, x] of z.v) v.set(r, Math.max(x, v.get(r) || 0)); W[i] = {...a, zn: null, sl: [...a.sl, ...z.sl], t: a.t + (/[.!?:;,…–-]["”)]*$/.test(a.kon) ? ' ' : a.sam && (a.nag || a.wer) ? ': ' : '. ') + z.t, n: a.n + z.n, v, sam: false, wer: a.wer && z.wer, kon: z.kon, zd: a.zd > 1 || z.zd > 1 ? 2 : 1}; W.splice(i + 1, 1); };
    // Sam adres wersetu idzie do myśli, która po nim następuje, a po pytaniu i na końcu notatki do poprzedniej.
    for (const w of W) w.sam = true; for (let i = W.length - 1; i >= 0; i--) if (W[i].wer && W.length > 1) { const wst = i > 0 && (i === W.length - 1 || W[i].li && W[i - 1].li || /[?:]$/.test(W[i - 1].kon) || W[i + 1].p && !W[i].p || W[i + 1].odW); zlacz(wst ? i - 1 : i); if (wst) i--; }
    const O = W.slice(1).map((z, i) => ocen(W[i], z));
    while (O.length) {
      let i = 0; for (let j = 1; j < O.length; j++) if (O[j] > O[i]) i = j; if (O[i] < P.prog) break; zlacz(i); O.splice(i, 1);
      if (i > 0) O[i - 1] = ocen(W[i - 1], W[i]); if (i < O.length) O[i] = ocen(W[i], W[i + 1]);
    }
    return W.map(w => w.t);
  },
  /* Myśl idzie do tematu razem z kontekstem. Sąsiednie kawałki mówiące o tym samym, a także krótkie i niejasne, łączą się,
     więc notatka dzieli się dopiero wtedy, gdy naprawdę mówi o różnych sprawach. */
  zKontekstem(L, kon, calosc) {
    const oc = t => { const T = this.tematyMysli(t, kon, this.zWersetow(wersetyW(t).slice(0, 3))), x = T[0], sl = this._wek ? slowaPL(t) : []; return {t, n: ileSlow(t), g: x?.g, p: x ? x.p ?? (x.s >= 5 ? .8 : 0) : 0, sl}; };
    const zl = (a, b) => a + (/[.!?:;,…–-]["”)]*$/.test(a) ? ' ' : '. ') + b, sam = u => u.n >= 80 || u.n >= 25 && u.p >= .6;
    if (L.length > 1 && L.reduce((s, t) => s + ileSlow(t), 0) <= 120) return [L.reduce(zl)];
    // Akapit zapisany przez użytkownika jest całością. W środku tnie się go tylko między dwoma dużymi kawałkami o wyraźnie różnych tematach albo gdy pada „potem było o…”.
    let poz = 0; const U = L.map((t, k) => { const i = calosc.indexOf(t.slice(0, 25), poz), u = oc(t); u.sr = k > 0 && i > 0 && !calosc.slice(poz, i).includes('\n') && !PRZEJSCIE.test(normS(t).trim()); if (i >= 0) poz = i + 1; return u; });
    while (U.length > 1) {
      let naj = null; for (let i = 0; i + 1 < U.length; i++) { const a = U[i], b = U[i + 1], ten = a.g === b.g, m = Math.min(a.n, b.n), pyt = a.n < 60 && /[?:]\s*$/.test(a.t); if (!ten && !pyt && (b.sr ? m >= 60 && a.p >= .5 && b.p >= .5 : sam(a) && sam(b) || m >= 25 && this._wek && this.bliskoZ(a, b) < .5) || a.n + b.n > 350 && m >= 40) continue; const w = (ten ? 1 : 0) + (pyt ? 1 : 0) + (this._wek ? this.bliskoZ(a, b) : 0) - m / 60 + (b.sr ? 1 : 0); if (!naj || w > naj[0]) naj = [w, i]; }
      if (!naj) break; const i = naj[1], sr = U[i].sr; U.splice(i, 2, {...oc(zl(U[i].t, U[i + 1].t)), sr});
    }
    return U.map(u => u.t);
  },
  /* Znaczenia słów: dla każdego trzonu 64 liczby wyuczone na publikacjach. Słowa z tych samych tematów mają podobne liczby, więc program widzi,
     że „spóźnić się” i „punktualność” mówią o tym samym. Plik jest częścią programu i czyta się go dopiero przy pierwszej potrzebie. */
  wczytajZnaczenia(b) {
    b = b instanceof Uint8Array ? b : new Uint8Array(b); const d = new DataView(b.buffer, b.byteOffset); if (String.fromCharCode(...b.subarray(0, 4)) !== 'NZN1') return false;
    const ile = d.getUint32(4, true), dim = d.getUint32(8, true), dl = d.getUint32(12, true), sl = new TextDecoder().decode(b.subarray(16, 16 + dl)).split('\n'), w = b.subarray(16 + dl, 16 + dl + ile), p = 16 + dl + ile;
    const bz = new Map(); sl.forEach((x, i) => { const y = normS(x); if (!bz.has(y)) bz.set(y, i); }); this._szI = this._szC = null; this._wek = {i: new Map(sl.map((x, i) => [x, i])), bz, sl, dim, w, v: new Int8Array(b.buffer, b.byteOffset + p, ile * dim)}; return true;
  },
  /* Znaczenie kawałka tekstu z trzonów jego słów. */
  wekZ(slowa) { slowa = new Set(slowa); const {i: I, dim, w, v} = this._wek, x = new Float32Array(dim); let ile = 0, q = 0; for (const r of slowa) { const i = I.get(r); if (i === undefined) continue; ile++; const k = w[i], o = i * dim; for (let d = 0; d < dim; d++) x[d] += k * v[o + d]; } for (let d = 0; d < dim; d++) q += x[d] * x[d]; return {x, ile, q: Math.sqrt(q) || 1}; },
  /* Jak bliskie są dwa kawałki (0–1). Gdy któryś ma za mało znanych słów, odpowiedź jest obojętna. */
  bliskoZ(a, z) { const A = a.zn ||= this.wekZ(a.sl), B = z.zn ||= this.wekZ(z.sl); if (A.ile < 2 || B.ile < 2) return PODZIAL.sr; let s = 0; for (let d = 0; d < A.x.length; d++) s += A.x[d] * B.x[d]; return s / A.q / B.q; },
  /* Zdania akapitu. Skróty i adresy wersetów nie kończą zdania. */
  zdaniaZ(t, recznie) {
    return (t.match(/[^.!?…]+(?:[.!?…]+(?=\s+[\p{Lu}„"0-9]|$)|[.!?…]+|$)["”)]*\s*/gu) || [t]).reduce((a, z) => { const p = a.at(-1); if (p !== undefined && (!recznie && (ileSlow(p) < 4 || OTWARTY.test(p) && ileSlow(p) < 85) || /(?:^|[\s(])(?:[123] )?(?:Rodz|Powt|Joz|Sędz|Neh|Ps|Prz|Przyp|Kazn|Izaj|Jer|Ezech|Dan|Oz|Mich|Zach|Mal|Mat|Mar|Łuk|Dz|Rzym|Kor|Gal|Efez|Filip|Kol|Tes|Tym|Tyt|Hebr|Jak|Piotra|Obj|Sam|Kron|Król|Pr|Mojż|Wyj|Kapł|Liczb|ss?|ak|str|rozdz|art)\.\s*$/u.test(p) || !/[.!?…]["”)]*\s*$/.test(p) || /\b(np|tj|tzn|itd|por|zob|ks|w|r|\p{L}{2,5}|\d+)\.\s*$/iu.test(p) && !/^\p{Lu}/u.test(z) || /^\d/.test(z))) a[a.length - 1] = p + z; else a.push(z); return a; }, []);
  },
  /* Dłuższy akapit dzieli tylko tam, gdzie zdania przed i po najmniej mówią o tym samym. Krótki zostaje w całości, bo wyrwane zdanie nic nie znaczy. */
  dzielAkapit(t, sam) {
    { const Z = this.zdaniaZ(t), C = [0]; for (let i = 1; i < Z.length; i++) if (PRZEJSCIE.test(normS(Z[i]).trim())) C.push(i); if (C.length > 1) return C.flatMap((x, k) => this.dzielAkapit(Z.slice(x, C[k + 1]).join('').trim(), false)); }
    const P = this._wek ? PODZIAL : {...PODZIAL, ...PODZIAL_BEZ}; if (ileSlow(t) <= P.aMax) return sam && this._wek ? this.dzielKrotki(t) : [t];
    const Z = this.zdaniaZ(t);
    const idf = this.indeksStron().idf, V = Z.map(z => slowaT(z)), SL = this._wek ? Z.map(z => slowaPL(z)) : [], D = Z.map(ileSlow), wek = (a, b) => { const M = new Map(); for (let i = a; i < b; i++) for (const [r, w] of V[i]) M.set(r, (M.get(r) || 0) + w * (idf.get(r) || 3)); return M; }, cos = (A, B) => { let s = 0, a = 0, b = 0; for (const [r, x] of A) { a += x * x; s += x * (B.get(r) || 0); } for (const x of B.values()) b += x * x; return s / (Math.sqrt(a * b) || 1); };
    const W = [];
    const tnij = (a, b) => {
      let suma = 0; for (let i = a; i < b; i++) suma += D[i]; if (suma <= P.aMax) return W.push(Z.slice(a, b).join('').trim()); let l = 0, naj = null;
      for (let i = a + 1; i < b; i++) { l += D[i - 1]; if (l < P.aMin || suma - l < P.aMin) continue; const A = wek(Math.max(a, i - P.aOkno), i), B = wek(i, Math.min(b, i + P.aOkno)), q = cos(A, B) + (this._wek ? P.aZn * this.bliskoZ({sl: SL.slice(Math.max(a, i - P.aOkno), i).flat()}, {sl: SL.slice(i, Math.min(b, i + P.aOkno)).flat()}) : 0) + (LACZY.test(normS(Z[i])) ? P.aLacz : 0) + (/\?["”)]*\s*$/.test(Z[i - 1]) ? P.aPyt : 0) + P.aRow * Math.abs(l / suma - .5) - (/^\s*[„"]?\d?\s?\p{L}+\.?\s\d+:\d/u.test(Z[i]) || /wers[ec]/i.test(Z[i]) ? P.aWer : 0); if (!naj || q < naj[0]) naj = [q, i]; }
      if (!naj) return W.push(Z.slice(a, b).join('').trim()); tnij(a, naj[1]); tnij(naj[1], b);
    }; tnij(0, Z.length); return W.join('').replace(/\s/g, '') === t.replace(/\s/g, '') ? W : [t];
  },
  /* Do jakich tematów pasuje kawałek tekstu, jako wektor długości 1. */
  odcisk(t) { const L = [...this.ocenyT(t)].filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 25), m = L.at(-1)?.[1] || 0, W = L.map(([g, s]) => [g, (s - m) ** 1.5]), q = Math.sqrt(W.reduce((a, x) => a + x[1] ** 2, 0)) || 1; return new Map(W.map(([g, s]) => [g, s / q])); },
  /* Krótki akapit z kilkoma różnymi myślami, zapisany jednym ciągiem. Tnie tylko tam, gdzie treść wyraźnie się zmienia, a nowe zdanie jest zrozumiałe samo. */
  dzielKrotki(t) {
    const P = PODZIAL, Z = this.zdaniaZ(t); if (Z.length < 2) return [t]; const D = Z.map(ileSlow), SL = Z.map(z => slowaPL(z)), T = Z.map(z => slowaT(z)), idf = this.indeksStron().idf, od = [0];
    for (let i = 1; i < Z.length; i++) {
      const a = od.at(-1), n = normS(Z[i]).trim(), l = D.slice(a, i).reduce((x, y) => x + y, 0), r = D.slice(i).reduce((x, y) => x + y, 0); const maly = l < P.kMin || r < P.kMin; if (l < P.kMin2 || r < P.kMin2 || LACZY.test(n) || ZALEZNE.test(n) || /[?:]["”)]*\s*$/.test(Z[i - 1])) continue;
      const A = {sl: SL.slice(a, i).flat()}, B = {sl: SL.slice(i, i + 2).flat()}, x = this.bliskoZ(A, B), wA = this.wekZ(A.sl), wB = this.wekZ(B.sl); if (wA.ile < (maly ? 2 : 3) || wB.ile < (maly ? 2 : 3)) continue;
      let w = 0; for (const [s] of T[i]) for (let j = a; j < i; j++) if (T[j].has(s)) { w += idf.get(s) || 3; break; } if (x + P.kSl * w > P.kProg) continue; const oA = this.odcisk(Z.slice(a, i).join(' ')), oB = this.odcisk(Z.slice(i, i + 2).join(' ')); let c = 0; for (const [g, y] of oA) c += y * (oB.get(g) || 0); if (x + P.kSl * w + P.kT * c < (maly ? P.kPr3 : P.kPr2)) od.push(i);
    }
    const W = od.map((x, k) => Z.slice(x, od[k + 1]).join('').trim()); return W.join('').replace(/\s/g, '') === t.replace(/\s/g, '') ? W : [t];
  },
  /* Wszystkie myśli ze stron tematów z tematem i podtytułem, pod którym leżą. Słowa o tym samym znaczeniu liczą się jak jedno (slowaT). */
  indeksStron() { for (const g = this.liczStrony(); ;) { const x = g.next(); if (x.done) return x.value; } },
  /* To samo po kawałku, żeby przy pierwszym rozdzielaniu ekran telefonu nie zamierał. */
  async indeksStronW(ile = 40) {
    const g = this.liczStrony(), K = typeof MessageChannel === 'undefined' ? null : new MessageChannel(), oddech = () => new Promise(r => { if (!K) return setTimeout(r); K.port1.onmessage = r; K.port2.postMessage(0); });
    try { for (;;) { const k = performance.now() + ile; while (performance.now() < k) if (g.next().done) return; await oddech(); } } finally { K?.port1.close(); }
  },
  *liczStrony() {
    const C = this._str ||= new Map(), W = this.spisSlow().W; if (this._strI?.W === W) return this._strI; const zrodla = /\s*\([^()]*[„”][^()]*\)\s*$/, D = [], df = new Map(); let nr = 0;
    for (const l of W) { if (++nr % 60 === 0) yield; if (FILMOWY(l.g) || l.g === 'w-ulubione') continue; const k = l.pod + '|' + l.x; let m = C.get(k); if (!m) C.set(k, m = {t: l.x, T: [...slowaT(l.x.replace(zrodla, '') + ' ' + l.pod)]}); D.push({g: l.g, pk: l.sek + '|' + l.pod, T: m.T, t: m.t}); for (const [r] of m.T) df.set(r, (df.get(r) || 0) + 1); }
    const n = D.length || 1, idf = new Map([...df].map(([r, x]) => [r, Math.log(1 + n / (x + 1))])), G = new Map(), inv = new Map(), dod = (M, k, d) => { let c = M.get(k); if (!c) M.set(k, c = {n: 0, t: new Map(), P: new Map()}); c.n++; for (const [r, w] of d.T) c.t.set(r, (c.t.get(r) || 0) + w); return c; };
    for (const d of D) { if (++nr % 100 === 0) yield; const c = dod(G, d.g, d); if (!d.pk.endsWith('|')) dod(c.P, d.pk, d); let q = 0; for (const [r, w] of d.T) { q += (w * idf.get(r)) ** 2; const y = inv.get(r); if (y) y.push([d, w]); else inv.set(r, [[d, w]]); } d.d = Math.sqrt(q) || 1; }
    const wagi = c => { c.v = new Map(); let q = 0; for (const [r, x] of c.t) { const w = Math.log(1 + 1.5 * x / Math.sqrt(c.n)) * idf.get(r); c.v.set(r, w); q += w * w; } c.d = Math.sqrt(q) || 1; }; for (const [g, c] of G) { yield; wagi(c); for (const y of c.P.values()) wagi(y); c.naz = new Set(slowaT(this._gal.get(g)?.nazwa || '').keys()); }
    return this._strI = {W, n, df, idf, G, inv, D};
  },
  /* Myśl ze stron tematów, która mówi to samo. Najpierw wybiera podobne po znaczeniu słów, a dokładnie porównuje tylko te kilkadziesiąt. */
  powtorka(t, bez = []) {
    const I = this.indeksStron(), A = [...slowaT(t)].filter(x => I.idf.has(x[0])), nt = normS(t), r = rdzenie(t), P = new Map(); if (!A.length) return null;
    for (const [q, w] of A) { const z = w * I.idf.get(q); for (const [m, k] of I.inv.get(q)) P.set(m, (P.get(m) || 0) + z * k); }
    const wg = new Map(), waga = q => { let x = wg.get(q); if (x === undefined) wg.set(q, x = Math.log(1 + q.length) * (I.idf.get(trzon(q)) || 4)); return x; };
    let naj = .75, z = null; for (const [m] of [...P].sort((a, b) => b[1] - a[1]).slice(0, 60)) { if (bez.includes(m.g)) continue; const s = normS(m.t); let x = 0; if (s === nt || nt.length > 25 && s.startsWith(nt)) x = 2; else if (r.size >= 3) { const b = rdzenie(m.t); let w = 0, d = 0, k = 0; for (const q of r) { const y = waga(q); d += y; if (b.has(q)) { w += y; k++; } } x = k < Math.min(4, r.size) ? 0 : w / d; } if (x >= naj) { naj = x; z = m; if (x === 2) break; } }
    return z;
  },
  /* Jak bardzo myśl pasuje do każdego tematu: najbliższe myśli, które już tam leżą, słowa typowe dla tematu, jego nazwa i wersety.
     Wagi są dobrane na notatkach, którym użytkownik sam dał etykietę. Poniżej PEWNE to już tylko zgadywanie. */
  ocenyT(t, wer) {
    const I = this.indeksStron(), A = [...slowaT(t)].filter(x => I.idf.has(x[0])), O = new Map(); if (!A.length) return O; let d = 0; for (const [r, w] of A) d += (w * I.idf.get(r)) ** 2; d = Math.sqrt(d) || 1;
    const B = new Map(), N = new Map(), H = new Set(this.punkty({ne: '', nt: '', nc: normS(t), k: null}).map(x => x.g)), malo = Math.min(1, .55 + A.length * .09);
    for (const [r, w] of A) { const z = w * I.idf.get(r) ** 2; for (const [m, k] of I.inv.get(r)) B.set(m, (B.get(m) || 0) + z * k); } for (const [m, x] of B) { const c = x / d / m.d; if (c < .1) continue; const L = N.get(m.g); if (L) L.push(c); else N.set(m.g, [c]); }
    for (const [g, c] of I.G) {
      if (!this._gal.has(g)) continue; let nb = 0, nz = 0, ile = 0; for (const [r, w] of A) { const q = I.df.get(r) / I.n; nb += w * Math.max(-.7, Math.log(((c.t.get(r) || 0) + 25 * q) / (c.n + 25) / q)); if (c.naz.has(r)) { nz += w * I.idf.get(r); ile++; } }
      const s = 1.15 * nb / A.length + 2.75 * nz / d - .6 * ile / (c.naz.size || 1) + 6.1 * (N.get(g) || []).sort((x, y) => y - x).slice(0, 5).reduce((s, x, i) => s + x / (i + 1), 0) + (H.has(g) ? .5 : 0); O.set(g, s * malo + (H.has(g) || ile ? .2 : .1) * Math.log(c.n) + 1.2 * (wer?.get(g) || 0));
    }
    return O;
  },
  /* Program uczy się na stronach tematów, jakie słowa i wersety prowadzą do którego tematu (ucz.js, w tle). Do końca nauki, albo gdy się nie uda, działa samo porównywanie słów. */
  uczTematy() {
    return this._uczy ||= (async () => {
      if (typeof Worker === 'undefined') return false; await this.indeksStronW(10); const I = this._strI; this.drzewo(); this.indeksWersetow(); const ile = new Map(), bez = g => { const x = this._gal.get(g); return !x || x.pien === 'zyc' || ['potrzeby', 'sprawy'].includes(g) || DLA_STARSZYCH.test(normS(x.nazwa)) || normS(x.nazwa) === 'potrzeby zboru'; };
      for (const d of I.D) ile.set(d.g, (ile.get(d.g) || 0) + 1); const KL = [...ile].filter(([g, n]) => n > 4 && !bez(g)).map(x => x[0]); if (KL.length < 5) return false;
      const K = new Map(KL.map((g, i) => [g, i])), dw = new Map(), zW = d => this._wtC.get(d.t) || []; for (const d of I.D) for (const v of zW(d)) { dw.set(v, (dw.get(v) || 0) + 1); const r = rozdzialW(v); dw.set(r, (dw.get(r) || 0) + 1); }
      const ID = new Map(); for (const [r, n] of I.df) if (n > 1) ID.set(r, ID.size); for (const [v, n] of dw) if (n > 1) ID.set('@' + v, ID.size);
      const M = {ID, KL, K, idf: I.idf}, gdzie = [0], A = [], B = [], tem = []; let nr = 0; for (const d of I.D) { if (++nr % 1500 === 0) await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); }); const k = K.get(d.g); if (k === undefined) continue; const c = this.cechyM(M, d.T, zW(d)); if (c.length < 2) continue; for (const [i, w] of c) { A.push(i); B.push(w); } gdzie.push(A.length); tem.push(k); }
      const w = new Worker('ucz.js'), x = await new Promise(r => { w.onmessage = e => r(e.data); w.onerror = () => r(null); w.postMessage({gdzie: Uint32Array.from(gdzie), cechy: Uint32Array.from(A), wagi: Float32Array.from(B), tem: Uint16Array.from(tem), D: ID.size, C: KL.length, epoki: 4, tempo: .8}); }); w.terminate();
      if (!x) return false; this._wzor = {...M, W: x.W, b: x.b}; return true;
    })().catch(() => false);
  },
  cechyM(M, T, wer) {
    const L = []; for (const [r, w] of T) { const i = M.ID.get(r); if (i !== undefined) L.push([i, w * (M.idf.get(r) || 0)]); } for (const v of new Set(wer.flatMap(v => [v, rozdzialW(v)]))) { const i = M.ID.get('@' + v); if (i !== undefined) L.push([i, v.split(',').length > 2 ? 3 : 1.5]); }
    const q = Math.sqrt(L.reduce((s, x) => s + x[1] * x[1], 0)) || 1; for (const x of L) x[1] /= q; return L;
  },
  /* Co o myśli sądzi nauczony wzór: logarytm szansy dla każdego tematu. */
  szanse(t) {
    const M = this._wzor; if (!M) return null; const c = this.cechyM(M, slowaT(t), wersetyW(t).slice(0, 3).flatMap(x => x.W.slice(0, 3).map(w => [x.b, x.c, w].join()))); if (!c.length) return null;
    const C = M.KL.length, z = Float32Array.from(M.b); for (const [i, w] of c) for (let k = 0, o = i * C; k < C; k++) z[k] += w * M.W[o + k]; let m = -1e9, s = 0; for (const x of z) if (x > m) m = x; for (const x of z) s += Math.exp(x - m); const l = Math.log(s) + m; return g => { const k = M.K.get(g); return k === undefined ? null : z[k] - l; };
  },
  /* Do których tematów pasuje myśl. Reszta notatki (kon: oceny całości) trochę pomaga krótkim myślom, które same mówią niewiele.
     Po nauce kolejność ustalają razem: porównanie słów (s) i nauczony wzór, a p mówi, na ile to pewne. */
  tematyMysli(t, kon, wer) {
    this.drzewo(); const ok = kon ? this.doPodpowiedzi(t) : () => true, k = ileSlow(t) < 25 ? .25 : .12, O = this.ocenyT(t, wer); if (kon) for (const [g, x] of this.wskazowki(t)) O.set(g, (O.get(g) || 0) + x);
    const L = [...O].filter(x => ok(x[0])).map(([g, s]) => ({g, s: s + (kon ? k * Math.min(6, Math.max(0, kon.get(g) || 0)) : 0)})).sort((x, y) => y.s - x.s), z = kon && this.szanse(t); if (!z || !L.length) return L.slice(0, 10);
    const dno = (L[9] || L.at(-1)).s - .6; let naj = -30; for (const x of L) { x.l = z(x.g); if (x.l > naj && x.l !== null) naj = x.l; } let m = -1e9, s = 0; for (const [i, x] of L.entries()) { x.z = (i < 10 ? x.s : dno) + 1 * (x.l === null ? naj - 1.5 : x.l) + (kon.p ? .35 * Math.log((kon.p.get(x.g) || 0) + .03) : 0); if (x.z > m) m = x.z; } for (const x of L) s += x.p = Math.exp(x.z - m); for (const x of L) x.p /= s;
    L.sort((x, y) => y.z - x.z);
    // Gdy na czele jest temat ogólny, a zaraz za nim konkretny, lepszy jest konkretny.
    const og = x => OGOLNY_T.test(normS(this._gal.get(x.g)?.nazwa || '')), j = og(L[0]) ? L.findIndex((x, i) => i && i < 4 && !og(x) && x.p >= .4 * L[0].p) : 0; if (j > 0) { const [x] = L.splice(j, 1), p = x.p; x.p = L[0].p; L[0].p = p; L.unshift(x); } return L.slice(0, 10);
  },
  /* O czym jest cała notatka: oceny tematów, a po nauce też szanse (p). Myśl wyjęta z notatki należy zwykle do tego samego świata. */
  konT(n, CAL) { const M = new Map(CAL.map(x => [x.g, x.s])); if (this._wzor) M.p = new Map(this.tematyMysli(n.tytul + '. ' + this.bezWersetow(n.tresc), new Map(), this.zWersetow(wersetyW(n.tytul).slice(0, 2))).map(x => [x.g, x.p || 0])); return M; },
  /* Dodatek do oceny tematów za imiona postaci i słowa, które mówią wprost. Imię z nazwiskiem to ktoś współczesny, a nazwa księgi przy wersecie to nie osoba. */
  wskazowki(t) {
    const M = new Map(), id = z => this._poN?.get(z) || (this._poN = new Map([...this._gal.values()].map(g => [g.nazwa, g.id]))).get(z), b = t.replace(WERSET, ' 0:0 '), s = normS(b), I = [...b.matchAll(/\p{Lu}\p{Ll}+/gu)].filter(m => !/^\s\p{Lu}\p{Ll}/u.test(b.slice(m.index + m[0].length))).map(m => normS(m[0]));
    for (const [z, rx, ob] of POSTAC) { const ile = I.filter(x => rx.test(x)).length, g = ile && (!ob || ob.test(s.replace(/\s+/g, ' '))) && id(z); if (g) M.set(g, z === 'Sędziowie i królowie' ? this._wzor ? .2 : 1.2 : 1.8 + .6 * Math.min(3, ile - 1)); }
    for (const [z, rx, x] of WSKAZ) if (rx.test(s)) { const g = id(z); if (g) M.set(g, (M.get(g) || 0) + x); } return M;
  },
  /* Temat, do którego myśl trafia od razu: tylko jeden i tylko gdy jest naprawdę pewny. Resztę program podpowiada. */
  odRazu(T) { T = T.filter(x => !DLA_STARSZYCH.test(normS(this._gal.get(x.g)?.nazwa || ''))); if (T[0]?.p !== undefined) { return T.slice(0, 1).filter(x => x.s >= 2.5 && x.p >= .75).map(x => x.g); } if (!T.length || T[0].s < PEWNE - .3) return []; const r = T[1] ? T[0].s - T[1].s : 9; return T[1] && (T[0].s < 5 && r < .15 && T[1].s >= PEWNE || T[1].s >= 6.5 && r < 1.2) ? [T[0].g, T[1].g] : [T[0].g]; },
  /* Temat całej notatki, gdy wraca w większości jej myśli i wyraźnie wyprzedza inne. */
  temCalosci(L, CAL, KP) {
    if (L.length < 2) return ''; if (KP) { const M = new Map(); let q = 0; for (const [t, T] of L) { const w = Math.min(60, ileSlow(t)); q += w; for (const x of T) M.set(x.g, (M.get(x.g) || 0) + w * (x.p || 0)); }
      for (const [g, x] of M) M.set(g, .55 * x / q); for (const [g, p] of KP) M.set(g, (M.get(g) || 0) + .45 * p); const [a, b] = [...M].filter(x => !DLA_STARSZYCH.test(normS(this._gal.get(x[0])?.nazwa || ''))).sort((x, y) => y[1] - x[1]); return a && a[1] >= .42 && a[1] - (b?.[1] || 0) >= .15 ? a[0] : ''; }
    const M = new Map(); let suma = 0; for (const [t, T] of L) { const w = Math.min(60, ileSlow(t)); suma += w; T.slice(0, 3).forEach((x, i) => { if (x.s > 2.5) M.set(x.g, (M.get(x.g) || 0) + w * [1, .7, .4][i]); }); }
    // O całości decyduje jej własna ocena (tytuł, werset, słowa), a pojedyncze myśli mają ją tylko potwierdzić. Samo imię postaci nie wystarcza.
    const [c, d] = CAL, u = c ? (M.get(c.g) || 0) / suma : 0, inny = Math.max(0, ...[...M].filter(x => x[0] !== c?.g).map(x => x[1] / suma)); return c && c.s >= 3 && u >= .35 && (c.s - (d?.s || 0) >= 1 && u >= inny - .2 || u >= .5 && u - inny >= .12) ? c.g : '';
  },
  /* Treść wstawionego wersetu to nie osobna myśl. Gdy zdanie przed nią już ma ten adres, znika, a inaczej zostaje sam adres i łączy się z tym, co po nim. */
  bezWersetow(t) {
    const L = t.split('\n'), W = []; let prz = ''; for (const l of L) { const w = /\d:\d/.test(l) && wersetyW(l.trim())[0], r = w && w.i === 0 ? l.trim().slice(w.k).trim() : ''; if (r && (/^„[^]*”$/.test(r) || this._werL?.has(l.trim()))) { if (wersetyW(prz).some(x => x.b === w.b && x.c === w.c && x.W.some(v => w.W.includes(v)))) continue; W.push(l.trim().slice(0, w.k)); prz = ''; continue; } W.push(l); if (l.trim()) prz = l; } return W.join('\n');
  },
  /* Co ktoś zdjął z tematu, tego program nie dopisze tam drugi raz. */
  zdjete(g, t, gal, jak) { try { const M = JSON.parse(localStorage.getItem('zdjete') || '{}'), k = normS(t).replace(/[^a-z0-9]/g, '').slice(0, 50) + '|' + gal, L = new Set(M[g]); if (jak === undefined) return L.has(k); jak ? L.add(k) : L.delete(k); delete M[g]; if (L.size) M[g] = [...L]; localStorage.setItem('zdjete', JSON.stringify(Object.fromEntries(Object.entries(M).slice(-150)))); } catch {} return false; },
  /* Podpowiedzi warte pokazania: te, które są blisko najlepszej. Gdy nic nie pasuje wyraźnie, lista jest pusta. */
  podpowT(T, t = '') { if (T[0]?.p !== undefined) return T.filter((x, i) => x.s > 2 && x.p >= (i ? .06 : .04)).slice(0, 3).map(x => x.g); const min = PEWNE - Math.min(.9, Math.max(0, ileSlow(t) - 20) * .02); return T.filter((x, i) => x.s >= min && x.s > T[0].s - [0, 1.8, 1.1][Math.min(i, 2)] - (i ? 0 : 1)).slice(0, 3).map(x => x.g); },
  /* W jakich tematach stoją już te wersety. To pewniejsza wskazówka niż pojedyncze słowa. */
  indeksWersetow() {
    const W = this.spisSlow().W; if (this._wtI?.W === W) return this._wtI; const V = new Map(), ile = new Map(), C = this._wtC ||= new Map();
    for (const l of W) { if (FILMOWY(l.g) || l.g === 'w-ulubione') continue; ile.set(l.g, (ile.get(l.g) || 0) + 1); if (!l.x.includes(':')) continue; let K = C.get(l.x); if (!K) C.set(l.x, K = [...new Set(wersetyW(l.x).flatMap(x => x.W.slice(0, 6).map(w => [x.b, x.c, w].join())))]); for (const k of K) { let M = V.get(k); if (!M) V.set(k, M = new Map()); M.set(l.g, (M.get(l.g) || 0) + 1); } }
    return this._wtI = {W, V, ile};
  },
  zWersetow(L) {
    const {V, ile} = this.indeksWersetow(), M = new Map(); for (const x of L) for (const w of x.W.slice(0, 6)) { const A = V.get([x.b, x.c, w].join()); if (!A) continue; const P = [...A].map(([g, n]) => [g, n / Math.pow(ile.get(g) + 30, .35)]), s = P.reduce((a, y) => a + y[1], .12); for (const [g, y] of P) M.set(g, (M.get(g) || 0) + y / s); } return M;
  },
  /* Tematy, które program może sam podpowiedzieć. Życiorys tylko wtedy, gdy w tekście jest nazwisko, a listy robocze wcale. */
  doPodpowiedzi(t) { const s = ' ' + normS(t) + ' '; return g => { const x = this._gal.get(g); if (TYLKO_GDY[g] && !TYLKO_GDY[g].test(s)) return false; if (!x || FILMOWY(g) || ['w-ulubione', 'sprawy', 'potrzeby'].includes(g)) return false; if (DLA_STARSZYCH.test(normS(x.nazwa)) && !/starsz\w* (zbor|brac)|\bstarsi\b|\bstarszy(ch|m|mi)?\b(?! wiek)|pastersk|komitet|\btrzod/.test(s)) return false; return x.pien !== 'zyc' || normS(x.nazwa).split(/[^a-z]+/).filter(w => w.length > 3).slice(-1).some(w => s.includes(w.slice(0, -1))); }; },
  /* O czym jest cała notatka: jej słowa, a przede wszystkim werset z tytułu. */
  tematyCalosci(n) {
    this.drzewo(); const t = n.tytul + '. ' + n.tresc.slice(0, 4000), M = this.ocenyT(t), dod = (A, k) => { for (const [g, x] of A) M.set(g, (M.get(g) || 0) + k * x); }, P = this.przyWersie(n); dod(this.zWersetow(P.filter(x => x.caly)), 2.4); dod(this.zWersetow(P.filter(x => !x.caly).slice(0, 8)), .8);
    const ok = this.doPodpowiedzi(t); return [...M].filter(x => ok(x[0])).map(([g, s]) => ({g, s})).sort((a, b) => b.s - a.s);
  },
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
  nowyT(t, tytul, T = []) { const s = normS(t), K = (T[0]?.s || 0) > 5 ? [] : STUDIUM.filter(x => x.rx.test(s)).map(x => x.tytul), ty = (tytul || '').trim(); if (ty && ileSlow(ty) <= 4 && !/\d/.test(ty) && !ty.startsWith(ST_TYT)) K.unshift(ty); const p = /^\p{Lu}\p{Ll}{3,}(?:ość|stwo|izm)(?=\s)/u.exec(t); if (p) K.push(p[0]); return K.find(x => !this.podobneT(x).length) || ''; },
  /* Życiowe tematy rozpoznane w tekście, od najmocniejszego. */
  zyciowe(t) { const s = normS(t); return ZYCIOWE.map(z => ({...z, ile: s.match(z.rx)?.length || 0})).filter(z => z.ile).sort((a, b) => b.ile - a.ile).map(z => ({...z, juz: [...this._gal.values()].find(g => normS(g.nazwa) === normS(z.nazwa))?.id, bl: [...this._gal.values()].find(g => g.nazwa === z.blisko)?.id})); },
  /* Nazwa nowego tematu: życiowy temat z listy albo pierwsze słowa („Dotrzymywanie słowa może być…” → „Dotrzymywanie słowa”). */
  nowyCaly(n) {
    const t = n.tresc.trim(), z = this.zyciowe(t).filter(x => !x.juz), m = /^(\p{Lu}\p{Ll}{3,}(?:ość|enie|anie|cie|stwo|izm))\s+(\p{Ll}{3,}(?:a|y|i|u|ów|ch|ej|iem|em))(?=[\s,.])/u.exec(t), K = []; if (m && !POSPOLITE.has(normS(m[2])) && !ZBEDNE.has(normS(m[2])) && !czasow(normS(m[2]))) K.push(m[1] + ' ' + m[2]);
    if (z[0]) K.push(z[0].nazwa); const w = this.nowyT(t, n.tytul); if (w) K.push(w); return K.find(x => ![...this._gal.values()].some(g => normS(g.nazwa) === normS(x))) || '';
  },
  /* Gdzie cała notatka już jest dopisana. Poznaje po odnośniku ↗ do niej. */
  gdzieCala(g) { const L = []; for (const [gal, st] of this.D.temat) if (this.n.has(st) && this.D.bogata.has(st) && wskB(this.D.bogata.get(st)).includes(g) && new RegExp(`data-note="${g}"[^>]*>↗`).test(this.D.bogata.get(st)?.html || '')) L.push(gal); return L; },
  /* Tematy dodane przez użytkownika, których nazwa albo słowa pokrewne padają w myśli. */
  mojeTematy(t, T = []) { const bl = new Set(T.filter(x => x.s > T[0].s * .7).slice(0, 4).map(x => x.g)); return this.propozycje({ne: '', nt: '', nc: normS(t), k: null}).filter(g => this._gal.get(g)?.moj && (!this.stronaT(g) || bl.has(g))); },
  /* Plan rozdzielenia jednej notatki: każda myśl osobno, z tematami albo z powtórką, która już gdzieś jest. */
  planRozdziel(g) {
    const n = this.n.get(g); if (!n) throw Error('Nie ma takiej notatki.'); this.drzewo(); this.indeksStron(); this._poN = null; const wy = [], tu = [], LT = [], CAL = this.tematyCalosci(n), kon = this.konT(n, CAL), etyk = [...n.tagi].map(t => t.trim());
    // Myśl zapisana przy wersecie zabiera ze sobą jego adres.
    const aW = wersetyW(n.tytul)[0], zW = aW && aW.i === 0 && aW.k === n.tytul.trim().length ? n.tytul.trim() : '', calG = this.gdzieCala(g), P0 = this.przyWersie(n).filter(x => !x.caly);
    // Odkrycia ze studium idą najpierw do tematu, którego ono dotyczy.
    const stT = n.tytul.startsWith(ST_TYT) ? normS(n.tytul.slice(ST_TYT.length)) : '', stG = stT && [...this._gal.values()].find(x => normS(x.nazwa) === stT && this.stronaT(x.id))?.id;
    const wyk = this.D.wyklady.get(g), MY = this.mysliOsobne(wyk && wyk.tekst === n.tresc ? wyk.uwagi.map(u => u.t).join('\n') : n.tytul.startsWith(ST_TYT) ? odkrycia(n.tresc) : this.bezWersetow(n.tresc)); for (const t of wyk || stT ? MY : this.zKontekstem(MY, kon, n.tresc)) {
      const r = rdzenie(t), w = {guid: g, tekst: t, zrodlo: n.zrodlo || zW, etyk, sekcja: this.sekcjaDla(t, null), gale: []}; wy.push(w); if (ileSlow(t) < 3) { w.stan = 'krotkie'; continue; }
      const z = this.powtorka(t, calG);
      const zP = this.zWersetow(P0.filter(x => t.includes(x.tekst.slice(0, 40)) || x.tekst.includes(t.slice(0, 40)))), u = wyk?.uwagi.find(u => u.t.includes(t)), sz = u && this.D.szkice.get(String(wyk.nr)), T = this.tematyMysli(sz ? [t, u.i >= 0 ? sz.W[u.i][1] : '', sz.tytul].join('. ') : t, kon, zP.size ? zP : this.zWersetow(wersetyW(t).slice(0, 3))), wszT = T.slice(); LT.push([t, wszT, w]); w.prop = this.podpowT(T, t); const moje = this.mojeTematy(t, T).filter(g => !this._wzor?.K.has(g) || T.some(x => x.g === g && x.p >= .4)); w.prop = [...new Set([...moje, ...w.prop])].slice(0, 4); if (z) { w.stan = 'jest'; w.naj = z.t; w.byla = z.g; continue; }
      const pow = tu.find(m => normS(m.t) === normS(t)); if (pow) { w.stan = 'jest'; w.naj = pow.t; w.byla = pow.g; continue; } w.gale = moje.slice(0, 3); if (stG) { w.gale = [...new Set([stG, ...w.gale])].slice(0, 2); w.prop = [...new Set([stG, ...w.prop])].slice(0, 4); } w.stan = w.gale.length ? 'dopisz' : 'bez'; w.pody = {}; for (const x of new Set([...w.gale, ...w.prop])) { const p = this.podtemat(t, x); if (p) w.pody[x] = p; } const zy = this.zyciowe(t); w.prop = [...new Set([zy[0]?.juz, ...(zy[0]?.ile > 1 ? [zy[0].bl] : []), ...w.prop.slice(0, 1), zy[0]?.bl, ...w.prop.slice(1)].filter(Boolean))].slice(0, 3 + (zy[0]?.juz ? 1 : 0)); if (!w.gale.length) w.nowy = zy.find(x => !x.juz)?.nazwa || this.nowyT(t, '', T); tu.push({t, r, g: w.gale[0]});
    }
    // Przydział od razu. Myśl, która najlepiej pasuje do tematu całej notatki, już tam jest razem z nią, więc gdzie indziej trafia tylko przy mocnym trafieniu.
    const cT = !wyk && !stT && !calG.length ? this.temCalosci(LT, CAL, kon.p) : '', cale = calG.length ? calG : cT && !this.zdjete(g, 'cala', cT) ? [cT] : [];
    for (const [t, T, w] of LT) {
      if (w.stan === 'jest' || w.stan === 'krotkie') continue; const wC = cale.length > 0, R = T.filter(x => !cale.includes(x.g)), moc = !wC || R[0]?.p !== undefined || R[0]?.s >= 5 && (R[0].s >= 6.5 || R[0].s - (R[1]?.s || 0) >= .4), mC = Math.max(0, ...T.filter(x => cale.includes(x.g)).map(x => x.p || 0)), od = moc && !(wC && this._wzor && ileSlow(t) < 40) && !(R[0]?.p < 1.5 * mC) ? this.odRazu(R).filter(x => !this.zdjete(g, t, x)) : []; if (!w.gale.length || this._wzor && od.length) w.gale = [...new Set([...od, ...w.gale.filter(x => !cale.includes(x) && !this.zdjete(g, t, x))])].slice(0, 2); else w.gale = w.gale.filter(x => !cale.includes(x) && !this.zdjete(g, t, x));
      if (wC && !w.gale.length) w.wCal = 1; w.prop = [...new Set([...w.gale, ...R.slice(0, 1).filter(x => x.p === undefined && x.s > 3).map(x => x.g), ...w.prop])].filter(x => !cale.includes(x)).slice(0, 4); w.stan = w.gale.length ? 'dopisz' : 'bez'; w.pody ||= {}; for (const x of w.prop) if (!w.pody[x]) { const p = this.podtemat(t, x); if (p) w.pody[x] = p; } if (w.gale.length || w.wCal) delete w.nowy;
    }
    // Gdy notatka jest jedną myślą, idzie do tematu w całości i nie ma po co pokazywać jej drugi raz.
    const jedna = !wyk && !stT && this._wzor && wy.length === 1 && wy[0].stan !== 'jest' && wy[0].stan !== 'krotkie' ? wy.pop() : null; if (jedna && !cale.length) { const x = LT[0][1][0], q = x?.p === undefined ? 0 : .5 * x.p + .5 * (kon.p?.get(x.g) || 0); cale.push(...[...jedna.gale, ...(q >= .65 && x.s >= 2.5 && !DLA_STARSZYCH.test(normS(this._gal.get(x.g)?.nazwa || '')) ? [x.g] : [])].filter(x => !this.zdjete(g, 'cala', x)).slice(0, 1)); jedna.q = q; }
    // Na początku cała notatka: jeden temat dla całego komentarza albo przemówienia. Pojedyncze myśli można dopisać jeszcze gdzie indziej.
    if (!wyk && !stT && (wy.length || jedna)) { const p = [...new Set([...cale, ...(jedna?.prop.slice(0, 3) || []), ...this.mojeTematy(n.tytul + '. ' + n.tresc, CAL).slice(0, 2), ...this.zyciowe(n.tresc).slice(0, 1).flatMap(x => [x.juz, x.bl]).filter(Boolean), ...CAL.slice(0, 5).map(x => x.g)])].slice(0, Math.max(5, calG.length)); wy.unshift({guid: g, cal: 1, q: jedna?.q, nazwa: n.tytul.trim() || (jedna || wy[0]).tekst.slice(0, 60).replace(/\s\S*$/, '') + '…', tekst: n.tresc.trim(), zrodlo: '', etyk, sekcja: (jedna || wy.find(w => w.sekcja))?.sekcja || 'Inne myśli', gale: cale, prop: p, nowy: cale.length ? '' : this.nowyCaly(n) || jedna?.nowy || '', stan: cale.length ? 'dopisz' : 'bez'}); }
    return wy;
  },
  /* Myśl po ręcznym podzieleniu albo połączeniu: tematy dobiera od nowa. */
  myslNowa(w, t) {
    const n = this.n.get(w.guid), kon = this.konT(n, this.tematyCalosci(n)), calG = this.gdzieCala(w.guid), T = this.tematyMysli(t, kon, this.zWersetow(wersetyW(t))).filter(x => !calG.includes(x.g)), z = this.powtorka(t, calG), x = {guid: w.guid, tekst: t, zrodlo: w.zrodlo, etyk: w.etyk, sekcja: this.sekcjaDla(t, null), gale: [], pody: {}, stan: 'bez'};
    x.prop = [...new Set([...this.mojeTematy(t, T), ...this.podpowT(T, t)])].slice(0, 4); for (const g of x.prop) { const p = this.podtemat(t, g); if (p) x.pody[g] = p; } if (z) { x.stan = 'jest'; x.naj = z.t; x.byla = z.g; } return x;
  },
  /* Szersza lista do wyboru, gdy żadna z pierwszych propozycji nie pasuje. */
  bliskieT(w, ile = 8) { const n = this.n.get(w.guid), bez = new Set([...(w.gale || []), ...(w.prop || []).slice(0, w.cal ? 5 : 3)]); return (w.cal && n ? this.tematyCalosci(n) : this.tematyMysli(w.tekst, new Map(), this.zWersetow(wersetyW(w.tekst)))).map(x => x.g).filter(g => !bez.has(g)).slice(0, ile); },
  /* ---- szukanie pojedynczych myśli ---- */
  /* Każda linia strony tematu osobno, razem z tematem, działem i podtytułem, żeby wynik prowadził prosto do myśli. */
  /* Strona tematu jako wiersze [myśl, śródtytuł, podtytuł], bez niczego więcej, żeby samo policzenie myśli nic nie kosztowało. */
  wierszeT(g, f) {
    const st = this.stronaT(g), t = st ? this.n.get(st).tresc : ''; let sek = '', pod = '', dz = '';
    // Własny tytuł działu, pod którym stoją śródtytuły. Bez niego dział zniknąłby z ekranu tematu i z szukania.
    const H = new Set(), wl = ([p, n]) => p === 2 && !SEKCJE.includes(n); if (t && f.length > 3) { const S = this.spisT(g); if (S.some((x, i) => wl(x) && S[i + 1]?.[0] === 3)) for (const x of S) if (wl(x)) H.add(x[1]); }
    for (const l of t.split('\n')) { const x = l.replace(/^[•☐☑\s]+/, '').trim(); if (!x || g === 'potrzeby' && x.startsWith('Waga: ')) continue; if (SEKCJE.includes(x)) { sek = x; pod = dz = ''; continue; } if (!/^\s*[•☐☑]/.test(l) && x.length < 90 && !/[.!?…]$/.test(x)) { pod = x; if (H.has(x)) dz = x; continue; } f(x, sek, pod, dz); }
  },
  /* Ile różnych myśli jest w każdym temacie i dziale. Liczy się raz, a potem tylko dla stron, które się zmieniły. */
  licznikT() {
    const C = this._lic ||= new Map(), K = {}; for (const p of this.drzewo()) { const D = new Set(); for (const {id: g} of p.g) {
      const st = this.stronaT(g); if (!st || g === 'sprawy') continue; const t = this.n.get(st).tresc; let c = C.get(g);
      if (c?.t !== t) { const H = new Set(), U = this.usm().n; this.wierszeT(g, x => { if (U.size && U.has(normS(x))) return; let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < x.length; i++) { const k = x.charCodeAt(i); a = Math.imul(a ^ k, 2654435761); b = Math.imul(b ^ k, 1597334677); } H.add((a >>> 0) * 2097152 + (b >>> 11)); }); C.set(g, c = {t, H: Float64Array.from(H)}); }
      if (c.H.length) K[g] = c.H.length; for (const h of c.H) D.add(h); } if (D.size) K['#' + p.id] = D.size; }
    return K;
  },
  /* Wiersze jednego tematu. Karty trudnych spraw mają własny ekran i nie mieszają się z myślami do przemówień. */
  linieT(g) {
    const C = this._ssz ||= new Map(), st = this.stronaT(g), t = st && g !== 'sprawy' ? this.n.get(st).tresc : '', c = C.get(g); if (c?.t === t && c.st === st) return c;
    const L = [], P = new Map(), U = this.usm().n; this.wierszeT(t ? g : '', (x, sek, pod, dz) => { const n = normS(x); if (U.size && U.has(n)) return; let wp = P.get(pod); if (!wp) P.set(pod, wp = new Set(slowa(pod))); L.push({x, sek, pod, dz, g, st, n, wp}); }); const w = {t, st, L}; C.set(g, w); return w;
  },
  spisSlow() {
    const C = this._ssz ||= new Map(); this.drzewo(); const zyje = [...this.D.temat.keys()].filter(g => g !== 'sprawy' && this._gal.has(g) && this.stronaT(g)), S = zyje.map(g => this.linieT(g));
    const I = this._sszI; if (I && this._sszS.length === S.length && S.every((c, i) => c === this._sszS[i])) return I;
    this._sszS = S; const W = []; S.forEach((c, i) => { const naz = new Set(slowa(this._gal.get(zyje[i])?.nazwa || '')); for (const l of c.L) { l.wt = naz; W.push(l); } });
    // Spis słów potrzebny jest dopiero przy szukaniu.
    let V = null; return this._sszI = {W, get V() { if (!V) { V = new Map(); for (const l of W) for (const w of new Set(l.n.match(/[a-z0-9]{2,}/g) || [])) { const y = V.get(w); if (y) y.push(l); else V.set(w, [l]); } } return V; }};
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
    if (b) { const c = +wer[2], w = +wer[3] || 0; return {tematy: [], pods: [], mysli: dolacz(W.flatMap(l => { if (gal && l.g !== gal || !l.x.includes(c + ':')) return []; const Z = wersetyW(l.x), y = Z.find(y => y.b === b && y.c === c && (!w || y.W.includes(w))); return y ? [[l, (w && y.W.length > 1 ? 1 / y.W.length : 1) + (y.i < 3 ? .6 : 0) - (Z.length - 1) * .15 + (l.sek === 'Perły' ? .1 : 0)]] : []; }).sort((a, b) => b[1] - a[1])), popr: ''}; }
    let T = slowa(q.replace(cudz, ' ')); const wazne = T.filter(w => w.length > 2 && !ZBEDNE.has(w)); if (wazne.length) T = wazne; T = [...new Set(T)].slice(0, 8).map(w => this.odmiany(w)); const P = new Map(), ile = W.length;
    const idf = T.map(t => { let k = 0; for (const v of t.S.keys()) k += V.get(v)?.length || 0; return Math.log(1 + ile / (k + 1)); }), suma = idf.reduce((a, x) => a + x, 0) || 1;
    T.forEach((t, i) => { const naj = new Map(); for (const [v, waga] of t.S) for (const l of V.get(v) || []) if (waga > (naj.get(l) || 0)) naj.set(l, waga); for (const [l, x] of naj) { let a = P.get(l); if (!a) P.set(l, a = []); a[i] = x; } });
    if (!T.length && frazy.length) for (const l of W) P.set(l, []); const wy = [];
    const nqT = T.map(t => t.r), swoje = new Set(gal || !nqT.length ? [] : [...this._gal.values()].filter(g => { const S = slowa(g.nazwa); return nqT.every(r => S.some(v => v.startsWith(r) || pien(v).length > 4 && r.startsWith(pien(v)))); }).map(g => g.id)), zyc = new Set(this._zyc || []);
    for (const [l, a] of P) {
      if (gal && l.g !== gal || frazy.some(f => !l.n.includes(f))) continue; let s = 0, traf = 0;
      T.forEach((t, i) => { let x = a[i] || 0; if (x && l.n.indexOf(t.r) >= poczZr(l)) x *= .45; if (x < .6 && [...l.wp].some(v => v.startsWith(t.r))) x = .6; if (x < .4 && [...l.wt].some(v => v.startsWith(t.r))) x = .4; if (x) { s += x * idf[i]; traf += idf[i]; } }); const pokr = T.length ? traf / suma : 1; if (pokr < .5) continue;
      if (T.length > 1) { const G = T.map((t, i) => a[i] ? l.n.search(new RegExp('\\b' + t.r)) : -1).filter(x => x >= 0); if (G.length > 1) { const r = Math.max(...G) - Math.min(...G); s += suma * .35 * Math.max(0, 1 - r / 140); } if (l.n.includes(normS(q))) s += suma * .8; }
      s *= pokr * pokr * (1 / (1 + Math.max(0, l.x.length - 260) / 900)) * (swoje.has(l.g) ? 1.45 : zyc.has(l.g) ? 1.3 : 1) * (l.sek === 'Perły' ? 1.12 : l.sek === 'Wykłady i dłuższe notatki' ? .85 : 1); wy.push([l, s, pokr]);
    }
    wy.sort((x, y) => y[1] - x[1]); const pelne = wy.some(x => x[2] > .99), M = pelne ? wy.filter(x => x[2] > .99) : wy;
    const nq = T.map(t => t.r), tematy = gal || !nq.length || frazy.length ? [] : [...this._gal.values()].map(g => { const S = slowa(g.nazwa), k = nq.filter(r => S.some(v => v.startsWith(r) || pien(v).length > 4 && r.startsWith(pien(v)))).length; return {id: g.id, nazwa: g.nazwa, pien: g.pienNazwa, strona: this.stronaT(g.id), k: k === nq.length ? k + 1 / S.length : 0}; }).filter(g => g.k && g.strona).sort((x, y) => y.k - x.k).slice(0, 6);
    const cz = pelne && T.length > 2 && M.length < 10 ? dolacz(wy.filter(x => x[2] < .99 && x[2] >= .6).slice(0, 25)) : [];
    return {tematy, czesc: cz, T: T.map((t, i) => ({r: t.r, b: t.b, w: idf[i]})), mysli: dolacz(M.slice(0, 600)), popr: T.filter(t => t.popr).map(t => t.popr).join(' '), luzne: !!M.length && !pelne && T.length > 1, pods: [...new Set(T.flatMap(t => [t.r, ...t.b]))].filter(x => x.length > 1), bliskie: T.some(t => t.b.length)};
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
    if (d.wpisy) { this.ust('meta', d.kl || 'nowe', {kiedy: d.kiedy || new Date().toISOString(), wpisy: d.wpisy, ai: d.ai ?? this.meta(d.kl || 'nowe')?.ai * (d.kiedy ? 1 : 0)}); const Z = new Map(); for (const w of d.wpisy) Z.set(w.guid, (Z.get(w.guid) ?? true) && (w.stan === 'dopisz' || w.stan === 'jest' || w.stan === 'slabe')); for (const w of d.wpisy) if (w.cal && w.stan === 'dopisz') Z.set(w.guid, true); for (const [g, ok] of Z) if (ok && this.n.has(g)) this.ust('przejrzane', g, 1); }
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
