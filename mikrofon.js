/* Zbiera dźwięk z mikrofonu bez żadnych przerw i oddaje go programowi w małych porcjach. */
registerProcessor('zbieracz', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(2048); this.i = 0; this.port.onmessage = () => { this.port.postMessage(this.b.slice(0, this.i)); this.i = 0; this.port.postMessage('koniec'); }; }
  process([we]) { const n = we.length; if (n) for (let k = 0; k < we[0].length; k++) { let s = 0; for (let c = 0; c < n; c++) s += we[c][k]; this.b[this.i++] = s / n; if (this.i === 2048) { this.port.postMessage(this.b.slice()); this.i = 0; } } return true; }
});
