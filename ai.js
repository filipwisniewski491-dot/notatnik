'use strict';
/* Rozkładanie myśli przez Claude. Program wysyła ponumerowane akapity, a Claude odsyła tylko numery, tematy i dział,
   więc na stronach tematów są zawsze oryginalne słowa. Klucz i ustawienia zostają w tej przeglądarce (localStorage), nie ma ich w kopiach. */
const AI_ADRES = 'https://api.anthropic.com/v1/', AI_MODELE = {
  dokladny: {id: 'claude-sonnet-5-6', nazwa: 'Dokładny', opis: 'Claude Sonnet', we: 2, wy: 10, zp: 2.5, cz: .1, zapas: true},
  tani: {id: 'claude-haiku-5-5', nazwa: 'Tani', opis: 'Claude Haiku', we: .1, wy: .5, zp: .125, cz: .01}};
const OCENY = ['perla', 'dobra', 'slaba'], WYKLADY = 'Wykłady i dłuższe notatki';
class BladAI extends Error { constructor(kod, t) { super(t); this.kod = kod; } }
const pauza = ms => new Promise(r => setTimeout(r, ms));

const aiInstrukcja = drzewo => `Porządkujesz prywatne notatki biblijne Świadka Jehowy. Każda notatka ma ponumerowane akapity. Zdecyduj, które akapity tworzą osobne myśli i do których stron tematów każda z nich należy. Czytelnik otworzy później stronę tematu, na przykład przed rozmową albo przygotowując wykład, i ma tam znaleźć wszystko, co mu się przyda.

Zasady:
- Kieruj się sensem, a nie pojedynczymi słowami. Notatka przy wersecie z Listu Piotra nie jest notatką o Piotrze, jeśli mówi o czymś innym.
- Etykiety nadał właściciel notatki, więc są ważną wskazówką, o czym jest cała notatka. Niektóre mówią tylko o rodzaju („Ulubione”, „Przykład”, „wykład”).
- Podaj 1 temat, a 2 lub 3 tylko wtedy, gdy myśl naprawdę przyda się na każdej z tych stron. Najważniejszy podaj pierwszy.
- Tematy z działu „Ludzie Biblii” wybieraj, gdy myśl uczy czegoś o tej postaci.
- Akapity, które razem tworzą jedną myśl, na przykład pytanie i odpowiedź albo opowieść i wniosek, połącz w jedną. Różne myśli rozdziel.
- Z długiej notatki, na przykład całego wykładu, wybierz najwyżej 6 najcenniejszych myśli. Z krótkiej weź wszystko, co ma treść.
- Pomiń (pusta lista „mysli”) notatki bez treści: same nazwiska, daty, punkty programu, numery pieśni, linki, urwane słowa.

Pole „tytul” to często werset, do którego jest cały komentarz. Pole „calosc”, jeśli jest w odpowiedzi, to jeden temat, o którym mówi cała notatka. Tego samego tematu nie podawaj już przy pojedynczych myślach. Przy nich podaj temat tylko wtedy, gdy myśl przyda się także gdzie indziej, a jeśli nie, zostaw pustą listę.

Pole „dzial”:
- Definicja: wyjaśnia, czym coś jest albo co znaczy słowo.
- Co mówi Biblia: objaśnia werset, zasadę biblijną albo postępowanie postaci.
- Przykłady: porównanie lub ilustracja z życia, którą można komuś opowiedzieć.
- Doświadczenia: prawdziwe przeżycie konkretnej osoby żyjącej współcześnie.
- Próby: jak przetrwać trudność, pokusę lub prześladowanie.
- Perły: zwięzła, świeża, wyjątkowo trafna myśl.
- Poczucie humoru: ciepły, zabawny obraz albo sytuacja, którą można opowiedzieć w przemówieniu.
- Inne myśli: wszystko inne, także praktyczne rady.

Pole „ocena”: „perla” to myśl, do której warto wracać; „dobra” to myśl przydatna; „slaba” to podstawy, ogólniki, niezrozumiałe skróty albo zdania przepisane bez własnego wniosku.

Strony tematów (identyfikator: nazwa):
${drzewo.map(p => `[${p.nazwa}]\n` + p.g.map(g => `${g.id}: ${g.nazwa}`).join('\n')).join('\n')}`;
const AI_POWTORKI = `Dostajesz ponumerowane myśli z jednej strony notatnika. Znajdź nowe myśli, które mówią to samo co inna myśl z listy, choćby innymi słowami, i niczego nie wnoszą. To nie jest powtórka, jeśli myśl dodaje inny werset, przykład, szczegół, zastosowanie albo wniosek. Gdy nie masz pewności, nie zgłaszaj jej. Dla każdej powtórki podaj jej numer („nowa”) i numer myśli, którą powtarza („jak”).`;
const obiekt = (p) => ({type: 'object', properties: p, required: Object.keys(p), additionalProperties: false}), lista_ = items => ({type: 'array', items});
const schematMysli = (ids, cal) => obiekt({notatki: lista_(obiekt({nr: {type: 'integer'}, ...(cal ? {calosc: {type: 'string', enum: ids}} : {}), mysli: lista_(obiekt({akapity: lista_({type: 'integer'}), tematy: lista_({type: 'string', enum: ids}), dzial: {type: 'string', enum: SEKCJE.filter(s => s !== WYKLADY && s !== 'Pytania w głąb')}, ocena: {type: 'string', enum: OCENY}}))}))});
const SCHEMAT_POWT = obiekt({powtorki: lista_(obiekt({nowa: {type: 'integer'}, jak: {type: 'integer'}}))});

/* u: {klucz, model}; licz(usd) dostaje koszt każdej odpowiedzi, stop() mówi, czy przerwano. */
async function zapytajAI(u, {system, dane, schemat, wysilek = 'medium', obraz}, licz = () => {}, stop = () => false) {
  const m = AI_MODELE[u.model]; let zapas = m.zapas, zle = 0;
  for (let proba = 0; ; proba++) {
    if (stop()) throw new BladAI('stop', 'Przerwano.');
    const body = {model: m.id, max_tokens: 16000, system: [{type: 'text', text: system, cache_control: {type: 'ephemeral'}}], messages: [{role: 'user', content: obraz ? [{type: 'image', source: {type: 'base64', media_type: 'image/jpeg', data: obraz}}, {type: 'text', text: JSON.stringify(dane)}] : JSON.stringify(dane)}], output_config: {effort: wysilek, format: {type: 'json_schema', schema: schemat}}}, h = {'content-type': 'application/json', 'x-api-key': u.klucz, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true'};
    if (zapas) { body.fallbacks = 'default'; h['anthropic-beta'] = 'server-side-fallback-2026-07-01'; }
    let r, j; try { r = await fetch(AI_ADRES + 'messages', {method: 'POST', headers: h, body: JSON.stringify(body)}); j = await r.json(); }
    catch { if (proba >= 3) throw new BladAI('siec', 'Brak połączenia z Claude. Sprawdź internet.'); await pauza(1500 * 2 ** proba); continue; }
    if (!r.ok) {
      const t = j?.error?.message || '';
      if (r.status === 429 || r.status >= 500) { if (proba >= 5) throw new BladAI('zajete', 'Claude jest teraz zajęty. Spróbuj później.'); await pauza(Math.min(60, +r.headers.get('retry-after') || 2 ** (proba + 1)) * 1000); continue; }
      if (r.status === 401 || r.status === 403) throw new BladAI('klucz', 'Klucz Claude nie działa. Sprawdź go w ustawieniach.');
      if (/credit balance|billing/i.test(t) || r.status === 402) throw new BladAI('srodki', 'Skończyły się środki na koncie Claude. Doładuj je na platform.claude.com.');
      if (zapas && /fallback|beta/i.test(t)) { zapas = false; continue; }
      if (r.status === 413 || /too long/i.test(t)) throw new BladAI('dlugie', t); throw new BladAI('inny', 'Claude zgłosił błąd: ' + t.slice(0, 200));
    }
    const z = j.usage || {}; licz(((z.input_tokens || 0) * m.we + (z.output_tokens || 0) * m.wy + (z.cache_creation_input_tokens || 0) * m.zp + (z.cache_read_input_tokens || 0) * m.cz) / 1e6);
    if (j.stop_reason === 'refusal') throw new BladAI('odmowa', 'Claude odmówił odpowiedzi.'); if (j.stop_reason === 'max_tokens') throw new BladAI('dlugie', 'Odpowiedź była za długa.');
    try { if (j.stop_reason !== 'end_turn') throw 0; return JSON.parse(j.content.filter(b => b.type === 'text').at(-1).text); } catch { if (++zle > 1) throw new BladAI('ksztalt', 'Claude odpowiedział w nieznanej postaci.'); }
  }
}
async function sprawdzKlucz(u) {
  let r; try { r = await fetch(AI_ADRES + 'models/' + AI_MODELE[u.model].id, {headers: {'x-api-key': u.klucz, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true'}}); } catch { throw new BladAI('siec', 'Brak połączenia z Claude. Sprawdź internet.'); }
  if (r.status === 401 || r.status === 403) throw new BladAI('klucz', 'Ten klucz nie działa. Skopiuj go jeszcze raz w całości.'); if (!r.ok) throw new BladAI('inny', 'Nie udało się sprawdzić klucza (' + r.status + ').');
}

Object.assign(Silnik.prototype, {
  aiPrywatna(n, P) { return P.length > 0 && [...n.tagi].some(t => P.some(p => normS(t).includes(p))); },
  /* Myśli notatek prywatnych: potrzebne, żeby nie wysłać ich także ze stron tematów. */
  aiUkryte(P) { return P.length ? [...this.n.values()].filter(n => this.aiPrywatna(n, P)).flatMap(n => [...this.mysliN(n).map(m => m.t), n.tytul.trim()]).filter(t => t.length > 3).map(t => ({t, s: normS(t), r: rdzenie(t)})) : []; },
  aiJawna(t, U) { const s = normS(t), r = rdzenie(t); return !U.some(u => s.includes(u.s) || u.s.includes(s) || u.r.size >= 3 && (this.podob(u.r, r) >= .6 || this.podob(r, u.r) >= .6)); },
  /* Notatka przygotowana do wysłania albo powód pominięcia. */
  aiNotatka({guid: g, stare, tekst}, P) {
    if (tekst !== undefined) { const A = this.mysliZ('', tekst); return A.length ? {guid: null, zrodlo: '', etyk: [], A} : null; }
    const n = this.n.get(g); if (!n || n.tagi.has('Tematy') || [...this.D.temat.values()].includes(g)) return null; const tyt = n.tytul.replace(/\s+/g, ' ').trim(), etyk = [...n.tagi].map(t => t.trim()), w = {guid: g, zrodlo: n.zrodlo, etyk};
    if (this.aiPrywatna(n, P)) return {...w, A: [], pryw: this.mysliZ(n.tytul, n.tresc).join(' ') || tyt || n.zrodlo};
    let A = this.mysliZ(n.tytul, n.tresc); if (!A.length) A = tyt && (etyk.length || ileSlow(tyt) >= 6) ? [tyt] : etyk.length && n.b ? [n.zrodlo] : [];
    A = A.filter(t => /[a-z0-9]{2}/.test(normS(t))); if (stare) { const bylo = [...this.mysliZ(...stare), stare[0]].map(t => ({t, r: rdzenie(t)})); A = A.filter(t => !this.jestW(t, bylo, .95)); if (!A.length) return null; }
    return {...w, tyt, A, pusta: !A.length && (tyt || n.zrodlo || 'Pusta notatka')};
  },
  aiWszystkie() { const str = new Set(this.D.temat.values()); return [...this.n.values()].filter(n => n.nc && !str.has(n.guid) && !n.tagi.has('Tematy')).sort((a, b) => a.utworzono < b.utworzono ? 1 : -1).map(n => n.guid); },
  aiZnaki(L) { return L.reduce((s, g) => { const n = this.n.get(g); return s + (n ? n.tytul.length + n.tresc.length : 0); }, 0); },
  aiZapisz(praca) { this.ust('meta', 'ai_praca', praca || undefined); },
  /* Zamienia odpowiedź Claude na wpisy. Wszystko, czego nie da się potwierdzić, odrzuca. */
  aiWpisy(N, odp) {
    this.drzewo(); const O = new Map((Array.isArray(odp?.notatki) ? odp.notatki : []).map(x => [x.nr, x])), wy = [], brak = [];
    N.forEach((n, i) => {
      const o = O.get(i + 1); if (!o || !Array.isArray(o.mysli)) { brak.push(n); return; } const uzyte = new Set(), M = [];
      for (const m of o.mysli) { const A = [...new Set(m.akapity || [])].filter(a => Number.isInteger(a) && n.A[a - 1] && !uzyte.has(a)).sort((a, b) => a - b), gale = [...new Set(m.tematy || [])].filter(g => this._gal.has(g)).slice(0, 3); if (!A.length) continue; A.forEach(a => uzyte.add(a)); const t = A.map(a => n.A[a - 1]).join(' '); M.push({guid: n.guid, tekst: t, zrodlo: t === n.zrodlo ? '' : n.zrodlo, etyk: n.etyk, gale, prop: gale, sekcja: SEKCJE.includes(m.dzial) ? m.dzial : 'Inne myśli', ocena: OCENY.includes(m.ocena) ? m.ocena : 'dobra', stan: gale.length ? 'dopisz' : 'bez'}); }
      if (o.calosc && this._gal.has(o.calosc) && n.guid) { const x = this.n.get(n.guid), jest = this.gdzieCala(n.guid), gale = jest.length ? jest : [o.calosc]; for (const m of M) { m.gale = m.gale.filter(g => !gale.includes(g)); m.prop = m.gale; m.stan = m.gale.length ? 'dopisz' : 'bez'; } wy.push({guid: n.guid, cal: 1, nazwa: x.tytul.trim() || n.A[0].slice(0, 60).replace(/\s\S*$/, '') + '…', tekst: x.tresc.trim(), zrodlo: '', etyk: n.etyk, sekcja: M[0]?.sekcja || 'Inne myśli', gale, prop: gale, stan: 'dopisz'}); }
      if (!M.length) { wy.push({guid: n.guid, tekst: n.A.join(' ').slice(0, 500), zrodlo: n.zrodlo, etyk: n.etyk, prop: [], stan: 'krotkie'}); return; }
      const dl = ileSlow(n.A.join(' ')); if (n.guid && !o.calosc && dl > 200 && uzyte.size < n.A.length && M[0].gale.length) M.push({guid: n.guid, link: 1, nazwa: n.tyt || n.A[0].slice(0, n.A[0].lastIndexOf(' ', 90)) + '…', tekst: n.A.join(' ').slice(0, 500), zrodlo: n.zrodlo, etyk: n.etyk, gale: [M[0].gale[0]], prop: [], sekcja: WYKLADY, ocena: 'dobra', stan: 'dopisz'}); wy.push(...M);
    }); return {wpisy: wy, brak};
  },
  /* Zdejmuje myśl z tematu, w którym już jest. */
  aiPowt(w, gal, naj) { w.gale = w.gale.filter(g => g !== gal); w.naj = naj; w.byla = gal; if (!w.gale.length) w.stan = 'jest'; },
  /* Powtórki słowo w słowo wyłapuje program, a reszta idzie do Claude jako lista do porównania. */
  aiTematy(wpisy) {
    // Indeks po rdzeniach: porównuje tylko z myślami, które mają wspólne któreś z najrzadszych słów.
    const T = new Map(), wloz = (x, m) => { const s = normS(m.t); if (!x.dosl.has(s)) x.dosl.set(s, m); for (const r of m.r) { const L = x.idx.get(r); L ? L.push(m) : x.idx.set(r, [m]); } };
    for (const w of wpisy) if (w.stan === 'dopisz') { const t = w.link ? w.nazwa : w.tekst, r = rdzenie(t), rz = [...r].map(q => [this.waga(q), q]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(q => q[1]);
      for (const g of [...w.gale]) { let x = T.get(g); if (!x) { T.set(g, x = {gal: g, mam: this.myslStrony(g), nowe: [], idx: new Map(), dosl: new Map()}); for (const m of x.mam) wloz(x, m); }
        let m = x.dosl.get(normS(t)); if (!m && r.size >= 3) { const K = new Set(rz.flatMap(q => x.idx.get(q) || [])); for (const k of K) if (this.podob(r, k.r) >= (w.link ? .97 : .9)) { m = k; break; } }
        if (m) this.aiPowt(w, g, m.t); else { const k = {t, r, w}; x.nowe.push(k); wloz(x, k); } } }
    return [...T.values()];
  },
  /* Które myśli porównać. Przy dużej stronie wysyła tylko najbardziej zbliżone, żeby koszt nie rósł ze stroną. */
  aiPorownania(x, U, malo = 7000, blok = 45000) {
    const N = x.nowe.filter(m => !m.w.link), M = x.mam.filter(m => this.aiJawna(m.t, U)), dl = L => L.reduce((s, m) => s + m.t.length, 0), nr = L => L.map((m, i) => ({t: m.t, w: m.w, i})); if (!N.length || N.length + M.length < 2) return [];
    if (dl(N) <= 20000) {
      if (dl(M) <= malo) return [nr([...M, ...N])]; const P = new Map(); for (const n of N) for (const m of M) { let s = 0; for (const r of n.r) if (m.r.has(r)) s += this.waga(r); if (s) P.set(m, Math.max(P.get(m) || 0, s / Math.sqrt(1 + m.r.size))); }
      const K = []; let s = 0; for (const [m] of [...P].sort((a, b) => b[1] - a[1])) { if (s + m.t.length > malo && K.length) break; K.push(m); s += m.t.length; } return K.length + N.length < 2 ? [] : [nr([...K, ...N])];
    }
    // Bardzo dużo nowych: myśli o wspólnych słowach stoją obok siebie, a każda idzie tylko raz.
    const L = [...M, ...N], C = new Map(); for (const m of L) for (const r of m.r) C.set(r, (C.get(r) || 0) + 1); const kl = m => [...m.r].filter(r => C.get(r) > 1 && C.get(r) <= Math.max(3, L.length / 4)).sort((a, b) => C.get(b) - C.get(a) || (a < b ? -1 : 1)).slice(0, 2).join(' '); const O = L.map(m => [kl(m), m]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0).map(q => q[1]);
    const B = [[]]; let s = 0; for (const m of O) { if (s + m.t.length > blok && B.at(-1).length) { B.push([]); s = 0; } B.at(-1).push(m); s += m.t.length; } return B.filter(b => b.length > 1 && b.some(m => m.w)).map(nr);
  },
  aiPorownane(gal, L, odp) {
    for (const p of [...(Array.isArray(odp?.powtorki) ? odp.powtorki : [])].sort((a, b) => a.nowa - b.nowa)) { let a = L[p.nowa - 1], b = L[p.jak - 1]; if (!a || !b || a === b) continue; if (!a.w) [a, b] = [b, a]; else if (b.w && b.i > a.i) [a, b] = [b, a]; if (!a.w || !a.w.gale.includes(gal) || b.w && !b.w.gale.includes(gal)) continue; this.aiPowt(a.w, gal, b.t); }
  }
});
/* Zbiera notatki w paczkę: tyle, by odpowiedź zmieściła się bez trudu. */
function aiPaczka(silnik, czeka, zajete, P, znakow = 12000, ile = 15) {
  const N = [], poz = [], od = []; let s = 0;
  for (const x of czeka) { if (zajete.has(x)) continue; const n = silnik.aiNotatka(x, P); if (!n || n.pusta || n.pryw) { od.push([x, n]); if (od.length > 60) break; continue; } const d = n.A.reduce((a, t) => a + t.length, 0); if (N.length && (s + d > znakow || N.length >= ile)) break; N.push(n); poz.push(x); s += d; if (s > znakow) break; }
  return {N, poz, od};
}
const aiDane = N => ({notatki: N.map((n, i) => ({nr: i + 1, tytul: n.tyt || undefined, zrodlo: n.zrodlo || undefined, etykiety: n.etyk.length ? n.etyk : undefined, akapity: Object.fromEntries(n.A.map((t, j) => [j + 1, t]))}))});
/* Wykonuje całą pracę. o: {u, prywatne, postep(), licz(usd), stop(), zapisz()} */
async function aiRozloz(silnik, praca, o) {
  const cal = praca.tryb === 'mysl' && !!praca.czeka[0]?.guid, drzewo = silnik.drzewo().filter(p => p.id !== 'zyc').map(p => ({...p, g: p.g.filter(g => !FILMOWY(g.id) && !['w-ulubione', 'sprawy', 'potrzeby'].includes(g.id))})).filter(p => p.g.length), ids = drzewo.flatMap(p => p.g.map(g => g.id)), system = aiInstrukcja(drzewo), P = o.prywatne, zajete = new Set(), wys = praca.tryb === 'wszystko' ? 'low' : 'medium'; let blad = null;
  const stop = () => !!blad || o.stop(), gotowe = async (X, W) => { const s = new Set(X); praca.czeka = praca.czeka.filter(x => !s.has(x)); X.forEach(x => zajete.delete(x)); const nowa = new Set(X.filter(x => x.nowa).map(x => x.guid)); for (const w of W) { if (w.ocena === 'slaba' && w.stan === 'dopisz' && !nowa.has(w.guid) && praca.tryb !== 'mysl') w.stan = 'slabe'; praca.wpisy.push(w); } await o.zapisz(praca); o.postep(praca); };
  const pytaj = async N => {
    try { const {wpisy, brak} = silnik.aiWpisy(N, await zapytajAI(o.u, {system, dane: aiDane(N), schemat: schematMysli(ids, cal), wysilek: wys}, o.licz, stop)); return brak.length ? brak.length < N.length ? [...wpisy, ...await pytaj(brak)] : N.length > 1 ? (await Promise.all(N.map(n => pytaj([n])))).flat() : [bez(N[0])] : wpisy; }
    catch (e) { if (!['dlugie', 'odmowa', 'ksztalt'].includes(e.kod)) throw e; if (N.length === 1) return [bez(N[0])]; const k = N.length >> 1; return [...await pytaj(N.slice(0, k)), ...await pytaj(N.slice(k))]; }
  }, bez = n => ({guid: n.guid, tekst: n.A.join(' ').slice(0, 1500), zrodlo: n.zrodlo, etyk: n.etyk, prop: [], stan: 'bez'});
  const robotnik = async () => {
    while (!stop()) {
      const {N, poz, od} = aiPaczka(silnik, praca.czeka, zajete, P, ...(o.u.model === 'tani' ? [16000, 20] : [])); [...poz, ...od.map(x => x[0])].forEach(x => zajete.add(x)); if (od.length) await gotowe(od.map(x => x[0]), od.map(x => x[1]).filter(Boolean).map(n => ({guid: n.guid, tekst: n.pryw || n.pusta, zrodlo: n.zrodlo, etyk: n.etyk, prop: [], stan: n.pryw ? 'bez' : 'krotkie', pryw: n.pryw ? 1 : undefined})));
      if (!N.length) { if (od.length) continue; return; } try { const W = await pytaj(N); await gotowe(poz, W); } catch (e) { poz.forEach(x => zajete.delete(x)); blad ||= e; }
    }
  };
  await Promise.all(Array.from({length: 4}, robotnik)); if (blad) throw blad; if (o.stop()) throw new BladAI('stop', 'Przerwano.');
  // Porównanie z tym, co już jest na stronach.
  const W = praca.wpisy.map(w => ({...w, gale: w.gale && [...w.gale]})), T = silnik.aiTematy(W.filter(w => !w.cal)), U = silnik.aiUkryte(P), K = T.flatMap(x => silnik.aiPorownania(x, U).map(L => [x.gal, L])), wyn = []; praca.faza = 2; praca.kroki = K.length; praca.krok = 0; o.postep(praca); let nast = 0;
  await Promise.all(Array.from({length: 4}, async () => { while (nast < K.length && !stop()) { const i = nast++, [, L] = K[i]; try { wyn[i] = await zapytajAI(o.u, {system: AI_POWTORKI, dane: {mysli: L.map((m, j) => ({nr: j + 1, nowa: !!m.w, tekst: m.t}))}, schemat: SCHEMAT_POWT, wysilek: wys}, o.licz, stop); } catch (e) { if (!['dlugie', 'odmowa', 'ksztalt'].includes(e.kod)) { blad ||= e; return; } } praca.krok++; o.postep(praca); } }));
  if (blad) throw blad; if (o.stop()) throw new BladAI('stop', 'Przerwano.'); K.forEach(([gal, L], i) => silnik.aiPorownane(gal, L, wyn[i])); return W;
}
if (typeof module !== 'undefined') Object.assign(module.exports, {zapytajAI, aiRozloz, aiPaczka, aiDane, AI_MODELE, aiInstrukcja});
