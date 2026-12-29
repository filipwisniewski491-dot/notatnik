/* Poprawianie błędów podczas pisania. Słownik jest częścią programu i działa bez internetu, nic nie jest nigdzie wysyłane.
   Poprawka zapada dopiero po spacji lub znaku i tylko wtedy, gdy jest jedno wyraźnie najlepsze słowo. Backspace zaraz po poprawce przywraca to, co wpisano, i program więcej tego słowa nie rusza. */
class Pisownia {
  static fold(s) { return s.toLowerCase().replace(/[ąćęłńóśźż]/g, c => ({ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z'})[c]); }
  static hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h ^ h >>> 15) & 262143; }
  constructor(txt) {
    const a = txt.indexOf('\n'), b = txt.indexOf('\n', a + 1), n = +txt.slice(5, a), T = []; this.ze = new Set(txt.slice(a + 1, b).split(' ')); this.od = new Uint32Array(n + 1); this.po = new Uint8Array(n); this.gl = new Int32Array(262144).fill(-1); this.nx = new Int32Array(n); let i = b + 1, p = '', o = 0;
    for (let k = 0; k < n; k++) {
      const c = txt.charCodeAt(i++), ile = c < 58 ? c - 48 : c - 87; let j = i; while ((c2 => c2 > 96)(txt.charCodeAt(j))) j++; p = p.slice(0, ile) + txt.slice(i, j); const z = txt.charCodeAt(j); this.po[k] = z < 58 ? z - 48 : z - 65 + 16; i = j + 1;
      T.push(p); o += p.length; this.od[k + 1] = o; const h = Pisownia.hash(Pisownia.fold(p)); this.nx[k] = this.gl[h]; this.gl[h] = k;
    }
    this.t = T.join(''); this.nie = new Set();
  }
  /* Słowa, które po zdjęciu polskich znaków wyglądają tak samo. */
  formy(f) { const W = []; for (let k = this.gl[Pisownia.hash(f)]; k >= 0; k = this.nx[k]) { if (this.od[k + 1] - this.od[k] !== f.length) continue; const w = this.t.slice(this.od[k], this.od[k + 1]); if (Pisownia.fold(w) === f) W.push({w, p: this.po[k] & 15, d: this.po[k] > 15}); } return W; }
  znam(w) { return this.formy(Pisownia.fold(w)).find(x => x.w === w); }
  /* „decydujmy”, „odłożysz”: słownik nie ma każdej odmiany, więc znany początek i zwykła końcówka znaczą, że słowo jest dobre. */
  odmiana(m) {
    if (m.length < 7 || !/(my|cie|sz|[aeiyąu]ć|[aeiyą]ł|ła|ło|ły|li|łem|łam|ej|ek|ów|om|ami|ach|ego|emu|ych|ymi?)$/.test(m) || /(.)\1/.test(Pisownia.fold(m.slice(-4))) || /[aeouy][aąeęy]\p{L}?$|[ae]ić$/u.test(m)) return false; const x = m.slice(0, -2), n = this.nx.length, w = k => this.t.slice(this.od[k], this.od[k + 1]); let a = 0, b = n; while (a < b) { const s = a + b >> 1; if (w(s) < x) a = s + 1; else b = s; }
    for (; a < n; a++) { const s = w(a); if (!s.startsWith(x)) return false; if (s.length <= m.length + 2) return true; } return false;
  }
  /* Jak słowo brzmi: „ó” i „u”, „ch” i „h”, „rz” i „ż”, „-om” i „-ą” oraz spółgłoski bezdźwięczne na końcu i przed bezdźwięczną są tu tym samym. */
  static brzmi(w, zog) {
    let s = w.replace(/ch/g, 'h').replace(/rz/g, 'ż').replace(/ó/g, 'u').replace(/ą(?=[łl])/g, 'o').replace(/ę(?=[łl])/g, 'e').replace(/o[mnń](?=[bcćdfgkpstwzżźś]|$)/g, (x, i) => x[1] === 'n' && i + 2 === w.length ? x : 'ą').replace(/e[mnń](?=[bcćdfgkpstwzżźś])|em$/g, 'ę').replace(/([^aeiouyąęcsz])j(?=[aeouąę])/g, '$1i').replace(/dź/g, 'Ć').replace(/dz/g, 'D').replace(/sz/g, 'S').replace(/cz/g, 'C'), o = '', bez = true;
    const P = {b: 'p', d: 't', g: 'k', w: 'f', z: 's', ź: 'ś', ż: 'S', D: 'c', Ć: 'ć'}; for (let i = s.length - 1; i >= 0; i--) { const c = s[i], prz = s[i - 1]; let x = c; if (P[c]) { if (bez || (c === 'w' || c === 'ż') && prz && /[ptkhfsścćSC]/.test(prz)) x = P[c]; bez = /[ptkhfsścćSC]/.test(x); } else bez = /[ptkhfsścćSC]/.test(c); o = x + o; }
    return zog ? o : Pisownia.fold2(o);
  }
  static fold2(s) { return s.replace(/[ąćęłńśźżĆ]/g, c => ({ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ś: 's', ź: 'z', ż: 'z', Ć: 'D'})[c]); }
  /* Znane słowo, które brzmi tak samo jak wpisane („koha” i „kocha”). Próbuje kilku zamian naraz, a słownik i brzmienie rozstrzygają. */
  zeSluchu(m) {
    if (!/[aeiouyąęó]/.test(m) || /ó$/.test(m)) return null;
    // Końcówka ma zostać taka, jaką wpisano, bo „dłużnikom” i „oślicą” to dobre słowa, choć rzadkie. Wyjątek: „robiom” to „robią”.
    const E = x => /[oe]m$/.test(x) ? x.slice(-2) : x.at(-1), kon = w => E(w) === E(m) || /om$/.test(m) && /[ij]ą$/.test(w) && (/ją$/.test(w) || this.znam(w.slice(0, -1))) || !zog && Pisownia.fold(E(w)) === E(m) && Pisownia.fold(w) !== m || !/[aeiouyąęóm]$/.test(m) && !/[aeiouyąęóm]$/.test(w);
    const Z = [[/u/, 'o'], [/ó/, 'u'], [/ch/, 'h'], [/h/, 'ch', /c$/], [/rz/, 'z'], [/ż/, 'rz'], [/z/, 'rz', /[rsc]$/], [/sz/, 'rz'], [/sz/, 'z'], [/rz/, 'sz'], [/om$/, 'a'], [/o[nm](?=[bcćdfgkpstwzżźś])/, 'a'], [/e[nmń](?=[bcćdfgkpstwzżźś])/, 'e'], [/o(?=[łl])/, 'a'], [/f/, 'w'], [/w/, 'f'], [/j(?=[aeouąę])/, 'i'], [/t/, 'd'], [/p/, 'b'], [/k/, 'g'], [/s/, 'z'], [/z/, 's'], [/[ćc]$/, 'dz'], [/ż/, 'sz']];
    const zog = /[ąćęłńóśźż]/.test(m), wz = Pisownia.brzmi(m, zog), W = new Map(), B = new Set([m]); let L = [[m, 0]];
    for (let gl = 0; gl < (m.length < 5 ? 2 : 3) && L.length; gl++) { const N = []; for (const [w] of L) for (const [rx, na, nie] of Z) for (const x of w.matchAll(new RegExp(rx.source, 'g'))) { if (nie && nie.test(w.slice(0, x.index))) continue; const n = w.slice(0, x.index) + na + w.slice(x.index + x[0].length); if (B.has(n) || B.size > 500) continue; B.add(n); N.push([n, gl + 1]); for (const y of this.formy(Pisownia.fold(n))) if (!W.has(y.w) && Pisownia.brzmi(y.w, zog) === wz && kon(y.w)) W.set(y.w, {...y, o: y.p - .8 * (gl + 1) - (/[ąę]$/.test(y.w) && !/([ąę]|[oe]m)$/.test(m) ? 1.2 : 0) + (y.w.at(-1) === m.at(-1) ? /[ąę]$/.test(m) ? 2 : .5 : /ą$/.test(y.w) && /om$/.test(m) || /ę$/.test(y.w) && /em$/.test(m) ? 2.5 : 0)}); } L = N; }
    const K = [...W.values()].sort((a, b) => b.o - a.o), k = K[0]; return k && k.p >= (m.length < 3 ? 7 : m.length < 4 ? 5 : m.length < 5 ? 6 : 1) && !(K[1] && k.o - K[1].o < .4) ? k : null;
  }
  /* Zwraca poprawione słowo albo null. czeste(w): czy ktoś sam używa tego słowa w notatkach. */
  popraw(slowo, czeste = () => false, pocz = false, obok = null) {
    if (slowo.length < 2 || slowo.length > 24 || !/^\p{L}+$/u.test(slowo) || /\p{Lu}/u.test(slowo.slice(1)) || this.nie.has(slowo.toLowerCase())) return null;
    const m = slowo.toLowerCase(), duza = m !== slowo, jak = w => duza ? w[0].toUpperCase() + w.slice(1) : w; if (/^(hesed|matma|frend|zym)$/.test(m)) return null; if (Pisownia.RAZEM[m]) return jak(Pisownia.RAZEM[m]);
    const f = Pisownia.fold(m), F = this.formy(f).sort((a, b) => b.p - a.p), ja = F.find(x => x.w === m), kr = m.length < 4, wy = x => { const w = x.d ? x.w[0].toUpperCase() + x.w.slice(1) : jak(x.w); return w === slowo ? null : w; };
    if (kr && duza && !/^(sie|sa|juz|ktos|cos|byc|moj|cie)$/.test(m)) return null; if (ja) { const n = F[0]; if (n !== ja && f === m && (n.p >= 5 && n.p - ja.p >= 4 || n.p === 4 && ja.p < 2 && m.length > 4)) return wy(n); return ja.d && !duza ? wy(ja) : null; }
    if (!ja && !(duza && !pocz) && !(F[0]?.p > 1)) { const k = this.zeSluchu(m); if (k && (k.p >= 6 && !k.d || !czeste(m))) return wy(k); }
    // „bledna diagnoze”, „nie byla sluszna”: końcówkę a/ą rozstrzygają sąsiednie słowa, więc tylko w gotowym zdaniu.
    if (obok && F.length > 1 && !kr && f === m && F[0].p >= 2 && F[1].p >= 2 && F[0].p - F[1].p < 2) { const [x, y] = [F[0], F[1]].sort((a, b) => a.w.endsWith('ą') - b.w.endsWith('ą')); if (x.w.endsWith('a') && y.w === x.w.slice(0, -1) + 'ą') { const kon = z => { const q = z && this.formy(Pisownia.fold(z)).sort((a, b) => b.p - a.p)[0]; return !!q && /[ęą]$/.test(q.w) && !this.formy(Pisownia.fold(z)).some(v => v.p >= q.p && !/[ęą]$/.test(v.w)) && !/^(się|są|będą|mogą|mają|cię|mnie|tę)$/.test(q.w); }; return wy(kon(obok[1]) || /[ęą]$/.test(obok[0]) && kon(obok[0]) ? y : x); } }
    // Dwa dobre słowa po dodaniu znaków („zle”, „czesc”, „wladze”): rozstrzyga reszta zdania, więc też tylko w gotowym tekście.
    if (obok) { const [pop, nas] = obok.map(z => Pisownia.fold(z || ''));
      if (m === 'zle') return jak(/^(duch|rzecz|towarzys|uczyn|mysl|nawyk|wplyw|czyn|postep|dni|czas|sklonn|pragnien|nastaw|traktow|zachow|slow|wiadomos|samopocz|serc|doswiadcz|cech|przyklad|skutk|pobudk|motyw|zamiar|wyb[oó]r|decyzj|relacj|rad[ay]|moce|sily|sily|postaw|wzorc|emocj|uczuc|wspomn|ocen|drog|owoc|zwyczaj|warunk|traktat|jezyk|imie|zrozum|prowadz|ziarn|drzew|oko|oczy|to$)/.test(nas) || /^(te|takie|tamte|wszystkie|jakies|zadne|rzeczy|czyny|duchy|mysli|nawyki|uczynki|dobre)$/.test(pop) ? 'złe' : 'źle');
      if (m === 'czesc') return jak(/^(bog|jehow|jezus|ojc|stworc|nalez|chwal)/.test(nas) || /^(chwal|odda|okaz|przyn)/.test(pop) ? 'cześć' : 'część');
      if (m === 'jakas') return jak(/a$/.test(nas) && !/[ąę]$/.test(obok[1]) ? 'jakaś' : 'jakąś');
      if (F.length > 1 && !kr && f === m && /e$/.test(m) && Math.min(F[0].p, F[1].p) >= 2 && Math.abs(F[0].p - F[1].p) < 2 && F[0].w.slice(0, -1) === F[1].w.slice(0, -1)) { const e = F.find(x => x.w.endsWith('e')), e2 = F.find(x => x.w.endsWith('ę')); if (e && e2) return wy(obok.some(z => /ą$/.test(z || '')) ? e2 : /(ych|ich|e)$/.test(obok[0] || '') && !/(nie|sie|się|że|moze|może)$/.test(obok[0]) || F[0] === e && F[0].p > e2.p ? e : e2); } }
    if (f === m && m.startsWith('nie') && m.length > 7 && !(F[0]?.p > 1)) { const R = this.formy(f.slice(3)).sort((a, b) => b.p - a.p); if (R.length && (R.length < 2 || R[0].p > R[1].p) && R[0].p >= 2 && !R[0].d && R[0].w !== m.slice(3)) return jak('nie' + R[0].w); }
    if (F.length) return F[0].p >= (kr ? 5 : f === m && !duza && m.length > 4 && F.length < 2 && F[0].w.slice(0, -1) !== m.slice(0, -1) && !/^osadz|spiesz/.test(m) ? 0 : 2) && (F.length < 2 || F[0].p - F[1].p >= 2) && !(duza && F[0].p < 5) && !(f !== m && F[0].p < 3) ? wy(F[0]) : null;
    if (!duza && m[0] === 'i' && m.length > 3 && !czeste(m)) { const r = m.slice(1), R = this.formy(f.slice(1)).sort((a, b) => b.p - a.p); if (R.length && !R[0].d && R[0].p >= 6 && (R[0].w === r || R.length < 2 || R[0].p - R[1].p >= 2)) return 'i ' + R[0].w; }
    const cz = czeste(m); if (m.length < 5 || duza && !pocz || cz && m.length < 8 || this.odmiana(m)) return null;
    for (const p of ['nie', 'naj', 'prze', 'przy', 'poza', 'po', 'za', 'wy', 'do', 'na', 'od', 'ob', 'roz', 'super', 'współ', 'anty', 'pod', 'nad']) if (m.startsWith(p) && m.length - p.length > 3 && this.formy(Pisownia.fold(m.slice(p.length))).some(x => x.p >= 1)) return null;
    const K = new Map(), n = f.length, daj = (s, koszt, gdzie, min = 3) => { if (gdzie === 0) koszt += 2; for (const x of this.formy(s)) { const o = x.p - koszt - (/[ąę]$/.test(x.w) && !/[ąę]$/.test(m) ? f !== m ? 2 : 1 : 0); if (/[ąęćłńóśźż]$/.test(m) && x.w.at(-1) !== m.at(-1)) continue; if (x.p >= min && !(K.get(x.w)?.o >= o)) K.set(x.w, {...x, o}); } }, A = 'abcdefghijklmnoprstuwyz', kon = i => i >= n - 2;
    for (let i = 0; i < n - 1; i++) if (f[i] !== f[i + 1]) daj(f.slice(0, i) + f[i + 1] + f[i] + f.slice(i + 2), n > 7 ? -.6 : 0, i || undefined, n > 7 ? 2 : 3);
    for (let i = 0; i < n; i++) { const pod = f[i] === f[i + 1], orto = f.slice(i, i + 2) === 'ch' || f.slice(i, i + 2) === 'rz'; if (pod || !kon(i)) daj(f.slice(0, i) + f.slice(i + 1), pod || orto ? 0 : 1, pod || orto ? undefined : i); }
    for (let i = 0; i < n; i++) for (const c of A) if (c !== f[i]) { const orto = f[i] + c === 'uo' || f[i] + c === 'ou'; if (kon(i) && !(orto && i < n - 1)) continue; daj(f.slice(0, i) + c + f.slice(i + 1), orto ? .3 : Pisownia.OBOK[f[i]]?.includes(c) ? .7 : 2, orto ? undefined : i); }
    for (let i = 0; i < n - 1; i++) for (const c of A) { const orto = c === 'c' && f[i] === 'h' || c === 'r' && f[i] === 'z'; daj(f.slice(0, i) + c + f.slice(i), orto ? .3 : n > 7 ? .5 : 1, orto ? undefined : i); }
    if (/[ei]$/.test(f)) daj(f.slice(0, -1) + 'i' + f.slice(-1), 1, n - 1);
    const L = [...K.values()].sort((a, b) => b.o - a.o); if (!L.length || L[0].o < (n < 6 ? 5 : 2.5) || L[1] && L[0].o - L[1].o < 1.5 || duza && L[0].p < 6 || cz && !L[0].d) return null; return wy(L[0]);
  }
  /* „ze” zamiast „że”: rozstrzyga następne słowo. */
  zeCzyZe(nast) { const m = nast.toLowerCase(); return this.ze.has('-' + m) || !this.ze.has(m) && !/^[sśzźż]/.test(m); }
}
Pisownia.RAZEM = {tera: 'teraz', teras: 'teraz', terz: 'teraz', dzisiej: 'dzisiaj', tesh: 'też', 'żeka': 'rzeka', 'żeki': 'rzeki', 'żuca': 'rzuca', 'hory': 'chory', 'hora': 'chora', 'histora': 'historia', 'puki': 'póki', 'muzg': 'mózg', 'gura': 'góra', 'ciocja': 'ciocia', 'som': 'są', 'idom': 'idą', 'bedom': 'będą', 'bendom': 'będą', 'bendą': 'będą', 'majom': 'mają', 'mogom': 'mogą', 'chcom': 'chcą', 'wiedzom': 'wiedzą', 'jehowom': 'Jehową', 'nih': 'nich', 'wjem': 'wiem', 'chcem': 'chcę', 'pomudz': 'pomóc', 'pomódz': 'pomóc', 'piendziesiąt': 'pięćdziesiąt', 'dziengi': 'dzięki', 'rzycie': 'życie', 'rzycia': 'życia', 'rzyciu': 'życiu', jezdem: 'jestem', poszłem: 'poszedłem', poszlem: 'poszedłem', przyszłem: 'przyszedłem', przyszlem: 'przyszedłem', wyszłem: 'wyszedłem', wyszlem: 'wyszedłem', doszłem: 'doszedłem', weszłem: 'wszedłem', wogule: 'w ogóle', umię: 'umiem', rozumię: 'rozumiem', włanczać: 'włączać', wlanczac: 'włączać', włancza: 'włącza', wyłanczać: 'wyłączać', wyłancza: 'wyłącza', niemam: 'nie mam', niebył: 'nie był', niebyło: 'nie było', niebyła: 'nie była', niebędę: 'nie będę', niebede: 'nie będę', niejest: 'nie jest', niemają: 'nie mają', niemoże: 'nie może', niemoze: 'nie może', niemożna: 'nie można', niemozna: 'nie można', niemógł: 'nie mógł', dzieńdobry: 'dzień dobry', dowidzenia: 'do widzenia', wojek: 'wujek', wojka: 'wujka', wojkow: 'wujków', wojkowie: 'wujkowie', stąt: 'stąd', przyjaciol: 'przyjaciół', przezemnie: 'przeze mnie', zemną: 'ze mną', zemna: 'ze mną', odemnie: 'ode mnie', bezemnie: 'beze mnie', narzazie: 'na razie', niewiadomo: 'nie wiadomo', wtym: 'w tym', naczas: 'na czas', naszczęście: 'na szczęście', naszczescie: 'na szczęście', chociarz: 'chociaż', poniewasz: 'ponieważ', jestemy: 'jesteśmy', niebedzie: 'nie będzie', niebędzie: 'nie będzie', nebukadnecar: 'Nebukadneccar', nebukadneccar: 'Nebukadneccar', czartym: 'czwartym', czarty: 'czwarty', czarta: 'czwarta', wogole: 'w ogóle', wogóle: 'w ogóle', napewno: 'na pewno', conajmniej: 'co najmniej', narazie: 'na razie', poprostu: 'po prostu', wkoncu: 'w końcu', wkońcu: 'w końcu', naprzyklad: 'na przykład', naprzykład: 'na przykład', maja: 'mają', beda: 'będą', przedewszystkim: 'przede wszystkim', niewiem: 'nie wiem', niemoge: 'nie mogę', niemogę: 'nie mogę', niechce: 'nie chcę', niechcę: 'nie chcę', odrazu: 'od razu', zpowrotem: 'z powrotem', spowrotem: 'z powrotem', pozatym: 'poza tym', codzien: 'co dzień', naogol: 'na ogół', naogół: 'na ogół', zadużo: 'za dużo', zaduzo: 'za dużo', wsumie: 'w sumie', wkazdym: 'w każdym', niema: 'nie ma', wziąść: 'wziąć', wziasc: 'wziąć', jehowe: 'Jehowę'};
Pisownia.OBOK = {q: 'wa', w: 'qeas', e: 'wrds', r: 'etf', t: 'ryfg', y: 'tuhg', u: 'yijh', i: 'uokj', o: 'iplk', p: 'ol', a: 'qwsz', s: 'awedzx', d: 'serfcx', f: 'drtgvc', g: 'ftyhvb', h: 'gyujbn', j: 'huiknm', k: 'jiolm', l: 'kop', z: 'asx', x: 'zsdc', c: 'xdfv', v: 'cfgb', b: 'vghn', n: 'bhjm', m: 'njk'};
if (typeof module !== 'undefined') module.exports.Pisownia = Pisownia;
/* ---- podłączenie do pól, w których się pisze ---- */
if (typeof document !== 'undefined') {
  let ost = null, wczyt = null; const wl = () => { try { return localStorage.getItem('pisownia') !== '0'; } catch { return true; } };
  const pole = t => t?.id === 'tresc' || t?.id === 'tytul' || t?.tagName === 'TEXTAREA' && !t.readOnly && t.type !== 'search';
  window.pisowniaCzytaj = () => wczyt ||= fetch('pisownia.txt').then(r => r.ok ? r.text() : Promise.reject()).then(t => { const P = new Pisownia(t); try { P.nie = new Set(JSON.parse(localStorage.getItem('pisownia-nie') || '[]')); } catch {} silnik._pis = P; return P; }).catch(() => { wczyt = null; return null; });
  document.addEventListener('focusin', e => { if (e.target.id === 'szukaj' || pole(e.target) && wl()) pisowniaCzytaj(); });
  /* Słowo, którego ktoś sam używa w notatkach, zostaje. */
  const pamCz = new Map(), czeste = w => { if (!pamCz.has(w)) pamCz.set(w, czeste0(w)); return pamCz.get(w); }, czeste0 = w => { let ile = 0; const n = normS(w), r = new RegExp('(^|[^a-z])' + n + '($|[^a-z])'); for (const x of silnik.n.values()) if (x.nc.includes(n) && r.test(x.nc) && ++ile > 2) return true; return false; };
  const slowo = (przed, znak, po) => {
    const P = silnik._pis, m = /(^|[^\p{L}\p{N}_@./#\\-])(\p{L}{2,24})$/u.exec(przed); if (!m) return null; const w = m[2], start = przed.length - w.length;
    if (w.length < 6 && typeof ksiega === 'function' && ksiega(w[0].toUpperCase() + w.slice(1)) && !/^(jesli|jezeli)$/.test(w)) return null;
    const ze = /(^|[\s,(„])([Zz]e) $/.exec(przed.slice(0, start)), obok = po === undefined ? null : [/(\p{L}+)\s+$/u.exec(przed.slice(0, start))?.[1], /^\s+(\p{L}+)/u.exec(po)?.[1]], nowe0 = /^ci[eę]$/.test(w) && /(^|\s)(do|od|dla|u|bez)\s+$/iu.test(przed.slice(0, start)) ? 'ciebie' : w === 'wstanie' && /^(\p{L}{3,}ć)$/u.test(obok?.[1] || '') ? 'w stanie' : P.popraw(w, czeste, /(^|[.!?…:]\s+|^\s*[-–•*]\s*)$/.test(przed.slice(0, start)), obok); let nowe = nowe0; if (!nowe0 && obok && /e$/.test(w)) { const ja = w.slice(0, -1) + 'ę', zd = przed.slice(0, start).split(/[.!?\n]/).at(-1); if (P.znam(ja) && (/^ja$/i.test(obok[0] || '') || /^\s+(do (ciebie|was)|ci|wam|tobie)(?!\p{L})/u.test(po) && /(^|[^\p{L}])(wiem|mam|jestem|musz[ęe]|mog[ęe]|lubi[ęe]|\p{L}{2,}(łem|łam))(?!\p{L})/u.test(zd) && /^(dlatego|wi[ęe]c|i|a|ale|bo|teraz|tera)$/i.test(obok[0] || ''))) nowe = ja; }
    if (znak === '.' && w.length < 6 && nowe && Pisownia.fold(nowe) !== Pisownia.fold(w) && !(w.length > 3 && Pisownia.brzmi(nowe.toLowerCase()) === Pisownia.brzmi(w.toLowerCase()))) return null;
    if (ze && !P.nie.has('ze') && (P.zeCzyZe(nowe || w) || w === 'mnie' && /(^|\s)(powiedzia|powiedz|m[óo]wi|my[śs]l|uwa[żz]a|wie(m|sz|my|dz)|s[ąa]dz|czu[jł]|wierz|widz|s[łl]ysz|napisa|okaza|twierdz|przyzna|doda)\p{L}*,?\s+[Zz]e $/iu.test(przed.slice(0, start)))) return {start: start - 3, bylo: 'ze', stare: przed.slice(start - 3), nowe: (ze[2] === 'Ze' ? 'Że ' : 'że ') + (nowe || w), co: nowe ? [w, 'ze'] : ['ze']};
    return nowe ? {start, stare: w, nowe, co: [w]} : null;
  };
  /* Słowa wpisane albo wklejone wcześniej. Słowo przy kursorze i wstawiony werset zostają. */
  const poprawBlok = b => {
    const P = silnik._pis, g = b.querySelector('b'); if (g && b.textContent.trim().startsWith(g.textContent.trim()) && typeof wersetZ === 'function' && wersetZ(g.textContent.trim())) return [];
    const s = getSelection(), W = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), T = [], Z = []; while (W.nextNode()) if (!W.currentNode.parentElement.closest('a')) T.push(W.currentNode);
    for (const n of T) {
      const kur = s.rangeCount && s.anchorNode === n ? s.anchorOffset : -1; let prz = 0, nk = kur;
      for (const m of [...n.data.matchAll(/(?<![\p{L}\p{N}_@./#\\-])\p{L}{2,24}(?![\p{L}\p{N}_@/\\-]|\.\p{L})/gu)]) {
        const w = m[0], k = m.index + w.length; if (kur >= m.index && kur <= k + 1) continue; const p = slowo(n.data.slice(0, k + prz), n.data[k + prz] || ' ', n.data.slice(k + prz)); if (!p) continue;
        n.replaceData(p.start, p.stare.length, p.nowe); const r = p.nowe.length - p.stare.length; if (kur > m.index) nk += r; Z.push([n, p.start, p.start + p.nowe.length]); prz += r;
      }
      if (nk !== kur) { const r = document.createRange(); r.setStart(n, nk); r.collapse(true); s.removeAllRanges(); s.addRange(r); }
    }
    return Z;
  };
  let swZ = []; window.swiecP = () => { swiec(swZ.filter(([n, a, b]) => n.isConnected && b <= n.length)); swZ = []; }; window.poprawiaSam = wl; window.poprawNotatke = async tylko => { const t = document.getElementById('tresc'), P = await pisowniaCzytaj(); if (!t || !P) return 0; const B = tylko ? [tylko] : [...t.querySelectorAll('p,li,h2,h3')].filter(b => !b.querySelector('p,li')), Z = (B.length ? B : [t]).flatMap(poprawBlok); swZ.push(...Z); return Z.length; };
  const swiec = Z => { if (!Z.length || !window.Highlight || !CSS.highlights) return; CSS.highlights.set('poprawione', new Highlight(...Z.map(([n, a, b]) => { const r = document.createRange(); r.setStart(n, a); r.setEnd(n, b); return r; }))); clearTimeout(pokaz.t); pokaz.t = setTimeout(() => CSS.highlights.delete('poprawione'), 2500); };
  const pokaz = (n, a, b) => { if (!window.Highlight || !CSS.highlights) return; const r = document.createRange(); r.setStart(n, a); r.setEnd(n, b); CSS.highlights.set('poprawione', new Highlight(r)); clearTimeout(pokaz.t); pokaz.t = setTimeout(() => CSS.highlights.delete('poprawione'), 1800); };
  document.addEventListener('input', e => {
    ost = null; const t = e.target; if (silnik && !silnik._pis && pole(t) && wl()) pisowniaCzytaj(); if (!silnik?._pis || !pole(t) || e.isComposing || !wl()) return; const akapit = /^insert(Paragraph|LineBreak)$/.test(e.inputType), d = e.data || ''; if (!akapit && !(e.inputType === 'insertText' && /[\s.,;:!?)…]$/.test(d))) return;
    if (t.tagName === 'TEXTAREA') { const k = t.selectionStart, ile = 1, x = t.value.slice(0, k - ile), z = t.value[k - 1], p = slowo(x, z); if (!p) return; t.setRangeText(p.nowe, p.start, p.start + p.stare.length, 'preserve'); const k2 = k + p.nowe.length - p.stare.length; t.setSelectionRange(k2, k2); ost = {t, p, k: k2}; return; }
    const s = getSelection(); if (!s.isCollapsed || !s.anchorNode) return; let n = s.anchorNode, k = s.anchorOffset, z = d.at(-1), tu = true;
    if (akapit) { let b = n.nodeType === 1 ? n : n.parentElement; b = b.closest('p,li,h2,h3,blockquote,div'); const q = b && b !== t && b.previousElementSibling; if (!q) return; const W = document.createTreeWalker(q, NodeFilter.SHOW_TEXT); let o = null; while (W.nextNode()) o = W.currentNode; if (!o) return; n = o; k = o.length + 1; z = ' '; tu = false; }
    if (n.nodeType !== 3 || n.parentElement.closest('a')) return; const p = slowo(n.data.slice(0, k - 1), z); if (!p) return;
    n.replaceData(p.start, p.stare.length, p.nowe); const k2 = k + p.nowe.length - p.stare.length; if (tu) { const r = document.createRange(); r.setStart(n, k2); r.collapse(true); s.removeAllRanges(); s.addRange(r); ost = {t, p, n, k: k2}; } pokaz(n, p.start, p.start + p.nowe.length);
  }, true);
  document.addEventListener('beforeinput', e => {
    const o = ost; ost = null; if (!o || e.inputType !== 'deleteContentBackward' || e.target !== o.t && !o.t.contains(e.target)) return; const {p} = o, P = silnik._pis;
    if (o.n) { const s = getSelection(); if (s.anchorNode !== o.n || s.anchorOffset !== o.k || o.n.data.slice(p.start, p.start + p.nowe.length) !== p.nowe) return; e.preventDefault(); o.n.replaceData(p.start, p.nowe.length, p.stare); const r = document.createRange(); r.setStart(o.n, o.k - p.nowe.length + p.stare.length); r.collapse(true); s.removeAllRanges(); s.addRange(r); }
    else { if (o.t.selectionStart !== o.k || o.t.value.slice(p.start, p.start + p.nowe.length) !== p.nowe) return; e.preventDefault(); o.t.setRangeText(p.stare, p.start, p.start + p.nowe.length, 'preserve'); const k = o.k - p.nowe.length + p.stare.length; o.t.setSelectionRange(k, k); }
    for (const w of p.co) P.nie.add(w.toLowerCase()); try { localStorage.setItem('pisownia-nie', JSON.stringify([...P.nie].slice(-500))); } catch {} o.t.dispatchEvent(new Event('input', {bubbles: true})); dymek('Zostawiam, jak było. Tego słowa już nie poprawię.');
  }, true);
}
