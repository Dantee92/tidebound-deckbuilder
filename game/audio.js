// Tidebound sound: tiny WebAudio synth, no audio files. Sounds are short
// oscillator envelopes (a pluck for cards, a thud for hits, a chime for gold)
// over a very quiet deep-water hum. Nothing plays before the first user
// gesture, which is also what browsers require.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Create/resume the context. Call from any click or key press.
  wake() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.startHum();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  startHum() {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 58;
    gain.gain.value = 0.012;
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.09;
    lfoGain.gain.value = 0.006;
    lfo.connect(lfoGain).connect(gain.gain);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    lfo.start();
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
  }

  card() { this.tone(520, 0.09, "triangle", 0.06, 760); this.noise(0.05, 0.02, 4000); }
  hit() { this.noise(0.12, 0.16, 900); this.tone(150, 0.12, "sine", 0.14, 60); }
  bigHit() { this.noise(0.22, 0.22, 700); this.tone(110, 0.25, "sine", 0.2, 40); }
  block() { this.tone(300, 0.1, "square", 0.045, 240); }
  hurt() { this.tone(220, 0.16, "sawtooth", 0.07, 110); }
  coin() { this.tone(1180, 0.08, "sine", 0.07); setTimeout(() => this.tone(1560, 0.12, "sine", 0.07), 60); }
  heal() { this.tone(440, 0.18, "sine", 0.06, 660); }
  poison() { this.tone(320, 0.14, "sine", 0.05, 180); }
  death() { this.tone(400, 0.4, "triangle", 0.09, 60); this.noise(0.3, 0.08, 600); }
  victory() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.28, "triangle", 0.09), i * 130)); }
  defeat() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.34, "triangle", 0.09), i * 170)); }
  click() { this.tone(700, 0.05, "triangle", 0.04); }
  turn() { this.tone(392, 0.1, "sine", 0.05, 523); }
}
