'use strict';
/* Drzewo myśli: pień → gałęzie. Rdzenie słów bez polskich znaków; "=" całe słowo, "!" mocna wskazówka. */
const DRZEWO = [
  ['jehowa', 'Jehowa Bóg', [
    ['imie', 'Imię Boże', '!imieni =imie tetragram =jhwh gdansk tysiaclec'],
    ['przymioty', 'Przymioty Jehowy', 'przymiot milosiern wspolczuj sprawiedliwosc =moc mocy madrosc lojaln bezstronn swietosc dobroc hojn'],
    ['stworca', 'Stwórca i stworzenie', '!stworc !stwarz stworzen ewolucj wszechswiat zwierze zaprojekt gwiazd przyrod kosmos roslin'],
    ['opieka', 'Opieka i wsparcie', 'opiek troszcz wspier wsparc ochran ochron wybaw wybawi pomoze zapewni schronien zatroszcz'],
    ['przyjazn', 'Przyjaźń z Jehową', 'przyjazn przyjaciel !=wiez !=wiezi zblizyc zblizac zazyl ufac zaufan poleg'],
    ['wladza', 'Władza i zasady Jehowy', 'suweren zwierzchnic wladz =prawa =zasad !zasady posluszen przykazan']]],
  ['jezus', 'Jezus Chrystus', [
    ['okup', 'Okup', '!okup ofiar odkupi przeblag'],
    ['kimjest', 'Kim jest Jezus', '!trojc wcielon przedludzk pierworodn jednorodz =syn =syna bogiem =slowo'],
    ['wzor', 'Życie i przykład Jezusa', 'jezus nasladow =wzor chrystus uczniow ewangel przypowiesc cudow']]],
  ['nauki', 'Nauki biblijne', [
    ['pismo', 'Biblia – słowo Boże', '!natchnion !kanon !apokryf zwoj rekopis przeklad archeolog hebrajsk greck autentyczn'],
    ['duch', 'Duch święty', '!duchswiety namaszcz owoce'],
    ['smierc', 'Śmierć i zmartwychwstanie', '!zmartw !wskrzesz !dusz !pieklo umarl zmarl niesmiertel grobow szeol hades'],
    ['krolestwo', 'Królestwo Boże i raj', '!krolestw !raju !raj tysiacletn panowanie nowegoswiat nowyswiat wiecznezycie'],
    ['duchowe', 'Aniołowie i świat duchowy', '!aniol !szatan !demon !archaniol cherub diabl spirytyzm wrozb magi horoskop'],
    ['chrzest', 'Chrzest i oddanie', '!chrzest !chrzt ochrzcz ochrzcic oddanie oddac'],
    ['przymierza', 'Prawo Mojżeszowe i przymierza', '!przymierz mojzeszow przybyt swiatyn kaplan sabat swieto obrzez arcykaplan'],
    ['pamiatka', 'Pamiątka i pomazańcy', '!pamiatk !pomazan emblemat =chleb =wino 144000 niebianska']]],
  ['proroctwa', 'Proroctwa i czasy końca', [
    ['ostatnie', 'Dni ostatnie', '!ostatnich !dniostatn =znak znaki 1914 obecnosc trudneczas zaraz trzesien'],
    ['ucisk', 'Wielki ucisk i Armagedon', '!ucisk !armag koniec konca zaglad babilonwiel'],
    ['daniel', 'Daniel i Objawienie', '!proroctw !posag krolpolnoc krolpoludn bestia bestii mocarstw objawien imperium nebukadnec wizj'],
    ['przesladowania', 'Prześladowania i zakazy', '!przesladow !zakaz wiezien aresztow uwiezion']]],
  ['postacie', 'Ludzie Biblii', [
    ['patriarchowie', 'Od Adama do Józefa', '!abraham !izaak !jakub !noe !noego =adam adama ewa =ewy kain abel sary =sara rebek rachel =jozef jozefa ezaw henoch lot =lota'],
    ['izrael', 'Mojżesz i Izrael', '!mojzesz !aaron !jozue !kaleb izraelit izrael faraon egipt pustyni =plemie plemion'],
    ['krolowie', 'Sędziowie i królowie', '!dawid !saul !salomon !samuel !gedeon !samson !jonatan ezechiasz jozjasz jehoszafat absalom goliat achab debor barak mefibosz =asa jotam'],
    ['prorocy', 'Prorocy i słudzy Boży', '!eliasz !elizeusz !izajasz !jeremiasz !ezechiel !jonasz !hiob !nehemiasz !ezdrasz =daniel daniela micheasz habakuk zachariasz'],
    ['pierwsi', 'Apostołowie i pierwsi chrześcijanie', '!piotr !pawel !pawla apostol =jan barnab tymoteusz szczepan filip tytus =marek lukasz ananiasz pierwsichrz'],
    ['kobiety', 'Kobiety w Biblii', '!estera !estery !=rut !noemi !maria !marii !marty abigail anna =anny lidia rachab priscyll']]],
  ['pokrzepienie', 'Pokrzepienie', [
    ['smutek', 'Smutek i depresja', '!depres !smut !przygnebi przygneb rozpacz placz plakal =lzy samoboj'],
    ['zniechecenie', 'Zniechęcenie i zmęczenie', '!zniechec !zmecz !wyczerp braksil =sil niezdoln ograniczen'],
    ['wina', 'Poczucie winy i niska wartość', '!winy obwinia !niegodn wartosc bezwartosc sumieni niedoskonal'],
    ['choroba', 'Choroba i starszy wiek', '!chorob !choruj chory chorych starosc podeszl starszeosob wiekiem niepelnospr'],
    ['zaloba', 'Żałoba', '!zalob bliskiej stracil umrze umarlbliski smiercbliskiej'],
    ['lek', 'Lęk i zamartwianie się', '!zamartw !lek !leki niepokoj strach boisz =boi =bac martwic zmartwien trosk =stres =stresu stresuj'],
    ['samotnosc', 'Samotność', '!samotn osamotn =sam =sama opuszcz'],
    ['krzywda', 'Zranieni i skrzywdzeni', '!skrzywdz !uraz niesprawiedliw zranil zranion obrazi traum krzywd rozczarow']]],
  ['cechy', 'Cechy chrześcijańskie', [
    ['milosc', 'Miłość', '!milosc !miloscia kochac kochaj kocha'],
    ['pokora', 'Pokora i skromność', '!pokor !skromn !pych wyniosl dumn duma przechwal'],
    ['radosc', 'Radość i wdzięczność', '!radosc !wdzieczn szczesc szczesli radow ciesz docenia'],
    ['pokojc', 'Pokój i panowanie nad sobą', '!opanowa !panowan gniew zlosc lagodn pokoj spokoj'],
    ['odwaga', 'Wiara i odwaga', '!odwag !odwazn !wiara !wiary =wiare smialo ufnosc'],
    ['wytrwalosc', 'Cierpliwość i wytrwałość', '!cierpliw !wytrwal !wytrwa niezlomn'],
    ['zyczliwosc', 'Życzliwość i empatia', '!empati !zyczliw !wspolczuc goscinn uprzejm taktown sluchac wczuc'],
    ['przebaczanie', 'Przebaczanie', '!przebacz !wybacz pojedn'],
    ['uczciwosc', 'Uczciwość i czystość', '!uczciw !prawdomown klamstw szczeros czystosc nieskaz']]],
  ['wiez', 'Życie duchowe', [
    ['modlitwa', 'Modlitwa', '!modlitw !modli !modlic blaga'],
    ['studium', 'Studium i czytanie Biblii', '!studium !studiow czytan czytac rozmysl zapamiet'],
    ['zebrania', 'Zebrania i wielbienie', '!zebran !zgromadz kongres wielbien piesn spiew komentarz odpowiedzi'],
    ['cele', 'Cele i rozwój duchowy', '!postep !cele rozwoj rozwij duchowychcel dojrzal przywilej']]],
  ['sluzba', 'Głoszenie', [
    ['rozmowy', 'Rozpoczynanie rozmów', '!rozmow wstep zagad zainteres domownik oddrzwi pytani sluchacz'],
    ['kursy', 'Kursy biblijne', '!kurs zainteresowan pozyskiw uczniami nauczan nauczyc studiujac naucza'],
    ['zarzuty', 'Pytania i zarzuty', '!gdyktosmowi !gdyktospowie !zarzut ateist ksiadz katolik protestan kosciol religi wierzac'],
    ['pionier', 'Pionierowanie', '!pionier godzin kwantum'],
    ['metody', 'Sposoby głoszenia', '!zbiork !glosz !glosic !glosi teren wozek wozkiem traktat literatur listow nieoficjaln dobranowin dobrejnowin swiadczen']]],
  ['zbor', 'Zbór i starsi', [
    ['starsi', 'Usługiwanie starszych', '!starsi !starszych !starszy nadzorc uslugiw grono slugapomoc sludzypomoc obwodow'],
    ['pasterz', 'Wizyty pasterskie', '!pastersk !pasterz owce owiec trzod pokrzepia zachec zachet'],
    ['szkolenie', 'Szkolenie innych', '!szkol wyszkol pochwal powierz przydziel'],
    ['powazne', 'Poważne sprawy i skrucha', '!skruch !wyklucz !komitet skarcen upomni wyznac wykroczen'],
    ['jednosc', 'Jedność i rozwiązywanie sporów', '!=spor !=spory !=sporu !=sporow !jednosc konflikt nieporozum klotn krytyk osadza'],
    ['organizacja', 'Organizacja i wskazówki', '!organizacj niewolnik betel datki =rodo procedur statut oddzial wskazowek'],
    ['przemawianie', 'Przemawianie i nauczanie', '!przemaw !wyklad przemow przyklad ilustracj audytor mowca']]],
  ['zycie', 'Codzienne życie', [
    ['malzenstwo', 'Małżeństwo', '!malzen !malzon =maz meza =zona zony mezow slub'],
    ['dzieci', 'Rodzina i wychowanie dzieci', '!dzieci !wychow !rodzic rodzin dzieck ojciec ojca matka matki'],
    ['mlodzi', 'Młodzi', '!mlodz !mlody !nastolat mlodos =szkole =szkola =szkoly rowiesnik'],
    ['praca', 'Praca i pieniądze', '!pienia !prace !praca finans material zarab bogac dlug pozycz biznes pracod majat'],
    ['zdrowie', 'Zdrowie i krew', '!transfuz !krwi =krew lekarz szpital zdrow leczen medyczn'],
    ['rozrywka', 'Rozrywka i internet', '!rozryw !internet film muzyk media komunikator spoleczn =gry'],
    ['towarzystwo', 'Towarzystwo i neutralność', '!neutraln !towarzystw polityk wojn swieta presj'] ]],
  ['walka', 'Walka z grzechem', [
    ['pokusy', 'Pokusy i złe pragnienia', '!pokus !pragnien pozadan skus grzech grzesz slabosc'],
    ['moralnosc', 'Czystość moralna', '!niemoraln !pornogr !masturb cudzol rozwiazl seks nieczyst'],
    ['nalogi', 'Nałogi', '!nalog !alkohol !palen papieros narkot hazard pijan'],
    ['odstepstwo', 'Odstępstwo i zwodzenie', '!odstep !zwodz watpliwosc dezinform falszyw plotk'],
    ['powrot', 'Powrót do Jehowy', '!powrot !nieczynn nieaktywn wrocic zawroc marnotraw']]],
  ['grzechy', 'Grzechy i problemy', []],
  ['zyc', 'Życiorysy', []]
];
/* Tematy z kopii przeniesione do działu „Grzechy i problemy”: id: [dotychczasowy dział, dawna nazwa, nowa nazwa]. Kto sam wybrał inny dział albo nazwę, zostaje przy swoim. Czwarte pole: inny dział docelowy. */
const PRZENIES = {'zyciorysy': ['nauki', 'Życiorysy', 'Która historia do jakiego przemówienia', 'zyc'], 'w-pornografia': ['walka'], 'w-wyznanie': ['walka'], 'n-alkohol': ['walka', 'Alkohol', 'Upijanie się i alkohol'], 'n-chciwosc': ['walka'], 'n-kradziez': ['walka'], 'n-obluda': ['walka'], 'n-balwochwalstwo': ['walka'], 'n-przechwalanie': ['walka'], 'n-pycha': ['walka'], 'n-zazdrosc': ['walka'], 'n-egoizm': ['walka'], 'n-lenistwo': ['walka'], 'n-prawdomownosc': ['cechy'], 'w-plotki': ['zbor'], 'n-grzechy': ['zbor']};
if (typeof module !== 'undefined') module.exports = {DRZEWO, PRZENIES};
