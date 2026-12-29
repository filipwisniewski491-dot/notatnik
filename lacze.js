'use strict';
/* Te same notatki na wszystkich urządzeniach.
   Urządzenia spotykają się w prywatnym repozytorium GitHub właściciela notatek. Wszystko jest szyfrowane tutaj, hasłem, którego nikt poza właścicielem nie zna:
   PBKDF2-SHA256 daje klucz, a każda paczka jest osobno zaszyfrowana AES-GCM. GitHub widzi tylko nieczytelne paczki.
   Dane są podzielone na 256 paczek, więc po zmianie jednej notatki wysyła się tylko kilka małych plików.
   Przy każdym spotkaniu porównuję trzy stany: tutejszy, zdalny i ten z ostatniego spotkania. Dzięki temu wiadomo, kto co zmienił i co naprawdę usunął. */
const LK = 'notatnik-lacze', ILE_PBKDF = 600000, WERSJA_L = 1, META_L = ['baza_zm', 'kopia_z', 'urzadzenie', 'stare', 'studium', 'przen', 'starsi', 'wydarzenia', 'zbiorki', 'wstawki', 'skarbiec', 'tez'], LISTY_L = {mowy: 'kiedy', wyglosz: 'zm'};
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }, zB64 = s => Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0));
const b64u = u => b64(u).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), zB64u = s => zB64(s.replace(/-/g, '+').replace(/_/g, '/'));
const naU8 = s => new TextEncoder().encode(s), zU8 = u => new TextDecoder().decode(u);
const skrotL = s => { let a = 0xdeadbeef, b = 0x41c6ce57, c = 0x9e3779b9; for (let i = 0; i < s.length; i++) { const k = s.charCodeAt(i); a = Math.imul(a ^ k, 2654435761); b = Math.imul(b ^ k, 1597334677); c = Math.imul(c ^ k, 1540483477); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(c ^ c >>> 13, 3266489909); return (a >>> 0).toString(36) + (b >>> 0).toString(36) + (c >>> 0).toString(36); };
const paczkaL = k => 'd/' + (parseInt(skrotL(k).slice(0, 5), 36) % 256).toString(16).padStart(2, '0');

const czytajL = () => { try { return JSON.parse(localStorage.getItem(LK) || 'null'); } catch { return null; } }, zapiszL = x => x ? localStorage.setItem(LK, JSON.stringify(x)) : localStorage.removeItem(LK);
const kluczL = async (haslo, sol, ile) => new Uint8Array(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: sol, iterations: ile}, await crypto.subtle.importKey('raw', naU8(haslo.normalize('NFC')), 'PBKDF2', false, ['deriveBits']), 256));
const aesL = k => crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function szyfr(k, u, gdzie) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv, additionalData: naU8(gdzie)}, k, u)), w = new Uint8Array(12 + c.length); w.set(iv); w.set(c, 12); return w; }
async function odszyfr(k, w, gdzie) { try { return new Uint8Array(await crypto.subtle.decrypt({name: 'AES-GCM', iv: w.subarray(0, 12), additionalData: naU8(gdzie)}, k, w.subarray(12))); } catch { throw Object.assign(Error('To hasło nie pasuje do tych notatek.'), {kod: 'HASLO'}); } }

async function gh(c, sciezka, o = {}) {
  let r; try { r = await fetch('https://api.github.com' + sciezka, {method: o.co || 'GET', cache: 'no-store', credentials: 'omit', headers: {Authorization: 'Bearer ' + c.token, Accept: o.surowe ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(o.dane ? {'Content-Type': 'application/json'} : {})}, body: o.dane && JSON.stringify(o.dane)}); }
  catch { throw Object.assign(Error('Nie ma połączenia z internetem.'), {kod: 'SIEC'}); }
  if (o.wolno?.includes(r.status)) return {status: r.status};
  if (!r.ok) throw Object.assign(Error(r.status === 401 ? 'GitHub nie przyjął klucza. Mógł wygasnąć albo został skasowany.' : r.status === 429 || r.status === 403 && r.headers.get('retry-after') ? 'GitHub prosi, żeby chwilę odczekać. Spróbuję później.' : r.status === 403 || r.status === 404 ? 'Klucz nie ma dostępu do repozytorium notatnik-dane.' : 'GitHub odpowiedział błędem ' + r.status + '.'), {kod: r.status});
  return o.surowe ? new Uint8Array(await r.arrayBuffer()) : r.json();
}

/* ---- dane silnika jako płaska lista ---- */
const pamL = new WeakMap(), hashL = v => { if (v === null || typeof v !== 'object') return skrotL(JSON.stringify(v)); let h = pamL.get(v); if (!h) pamL.set(v, h = skrotL(JSON.stringify(v))); return h; };
Object.assign(Silnik.prototype, {
  plasko() {
    const L = new Map(); for (const m of MAGAZYNY) if (m !== 'meta') for (const [k, v] of this.D[m]) L.set(m + '/' + k, v);
    for (const k of META_L) if (this.meta(k) !== undefined) L.set('meta/' + k, this.meta(k)); for (const l in LISTY_L) for (const x of this.meta(l) || []) if (x.id) L.set(l + '/' + x.id, x); return L;
  },
  wezL(k, v) {
    const i = k.indexOf('/'), m = k.slice(0, i), r = k.slice(i + 1); if (LISTY_L[m]) { const L = (this.meta(m) || []).filter(x => x.id !== r); if (v !== undefined) L.push(v); return this.ust('meta', m, L); } if (this.D[m]) this.ust(m, r, v);
  },
  stanL(z) { this.zgod = z; this.op.set('zgod/stan', z); }
});
{ const ust = Silnik.prototype.ust, start = Silnik.prototype.start; Silnik.prototype.ust = function (m, k, v) { if (v && typeof v === 'object') pamL.delete(v); return ust.call(this, m, k, v); };
  Silnik.prototype.start = async function (...a) { const o = this.mag.otworz.bind(this.mag); this.mag.otworz = async () => { const W = await o(); this.zgod = W.find(x => x[0] === 'zgod/stan')?.[1] || null; return W; }; try { await start.call(this, ...a); } finally { delete this.mag.otworz; } }; }
const pamB = new WeakMap(), bazaH = u => { if (!u) return ''; let h = pamB.get(u); if (!h) pamB.set(u, h = crc32(u).toString(36) + '.' + u.length); return h; };

let laczy = null, stanLacza = '', bladL = '', ostWpis = 0, ostL = 0, czekaL = 0, ostZg = 0, ostRuch = Date.now();
for (const z of ['pointerdown', 'wheel', 'touchmove']) addEventListener(z, () => { ostRuch = Date.now(); }, {capture: true, passive: true});
addEventListener('input', () => { ostWpis = Date.now(); }, true);
const zajetyL = () => Date.now() - ostWpis < 6000 || $('#okno').open && !$('#lacze-okno') || !!$('#mownica') || !!akt?.brudna || idzie;

/* Jedno spotkanie na raz. */
const zgodz = o => laczy ||= _zgodz(o).then(x => { bladL = ''; return x; }, e => { bladL = e.kod === 'SIEC' ? '' : e.message; throw e; }).finally(() => { laczy = null; ostL = Date.now(); });
async function _zgodz({sila, usun} = {}) {
  const c = czytajL(); if (!c) return; const k = await aesL(zB64(c.klucz)), R = '/repos/' + c.repo;
  await zapisz(); await mowaKol;
  for (let proba = 0; proba < 5; proba++) {
    const s0 = silnik, glowa = (await gh(c, `${R}/git/ref/heads/${c.galaz}`)).object.sha; let z = silnik.zgod?.repo === c.repo ? silnik.zgod : null, wziete = 0;
    if (glowa !== z?.glowa) {
      const T = await gh(c, `${R}/git/trees/${glowa}?recursive=1`), P = new Map(T.tree.filter(x => x.type === 'blob').map(x => [x.path, x.sha])); if (T.truncated) throw Error('Nie udało się odczytać całej listy paczek.');
      const wez = async p => odszyfr(k, zB64(zU8(await gh(c, `${R}/git/blobs/${P.get(p)}`, {surowe: 1}))), p), wezJ = async p => new Map(JSON.parse(zU8(await przepusc(await wez(p), new DecompressionStream('gzip')))));
      const nowaBaza = P.has('baza') && P.get('baza') !== z?.sha.baza, tuBaza = bazaH(silnik.baza); if (z && nowaBaza && tuBaza !== z.baza) z = null;
      const zm = [...P.keys()].filter(p => p.startsWith('d/') && P.get(p) !== z?.sha[p]), D = new Map(); let nr = 0;
      await Promise.all(Array.from({length: 6}, async () => { while (nr < zm.length) { const p = zm[nr++]; D.set(p, await wezJ(p)); if (!z) stanLacza = `Pobieram: ${Math.round(D.size / zm.length * 100)}%`, pokazL(); } }));
      const baza = P.has('baza') && (nowaBaza || !z) ? await odszyfr(k, zB64(zU8(await gh(c, `${R}/git/blobs/${P.get('baza')}`, {surowe: 1}))), 'baza') : null;
      if (!sila && zajetyL()) return 'zajete'; await zapisz(); await mowaKol; if (silnik !== s0) return;
      const H = z ? {...z.H} : {}, sha = Object.fromEntries(P);
      if (!z) {
        // Pierwsze spotkanie: łączę tak samo jak przy wczytaniu kopii z drugiego urządzenia, więc nic nie ginie po żadnej stronie.
        if (baza) {
          const dane = Object.fromEntries(MAGAZYNY.map(m => [m, []])), listy = {}; for (const M of D.values()) for (const [kl, v] of M) { H[kl] = hashL(v); const i = kl.indexOf('/'), m = kl.slice(0, i), r = kl.slice(i + 1); if (LISTY_L[m]) (listy[m] ||= []).push(v); else dane[m]?.push([r, v]); }
          for (const m in listy) dane.meta.push([m, listy[m]]); stanLacza = 'Łączę notatki…'; pokazL(); await new Promise(r => setTimeout(r, 60));
          const w = await silnik.importuj(piszZip([await doPliku('dodatki.json', naU8(JSON.stringify({wersja: 1, dane})), false), await doPliku('baza.jwlibrary', baza, false)])); silnik.cofka = null; wziete = -1; if (w.sklej?.length) { await odswiez(true); await sklej(w.sklej); }
        }
        z = {repo: c.repo, H, sha, glowa, baza: baza ? bazaH(baza) : ''}; silnik.stanL(z);
      } else {
        const L = silnik.plasko(), N = baza ? {u: baza, raw: silnik.czytajBaze(await zPliku(czytajZip(baza).get('userData.db')))} : null, oba = [], W = [];
        for (const p of zm) {
          const M = D.get(p); for (const [kl, v] of M) { const hr = hashL(v), hb = H[kl], jest = L.has(kl), hl = jest ? hashL(L.get(kl)) : undefined; H[kl] = hr; if (hr === hb || hl === hr) continue; if (hl === hb) W.push([kl, v]); else oba.push([kl, v]); }
          for (const kl of Object.keys(H)) if (paczkaL(kl) === p && !M.has(kl)) { if (!kl.startsWith('meta/') && L.has(kl) && hashL(L.get(kl)) === H[kl]) W.push([kl, undefined]); delete H[kl]; }
        }
        for (const p of Object.keys(z.sha)) if (p.startsWith('d/') && !P.has(p)) for (const kl of Object.keys(H)) if (paczkaL(kl) === p) { if (!kl.startsWith('meta/') && L.has(kl) && hashL(L.get(kl)) === H[kl]) W.push([kl, undefined]); delete H[kl]; }
        if (N) { silnik.raw = N.raw; silnik.baza = N.u; silnik.pliki.baza = N.u; } for (const [kl, v] of W) silnik.wezL(kl, v); wziete = W.length + (N ? 1 : 0);
        // Zmienione po obu stronach: zostaje nowsze, a starsze trafia do poprzednich wersji. Drugie przemówienie zostaje jako osobne.
        const kolej = x => x[0].startsWith('edycja/') ? 0 : 1; for (const [kl, v] of oba.sort((a, b) => kolej(a) - kolej(b))) {
          const m = kl.slice(0, kl.indexOf('/')), r = kl.slice(m.length + 1), tu = L.get(kl); if (tu === undefined) { if (m === 'edycja' || m === 'mowy') { silnik.wezL(kl, v); wziete++; } continue; }
          if (m === 'edycja') { const ich = czas(v.zmieniono) > czas(tu.zmieniono), st = ich ? tu : v, no = ich ? v : tu; if (!st.usunieta && !no.usunieta && (st.tresc !== no.tresc || st.tytul !== no.tytul)) silnik.doHistorii(r, st.tytul, st.tresc, 'wersja z drugiego urządzenia, zmieniona w tym samym czasie'); if (ich) { silnik.wezL(kl, v); wziete++; } }
          else if (m === 'bogata') { const e = silnik.D.edycja.get(r); if (e && v.tekst === e.tresc && tu.tekst !== e.tresc) { silnik.wezL(kl, v); wziete++; } }
          else if (m === 'meta' && v?.T) { if (czas(v.kiedy) > czas(tu.kiedy)) { silnik.wezL(kl, v); wziete++; } }
          else if (LISTY_L[m]) { const p = LISTY_L[m], ich = czas(v[p]) > czas(tu[p]), st = ich ? tu : v; if (ich) silnik.wezL(kl, v); if (m === 'mowy' && !st.usun && st.html && st.html !== (ich ? v : tu).html) { const id = crypto.randomUUID(); silnik.wezL('mowy/' + id, {...st, id, tytul: (st.tytul || 'Przemówienie') + ' (druga wersja)'}); } wziete++; }
        }
        z = {repo: c.repo, H, sha, glowa, baza: N ? bazaH(N.u) : z.baza}; silnik.stanL(z); if (wziete) { silnik.cofka = null; silnik.zbuduj(); }
      }
      await silnik.utrwal(); if (wziete) await poPobraniu();
    }
    { let t0 = Date.now(); for (const v of silnik.plasko().values()) { hashL(v); if (Date.now() - t0 > 40) { await new Promise(r => { const k = new MessageChannel(); k.port1.onmessage = () => { k.port1.close(); r(); }; k.port2.postMessage(0); }); t0 = Date.now(); } } }  // skróty liczę z przerwami, żeby telefon nadążał zwalniać pamięć i ekran się nie zacinał
    // Wysyłam tylko paczki, w których coś się tu zmieniło.
    const L = silnik.plasko(), zmPacz = new Set(), nH = {}; let znika = 0; for (const [kl, v] of L) { const h = nH[kl] = hashL(v); if (h !== z.H[kl]) zmPacz.add(paczkaL(kl)); } for (const kl of Object.keys(z.H)) if (!L.has(kl)) { if (!silnik.mag.arch?.has(kl)) znika++; zmPacz.add(paczkaL(kl)); }
    const b = silnik.baza, bH = bazaH(b), wyslijB = b && bH !== z.baza; if (!zmPacz.size && !wyslijB) return wziete ? 'pobrane' : 'zgodne';
    if (!silnik.raw) return 'puste'; if (znika > 300 && !wyslijB && !usun) throw Object.assign(Error(`Stąd zniknęło naraz ${znika.toLocaleString('pl-PL')} wpisów, więc na wszelki wypadek niczego nie wysłałem.`), {kod: 'DUZO'});
    const G = new Map([...zmPacz].map(p => [p, []])); for (const [kl, v] of L) G.get(paczkaL(kl))?.push([kl, v]);
    let drzewo = (await gh(c, `${R}/git/commits/${z.glowa}`)).tree.sha, cz = [], waga = 0, zrobione = 0; const sha = {...z.sha};
    const poslij = async () => { if (!cz.length) return; const t = await gh(c, `${R}/git/trees`, {co: 'POST', dane: {base_tree: drzewo, tree: cz}}); drzewo = t.sha; cz = []; waga = 0; };
    if (wyslijB) { const x = await gh(c, `${R}/git/blobs`, {co: 'POST', dane: {content: b64(await szyfr(k, b, 'baza')), encoding: 'utf-8'}}); cz.push({path: 'baza', mode: '100644', type: 'blob', sha: x.sha}); }
    for (const [p, W] of G) {
      if (!W.length) { if (sha[p]) cz.push({path: p, mode: '100644', type: 'blob', sha: null}); } else { const t = b64(await szyfr(k, await przepusc(naU8(JSON.stringify(W)), new CompressionStream('gzip')), p)); cz.push({path: p, mode: '100644', type: 'blob', content: t}); waga += t.length; }
      if (++zrobione % 16 === 0 && G.size > 60) { stanLacza = `Wysyłam: ${Math.round(zrobione / G.size * 100)}%`; pokazL(); } if (waga > 2.5e6) await poslij();
    }
    await poslij(); const kom = await gh(c, `${R}/git/commits`, {co: 'POST', dane: {message: 'Notatki', tree: drzewo, parents: [z.glowa]}}), ok = await gh(c, `${R}/git/refs/heads/${c.galaz}`, {co: 'PATCH', dane: {sha: kom.sha, force: false}, wolno: [409, 422]});
    if (ok.status) { await new Promise(r => setTimeout(r, 400 + Math.random() * 900)); continue; }  // drugie urządzenie było szybsze: najpierw biorę jego zmiany
    const T = await gh(c, `${R}/git/trees/${drzewo}?recursive=1`); silnik.stanL({repo: c.repo, H: nH, sha: Object.fromEntries(T.tree.filter(x => x.type === 'blob').map(x => [x.path, x.sha])), glowa: kom.sha, baza: bH}); await silnik.utrwal(); return 'wyslane';
  }
  throw Error('Drugie urządzenie właśnie coś zapisuje. Spróbuję za chwilę.');
}
/* Po pobraniu odświeżam to, co widać, i tylko to, co się zmieniło. */
async function poPobraniu() {
  grzejZnaczenia(); await odswiez(); let lok = null; try { lok = JSON.parse(localStorage.mowa || 'null'); } catch {}
  if (lok?.id) { const n = silnik.mowy().find(m => m.id === lok.id); if (!n) { try { localStorage.removeItem('mowa'); } catch {} } else if (n.kiedy !== lok.kiedy) { try { localStorage.mowa = JSON.stringify(n); } catch {} if (mowa?.id === n.id) { const widac = !!akt?.mowa, y = $('#edytor').scrollTop; mowa = null; if (widac) { await wrocDoMowy(n.id); $('#edytor').scrollTop = y; } } } }
  if (akt?.guid && !akt.mowa && $('#tresc')) { const n = silnik.n.get(akt.guid), y = $('#edytor').scrollTop; if (!n) { if (filtr.widok === 'pisz') await czysta(true); else { akt = null; await drzewoEkran(); } } else if (n.tresc !== akt.tresc && n.tresc !== naTekst($('#tresc')) || n.tytul !== $('#tytul').value) { await otworz(akt.guid, true, filtr.widok === 'pisz'); $('#edytor').scrollTop = y; } }
  else if (!akt && !document.body.classList.contains('ekran')) await drzewoEkran(); else if (filtr.widok === 'drzewo') { const y = $('#edytor').scrollTop; await drzewoEkran(); $('#edytor').scrollTop = y; } else if (!akt && filtr.widok === 'wyklady') await wykladyEkran();
}
/* Kiedy: po otwarciu, po powrocie do Notatnika i parę sekund po każdej zmianie. Do tego co chwilę zaglądam, czy drugie urządzenie czegoś nie dołożyło.
   To jedno małe pytanie o numer ostatniego zapisu, więc nic nie pobieram, dopóki nie ma nic nowego. */
let odczekajL = 0, ostP = 0;
async function zajrzyjL() {
  const c = czytajL(), t = Date.now(); if (!c || !silnik?.zgod || laczy || !navigator.onLine || t < odczekajL) return;
  if (t - ostP < (document.hidden || t - Math.max(ostWpis, ostRuch) > 6e5 ? 60000 : 11000)) return; ostP = t;
  try { const g = (await gh(c, `/repos/${c.repo}/git/ref/heads/${c.galaz}`)).object.sha; ostZg = Date.now(); if (g !== silnik?.zgod?.glowa) zarazL(100); } catch (e) { if (e.kod === 403 || e.kod === 429) odczekajL = Date.now() + 3e5; }
}
function zarazL(ms = 1500) { if (!czytajL()) return; clearTimeout(czekaL); czekaL = setTimeout(async () => {
  if (!navigator.onLine || !silnik) return; if (Date.now() < odczekajL) return zarazL(odczekajL - Date.now() + 1000); if (zajetyL()) return zarazL(4000);
  try { const w = await zgodz(); if (w === 'zajete') return zarazL(4000); stanLacza = ''; } catch (e) { stanLacza = ''; if (e.kod === 'SIEC') zarazL(30000); if (e.kod === 403 || e.kod === 429) { odczekajL = Date.now() + 3e5; zarazL(3e5); } if (e.kod !== 'SIEC') { console.warn(e.message); if (bladL !== zarazL.b) { zarazL.b = bladL; dymek(e.message); } } } pokazL();
}, ms); }
{ const u = Silnik.prototype.utrwal; Silnik.prototype.utrwal = async function () { const bylo = [...this.op.keys()].some(k => !k.startsWith('zgod/')); await u.call(this); if (bylo && this === silnik) { folderZmiana(); zarazL(Math.max(4000, 20000 - (Date.now() - ostL))); } }; }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (czytajL() && silnik && !$('#okno').open) zapisz().then(() => laczy?.catch(() => {})).then(() => zgodz()).catch(() => {}); } else { ostRuch = Date.now(); zarazL(300); } });
addEventListener('online', () => zarazL()); setInterval(() => { if (!document.hidden && Date.now() - ostL > 240000) zarazL(100); }, 60000); setInterval(zajrzyjL, 3000);
const opisL = () => { const c = czytajL(); return !c ? 'Wyłączone. Każde urządzenie ma osobne notatki' : bladL || stanLacza || (silnik.zgod?.glowa && ostL ? 'Włączone. Zmiany wysyłają się i przychodzą same. Ostatnio o ' + new Date(Math.max(ostL, ostZg)).toLocaleTimeString('pl-PL', {hour: '2-digit', minute: '2-digit'}) : 'Włączone'); };
const pokazL = () => { const e = $('#lacze-stan'); if (e) e.textContent = opisL(); };

/* ---- okno ---- */
const HASLO_OP = 'Co najmniej 10 znaków. Zapisz je w bezpiecznym miejscu. Bez niego nikt, także ja, nie odczyta tego, co jest w internecie. Notatki na urządzeniach zostaną.';
function laczeOkno() {
  const c = czytajL(); if (!c) return okno(`<div id="lacze-okno"></div><h2>Te same notatki wszędzie</h2><p>To, co napiszesz na jednym urządzeniu, pojawi się na pozostałych. Notatki leżą w Twoim prywatnym miejscu na GitHubie, zaszyfrowane Twoim hasłem.</p><button class="wiersz" data-l="nowe"><span><b>Włącz na pierwszym urządzeniu</b><small>Najlepiej na Macu. Zajmie kilka minut</small></span><i>›</i></button><button class="wiersz" data-l="kod"><span><b>Dołącz to urządzenie</b><small>Mam już kod z pierwszego</small></span><i>›</i></button>`, null, null, e => { const x = e.target.closest('[data-l]')?.dataset.l; if (x === 'nowe') laczeNowe(); if (x === 'kod') laczeKod(); });
  okno(`<div id="lacze-okno"></div><h2>Te same notatki wszędzie</h2><p id="lacze-stan">${esc(opisL())}</p><button class="gl szer" data-l="teraz">Zgodź teraz</button><h3>Dołącz kolejne urządzenie</h3><p>Skopiuj kod i otwórz to samo miejsce na drugim urządzeniu. Poprosi też o Twoje hasło.</p><button class="zw szer" data-l="kopiuj">Skopiuj kod</button><textarea id="lacze-kod" rows="3" readonly aria-label="Kod dla drugiego urządzenia" hidden></textarea><h3>Wyłącz na tym urządzeniu</h3><p>Notatki zostaną tu i na pozostałych, ale przestaną się wymieniać.</p><button class="zw kosz" data-l="koniec">Wyłącz</button>`, null, null, bezp(async e => {
    const x = e.target.closest('[data-l]')?.dataset.l; if (!x) return;
    if (x === 'kopiuj') { const t = $('#lacze-kod'); t.value = c.kod; try { await navigator.clipboard.writeText(c.kod); dymek('Kod jest skopiowany'); } catch { t.hidden = false; t.select(); dymek('Zaznaczyłem kod. Skopiuj go.'); } }
    if (x === 'koniec') { zapiszL(null); silnik.stanL(undefined); await silnik.utrwal(); bladL = ''; $('#okno').close(); dymek('Wyłączone na tym urządzeniu'); }
    if (x === 'teraz') { stanLacza = 'Zgadzam…'; pokazL(); try { await laczy?.catch(() => {}); await zgodz({sila: 1}); } catch (z) { stanLacza = ''; if (z.kod === 'DUZO') return okno(`<h2>Dużo naraz zniknęło</h2><p>${esc(z.message)} Jeśli to Twoje porządki, wyślij je. Jeśli nie, wyłącz łączenie i wczytaj kopię.</p>`, 'Wyślij mimo to', async () => { await zgodz({sila: 1, usun: 1}); dymek('Wysłane'); }); throw z; } stanLacza = ''; pokazL(); dymek('Notatki są zgodne'); }
  }));
}
function laczeNowe() {
  okno(`<div id="lacze-okno"></div><h2>Włącz na pierwszym urządzeniu</h2><h3>1. Miejsce na notatki</h3><p>Zaloguj się na GitHub i naciśnij na dole „Create repository”. Nazwa i ustawienie „Private” są już wpisane.</p><a class="zw szer" target="_blank" rel="noopener" href="https://github.com/new?name=notatnik-dane&visibility=private">Utwórz prywatne miejsce</a>
  <h3>2. Klucz</h3><p>Przy „Repository access” wybierz „Only select repositories” i zaznacz <b>notatnik-dane</b>. Potem naciśnij „Generate token” i skopiuj klucz.</p><a class="zw szer" target="_blank" rel="noopener" href="https://github.com/settings/personal-access-tokens/new?name=Notatnik&expires_in=none&contents=write">Utwórz klucz</a><input id="l-token" type="password" autocomplete="off" placeholder="Wklej klucz (github_pat_…)" aria-label="Klucz z GitHuba">
  <h3>3. Hasło do notatek</h3><p>${HASLO_OP}</p><input id="l-h1" type="password" autocomplete="new-password" placeholder="Hasło" aria-label="Hasło"><input id="l-h2" type="password" autocomplete="new-password" placeholder="Powtórz hasło" aria-label="Powtórz hasło"><p id="lacze-stan" role="status"></p>`, 'Włącz', () => wlaczL($('#l-token').value.trim(), $('#l-h1').value, $('#l-h2').value), null, 1);
}
function laczeKod() {
  okno(`<div id="lacze-okno"></div><h2>Dołącz to urządzenie</h2><p>Na pierwszym urządzeniu otwórz „Te same notatki wszędzie” i skopiuj kod. Tekst skopiowany na Macu możesz zwykle od razu wkleić na iPhonie.</p><textarea id="l-kod" rows="3" placeholder="Wklej kod" aria-label="Kod" autocapitalize="off" autocorrect="off"></textarea><input id="l-h1" type="password" autocomplete="current-password" placeholder="Hasło do notatek" aria-label="Hasło do notatek"><p id="lacze-stan" role="status"></p>`, 'Dołącz', async () => {
    let K; try { const [w, x] = $('#l-kod').value.trim().split('.'); if (w !== 'N1') throw 0; K = JSON.parse(zU8(zB64u(x))); if (!/^[\w.-]+\/[\w.-]+$/.test(K.r) || !(K.i >= 1e5 && K.i <= 5e6)) throw 0; } catch { throw Error('Ten kod jest niepełny. Skopiuj go jeszcze raz.'); }
    stanLacza = 'Sprawdzam hasło…'; $('#lacze-stan').textContent = stanLacza; try { const kl = await kluczL($('#l-h1').value, zB64u(K.s), K.i), token = zU8(await odszyfr(await aesL(kl), zB64u(K.t), 'kod')); await gotoweL({token, repo: K.r}, kl, $('#l-kod').value.trim()); } finally { stanLacza = ''; }
  }, null, 1);
}
async function wlaczL(token, h1, h2) {
  if (!/^(github_pat_|ghp_)\w{20,}$/.test(token)) throw Error('Wklej cały klucz. Zaczyna się od github_pat_.'); if (h1.length < 10) throw Error('Hasło musi mieć co najmniej 10 znaków.'); if (h1 !== h2) throw Error('Hasła nie są takie same.'); if (!silnik.raw) throw Error('Najpierw wczytaj na tym urządzeniu swoją kopię.');
  const st = t => { stanLacza = t; const e = $('#lacze-stan'); if (e) e.textContent = t; }; try {
    st('Sprawdzam klucz…'); const c = {token}, ja = await gh(c, '/user'); c.repo = ja.login + '/notatnik-dane'; const r = await gh(c, '/repos/' + c.repo); if (!r.private) throw Error('Miejsce notatnik-dane jest publiczne. Zmień je na prywatne albo usuń i utwórz jeszcze raz.');
    const z = await gh(c, `/repos/${c.repo}/contents/zamek.json`, {wolno: [404, 409]}); let Z; if (!z.status) Z = JSON.parse(zU8(zB64(z.content)));
    const sol = Z ? zB64u(Z.s) : crypto.getRandomValues(new Uint8Array(16)), ile = Z?.i || ILE_PBKDF; st('Przygotowuję szyfrowanie…'); const kl = await kluczL(h1, sol, ile), k = await aesL(kl);
    if (Z) { if (Z.w > WERSJA_L) throw Error('Najpierw odśwież Notatnik do nowszej wersji.'); await odszyfr(k, zB64u(Z.p), 'zamek'); }
    else await gh(c, `/repos/${c.repo}/contents/zamek.json`, {co: 'PUT', dane: {message: 'Notatki', content: b64(naU8(JSON.stringify({w: WERSJA_L, s: b64u(sol), i: ile, p: b64u(await szyfr(k, naU8('ok'), 'zamek'))})))}});
    await gotoweL(c, kl, 'N1.' + b64u(naU8(JSON.stringify({r: c.repo, s: b64u(sol), i: ile, t: b64u(await szyfr(k, naU8(token), 'kod'))}))));
  } finally { stanLacza = ''; }
}
async function gotoweL(c, kl, kod) {
  const r = await gh(c, '/repos/' + c.repo); if (!r.private) throw Error('Miejsce notatnik-dane jest publiczne. Zmień je na prywatne.');
  const z = await gh(c, `/repos/${c.repo}/contents/zamek.json`), Z = JSON.parse(zU8(zB64(z.content))); if (Z.w > WERSJA_L) throw Error('Najpierw odśwież Notatnik do nowszej wersji.'); await odszyfr(await aesL(kl), zB64u(Z.p), 'zamek');
  zapiszL({token: c.token, repo: c.repo, galaz: r.default_branch, klucz: b64(kl), kod}); await laczy?.catch(() => {});
  try { await zgodz({sila: 1}); } catch (e) { if (e.kod !== 'SIEC') zapiszL(null); throw e; } stanLacza = ''; await odswiez(true); laczeOkno(); dymek('Gotowe. Notatki są połączone');
}

/* ---- kopia zapisująca się sama (Chrome na komputerze) ----
   Przeglądarka pamięta wskazany folder. Zapisuję tam dzisiejszą kopię, a wczorajsza zostaje obok. */
const FN = 'Notatnik - kopia automatyczna.notatnik.zip', FP = 'Notatnik - poprzednia kopia.notatnik.zip', mozeF = () => 'showDirectoryPicker' in window;
const bazaF = () => new Promise((ok, zle) => { const r = indexedDB.open('notatnik-folder', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => zle(r.error); });
const czytajF = async () => { if (!mozeF()) return null; const d = await bazaF(); try { return await new Promise((ok, zle) => { const r = d.transaction('kv').objectStore('kv').get('folder'); r.onsuccess = () => ok(r.result || null); r.onerror = () => zle(r.error); }); } finally { d.close(); } };
const zapiszF = async x => { const d = await bazaF(); try { await new Promise((ok, zle) => { const t = d.transaction('kv', 'readwrite'); x ? t.objectStore('kv').put(x, 'folder') : t.objectStore('kv').delete('folder'); t.oncomplete = ok; t.onerror = () => zle(t.error); }); } finally { d.close(); } };
let brudnyF = false, robiF = null, zgodaF = '', czekaF = 0;
function folderZmiana() { brudnyF = true; clearTimeout(czekaF); czekaF = setTimeout(folderSam, 60000); }
async function folderSam() {
  const f = await czytajF().catch(() => null); if (!f || !brudnyF && f.kiedy) return; if (Date.now() - ostWpis < 15000 || laczy || $('#okno').open) return folderZmiana(); if (Date.now() - (f.kiedy || 0) < 20 * 6e4) { clearTimeout(czekaF); czekaF = setTimeout(folderSam, 20 * 6e4 - (Date.now() - f.kiedy) + 1000); return; }
  zgodaF = await f.h.queryPermission({mode: 'readwrite'}); if (zgodaF === 'granted') await folderZapisz().catch(e => console.warn(e.message));
}
/* Chrome po ponownym uruchomieniu może zapytać o zgodę, a wolno mu to zrobić tylko po kliknięciu. */
addEventListener('click', async () => { if (zgodaF !== 'prompt') return; zgodaF = ''; const f = await czytajF(); if (f && await f.h.requestPermission({mode: 'readwrite'}).catch(() => '') === 'granted') folderZapisz().catch(e => dymek(e.message)); });
const folderZapisz = () => robiF ||= (async () => {
  const f = await czytajF(); if (!f || !silnik?.raw) return; await zapisz(); const ile = silnik.n.size; if (f.ile && ile < f.ile * .6) throw Error(`Kopia na Macu ma ${notatek(f.ile)}, a tutaj jest ${notatek(ile)}. Nie nadpisałem jej.`);
  brudnyF = false; const p = await silnik.kopiaNotatnika(), dzis = new Date().toDateString(), pisz = async (n, d) => { const w = await (await f.h.getFileHandle(n, {create: true})).createWritable(); try { await w.write(d); await w.close(); } catch (e) { await w.abort?.().catch(() => {}); throw e; } };
  try { if (f.kiedy && new Date(f.kiedy).toDateString() !== dzis) { const st = await f.h.getFileHandle(FN).then(h => h.getFile()).catch(() => null); if (st?.size) await pisz(FP, st); } await pisz(FN, p.dane); } catch (e) { brudnyF = true; throw Error('Nie udało się zapisać kopii w folderze. Sprawdź, czy folder „' + f.h.name + '” istnieje.'); }
  await zapiszF({...f, kiedy: Date.now(), ile}); await zrob('wlasna'); brudnyF = false; await odswiez(true);
})().finally(() => { robiF = null; });
async function folderHtml() {
  if (!mozeF()) return ''; const f = await czytajF().catch(() => null);
  return `<h3>Kopia, która robi się sama</h3><p>${f ? `Zapisuje się w folderze „${esc(f.h.name)}”. ${f.kiedy ? 'Ostatnio: ' + new Date(f.kiedy).toLocaleString('pl-PL', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}) + '.' : ''}` : 'Wskaż raz folder, na przykład w iCloud Drive. Kopia będzie się tam zapisywać, gdy używasz Notatnika na tym komputerze.'}</p><button class="${f ? 'zw' : 'gl'}" data-fo="wybierz">${f ? 'Zmień folder' : 'Wybierz folder'}</button>${f ? '<button class="link" data-fo="koniec">Wyłącz</button>' : ''}`;
}
async function folderKlik(x) {
  if (x === 'koniec') { await zapiszF(null); $('#okno').close(); return dymek('Kopia nie będzie się już robić sama'); }
  let h; try { h = await showDirectoryPicker({id: 'notatnik', mode: 'readwrite', startIn: 'documents'}); } catch (e) { if (e.name === 'AbortError') return; throw Error('Chrome nie pozwala na ten folder. Wybierz zwykły folder, na przykład nowy w Dokumentach.'); }
  await zapiszF({h}); $('#okno').close(); dymek('Zapisuję pierwszą kopię…'); await folderZapisz(); dymek('Kopia jest w folderze „' + h.name + '”');
}
setTimeout(() => { brudnyF = true; folderSam(); }, 90000); setTimeout(() => zarazL(100), 2500);
