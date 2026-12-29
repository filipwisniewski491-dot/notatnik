/* Nauka dopasowania myśli do tematów. Działa w tle, na urządzeniu, z myśli, które już leżą na stronach tematów. Nic nie jest nigdzie wysyłane.
   Każda myśl to lista cech (słowa i wersety) z wagami, a wynikiem jest waga każdej cechy dla każdego tematu. */
onmessage = e => {
  const {gdzie, cechy, wagi, tem, D, C, epoki, tempo} = e.data, n = tem.length, W = new Float32Array(D * C), b = new Float32Array(C), z = new Float32Array(C), kol = new Uint32Array(n);
  for (let i = 0; i < n; i++) { kol[i] = i; b[tem[i]]++; } let sr = 0; for (let c = 0; c < C; c++) { b[c] = Math.log(b[c] + 5); sr += b[c] / C; } for (let c = 0; c < C; c++) b[c] = (b[c] - sr) / 2;
  let r = 7, lr = tempo; const los = () => (r = r * 48271 % 2147483647) / 2147483647;
  for (let ep = 0; ep < epoki; ep++) {
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(los() * (i + 1)), x = kol[i]; kol[i] = kol[j]; kol[j] = x; }
    for (let q = 0; q < n; q++) {
      const i = kol[q], a = gdzie[i], k = gdzie[i + 1]; z.set(b); for (let j = a; j < k; j++) { const o = cechy[j] * C, w = wagi[j]; for (let c = 0; c < C; c++) z[c] += w * W[o + c]; }
      let m = -1e9, s = 0; for (let c = 0; c < C; c++) if (z[c] > m) m = z[c]; for (let c = 0; c < C; c++) s += z[c] = Math.exp(z[c] - m); const g = -lr / s; for (let c = 0; c < C; c++) z[c] *= g; z[tem[i]] += lr;
      for (let j = a; j < k; j++) { const o = cechy[j] * C, w = wagi[j]; for (let c = 0; c < C; c++) W[o + c] += w * z[c]; }
    }
    for (let i = 0; i < W.length; i++) W[i] *= .985; lr *= .8;
  }
  postMessage({W, b}, [W.buffer, b.buffer]);
};
