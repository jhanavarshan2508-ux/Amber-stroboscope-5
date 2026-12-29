export class SoundFX {
  constructor() {
    this.ctx = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playTone(freq, endFreq, duration, type = 'sine', volume = 0.12) {
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  playFlash() {
    this.playTone(620, 260, 0.12, 'triangle', 0.1);
  }

  playNodeHit() {
    this.playTone(440, 880, 0.18, 'sine', 0.14);
  }

  playGravityShift() {
    this.playTone(180, 90, 0.28, 'sawtooth', 0.1);
  }

  playDamage() {
    this.playTone(160, 55, 0.22, 'square', 0.12);
  }

  playVictory() {
    this.playTone(523, 1046, 0.35, 'triangle', 0.14);
  }
}
