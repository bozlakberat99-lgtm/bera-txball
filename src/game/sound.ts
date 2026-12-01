class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainLevel = 0.12,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  public paddleBounce() {
    this.playTone(320, 480, 0.075, 'triangle', 0.14);
  }

  public wallBounce() {
    this.playTone(210, 180, 0.045, 'sine', 0.08);
  }

  public brickHit(hpRemaining: number) {
    const base = 360 + (4 - Math.min(4, hpRemaining)) * 75;
    this.playTone(base, base * 1.15, 0.06, 'square', 0.07);
  }

  public brickBreak(combo = 1) {
    const pitchBoost = Math.min(combo, 10) * 35;
    this.playTone(520 + pitchBoost, 780 + pitchBoost, 0.09, 'triangle', 0.12);
  }

  public steelClang() {
    this.playTone(880, 440, 0.08, 'sawtooth', 0.06);
  }

  public explosion() {
    this.playTone(150, 38, 0.28, 'sawtooth', 0.18);
    this.playTone(95, 28, 0.32, 'square', 0.12, 0.02);
  }

  public powerUp(isHazard = false) {
    if (isHazard) {
      this.playTone(320, 150, 0.18, 'sawtooth', 0.11);
      return;
    }
    this.playTone(523.25, 659.25, 0.09, 'sine', 0.12, 0);
    this.playTone(659.25, 783.99, 0.09, 'sine', 0.12, 0.07);
    this.playTone(783.99, 1046.5, 0.14, 'sine', 0.13, 0.14);
  }

  public laser() {
    this.playTone(920, 280, 0.08, 'sawtooth', 0.06);
  }

  public loseLife() {
    this.playTone(340, 190, 0.16, 'triangle', 0.15, 0);
    this.playTone(220, 95, 0.28, 'sawtooth', 0.14, 0.14);
  }

  public levelComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.14, 'triangle', 0.13, idx * 0.09);
    });
  }

  public gameOver() {
    const notes = [330, 293.66, 246.94, 174.61];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 0.92, 0.22, 'sawtooth', 0.11, idx * 0.14);
    });
  }

  public victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.2, 'triangle', 0.14, idx * 0.1);
    });
  }
}

export const soundEngine = new SoundEngine();
