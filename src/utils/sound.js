// Procedural Web Audio API sound effects engine for Đấu Trường Happy Vivu
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.55;
  }

  ensureContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = muted;
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  tone(freq, duration = 0.12, type = 'sine', gainMult = 0.3, delay = 0, slideTo = null) {
    if (this.muted || this.volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    const peak = Math.max(0.001, this.volume * gainMult);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this.tone(540, 0.06, 'triangle', 0.22, 0, 720);
  }

  snap() {
    this.tone(420, 0.09, 'sine', 0.32, 0, 840);
    this.tone(880, 0.11, 'triangle', 0.2, 0.05);
  }

  error() {
    this.tone(210, 0.16, 'sawtooth', 0.2, 0, 145);
  }

  pour() {
    this.tone(360, 0.11, 'sine', 0.24, 0, 560);
    this.tone(520, 0.12, 'sine', 0.22, 0.08, 760);
  }

  tubeComplete() {
    this.tone(523.25, 0.12, 'triangle', 0.28, 0);
    this.tone(659.25, 0.12, 'triangle', 0.28, 0.08);
    this.tone(783.99, 0.18, 'triangle', 0.3, 0.16);
    this.tone(1046.5, 0.24, 'sine', 0.28, 0.24);
  }

  tetrisMove() {
    this.tone(320, 0.04, 'square', 0.1);
  }

  tetrisRotate() {
    this.tone(480, 0.06, 'triangle', 0.16, 0, 620);
  }

  tetrisDrop() {
    this.tone(180, 0.09, 'triangle', 0.28, 0, 85);
  }

  lineClear(lines = 1) {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const count = Math.min(4, Math.max(1, lines));
    for (let i = 0; i < count; i++) {
      this.tone(notes[i], 0.16, 'triangle', 0.3, i * 0.055);
    }
  }

  slide() {
    this.tone(290, 0.07, 'sine', 0.2, 0, 390);
  }

  flip() {
    this.tone(460, 0.06, 'sine', 0.2, 0, 640);
  }

  match() {
    this.tone(587.33, 0.12, 'sine', 0.28, 0);
    this.tone(880, 0.18, 'triangle', 0.28, 0.08);
  }

  roundWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.tone(n, 0.22, 'triangle', 0.32, idx * 0.09);
    });
  }

  victoryFanfare() {
    const seq = [
      [523.25, 0],
      [659.25, 0.1],
      [783.99, 0.2],
      [1046.5, 0.32],
      [783.99, 0.48],
      [1046.5, 0.6],
      [1318.5, 0.74],
    ];
    seq.forEach(([f, d]) => this.tone(f, 0.28, 'triangle', 0.34, d));
  }
}

export const sound = new SoundEngine();
