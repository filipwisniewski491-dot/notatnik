'use strict';
/* Nagrywanie notatki: program słucha, tnie dźwięk w chwilach ciszy, wysyła kawałki do przepisania i dopisuje tekst do notatki.
   Klucz zostaje w tej przeglądarce. Kawałek znika z urządzenia dopiero wtedy, gdy jego tekst jest już w notatce. */
const USLUGI = {
  groq: {nazwa: 'Groq', adres: 'https://api.groq.com/openai/v1/', model: 'whisper-large-v3', min: 40, max: 65, strona: 'https://console.groq.com/keys'},
  openai: {nazwa: 'OpenAI', adres: 'https://api.openai.com/v1/', model: 'gpt-transcribe', min: 12, max: 25, strona: 'https://platform.openai.com/api-keys'}};
const SLOWNIK = ['Jehowa', 'Świadkowie Jehowy', 'Strażnica', 'Przebudźcie się!', 'Ciało Kierownicze', 'Sala Królestwa', 'nadzorca obwodu', 'głosiciel', 'pionier', 'studium biblijne', 'dobra nowina', 'Pamiątka', 'Betel', 'List do Rzymian', 'Koryntian', 'Ewangelia według Mateusza', 'Przysłów', 'Armagedon'];
const ZMYSLONE = /napisy (stworzone|wykonane|przygotowan|by)|amara\.org|dzi[eę]kuj[eę] za (ogl[aą]danie|uwag[eę] i ogl)|subskryb|zasubskrybuj|napisy: |transkrypcja (przez|by)/i;
const mowaU = () => { try { return JSON.parse(localStorage.getItem('notatnik-mowa') || '{}'); } catch { return {}; } }, uslugaK = k => k?.startsWith('gsk_') ? 'groq' : k?.startsWith('sk-') && !k.startsWith('sk-ant') ? 'openai' : '';
const Rozpoznaj = window.SpeechRecognition || window.webkitSpeechRecognition;

/* ---- kolejka kawałków: przeżywa brak internetu i zamknięcie aplikacji ---- */
const bazaN = () => new Promise((ok, zle) => { const r = indexedDB.open('notatnik-nagrania', 1); r.onupgradeneeded = () => r.result.createObjectStore('k', {keyPath: 'id'}); r.onsuccess = () => ok(r.result); r.onerror = () => zle(r.error); });
async function wBazie(tryb, f) { const b = await bazaN(); try { return await new Promise((ok, zle) => { const t = b.transaction('k', tryb), r = f(t.objectStore('k')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => zle(t.error); }); } finally { b.close(); } }
const czekajaceN = async () => (await wBazie('readonly', s => s.getAll())).sort((a, b) => a.id < b.id ? -1 : 1);

/* ---- dźwięk ---- */
const glosnosc = (a, i, j) => { let s = 0; for (let k = i; k < j; k++) s += a[k] * a[k]; return Math.sqrt(s / Math.max(1, j - i)); };
/* Gdzie przeciąć: w najbliższej ciszy po minimum, a gdy ktoś mówi bez przerwy, w najcichszym miejscu z ostatnich sekund. */
function gdzieCiac(a, hz, min, max) {
  const r = Math.round(hz * .05), ile = Math.floor(a.length / r); if (ile * .05 < min) return 0; const G = new Float32Array(ile); for (let i = 0; i < ile; i++) G[i] = glosnosc(a, i * r, (i + 1) * r);
  const S = [...G].sort((x, y) => x - y), prog = Math.max(S[Math.floor(ile * .1)] * 1.6, S[Math.floor(ile * .9)] * .12); let c = 0;
  for (let i = Math.floor(min / .05) - 8; i < ile; i++) { c = G[i] <= prog ? c + 1 : 0; if (c >= 8 && (i + 1) * .05 >= min) return Math.round((i - 3.5) * r); }
  if (ile * .05 < max) return 0; let naj = Infinity, gdzie = ile; for (let i = Math.max(4, ile - 160); i < ile - 4; i++) { let s = 0; for (let k = -2; k <= 2; k++) s += G[i + k]; if (s < naj) { naj = s; gdzie = i; } } return Math.round((gdzie + .5) * r);
}
async function naWav(a, hz) {
  let d = a; if (hz !== 16000) { const o = new OfflineAudioContext(1, Math.max(1, Math.ceil(a.length * 16000 / hz)), 16000), b = o.createBuffer(1, a.length, hz); b.copyToChannel(a, 0); const z = o.createBufferSource(); z.buffer = b; z.connect(o.destination); z.start(); d = (await o.startRendering()).getChannelData(0); }
  let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); const w = m > .001 ? Math.min(8, .9 / m) : 1, v = new DataView(new ArrayBuffer(44 + d.length * 2)), t = (i, s) => { for (let k = 0; k < s.length; k++) v.setUint8(i + k, s.charCodeAt(k)); };
  t(0, 'RIFF'); v.setUint32(4, 36 + d.length * 2, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, d.length * 2, true);
  for (let i = 0; i < d.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i] * w)) * 32767, true); return v.buffer;
}

/* ---- przepisywanie ---- */
class BladN extends Error { constructor(kod, t, czekaj) { super(t); this.kod = kod; this.czekaj = czekaj; } }
const odpowiedzN = r => { if (r.status === 401 || r.status === 403) return new BladN('klucz', 'Klucz do przepisywania nie działa. Sprawdź go w ustawieniach nagrywania.'); if (r.status === 429) return new BladN('limit', 'Usługa prosi o chwilę przerwy', Math.min(900, +r.headers.get('retry-after') || 30)); if (r.status >= 500) return new BladN('siec', 'Usługa chwilowo nie odpowiada', 10); return new BladN('inny', 'Nie udało się przepisać fragmentu (' + r.status + ').'); };
const zdaniaN = t => t.replace(/\s+/g, ' ').trim().replace(/([.!?…]["”)]*) (?=\S)/g, '$1\n').split('\n');
async function przepisz(plik, nazwa, ogon = '') {
  const {klucz} = mowaU(), u = USLUGI[uslugaK(klucz)]; if (!u) throw new BladN('klucz', 'Najpierw wklej klucz w ustawieniach nagrywania.'); const f = new FormData(); f.append('file', plik, nazwa); f.append('model', u.model);
  if (u === USLUGI.groq) { f.append('language', 'pl'); f.append('temperature', '0'); f.append('response_format', 'verbose_json'); f.append('prompt', SLOWNIK.join(', ') + '. ' + ogon.slice(-180)); } else { f.append('languages[]', 'pl'); for (const s of SLOWNIK) f.append('keywords[]', s); if (ogon) f.append('prompt', ogon.slice(-400)); }
  let r, j; try { r = await fetch(u.adres + 'audio/transcriptions', {method: 'POST', headers: {authorization: 'Bearer ' + klucz}, body: f}); if (r.ok) j = await r.json(); } catch { throw new BladN('siec', 'Czekam na internet', 6); } if (!r.ok) throw odpowiedzN(r);
  return czystyTekst(j.segments?.length ? j.segments.filter(s => !(s.no_speech_prob > .6 && s.avg_logprob < -.8)).map(s => s.text).join(' ') : j.text || '');
}
/* Usuwa zdania, które takie programy dopisują w ciszy, i to samo zdanie powtórzone w kółko. Adresy wersetów zapisuje tak, jak w Biblii. */
function czystyTekst(t) {
  const Z = zdaniaN(t).filter(z => z && !ZMYSLONE.test(z)), W = []; for (const z of Z) if (!(W.length > 1 && normS(z) === normS(W.at(-1)) && normS(z) === normS(W.at(-2)))) W.push(z); const w = W.join(' ');
  if (w && normS(SLOWNIK.join(' ')).replace(/[^a-z ]/g, '').includes(normS(w).replace(/[^a-z ]/g, '').trim())) return '';
  return w.replace(/,?\s+(?:rozdzia[łl]u?)\s+(\d{1,3}),?\s+(?:i\s+)?(?:werset(?:y|u|ów)?|wiersz(?:e|a)?)\s+(?:od\s+)?(\d{1,3})(?:\s+(?:do|–|-)\s+(\d{1,3}))?/gi, (_, a, b, c) => ` ${a}:${b}${c ? '-' + c : ''}`);
}
const naAkapity = t => { const W = []; for (const z of zdaniaN(t)) { const p = W.at(-1); if (p !== undefined && (p.length < 320 || /\b(np|tzn|tj|ks|w|r|\d+)\.\s*$/i.test(p))) W[W.length - 1] += ' ' + z; else W.push(z); } return W.map(x => x.trim()).filter(Boolean); };
/* Dopisuje tekst na końcu notatki, także wtedy, gdy oglądasz już coś innego. Kursor zostaje na swoim miejscu. */
async function dopiszN(guid, tekst, gotowe) {
  const wloz = t => { if (gotowe) { const o = t.lastElementChild; if (o?.nodeName === 'P' && !o.textContent.trim()) o.remove(); t.append(...gotowe); return; } const p = t.lastElementChild, stary = p?.nodeName === 'P' && p.dataset.nagr !== undefined || p?.nodeName === 'P' && nagr?.ogon && p.textContent.trim().endsWith(nagr.ogon.slice(-40)) ? p : null; let A = naAkapity(tekst); if (stary && (stary.textContent.length < 280 || !/[.!?…]["”)]*\s*$/.test(stary.textContent))) { stary.append(' ' + A[0]); A = A.slice(1); } if (p?.nodeName === 'P' && !p.textContent.trim() && t.children.length === 1) p.remove(); for (const a of A) { const e = document.createElement('p'); e.textContent = a; t.append(e); } };
  if (akt?.guid === guid && $('#tresc')) { const e = $('#edytor'), dol = e.scrollHeight - e.scrollTop - e.clientHeight < 160; wloz($('#tresc')); czyPusta(); zmiana(); await zapisz(); if (dol) e.scrollTop = e.scrollHeight; return; }
  const n = await api('/api/notatka?guid=' + encodeURIComponent(guid)), d = document.createElement('div'); d.innerHTML = n.html ? oczysc(n.html) : naHtml(n.tresc); wloz(d); await zrob('zapisz', {guid, tytul: n.tytul, tresc: naTekst(d), html: oczysc(d.innerHTML)});
}
let idzieN = null, stanN = '';
/* Przepisuje kawałki po kolei. Przy braku internetu albo limicie czeka i próbuje dalej, niczego nie gubiąc. */
function kolejkaN() {
  return idzieN ||= (async () => {
    try {
      for (;;) {
        const [k] = await czekajaceN(); if (!k) break; if (!silnik.n.has(k.guid)) { const w = await zrob('nowa', {tytul: k.tytul || 'Nagranie', tagi: []}); for (const x of await czekajaceN()) if (x.guid === k.guid) await wBazie('readwrite', s => s.put({...x, guid: w.guid})); if (nagr?.guid === k.guid) nagr.guid = w.guid; continue; }
        try { stanN = 'Przepisuję…'; const t = await przepisz(new Blob([k.d], {type: k.typ || 'audio/wav'}), k.nazwa || 'nagranie.wav', nagr?.guid === k.guid ? nagr.ogon : ''); if (t) { await dopiszN(k.guid, t); if (nagr?.guid === k.guid) nagr.ogon = t; } await wBazie('readwrite', s => s.delete(k.id)); stanN = ''; }
        catch (e) { if (!(e instanceof BladN) || !e.czekaj) throw e; stanN = e.message; await new Promise(ok => { const t = setTimeout(ok, e.czekaj * 1000); if (e.kod === 'siec') addEventListener('online', () => { clearTimeout(t); ok(); }, {once: true}); }); }
      }
    } finally { idzieN = null; stanN = stanN === 'Przepisuję…' ? '' : stanN; }
  })();
}
let nrN = 0; const dodajKaw = (guid, tytul, d, typ, nazwa) => wBazie('readwrite', s => s.put({id: Date.now().toString().padStart(15, '0') + '-' + String(nrN++).padStart(6, '0'), guid, tytul, d, typ, nazwa}));

/* ---- nagrywanie ---- */
let nagr = null;
async function notatkaN() { if (!akt || akt.mowa || !$('#tresc')) throw Error('Otwórz najpierw notatkę.'); if (!akt.guid) { if (!$('#tytul').value.trim()) { $('#tytul').value = 'Nagranie, ' + new Date().toLocaleString('pl-PL', {day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'}); wys(); } akt.brudna = true; } await zapisz(); return {guid: akt.guid, tytul: $('#tytul').value.trim()}; }
async function nagrywaj(zKarty) {
  if (nagr) return; const Ctx = window.AudioContext || window.webkitAudioContext, ctx = new Ctx(); ctx.resume(); let str;  // dźwięk trzeba uruchomić od razu po dotknięciu
  try {
    if (zKarty) { str = await navigator.mediaDevices.getDisplayMedia({video: true, audio: {suppressLocalAudioPlayback: false}}); if (!str.getAudioTracks().length) { str.getTracks().forEach(t => t.stop()); throw Error('Ta karta nie udostępniła dźwięku. Wybierz kartę z filmem i włącz „Udostępnij też dźwięk”.'); } }
    else { if (!navigator.mediaDevices?.getUserMedia) throw Error('Ta przeglądarka nie daje dostępu do mikrofonu.'); str = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: true, channelCount: 1}}); }
    const n = await notatkaN(); await ctx.audioWorklet.addModule('mikrofon.js'); const N = nagr = {...n, ctx, str, P: [], ile: 0, spr: 0, czas: 0, moc: 0, cicho: 0, ogon: '', pierwszy: 1, u: USLUGI[uslugaK(mowaU().klucz)]};
    const zr = ctx.createMediaStreamSource(new MediaStream(str.getAudioTracks())), z = N.wez = new AudioWorkletNode(ctx, 'zbieracz'), nic = ctx.createGain(); nic.gain.value = 0; zr.connect(z).connect(nic).connect(ctx.destination);
    z.port.onmessage = e => { if (e.data === 'koniec') return N.pusto?.(); if (N.pauza) return; N.P.push(e.data); N.ile += e.data.length; N.czas += e.data.length / ctx.sampleRate; const g = glosnosc(e.data, 0, e.data.length); N.moc = Math.max(g, N.moc * .8); N.cicho = g < .002 ? N.cicho + e.data.length / ctx.sampleRate : 0; if ((N.ile - N.spr) / ctx.sampleRate > 1) { N.spr = N.ile; tnij(N); } };
    str.getAudioTracks()[0].onended = () => { if (nagr === N && !N.koniec) zKarty ? bezp(stopN)() : (N.przerwa = 1); };
  } catch (e) { str?.getTracks().forEach(t => t.stop()); ctx.close().catch(() => {}); nagr = null; if (e.name === 'NotAllowedError') throw Error(zKarty ? 'Nie wybrano karty.' : 'Notatnik nie ma zgody na mikrofon. Włącz ją w ustawieniach telefonu albo przeglądarki.'); throw e; }
  pasekN(); ekranN();
}
const ekranN = async () => { try { if (nagr && document.visibilityState === 'visible') nagr.blok = await navigator.wakeLock?.request('screen'); } catch {} };
document.addEventListener('visibilitychange', () => { if (!nagr) return; if (document.visibilityState === 'visible') { ekranN(); nagr.ctx?.resume(); } else if (nagr.ctx) tnij(nagr, true); });
/* Odcina gotowy kawałek i oddaje go do przepisania. Reszta dźwięku zostaje na następny. */
function tnij(N, wszystko) {
  const hz = N.ctx.sampleRate, a = new Float32Array(N.ile); let i = 0; for (const p of N.P) { a.set(p, i); i += p.length; } const u = N.u || USLUGI.groq, k = wszystko ? a.length : gdzieCiac(a, hz, N.pierwszy ? 10 : u.min, N.pierwszy ? 20 : u.max); if (!k) return;
  const r = a.slice(k); N.P = r.length ? [r] : []; N.ile = N.spr = r.length; const d = a.slice(0, k), G = []; for (let i = 0; i + 2048 <= d.length; i += 2048) G.push(glosnosc(d, i, i + 2048)); G.sort((x, y) => x - y); if (d.length < hz * .4 || (G[Math.floor(G.length * .95)] || 0) < .0012) return; N.pierwszy = 0;
  N.zap = (N.zap || Promise.resolve()).then(async () => { await dodajKaw(N.guid, N.tytul, await naWav(d, hz)); kolejkaN().catch(bladN); }).catch(bladN);
}
const bladN = e => { stanN = e.message; if (!nagr) dymek(e.message + ' Nagranie jest bezpieczne, dokończę je później.'); };
async function stopN() {
  const N = nagr; if (!N || N.koniec) return; N.koniec = 1; if (N.roz) { N.roz.onend = null; N.roz.stop(); await new Promise(ok => setTimeout(ok, 600)); if (N.tym) await dopiszN(N.guid, N.tym); }
  else { if (!N.pauza && N.ctx.state === 'running') await Promise.race([new Promise(ok => { N.pusto = ok; N.wez.port.postMessage(1); }), new Promise(ok => setTimeout(ok, 500))]); N.str.getTracks().forEach(t => t.stop()); tnij(N, true); N.ctx.close().catch(() => {}); await N.zap; }
  N.blok?.release().catch(() => {}); try { if (!N.roz) await kolejkaN(); dymek('Notatka jest gotowa'); } catch (e) { dymek(e.message + ' Nagranie jest bezpieczne, dokończę je później.'); } finally { nagr = null; stanN = ''; $('#nagr')?.remove(); }
}
/* Bez klucza: rozpoznawanie mowy wbudowane w przeglądarkę. Mniej dokładne i samo się wyłącza, dlatego je wznawiam. */
async function nagrywajProsto() {
  if (nagr) return; const r = new Rozpoznaj(); r.lang = 'pl-PL'; r.continuous = true; r.interimResults = true; const N = nagr = {roz: r, czas: 0, od: Date.now(), ogon: '', tym: '', moc: 0}; r.start(); try { Object.assign(N, await notatkaN()); } catch (e) { r.abort(); nagr = null; throw e; }
  r.onresult = e => { let t = ''; for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) { let x = e.results[i][0].transcript.trim(); if (x) { x = x[0].toUpperCase() + x.slice(1) + (/[.!?]$/.test(x) ? '' : '.'); N.zap = (N.zap || Promise.resolve()).then(() => dopiszN(N.guid, x)).then(() => { N.ogon = x; }).catch(bladN); } } else t += e.results[i][0].transcript; N.tym = t.trim(); };
  r.onerror = e => { if (/not-allowed|service-not-allowed/.test(e.error)) { N.koniec = 1; nagr = null; $('#nagr')?.remove(); dymek('Zwykłe nagrywanie jest tu wyłączone. Użyj dokładnego, z kluczem.'); } }; r.onend = () => { if (nagr === N && !N.koniec && !N.pauza) setTimeout(() => { try { r.start(); } catch {} }, 150); }; pasekN(); ekranN();
}
function pasekN() {
  const N = nagr; if (!N) return; let e = $('#nagr'); if (!e) { e = document.createElement('div'); e.id = 'nagr'; e.setAttribute('role', 'status'); e.innerHTML = '<i class="kr"></i><b></b><span class="poz"><i></i></span><small></small><button data-c="pauza">Pauza</button><button class="gl" data-c="stop">Zakończ</button>'; e.onclick = bezp(async v => { const c = v.target.dataset.c; if (c === 'stop') return stopN(); if (c === 'pauza') return pauzaN(); }); }
  const gdzie = $('.narz') || document.body; if (e.parentNode !== gdzie) gdzie.prepend(e); e.classList.toggle('luz', gdzie === document.body); e.classList.toggle('stoi', !!(N.pauza || N.koniec || N.przerwa));
  const s = Math.floor(N.roz ? (Date.now() - N.od) / 1000 : N.czas), stoi = N.ctx && !N.pauza && !N.koniec && (N.przerwa || N.ctx.state !== 'running'); e.querySelector('b').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); e.querySelector('.poz i').style.width = Math.min(100, Math.round(Math.sqrt(N.moc) * 180)) + '%';
  e.querySelector('small').textContent = N.koniec ? stanN || 'Kończę…' : N.pauza ? 'Pauza' : stoi ? 'Telefon przerwał nagrywanie' : N.tym ? '…' + N.tym.slice(-60) : N.cicho > 6 ? 'Nic nie słyszę. Zrób głośniej albo podejdź bliżej' : stanN || 'Słucham'; const p = e.querySelector('[data-c=pauza]'); p.textContent = N.pauza || stoi ? 'Wznów' : 'Pauza'; p.hidden = !!N.koniec; e.querySelector('[data-c=stop]').disabled = !!N.koniec; setTimeout(pasekN, 250);
}
async function pauzaN() {
  const N = nagr; if (N.roz) { N.pauza = !N.pauza; N.pauza ? N.roz.stop() : N.roz.start(); return; }
  if (N.przerwa || !N.pauza && N.ctx.state !== 'running') { await N.ctx.resume(); if (N.przerwa) { const s = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: true, channelCount: 1}}); N.str = s; N.ctx.createMediaStreamSource(s).connect(N.wez); s.getAudioTracks()[0].onended = () => { if (nagr === N && !N.koniec) N.przerwa = 1; }; N.przerwa = 0; } return; }
  N.pauza = !N.pauza;
}
/* Film albo nagranie z pliku. Mały plik idzie w całości, duży jest dzielony na kawałki. */
async function plikNagr(p) {
  const n = await notatkaN(); $('#okno').close(); dymek('Przepisuję nagranie…'); if (p.size < 24e6 && /\.(flac|mp3|mp4|mpeg|mpga|m4a|ogg|wav|webm)$/i.test(p.name)) await dodajKaw(n.guid, n.tytul, await p.arrayBuffer(), p.type, p.name);
  else { const c = new OfflineAudioContext(1, 1, 16000); let b; try { b = await c.decodeAudioData(await p.arrayBuffer()); } catch { throw Error('Nie umiem odczytać tego pliku. Wybierz krótszy albo zapisz go jako MP3 lub M4A.'); } const a = b.getChannelData(0), krok = 600; let i = 0; while (i < a.length) { const f = a.subarray(i, i + (krok + 5) * 16000), k = f.length < krok * 16000 ? f.length : gdzieCiac(f, 16000, krok - 60, krok) || f.length; await dodajKaw(n.guid, n.tytul, await naWav(f.slice(0, k), 16000)); i += k; } }
  await kolejkaN(); dymek('Notatka jest gotowa');
}
/* ---- gotowy tekst filmów z jw.org: oficjalne napisy, bez nagrywania i bez klucza ---- */
const JWAPI = 'https://b.jw-cdn.org/', wezJW = async (u, o) => { let r; try { r = await fetch(u, o); } catch { throw Error('Brak internetu. Spróbuj za chwilę.'); } if (r.status === 404) return null; if (!r.ok) throw Error('Strona jw.org nie odpowiada (' + r.status + ').'); return r; };
/* Z linku robi oznaczenia filmu, które rozumie jw.org. Sam tytuł zwraca pustą listę. */
function kluczeF(t) { try { t = decodeURIComponent(t); } catch {} const m = t.match(/((?:pub|docid)-[\w-]+?_VIDEO)/); if (m) return [m[1]]; const d = t.match(/docid=(\d{6,})/) || t.match(/\/d\/r\d+\/lp-\w+\/(\d{6,})/); return d ? [`docid-${d[1]}_1_VIDEO`] : []; }
async function filmF(k) {
  const r = await wezJW(JWAPI + 'apis/mediator/v1/media-items/P/' + encodeURIComponent(k) + '?clientType=www'), m = r && (await r.json()).media?.[0]; if (!m) return null;
  return {k: m.languageAgnosticNaturalKey || k, tytul: m.title, czas: m.durationFormattedHHMM || '', napisy: (m.files || []).map(f => f.subtitles?.url).find(u => /^https:\/\/[\w-]+\.jw-cdn\.org\//.test(u || ''))};
}
async function szukajF(q) {
  const k = kluczeF(q); if (k.length) { const f = await filmF(k[0]); return f ? [f] : []; } if (/^https?:/i.test(q)) throw Error('Z tego linku nie umiem wziąć tekstu. Wpisz tytuł filmu z jw.org albo nagraj film.');
  const t = await (await wezJW(JWAPI + 'tokens/jworg.jwt')).text(), r = await wezJW(JWAPI + 'apis/search/results/P/videos?q=' + encodeURIComponent(q), {headers: {authorization: 'Bearer ' + t.trim()}});
  return r ? ((await r.json()).results || []).filter(x => x.lank?.endsWith('_VIDEO')).slice(0, 12).map(x => ({k: x.lank, tytul: naTekstF(x.title), czas: x.duration || ''})) : [];
}
const naTekstF = h => new DOMParser().parseFromString(h || '', 'text/html').body.textContent;
/* Napisy na zwykły tekst: bez czasu i znaczników, bez linijek powtórzonych na styku dwóch napisów. */
function zNapisow(v) { const W = []; for (const b of v.replace(/^\uFEFF/, '').replace(/\r/g, '').split(/\n{2,}/)) { const l = b.split('\n'), i = l.findIndex(x => x.includes('-->')); if (i < 0) continue; const t = naTekstF(l.slice(i + 1).join('\n').replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim(); if (t && t !== W.at(-1)) W.push(t); } return W.join(' '); }
async function wstawFilm(k) {
  const f = await filmF(k); if (!f) throw Error('Nie znajduję tego filmu po polsku.'); if (!f.napisy) throw Error('Ten film nie ma polskich napisów. Możesz go nagrać.'); const r = await wezJW(f.napisy), A = r ? naAkapity(zNapisow(await r.text())) : []; if (!A.length) throw Error('Napisy tego filmu są puste.');
  if (akt && !akt.mowa && $('#tresc') && !$('#tytul').value.trim()) { $('#tytul').value = f.tytul; wys(); } const n = await notatkaN(), h = document.createElement('p'), a = document.createElement('a'); a.href = 'https://www.jw.org/finder?srcid=share&wtlocale=P&lank=' + encodeURIComponent(f.k); a.textContent = 'Film: ' + f.tytul; h.append(a);
  await dopiszN(n.guid, '', [h, ...A.map(x => { const p = document.createElement('p'); p.textContent = x; return p; })]); $('#okno').close(); dymek('Tekst filmu jest w notatce');
}
async function pokazF(q) {
  const d = $('#ng-w'); if (!q || !d) return; const nr = pokazF.nr = (pokazF.nr || 0) + 1; d.textContent = 'Szukam…'; try { const L = await szukajF(q); if (nr !== pokazF.nr || !d.isConnected) return; if (kluczeF(q).length && L.length) { d.textContent = 'Pobieram tekst…'; return await wstawFilm(L[0].k); } d.innerHTML = L.map(f => `<button class="filmF" data-film="${esc(f.k)}"><span>${esc(f.tytul)}</span><small>${esc(f.czas)}</small></button>`).join('') || 'Nic nie znalazłem. Wpisz inne słowa z tytułu.'; } catch (e) { if (nr === pokazF.nr) d.textContent = e.message; }
}
async function nagrajOkno(ustaw) {
  if (nagr) return; const {klucz} = mowaU(), u = USLUGI[uslugaK(klucz)], karta = !!navigator.mediaDevices?.getDisplayMedia && /Chrome\//.test(navigator.userAgent) && !waski.matches;
  if (!ustaw) okno(`<h2>Tekst z filmu</h2><p>Film z jw.org: wklej link albo wpisz tytuł. Do notatki trafi cały tekst tego, co mówią.</p><input id="ng-q" type="search" autocomplete="off" enterkeyhint="search" placeholder="Link albo tytuł" aria-label="Link albo tytuł filmu"><button class="gl szer" data-c="film">Znajdź</button><div id="ng-w" role="status"></div><h3>Coś innego niż film z jw.org</h3>${!u ? '<p>Program może słuchać i pisać za Ciebie.</p><button class="zw szer" data-c="ust">Włącz nagrywanie</button>' : `<p>Puść to na innym urządzeniu i nagrywaj. Zapisuję tylko słowa.</p><button class="zw szer nagB" data-c="mik"><i class="kr"></i>Nagrywaj</button>${karta ? '<button class="zw szer" data-c="karta">Film w innej karcie przeglądarki</button><p class="male">Najdokładniej: dźwięk idzie prosto z karty, bez mikrofonu.</p>' : ''}<label class="link plikM">Przepisz film albo nagranie z pliku<input type="file" id="ng-f" accept="audio/*,video/*"></label><p class="male">Połóż telefon blisko głośnika i nie wychodź z Notatnika. </p><button class="link" data-c="ust">Ustawienia</button>`}`, null, null, klikNagr);
  else okno(`<h2>${u ? 'Ustawienia nagrywania' : 'Włącz dokładne nagrywanie'}</h2>${u ? `<p>Przepisuje ${u.nazwa}. Klucz jest zapisany na tym urządzeniu (…${esc(klucz.slice(-4))}).</p><button class="zw" data-c="usun">Usuń klucz</button>` : `<p>Mowę na tekst zamienia usługa Groq. Jest darmowa w dziennym limicie, a wystarczy zrobić to raz na każdym urządzeniu.</p><ol><li>Wejdź na <a href="${USLUGI.groq.strona}" target="_blank" rel="noopener noreferrer">console.groq.com</a> i załóż konto.</li><li>Wybierz „Create API Key” i skopiuj klucz.</li><li>Wklej go tutaj.</li></ol><input id="ng-k" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="gsk_…" aria-label="Klucz Groq"><button class="gl szer" data-c="klucz">Sprawdź i zapisz</button><p class="male">Pasuje też klucz OpenAI (płatny). Klucz zostaje tylko tutaj, nie ma go w kopiach.</p>${Rozpoznaj ? '<button class="link" data-c="prosto">Nagraj bez klucza, mniej dokładnie</button>' : ''}`}<p class="male">Dźwięk jest wysyłany do przepisania na serwery w USA. Nie nagrywaj rozmów poufnych ani osób, które o tym nie wiedzą.</p>`, null, null, klikNagr);
  if ($('#ng-f')) $('#ng-f').onchange = bezp(e => e.target.files[0] && plikNagr(e.target.files[0]));
  const q = $('#ng-q'); if (q) { q.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); q.blur(); pokazF(q.value.trim()); } }; q.onpaste = () => setTimeout(() => kluczeF(q.value).length && pokazF(q.value.trim())); }
}
const klikNagr = bezp(async e => {
  const b = e.target.closest('button'), c = b?.dataset.c; if (b?.dataset.film) { const s = b.querySelector('small'), t = s.textContent; if (b.disabled) return; b.disabled = true; s.textContent = 'Pobieram…'; try { await wstawFilm(b.dataset.film); } finally { b.disabled = false; s.textContent = t; } return; } if (c === 'film') return pokazF($('#ng-q').value.trim()); if (!c) return; if (c === 'ust') return nagrajOkno(1); if (c === 'usun') { localStorage.removeItem('notatnik-mowa'); return nagrajOkno(1); }
  if (c === 'mik' || c === 'karta' || c === 'prosto') { const p = c === 'prosto' ? nagrywajProsto() : nagrywaj(c === 'karta'); $('#okno').close(); return p; }
  if (c === 'klucz') { const k = $('#ng-k').value.trim(), u = USLUGI[uslugaK(k)]; if (!u) throw Error('To nie wygląda na klucz Groq. Powinien zaczynać się od gsk_'); b.disabled = true; b.textContent = 'Sprawdzam…'; try { let r; try { r = await fetch(u.adres + 'models', {headers: {authorization: 'Bearer ' + k}}); } catch { throw Error('Brak internetu. Spróbuj za chwilę.'); } if (!r.ok) throw Error(r.status === 401 || r.status === 403 ? 'Ten klucz nie działa. Skopiuj go jeszcze raz w całości.' : 'Nie udało się sprawdzić klucza (' + r.status + ').'); } finally { b.disabled = false; b.textContent = 'Sprawdź i zapisz'; } localStorage.setItem('notatnik-mowa', JSON.stringify({klucz: k})); await nagrajOkno(); kolejkaN().catch(() => {}); }
});
/* Po ponownym otwarciu dokańcza to, czego nie zdążył przepisać. */
const dokonczN = async () => { if (nagr || !uslugaK(mowaU().klucz) || !stan.gotowe) return; const L = await czekajaceN(); if (L.length) { dymek('Dokańczam przepisywanie nagrania…'); await kolejkaN(); dymek('Nagranie jest już w notatce'); } };
setTimeout(() => dokonczN().catch(bladN), 5000);
