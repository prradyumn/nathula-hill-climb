// Tiny synthesised sound set (no audio files to download): engine, skid,
// weather ambience and UI cues. Generated sounds from Ludo can replace these.
export class Sound {
  constructor() { this.ctx = null; this.on = true; }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.55; this.master.connect(c.destination);
    // Engine: two detuned saws through a low-pass filter.
    this.eGain = c.createGain(); this.eGain.gain.value = 0; this.eFilt = c.createBiquadFilter(); this.eFilt.type = 'lowpass'; this.eFilt.frequency.value = 500;
    this.o1 = c.createOscillator(); this.o1.type = 'sawtooth'; this.o2 = c.createOscillator(); this.o2.type = 'square'; this.o2.detune.value = -1200;
    const g2 = c.createGain(); g2.gain.value = 0.35;
    this.o1.connect(this.eFilt); this.o2.connect(g2).connect(this.eFilt); this.eFilt.connect(this.eGain).connect(this.master);
    this.o1.start(); this.o2.start();
    // Noise source shared by skid and weather.
    const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const mk = (type, f, q) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(this.master); s.start(); return { g, fl }; };
    this.skid = mk('bandpass', 1100, 1.4); this.amb = mk('lowpass', 900, 0.5);
  }
  engine(throttle, wheelSpeed, slipping, surf, slipSpeed = 0) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    const f = 42 + Math.min(70, Math.abs(wheelSpeed) * 2.2) + throttle * 18;
    this.o1.frequency.setTargetAtTime(f, t, 0.08); this.o2.frequency.setTargetAtTime(f, t, 0.08);
    this.eFilt.frequency.setTargetAtTime(380 + throttle * 900, t, 0.1);
    this.eGain.gain.setTargetAtTime(this.on ? 0.05 + throttle * 0.09 : 0, t, 0.1);
    const sk = slipping ? (surf === 'snow' || surf === 'ice' ? 0.07 : 0.16) : 0;
    this.skid.fl.frequency.setTargetAtTime((surf === 'gravel' ? 2400 : surf === 'mud' ? 500 : 1100) * (0.8 + Math.min(1.2, slipSpeed / 8)), t, 0.1); // squeal rises as the tyre slides faster
    this.skid.g.gain.setTargetAtTime(this.on ? sk : 0, t, 0.05);
  }
  ambience(kind) { if (!this.ctx) return; const t = this.ctx.currentTime; const v = { rain: 0.12, snow: 0.05, dust: 0.04, clear: 0.02 }[kind] || 0.02; this.amb.fl.frequency.setTargetAtTime(kind === 'rain' ? 2600 : 600, t, 0.2); this.amb.g.gain.setTargetAtTime(this.on ? v : 0, t, 0.5); }
  stopLoops() { if (!this.ctx) return; const t = this.ctx.currentTime; for (const g of [this.eGain.gain, this.skid.g.gain, this.amb.g.gain]) g.setTargetAtTime(0, t, 0.1); }
  blip(freq = 660, dur = 0.08, type = 'sine', vol = 0.18, when = 0) {
    if (!this.ctx || !this.on) return; const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  tap() { this.blip(880, 0.06, 'triangle', 0.12); }
  right() { this.blip(660, 0.12, 'triangle', 0.18); this.blip(990, 0.18, 'triangle', 0.18, 0.1); }
  wrong() { this.blip(220, 0.25, 'sawtooth', 0.08); }
  pickup() { [784, 988, 1318].forEach((f, i) => this.blip(f, 0.12, 'triangle', 0.14, i * 0.07)); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.blip(f, 0.3, 'triangle', 0.16, i * 0.12)); }
  thud() { this.blip(90, 0.18, 'sine', 0.25); }
}
