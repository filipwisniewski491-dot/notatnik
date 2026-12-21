'use strict';
const DZIALY = ["Pokrzepienie", "Zachęty", "Wskazówki", "Rozmowy i zarzuty", "Głoszenie i kursy biblijne", "Pionierzy", "Starsi i zbór", "Grzech i problemy", "Jehowa", "Jezus i okup", "Nauki biblijne", "Proroctwa i czasy końca", "Postacie i dzieje biblijne", "Rodzina i młodzi", "Praca i finanse", "Cechy i uczucia", "Modlitwa i studium", "Zebrania i wykłady", "Świat i neutralność", "Zdrowie", "Osobiste i ulubione", "Nieprzypisane"];
const REGULY = [
 [
  "Pokrzepienie",
  "^(pokrzepi|pociesz|uczucie|bol emoc|brak checi|poczucie|niskie pocz|samotn|smut|znieche|myśli samob|mysli samob|samoboj|problemy emoc|przytlocz|trudn[ae] (dzieci|mlod|wych)|wersety kt|budujace|jak zaznac pok|jak pokonac|zamartwia|zmartwie|troski|niepokoj|pomoc innym z|zwatpienie|utrata przyw|wsparcie jeh|jaka jest nasza war|gdy umrze|doswiadczenie)"
 ],
 [
  "Wskazówki",
  "^(wskazowk|zasada|narzedzia)"
 ],
 [
  "Starsi i zbór",
  "^(starsi|stars$|kurs starszych|procedur|obsluga|wizyta past|pasterz|szkoleni|jak szkolic|nadzorca|wymagania|sluga|problem zboru|problem: (ktos krytykuje starszych|grono)|ocena skruchy|skrucha|zalozenie zboru|dwoch swiadkow|przydzial|przywilej|zmiana (przydz|teren)|zostanie slugom|skrzynka|rodo|udzielanie rad|zachecanie innych|porzadkowy|uslugiwanie|kazdy w zborze|nieczynni|nieaktywni|niewidoczna|pochwal|chwalenie|wykluczen|kiedy siostra|zarzut|dobrowolne|teren osob)"
 ],
 [
  "Grzech i problemy",
  "^(problem|gdy ktos zgrz|grzech|walka z|masturb|alkohol|narkot|papieros|hazard|gry$|cudzol|bluzn|wracanie|sytuacja|przemoc|plotki|zdradliwe|zmiekcz|seks|odstep|zle tow|klamstwo|tatuaz|przeklen|tlumaczenie sobie|falszywe rozum|zemsta|uraza|co zrobic gdy ktos|ktos skrzywdz|tolerowanie zla|poczucie winy|pojednanie|przebacz|sprzeci|sztywne|pogon|dlugie wlosy|wyglad|ubior|sumienie)"
 ],
 [
  "Rozmowy i zarzuty",
  "^(gdy ktos (mowi|powie|czuje)|prawda bibl|czy (istn|zle|to nie)|czemu cier|dlaczego (bog|jehowa)|agnostyk|ewolucja|nie wierze|jak uwierz|gdzie bog|kto (zalozyl|byl)|religia|jedna relig|jak powstala|kult marii|krzyz|spowiedz|modlitwa do sw|pieklo|sens zycia|odpowiedz|neg.* doniesienia|imie boz|sprawdz imie|pb trojca|dezinf|swieci$|obraz$|tradycja)"
 ],
 [
  "Pionierzy",
  "pionier|^(zbiorka|zbiorka)|^kurs 2019|trudnosc z wyprac"
 ],
 [
  "Zachęty",
  "^(zachec|zacheta|zachec|pomoc: |pomoc|cel do pracy|rozwijaj|robienie postep)"
 ],
 [
  "Głoszenie i kursy biblijne",
  "glosze|^(sluzba|swiadczenie|wozek|skuteczny wst|wstep|pisanie list|propon|prowadzenie (kursu|dzial)|kampania|studium (biblii|z dziec)|teren|opracow|odwiedziny|zainteresowani|kataklizm|gleba|jaka gleba|zniechecenie ter|sprawozdanie|elektroniczne|nauczanie|pytania|pierwsza kamp|w niedz|dlaczego glos)"
 ],
 [
  "Jezus i okup",
  "jezus|okup|^(rodowod|slowa jez|kim jest bara|sybilla|usynow|krew$)"
 ],
 [
  "Proroctwa i czasy końca",
  "^(czasy konca|dni ost|koniec|armag|wielki uc|przepis na|proroct|pierwsze pror|falszywi pror|1914|70 tyg|144|posag|sen neb|krol (pol)|krolowie (bab|med)|imperium|znak|kolejnosc|pokoj i bez|pokolenie|szarancze|objawienia|trudne czasy|przygotuj|zakaz|przesladow|rzady szat|anychryst|nowe zroz|coraz jas|jasniejsze|tysiac lat|gdy nie rozumiem|kiedy zachodza)"
 ],
 [
  "Jehowa",
  "^(jaki jest jeh|jehowa|jehowa|bog|dzialanie jeh|moc boga|cudowne|stworz|imie|zasady jeh|pomoc od jeh|obietni|wulkan|ziemia zaw|okrag)"
 ],
 [
  "Nauki biblijne",
  "^(biblia|dusza|duch|chrzest|co sie dzieje|zmart|zmarte|nadziej|zycie w raju|krolestwo boze|przymierz|nowe (przy|zwoje)|namaszcz|naznacz|aniol|archan|swiet|pamiatk|emblem|sabat|post$|kanon|apokryf|amen|niewolnik|okrag|uzdrow|cudy|spiryt|magia|wroz|astrol|znaki zod|balwo|piek|wiara|wszystkie pok|wieprz|mieso|zlo$|nieska|doskon|brak uczyn|obrzez|zrozumienie|dwanascie|wielka duch|czy adam|co sie stanie|prawo|zasady a|14 nis|10 przyk|zgromadzenie i kong|smierc rozw|poligamia|przysiega|pokarm|proba z welna|jak pieleg)"
 ],
 [
  "Postacie i dzieje biblijne",
  "^(achaz|anan|anna|apostol|asaf|dawid|debora|eliasz|ezech|gilead|gora ol|jakub|jan$|jerozol|joab|jozef|krol|list do|maria|mefib|melch|meriba|nazir|paweł|pawel|piesn dawida|plemi|12 plem|ruben|samuel|symeon|abimel|adon|barzil|becal|gedeon|hiob|izaj|jehoj|jotam|michaj|sziszak|historia sw|powstanie sw|pierwszy zbor|nazwa sw)"
 ],
 [
  "Rodzina i młodzi",
  "^(malz|wychow|dzieci|nastolat|rodzin|mlod|szczescie w rod|utrzymanie rod|zajecia poz|impreza|przyjaz|prawdziwa przy|dbanie o przy|wiez emo|doswiadczenie: poz|starsze osoby|toasty|proby ze str|jak traktowac innych)"
 ],
 [
  "Praca i finanse",
  "^(finanse|praca|pienia|bogac|biznes|gield|dobra mat|potrzeby mat|sprawy mat|material|bezpieczenstwo podczas|wyksztal|studia sw|lapowka|doswiadczenie: wybor)"
 ],
 [
  "Modlitwa i studium",
  "^(modlit|studi|do studium|czytanie|regularne|rozmysl|jak wprowadzic|wzorzec|powrot do|czlowiek duch|rozwoj duch|moje serce|samoanaliza|co pomoze|zmien spos)"
 ],
 [
  "Zebrania i wykłady",
  "^(zebran|wyklad|dobry wyk|pogrzeb|przemaw|10 min|gkm|65|statutowe|zgromadz|specjalny|poranne|pomysl|broadcast|betel|spiewan|spotkanie|prowadzenie|przykl|wskazowki od)"
 ],
 [
  "Świat i neutralność",
  "^(neutral|wojna|wladza|zwierzch|mieszanie|zaufanie pol|internet|media|portale|muzyka|rozrywka|fake|nie rozpow|maseczk|zaraza|wiezien|wolnosc|swiat)"
 ],
 [
  "Zdrowie",
  "^(zdrow|frakcje|metody lecz|problemy zdr|wsparcie|odpoczynek|bol)"
 ],
 [
  "Osobiste i ulubione",
  "^(ulub|notat|pomocny|smieszne|❤|doswi)"
 ],
 [
  "Cechy i uczucia",
  "^(cierpl|pokor|pych|rado|szczes|gorliw|odwag|smial|wdziecz|lojal|milos|goscin|empat|okazywanie|gniew|zazdr|zawis|chciw|zachlan|samolub|sarkazm|skromn|rozsad|madro|wytrw|wnikl|zaufanie|poleganie|panowanie|potuln|prawos|punktual|pracowit|pragn|prostota|przyjm|proszenie|przechwal|brak pok|wynios|zuchwa|narzek|negatywne|ocenia|ofiarn|elastycz|glup|spokoj|pokoj|tklw|tkliw|dotrzym|mowi|mowa|milosc|porownyw|pobudki|zmiany|watpliw|decyzje|miej real|karcen|poslusz|brak pewn|zdolnosc|przykladny|rozdziel|dbanie)"
 ]
].map(([d, r]) => [d, new RegExp(r, 'u')]);
