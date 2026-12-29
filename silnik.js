'use strict';
/* Silnik Notatnika działający w całości na urządzeniu.
   Kopia z JW Library jest przechowywana bez zmian; edycje są osobnym dziennikiem nakładanym na nią. */
const KOL_LOK = ['BookNumber', 'ChapterNumber', 'DocumentId', 'Track', 'IssueTagNumber', 'KeySymbol', 'MepsLanguage', 'Type', 'Title', 'Specialty', 'Edition'];
const KSIEGI = ('Rodzaju|Wyjścia|Kapłańska|Liczb|Powtórzonego Prawa|Jozuego|Sędziów|Rut|1 Samuela|2 Samuela|1 Królów|2 Królów|1 Kronik|2 Kronik|' +
  'Ezdrasza|Nehemiasza|Estery|Hioba|Psalm|Przysłów|Kaznodziei|Pieśń nad Pieśniami|Izajasza|Jeremiasza|Lamentacje|Ezechiela|Daniela|Ozeasza|Joela|' +
  'Amosa|Abdiasza|Jonasza|Micheasza|Nahuma|Habakuka|Sofoniasza|Aggeusza|Zachariasza|Malachiasza|Mateusza|Marka|Łukasza|Jana|Dzieje|Rzymian|' +
  '1 Koryntian|2 Koryntian|Galatów|Efezjan|Filipian|Kolosan|1 Tesaloniczan|2 Tesaloniczan|1 Tymoteusza|2 Tymoteusza|Tytusa|Filemona|Hebrajczyków|' +
  'Jakuba|1 Piotra|2 Piotra|1 Jana|2 Jana|3 Jana|Judy|Objawienie').split('|');
const SKROTY = ('rdz wj kpl lb pwt joz sdz rut 1sm 2sm 1kl 2kl 1krn 2krn ezd neh est hi ps prz kzn pnp iz jer lam eze dn oz jl am abd jon mi nah hab ' +
  'sof ag za mal mt mk lk jn dz rz 1ko 2ko gal ef flp kol 1ts 2ts 1tm 2tm tyt flm heb jak 1pt 2pt 1jn 2jn 3jn judy obj').split(' ');
const DODATKOWE = {mat: 40, mar: 41, luk: 42, ap: 66, dan: 27, przyp: 20, psalmu: 19, psalmy: 19, rodz: 1};
const NAZWY = {nwtsty: 'Biblia do studium', nwt: 'Biblia (Nowy Świat)', bi12: 'Biblia (starsze wydanie)', mwb: 'Program zebrań', w: 'Strażnica', wp: 'Strażnica (do rozpowszechniania)', g: 'Przebudźcie się!',
  pt14: 'Kurs pionierski (pt14)', lff: 'Ciesz się życiem na zawsze!', bt: 'Dokładne świadectwo (Dzieje)', lmd: 'Miłość do ludzi', od: 'Zorganizowani do spełniania woli Jehowy', scels: 'Kurs dla starszych (scels)',
  sfl: 'Podręcznik starszych (sfl)', it: 'Wnikliwe poznawanie Pism', jy: 'Jezus – droga, prawda i życie', th: 'Czytanie i nauczanie', be: 'Szkoła teokratyczna', km: 'Służba Królestwa', rr: 'Czyste wielbienie', lfb: 'Historie z Biblii', lvs: 'Miłość Boża'};
/* Dawne osobne tematy „Filmy…”. Myśli z filmów leżą teraz w zwykłych tematach, więc tych nie ma w drzewie ani w podpowiedziach. */
const FILMOWY = id => /^f-/.test(id);
const MAGAZYNY = ['meta', 'edycja', 'etyk', 'etyk_usun', 'bogata', 'przypiete', 'dzial', 'historia', 'kosz', 'galaz', 'przejrzane', 'galezie', 'temat', 'etgal', 'szkice', 'wyklady'];

const normW = s => (s || '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim();
/* To samo co normW, tylko kilka razy szybciej: każdy znak przeliczam raz i zapamiętuję w tabeli. Rzadkie znaki, których nie da się liczyć osobno, idą przez normW. */
const NS_T = new Uint16Array(65536).fill(65534), nsZnak = c => { const z = String.fromCharCode(c); if (!c || c >= 0xD800 && c < 0xE000 || c === 0x3A3 || c > 65500) return NS_T[c] = 65535; if (/\s/.test(z)) return NS_T[c] = 32; const r = z.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, ''); return NS_T[c] = !r ? 0 : r.length > 1 ? 65535 : /\s/.test(r) ? 32 : r.charCodeAt(0); };
let nsB = new Uint16Array(4096);
const normS = s => {
  if (!s) return ''; const n = s.length; if (nsB.length < n) nsB = new Uint16Array(n * 2); const B = nsB; let j = 0, odst = true, inny = false;
  for (let i = 0; i < n; i++) { const c = s.charCodeAt(i); let r = NS_T[c]; if (r === 65534) r = nsZnak(c); if (r === 65535) return normW(s); if (r === 32) { if (odst) { inny = true; continue; } odst = true; } else if (r === 0) { inny = true; continue; } else odst = false; if (r !== c) inny = true; B[j++] = r; }
  if (j && odst) { j--; inny = true; } if (!inny) return s; if (j <= 8192) return String.fromCharCode.apply(null, B.subarray(0, j)); let w = ''; for (let i = 0; i < j; i += 8192) w += String.fromCharCode.apply(null, B.subarray(i, Math.min(j, i + 8192))); return w;
};
const teraz = () => new Date().toISOString().slice(0, 19) + 'Z';
const czas = s => { const t = Date.parse((s || '').replace(/([+-]\d\d)(\d\d)$/, '$1:$2')); return isNaN(t) ? 0 : t; };
const slowa = s => normS(s).match(/[a-z0-9]{2,}/g) || [];
const rdzen = w => w.length >= 7 ? w.slice(0, -2) : w.length >= 5 ? w.slice(0, -1) : w;
const dzialZReguly = t => { const n = normS(t); return (REGULY.find(([, r]) => r.test(n)) || ['Nieprzypisane'])[0]; };
const nazwaPub = k => { if (NAZWY[k]) return NAZWY[k]; const m = /^(CO|CA-br|CA-co)-?pgm(\d\d)$/.exec(k || ''); return m ? {CO: 'Kongres', 'CA-br': 'Zgromadzenie z przedstawicielem', 'CA-co': 'Zgromadzenie obwodowe'}[m[1]] + ' 20' + m[2] : k || 'Inne'; };
const bibl = (b, r, w) => String(+b).padStart(2, 0) + String(+r || 1).padStart(3, 0) + String(+w || 0).padStart(3, 0);
const adres = p => ({url: 'https://www.jw.org/finder?wtlocale=P&' + p, app: 'jwlibrary:///finder?wtlocale=P&' + p});
const WERSET = /(?<![\p{L}\p{N}_])((?:[123] ?)?[A-ZŁŚŻ][a-ząćęłńóśźż]{1,14}\.?)\s?(\d{1,3}):(\d{1,3})/gu;
const NK = KSIEGI.map(normS), pamKs = new Map();
function ksiega(tok) {
  if (pamKs.has(tok)) return pamKs.get(tok);
  const licz = () => {
    const t = normS(tok).replace(/\./g, '').trim(), c = /^([123]) ?(.+)$/.exec(t), i = SKROTY.indexOf(t.replace(/ /g, ''));
    if (i >= 0) return i + 1; if (Object.hasOwn(DODATKOWE, t)) return DODATKOWE[t];
    const r = c ? c[2] : t; if (r.length < 3) return 0;
    return NK.findIndex(n => { if (!!c !== /^\d/.test(n) || c && n[0] !== c[1]) return false; if (c) n = n.slice(2); return n.startsWith(r) || r.length >= 5 && n.slice(0, 4) === r.slice(0, 4) && Math.abs(n.length - r.length) <= 3; }) + 1;
  };
  const w = licz(); pamKs.set(tok, w); return w;
}
function wersety(t) { const w = new Map(); for (const m of (t || '').matchAll(WERSET)) { const b = ksiega(m[1]); if (b) w.set([b, m[2], m[3]].join(), {nazwa: `${KSIEGI[b - 1]} ${m[2]}:${m[3]}`, ...adres('bible=' + bibl(b, m[2], m[3]))}); } return [...w.values()].slice(0, 40); }
/* Miejsca wersetów w tekście, razem z zakresem („Łuk. 22:42, 43”) i dalszymi adresami tej samej księgi („Ps. 15:1; 34:19”). */
function wersetyW(t) {
  if (!t || !/\d:\d/.test(t)) return [];
  const wy = []; for (const m of t.matchAll(WERSET)) {
    const pwt = /^Pr(awa)?\.?$/.test(m[1]) && /(?<!\p{L})Powt\p{L}*\.?\s$/iu.exec(t.slice(0, m.index)), pnp = m[1] === 'Pieśniami' && /Pieśń nad\s$/u.exec(t.slice(0, m.index)), b = pwt ? 5 : pnp ? 22 : ksiega(m[1]); if (!b) continue; let i = (pwt || pnp || m).index, c = +m[2], w = +m[3], k = m.index + m[0].length;
    for (;;) {
      let x, W = [w]; while (W.length < 40 && (x = /^(\s?[-–]\s?|,\s?)(\d{1,3})(?![\d:]|\s?\p{L}+\.?\s?\d)/u.exec(t.slice(k, k + 40))) && (x[1].trim() !== ',' || +x[2] === W.at(-1) + 1 || !/^\s?\p{L}{3}/u.test(t.slice(k + x[0].length, k + x[0].length + 5))) && +x[2] > W.at(-1) && +x[2] <= 176) { if (x[1].includes(',')) W.push(+x[2]); else for (let q = W.at(-1) + 1; q <= +x[2]; q++) W.push(q); k += x[0].length; }
      let ost = w; while (W.includes(ost + 1)) ost++; wy.push({i, k, b, c, W, nazwa: `${KSIEGI[b - 1]} ${c}:${t.slice(t.indexOf(':', i) + 1, k)}`, ...adres('bible=' + bibl(b, c, w) + (ost > w ? '-' + bibl(b, c, ost) : ''))});
      if (!(x = /^;\s?(\d{1,3}):(\d{1,3})(?!\d)/.exec(t.slice(k, k + 12)))) break; i = k + x[0].search(/\d/); c = +x[1]; w = +x[2]; k += x[0].length;
    }
  } return wy;
}
/* W długiej notatce skrót pokazuje miejsce, w którym jest werset, a nie początek. */
function okolicaW(t, b, c, S) {
  const x = t.length > 160 && t.includes(c + ':') && wersetyW(t).find(x => x.b === b && x.c === c && x.W.some(v => S.has(v))); let od = x && x.k > 150 ? x.i - 70 : 0; if (od > 0) od = t.indexOf(' ', od) + 1 || od; if (x && od > x.i) od = x.i;
  return (od ? '…' : '') + t.slice(od, Math.max(od + 160, x ? x.k : 0)).replace(/\s+/g, ' ') + (od + 160 < t.length ? '…' : '');
}
const guid = () => crypto.randomUUID().toUpperCase();
const klucz = (g, t) => g + '\u0001' + t;

/* ---------- ZIP ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ c >>> 1 : c >>> 1; t[i] = c; } return t; })();
const crc32 = d => { let c = -1; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ c >>> 8; return (c ^ -1) >>> 0; };
const przepusc = async (d, s) => new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(s)).arrayBuffer());
function czytajZip(u) {
  const v = new DataView(u.buffer, u.byteOffset, u.byteLength), zly = () => { throw Error('To nie jest prawidłowy plik kopii zapasowej.'); };
  let e = u.length - 22; while (e >= 0 && e > u.length - 65600 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0 || v.getUint32(e, true) !== 0x06054b50) zly();
  let p = v.getUint32(e + 16, true); const w = new Map();
  for (let i = v.getUint16(e + 10, true); i--;) {
    if (p + 46 > u.length || v.getUint32(p, true) !== 0x02014b50) zly();
    const nl = v.getUint16(p + 28, true), nazwa = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)), lok = v.getUint32(p + 42, true), dl = v.getUint32(p + 20, true);
    const od = lok + 30 + v.getUint16(lok + 26, true) + v.getUint16(lok + 28, true); if (od + dl > u.length) zly();
    w.set(nazwa, {nazwa, metoda: v.getUint16(p + 10, true), crc: v.getUint32(p + 16, true), rozm: v.getUint32(p + 24, true), dane: u.subarray(od, od + dl), czas: v.getUint32(p + 12, true)});
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return w;
}
async function zPliku(w) {
  if (w.metoda !== 0 && w.metoda !== 8) throw Error('Nieznany sposób kompresji w pliku kopii.');
  const d = w.metoda ? await przepusc(w.dane, new DecompressionStream('deflate-raw')) : w.dane.slice();
  if (crc32(d) !== w.crc) throw Error('Plik kopii jest uszkodzony. Zrób nową kopię.'); return d;
}
async function doPliku(nazwa, d, kompresuj = true) { return {nazwa, metoda: kompresuj ? 8 : 0, crc: crc32(d), rozm: d.length, dane: kompresuj ? await przepusc(d, new CompressionStream('deflate-raw')) : d}; }
function piszZip(W) {
  const cz = [], kat = []; let poz = 0; const T = new Date(), dos = ((T.getFullYear() - 1980 << 9 | T.getMonth() + 1 << 5 | T.getDate()) << 16 | T.getHours() << 11 | T.getMinutes() << 5 | T.getSeconds() >> 1) >>> 0;
  for (const w of W) {
    const n = new TextEncoder().encode(w.nazwa), wsp = (b, o) => { const v = new DataView(b.buffer); v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 4, w.metoda, true); v.setUint32(o + 6, w.czas ?? dos, true); v.setUint32(o + 10, w.crc, true); v.setUint32(o + 14, w.dane.length, true); v.setUint32(o + 18, w.rozm, true); v.setUint16(o + 22, n.length, true); return v; };
    const l = new Uint8Array(30), c = new Uint8Array(46); wsp(l, 4).setUint32(0, 0x04034b50, true); const v = wsp(c, 6); v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); v.setUint32(42, poz, true);
    cz.push(l, n, w.dane); kat.push(c, n); poz += 30 + n.length + w.dane.length;
  }
  const dl = kat.reduce((a, x) => a + x.length, 0), k = new Uint8Array(22), v = new DataView(k.buffer);
  v.setUint32(0, 0x06054b50, true); v.setUint16(8, W.length, true); v.setUint16(10, W.length, true); v.setUint32(12, dl, true); v.setUint32(16, poz, true);
  const wy = new Uint8Array(poz + dl + 22); let i = 0; for (const x of [...cz, ...kat, k]) { wy.set(x, i); i += x.length; } return wy;
}

/* ---------- pamięć urządzenia ---------- */
/* Sformatowana strona trzymana jako bajty zajmuje w pamięci połowę miejsca, a rozpakowuje się dopiero przy odczycie. Na zewnątrz zachowuje się jak {html, tekst} w tej samej kolejności, więc zapis i skróty do łączenia urządzeń są te same. */
const bogK = new TextEncoder(), bogD = new TextDecoder('utf-8', {ignoreBOM: true});
class Bogata {
  static z(v) { return v instanceof Bogata || !v || typeof v.html !== 'string' || !v.html.isWellFormed?.() ? v : new Bogata(v); }
  #u; #k;
  constructor(v) { this.#k = Object.keys(v); for (const k of this.#k) if (k !== 'html') this[k] = v[k]; this.#u = bogK.encode(v.html); Object.defineProperty(this, 'wsk', {value: [...new Set([...v.html.matchAll(/data-note="([^"]+)"/g)].map(m => m[1]))]}); }
  get html() { return bogD.decode(this.#u); }
  toJSON() { const o = {}; for (const k of this.#k) o[k] = k === 'html' ? this.html : this[k]; return o; }
}
const wskB = b => b.wsk || [...(b.html || '').matchAll(/data-note="([^"]+)"/g)].map(m => m[1]);
class MagazynIDB {
  /* iPhone potrafi zerwać połączenie z pamięcią albo odmówić zbyt dużego kawałka naraz. Wtedy łączę się od nowa i próbuję jeszcze raz, a czytam małymi porcjami. */
  async polacz() { this.db = await new Promise((ok, zle) => { const r = indexedDB.open('notatnik', 1); r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('pliki'); }; r.onsuccess = () => ok(r.result); r.onerror = () => zle(r.error); }); this.db.onclose = () => { this.db = null; }; return this.db; }
  async uparcie(f, ile = 5) {
    for (let i = 0; ; i++) try { if (!this.db) await this.polacz(); return await f(); }
      catch (e) { if (i >= ile || e?.name === 'QuotaExceededError' || e?.name === 'DataCloneError') throw e; try { this.db?.close(); } catch {} this.db = null; await new Promise(r => setTimeout(r, 300 * 2 ** i)); }
  }
  /* K: klucze tego działu po kolei. Następna porcja czyta się już wtedy, gdy poprzednia jest rozpakowywana. */
  async porcjami(p, f, K) {
    const z = r => new Promise((ok, zle) => { r.onsuccess = () => ok(r.result); r.onerror = () => zle(r.error); }); let ile = 40;
    const czytaj = async (i, n) => { for (;;) { const C = K.slice(i, i + n); try { const r = IDBKeyRange.bound(C[0], C.at(-1)), w = await this.uparcie(() => z(this.db.transaction('kv').objectStore('kv').getAll(r)), n > 1 ? 2 : 5); if (w.length !== C.length) throw Error('Pamięć urządzenia zmieniła się w trakcie czytania.'); return [C, w]; } catch (e) { if (n === 1) throw e; ile = n = n > 5 ? 5 : 1; } } };
    for (let i = 0, nast = K.length && czytaj(0, ile); i < K.length;) { const [C, w] = await nast; i += C.length; if (i < K.length) { nast = czytaj(i, ile); nast.catch(() => {}); } for (let j = 0; j < C.length; j++) f(C[j], w[j], C[j].slice(p.length + 1)); }
  }
  /* Każda wczytana kopia zostawia poprzednie wersje stron tematów i ich zbędne dublety. Gdyby przy starcie trafiały wszystkie do pamięci, telefon zamykałby Notatnik.
     Pomijam je już przy czytaniu, a chwilę po otwarciu przenoszę do „arch/…”: zostają na urządzeniu, ale start, kopie i łączenie urządzeń ich nie ruszają. */
  async otworz() {
    const K = await this.uparcie(() => new Promise((ok, zle) => { const r = this.db.transaction('kv').objectStore('kv').getAllKeys(); r.onsuccess = () => ok(r.result); r.onerror = () => zle(r.error); })), W = [], jest = new Map(); for (const k of K) { const p = k.slice(0, k.indexOf('/')); if (p === 'arch') continue; const L = jest.get(p); if (L) L.push(k); else jest.set(p, [k]); }
    this.arch = new Set(K.filter(k => k.startsWith('arch/')).map(k => k.slice(5))); const strony = new Set(), zywe = new Set(), znik = new Set(), groby = new Map(), H = new Map(), A = this.doArch = [], dod = (k, v) => W.push([k, v]);
    const F = {
      temat: (k, v) => { strony.add(v); dod(k, v); },
      edycja: (k, v, g) => { if (v.usunieta) { if (v.tresc) groby.set(g, v); } else if (strony.has(g)) zywe.add(v.tytul); dod(k, v); },
      kosz: (k, v, g) => { if (!v.ref && !strony.has(g) && zywe.has(v.n?.tytul) && (v.n.tresc || '').length > 1500) { znik.add(g); A.push(k); const e = groby.get(g); if (e) { e.tresc = ''; A.push('edycja/' + g); } } else dod(k, v); },
      historia: (k, h) => { if (!/^przed nowym układem|^wersja z (tego|drugiego) urządzenia \(/.test(h.powod)) return dod(k, h); const x = H.get(h.guid); if (!x) return H.set(h.guid, [k, h]); if (x[1].kiedy < h.kiedy) { A.push(x[0]); H.set(h.guid, [k, h]); } else A.push(k); },
      bogata: (k, v, g) => { if (znik.has(g)) A.push(k); else dod(k, Bogata.z(v)); }
    };
    for (const p of [...Object.keys(F), ...[...jest.keys()].filter(p => !F[p])]) if (jest.has(p)) await this.porcjami(p, F[p] || dod, jest.get(p));
    for (const [k, h] of H.values()) dod(k, h); for (const k of A) if (!k.startsWith('edycja/')) this.arch.add(k); return W;
  }
  async archiwum() {
    const A = (this.doArch || []).reverse(); this.doArch = [];  // kosz na końcu: gdy ktoś zamknie Notatnik w połowie, następnym razem dokończę
    for (let i = 0; i < A.length; i += 10) { await this.uparcie(() => new Promise((ok, zle) => { const t = this.db.transaction('kv', 'readwrite'), s = t.objectStore('kv'); t.oncomplete = () => ok(); t.onerror = t.onabort = () => zle(t.error);
      for (const k of A.slice(i, i + 10)) { const r = s.get(k); r.onsuccess = () => { const v = r.result; if (v === undefined) return; if (k.startsWith('edycja/')) { if (v.usunieta) s.put({...v, tresc: ''}, k); } else { s.put(v, 'arch/' + k); s.delete(k); } }; } })); await new Promise(r => setTimeout(r, 60)); }
  }
  wyczysc() { return new Promise((ok, zle) => { const t = this.db.transaction(['kv', 'pliki'], 'readwrite'); t.objectStore('kv').clear(); t.objectStore('pliki').clear(); t.oncomplete = () => ok(); t.onerror = t.onabort = () => zle(t.error); }); }
  plik(n) { return this.uparcie(() => new Promise((ok, zle) => { const r = this.db.transaction('pliki').objectStore('pliki').get(n); r.onsuccess = () => ok(r.result && new Uint8Array(r.result)); r.onerror = () => zle(r.error); })); }
  pisz(op, pliki) {  // wszystko albo nic
    return this.uparcie(() => new Promise((ok, zle) => { const t = this.db.transaction(['kv', 'pliki'], 'readwrite'), s = t.objectStore('kv'), p = t.objectStore('pliki');
      t.oncomplete = () => ok(); t.onabort = t.onerror = () => zle(t.error || Error('Brak miejsca w pamięci urządzenia.'));
      for (const [k, v] of op) v === undefined ? s.delete(k) : s.put(v instanceof Bogata ? v.toJSON() : v, k); for (const [k, v] of Object.entries(pliki)) p.put(v.slice().buffer, k); }));
  }
}

/* Własna gałąź: pomija słowa obecne niemal wszędzie; przy kilku słowach jedno trafienie w treści nie wystarcza. */
function haslaGalezi(nazwa) { const W = slowa(nazwa).filter(w => w.length >= 4), R = W.filter(w => !/^(jehow|jezus|bibli|bogie|bozy|boza|boze|chrystus|notat|werset|jest|ktor|jako|przez|dlacz)/.test(w)); const u = [...new Set((R.length ? R : W).map(w => /.{5}osc$/.test(w) ? w.slice(0, -3) : rdzen(w)))]; return u.map(w => (u.length > 1 ? '' : '!') + w); }
const BEZ_H = {sam: [], zl: []};
class Silnik {
  constructor(SQL, mag) { this.SQL = SQL; this.mag = mag; this.op = new Map(); this.pliki = {}; this.D = Object.fromEntries(MAGAZYNY.map(m => [m, new Map()])); this.n = new Map(); this.tagi = new Set(); this.raw = null; this.cofka = null; }
  async start(SQL) {
    const baza = this.mag.plik('baza').then(async b => [b, b && await zPliku(czytajZip(b).get('userData.db'))]); baza.catch(() => {});
    for (const [k, v] of await this.mag.otworz()) { const i = k.indexOf('/'); this.D[k.slice(0, i)]?.set(k.slice(i + 1), v); }
    for (const [g, b] of this.D.bogata) { const e = this.D.edycja.get(g); if (e && b.tekst === e.tresc) b.tekst = e.tresc; }  // jeden napis w pamięci zamiast dwóch takich samych
    const [b, d] = await baza; if (SQL) this.SQL = await SQL; if (b) { this.baza = b; this.raw = this.czytajBaze(d, true); this.zbuduj(); }
  }
  ust(m, k, v) { if (m === 'bogata') v = Bogata.z(v); if (m === 'przejrzane' && String(k).startsWith('usm:')) this.usmZmiana(v || this.D[m].get(k)); v === undefined ? this.D[m].delete(k) : this.D[m].set(k, v); this.op.set(m + '/' + k, v); }
  meta(k) { return this.D.meta.get(k); }
  znak(k, id) { return this.D.przejrzane.has(k + ':' + id); }
  /* Myśli z sercem (ulm) i usunięte (usm). Usunięta myśl znika z tematów, liczników i szukania, a tekst strony zostaje, żeby dało się ją przywrócić. */
  static kluczM(n) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < n.length; i++) { const k = n.charCodeAt(i); a = Math.imul(a ^ k, 2654435761); b = Math.imul(b ^ k, 1597334677); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
  mysl(k, n) { return !!this.D.przejrzane.get(k + ':' + Silnik.kluczM(n))?.tak; }
  usm() { if (!this._us) { this._us = {n: new Set(), id: new Set()}; for (const [k, v] of this.D.przejrzane) if (typeof k === 'string' && k.startsWith('usm:') && v?.tak) v.id ? this._us.id.add(v.id) : this._us.n.add(v.n); } return this._us; }
  usmMa(n) { return this.usm().n.has(n); }
  usmIle() { const u = this.usm(); return u.n.size + u.id.size; }
  usunieteM() { return [...this.D.przejrzane].filter(([k, v]) => String(k).startsWith('usm:') && v?.tak).map(x => x[1]).sort((a, b) => a.kiedy < b.kiedy ? 1 : -1); }
  get usmWer() { return this._usW || 0; }
  usmZmiana(v) { this._us = null; this._usW = (this._usW || 0) + 1; this._sW = null; if (v?.n && !v.id) { let ile = 0; for (const [g, c] of this._ssz || []) if (c.t && (v.x && c.t.includes(v.x) || c.L.some(l => l.n === v.n))) { ile++; this._ssz.delete(g); this._lic?.delete(g); } if (!ile) { this._ssz?.clear(); this._lic?.clear(); } } }
  /* Skarbiec i wydarzenia bez usuniętych pozycji. Ta sama lista wraca, dopóki nic się nie zmieni. */
  zbiorT(k) { const T = this.meta(k)?.T; if (!T) return []; const S = this._sW ||= {}; if (S[k]?.T !== T) { const id = this.usm().id; S[k] = {T, L: id.size ? T.filter(x => !id.has(x.id)) : T}; } return S[k].L; }
  async utrwal() { const op = this.op, pl = this.pliki; if (!op.size && !Object.keys(pl).length) return; this.op = new Map(); this.pliki = {}; try { await this.mag.pisz(op, pl); } catch (e) { this.op = new Map([...op, ...this.op]); this.pliki = {...pl, ...this.pliki}; throw Error('Nie udało się zapisać w pamięci urządzenia: ' + (e?.message || e)); } }

  /* ---- odczyt kopii JW Library ---- */
  czytajBaze(u8, znana) {
    let db; const W = {noty: new Map(), tagi: new Set(), ost: ''};
    try {
      db = new this.SQL.Database(u8); const kol = t => (db.exec(`PRAGMA table_info(${t})`)[0]?.values || []).map(r => r[1]);
      if (!znana && db.exec('PRAGMA integrity_check')[0].values[0][0] !== 'ok') throw Error('Baza w tej kopii jest uszkodzona.');
      if (!['Guid', 'Title', 'Content', 'LastModified', 'Created', 'BlockType'].every(k => kol('Note').includes(k)) || !KOL_LOK.every(k => kol('Location').includes(k))) throw Error('Ta kopia pochodzi z wersji JW Library, której Notatnik nie zna. Zaktualizuj JW Library i zrób nową kopię.');
      W.ost = db.exec('SELECT LastModified FROM LastModified')[0].values[0][0];
      const idz = (q, f) => { const s = db.prepare(q); while (s.step()) f(s.get()); s.free(); }, lok = new Map(), nid = new Map();
      idz(`SELECT LocationId,${KOL_LOK} FROM Location`, r => lok.set(r[0], Object.fromEntries(KOL_LOK.map((k, i) => [k, r[i + 1]]))));
      idz('SELECT n.NoteId,n.Guid,n.Title,n.Content,n.LastModified,n.Created,n.BlockType,n.BlockIdentifier,n.LocationId,u.ColorIndex,u.UserMarkGuid FROM Note n LEFT JOIN UserMark u USING(UserMarkId)', r => {
        const x = {t: r[2] || '', c: r[3] || '', zm: r[4], utw: r[5], ref: {lok: lok.get(r[8]) || null, um: r[10], bt: r[6], bi: r[7], kolor: r[9] || 0}, tagi: []}; W.noty.set(r[1], x); nid.set(r[0], x); });
      idz('SELECT Name FROM Tag WHERE Type=1', r => W.tagi.add(r[0]));
      idz('SELECT m.NoteId,t.Name FROM TagMap m JOIN Tag t USING(TagId) WHERE t.Type=1 AND m.NoteId NOT NULL', r => nid.get(r[0])?.tagi.push(r[1]));
      return W;
    } catch (e) { if (/not a database|malformed/.test(e.message)) throw Error('Nie udało się odczytać bazy z tej kopii.'); throw e; } finally { db?.close(); }
  }

  /* ---- model w pamięci: kopia + dziennik zmian ---- */
  zbuduj() {
    this.n = new Map(); this.odwr = null; this.dup = null; this._dr = null; this._mi = null; const zm = new Map();
    for (const e of this.D.etyk.values()) { if (!zm.has(e.guid)) zm.set(e.guid, []); zm.get(e.guid).push(e); }
    const etyk = (g, t) => { const s = new Set(t); for (const e of zm.get(g) || []) e.dodana ? s.add(e.nazwa) : s.delete(e.nazwa); return s; };
    for (const [g, r] of this.raw.noty) { const e = this.D.edycja.get(g); if (!e?.usunieta) this.wstaw(g, e ? e.tytul : r.t, e ? e.tresc : r.c, e ? e.zmieniono : r.zm, r.utw, r.ref, etyk(g, r.tagi)); }
    for (const [g, e] of this.D.edycja) if (!e.usunieta && !this.raw.noty.has(g)) this.wstaw(g, e.tytul, e.tresc, e.zmieniono, e.utworzono, e.ref, etyk(g, []));
    const uz = this.uzycia(); this.tagi = new Set(uz.keys()); for (const t of this.raw.tagi) if (!this.D.etyk_usun.has(t)) this.tagi.add(t);
  }
  uzycia() { const m = new Map(); for (const n of this.n.values()) for (const t of n.tagi) m.set(t, (m.get(t) || 0) + 1); return m; }
  wstaw(g, ...a) { this._wstaw(g, ...a); if (this._mi) this.doIndeksu(this.n.get(g)); }
  _wstaw(g, t, c, zm, utw, ref, tagi) {
    const L = ref?.lok, d = {guid: g, tytul: t, tresc: c, zmieniono: zm, utworzono: utw, ref: ref || null, tagi, zrodlo: '', b: L?.BookNumber || 0, c: L?.ChapterNumber || 0, w: ref?.bt === 2 ? ref.bi : 0, k: L?.KeySymbol, kolor: ref?.kolor || 0, tz: czas(zm), tu: czas(utw), nt: normS(t), nc: normS(c)};
    if (d.b) { d.zrodlo = `${KSIEGI[d.b - 1] || d.b} ${d.c || ''}${d.w ? ':' + d.w : ''}`; d.adr = 'bible=' + bibl(d.b, d.c, d.w); }
    else if (L && (L.KeySymbol || L.DocumentId)) { const i = String(L.IssueTagNumber || ''); d.zrodlo = nazwaPub(L.KeySymbol) + (i.length >= 6 ? ` ${i.slice(4, 6)}/${i.slice(0, 4)}` : '') + (L.Title?.trim() ? ' – ' + L.Title.trim() : ''); if (L.DocumentId) d.adr = 'docid=' + L.DocumentId + (ref.bt === 1 ? '&par=' + ref.bi : ''); }
    d.nz = normS(d.zrodlo); d.ne = normS([...tagi].join(' | ')); this.wyrzuc(g);
    if (this.odwr) this.doOdwr(d); this.n.set(g, d);
  }
  /* Początki słów notatki i spis, w których notatkach są. Potrzebne tylko do „Podobnych notatek”, więc powstają dopiero przy nich. */
  rdzN(d) { return d.rdz ||= new Set(((d.nt + ' ' + d.nc).match(/[a-z0-9]{5,}/g) || []).map(x => x.slice(0, 6))); }
  doOdwr(d) { for (const x of this.rdzN(d)) { let s = this.odwr.get(x); if (!s) this.odwr.set(x, s = new Set()); s.add(d.guid); } }
  podobneN(g) {
    const n = this.n.get(g), N = this.n.size, pkt = new Map(); if (!n) return []; if (!this.odwr) { this.odwr = new Map(); for (const d of this.n.values()) this.doOdwr(d); }
    for (const x of this.rdzN(n)) { const s = this.odwr.get(x); if (s.size > 1 && s.size < N / 8) for (const o of s) if (o !== g) pkt.set(o, (pkt.get(o) || 0) + Math.log(N / s.size)); }
    return [...pkt].filter(x => x[1] > 9).map(([o, p]) => [o, p / Math.sqrt(8 + this.rdzN(this.n.get(o)).size)]).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([o]) => { const m = this.n.get(o); return {guid: o, tytul: m.tytul.trim() || m.tresc.trim().slice(0, 70), zrodlo: m.zrodlo}; });
  }
  wyrzuc(g) { const s = this.n.get(g); if (s) { if (this.odwr) for (const x of this.rdzN(s)) this.odwr.get(x)?.delete(g); this.n.delete(g); } }

  /* ---- drzewo myśli ---- */
  drzewo() {
    if (this._dr) return this._dr; const D = DRZEWO.map(([id, nazwa, g]) => ({id, nazwa, g: g.map(([i, n, s]) => ({id: i, nazwa: n, s: s.split(' ')}))}));
    for (const [id, y] of this.D.galezie) { if (id === 'zyciorysy') continue; const pz = PRZENIES[id], x = pz && y.pien === pz[0] ? {...y, pien: pz[3] || 'grzechy', nazwa: pz[1] && y.nazwa === pz[1] ? pz[2] : y.nazwa} : y, st = D.flatMap(p => p.g).find(g => g.id === id); if (st) st.nazwa = x.nazwa; else { const naz = x.pien === 'zyc' ? [] : haslaGalezi(x.nazwa), sam = [...new Set((x.slowa || '').split(',').flatMap(s => { const h = haslaGalezi(s); return h.length === 1 ? h : []; }))]; D.find(p => p.id === x.pien)?.g.push({id, nazwa: x.nazwa, wlasna: true, moj: !!x.moj, slowa: x.slowa || '', sam: [...sam, ...naz.length === 1 ? naz : []].map(s => s.slice(1)), s: [...new Set([...naz, ...sam])]}); } }
    { const k = x => x.id === 'zyciorysy' ? '' : x.id; D.find(p => p.id === 'zyc')?.g.sort((a, b) => k(a) < k(b) ? -1 : 1); }  // osoby według nazwiska
    const lek = new Map(), cale = new Map(), dod = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
    for (const p of D) p.g = p.g.filter(g => !FILMOWY(g.id));
    for (const p of D) for (const g of p.g) for (let r of g.s) { let w = 1; if (r[0] === '!') { w = 2; r = r.slice(1); } if (r[0] === '=') dod(cale, r.slice(1), [g.id, w]); else dod(lek, r.slice(0, 3), [r, g.id, w]); }
    this._gal = new Map(D.flatMap(p => p.g.map(g => [g.id, {...g, pien: p.id, pienNazwa: p.nazwa}]))); this._lek = lek; this._cale = cale; this._slk = new Map(); this._lekK = null; this._wer = (this._wer || 0) + 1; return this._dr = D;
  }
  /* Których tematów dotyczy słowo (sam) i z czego może powstać hasło, gdy złączy się z następnym słowem (zl). Zapamiętane, bo te same słowa wracają tysiące razy. */
  hasloW(w) {
    let r = this._slk.get(w); if (r) return r; const sam = [], zl = []; for (const [g, k] of this._cale.get(w) || []) sam.push([g + ' ' + w, g, k, w]);
    for (const L of w.length > 2 ? [this._lek.get(w.slice(0, 3)) || []] : (this._lekK ||= [...this._lek].reduce((M, [k, L]) => { for (const x of [k.slice(0, 1), k.slice(0, 2)]) (M.get(x) || M.set(x, []).get(x)).push(L); return M; }, new Map())).get(w) || []) for (const [r, g, k] of L) { if (w.length > 2 && w.startsWith(r)) sam.push([g + ' ' + r, g, k, r]); else if (r.length > w.length && r.startsWith(w)) zl.push([g + ' ' + r, g, k, r]); }
    r = sam.length || zl.length ? {sam, zl} : BEZ_H; this._slk.set(w, r); return r;
  }
  /* Propozycje gałęzi: etykieta waży najwięcej, potem tytuł, potem treść. */
  punkty(n) {
    this.drzewo(); if (n.kl && n.klw === this._wer) return n.kl; const P = new Map(), wl = new Map(), bezW = t => t.replace(/\b(?:[123] ?)?[a-z]{2,15}\.? ?\d{1,3}(?::\d[\d,; :-]*)?/g, m => /:/.test(m) ? ' ' : m);  // „1 Piotra 3:12” to adres, a nie notatka o Piotrze
    const licz = (t, waga, max, zr) => { const W = t.match(/[a-z0-9]+/g) || [], ile = new Map(), dod = ([kl, g, k]) => { const e = ile.get(kl); if (e) { e[1] = k; e[2]++; } else ile.set(kl, [g, k, 1]); };
      for (let i = 0; i < W.length; i++) { const {sam, zl} = this.hasloW(W[i]); for (const x of sam) dod(x); if (zl.length && i + 1 < W.length) { const d = W[i] + W[i + 1]; for (const x of zl) if (d.startsWith(x[3])) dod(x); if (i + 2 < W.length) { const u = d + W[i + 2]; for (const x of zl) if (u.startsWith(x[3])) dod(x); } } }
      for (const [kl, [g, k, x]] of ile) { if (g.startsWith('w-')) { if (!wl.has(g)) wl.set(g, new Set()); wl.get(g).add(kl); } let p = P.get(g); if (!p) P.set(g, p = {g, p: 0, rdz: new Set(), moc: 0, et: 0}); p.p += k * waga * Math.min(x, max); p.rdz.add(kl); if (k > 1) p.moc += Math.min(x, max); if (zr && k > 1) p.et = 1; } };
    licz(n.ne.split(' | ').filter(e => !OGOLNE.test(e.trim())).join(' | '), 5, 2, 1); licz(bezW(n.nt), 2.5, 1); licz(bezW(n.nc), 1, 3); if (n.k === 'pt14') { const p = P.get('pionier') || {g: 'pionier', p: 0, rdz: new Set(), moc: 0, et: 0}; p.p += .5; P.set('pionier', p); }
    for (const e of n.ne.split(' | ')) { for (const g of this.D.etgal.get(e) || []) if (this._gal.has(g)) P.set(g, {...(P.get(g) || {g, rdz: new Set(), moc: 0}), p: 500, et: 2}); }  // zapamiętany wybór użytkownika
    for (const [g, z] of wl) if (z.size < Math.min(2, this._gal.get(g).s.length) && !this._gal.get(g).sam?.some(s => z.has(g + ' ' + s))) P.delete(g); else P.get(g).p += 1000;  // własne gałęzie mają pierwszeństwo
    n.klw = this._wer; return n.kl = [...P.values()].filter(x => x.p >= 2).sort((a, b) => b.p - a.p).slice(0, 4);
  }
  propozycje(n) { return this.punkty(n).map(x => x.g); }
  /* Tematy na tyle pewne, by dopisać bez pytania (najwyżej 3). Przy niejasności zwraca pustą listę. */
  pewne(n, dluga) {
    const L = this.punkty(n), wl = L.filter(x => x.p >= 500); if (wl.length) return wl.slice(0, 3).map(x => x.g);
    const et = L.filter(x => x.et); if (et.length) return et.filter(x => x.p >= et[0].p * .5).slice(0, 3).map(x => x.g);
    const a = L[0], ok = x => !['postacie', 'zyc'].includes(this._gal.get(x.g).pien) && x.moc >= 2 && x.p >= (dluga ? 12 : 5) && x.moc >= (dluga ? 4 : 2) && !(dluga && x.g === 'rozmowy'); if (!a || !ok(a)) return [];
    const blisko = L.filter(x => x.p > a.p * .6); return blisko.length > 2 || !blisko.every(ok) ? [] : blisko.map(x => x.g);
  }
  galazN(n) { const p = this.D.galaz.get(n.guid); this.drzewo(); return p && this._gal.has(p) ? {id: p, pewna: true} : {id: this.propozycje(n)[0], pewna: false}; }
  opisG(id) { this.drzewo(); const g = this._gal.get(id); return g && {id, nazwa: g.nazwa, pien: g.pienNazwa}; }

  /* ---- przegląd ---- */
  grupy() {
    const ukr = this.ukryta(), G = {pewne: [], program: [], tytul: [], krotkie: [], reszta: []}, T = new Map(), widz = new Map(), ile = t => (t.match(/[\p{L}\p{N}]+/gu) || []).length;
    for (const n of [...this.n.values()].sort((a, b) => b.tagi.size - a.tagi.size || a.tu - b.tu)) {
      let dup = false; if (n.nc) { const k = [n.nt, n.nc, JSON.stringify(n.ref?.lok || ''), n.ref?.bt, n.ref?.bi].join('\u0001'); dup = widz.has(k); widz.set(k, 1); }
      const g = n.guid; if (this.D.przejrzane.has(g) || this.D.galaz.has(g) || this.D.przypiete.has(g) || ukr(n)) continue; const bez = !n.tagi.size, dl = ile(n.tresc);
      if (bez && (dup || !n.nt && !n.nc)) G.pewne.push(n); else if (bez && !n.nc) G.tytul.push(n); else if (bez && n.k === 'mwb' && dl <= 8) G.program.push(n); else if (bez && dl <= 8) G.krotkie.push(n);
      else { const p = this.propozycje(n)[0]; if (!p) G.reszta.push(n); else { const x = this._gal.get(p).pien; if (!T.has(x)) T.set(x, []); T.get(x).push(n); } }
    }
    for (const p of this.drzewo()) G['pien-' + p.id] = (T.get(p.id) || []).sort((a, b) => { const x = this.propozycje(a)[0], y = this.propozycje(b)[0]; return x < y ? -1 : x > y ? 1 : b.tz - a.tz; });
    return G;
  }
  przegladStan() { const G = this.grupy(), w = {}; for (const [k, v] of Object.entries(G)) w[k] = v.length; return {grupy: w, zrobione: new Set([...this.D.przejrzane.keys(), ...this.D.galaz.keys()].filter(g => this.n.has(g))).size, kosz: this.D.kosz.size, pnie: this.drzewo().map(p => ({id: p.id, nazwa: p.nazwa}))}; }
  przeglad(gr) { const W = this.grupy()[gr] || []; return {razem: W.length, guidy: W.map(n => n.guid)}; }
  karta(g) { const n = this.n.get(g); return n && {guid: g, tytul: n.tytul.trim(), tresc: n.tresc.trim(), zrodlo: n.zrodlo, utworzono: n.utworzono, tagi: [...n.tagi], kolor: n.kolor, podobna: this.znajdzMysl(this.mysliN(n)[0]?.t || '', g, 1, .6)[0], prop: this.propozycje(n).slice(0, 3).map(x => this.opisG(x))}; }

  /* ---- odczyt dla ekranów ---- */
  dzial(t) { return this.D.dzial.get(t) || dzialZReguly(t); }
  zmianIle() { return new Set([...this.D.edycja.keys(), ...[...this.D.etyk.values()].map(e => e.guid)]).size; }
  stan() {
    if (!this.raw) return {gotowe: false}; const uz = this.uzycia(), bib = new Map(), pub = new Map(); let wsz = 0, bez = 0, puste = 0, prz = 0, nieznane = 0; const gal = new Map(), ukr = this.ukryta(), jestStara = this.ktoraStara(this.meta('stare') || this.staraDo()), zl = this.podlaczone(); let st = 0, doKosza = 0;
    for (const n of this.n.values()) {
      if (n.b) { if (!bib.has(n.b)) bib.set(n.b, new Map()); const m = bib.get(n.b); m.set(n.c, (m.get(n.c) || 0) + 1); } else if (n.k) pub.set(n.k, (pub.get(n.k) || 0) + 1);
      if (jestStara(n)) { st++; if (!zl.has(n.guid)) doKosza++; } if (ukr(n)) continue;
      if (n.nt || n.nc) { wsz++; if (!n.tagi.size) bez++; } else puste++; if (this.D.przypiete.has(n.guid)) prz++;
      const x = this.galazN(n); if (!x.id) nieznane++; else { const l = gal.get(x.id) || [0, 0]; l[x.pewna ? 0 : 1]++; gal.set(x.id, l); }
    }
    return {gotowe: true, nieznane, stare: {schowane: !!this.meta('stare'), ile: st, doKosza}, praca: this.meta('ai_praca') ? {tryb: this.meta('ai_praca').tryb, zostalo: this.meta('ai_praca').czeka.length, ile: this.meta('ai_praca').ile} : null, nowe: this.meta('nowe') ? {kiedy: this.meta('nowe').kiedy, bez: this.meta('nowe').wpisy.filter(x => x.stan === 'bez' && this.n.has(x.guid)).length, ile: this.meta('nowe').wpisy.length} : null, drzewo: this.drzewo().map(p => { const g = p.g.map(g => ({id: g.id, nazwa: g.nazwa, wlasna: !!g.wlasna, moj: g.moj, slowa: g.slowa, strona: this.stronaT(g.id), spis: this.spisT(g.id), pewne: gal.get(g.id)?.[0] || 0, prop: gal.get(g.id)?.[1] || 0})); return {id: p.id, nazwa: p.nazwa, g, pewne: g.reduce((a, x) => a + x.pewne, 0), prop: g.reduce((a, x) => a + x.prop, 0)}; }), dzialy: DZIALY, tagi: [...this.tagi].map(t => ({nazwa: t, ile: uz.get(t) || 0, dzial: this.dzial(t), s: normS(t)})).sort((a, b) => a.s < b.s ? -1 : 1),
      biblia: [...bib].sort((a, b) => a[0] - b[0]).map(([nr, m]) => ({nr, nazwa: KSIEGI[nr - 1] || String(nr), ile: [...m.values()].reduce((a, b) => a + b, 0), rozdz: [...m].sort((a, b) => a[0] - b[0])})),
      publikacje: [...pub].sort((a, b) => b[1] - a[1]).map(([k, ile]) => ({k, nazwa: nazwaPub(k), ile})), licz: {wszystkie: wsz, przypiete: prz, bez, puste, kosz: this.D.kosz.size},
      zmiany: this.zmianIle(), kopia: this.meta('kopia_z'), urzadzenie: this.meta('urzadzenie'), wlasna: this.meta('wlasna'), wlasna_zm: this.meta('wlasna_zm'), cofnij: this.cofka?.powod};
  }
  ocena(n, term, frazy, wsz = true) {
    let pkt = 0, traf = 0; for (const f of frazy) if (n.nt.includes(f)) pkt += 14; else if (n.nc.includes(f) || n.ne.includes(f)) pkt += 9; else return 0;
    for (const [w, r] of term) { let p = 0; if (n.nt.includes(r)) p += n.nt.includes(w) ? 10 : 6; if (n.ne.includes(r)) p += n.ne.includes(w) ? 8 : 5; if (n.nc.includes(w)) p += 4 + Math.min(n.nc.split(w).length - 1, 5) * .4; else if (n.nc.includes(r)) p += 2; if (n.nz.includes(r)) p += 5; if (p) traf++; else if (wsz) return 0; pkt += p; }
    return wsz || traf && traf * 2 >= term.length ? pkt : 0;
  }
  lista(q) {
    const g = k => q.get(k) || '', szuk = g('q').trim(), widok = g('widok'), sort = g('sort'), P = this.D.przypiete; let W, luzne = false, term = [];
    if (widok === 'kosz') W = [...this.D.kosz.values()].sort((a, b) => a.kiedy < b.kiedy ? 1 : -1).map(k => ({...k.n, nt: normS(k.n.tytul), nc: normS(k.n.tresc), ne: normS(k.n.tagi.join(' ')), nz: normS(k.n.zrodlo)}));
    else {
      W = [...this.n.values()].filter(n => { const pusta = !n.nt && !n.nc; return widok === 'puste' ? pusta : !pusta || g('gal') || g('tag') && n.tagi.has(g('tag')); });
      if (g('stare') !== '1' && (g('gal') || ['wszystkie', 'bez', 'puste'].includes(widok))) { const ukr = this.ukryta(); W = W.filter(n => !ukr(n)); }
      if (!szuk && !g('stare')) { const F = new Set([...this.D.temat].filter(([a]) => FILMOWY(a)).map(([, x]) => x)); if (F.size) W = W.filter(n => !F.has(n.guid)); }
      if (g('bezstron')) { const S = new Set(this.D.temat.values()); W = W.filter(n => !S.has(n.guid)); }
      if (widok === 'przypiete') W = W.filter(n => P.has(n.guid)); if (widok === 'bez') W = W.filter(n => !n.tagi.size); if (g('tag')) W = W.filter(n => n.tagi.has(g('tag')));
      if (g('dzial')) { const z = new Set([...this.tagi].filter(t => this.dzial(t) === g('dzial'))); W = W.filter(n => [...n.tagi].some(t => z.has(t))); }
      if (g('gal')) { const x = g('gal'); this.drzewo(); W = W.filter(n => { const y = this.galazN(n); n.pw = y.pewna; return x === '?' ? !y.id : y.id === x || y.id && this._gal.get(y.id).pien === x; }); }
      if (g('ks')) W = W.filter(n => n.b === +g('ks') && (!g('roz') || n.c === +g('roz'))); if (g('pub')) W = W.filter(n => n.k === g('pub') && !n.b);
    }
    const pkt = new Map();
    if (szuk) {
      const m = /^((?:[123] ?)?[^\d:]+?)\s*(\d{1,3})(?::(\d{1,3}))?$/.exec(szuk), ref = m && ksiega(m[1]), cudz = /["„”]([^"„”]+)["„”]/g, frazy = [...szuk.matchAll(cudz)].map(x => normS(x[1])); term = slowa(szuk.replace(cudz, ' ')).map(w => [w, rdzen(w)]);
      for (const n of W) { let p; if (ref) { p = n.b === ref && n.c === +m[2] && (!m[3] || n.w === +m[3]) ? 100 : 0; if (!p) for (const x of (n.tytul + '\n' + n.tresc).matchAll(WERSET)) if (+x[2] === +m[2] && (!m[3] || +x[3] === +m[3]) && ksiega(x[1]) === ref) { p = 50; break; } } else p = this.ocena(n, term, frazy); if (p) pkt.set(n.guid, p); }
      if (!pkt.size && term.length > 1 && !ref) { luzne = true; for (const n of W) { const p = this.ocena(n, term, frazy, false); if (p) pkt.set(n.guid, p); } }
      W = W.filter(n => pkt.has(n.guid));
    }
    if (widok !== 'kosz') W.sort(szuk && !sort ? (a, b) => pkt.get(b.guid) - pkt.get(a.guid) || b.tz - a.tz : sort === 'najstarsze' ? (a, b) => a.tu - b.tu : sort === 'utworzone' ? (a, b) => b.tu - a.tu : sort === 'tytul' ? (a, b) => !a.nt - !b.nt || (a.nt < b.nt ? -1 : a.nt > b.nt ? 1 : 0)
      : sort === 'biblia' || g('ks') && !sort ? (a, b) => (a.b || 99) - (b.b || 99) || a.c - b.c || a.w - b.w : g('gal') ? (a, b) => (this.stronaT(g('gal')) === b.guid) - (this.stronaT(g('gal')) === a.guid) || (b.pw ? 1 : 0) - (a.pw ? 1 : 0) || b.tz - a.tz : (a, b) => b.tz - a.tz);
    if (g('bezstron') && !szuk && widok === 'wszystkie') { const f = n => n.tagi.has('Filmy jw.org') ? 1 : 0; W.sort((a, b) => f(a) - f(b)); }  // spisy filmów nie zasłaniają własnych notatek
    const od = +g('od') || 0;
    return {razem: W.length, luzne, guidy: g('guidy') ? W.map(n => n.guid) : null, notatki: W.slice(od, od + 60).map(n => { let i = 0; for (const [, r] of term) { i = n.nc.indexOf(r); if (i >= 0) break; } i = Math.max(0, i - 50); return {guid: n.guid, tytul: n.tytul.trim(), skrot: (i ? '…' : '') + n.tresc.slice(i, i + 190).replace(/\s+/g, ' '), tagi: [...n.tagi], zrodlo: n.zrodlo, kolor: n.kolor, zmieniono: n.zmieniono, pewna: g('gal') ? !!n.pw : undefined, strona: !!g('gal') && this.stronaT(this.D.galaz.get(n.guid)) === n.guid}; })};
  }
  /* Co już masz do wersetu: myśli ze stron tematów i notatki, które przy nim zapisałeś albo które go wymieniają. */
  werset(b, c, W, poza) {
    const strony = new Map([...this.D.temat].map(([a, x]) => [x, a])), S = new Set(W), ma = t => t.includes(c + ':') && wersetyW(t).some(x => x.b === b && x.c === c && x.W.some(v => S.has(v))), mysli = [], noty = []; this.drzewo();
    for (const n of this.n.values()) {
      if (n.guid === poza) continue; const gal = strony.get(n.guid);
      if (gal) { if (n.tresc.includes(c + ':')) for (const l of n.tresc.split('\n')) if (ma(l)) mysli.push({guid: n.guid, gal, temat: n.tytul.trim(), tekst: l.replace(/^[•☐☑\s]+/, '')}); continue; }
      if (!n.nt && !n.nc) continue; const P = n.b === b && n.c === c && S.has(n.w) || /\d:\d/.test(n.tytul) || n.tresc.includes(c + ':') ? this.przyWersie(n).filter(x => x.b === b && x.c === c && x.W.some(v => S.has(v))) : []; if (!P.length) continue;
      const caly = P.some(x => x.caly), tekst = caly ? n.tresc.trim() : [...new Set(P.map(x => x.tekst))].join('\n'); noty.push({guid: n.guid, tytul: n.tytul.trim(), skrot: okolicaW(n.tresc.trim(), b, c, S), przy: caly, moja: !this.raw.noty.has(n.guid), tekst, tz: n.tz});
    }
    // Ta sama myśl dopisana z notatki do tematu nie pokazuje się drugi raz obok niej.
    const N = noty.map(x => normS(x.tekst)).filter(x => x.length > 30), bezZr = t => normS(t.replace(/\s*\([^()]*\)\s*$/, ''));
    return {mysli: N.length ? mysli.filter(m => { const x = bezZr(m.tekst); return x.length < 20 || !N.some(y => y.includes(x)); }) : mysli, noty: noty.sort((x, y) => y.przy - x.przy || y.moja - x.moja || y.tz - x.tz)};
  }
  /* Stare notatki: wszystko z ostatniej wczytanej kopii JW Library poza stronami tematów i przypiętymi. Nowsze zostają widoczne. */
  staraDo() { return Math.max(czas(this.meta('baza_zm')), czas(this.meta('kopia_z'))); }
  ktoraStara(doKiedy) { const S = new Set(this.D.temat.values()); return n => n.tu <= doKiedy && !S.has(n.guid) && !this.D.przypiete.has(n.guid); }
  ukryta() { const d = this.meta('stare'), st = d ? this.ktoraStara(d) : () => false, F = new Set([...this.D.temat].filter(([a]) => FILMOWY(a)).map(([, g]) => g)); return F.size ? n => F.has(n.guid) || st(n) : st; }
  stare(co) {
    if (co === 'pokaz') return void this.ust('meta', 'stare'); if (![...this.D.temat.values()].some(g => this.n.has(g))) throw Error('Najpierw wczytaj plik z ułożonymi tematami.');
    if (co === 'schowaj') return void this.ust('meta', 'stare', this.staraDo());
    if (co !== 'kosz') throw Error('Nieznane polecenie.');
    const f = this.ktoraStara(this.meta('stare') || this.staraDo()), zl = this.podlaczone(), L = [...this.n.values()].filter(n => f(n) && !zl.has(n.guid)); for (const n of L) this.usun(n.guid); this.ust('meta', 'stare', this.meta('stare') || this.staraDo()); return {ile: L.length};
  }
  /* Długie notatki, do których prowadzą odnośniki ze stron tematów. */
  podlaczone() { const w = new Set(); for (const g of this.D.temat.values()) { const b = this.D.bogata.get(g); if (b) for (const m of wskB(b)) w.add(m); } return w; }
  notatka(g) {
    const n = this.n.get(g); if (!n) throw Error('Nie ma takiej notatki.'); const b = this.D.bogata.get(g), uz = this.uzycia(), tekst = ' ' + n.nt + ' ' + n.nc;
    const pomin = new Set('ktos jest kiedy jehowa ktory ktorzy przez bycia moze tych naszych'.split(' ')), prop = [], zb = new Set(tekst.match(/[a-z0-9]{3,}/g) || []), poczatki = new Set(); for (const w of zb) for (let i = 3; i <= w.length; i++) poczatki.add(w.slice(0, i));
    for (const t of this.tagi) { if (n.tagi.has(t) || !uz.get(t)) continue; const ws = slowa(t.includes(':') ? t.slice(t.indexOf(':') + 1) : t).filter(w => w.length >= 4 && !pomin.has(w)); if (ws.length && ws.every(w => poczatki.has(rdzen(w)))) prop.push([ws.length * 3 + Math.log(uz.get(t) + 1), t]); }
    const kr = o => { const m = this.n.get(o); return {guid: o, tytul: m.tytul.trim() || m.tresc.trim().slice(0, 70), zrodlo: m.zrodlo}; };
    return {guid: g, tytul: n.tytul, tresc: n.tresc, tagi: [...n.tagi], zrodlo: n.zrodlo, ...(n.adr ? adres(n.adr) : {}), kolor: n.kolor, zmieniono: n.zmieniono, utworzono: n.utworzono, html: b && b.tekst === n.tresc ? b.html : null, przyp: this.D.przypiete.has(g), stronaTematu: [...this.D.temat.values()].includes(g), galaz: this.D.galaz.has(g) ? this.opisG(this.D.galaz.get(g)) : null, galProp: this.propozycje(n).slice(0, 3).map(x => this.opisG(x)), wersety: wersety(n.tytul + '\n' + n.tresc),
      propozycje: prop.sort((a, b) => b[0] - a[0]).slice(0, 8).map(x => x[1]), 
      wskazuja: [...this.D.bogata].filter(([o, x]) => o !== g && this.n.has(o) && wskB(x).includes(g)).map(x => kr(x[0])), historia: [...this.D.historia.values()].filter(h => h.guid === g).sort((a, b) => b.kiedy < a.kiedy ? -1 : 1).slice(0, 15)};
  }

  /* ---- zapis ---- */
  htmlDo(g, t) { const b = this.D.bogata.get(g); return b?.tekst === t ? b.html : ''; }
  doHistorii(g, tytul, tresc, powod) { this._sklej?.push({guid: g, tresc, html: this.htmlDo(g, tresc)}); this.ust('historia', guid(), {guid: g, tytul, tresc, kiedy: new Date().toISOString(), powod}); const h = [...this.D.historia].filter(x => x[1].guid === g).sort((a, b) => a[1].kiedy < b[1].kiedy ? -1 : 1); for (const [k] of h.slice(0, -15)) this.ust('historia', k); }
  dziennik(g, z) { const n = this.n.get(g), s = this.D.edycja.get(g), r = this.raw.noty.get(g); this.ust('edycja', g, {guid: g, tytul: n?.tytul ?? '', tresc: n?.tresc ?? '', baza: r?.zm ?? null, utworzono: n?.utworzono ?? teraz(), ref: n?.ref ?? null, usunieta: 0, ...s, zmieniono: teraz(), ...z}); }
  tag(g, t, dod) { const n = this.n.get(g); if (!n || !t || n.tagi.has(t) === dod) return; dod ? n.tagi.add(t) : n.tagi.delete(t); n.ne = normS([...n.tagi].join(' | ')); n.kl = null; this.dup = null;
    const wBazie = !!this.raw.noty.get(g)?.tagi.includes(t); this.ust('etyk', klucz(g, t), wBazie === dod ? undefined : {guid: g, nazwa: t, dodana: dod}); if (dod) { this.tagi.add(t); if (this.D.etyk_usun.has(t)) this.ust('etyk_usun', t); } }
  usun(g) { const n = this.n.get(g); if (!n) return; this.ust('kosz', g, {kiedy: teraz(), ref: n.ref, n: {guid: g, tytul: n.tytul, tresc: n.tresc, tagi: [...n.tagi], zrodlo: n.zrodlo, kolor: n.kolor, zmieniono: n.zmieniono, utworzono: n.utworzono}});
    this.dziennik(g, {usunieta: 1}); for (const [k, e] of this.D.etyk) if (e.guid === g) this.ust('etyk', k); this.wyrzuc(g); this.dup = null; }
  przywroc(g) { const k = this.D.kosz.get(g); if (!k) throw Error('Tej notatki nie ma w koszu.'); const n = k.n, r = this.raw.noty.get(g); this.ust('kosz', g);
    this.wstaw(g, n.tytul, n.tresc, teraz(), n.utworzono, k.ref, new Set(r?.tagi)); if (r && r.t === n.tytul && r.c === n.tresc) this.ust('edycja', g); else this.dziennik(g, {tytul: n.tytul, tresc: n.tresc, ref: k.ref, utworzono: n.utworzono, usunieta: 0});
    for (const t of [...this.n.get(g).tagi]) if (!n.tagi.includes(t)) this.tag(g, t, false); for (const t of n.tagi) this.tag(g, t, true); }
  skasujTag(t) { for (const n of this.n.values()) if (n.tagi.has(t)) this.tag(n.guid, t, false); this.tagi.delete(t); if (this.raw.tagi.has(t)) this.ust('etyk_usun', t, 1); this.dup = null; }
  polacz(zr, cel) { cel = (cel || '').trim(); if (!cel) throw Error('Podaj nazwę etykiety.'); for (const z of zr) { if (z === cel) continue; for (const n of this.n.values()) if (n.tagi.has(z)) this.tag(n.guid, cel, true); this.skasujTag(z); } }
  porzadki() {
    if (this.dup) return this.dup; const uz = this.uzycia(), ile = t => uz.get(t) || 0, opis = a => a.map(t => ({nazwa: t, ile: ile(t)})).sort((a, b) => b.ile - a.ile || (a.nazwa !== a.nazwa.trim()) - (b.nazwa !== b.nazwa.trim()));
    const gr = new Map(); for (const t of this.tagi) { const k = normS(t).replace(/[^a-z0-9❤]+/g, ' ').trim(); if (!gr.has(k)) gr.set(k, []); gr.get(k).push(t); }
    const kl = [...gr.keys()].filter(k => k.length >= 4).sort(), rdz = k => [...new Set(k.split(' ').filter(w => w.length > 2).map(w => w.slice(0, 6)))].sort().join(), cyf = k => (k.match(/\d+/g) || []).join(), rodz = new Map(kl.map(k => [k, k])), kor = k => { while (rodz.get(k) !== k) k = rodz.get(k); return k; };
    const lcs = (a, b) => { let p = new Uint16Array(b.length + 1); for (const x of a) { const q = new Uint16Array(b.length + 1); for (let j = 0; j < b.length; j++) q[j + 1] = x === b[j] ? p[j] + 1 : Math.max(p[j + 1], q[j]); p = q; } return p[b.length]; };
    for (let i = 0; i < kl.length; i++) for (let j = i + 1; j < kl.length; j++) { const a = kl[i], b = kl[j]; if (a.slice(0, 3) !== b.slice(0, 3)) break; if (cyf(a) !== cyf(b)) continue; if (rdz(a) && rdz(a) === rdz(b) || Math.min(a.length, b.length) >= 6 && Math.abs(a.length - b.length) <= 4 && 2 * lcs(a, b) / (a.length + b.length) > .92) { const x = kor(a), y = kor(b); if (x !== y) rodz.set(y, x); } }
    const pod = new Map(); for (const k of kl) { const r = kor(k); if (!pod.has(r)) pod.set(r, []); pod.get(r).push(k); }
    return this.dup = {identyczne: [...gr].filter(([k, v]) => k && v.length > 1).map(x => opis(x[1])), podobne: [...pod.values()].filter(v => v.length > 1).map(v => opis(v.flatMap(k => gr.get(k)))), puste: [...this.tagi].filter(t => !ile(t)).sort(), pojedyncze: [...this.tagi].filter(t => ile(t) === 1).length};
  }

  /* ---- cofanie operacji zbiorczych i wczytania ---- */
  migawka(powod, zBaza) { this.cofka = {powod, D: Object.fromEntries(MAGAZYNY.map(m => [m, new Map(this.D[m])])), baza: zBaza ? this.baza : null, raw: this.raw}; }
  odtworz(c) { for (const m of MAGAZYNY) { const moje = k => m === 'meta' && (k === 'mowy' || k === 'wyglosz'); /* zaczęte przemówienia nie cofają się razem z notatkami */ for (const k of [...this.D[m].keys()]) if (!c.D[m].has(k) && !moje(k)) this.ust(m, k); for (const [k, v] of c.D[m]) if (this.D[m].get(k) !== v && !moje(k)) this.ust(m, k, v); } this.raw = c.raw; if (c.baza) { this.baza = c.baza; this.pliki.baza = c.baza; } if (this.raw) this.zbuduj(); }
  async cofnij() { const c = this.cofka; if (!c) throw Error('Nie ma czego cofać.'); this.odtworz(c); await this.utrwal(); this.cofka = null; return {opis: c.powod}; }

  /* ---- wczytywanie ---- */
  async importuj(u8, o = {}) {
    const z = czytajZip(u8); if ([...z.keys()].some(k => k.endsWith('biblebooknav.xhtml'))) { await Biblia.wczytaj(new Blob([u8])); return {ok: 1, biblia: 1, notatek: this.n.size, nowe: [], sklej: []}; }
    if (z.has('na28.json')) { let i = 0; for (const [k, w] of z) { const n = /^(\d+)\.jpg$/.exec(k)?.[1]; if (n) { await Biblia.zachowaj(await zPliku(w), 'na:' + +n); i++; } } return {ok: 1, strony: i, notatek: this.n.size, nowe: [], sklej: []}; }
    // Biblia wchodzi najpierw i osobno, żeby pytanie o notatki albo błąd w notatkach jej nie zatrzymały.
    const zBib = z.has('biblia.gz') && typeof Biblia !== 'undefined' ? await Biblia.zKopii(await zPliku(z.get('biblia.gz'))) : undefined;
    const swoja = z.has('dodatki.json'); if (!swoja && !(z.has('manifest.json') && z.has('userData.db'))) throw Error('To nie jest kopia z JW Library ani z Notatnika.');
    const c = {D: Object.fromEntries(MAGAZYNY.map(m => [m, new Map(this.D[m])])), baza: this.baza, raw: this.raw}, st = this.cofka; let w; this._sklej = []; this._nowe = null;
    try { if (this.raw) this.migawka('wczytanie kopii', true); w = swoja ? await this.zNotatnika(z, o) : await this.zJW(u8, z, o); this.zbuduj(); }
    catch (e) { this.odtworz(c); this.op.clear(); this.pliki = {}; this.cofka = st; this._sklej = null; throw e; }
    const nowe = swoja ? [] : (this._nowe || []).filter(x => this.n.has(x.guid)), sklej = this.sklejki(); this._sklej = this._nowe = null;
    await this.utrwal();
    return {ok: 1, notatek: this.n.size, ...w, nowe, sklej, zBib};
  }
  async zJW(u8, z, o) {
    const man = JSON.parse(new TextDecoder().decode(await zPliku(z.get('manifest.json')))), B = this.czytajBaze(await zPliku(z.get('userData.db'))); let nal = 0, konf = 0, nowych = 0;
    if (this.raw) {
      if (!o.wymus && czas(B.ost) < czas(this.meta('baza_zm'))) throw Object.assign(Error('STARSZA'), {kod: 'STARSZA'});
      const brak = [...this.n.values()].filter(n => this.raw.noty.has(n.guid) && !B.noty.has(n.guid)), bez = brak.filter(n => !this.D.edycja.has(n.guid));
      if (bez.length && !o.brak) throw Object.assign(Error('BRAK'), {kod: 'BRAK', ile: bez.length});
      for (const n of brak) { const e = this.D.edycja.has(n.guid); if (!e && o.brak !== 'zachowaj') continue; if (!e) this.ust('edycja', n.guid, {guid: n.guid, tytul: n.tytul, tresc: n.tresc, zmieniono: n.zmieniono, baza: null, utworzono: n.utworzono, ref: n.ref, usunieta: 0}); for (const t of n.tagi) this.ust('etyk', klucz(n.guid, t), {guid: n.guid, nazwa: t, dodana: true}); }
      for (const g of B.noty.keys()) if (!this.raw.noty.has(g) && !this.D.edycja.has(g)) nowych++;
      const str = new Set(this.D.temat.values()); this._nowe = [];  // nowe albo zmienione w JW Library, bez stron tematów
      for (const [g, r] of B.noty) { if (str.has(g) || r.tagi.includes('Tematy') || this.D.edycja.get(g)?.usunieta) continue; const n = this.n.get(g), x = this.raw.noty.get(g); if (!n && !x) this._nowe.push({guid: g, stare: null}); else if (n && x && (x.t !== r.t || x.c !== r.c) && (n.tytul !== r.t || n.tresc !== r.c) && czas(r.zm) > n.tz) this._nowe.push({guid: g, stare: [n.tytul, n.tresc]}); }
    }
    for (const [g, e] of [...this.D.edycja]) {
      const r = B.noty.get(g), zmTel = r && (!e.baza || czas(r.zm) !== czas(e.baza)), nowsza = zmTel && czas(r.zm) > czas(e.zmieniono), koniec = () => this.ust('edycja', g);
      if (e.usunieta) { if (!r) koniec(); else if (nowsza) { koniec(); this.ust('kosz', g); } }
      else if (!r) nal++; else if (r.t === e.tytul && r.c === e.tresc) koniec();
      else if (nowsza) { this.doHistorii(g, e.tytul, e.tresc, 'wersja z Notatnika (w JW Library była nowsza)'); konf++; koniec(); }
      else { if (zmTel) { this.doHistorii(g, r.t, r.c, 'wersja z JW Library (w Notatniku była nowsza)'); konf++; this.ust('edycja', g, {...e, baza: r.zm}); } nal++; }
    }
    for (const [k, e] of [...this.D.etyk]) { const r = B.noty.get(e.guid); if (r ? r.tagi.includes(e.nazwa) === !!e.dodana : !this.D.edycja.has(e.guid)) this.ust('etyk', k); }
    for (const t of [...this.D.etyk_usun.keys()]) if (!B.tagi.has(t)) this.ust('etyk_usun', t);
    this.raw = B; this.baza = u8; this.pliki.baza = u8;
    for (const [k, v] of [['baza_zm', B.ost], ['kopia_z', man.creationDate || B.ost], ['urzadzenie', man.userDataBackup?.deviceName || '']]) this.ust('meta', k, v);
    return {nowych, nalozone: nal, konflikty: konf};
  }
  /* Kopia z Notatnika (np. z drugiego urządzenia): łączy, nie zastępuje. */
  async zNotatnika(z, o) {
    const J = JSON.parse(new TextDecoder().decode(await zPliku(z.get('dodatki.json')))), T = m => J.dane?.[m] || [], ichMeta = Object.fromEntries(T('meta')), ichBaza = await zPliku(z.get('baza.jwlibrary')); if (J.wersja !== 1) throw Error('Ta kopia pochodzi z innej wersji Notatnika.');
    if (!this.raw) { const zb = czytajZip(ichBaza); this.raw = this.czytajBaze(await zPliku(zb.get('userData.db'))); this.baza = ichBaza; this.pliki.baza = ichBaza; for (const m of MAGAZYNY) for (const [k, v] of T(m)) this.ust(m, k, v); return {}; }
    if (ichMeta.mowy) { const M = new Map((this.meta('mowy') || []).map(m => [m.id, m])); for (const m of ichMeta.mowy) if (!(czas(M.get(m.id)?.kiedy) >= czas(m.kiedy))) M.set(m.id, m); this.ust('meta', 'mowy', [...M.values()]); }
    if (ichMeta.wyglosz) { const M = new Map((this.meta('wyglosz') || []).map(m => [m.id, m])); for (const m of ichMeta.wyglosz) if (!(czas(M.get(m.id)?.zm) >= czas(m.zm))) M.set(m.id, m); this.ust('meta', 'wyglosz', [...M.values()]); }
    if (ichMeta.starsi && !(czas(this.meta('starsi')?.kiedy) >= czas(ichMeta.starsi.kiedy))) this.ust('meta', 'starsi', ichMeta.starsi);
    if (ichMeta.skarbiec && !(czas(this.meta('skarbiec')?.kiedy) >= czas(ichMeta.skarbiec.kiedy))) this.ust('meta', 'skarbiec', ichMeta.skarbiec);
    if (ichMeta.tez && !(czas(this.meta('tez')?.kiedy) >= czas(ichMeta.tez.kiedy))) this.ust('meta', 'tez', ichMeta.tez);
    if (ichMeta.wydarzenia && !(czas(this.meta('wydarzenia')?.kiedy) >= czas(ichMeta.wydarzenia.kiedy))) this.ust('meta', 'wydarzenia', ichMeta.wydarzenia);
    if (ichMeta.zbiorki && !(czas(this.meta('zbiorki')?.kiedy) >= czas(ichMeta.zbiorki.kiedy))) this.ust('meta', 'zbiorki', ichMeta.zbiorki);
    if (ichMeta.wstawki && !(czas(this.meta('wstawki')?.kiedy) >= czas(ichMeta.wstawki.kiedy))) this.ust('meta', 'wstawki', ichMeta.wstawki);
    if (ichMeta.przen) this.ust('meta', 'przen', [...new Set([...(this.meta('przen') || []), ...ichMeta.przen])]);
    if (ichMeta.studium) this.ust('meta', 'studium', {...ichMeta.studium, ...this.meta('studium')});
    // Starsza kopia nie przywraca dawnych stron „Filmy…”.
    if (this.meta('filmy') && !ichMeta.filmy) { const F = new Set(T('temat').filter(([a]) => FILMOWY(a)).map(([, g]) => g)); if (F.size) { for (const m of ['edycja', 'bogata', 'przypiete', 'historia']) if (J.dane[m]) J.dane[m] = J.dane[m].filter(([k, v]) => !F.has(m === 'historia' ? v.guid : k)); J.dane.etyk = (J.dane.etyk || []).filter(([, v]) => !F.has(v.guid)); for (const m of ['temat', 'galezie']) J.dane[m] = (J.dane[m] || []).filter(([a]) => !FILMOWY(a)); } }
    const sa = new Set(); if (ichMeta.filmy) { for (const l of [...ichMeta.filmy, ...SEKCJE]) sa.add(normS(l)); for (const [, e] of T('edycja')) if (!e.usunieta) for (const l of e.tresc.split('\n')) sa.add(normS(l.replace(/^[•☐☑\s]+/, '').trim())); }
    let w = {}, konf = 0; const zb = czytajZip(ichBaza), inne = ichMeta.urzadzenie !== this.meta('urzadzenie');
    if (czas(ichMeta.baza_zm) > czas(this.meta('baza_zm'))) w = await this.zJW(ichBaza, zb, {brak: o.brak || 'zachowaj'});
    else if (inne) { const B = this.czytajBaze(await zPliku(zb.get('userData.db'))); for (const [g, r] of B.noty) if (!this.n.has(g) && !this.D.edycja.has(g)) { this.ust('edycja', g, {guid: g, tytul: r.t, tresc: r.c, zmieniono: r.zm, baza: null, utworzono: r.utw, ref: r.ref, usunieta: 0}); for (const t of r.tagi) this.ust('etyk', klucz(g, t), {guid: g, nazwa: t, dodana: true}); } }
    this.zbuduj();
    // Strona tematu ułożona od nowa: przychodzi nowy układ, a własne dopiski z tutejszej strony dołoży ekran.
    const uk = {...this.meta('uklady')};
    // Ta sama strona tematu może mieć tu inny numer niż w kopii: odnośniki idą do tutejszej.
    { const tu = new Map(T('temat').filter(([k, g]) => { const m = this.D.temat.get(k); return m && m !== g && this.n.has(m); }).map(([k, g]) => [g, this.D.temat.get(k)])); if (tu.size) for (const x of J.dane.bogata || []) if (x[1]?.html?.includes('data-note')) x[1] = {...x[1], html: x[1].html.replace(/data-note="([^"]+)"/g, (m, g) => tu.has(g) ? `data-note="${tu.get(g)}"` : m)}; }
    for (const [gal, nr] of Object.entries(ichMeta.uklady || {})) {
      const g = new Map(T('temat')).get(gal), my = this.D.temat.get(gal), n = this.n.get(my), e = new Map(T('edycja')).get(g), b = new Map(T('bogata')).get(g); if (!((uk[gal] || 0) < nr)) continue;
      uk[gal] = nr; if (!n || !e || e.usunieta || b?.tekst !== e.tresc) continue;
      if (n.tresc !== e.tresc) { this.doHistorii(my, n.tytul, n.tresc, 'przed nowym układem strony'); this.dziennik(my, {tytul: n.tytul, tresc: e.tresc, usunieta: 0}); }
      this.ust('bogata', my, b); for (const m of ['edycja', 'bogata', 'temat']) J.dane[m] = J.dane[m].filter(([k]) => k !== (m === 'temat' ? gal : g)); J.dane.etyk = (J.dane.etyk || []).filter(([, v]) => v.guid !== g);
    }
    if (ichMeta.uklady) { this.ust('meta', 'uklady', uk); this.zbuduj(); }
    // Myśli ze stron „Filmy…” leżą już w zwykłych tematach, więc te strony odchodzą do kosza. Własne dopiski z nich trafiają do osobnej notatki.
    if (ichMeta.filmy) {
      const dop = [];
      for (const [gal, g] of [...this.D.temat]) if (FILMOWY(gal)) { const n = this.n.get(g); if (n) { dop.push(...n.tresc.split('\n').map(l => l.replace(/^[•☐☑\s]+/, '').trim()).filter(l => l && !sa.has(normS(l)))); this.usun(g); } this.ust('temat', gal); if (this.D.galezie.has(gal)) this.ust('galezie', gal); }
      if (dop.length) { const g = guid(), t = teraz(); this.wstaw(g, 'Moje dopiski ze stron z filmami', [...new Set(dop)].join('\n'), t, t, null, new Set()); this.dziennik(g, {}); } this.ust('meta', 'filmy', ichMeta.filmy);
    }
    for (const [g, e] of T('edycja')) {
      const n = this.n.get(g), r = this.raw.noty.get(g), my = this.D.edycja.get(g), wpis = {...e, baza: r?.zm ?? null};
      if (!n) { if (!e.usunieta && !(my?.usunieta && czas(my.zmieniono) >= czas(e.zmieniono))) { this.ust('edycja', g, wpis); this.ust('kosz', g); } continue; }
      if (!e.usunieta && n.tytul === e.tytul && n.tresc === e.tresc) continue;
      if (czas(e.zmieniono) > n.tz) { if (e.usunieta) { this.usun(g); if (this.D.edycja.has(g)) this.ust('edycja', g, {...this.D.edycja.get(g), zmieniono: e.zmieniono}); } else { this.doHistorii(g, n.tytul, n.tresc, 'wersja z tego urządzenia (druga była nowsza)'); this.ust('edycja', g, wpis); konf++; } }
      else if (!e.usunieta) { this.doHistorii(g, e.tytul, e.tresc, 'wersja z drugiego urządzenia (tutejsza była nowsza)'); konf++; }
    }
    this.zbuduj(); for (const [k, e] of T('etyk')) if (!this.D.etyk.has(k)) this.tag(e.guid, e.nazwa, !!e.dodana);
    for (const [t] of T('etyk_usun')) if (this.raw.tagi.has(t)) this.ust('etyk_usun', t, 1);
    for (const [g, b] of T('bogata')) { const n = this.n.get(g), my = this.D.bogata.get(g); if (n && b.tekst === n.tresc && my?.tekst !== n.tresc) this.ust('bogata', g, b); }
    for (const m of ['przypiete', 'dzial', 'historia', 'galezie', 'galaz', 'przejrzane', 'temat', 'etgal', 'wyklady']) for (const [k, v] of T(m)) if (!this.D[m].has(k) || m === 'przejrzane' && /^(zbm|wiz|ulm|usm):/.test(k) && czas(v.kiedy) > czas(this.D[m].get(k).kiedy)) this.ust(m, k, v);
    for (const [k, v] of T('szkice')) if ((this.D.szkice.get(k)?.wersja || '') <= (v.wersja || '')) this.ust('szkice', k, v);
    // Dwie strony tego samego tematu z dwóch urządzeń: zostaje jedna, brakujące myśli dopisze ekran.
    for (const [gal, g] of T('temat')) { const my = this.D.temat.get(gal); if (my === g || !this.n.has(g)) continue; if (!this.n.has(my)) this.ust('temat', gal, g); else { this._sklej?.push({guid: my, tresc: this.n.get(g).tresc, html: this.htmlDo(g, this.n.get(g).tresc)}); this.usun(g); } }
    return {...w, konflikty: (w.konflikty || 0) + konf, zNotatnika: 1};
  }

  /* ---- pliki wyjściowe ---- */
  async kopiaNotatnika() {
    if (!this.raw) throw Error('Najpierw wczytaj kopię z JW Library.');
    const J = {wersja: 1, dane: Object.fromEntries(MAGAZYNY.map(m => [m, [...this.D[m]]]))};
    const u8 = piszZip([await doPliku('dodatki.json', new TextEncoder().encode(JSON.stringify(J))), await doPliku('baza.jwlibrary', this.baza, false), ...(typeof Biblia === 'undefined' ? [] : await Biblia.doKopii())]);
    return {nazwa: `Notatnik_kopia_${this.dzis()}.notatnik.zip`, dane: u8};
  }
  dzis() { const d = new Date(), z = x => String(x).padStart(2, 0); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}`; }
  async eksportuj() {
    if (!this.raw) throw Error('Najpierw wczytaj kopię z JW Library.'); const Z = czytajZip(this.baza), db = new this.SQL.Database(await zPliku(Z.get('userData.db'))); let u8; const t = teraz();
    try {
      const jed = (q, p) => { const s = db.prepare(q); try { s.bind(p); return s.step() ? s.get() : null; } finally { s.free(); } }, id = () => jed('SELECT last_insert_rowid()', [])[0], nota = g => jed('SELECT NoteId FROM Note WHERE Guid=?', [g])?.[0];
      db.run('PRAGMA foreign_keys=ON'); db.run('BEGIN');
      for (const [g, e] of this.D.edycja) {
        const n = nota(g); if (e.usunieta) { if (n) { db.run('DELETE FROM TagMap WHERE NoteId=?', [n]); db.run('DELETE FROM Note WHERE NoteId=?', [n]); } continue; }
        if (n) { db.run('UPDATE Note SET Title=?,Content=?,LastModified=? WHERE NoteId=?', [e.tytul, e.tresc, e.zmieniono, n]); continue; }
        let lid = null, uid = null, bt = 0, bi = null; const L = e.ref?.lok;
        if (L) { const K = KOL_LOK.filter(k => k !== 'Title'); lid = jed('SELECT LocationId FROM Location WHERE ' + K.map(k => k + ' IS ?').join(' AND '), K.map(k => L[k]))?.[0]; if (!lid) { db.run(`INSERT INTO Location(${KOL_LOK}) VALUES(${KOL_LOK.map(() => '?')})`, KOL_LOK.map(k => L[k])); lid = id(); } bt = e.ref.bt; bi = e.ref.bi; if (e.ref.um) uid = jed('SELECT UserMarkId FROM UserMark WHERE UserMarkGuid=?', [e.ref.um])?.[0] ?? null; }
        db.run('INSERT INTO Note(Guid,UserMarkId,LocationId,Title,Content,LastModified,Created,BlockType,BlockIdentifier) VALUES(?,?,?,?,?,?,?,?,?)', [g, uid, lid, e.tytul, e.tresc, e.zmieniono, e.utworzono, bt, bi]);
      }
      for (const e of this.D.etyk.values()) {
        const n = nota(e.guid); if (!n) continue; let tg = jed('SELECT TagId FROM Tag WHERE Type=1 AND Name=?', [e.nazwa])?.[0];
        if (!e.dodana) { if (tg) db.run('DELETE FROM TagMap WHERE TagId=? AND NoteId=?', [tg, n]); continue; }
        if (!tg) { db.run('INSERT INTO Tag(Type,Name) VALUES(1,?)', [e.nazwa]); tg = id(); }
        if (!jed('SELECT 1 FROM TagMap WHERE TagId=? AND NoteId=?', [tg, n])) db.run('INSERT INTO TagMap(NoteId,TagId,Position) VALUES(?,?,(SELECT coalesce(max(Position),-1)+1 FROM TagMap WHERE TagId=?))', [n, tg, tg]);
      }
      for (const x of this.D.etyk_usun.keys()) db.run('DELETE FROM Tag WHERE Type=1 AND Name=? AND TagId NOT IN (SELECT TagId FROM TagMap)', [x]);
      const poz = new Map(), W = db.exec('SELECT TagMapId,TagId FROM TagMap ORDER BY TagId,Position')[0]?.values || []; db.run('UPDATE TagMap SET Position=-1-TagMapId'); const s = db.prepare('UPDATE TagMap SET Position=? WHERE TagMapId=?'); for (const [i, g] of W) { const p = poz.get(g) || 0; s.run([p, i]); poz.set(g, p + 1); } s.free();
      db.run('UPDATE LastModified SET LastModified=?', [t]); db.run('COMMIT');
      if (db.exec('PRAGMA integrity_check')[0].values[0][0] !== 'ok' || db.exec('PRAGMA foreign_key_check').length || jed('SELECT count(*) FROM Note', [])[0] !== this.n.size) throw Error('Kontrola bazy nie powiodła się, plik nie powstał.');
      db.run('VACUUM'); u8 = db.export();
    } finally { db.close(); }
    const nazwa = `Notatnik_${this.dzis()}.jwlibrary`, man = JSON.parse(new TextDecoder().decode(await zPliku(Z.get('manifest.json')))), skrot = [...new Uint8Array(await crypto.subtle.digest('SHA-256', u8))].map(b => b.toString(16).padStart(2, 0)).join('');
    man.name = nazwa; man.creationDate = t.replace('Z', '+00:00'); Object.assign(man.userDataBackup, {hash: skrot, lastModifiedDate: t});
    return {nazwa, dane: piszZip([await doPliku('manifest.json', new TextEncoder().encode(JSON.stringify(man))), await doPliku('userData.db', u8), ...[...Z.values()].filter(x => x.nazwa !== 'manifest.json' && x.nazwa !== 'userData.db')])};
  }

  /* ---- wejście z ekranów ---- */
  /* Zaczęte przemówienia. Ułożone znika z listy, ale wraca, gdy jego notatka trafi do kosza. */
  /* Myśli odrzucone w co najmniej dwóch innych przemówieniach widać rzadziej wszędzie. */
  odrzucane(id) { const M = new Map(); for (const m of this.meta('mowy') || []) if (m.id !== id) for (const t of m.nie || []) { const n = normS(t); M.set(n, (M.get(n) || 0) + 1); } return new Set([...M].filter(x => x[1] > 1).map(x => x[0])); }
  mowy() { return (this.meta('mowy') || []).filter(m => m.tekst && !(m.guid && this.n.has(m.guid))).sort((a, b) => czas(b.kiedy) - czas(a.kiedy)); }
  mowaZapisz(d) {
    const L = this.meta('mowy') || [], s = L.find(m => m.id === d.id); if (d.guid && !s) return;
    this.ust('meta', 'mowy', [...L.filter(m => m !== s), d.usun ? {id: d.id, usun: 1, kiedy: teraz()} : d.guid ? {...s, guid: d.guid} : {id: d.id, tytul: d.tytul, tekst: d.tekst, wyb: d.wyb || [], poz: d.poz || 0, otw: d.otw, wid: d.wid, notatki: d.notatki, wst: d.wst, zak: d.zak, ai: d.ai, html: d.html, przed: d.przed, nie: d.nie, ile: d.ile, kiedy: d.kiedy || teraz()}]);
  }
  /* Wygłoszone przemówienia. Usunięty wpis zostawia ślad, żeby nie wrócił z drugiego urządzenia. */
  wygloszone() { return (this.meta('wyglosz') || []).filter(w => !w.usun).sort((a, b) => a.kiedy < b.kiedy ? 1 : a.kiedy > b.kiedy ? -1 : 0); }
  wygloszZapisz(d) { const id = d.id || guid(); this.ust('meta', 'wyglosz', [...(this.meta('wyglosz') || []).filter(w => w.id !== id), d.usun ? {id, usun: 1, zm: teraz()} : {...d, id, zm: teraz()}]); return {id}; }
  async polecenie(co, d) {
    if (co === 'cofnij') return this.cofnij(); if (!this.raw) throw Error('Najpierw wczytaj kopię z JW Library.');
    const zb = {polacz: 'łączenie etykiet', polacz_wiele: 'łączenie etykiet', usun_tag: 'usunięcie etykiety', usun_puste_tagi: 'usunięcie pustych etykiet', tag_wielu: 'etykieta dla wielu notatek', zatwierdz: 'zatwierdzenie gałęzi', usun_pewne: 'usunięcie zbędnych notatek', usun_galaz: 'usunięcie gałęzi', temat_dopisz: 'dopisanie do tematu', auto_dopisz: 'rozłożenie po tematach', usun_wiele: 'przeniesienie do kosza', stare: 'zmiana w starych notatkach'};
    if (zb[co] && !d.cicho) this.migawka(zb[co]); else if (!zb[co] && co !== 'szkic' && co !== 'wlasna' && co !== 'wyklad' && co !== 'mowa_zapisz' && co !== 'wyglosz_zapisz' && co !== 'zbiorka_zapisz' && co !== 'wizyta_zapisz') this.cofka = null; const w = this.rob(co, d) || {}; await this.utrwal(); return {ok: 1, ...w};
  }
  rob(co, d) {
    const g = d.guid, n = this.n.get(g);
    switch (co) {
      case 'zapisz': { if (!n) throw Error('Nie ma takiej notatki.');
        if (this.usm().n.size && n.tresc !== d.tresc) { const kl = l => normS(l).replace(/[^\p{L}\d]/gu, ''), byl = new Map(); for (const l of n.tresc.split('\n')) byl.set(kl(l), (byl.get(kl(l)) || 0) + 1); for (const l of d.tresc.split('\n')) { const i = byl.get(kl(l)) || 0; if (i) { byl.set(kl(l), i - 1); continue; } const x = normS(l.replace(/^[•☐☑\s]+/, '').trim()); if (this.usmMa(x)) { const k = 'usm:' + Silnik.kluczM(x); this.ust('przejrzane', k, {...this.D.przejrzane.get(k), tak: false, kiedy: teraz()}); } } }  // myśl wpisana od nowa wraca
        if (n.tytul !== d.tytul || n.tresc !== d.tresc) { const ost = Math.max(0, ...[...this.D.historia.values()].filter(h => h.guid === g).map(h => czas(h.kiedy))); if ((n.nt || n.nc) && Date.now() - ost > 6e5) this.doHistorii(g, n.tytul, n.tresc, 'przed edycją'); this.dziennik(g, {tytul: d.tytul, tresc: d.tresc, usunieta: 0}); this.wstaw(g, d.tytul, d.tresc, this.D.edycja.get(g).zmieniono, n.utworzono, n.ref, n.tagi); }
        this.ust('bogata', g, {html: d.html, tekst: d.tresc}); return {wersety: wersety(d.tytul + '\n' + d.tresc), zmieniono: this.n.get(g).zmieniono}; }
      case 'studium_stan': return this.studium_stan(d);
      case 'zbiorka_zapisz': return void this.ust('przejrzane', 'zbm:' + d.id, d.z || undefined);  // zmieniona albo własna zbiórka
      case 'mowa_zapisz': return this.mowaZapisz(d);
      case 'wizyta_zapisz': return void this.ust('przejrzane', 'wiz:' + d.id, d.w);  // karta wizyty
      case 'wyglosz_zapisz': return this.wygloszZapisz(d);
      case 'do_wersetu': return this.doWersetu(d);
      case 'nowa': { const x = guid(), t = teraz(); this.wstaw(x, d.tytul || '', d.tresc || '', t, t, null, new Set()); this.dziennik(x, {}); if (d.html) this.ust('bogata', x, {html: d.html, tekst: d.tresc}); for (const e of d.tagi || []) this.tag(x, e, true); return {guid: x}; }
      case 'tag': return void this.tag(g, d.dodaj ? d.nazwa.trim() : d.nazwa, d.dodaj);
      case 'tag_wielu': for (const x of d.guidy) this.tag(x, d.nazwa.trim(), true); return;
      case 'mysl_znak': return void this.ust('przejrzane', `${d.k}:${d.id ? '#' + d.id : Silnik.kluczM(d.n)}`, {kiedy: teraz(), tak: !!d.tak, x: d.x, n: d.n, g: d.g, ...(d.id ? {id: d.id} : {})});
      case 'znak': return void this.ust('przejrzane', d.k + ':' + d.id, d.tak ? d.k === 'obs' ? Date.now() : 1 : undefined);  // czyt = przeczytany życiorys, ulub = ulubiony
      case 'przypnij': return void this.ust('przypiete', g, d.tak ? 1 : undefined);
      case 'stare': return this.stare(d.co);
      case 'usun_wiele': for (const x of d.guidy) this.usun(x); return;
      case 'przywroc': return void this.przywroc(g);
      case 'polacz': return void this.polacz(d.zrodla, d.cel);
      case 'polacz_wiele': for (const x of d.grupy) this.polacz(x.zrodla, x.cel); return;
      case 'usun_tag': return void this.skasujTag(d.nazwa);
      case 'usun_puste_tagi': for (const t of this.porzadki().puste) this.skasujTag(t); return;
      case 'dzial': return void this.ust('dzial', d.nazwa, d.dzial);
      case 'decyzja': { if (!n) throw Error('Nie ma takiej notatki.'); if (d.co === 'kosz') this.usun(g); else if (d.co === 'zostaw') this.ust('przejrzane', g, 1); else { this.drzewo(); if (!this._gal.has(d.galaz)) throw Error('Nie ma takiej gałęzi.'); this.ust('galaz', g, d.galaz); } return; }
      case 'decyzja_cofnij': { if (d.co === 'kosz') this.przywroc(g); else if (d.co === 'zostaw') this.ust('przejrzane', g); else this.ust('galaz', g, d.bylo || undefined); return; }
      case 'zatwierdz': { this.drzewo(); let i = 0; for (const x of this.n.values()) { const y = this.galazN(x); if (!y.pewna && y.id && (y.id === d.id || this._gal.get(y.id).pien === d.id)) { this.ust('galaz', x.guid, y.id); i++; } } return {ile: i}; }
      case 'usun_pewne': { const W = this.grupy().pewne; for (const x of W) this.usun(x.guid); return {ile: W.length}; }
      case 'galaz_zapisz': { const nazwa = (d.nazwa || '').trim(); if (!nazwa) throw Error('Wpisz nazwę tematu.'); this.drzewo(); const juz = [...this._gal.values()].find(x => normS(x.nazwa) === normS(nazwa) && x.id !== d.id); if (juz) throw Error(`Masz już temat „${juz.nazwa}” w dziale „${juz.pienNazwa}”.`); const st = this.D.galezie.get(d.id), id = d.id || 'w-' + guid().slice(0, 8); if (!d.id && !DRZEWO.some(p => p[0] === d.pien)) throw Error('Wybierz dział.'); this.ust('galezie', id, {...(st || {}), nazwa, pien: d.id ? this._gal.get(d.id)?.pien : d.pien, ...(d.id ? {} : {moj: 1}), ...(d.slowa === undefined ? {} : {slowa: d.slowa.trim()})}); this._dr = null; return {id}; }
      case 'usun_galaz': { if (!d.id.startsWith('w-')) throw Error('Można usunąć tylko własną gałąź.'); this.ust('galezie', d.id); for (const [k, v] of [...this.D.galaz]) if (v === d.id) this.ust('galaz', k); this._dr = null; return; }
      case 'ai_stan': return void this.aiZapisz(d.praca);
      case 'auto_dopisz': return this.auto_dopisz(d);
      case 'temat_dopisz': return this.temat_dopisz(d);
      case 'szkic': return {notatki: d.guidy.map(x => this.n.get(x)).filter(Boolean).map(n => ({guid: n.guid, tytul: n.tytul.trim(), tresc: n.tresc, zrodlo: n.zrodlo}))};
      case 'wyklad': return this.wykladZapisz(d);
      case 'wlasna': return void this.ust('meta', 'wlasna', teraz());
    }
    throw Error('Nieznane polecenie.');
  }
  async api(url, d) {
    const [p, q] = url.split('?'), Q = new URLSearchParams(q);
    if (p === '/api/stan') return this.stan(); if (p === '/api/lista') return this.lista(Q); if (p === '/api/studia') return {studia: this.studia(), luki: this.luki()}; if (p === '/api/moje') return this.mojeDo(Q.get('id')); if (p === '/api/szukaj') return this.szukajE(Q.get('q'), Q.get('gal') || ''); if (p === '/api/notatka') return this.notatka(Q.get('guid')); if (p === '/api/werset') return this.werset(+Q.get('b'), +Q.get('c'), Q.get('w').split(',').map(Number), Q.get('poza')); if (p === '/api/porzadki') return this.porzadki(); if (p === '/api/przeglad') return this.przegladStan(); if (p === '/api/kolejka') return this.przeglad(Q.get('grupa')); if (p === '/api/zbierz') return this.zbierz(d); if (p === '/api/plan') return this.planAuto(d.lista); if (p === '/api/dobierz') return this.dobierz(d); if (p === '/api/haslo') return this.mysliHasla(d); if (p === '/api/szkice') return {szkice: this.szkice(), moje: this.wykladyMoje()}; if (p === '/api/szkic') { const z = this.D.szkice.get(Q.get('nr')); return z ? {...z, dawne: this.notatkiOWykladzie(Q.get('nr'))} : null; } if (p === '/api/jestw') return this.jestW(d.tekst, d.lista.map((t, k) => ({t, k, r: rdzenie(t)})), .7); if (p === '/api/wyklad') return this.D.wyklady.get(Q.get('guid')) || null; if (p === '/api/rozdziel') return this.planRozdziel(d.guid); if (p === '/api/ostatnie') return this.meta(Q.get('kl') === 'rozdz' ? 'rozdz' : 'nowe') || null; if (p === '/api/etucz') return this.etykietaUczaca(d.guid); if (p === '/api/brak') return this.brakMysli(d.gal, d.mysli); if (p === '/api/juz') return this.znajdzMysl(d.tekst, d.guid); if (p === '/api/karta') return this.karta(Q.get('guid'));
    if (p.startsWith('/api/do/')) return this.polecenie(p.slice(8), d || {}); throw Error('Nieznane polecenie.');
  }
}
if (typeof module !== 'undefined') module.exports = {Silnik, czytajZip, zPliku, piszZip, doPliku, ksiega};
