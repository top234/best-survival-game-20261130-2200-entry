// Synthesised WebAudio: SFX + a small day/night music sequencer. No audio files.
export class AudioSys {
  constructor() {
    this.ctx = null; this.muted = false; this.musicOn = false;
    this.step = 0; this.nextNote = 0; this.timer = null;
    // Day: warm major-ish; night: tenser minor. [bass midi, melody midi, len beats]
    this.daySeq = [[45, 69, 1], [45, 72, 1], [48, 74, 1], [43, 71, 1], [50, 76, 1], [48, 74, 1], [45, 72, 1], [43, 67, 1]];
    this.nightSeq = [[41, 64, 1], [41, 63, 1], [44, 66, 1], [40, 61, 1], [41, 64, 1], [46, 68, 1], [44, 63, 1], [40, 60, 2]];
  }
  ensure() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  midi(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  noise(dur, vol, freq = 1200) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(this.ctx.destination); src.start(t0);
  }
  sfx(name) {
    if (!this.ctx) return;
    switch (name) {
      case 'chop': this.noise(0.09, 0.25, 900); this.tone(180, 0.08, 'square', 0.12, 0, 90); break;
      case 'pickup': this.tone(660, 0.09, 'sine', 0.18); this.tone(990, 0.12, 'sine', 0.15, 0.07); break;
      case 'eat': this.tone(300, 0.1, 'triangle', 0.2, 0, 180); this.tone(420, 0.1, 'triangle', 0.15, 0.09); break;
      case 'build': this.tone(220, 0.12, 'square', 0.14); this.tone(330, 0.12, 'square', 0.14, 0.1); this.tone(440, 0.18, 'square', 0.14, 0.2); break;
      case 'hurt': this.tone(140, 0.25, 'sawtooth', 0.22, 0, 70); break;
      case 'growl': this.tone(70, 0.5, 'sawtooth', 0.16, 0, 45); this.tone(55, 0.5, 'sawtooth', 0.12, 0.08, 38); break;
      case 'fire': this.noise(0.3, 0.06, 500); break;
      case 'wolfdie': this.tone(300, 0.3, 'sawtooth', 0.16, 0, 600); break;
      case 'win': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.2, i * 0.16)); break;
      case 'lose': [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.18, i * 0.2)); break;
      case 'click': this.tone(800, 0.05, 'sine', 0.12); break;
    }
  }
  startMusic() {
    this.ensure(); if (!this.ctx || this.musicOn) return;
    this.musicOn = true; this.step = 0;
    this.timer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const seq = this._night ? this.nightSeq : this.daySeq;
      const [bass, mel] = seq[this.step % seq.length];
      this.tone(this.midi(bass), 0.5, 'triangle', 0.07);
      this.tone(this.midi(mel), 0.42, 'sine', 0.05);
      this.step++;
    }, 480);
  }
  setNight(n) { this._night = n; }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
