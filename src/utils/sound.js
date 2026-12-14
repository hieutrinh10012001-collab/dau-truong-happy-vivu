// Procedural Web Audio API SFX & Dynamic Multi-Track Music Engine for Đấu Trường Happy Vivu
const TRACKS = {
  menu: {
    label: 'Menu',
    stepMs: 280,
    wave: 'sine',
    melody: [
      392.0, null, 493.88, 587.33, 659.25, null, 587.33, 493.88,
      440.0, null, 523.25, 659.25, 587.33, null, null, null,
      392.0, null, 523.25, 659.25, 783.99, null, 659.25, 587.33,
      523.25, null, 493.88, 440.0, 392.0, null, null, null,
    ],
    bass: [130.81, 146.83, 164.81, 196.0, 130.81, 110.0, 174.61, 196.0],
    pads: [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ],
  },
  round1: {
    label: 'Lật Thẻ 4×4',
    stepMs: 255,
    wave: 'sine',
    melody: [
      523.25, null, 659.25, 783.99, 659.25, null, 587.33, 523.25,
      440.0, null, 523.25, 659.25, 587.33, null, 493.88, null,
      523.25, null, 659.25, 880.0, 783.99, null, 659.25, 587.33,
      523.25, 587.33, 659.25, null, 523.25, null, null, null,
    ],
    bass: [130.81, 98.0, 110.0, 87.31, 130.81, 98.0, 87.31, 98.0],
    pads: [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ],
  },
  round2: {
    label: 'Bi Màu 98',
    stepMs: 230,
    wave: 'triangle',
    melody: [
      440.0, 523.25, 659.25, null, 587.33, 523.25, 440.0, null,
      392.0, 493.88, 587.33, null, 659.25, 587.33, 493.88, null,
      523.25, 659.25, 783.99, null, 659.25, 587.33, 523.25, null,
      493.88, 587.33, 659.25, 783.99, 880.0, null, null, null,
    ],
    bass: [110.0, 110.0, 98.0, 98.0, 130.81, 130.81, 98.0, 123.47],
    pads: [
      [220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66],
      [261.63, 329.63, 392.0],
      [246.94, 293.66, 392.0],
    ],
  },
  round3: {
    label: 'Tetris Sprint',
    stepMs: 215,
    wave: 'triangle',
    melody: [
      587.33, null, 739.99, 880.0, 739.99, 659.25, 587.33, null,
      493.88, null, 587.33, 739.99, 659.25, null, 554.37, null,
      587.33, 659.25, 739.99, 880.0, 987.77, null, 880.0, 739.99,
      659.25, 739.99, 880.0, null, 587.33, null, null, null,
    ],
    bass: [146.83, 110.0, 123.47, 110.0, 146.83, 123.47, 110.0, 146.83],
    pads: [
      [293.66, 369.99, 440.0],
      [246.94, 293.66, 369.99],
      [196.0, 246.94, 293.66],
      [220.0, 277.18, 329.63],
    ],
  },
  round4: {
    label: 'Nối Hình',
    stepMs: 205,
    wave: 'sine',
    melody: [
      659.25, 783.99, 880.0, null, 783.99, 659.25, 523.25, 587.33,
      659.25, null, 523.25, 587.33, 659.25, 783.99, null, null,
      880.0, 783.99, 659.25, 783.99, 1046.5, null, 880.0, 783.99,
      659.25, 587.33, 523.25, 587.33, 523.25, null, null, null,
    ],
    bass: [130.81, 164.81, 174.61, 196.0, 174.61, 164.81, 146.83, 196.0],
    pads: [
      [261.63, 329.63, 392.0],
      [349.23, 440.0, 523.25],
      [220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66],
    ],
  },
  round5: {
    label: 'Đào Vàng',
    stepMs: 195,
    wave: 'triangle',
    // Cheerful bouncy Gold Miner adventure pluck groove!
    melody: [
      392.0, 493.88, 587.33, 493.88, 659.25, null, 587.33, null,
      523.25, 493.88, 440.0, 493.88, 392.0, null, 293.66, null,
      392.0, 493.88, 587.33, 659.25, 783.99, null, 659.25, 587.33,
      523.25, 587.33, 493.88, 440.0, 392.0, null, null, null,
    ],
    bass: [98.0, 146.83, 130.81, 146.83, 98.0, 146.83, 130.81, 98.0],
    pads: [
      [196.0, 246.94, 293.66],
      [261.63, 329.63, 392.0],
      [196.0, 246.94, 293.66],
      [146.83, 220.0, 293.66],
    ],
  },
  round6: {
    label: 'Ghép Tranh',
    stepMs: 245,
    wave: 'sine',
    // Epic inspiring final round progression
    melody: [
      440.0, null, 523.25, 659.25, 783.99, null, 659.25, 523.25,
      587.33, null, 659.25, 783.99, 880.0, null, 783.99, null,
      1046.5, null, 880.0, 783.99, 659.25, null, 587.33, 523.25,
      587.33, 659.25, 783.99, null, 880.0, null, null, null,
    ],
    bass: [110.0, 130.81, 146.83, 164.81, 174.61, 196.0, 146.83, 164.81],
    pads: [
      [220.0, 261.63, 329.63],
      [293.66, 349.23, 440.0],
      [261.63, 329.63, 392.0],
      [196.0, 246.94, 293.66],
    ],
  },
  victory: {
    label: 'Vinh Quang',
    stepMs: 225,
    wave: 'triangle',
    melody: [
      523.25, 659.25, 783.99, null, 1046.5, null, 783.99, 880.0,
      1046.5, null, 1174.66, 1318.5, 1046.5, null, null, null,
      880.0, 1046.5, 1174.66, null, 1046.5, 880.0, 783.99, 659.25,
      783.99, 880.0, 1046.5, null, 1046.5, null, null, null,
    ],
    bass: [130.81, 196.0, 174.61, 196.0, 130.81, 146.83, 196.0, 130.81],
    pads: [
      [261.63, 329.63, 392.0],
      [349.23, 440.0, 523.25],
      [392.0, 493.88, 587.33],
      [261.63, 329.63, 523.25],
    ],
  },
};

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
    this.currentTrack = 'menu';
  }

  getTrackLabel(trackKey = this.currentTrack) {
    return TRACKS[trackKey]?.label || 'Nhạc nền';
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

  setMusicTrack(trackKey) {
    const next = TRACKS[trackKey] ? trackKey : 'menu';
    if (this.currentTrack === next) return;
    this.currentTrack = next;
    this.bgmStep = 0;
    if (this.bgmTimer) {
      this.stopBgmLoop();
      if (this.musicEnabled && !this.muted && this.userUnlocked) {
        this.startBgmLoop();
      }
    }
  }

  startBgmLoop() {
    if (this.bgmTimer) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const track = TRACKS[this.currentTrack] || TRACKS.menu;

    const playStep = () => {
      if (!this.musicEnabled || this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this.bgmStep % track.melody.length;

      // 1. Lead melody note
      const noteFreq = track.melody[idx];
      if (noteFreq) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = track.wave || 'sine';
        osc.frequency.setValueAtTime(noteFreq, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.36, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        osc.connect(g);
        g.connect(this.bgmGain);
        osc.start(now);
        osc.stop(now + 0.34);

        const ov = this.ctx.createOscillator();
        const og = this.ctx.createGain();
        ov.type = 'triangle';
        ov.frequency.setValueAtTime(noteFreq * 2, now);
        og.gain.setValueAtTime(0.001, now);
        og.gain.linearRampToValueAtTime(0.08, now + 0.01);
        og.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        ov.connect(og);
        og.connect(this.bgmGain);
        ov.start(now);
        ov.stop(now + 0.16);
      }

      // 2. Warm bass pulse every 4 steps
      if (idx % 4 === 0) {
        const bFreq = track.bass[Math.floor(idx / 4) % track.bass.length];
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = 'triangle';
        bOsc.frequency.setValueAtTime(bFreq, now);
        bGain.gain.setValueAtTime(0.001, now);
        bGain.gain.linearRampToValueAtTime(0.32, now + 0.025);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
        bOsc.connect(bGain);
        bGain.connect(this.bgmGain);
        bOsc.start(now);
        bOsc.stop(now + 0.76);
      }

      // 3. Ethereal pad chord every 8 steps
      if (idx % 8 === 0) {
        const chord = track.pads[Math.floor(idx / 8) % track.pads.length];
        chord.forEach((f) => {
          const pOsc = this.ctx.createOscillator();
          const pGain = this.ctx.createGain();
          pOsc.type = 'sine';
          pOsc.frequency.setValueAtTime(f, now);
          pGain.gain.setValueAtTime(0.001, now);
          pGain.gain.linearRampToValueAtTime(0.075, now + 0.3);
          pGain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);
          pOsc.connect(pGain);
          pGain.connect(this.bgmGain);
          pOsc.start(now);
          pOsc.stop(now + 1.9);
        });
      }

      // 4. Crisp off-beat groove tick
      if (idx % 2 === 1) {
        const tickOsc = this.ctx.createOscillator();
        const tickG = this.ctx.createGain();
        tickOsc.type = 'triangle';
        tickOsc.frequency.setValueAtTime(1450, now);
        tickOsc.frequency.exponentialRampToValueAtTime(620, now + 0.03);
        tickG.gain.setValueAtTime(0.001, now);
        tickG.gain.linearRampToValueAtTime(0.05, now + 0.005);
        tickG.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        tickOsc.connect(tickG);
        tickG.connect(this.bgmGain);
        tickOsc.start(now);
        tickOsc.stop(now + 0.05);
      }

      this.bgmStep = (this.bgmStep + 1) % track.melody.length;
    };

    playStep();
    this.bgmTimer = setInterval(playStep, track.stepMs);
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

  flip() {
    this.tone(460, 0.06, 'sine', 0.2, 0, 640);
  }

  match() {
    this.tone(587.33, 0.12, 'sine', 0.28, 0);
    this.tone(880, 0.18, 'triangle', 0.28, 0.08);
  }

  lineClear(count = 1) {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const n = Math.min(4, Math.max(1, count));
    for (let i = 0; i < n; i++) {
      this.tone(notes[i], 0.16, 'triangle', 0.3, i * 0.055);
    }
  }

  grabGold(highValue = false) {
    if (highValue) {
      this.tone(659.25, 0.1, 'sine', 0.32, 0, 987.77);
      this.tone(987.77, 0.16, 'triangle', 0.32, 0.07, 1318.5);
    } else {
      this.tone(440, 0.1, 'triangle', 0.28, 0, 660);
    }
  }

  explosion() {
    this.tone(150, 0.28, 'sawtooth', 0.36, 0, 38);
    this.tone(95, 0.32, 'square', 0.24, 0.04, 32);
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
