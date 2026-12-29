'use strict';
/* Przy tych sprawach nie pokazują się żarty: śmierć, ciężka choroba, przemoc, depresja, krzywda. */
const BOLESNE = /\b(smierc|smierte|zmarl|umarl|umier|umrze|pogrzeb|zalob|po stracie|strat[ayeę] |samoboj|odebrac sobie|nie chc\w* zyc|depres|rozpacz|zalam|gwalt|zgwalc|molest|wykorzyst\w* seks|przemoc|bije |pobi|maltret|nowotw|bialacz|na raka|chorob|choroj|choruj|szpital|poronie|poronil|aborc|zdrad|cudzol|rozwod|rozwied|wykluczon|usuniet\w* ze zboru|przesladow|tortur|wojn|wypadek|katastrof|krzywd|skrzywdz|cierpi|bol[ue]? |placz|smut|wdow|osieroc|zabojst|morder|uzalezn)/;
const bolesne = t => BOLESNE.test(' ' + normS(t) + ' ');
/* Pytania z życia: słowa, którymi ktoś pyta, i tematy, w których jest odpowiedź. */
const ZYCIE = String.raw`przepros|przeprasza=przebaczanie jednosc w-spory
kloc\w+ sie|klotn|sprzecz=w-spory jednosc n-problemymalz
(kloc|sprzecz|spor|problem)\w* .*(zon|mez|malzen)=n-problemymalz malzenstwo w-spory
(smierc|strat|zmarl|umarl|pogrzeb)\w*.*(dzieck|dziec|syn|cork|mam|matk|tat|ojc|zon|mez|brat|siostr|babc|dziad|blisk)|poronil|poronien|po stracie|zalob=zaloba w-jakpokrzepiac smierc
nie mam (juz )?sil|brak\w* (mi )?sil|jestem zmeczon|wypalon=zniechecenie w-przemeczenie w-wytrwam
nie mam (juz )?sil\w* glosic|nie chce mi sie glosic|sluzb\w* (mnie )?nie cieszy|nikt nie slucha|obojetn\w* ludzi=w-zniechecenisluzba n-gorliwosc
boje sie glosic|strach\w* .*(glosic|drzwi)|wstydze sie glosic=w-strachgloszenie n-niesmialosc
(boje|martwi\w*|obawia\w*|niepokoj\w*) sie .*(dzieck|dziec|syn|cork|wnuk)=dzieci lek modlitwa
martwi\w* sie|zamartwi|niepokoj|stres=lek
nie zasluguj|jestem (do niczego|beznadziejn|gorsz)|bezwartosc|nic nie wart=w-wartosc wina w-kocha
(czy )?jehowa .*(kocha|przebaczy|wybaczy|slysz)|nie czuje .*jehow=w-kocha w-poupadku w-bezodpowiedzi
zgrzeszyl|zgrzeszylam|popelnil\w* (grzech|blad)|znowu upadl=w-poupadku w-wyznanie n-skrucha
wybacz|przebacz=przebaczanie
zranil|obrazil|urazil=w-wspolwyznawca przebaczanie jednosc
pokor|skromn=pokora n-skromnosc
cierpliw=wytrwalosc w-cierpliwosc
gniew|zlosc|denerw|wybuch=w-gniew n-panowanie pokojc
samotn|nikogo nie mam=samotnosc
wychow\w* dzieck|wychow\w* dziec|nastolat|dorasta=dzieci mlodzi
tesciow|tesc\b|dziadk=n-rodzina2
telefon|media spolecz|internet|gry komp|serial=rozrywka w-skupienie
brak\w* pieni|bezroboc|stracil\w* prac|kredyt|rachunk=w-finanse praca n-dlugi
stres\w* .*prac|nadgodzin|szef=praca w-przemeczenie
odszedl .*(syn|cork|mezu|maz|zon|brat|prawd|jehow)|(syn|cork|maz|zon|brat)\w* .*odszedl|wykluczon|usuniet\w* ze zboru=w-odszedl powrot
wrocic do (jehow|zbor)|nieczynn|od lat nie chodz=powrot
alkohol|pije\b|upi\w+ sie|pijan=n-alkohol nalogi
pal\w* (papieros|trawk|marihu)|rzucic palen|e papieros|vape=n-palenie nalogi
pornogr|nieczyst\w* mysl=w-pornografia pokusy
wmowic|obgad|plotk=w-plotki n-oszczerstwo
nie wiem co (robic|wybrac|zrobic)|jak podjac decyz|decyzj=w-decyzje n-madrosc
podziekow|dziekuj=n-wdziecznosc w-pochwaly
(jak )?(pochwal|docen)=w-pochwaly
(jak )?(zwrocic uwage|udziel\w* rad|skorygowac)=w-udzielanierad starsi
zwrocil\w* mi uwage|dostal\w* rade|skarcen=w-przyjmowanierad
odebra\w* (mi )?przywilej|strac\w* przywilej|juz nie jestem (starszym|sluga|pionier)=w-przywilej
porownuj=w-porownywanie n-zazdrosc
bog\w* dopuszcza|dlaczego .*cierpi=zarzuty n-nadzieja
wolny|bez meza|bez zony|nie mam (meza|zony)=n-stanwolny
nie odpowiada na (moje )?modlit|bog mnie nie slucha=w-bezodpowiedzi modlitwa
starosc|starzej|nie moge juz tyle=w-podeszlywiek choroba
rak\b|nowotw|chor\w+|choroj|szpital=choroba n-odpornosc`.split('\n').map(l => { const i = l.lastIndexOf('='); return [new RegExp('\\b(' + l.slice(0, i) + ')'), l.slice(i + 1).split(' ')]; });
const zycieDo = q => { const n = normS(q); return [...new Set(ZYCIE.filter(([x]) => x.test(n)).sort((a, b) => b[0].source.length - a[0].source.length).flatMap(x => x[1]))]; };
/* Szukanie po sensie. Zapytanie zamienia się na treści („głosił”, „rodzina”, „nie chciała”, „po śmierci”, „poznali prawdę”),
   a każda treść ma wiele sposobów wyrażenia. Myśl pasuje, gdy mówi o tym samym, choćby innymi słowami.
   Znak = oznacza całe słowo, a _ spację w wyrażeniu. */
const TRESCI = `glosi= glosil glosic glosze gloszen glosi_ swiadect swiadczyl swiadczyc opowiadal_o opowiada_o opowiadala_o opowiedzial_o opowiedziala_o rozmawial_o rozmawiala_o tlumaczyl wyjasnial opowiadal opowiadala mowil_o_jehow dzielil_sie_prawd dobra_nowin dobrej_nowin zanosil kaznodz sluzbie_polow zapukal
rodzin krewn blisk bliscy rodzic rodzenstw zona zony zone zonie maz= meza mezowi dzieci dziecko syn= syna synowi synow corka corki corke matka matki matke mama= mamy= mame= mamie= mamo= mamusi mamus ojciec ojca ojcu ojcem tata= taty= tate= tato= tacie= tatus brata= siostra= rodzenstw syna synem synami corce babci dziadk dziadek wnuk tesc tesci kuzyn wujek wuja ciotk ciocia domownik
ojciec ojca ojcu ojcem tata= taty= tate= tato= tacie= tatus tesc= tescia tesciem
mama= mamy= mame= mamie= mamo= mamusi matka matki matke matce tesciow
maz= meza mezowi mezem
zona= zony= zone= zonie=
doktor lekarz pielegniar chirurg
rak= raka= rakiem= raku= nowotw bialacz
krol krola krolem dyktator prezydent prezydenta minister wodz= wodza naczelnik burmistrz
sedzia sedziego sedziow sad= sadu sadem sadzie prokurator adwokat
budzi obudz wstaw lozk lozek zaspal budzik wstac wstal
nie_chcial nie_chciel nie_chce sprzeciw przeciwn niechet obojetn odrzuc nie_sluch nie_interes nie_byl_zainteres nie_byla_zainteres nie_przyjm nie_przyjal nie_przyjel wczesniej_im_przeciw wysmiew wysmial drwi szydz wrog zloscil gniewal zabranial zabronil nie_pozwal opor= oporu
smierc zmarl umarl umier umrzec umarly_ smiertel_chor przed_smierci przy_lozku pogrzeb zginal zginela zgineli odszedl_na_zawsze nie_dozyl nie_doczekal osieroc wdow zabito zamordow stracono rozstrzel straci_zyci stracil_zyci
poznal_prawd poznala_prawd poznali_prawd poznaly_prawd przyjal_prawd przyjela_prawd przyjeli_prawd przyjac_prawd przyszli_do_prawd ochrzci ochrzcz chrzest chrztu chrztem zostal_swiadk zostala_swiadk zostali_swiadk zostaly_swiadk jest_swiadk sa_swiadk sluza_jehow sluzy_jehow w_prawdzie zaczal_studiow zaczela_studiow zaczeli_studiow poprosil_o_studium poprosili_o_studium poprosila_o_studium zgodzil_sie_na_studium zgodzila_sie_na_studium zgodzili_sie_na_studium przyszli_na_zebran przyszedl_na_zebran przyszla_na_zebran nawroc oddal_sie_jehow oddali_sie_jehow
wrocil_do_jehow wrocila_do_jehow wrocil_do_zboru wrocila_do_zboru wrocil_do_prawd przylaczon przywrocon nieczynn odszedl_od_prawd odeszla_od_prawd odszedl_od_jehow odszedl_ze_zboru wrocic_do_jehow powrot_do_jehow oddalil_sie marnotrawn
wiezien wiezieni wiezniow uwiezion uwiezien areszt cela= celi= celach oboz= obozu obozie obozach zeslan zeslal lagier lagr wyrok skazan zakratam krat=
przesladow bili= pobil pobito bito= tortur przesluch policj gestapo kgb zandarm ss= zakaz= zakazu zakazem naziz nazis komunist
szkol uczen uczni nauczyciel klas= klasa klasie klasy lekcj uniwers studia= studiach kolezank koledz kolega kolegow rowiesni
prac= praca pracy prace pracowal pracodawc szef szefow kierownik firm zatrudn zwolni etat zawod= zawodu zarobk
pieniadz pieniedz bogat bogact majat zarobi zarabia dlug= dlugi dlugow bied= bieda biedn ubog ubost finans kredyt oszczedn
chorob choro choruj chory chora chorzy rak= raka= rakiem= nowotw bialacz wada_serc wada= szpital lekarz doktor operacj leczen diagnoz niepelnospr wozk wozek paraliz sparaliz kalek niewidom gluch udar= udaru zawal
krew= krwi= transfuz
depres przygneb zalam rozpacz smut= smutek smutn plaka placz lzy= lzami zniechec bezsens chcial_umrzec chciala_umrzec samoboj odebrac_sobie_zyci nie_chcial_zyc nie_chciala_zyc stracil_nadziej
samotn sam= sama= daleko_od_rodzin z_dala_od_rodzin tesknil tesknila opuszczon odizol nikogo_nie_mial nikogo_nie_miala
starsz_wiek podeszly podeszlym sedziw starosc staruszk staruszek emeryt 70= 75= 80= 85= 90= 95= latka= osiemdziesiec dziewiecdziesiec siedemdziesiec siwizn
dziewczynk dziewczyn corka= corke= coreczk synek synka chlopiec chlopca chlopcu chlopczyk dziecko dzieci= malec malutk maly_chlop letnia_dziew letni_chlop przedszkol siedmiolet osmiolet dziewieciolet dziesieciolet szesciolet pieciolet
chlopak chlopaka dziewczyn mlody= mloda= mlodzi= mlodziez dziewietnastolet nastolat mlodzien siedemnastolet szesnastolet pietnastolet osiemnastolet dwudziestolet
malzen wspolmalz rozwod rozwiesc rozstal separacj klocili_sie pogodzili_sie zdrad zdradzil cudzol
klotni klocil klocila konflikt nieporozum spor= sporu poroznil pogodzic pogodzil pojedna obrazil obrazen urazil urazon
przebacz wybacz darowal przepros objal_go objela_go zapomnial_o_uraz
alkohol pijan pijak pil= upija narkot narkom heroin kokain nalog uzalezn papieros palil= palila= palic= palen tyton hazard
gang gangster przestep zlodziej kradl kradzie bandyt morderc bron= broni= pistolet rewolwer napad rabus wlaman
wojn zolnierz ss= wodz= dyktator wojsk armi front= froncie bomb bombard partyzant mundur karabin sluzba_wojskow neutraln
glod= glodu glodn glodow jedzen chleb= chleba pieczyw zywnosc ryz= ryzu maki= mak= pustej_spizarn nie_mieli_co_jesc brakowalo_jedz zapas=
modlil modlila modlitw pomodli modlic modli_ prosil_jehow prosila_jehow blagal blaga
odpowiedz_na_modlitw wysluchal wysluchan tego_samego_dnia wlasnie_wtedy chwile_pozniej zadzwonil zapukal nagle
zebran sala_krolestwa sali_krolestwa sale_krolestwa zborow
kongres zgromadzeni
daleko pieszo szedl szla szli kilometr rower godzin_drog lodk lodzi podroz dzungl gor= gory= bagn
pionier pelnoczas misjonarz betel gilead tereny_oddalon
dom_betel biuro_oddzial biurze_oddzial drukar
list= listy= listow listem napisal_list napisala_list kartk kartec
telefon zadzwonil domofon przez_telefon
czasopism straznic broszur ksiazk ksiazecz traktat publikacj ulotk przebudzcie
znalazl= znalazla= znalezli= znaleziono smieci= smietnik smietnisk wyrzucil_do znalazl_na znalazla_na znaleziona znaleziony
biblia biblie biblii pismo_swiete pisma_swietego ewangeli
ksiadz ksiedza ksiedzu ksiezy pop= popa= popi= duchown pastor kaplan zakonnic zakonnik mnich biskup proboszcz papiez kosciol kosciele klasztor zakon=
ikona= ikony= obraz= obrazy obrazk figur= figurk bozk bozek posag balwoch krzyz= krzyzyk rozaniec
demon duchy= duch_zmarl duch_przodk zjaw spiryt czary czarown wrozb szaman znachor magi= magia tarot horoskop talizman amulet
pomoc= pomogl pomagal pomogla pomogli wspar wspier opiekow zatroszcz zaopiekow odwiedzal odwiedzil przyniesli przynies
goscin zaprosil zaprosila zaprosz przyjal_pod_dach przyjeli_pod przenocow nocleg obiad kolacj poczest
prezent podarun podarowal datek datki ofiarowal wrzucil_do_skrzynk oddal_ostatni hojn szczodr
uczciw prawdomow oddal_portfel portfel zwrocil_pienia zwrocil_pienie nie_oszuk reszte= reszta=
dobre_wrazen wrazenie zauwazyl zauwazyla zauwazyli zaciekaw zaintryg postawa= postawe= zachowanie przyklad= wzor= wzorow
wiatr burz huragan powodz trzesien tsunami katastrof pozar kleska= kleski= cyklon tajfun
uratow ocal ocalil wybawi przezyl przezyla przezyli uszedl_z_zyc cudem uchroni ochroni
zaufal zaufan polegal polegan ufal ufala ufnosc ufa=
odwag odwazn nie_bal_sie nie_bala_sie smialo smialosc nieustrasz
bal_sie bala_sie bali_sie strach= strachu lek= leku= przestrasz niesmial wstydzil wstydzila trema
nie_poddal nie_poddala wytrwal wytrwale nie_zrezygn latami przez_lata po_wielu_latach po_latach cierpliw
zmienil zmienila zmienili zmiana= zerwal_z porzucil porzucila przestal_pic przestal_pal nowa_osobowosc przemian
radosc radosny szczesliw szczesci uradow cieszyl cieszyla rados
zmartwychwst wskrzes znow_zobacz zobaczy_ponownie spotkac_sie_z_ojc raju= raj= nowym_swiecie nowy_swiat
krzywd skrzywdz niesprawied oszukan oszczern pomowi oskarzon falszyw_oskar
przyjaci przyjazn przyjaciel przyjaciol zaprzyjazn
sasiad sasiedz sasiadk
niemy= gluchoniem jezyk_mig migow
cudzoziem imigrant obcokraj uchodzc emigr obcojezyczn innego_jezyk
rasa= rasow czarnosk biali= czarni= apartheid uprzedzen
nieznajom obcy= obcemu obca=
smial_sie smiech= smiesz zart zabawn dowcip rozbawi
slub= slubu slubie wesel narzeczon zareczyn
ciaz urodzil urodzila niemowl noworod poronien aborcj
wykluczon usuniet_ze_zboru usuniety usunieta usuniecie skruch zalowal zalowala
starszy_zboru starsi_zboru starszych_zboru nadzorc pasters odwiedzili_go_starsi wizyt_pasters`.split('\n').map(x => x.split(' ').map(p => p.replace(/_/g, ' ')));
/* Słowa, które w opisie szukanej myśli nic nie wnoszą. */
const PUSTE_Q = new Set('gdzie kiedy ktory ktora ktore ktorego ktorej ktorym jakis jakas jakies taki taka takie bylo byla byl byli jest ona ono oni one jego jej ich mu go po przed przez potem pozniej wszyscy wszystkich wszystko cala caly cale tam bo ale dopiero juz jeszcze takze rowniez chodzi szukam szukalem szukalam mysl mysli cos ktos o w z na do ze za od i a oraz albo lub gdy jak czy to ten ta tego tej tym te sie nie jeden jedna pewien pewna pewnego bardzo mial miala mieli majac zostal zostala zostali osoba osoby ludzie czlowiek jehowa jehowy jehowie historia opowiesc relacja sytuacja mowa opowiada swoj swoja swoje swojego swojej swojemu swoim swoich swoimi wtedy nawet tylko chcial chciala'.split(' '));
const SLABE_Q = new Set('brat brata bratu bratem bracia braci siostra siostry siostre siostrze swiadek swiadkowie swiadka'.split(' '));
const RODZAJ_Q = [[/^(doswiadczen|przezyc|przezyl)/, 'Doświadczenie'], [/^(przyklad|ilustrac|porownan)/, 'Przykład'], [/^(perl|perel)/, 'Perełka'], [/^(humor|zart|smieszn|zabawn)/, 'Humor'], [/^(przyslowi|powiedzeni|porzekad|wierszyk)/, 'Przysłowie']];
/* Krótka przerwa na ekran i klawiaturę. Zwykły zegar przeglądarka na telefonie potrafi wydłużyć do sekundy. */
let kanS = null; const oddechS = () => new Promise(r => { if (typeof document === 'undefined') return setTimeout(r); if (!kanS) { kanS = new MessageChannel(); kanS.L = []; kanS.port1.onmessage = () => kanS.L.shift()?.(); } kanS.L.push(r); kanS.port2.postMessage(0); });
const SZUK_ZN = {od: .35, pot: 1.3, bl: .95, max: 9, min: 2, wsz: .3, dl: 14, kd: .02, tem: .1, prog: .6, waga: 2.5}, ZRODLO_K = /\s*\([^()]*[„”][^()]*\)\s*↗?\s*$/;
const wzorT = p => { const cale = p.endsWith('='), q = p.replace(/=$/, ''); return new RegExp('(?:^|[^a-z0-9])' + q.replace(/ $/, '(?![a-z])').replace(/ /g, '[a-z]* ') + (cale ? '(?![a-z0-9])' : '')); };
const TRESCI_R = TRESCI.map(L => { const s = [], w = []; for (const p of L) if (p.includes(' ')) w.push(wzorT(p)); else s.push(p.endsWith('=') ? [p.slice(0, -1), true] : [p, false]); return {s, w, p: L.map(x => x.replace(/=$/, '')).filter(x => !x.includes(' '))}; });

/* Początek pytania, który nic nie mówi o temacie: „co Biblia mówi o tatuażach” to „tatuażach”. */
const NAZWY_S = new Map();
const PYTANIE_Q = /^(?:co (?:mówi )?biblia (?:mówi )?(?:o|na temat)|co (?:po)?wiedzieć|co (?:z)?robić,? (?:gdy|kiedy|jeśli)|co to (?:jest|znaczy)|kto to (?:jest|był)|jak (?:sobie )?(?:po)?radzić (?:sobie )?z|dlaczego|przykłady? (?:o|do)|ilustracj[aei] (?:o|do)|myśli? o|coś o|werset(?:y)? o|jak)\s+/i;

Object.assign(Silnik.prototype, {
  /* Rozkłada zapytanie na treści. Wyrażenia sprawdza najpierw, bo „poznali prawdę” znaczy więcej niż oba słowa osobno. */
  trescQ(q) {
    const n = normS(q).replace(/[^a-z0-9 ]+/g, ' ').replace(/ +/g, ' ').trim(), L = [], byl = new Set(); let r = ' ' + n + ' ', rodzaj = '';
    TRESCI_R.forEach((t, i) => { for (const w of t.w) { const m = w.exec(r); if (!m) continue; if (!byl.has(i)) { byl.add(i); L.push({i: [i], w: 1.25, r: []}); } } });
    for (const x of L) for (const w of TRESCI_R[x.i[0]].w) r = r.replace(new RegExp(w.source + '[a-z]*'), ' ');
    for (const s of r.match(/[a-z0-9]{2,}/g) || []) {
      const rq = RODZAJ_Q.find(x => x[0].test(s)); if (rq) { rodzaj = rq[1]; continue; } if (PUSTE_Q.has(s)) continue;
      const I = []; TRESCI_R.forEach((t, i) => { if (t.s.some(([p, c]) => c ? s === p : s.startsWith(p))) I.push(i); }); const nowe = I.filter(i => !byl.has(i)); const slabe = SLABE_Q.has(s);
      if (I.length && !nowe.length) { if (!slabe) L.find(x => x.i.includes(I[0]))?.r.push(pien(s)); continue; } if (!slabe) nowe.forEach(i => byl.add(i)); L.push({i: slabe ? [] : nowe, w: slabe ? .2 : 1, r: [pien(s)], poj: I.length ? [] : pojecia(s)});
    }
    return {L, rodzaj};
  },
  /* W których myślach jest dana treść. Zapamiętane, bo te same treści wracają przy każdej literze. */
  gdzieTresc(k, W, V) {
    if (this._gt?.W !== W) this._gt = {W, M: new Map()}; const M = this._gt.M; let S = M.get(k); if (S) return S; S = new Set(); const dod = f => { for (const [v, L] of V) if (f(v)) for (const l of L) S.add(l); };
    if (typeof k === 'number') { const t = TRESCI_R[k]; dod(v => t.s.some(([p, c]) => c ? v === p : v.startsWith(p))); if (t.w.length) for (const l of W) if (!S.has(l) && t.w.some(w => w.test(l.n))) S.add(l); }
    else if (k[0] === '#') { const P = POJECIA[+k.slice(1)].map(p => [p.replace(/^=|=$/g, ''), /=/.test(p)]).filter(p => !p[0].includes(' ')); dod(v => P.some(([p, c]) => c ? v === p : v.startsWith(p))); }
    else dod(v => v.startsWith(k) && (k.length > 3 || v.length <= k.length + 3)); if (M.size > 80) M.clear(); M.set(k, S); return S;
  },
  /* To samo wcześniej i po kawałku, żeby pisanie w polu się nie zacinało. Oddaje false, gdy ktoś już pisze dalej. */
  async grzejTresc(q, stop) {
    const {V, W} = this.spisSlow(); for (const i of new Set(this.trescQ(q).L.flatMap(t => t.i))) {
      const t = TRESCI_R[i]; if (!t.w.length || this._gt?.W === W && this._gt.M.has(i)) continue; const S = new Set(); for (const [v, L] of V) if (t.s.some(([p, c]) => c ? v === p : v.startsWith(p))) for (const l of L) S.add(l);
      for (let j = 0, k = performance.now(); j < W.length; j++) { if (!S.has(W[j]) && t.w.some(w => w.test(W[j].n))) S.add(W[j]); if (j % 500 === 499 && performance.now() - k > 12) { await oddechS(); if (stop()) return false; k = performance.now(); } }
      if (this._gt?.W !== W) this._gt = {W, M: new Map()}; this._gt.M.set(i, S);
    } return !stop();
  },
  szukajSensu(q, gal, bez = new Set(), ile = 60) {
    const {V, W} = this.spisSlow(), {L, rodzaj} = this.trescQ(q); if (!L.some(t => t.w >= 1)) return {W: [], pods: []}; const N = W.length, P = new Map(); let suma = 0;
    L.forEach((t, j) => {
      const zb = [], wl = new Set(), idf = S => Math.min(8, Math.log(1 + N / S.size) + .6); for (const r of t.r) for (const l of this.gdzieTresc(r, W, V)) wl.add(l); if (wl.size) zb.push([wl, 1]); for (const i of t.i) zb.push([this.gdzieTresc(i, W, V), .85]); for (const p of t.poj || []) zb.push([this.gdzieTresc(p, W, V), .6]);
      const wsz = new Set(); for (const [S] of zb) for (const l of S) wsz.add(l); if (!wsz.size) return; const waga = t.w * idf(wsz), wWl = wl.size ? Math.max(1, Math.min(1.7, idf(wl) / idf(wsz))) : 1; suma += waga;
      for (const l of wsz) { let x = 0; for (const [S, w] of zb) if (w > x && S.has(l)) x = w; let a = P.get(l); if (!a) P.set(l, a = [0, 0]); a[0] += waga * (x === 1 ? wWl : x); if (t.w >= 1) a[1]++; }
    });
    const mocne = L.filter(t => t.w >= 1).length, min = mocne < 3 ? mocne : mocne < 5 ? Math.ceil(mocne * .6) : Math.ceil(mocne * .5), wy = [], byl = new Set();
    for (const [l, [s, k]] of P) { if (k < min || gal && l.g !== gal || bez.has(l.n) || l.x.length < 25 || l.x.length > 1500) continue; let p = s / suma; p *= .6 + .4 * k / mocne; if (rodzaj) p *= rodzajM(l) === rodzaj ? 1.25 : .8; p *= 1 / (1 + Math.max(0, l.x.length - 320) / 700); wy.push([l, p]); }
    wy.sort((a, b) => b[1] - a[1]); const prog = (wy[0]?.[1] || 0) * .68, R = []; for (const [l, p] of wy) { if (p < prog || R.length >= ile) break; if (!byl.has(l.n)) { byl.add(l.n); R.push([l, p]); } else R.push([l, p]); }
    return {W: R, pods: [...new Set(L.filter(t => t.w >= 1).flatMap(t => [...t.r, ...t.i.flatMap(i => TRESCI_R[i].p)]))].filter(x => x && x.length > 2)};
  },
  /* Myśli z innych tematów, które pasują też tutaj. Lista powstaje przy układaniu kopii, a tu zostaje to, co nadal gdzieś jest i czego w tym temacie jeszcze nie ma. */
  tezT(gal) {
    const L = this.meta('tez')?.T[gal]; if (!L) return []; const M = new Map(), S = new Set(L.map(x => x[2])), tu = new Set(); for (const l of this.spisSlow().W) if (S.has(l.x)) { if (l.g === gal) tu.add(l.x); else if (!M.has(l.g + l.x)) M.set(l.g + l.x, l); }
    return L.filter(x => !tu.has(x[2])).map(x => M.get(x[0] + x[2])).filter(Boolean).map(l => ({guid: l.st, gal: l.g, tekst: l.x, temat: this._gal.get(l.g)?.nazwa || '', pod: l.pod}));
  },
  /* ---- szukanie po znaczeniu słów (plik slowa.bin) ---- */
  /* Numery znanych słów w każdej myśli. Liczy się raz, po kawałku, a potem tylko dla nowych i zmienionych myśli. */
  *liczSlowaZ() {
    const {W} = this.spisSlow(); if (this._szI?.W === W) return this._szI; const C = this._szC ||= new Map(), I = this._wek.i, L = []; let nr = 0;
    for (const l of W) { if (l.g === 'w-ulubione' || l.x.length < 25 || l.x.length > 1500) continue; let k = C.get(l.x); if (!k) { if (++nr % 40 === 0) yield; const S = new Set(); for (const t of slowaPL(l.x.replace(ZRODLO_K, ''))) { const i = I.get(t); if (i !== undefined) S.add(i); } C.set(l.x, k = Int32Array.from(S)); } L.push([l, k]); }
    return this._szI = {W, L};
  },
  async slowaZ(stop = () => false, ile = 12) { const g = this.liczSlowaZ(); for (;;) { const k = performance.now() + ile; while (performance.now() < k) if (g.next().done) return true; await oddechS(); if (stop()) return false; } },
  /* Każde wpisane słowo: jak bliskie znaczeniem jest mu każde znane słowo, i ile waży (rzadkie więcej). */
  pytZ(q) {
    const Z = this._wek, U = SZUK_ZN; if (!Z) return null; if (this._pz?.q === q && this._pz.Z === Z) return this._pz; const Q = new Map();
    for (const w of q.toLowerCase().match(/[\p{L}]{3,}/gu) || []) { const n = normS(w); if (PUSTE_Q.has(n)) continue; const t = slowaPL(w)[0], i = t && (Z.i.get(t) ?? Z.bz.get(normS(t))); if (i !== undefined && t) Q.set(i, SLABE_Q.has(n) ? .25 : 1); }
    const T = [], {dim, v, w: wg} = Z, n = Z.sl.length; let suma = 0;
    for (const [a, waga] of Q) {
      const oa = a * dim, B = new Float32Array(n); let qa = 0; for (let d = 0; d < dim; d++) qa += v[oa + d] ** 2;
      for (let i = 0; i < n; i++) { let s = 0, o = i * dim; for (let d = 0; d < dim; d++) s += v[oa + d] * v[o + d]; const c = s / qa; B[i] = c <= U.od ? 0 : ((c - U.od) / (1 - U.od)) ** U.pot * U.bl; } B[a] = 1;
      const w = waga * Math.min(U.max, -Math.log(Math.max(1e-6, (255 / wg[a] - 1) / 2000 + 2e-5)) - U.min); if (w > 0) { T.push([B, w]); suma += w; }
    }
    return this._pz = {q, Z, T, suma};
  },
  /* Myśl dostaje za każde wpisane słowo najlepszą bliskość spośród swoich słów. k: numery słów myśli. */
  ocenaZ({T, suma}, k) { const U = SZUK_ZN; let s = 0, m = 1; for (const [B, w] of T) { let x = 0; for (let i = 0; i < k.length; i++) if (B[k[i]] > x) x = B[k[i]]; s += w * x; if (x < m) m = x; } return s / suma * (1 + U.wsz * m) / (1 + Math.max(0, k.length - U.dl) * U.kd); },
  numeryZ(t) { const I = this._wek.i; return [...new Set(slowaPL(t))].map(x => I.get(x)).filter(x => x !== undefined); },
  szukajZnaczen(q, gal, bez = new Set(), ile = 40) {
    const P = this.pytZ(q), U = SZUK_ZN; if (!P?.T?.length) return []; let I; for (const g = this.liczSlowaZ(); ;) { const x = g.next(); if (x.done) { I = x.value; break; } }
    const N = new Map(), wy = []; for (const [l, k] of I.L) { if (gal && l.g !== gal || bez.has(l.n)) continue; let s = this.ocenaZ(P, k); if (s < .3) continue; const kn = l.g + '|' + l.pod; let z = N.get(kn); if (z === undefined) { z = 0; const L = this.numeryZ((this._gal.get(l.g)?.nazwa || '') + ' ' + l.pod); for (const [B, w] of P.T) { let x = 0; for (const i of L) if (B[i] > x) x = B[i]; z += w * x; } N.set(kn, z = U.tem * z / P.suma); } wy.push([l, s + z, k]); }
    wy.sort((x, y) => y[1] - x[1]); const prog = Math.max(.42, (wy[0]?.[1] || 0) * U.prog), R = [], M = new Set(); for (const x of wy) { if (x[1] < prog) break; if (!M.has(x[0].n)) { if (M.size >= ile) break; M.add(x[0].n); } R.push(x); } return R;
  },
  /* Oba sposoby razem: wygrywa myśl, która jest wysoko na obu listach. Oddaje też słowa do podkreślenia. */
  sensRazem(q, gal, bez, ile) {
    const a = this.szukajSensu(q, gal, bez, ile), b = this.szukajZnaczen(q, gal, bez, ile); if (!b.length) return a; const O = new Map(), L = new Map(), dod = (W, waga) => { let i = -1; const byl = new Set(); for (const [l] of W) { if (!byl.has(l.n)) { byl.add(l.n); i++; } const x = L.get(l.n); if (x) { if (!x.includes(l)) x.push(l); } else L.set(l.n, [l]); if (byl.size === i + 1 && !O.get(l.n)?.has(waga)) (O.get(l.n) || O.set(l.n, new Map()).get(l.n)).set(waga, 1 / (8 + i)); } };
    dod(a.W, 1); dod(b, SZUK_ZN.waga); const wy = [...O].map(([n, M]) => [n, [...M].reduce((s, [w, x]) => s + w * x, 0)]).sort((x, y) => y[1] - x[1]).slice(0, ile), pods = new Set(), P = this.pytZ(q), Z = this._wek; for (const [, , k] of b.slice(0, 40)) for (const [B] of P.T) { let x = .5, n = -1; for (const i of k) if (B[i] > x) { x = B[i]; n = i; } if (n >= 0) pods.add(normS(Z.sl[n])); }
    return {W: wy.flatMap(([n, p]) => L.get(n).map(l => [l, p])), pods: [...new Set([...a.pods, ...pods])]};
  },
  /* Do pola „Szukaj”: myśli, które mówią o tym samym innymi słowami. Liczy się osobno, po krótkiej przerwie w pisaniu, żeby pole nie zwalniało. */
  szukajInaczej(q, gal, w) {
    if (/["„”]/.test(q) || /\d\s*$/.test(q) || w.popr && slowa(q).length < 2 || (w.T || []).length < 2 && w.mysli.length > 9) return {sens: [], podsS: []};
    const s = this.sensRazem(q, gal, new Set((w.luzne ? [] : [...w.mysli, ...(w.czesc || [])]).map(m => normS(m.tekst))), 30), M = new Map(), naz = g => ({id: g, nazwa: this._gal.get(g)?.nazwa || '', strona: this.stronaT(g)});
    for (const [l, p] of s.W) { const x = M.get(l.n); if (x) { if (x.temat.id !== l.g && !x.tez.some(t => t.id === l.g)) x.tez.push(naz(l.g)); } else M.set(l.n, {guid: l.st, gal: l.g, tekst: l.x, sekcja: l.sek, pod: l.pod, p, tez: [], temat: naz(l.g)}); }
    const sens = [...M.values()]; return {sens, podsS: s.pods, ...(gal ? {} : {tematy: this.tematyDo(w.T, [...(w.luzne ? [] : w.mysli), ...sens, ...(w.czesc || [])])})};
  },
  /* Pole „Szukaj”: myśli, a do tego tematy i ich części, w których jest odpowiedź. */
  szukajE(q0, gal) {
    const P = this._pis, zle = /["„”]/.test(q0), q = !P || zle ? q0 : q0.replace(/\p{L}{4,}/gu, (x, i) => { const y = P.popraw(x.toLowerCase()); return y && Pisownia.fold(y) !== Pisownia.fold(x) && !this.znaneQ(x) ? y : x; }), lit = q !== q0;
    this._zyc = gal || zle ? [] : zycieDo(q); const w = this.szukajE0(q, gal); return lit ? {...w, popr: q, q} : w;
  },
  /* Słowo, które naprawdę jest w myślach albo w nazwie tematu, nie jest literówką. */
  znaneQ(x) { const n = normS(x); return this.spisSlow().V.has(n) || [...this._gal.values()].some(g => normS(g.nazwa).includes(n)); },
  szukajE0(q, gal) {
    const W = q => this.szukajMysli(q, gal); let w = W(q); if (/["„”]/.test(q)) return w;
    if (!w.mysli.length) { const l = q.replace(/(^|\s)(\d{1,3}?)((?:\d{3})+)(?=\s|$)/g, (_, a, b, c) => a + '„' + b + c.replace(/\d{3}/g, ' $&') + '”'); if (l !== q) { const x = W(l); if (x.mysli.length) w = {...x, T: slowa(q).map(r => ({r, b: [], w: 1}))}; } }
    const k = q.replace(PYTANIE_Q, '').trim(); if (k && k !== q.trim() && (w.luzne || w.mysli.length < 10)) { const x = W(k); if (x.mysli.length && !x.luzne) { const B = new Set(w.luzne ? [] : w.mysli.map(m => m.tekst)); w = {...x, mysli: [...(w.luzne ? [] : w.mysli), ...x.mysli.filter(m => !B.has(m.tekst))]}; } }
    if (w.T && !gal) { w.tematy = this.tematyDo(w.T, [...w.mysli, ...(w.czesc || [])]); w.czesci = this.czesciDo(w.T); } return w;
  },
  /* Temat pasuje, gdy ma szukane słowo w nazwie albo gdy to w nim zebrały się najlepsze myśli. */
  tematyDo(T = [], M = []) {
    const suma = T.reduce((a, t) => a + t.w, 0) || 1, U = new Map(); let raz = 0; M.slice(0, 40).forEach((m, i) => { const x = 1 / (1 + i / 8); raz += x; for (const [t, k] of [[m.temat, 1], ...m.tez.map(t => [t, .6])]) U.set(t.id, (U.get(t.id) || 0) + x * k); });
    const O = []; for (const g of this._gal.values()) {
      const st = this.stronaT(g.id); if (!st || g.id === 'sprawy' || g.id === 'potrzeby' || g.id === 'w-ulubione') continue; const S = NAZWY_S.get(g.nazwa) || NAZWY_S.set(g.nazwa, slowa(g.nazwa).map(v => [v, pien(v)])).get(g.nazwa), ma = (L, r) => L.some(([v, p]) => v.startsWith(r) || p.length > 4 && r.startsWith(p));
      let n = 0; for (const t of T) if (ma(S, t.r)) n += t.w; else if (t.b.some(b => ma(S, b))) n += t.w * .4; n /= suma; const u = M.length > 2 ? (U.get(g.id) || 0) / raz : 0; if (n > .99 || n > .24 && (u > .03 || g.pien === 'postacie') || u > .16) O.push([g, n * (1 + .4 / S.length) + u * 1.3, st]);
    }
    O.sort((a, b) => b[1] - a[1]); const wl = O.filter(x => x[1] > O[0][1] * .3).map(([g, , strona]) => ({id: g.id, nazwa: g.nazwa, strona})), zy = (this._zyc || []).map(id => this._gal.get(id)).filter(g => g && this.stronaT(g.id)).slice(0, 3).map(g => ({id: g.id, nazwa: g.nazwa, strona: this.stronaT(g.id)}));
    return [...zy, ...wl].filter((x, i, L) => L.findIndex(y => y.id === x.id) === i).slice(0, 5);
  },
  /* Śródtytuły w tematach, które mówią dokładnie o tym. */
  czesciDo(T) {
    if (!T.length) return []; const {W} = this.spisSlow(); let I = this._cze;
    if (I?.W !== W) { const M = new Map(); for (const l of W) { if (!l.pod || l.g === 'potrzeby' || l.g === 'w-ulubione') continue; const k = l.g + '|' + l.sek + '|' + l.pod, x = M.get(k); if (x) x.ile++; else M.set(k, {id: l.g, temat: this._gal.get(l.g)?.nazwa || '', pod: l.pod, sek: l.sek, ile: 1, P: [...l.wp], N: [...l.wt]}); } I = this._cze = {W, L: [...M.values()].filter(x => x.ile > 1)}; }
    const ma = (S, t) => S.some(v => v.startsWith(t.r)), O = []; for (const x of I.L) { let n = 0; if (T.every(t => ma(x.P, t) ? ++n : ma(x.N, t)) && n) O.push({...x, p: n / x.P.length}); }
    return O.sort((a, b) => b.p - a.p || b.ile - a.ile).filter((x, i, L) => L.findIndex(y => y.id === x.id && normS(y.pod) === normS(x.pod)) === i).slice(0, 4);
  }
});
