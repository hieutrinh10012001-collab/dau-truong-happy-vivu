// Procedural Web Audio API sound effects & chill puzzle BGM engine for Đấu Trường Happy Vivu
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.55;
    this.musicEnabled = true;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.bgmGain = null;
    this.userUnlocked = false;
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
    if (this.ctx && !this.bgmGain) {
      this.bgmGain = this.ctx.createGain();
      this.bgmGain.connect(this.ctx.destination);
      this.updateBgmGain();
    }
    return this.ctx;
  }

  unlockFromGesture() {
    this.userUnlocked = true;
    const ctx = this.ensureContext();
    if (ctx && this.musicEnabled && !this.muted && !this.bgmTimer) {
      this.startBgmLoop();
    }
  }

  updateBgmGain() {
    if (!this.bgmGain || !this.ctx) return;
    const target = this.muted || !this.musicEnabled ? 0.0001 : Math.max(0.001, this.volume * 0.22);
    this.bgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  setMuted(muted) {
    this.muted = muted;
    this.updateBgmGain();
    if (!muted && this.musicEnabled && this.userUnlocked && !this.bgmTimer) {
      this.startBgmLoop();
    }
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    this.updateBgmGain();
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = enabled;
    this.updateBgmGain();
    if (enabled) {
      this.userUnlocked = true;
      this.ensureContext();
      if (!this.bgmTimer) this.startBgmLoop();
    } else {
      this.stopBgmLoop();
    }
  }

  // Soft, catchy marimba + warm pad puzzle soundtrack (C major / A minor pentatonic loop, 108 BPM)
  startBgmLoop() {
    if (this.bgmTimer) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // 16-step melody (frequencies in Hz, null = rest)
    const melody = [
      523.25, null, 659.25, 783.99,
      659.25, null, 587.33, 523.25,
      440.00, null, 523.25, 659.25,
      587.33, null, 493.88, null,
      523.25, null, 659.25, 880.00,
      783.99, null, 659.25, 587.33,
      523.25, 587.33, 659.25, null,
      523.25, null, null, null,
    ];

    // Warm root bass every 4 steps (C3 -> G2 -> A2 -> F2 -> C3 -> G2 -> F2 -> G2)
    const bassLine = [130.81, 98.0, 110.0, 87.31, 130.81, 98.0, 87.31, 98.0];
    // Gentle chord pads every 8 steps
    const pads = [
      [261.63, 329.63, 392.0], // Cmaj
      [220.0, 261.63, 329.63], // Am
      [174.61, 220.0, 261.63], // Fmaj
      [196.0, 246.94, 293.66], // Gmaj
    ];

    const stepMs = 265; // ~113 BPM 8th-note puzzle groove

    const playStep = () => {
      if (!this.musicEnabled || this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this.bgmStep % melody.length;

      // 1. Marimba/Kalimba pluck melody
      const noteFreq = melody[idx];
      if (noteFreq) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(noteFreq, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.38, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        osc.connect(g);
        g.connect(this.bgmGain);
        osc.start(now);
        osc.stop(now + 0.36);

        // Soft bell overtone
        const ov = this.ctx.createOscillator();
        const og = this.ctx.createGain();
        ov.type = 'triangle';
        ov.frequency.setValueAtTime(noteFreq * 2, now);
        og.gain.setValueAtTime(0.001, now);
        og.gain.linearRampToValueAtTime(0.09, now + 0.01);
        og.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        ov.connect(og);
        og.connect(this.bgmGain);
        ov.start(now);
        ov.stop(now + 0.18);
      }

      // 2. Soft warm bass pulse every 4 steps
      if (idx % 4 === 0) {
        const bFreq = bassLine[Math.floor(idx / 4) % bassLine.length];
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = 'triangle';
        bOsc.frequency.setValueAtTime(bFreq, now);
        bGain.gain.setValueAtTime(0.001, now);
        bGain.gain.linearRampToValueAtTime(0.32, now + 0.03);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
        bOsc.connect(bGain);
        bGain.connect(this.bgmGain);
        bOsc.start(now);
        bOsc.stop(now + 0.88);
      }

      // 3. Ethereal synth pad chord every 8 steps
      if (idx % 8 === 0) {
        const chord = pads[Math.floor(idx / 8) % pads.length];
        chord.forEach((f) => {
          const pOsc = this.ctx.createOscillator();
          const pGain = this.ctx.createGain();
          pOsc.type = 'sine';
          pOsc.frequency.setValueAtTime(f, now);
          pGain.gain.setValueAtTime(0.001, now);
          pGain.gain.linearRampToValueAtTime(0.08, now + 0.35);
          pGain.gain.exponentialRampToValueAtTime(0.001, now + 2.05);
          pOsc.connect(pGain);
          pGain.connect(this.bgmGain);
          pOsc.start(now);
          pOsc.stop(now + 2.1);
        });
      }

      // 4. Subtle puzzle tick on off-beats
      if (idx % 2 === 1) {
        const tickOsc = this.ctx.createOscillator();
        const tickG = this.ctx.createGain();
        tickOsc.type = 'triangle';
        tickOsc.frequency.setValueAtTime(1450, now);
        tickOsc.frequency.exponentialRampToValueAtTime(620, now + 0.03);
        tickG.gain.setValueAtTime(0.001, now);
        tickG.gain.linearRampToValueAtTime(0.055, now + 0.005);
        tickG.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        tickOsc.connect(tickG);
        tickG.connect(this.bgmGain);
        tickOsc.start(now);
        tickOsc.stop(now + 0.05);
      }

      this.bgmStep = (this.bgmStep + 1) % melody.length;
    };

    playStep();
    this.bgmTimer = setInterval(playStep, stepMs);
  }

  stopBgmLoop() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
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

  countdownTick(num) {
    const freq = num === 1 ? 660 : num === 2 ? 560 : 480;
    this.tone(freq, 0.14, 'triangle', 0.34, 0, freq * 0.92);
  }

  countdownGo() {
    this.tone(523.25, 0.12, 'triangle', 0.32, 0);
    this.tone(783.99, 0.14, 'triangle', 0.34, 0.06);
    this.tone(1046.5, 0.26, 'sine', 0.36, 0.12);
  }

  fireworkPop() {
    this.tone(240 + Math.random() * 140, 0.08, 'triangle', 0.14, 0, 90);
    this.tone(820 + Math.random() * 380, 0.14, 'sine', 0.11, 0.03, 1480);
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
