// Passes microphone sound to the page in pieces of about 40 ms.
registerProcessor("typepapers-microphone", class extends AudioWorkletProcessor {
  constructor() {
    super();
    this.piece = new Float32Array(2048);
    this.used = 0;
  }
  process([input]) {
    const sound = input[0];
    if (sound) {
      this.piece.set(sound, this.used);
      this.used += sound.length;
      if (this.used >= this.piece.length) {
        this.port.postMessage(this.piece, [this.piece.buffer]);
        this.piece = new Float32Array(2048);
        this.used = 0;
      }
    }
    return true;
  }
});
