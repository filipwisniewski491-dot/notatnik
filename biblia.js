'use strict';
/* Biblia: księgi, rozdziały i wersety. Samego tekstu Biblii w programie nie ma. Jest w kopii Notatnika (albo w pliku EPUB z jw.org)
   i zostaje tylko w pamięci urządzenia. Tu jest jedynie liczba wersetów w każdym rozdziale. */
const LICZBA_W = '31 25 24 26 32 22 24 22 29 32 32 20 18 24 21 16 27 33 38 18 34 24 20 67 34 35 46 22 35 43 55 32 20 31 29 43 36 30 23 23 57 38 34 34 28 34 31 22 33 26|22 25 22 31 23 30 25 32 35 29 10 51 22 31 27 36 16 27 25 26 36 31 33 18 40 37 21 43 46 38 18 35 23 35 35 38 29 31 43 38|17 16 17 35 19 30 38 36 24 20 47 8 59 57 33 34 16 30 37 27 24 33 44 23 55 46 34|54 34 51 49 31 27 89 26 23 36 35 16 33 45 41 50 13 32 22 29 35 41 30 25 18 65 23 31 40 16 54 42 56 29 34 13|46 37 29 49 33 25 26 20 29 22 32 32 18 29 23 22 20 22 21 20 23 30 25 22 19 19 26 68 29 20 30 52 29 12|18 24 17 24 15 27 26 35 27 43 23 24 33 15 63 10 18 28 51 9 45 34 16 33|36 23 31 24 31 40 25 35 57 18 40 15 25 20 20 31 13 31 30 48 25|22 23 18 22|28 36 21 22 12 21 17 22 27 27 15 25 23 52 35 23 58 30 24 42 15 23 29 22 44 25 12 25 11 31 13|27 32 39 12 25 23 29 18 13 19 27 31 39 33 37 23 29 33 43 26 22 51 39 25|53 46 28 34 18 38 51 66 28 29 43 33 34 31 34 34 24 46 21 43 29 53|18 25 27 44 27 33 20 29 37 36 21 21 25 29 38 20 41 37 37 21 26 20 37 20 30|54 55 24 43 26 81 40 40 44 14 47 40 14 17 29 43 27 17 19 8 30 19 32 31 31 32 34 21 30|17 18 17 22 14 42 22 18 31 19 23 16 22 15 19 14 19 34 11 37 20 12 21 27 28 23 9 27 36 27 21 33 25 33 27 23|11 70 13 24 17 22 28 36 15 44|11 20 32 23 19 19 73 18 38 39 36 47 31|22 23 15 17 14 14 10 17 32 3|22 13 26 21 27 30 21 22 35 22 20 25 28 22 35 22 16 21 29 29 34 30 17 25 6 14 23 28 25 31 40 22 33 37 16 33 24 41 30 24 34 17|6 12 8 8 12 10 17 9 20 18 7 8 6 7 5 11 15 50 14 9 13 31 6 10 22 12 14 9 11 12 24 11 22 22 28 12 40 22 13 17 13 11 5 26 17 11 9 14 20 23 19 9 6 7 23 13 11 11 17 12 8 12 11 10 13 20 7 35 36 5 24 20 28 23 10 12 20 72 13 19 16 8 18 12 13 17 7 18 52 17 16 15 5 23 11 13 12 9 9 5 8 28 22 35 45 48 43 13 31 7 10 10 9 8 18 19 2 29 176 7 8 9 4 8 5 6 5 6 8 8 3 18 3 3 21 26 9 8 24 13 10 7 12 15 21 10 20 14 9 6|33 22 35 27 23 35 27 36 18 32 31 28 25 35 33 33 28 24 29 30 31 29 35 34 28 28 27 28 27 33 31|18 26 22 16 20 12 29 17 18 20 10 14|17 17 11 16 16 13 13 14|31 22 26 6 30 13 25 22 21 34 16 6 22 32 9 14 14 7 25 6 17 25 18 23 12 21 13 29 24 33 9 20 24 17 10 22 38 22 8 31 29 25 28 28 25 13 15 22 26 11 23 15 12 17 13 12 21 14 21 22 11 12 19 12 25 24|19 37 25 31 31 30 34 22 26 25 23 17 27 22 21 21 27 23 15 18 14 30 40 10 38 24 22 17 32 24 40 44 26 22 19 32 21 28 18 16 18 22 13 30 5 28 7 47 39 46 64 34|22 22 66 22 22|28 10 27 17 17 14 27 18 11 22 25 28 23 23 8 63 24 32 14 49 32 31 49 27 17 21 36 26 21 26 18 32 33 31 15 38 28 23 29 49 26 20 27 31 25 24 23 35|21 49 30 37 31 28 28 27 27 21 45 13|11 23 5 19 15 11 16 14 17 15 12 14 16 9|20 32 21|15 16 15 13 27 14 17 14 15|21|17 10 10 11|16 13 12 13 15 16 20|15 13 19|17 20 19|18 15 20|15 23|21 13 10 14 11 15 14 23 17 12 17 14 9 21|14 17 18 6|25 23 17 25 48 34 29 34 38 42 30 50 58 36 39 28 27 35 30 34 46 46 39 51 46 75 66 20|45 28 35 41 43 56 37 38 50 52 33 44 37 72 47 8|80 52 38 44 39 49 50 56 62 42 54 59 35 35 32 31 37 43 48 47 38 71 56 53|51 25 36 54 47 71 52 59 41 42 57 50 38 31 27 33 26 40 42 31 25|26 47 26 37 42 15 60 40 43 48 30 25 52 28 41 40 34 28 41 38 40 30 35 27 27 32 44 31|32 29 31 25 21 23 25 39 33 21 36 21 14 23 33 27|31 16 23 21 13 20 40 13 27 33 34 31 13 40 58 24|24 17 18 18 21 18 16 24 15 18 33 21 14|24 21 29 31 26 18|23 22 21 32 33 24|30 30 21 23|29 23 25 18|10 20 13 18 28|12 17 18|20 15 16 16 25 21|18 26 17 22|16 15 15|25|14 18 19 16 14 20 28 13 28 39 40 29 25|27 26 18 17 20|25 25 22 19 14|21 22 18|10 29 24 21 21|13|14|25|20 29 22 11 14 17 17 13 21 11 19 17 18 20 8 21 18 24 21 15 27 21'.split('|').map(k => k.split(' ').map(Number));
const Biblia = {
  d: undefined,
  baza() { return this._b ||= new Promise((ok, zle) => { const r = indexedDB.open('notatnik-biblia', 1); r.onupgradeneeded = () => r.result.createObjectStore('pliki'); r.onsuccess = () => { r.result.onclose = r.result.onversionchange = () => { this._b = null; r.result.close(); }; ok(r.result); }; r.onerror = () => { this._b = null; zle(r.error); }; }); },
  async wez() {
    if (this.d !== undefined) return this.d; const u = await this.surowy();
    return this.d = u ? JSON.parse(new TextDecoder().decode(await rozpakuj(u, 'gzip'))) : null;
  },
  async wczytaj(plik, postep) {
    const z = czytajZip(new Uint8Array(await plik.arrayBuffer())), kat = [...z.keys()].find(k => /(^|\/)biblebooknav\.xhtml$/.test(k)); if (!kat) throw Error('To nie jest plik EPUB z Biblią z jw.org.');
    const P = kat.replace(/[^/]*$/, ''), DP = new DOMParser(), str = async n => { const w = z.get(P + n); if (!w) throw Error('W tym pliku brakuje części tekstu. Pobierz go jeszcze raz.'); return DP.parseFromString(new TextDecoder().decode(await zPliku(w)), 'text/html'); }, linki = d => [...d.querySelectorAll('a[href]')].map(a => a.getAttribute('href').split('#')[0]).filter(h => /\.xhtml$/.test(h));
    const K = linki(await str('biblebooknav.xhtml')).filter(h => h !== 'biblebooknav.xhtml'), R = [], poj = new Map(); if (K.length !== 66) throw Error('To nie jest plik EPUB z całą Biblią.');
    const hasla = async (n, id) => { if (!poj.has(n)) poj.set(n, z.has(P + n) ? await str(n) : null); const e = poj.get(n)?.getElementById(id)?.closest('li'); return e ? [e.querySelector('.dt')?.textContent.trim() || '', (e.querySelector('.dd') || e).textContent.replace(/\s+/g, ' ').trim()] : null; }, S = {};
    for (let k = 0; k < 66; k++) {
      const F = /nav/.test(K[k]) ? linki(await str(K[k])).filter(h => /^\d+(-split\d+)?\.xhtml$/.test(h)) : [K[k]]; if (F.length !== LICZBA_W[k].length) throw Error('Ten plik ma inny układ niż oczekiwany.'); const ks = [];
      for (let r = 0; r < F.length; r++) {
        const d = await str(F[r]), w = [''], f = [], pre = `chapter${r + 1}_verse`; let nr = 0;
        const idz = e => { for (const c of e.childNodes) {
          if (c.nodeType === 3) { w[nr] = (w[nr] || '') + c.data.replace(/\s+/g, ' '); continue; } if (c.nodeType !== 1) continue; const id = c.id || '', cl = c.classList;
          if (id.startsWith(pre)) { const ak = /\n\s*$/.test(w[nr] || '') || nr === 0; nr = +id.slice(pre.length); w[nr] = (ak ? '\n' : '') + (w[nr] || ''); continue; }
          if (cl.contains('pageNum') || cl.contains('w_ch') || cl.contains('w_navigation') || /^(HEADER|SUP|ASIDE|SCRIPT)$/.test(c.tagName) || c.querySelector('aside') && c.tagName !== 'BODY' && !c.querySelector('[id^=chapter]')) continue;
          if (c.getAttribute('epub:type') === 'noteref') { w[nr] = (w[nr] || '') + '*'; f.push([nr, c.getAttribute('href').split('#')[1]]); continue; }
          idz(c); if (/^(P|DIV|LI)$/.test(c.tagName) && w[nr] && !/\n\s*$/.test(w[nr])) w[nr] += '\n';
        } }; idz(d.body);
        for (const x of f) { const e = d.getElementById(x[1]), a = [...(e?.querySelectorAll('a[href*="#pos"]') || [])], s = []; for (const y of a) { const [n, h] = y.getAttribute('href').split('#'), kl = n + h; if (!(kl in S)) S[kl] = await hasla(n, h); if (S[kl]) s.push(kl); } x[1] = (e?.textContent || '').replace(/\s+/g, ' ').replace(/^\s*\^\s*[^:]*:\d+\s*/, '').trim(); if (s.length) x.push(s); }
        ks.push({w: Array.from(w, t => (t || '').replace(/[ \u00a0]+/g, ' ').replace(/\s*\n\s*/g, '\n').replace(/\n+$/, '').replace(/^ +| +$/g, '')), f});
      }
      R.push(ks); postep?.(k + 1); await new Promise(r => setTimeout(r));
    }
    for (const k of Object.keys(S)) if (!S[k]) delete S[k]; const d = {v: 1, R, S};
    await this.zachowaj(await przepusc(new TextEncoder().encode(JSON.stringify(d)), new CompressionStream('gzip'))); this.d = d;
  },
  async zachowaj(u, co = 'tekst') {
    const b = await this.baza(); await new Promise((ok, zle) => { const t = b.transaction('pliki', 'readwrite'); t.objectStore('pliki').put(u.slice().buffer, co); t.oncomplete = ok; t.onerror = t.onabort = () => zle(t.error || Error('Brak miejsca w pamięci urządzenia.')); }); navigator.storage?.persist?.().catch(() => {});
  },
  /* iPhone potrafi zerwać połączenie z pamięcią, gdy aplikacja jest w tle. Wtedy łączy się jeszcze raz. */
  async surowy() { try { return await this.czytaj(); } catch { this._b = null; return this.czytaj(); } },
  async czytaj(co = 'tekst') { const b = await this.baza(); return new Promise((ok, zle) => { const r = b.transaction('pliki').objectStore('pliki').get(co); r.onsuccess = () => ok(r.result ? new Uint8Array(r.result) : null); r.onerror = () => zle(r.error); }); },
  /* Strony książki, które ktoś wczytał z własnego pliku. Zostają na tym urządzeniu, nie ma ich w programie ani w kopii. */
  async strony() { const b = await this.baza(); return new Promise((ok, zle) => { const r = b.transaction('pliki').objectStore('pliki').getAllKeys(); r.onsuccess = () => ok(new Set(r.result.filter(k => /^na:/.test(k)).map(k => +k.slice(3)))); r.onerror = () => zle(r.error); }); },
  /* Kopia Notatnika zabiera Biblię ze sobą, więc na drugim urządzeniu nie trzeba jej wczytywać osobno. */
  async doKopii() { const u = await this.surowy().catch(() => null); return u ? [await doPliku('biblia.gz', u, false)] : []; },
  async zKopii(u) { if (await this.wez().catch(() => null)) return true; const d = JSON.parse(new TextDecoder().decode(await rozpakuj(u, 'gzip'))); if (d?.R?.length !== 66) return false; this.d = d; await this.zachowaj(u); return true; },
  /* Tekst wersetu razem z przypisami i hasłami ze słowniczka. */
  async werset(b, c, w) { const d = await this.wez().catch(() => null), r = d?.R[b - 1]?.[c - 1]; if (!r?.w[w]) return null; const f = r.f.filter(x => x[0] === w); return {t: r.w[w].trim(), f: f.map(x => x[1]), s: [...new Set(f.flatMap(x => x[2] || []))].map(k => d.S[k])}; }
};
/* „werset 41” po „Mat 26:31” to nadal ten sam rozdział. */
const TENROZDZ = /(?<!\p{L})(?:werset|wersec|wers|w\.)\p{L}{0,4}\.?\s(\d{1,3})(?:\s?[-–]\s?(\d{1,3}))?(?![\d:])/giu;
const zDuzej = t => t.replace(/\p{L}/u, l => l.toUpperCase()), jestW_ = (b, c, w) => w > 0 && w <= (LICZBA_W[b - 1]?.[c - 1] || 0);
Object.assign(Silnik.prototype, {
  /* Do których wersetów należy notatka. Werset w tytule zabiera całą treść, a werset w środku to, co jest za nim, aż do następnego wersetu. */
  przyWersie(n) {
    const t = n.tresc, p = n._pw; if (p && p.t === t && p.ty === n.tytul) return p.L; const L = [], nazwa = (b, c, W) => `${KSIEGI[b - 1]} ${c}:${W[0]}${W.length > 1 ? (W.at(-1) - W[0] === W.length - 1 ? '-' : ', ') + W.at(-1) : ''}`, dod = (b, c, W, tekst, caly) => { W = W.filter(w => jestW_(b, c, w)); if (W.length) L.push({b, c, W, tekst, caly, nazwa: nazwa(b, c, W)}); };
    const T = wersetyW(zDuzej(n.tytul.trim())); for (const x of T) dod(x.b, x.c, x.W, t.trim(), 1); if (n.b && n.w && !T.some(x => x.b === n.b && x.c === n.c && x.W.includes(n.w))) dod(n.b, n.c, [n.w], t.trim(), 1);
    if (t.trim()) {
      const M = wersetyW(t).map(x => ({i: x.i, k: x.k, b: x.b, c: x.c, W: x.W})), zR = /wers|\bw\./i.test(t) ? [...t.matchAll(TENROZDZ)] : [];
      for (const m of zR) { if (M.some(x => m.index < x.k && m.index + m[0].length > x.i)) continue; const o = M.filter(x => x.i < m.index && !x.r).at(-1) || T[0]; if (!o) continue; const a = +m[1], z = Math.min(+(m[2] || a), a + 40); M.push({i: m.index, k: m.index + m[0].length, b: o.b, c: o.c, W: Array.from({length: Math.max(1, z - a + 1)}, (_, i) => a + i), r: 1}); }
      M.sort((x, y) => x.i - y.i); const pocz = (i, od) => { const c = t.slice(od, i), k = Math.max(c.lastIndexOf('\n'), ...[...c.matchAll(/[.!?…]["”)]*\s+(?=[\p{Lu}„"(]|$)/gu)].slice(-1).map(m => m.index + m[0].length - 1)); return od + k + 1; };
      // Kilka wersetów obok siebie („Mat 5:37; Jak 5:12”) ma wspólny komentarz.
      const G = []; for (const x of M) { const g = G.at(-1); if (g && !/[\p{L}\d]{2}|\n/u.test(t.slice(g.k, x.i))) { g.V.push(x); g.k = x.k; } else G.push({i: x.i, k: x.k, V: [x]}); }
      G.forEach((g, j) => {
        const od = j ? G[j - 1].k : 0, a = Math.max(od, pocz(g.i, od)), nast = G[j + 1], kA = t.indexOf('\n', g.k), koniecA = kA < 0 ? t.length : kA, za = t.slice(g.k, nast ? Math.min(koniecA, nast.i) : koniecA).replace(/[^\p{L}\d]/gu, ''), prz = t.slice(Math.max(od, t.lastIndexOf('\n', g.i) + 1), g.i);
        let x; if (!za && ileSlow(prz) >= 4) x = t.slice(Math.max(od, t.lastIndexOf('\n', g.i) + 1), koniecA); else { let d = nast ? Math.max(g.k, pocz(nast.i, g.k)) : t.length; x = t.slice(a, d); }
        x = x.replace(/^[\s•☐☑)\].,;:–-]+/, '').replace(/[\s(„]+$/, ''); for (const v of g.V) dod(v.b, v.c, v.W, x, 0);
      });
    }
    n._pw = {t, ty: n.tytul, L}; return L;
  },
  /* Ile własnych myśli i notatek jest przy każdym wersecie. Klucz: księga, rozdział, werset. */
  przyWersetach() {
    const I = this._wi ||= new Map(), A = this._wa ||= new Map(), dod = (K, z) => { for (const [k, x] of K) { const s = (A.get(k) || 0) + z * x; s ? A.set(k, s) : A.delete(k); } }, T = new Set(this.D.temat.values());
    for (const [g, x] of I) if (!this.n.has(g)) { dod(x.K, -1); I.delete(g); }
    for (const n of this.n.values()) {
      const s = I.get(n.guid), str = T.has(n.guid); if (s && s.t === n.tytul && s.c === n.tresc && s.str === str) continue; if (s) dod(s.K, -1); const K = new Map(), zb = t => { const S = new Set(); if (t.includes(':')) for (const x of wersetyW(t)) for (const w of x.W) S.add([x.b, x.c, w].join()); return S; };
      if (str) { for (const l of n.tresc.split('\n')) for (const k of zb(l)) K.set(k, (K.get(k) || 0) + 1); } else if (n.nt || n.nc) { const S = zb(n.tytul + '\n' + n.tresc); if (n.b && n.w) S.add([n.b, n.c, n.w].join()); if (!this.raw.noty.has(n.guid)) for (const x of this.przyWersie(n)) for (const w of x.W) S.add([x.b, x.c, w].join()); for (const k of S) K.set(k, 1); }
      I.set(n.guid, {t: n.tytul, c: n.tresc, str, K}); dod(K, 1);
    }
    return A;
  },
  /* Myśl do wersetu trafia do jednej notatki o nazwie wersetu, więc przy jednym wersecie nie robi się wiele osobnych notatek. */
  doWersetu({nazwa, tekst}) {
    const t = (tekst || '').trim(), e = x => x.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'); if (!t) throw Error('Najpierw wpisz myśl.'); const T = new Set(this.D.temat.values()), nz = normS(nazwa);
    const n = [...this.n.values()].find(n => n.nt === nz && !this.raw.noty.has(n.guid) && !T.has(n.guid)); if (!n) return this.rob('nowa', {tytul: nazwa, tresc: t});
    if (normS(n.tresc).includes(normS(t))) return {guid: n.guid, bylo: 1}; const tresc = (n.tresc.trim() ? n.tresc.replace(/\s+$/, '') + '\n' : '') + t, b = this.D.bogata.get(n.guid);
    if (b) b.tekst === n.tresc ? this.ust('bogata', n.guid, {html: b.html + t.split('\n').map(l => `<p>${e(l) || '<br>'}</p>`).join(''), tekst: tresc}) : this.ust('bogata', n.guid);
    this.dziennik(n.guid, {tresc, usunieta: 0}); this.wstaw(n.guid, n.tytul, tresc, this.D.edycja.get(n.guid).zmieniono, n.utworzono, n.ref, n.tagi); return {guid: n.guid};
  }
});
