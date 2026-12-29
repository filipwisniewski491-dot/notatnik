'use strict';
/* „Ożyw ten akapit”: pokazuje, co w akapicie jest zbyt ogólne, i daje wzory z miejscem na własne słowa. Działa bez internetu.
   Słowo ogólne: [jak je znaleźć, mianownik, dopełniacz, narzędnik, rodzaj (m, k, n, l), co zapytać, żeby zobaczyć obraz]. */
const OZ_SL = [
  [/mi[łl]o[śs][ćc](?!\p{L})|mi[łl]o[śs]ci/u, 'miłość', 'miłości', 'miłością', 'k', 'Kto komu coś zrobił? Co przyniósł, co powiedział, z czego zrezygnował?'],
  [/(?<!nie)cierpliwo[śs]/u, 'cierpliwość', 'cierpliwości', 'cierpliwością', 'k', 'Ile razy ktoś powtórzył to samo spokojnym głosem? Na co czekał?'],
  [/pokor[aęyo]/u, 'pokora', 'pokory', 'pokorą', 'k', 'Kto pierwszy przeprosił? Kto wziął miotłę, choć nikt nie patrzył?'],
  [/wiar[aęyo]|wierze(?!ń)/u, 'wiara', 'wiary', 'wiarą', 'k', 'Co ktoś zrobił, zanim zobaczył wynik?'],
  [/rado[śs][ćc]|rado[śs]ci/u, 'radość', 'radości', 'radością', 'k', 'Co widać na twarzy? Kto zaczął nucić przy zmywaniu?'],
  [/odwag[aięo]|odwagą/u, 'odwaga', 'odwagi', 'odwagą', 'k', 'Komu drżały ręce, a i tak zadzwonił do drzwi?'],
  [/wdzi[ęe]czno[śs]/u, 'wdzięczność', 'wdzięczności', 'wdzięcznością', 'k', 'Komu, za co i jakimi słowami ktoś podziękował?'],
  [/nadziej/u, 'nadzieja', 'nadziei', 'nadzieją', 'k', 'Co zobaczysz pierwszego ranka w nowym świecie?'],
  [/pok[óo]j(?!\p{L})|pokoju|pokojem/u, 'pokój', 'pokoju', 'pokojem', 'm', 'Kto pierwszy podszedł i co powiedział?'],
  [/życzliwo[śs]/u, 'życzliwość', 'życzliwości', 'życzliwością', 'k', 'Jaki drobny gest: krzesło, herbata, telefon?'],
  [/wytrwało[śs]|wytrwani/u, 'wytrwałość', 'wytrwałości', 'wytrwałością', 'k', 'Który to był raz? Co było najtrudniejsze o szóstej rano?'],
  [/zaufani/u, 'zaufanie', 'zaufania', 'zaufaniem', 'n', 'Co ktoś puścił z rąk, choć się bał?'],
  [/przebacz|wybacz/u, 'przebaczenie', 'przebaczenia', 'przebaczeniem', 'n', 'Co dokładnie ktoś darował? Jak wyglądało następne „cześć”?'],
  [/pos[łl]usze[ńn]stw/u, 'posłuszeństwo', 'posłuszeństwa', 'posłuszeństwem', 'n', 'Co ktoś zrobił od razu, choć nie rozumiał po co?'],
  [/lojalno[śs]/u, 'lojalność', 'lojalności', 'lojalnością', 'k', 'Kto został, gdy inni wyszli?'],
  [/gorliwo[śs]/u, 'gorliwość', 'gorliwości', 'gorliwością', 'k', 'Kto zadzwonił do jeszcze jednych drzwi?'],
  [/jedno[śs][ćc]|jedno[śs]ci/u, 'jedność', 'jedności', 'jednością', 'k', 'Kto siedzi obok kogo, choć wszystko ich różni?'],
  [/uczciwo[śs]/u, 'uczciwość', 'uczciwości', 'uczciwością', 'k', 'Kto oddał resztę, której nikt nie liczył?'],
  [/[łl]agodno[śs]/u, 'łagodność', 'łagodności', 'łagodnością', 'k', 'Jakim tonem? Co mógł powiedzieć, a nie powiedział?'],
  [/m[ąa]dro[śs]/u, 'mądrość', 'mądrości', 'mądrością', 'k', 'Przed czym ktoś się zatrzymał i dlaczego?'],
  [/hojno[śs]|szczodro[śs]/u, 'szczodrość', 'szczodrości', 'szczodrością', 'k', 'Co ktoś oddał, a co mu zostało?'],
  [/go[śs]cinno[śs]/u, 'gościnność', 'gościnności', 'gościnnością', 'k', 'Co stało na stole? Kto dostał najlepsze krzesło?'],
  [/wsp[óo][łl]czuci/u, 'współczucie', 'współczucia', 'współczuciem', 'n', 'Kto usiadł obok i nic nie mówił?'],
  [/dobro[ćc]/u, 'dobroć', 'dobroci', 'dobrocią', 'k', 'Kto pomógł, zanim ktoś poprosił?'],
  [/samokontrol|panowani\p{L}* nad sob/u, 'panowanie nad sobą', 'panowania nad sobą', 'panowaniem nad sobą', 'n', 'Kto wyszedł z kuchni, zanim odpowiedział?'],
  [/pych[aęyi]|pychą|dum[aęyn]/u, 'pycha', 'pychy', 'pychą', 'k', 'Kto nie umiał powiedzieć „nie wiem”?'],
  [/gniew/u, 'gniew', 'gniewu', 'gniewem', 'm', 'Co trzasnęło? Czyj głos było słychać przez ścianę?'],
  [/zazdro[śs]/u, 'zazdrość', 'zazdrości', 'zazdrością', 'k', 'Na co ktoś patrzył w cudzym oknie albo telefonie?'],
  [/strach|l[ęe]k(?!a|c)|obaw/u, 'strach', 'strachu', 'strachem', 'm', 'Co robi ciało? Suche usta, zimne ręce, wzrok na zegarku?'],
  [/niepok[óo]j|zamartwi|zmartwi/u, 'zmartwienie', 'zmartwienia', 'zmartwieniem', 'n', 'O której w nocy ktoś patrzy w sufit i o czym myśli?'],
  [/samotno[śs]/u, 'samotność', 'samotności', 'samotnością', 'k', 'Ile talerzy stoi na stole? Od kiedy telefon milczy?'],
  [/zniech[ęe]c/u, 'zniechęcenie', 'zniechęcenia', 'zniechęceniem', 'n', 'Czego ktoś już nie robi, a kiedyś robił z radością?'],
  [/smutek|smutk|smutn/u, 'smutek', 'smutku', 'smutkiem', 'm', 'Czyje krzesło jest puste? Co leży nietknięte?'],
  [/b[óo]l(?!sz)|cierpieni/u, 'cierpienie', 'cierpienia', 'cierpieniem', 'n', 'Czego ta osoba nie może dziś zrobić?'],
  [/materializm|pieni[ąa]d|bogactw/u, 'pieniądz', 'pieniądza', 'pieniądzem', 'm', 'Co ktoś kupił i ile dni się z tego cieszył?'],
  [/s[łl]u[żz]b[aęyo]|służbą/u, 'służba', 'służby', 'służbą', 'k', 'Która ulica, która godzina, jaka pogoda? Kto otworzył?'],
  [/g[łl]oszeni/u, 'głoszenie', 'głoszenia', 'głoszeniem', 'n', 'Kto otworzył drzwi i jakie były pierwsze słowa?'],
  [/studium|studiowani/u, 'studium', 'studium', 'studium', 'n', 'Gdzie leży Biblia? O której ją otwierasz?'],
  [/modlitw|modli[ćcmłls]/u, 'modlitwa', 'modlitwy', 'modlitwą', 'k', 'Jakie jedno zdanie ktoś powiedział Jehowie i gdzie wtedy był?'],
  [/zebrani/u, 'zebranie', 'zebrania', 'zebraniem', 'n', 'Kto stoi przy drzwiach? Co dzieje się pięć minut przed?'],
  [/przyja[źz][ńn]|przyja[źz]ni/u, 'przyjaźń', 'przyjaźni', 'przyjaźnią', 'k', 'Do kogo można zadzwonić o drugiej w nocy?'],
  [/post[ęe]p/u, 'postęp', 'postępu', 'postępem', 'm', 'Co ktoś umie dziś, a pół roku temu nie umiał?'],
  [/b[łl][ąa]d(?!z)|b[łl][ęe]d/u, 'błąd', 'błędu', 'błędem', 'm', 'Co dokładnie poszło źle i co było słychać tuż potem?'],
  [/obowi[ąa]z/u, 'obowiązek', 'obowiązku', 'obowiązkiem', 'm', 'Co trzeba zrobić, kiedy i kto na to czeka?']
];
const OZ_F = {m: ['umiał', 'powiedziałby', 'zaczyna się', 'niego', 'nim'], k: ['umiała', 'powiedziałaby', 'zaczyna się', 'niej', 'nią'], n: ['umiało', 'powiedziałoby', 'zaczyna się', 'niego', 'nim']};
const ozD = s => s[0].toUpperCase() + s.slice(1);
/* Co jest w akapicie: długie zdania, słowa ogólne, brak pytania, brak obrazu, polecenia, zdania bez ruchu. */
function ozywAnaliza(t) {
  const Z = t.replace(/\s+/g, ' ').split(/(?<=[.!?…]["”]?)\s+(?=[\p{Lu}„"])/u).filter(z => ileSlow(z)), m = t.toLowerCase(), sl = OZ_SL.map(x => [x, m.search(new RegExp('(?<!\\p{L})(?:' + x[0].source + ')', 'u'))]).filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  const R = {sl, dlugie: Z.filter(z => ileSlow(z) > 24), pyt: /\?/.test(t), obraz: /(?<!\p{L})(jak gdyby|niczym|wyobraź|jest jak|są jak|jakby|zobacz)(?!\p{L})/iu.test(t), kaz: m.match(/(?<!\p{L})(powinni\p{L}*|powinien|powinna|musimy|musisz|należy|trzeba|starajmy się|pamiętajmy)(?!\p{L})/u)?.[0] || '', jest: (m.match(/(?<!\p{L})(jest|są|był|była|było|były|ma|mają|miał|miała)(?!\p{L})/gu) || []).length, liczba: /\d{3,}|tysi|milion/u.test(m), zdan: Z.length};
  return R;
}
/* Wzory: [nazwa figury, na ile pasuje, tekst]. Trzy kropki to miejsce na własne słowa. */
function ozywWzory(a) {
  const s = a.sl[0], W = [], d = (n, k, t) => W.push({n, k, t});
  if (s) {
    const [, mi, dop, nar, r] = s, f = OZ_F[r], M = ozD(mi);
    d('Porównanie', a.obraz ? 2 : 6, `${M} jest jak …, bo jedno i drugie …`);
    d('Personifikacja', 3, `Gdyby ${mi} ${f[0]} mówić, ${f[1]}: „…”.`);
    d('Konkret zamiast ogólnika', 5, `Po czym poznać ${{k: mi.replace(/a(?= |$)/, 'ę'), m: mi, n: mi}[r]}? Po tym, że …`);
    d('Kontrast', 4, `Bez ${dop} …. ${/^(s[tłmp]|z[mn]|szcz|ws)/.test(nar) ? 'Ze' : 'Z'} ${nar} …`);
    d('Metafora', 3, `${M} to …. Krótko mówiąc: …`);
    d('Co to nie jest', 3, `${M} to nie …. To …`);
    d('Początek od małej rzeczy', 3, `${M} ${f[2]} od …. Nie od wielkich słów, tylko od …`);
    if (mi === 'pokój') { W.length = 0; d('Konkret zamiast ogólnika', 5, 'Po czym poznać, że znowu jest pokój? Po tym, że …'); d('Kontrast', 4, 'Wczoraj …. Dziś …. A wystarczyło jedno: …'); }
  }
  d('Pytanie do sali', a.pyt ? 1 : 5, 'Kiedy ostatni raz …? A gdyby dziś …?');
  d('Obraz z życia', a.obraz ? 2 : 5, 'Jest …, godzina …. Ktoś …. I wtedy …');
  if (a.kaz) d('Pytanie zamiast polecenia', 7, 'Co by się zmieniło, gdybyśmy …? Może …');
  if (a.dlugie.length) d('Krótkie zdanie po długim', 5, '…. I tyle.');
  if (a.liczba) d('Liczba zamieniona w obraz', 7, 'To tyle, co …. Wyobraź sobie: …');
  d('Zarzut i odpowiedź', 2.5, 'Może ktoś myśli: „…”. Rozumiem. Ale …');
  d('Dwie drogi', 2.5, 'Mogę … albo mogę …. Dziś wybieram …');
  d('Od mniejszego do większego', 2, 'Skoro zwykły … potrafi …, to o ileż bardziej Jehowa …');
  d('Trzy kroki', 2, 'Najpierw …. Potem …. A na końcu tylko …');
  d('Rozmowa z samym sobą', 2, 'Myślę sobie: „…”. A po chwili: „…”.');
  return W.map((w, i) => ({...w, i})).sort((x, y) => y.k - x.k || x.i - y.i);
}
async function ozywAkapit() {
  const k = zywa(), b = k && kursorB(k), t = b ? b.textContent.replace(/\s+/g, ' ').trim() : ''; if (ileSlow(t) < (jestNag(b) ? 9 : 4)) return dymek('Postaw kursor w akapicie, który chcesz ożywić.');
  const M = mowa, a = ozywAnaliza(t), W = ozywWzory(a), S = silnik.pomysly([{t, n: ''}], M.tytul, {nie: new Set(M.nie.map(normS)), razem: 6, rodz: {Figura: 3, 'Porównanie': 2, Ciekawostka: 0, 'Słowo': 0, Humor: 1, Historia: 0, Opowiastka: 0, 'Przysłowie': 1, 'Dla dzieci': 0, 'Wstęp': 0}})[0]; let od = 0;
  const co = [...a.dlugie.slice(0, 2).map(z => ['Długie zdanie, podziel je na dwa', `„${z.split(' ').slice(0, 9).join(' ')}…” (${ileSlow(z)} słów)`]), ...a.sl.slice(0, 3).map(s => [`„${ozD(s[1])}” to słowo ogólne`, s[5]]), ...(a.kaz ? [[`„${ozD(a.kaz)}” brzmi jak polecenie`, 'Zapytaj albo pokaż, jak ktoś to zrobił.']] : []), ...(!a.pyt && a.zdan > 2 ? [['Nie ma tu żadnego pytania', 'Jedno pytanie i chwila ciszy budzą salę.']] : []), ...(a.jest > 3 ? [['Mało ruchu', `Słowa „jest”, „był”, „ma” padają ${a.jest} razy. Zamień dwa z nich na czynność.`]] : [])].slice(0, 4);
  const rys = () => `<h2>Ożyw ten akapit</h2><p class="ozt">${esc(t.length > 220 ? t.slice(0, 216).replace(/\s+\S*$/, '') + '…' : t)}</p>${co.length ? `<h3>Co warto zmienić</h3><ul class="ozc">${co.map(([n, o]) => `<li><b>${esc(n)}</b>${esc(o)}</li>`).join('')}</ul>` : '<p>Ten akapit jest konkretny i krótki. Możesz dodać jeden obraz.</p>'}
    <h3>Wzory z miejscem na Twoje słowa</h3><div class="wyb">${W.slice(od, od + 4).map((w, i) => `<button data-wz="${od + i}">${esc(w.t)}<small>${esc(w.n)}</small></button>`).join('')}</div>${W.length > 4 ? '<button class="link" data-in="1">Inne wzory</button>' : ''}
    ${S.length ? `<h3>Gotowe zdania</h3><div class="wyb">${S.map((m, i) => `<button data-go="${i}">${esc(m.tekst)}<small>${esc(m.rodzaj + ' · ' + m.nz)}</small></button>`).join('')}</div>` : ''}<p class="male">Stuknij, a wstawię pod akapitem. Wzory i zdania to propozycja, nie z publikacji.</p>`;
  const klik = bezp(async e => {
    const x = e.target.closest('button')?.dataset; if (!x) return; if (x.in) { od = od + 4 < W.length ? od + 4 : 0; const y = $('#okno').scrollTop; okno(rys(), null, null, klik); $('#okno').scrollTop = y; return; }
    const tx = x.wz !== undefined ? W[x.wz].t : x.go !== undefined ? S[x.go].tekst : ''; if (!tx || mowa !== M) return; $('#okno').close(); let n = null;
    await wKartkeZapisz(d => { n = document.createElement('p'); n.textContent = tx; const g = b.isConnected ? b : kursorB(d); g ? g.after(n) : d.append(n); });
    if (!n?.isConnected) return; n.scrollIntoView({block: 'center'}); $('#tresc').focus({preventScroll: true}); const i = tx.indexOf('…'), r = document.createRange(); if (x.wz !== undefined && i >= 0) { r.setStart(n.firstChild, i); r.setEnd(n.firstChild, i + 1); } else { r.selectNodeContents(n); r.collapse(false); } const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  });
  okno(rys(), null, null, klik);
}
