// Procedural Web Audio API synthesizer — zero external audio files

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.65;

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(vol: number) {
    this.volume = Math.min(1, Math.max(0, vol));
  }

  public getVolume(): number {
    return this.volume;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || this.volume <= 0.01) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public playShoot(weapon: 'pulse' | 'shotgun' | 'railgun' | 'plasma') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.connect(ctx.destination);

    if (weapon === 'pulse') {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.09);
      master.gain.setValueAtTime(0.11 * this.volume, now);
      master.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(master);
      osc.start(now);
      osc.stop(now + 0.095);
    } else if (weapon === 'shotgun') {
      this.playNoiseBurst(0.14, 750, 0.18);
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.13);
      master.gain.setValueAtTime(0.22 * this.volume, now);
      master.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(master);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (weapon === 'railgun') {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1400, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.22);
      master.gain.setValueAtTime(0.16 * this.volume, now);
      master.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(master);
      osc.start(now);
      osc.stop(now + 0.23);
      this.playNoiseBurst(0.12, 1800, 0.12);
    } else {
      // plasma
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.18);
      master.gain.setValueAtTime(0.2 * this.volume, now);
      master.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(master);
      osc.start(now);
      osc.stop(now + 0.2);
    }
  }

  public playHit(crit = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = crit ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(crit ? 980 : 520, now);
    osc.frequency.exponentialRampToValueAtTime(crit ? 1450 : 280, now + 0.05);
    g.gain.setValueAtTime((crit ? 0.12 : 0.06) * this.volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playFlush(isBoss = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Porcelain crack + swirl flush synth
    this.playNoiseBurst(isBoss ? 0.45 : 0.18, isBoss ? 500 : 1100, isBoss ? 0.28 : 0.16);

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isBoss ? 220 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(isBoss ? 55 : 110, now + (isBoss ? 0.45 : 0.18));
    g.gain.setValueAtTime((isBoss ? 0.26 : 0.14) * this.volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isBoss ? 0.46 : 0.19));
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (isBoss ? 0.48 : 0.2));
  }

  public playExplosion() {
    this.playNoiseBurst(0.28, 360, 0.24);
  }

  public playDash() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playNoiseBurst(0.14, 1400, 0.12);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.12);
    g.gain.setValueAtTime(0.1 * this.volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playFlashbang() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1600, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.32);
    g.gain.setValueAtTime(0.2 * this.volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.35);
    this.playNoiseBurst(0.16, 2200, 0.15);
  }

  public playOverdrive() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [261.6, 329.6, 523.2];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + idx * 0.05);
      osc.frequency.exponentialRampToValueAtTime(f * 1.5, now + idx * 0.05 + 0.25);
      g.gain.setValueAtTime(0.08 * this.volume, now + idx * 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.28);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.3);
    });
  }

  public playPickup() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(990, now + 0.05);
    g.gain.setValueAtTime(0.11 * this.volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playPlayerHurt() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.18);
    g.gain.setValueAtTime(0.2 * this.volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playWaveBanner(isBoss = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = isBoss ? [146.8, 146.8, 138.6, 110] : [392, 523.25, 659.25];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = isBoss ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.12);
      g.gain.setValueAtTime(0.12 * this.volume, now + i * 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.24);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.26);
    });
  }

  public playUpgrade() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.045);
      g.gain.setValueAtTime(0.1 * this.volume, now + i * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.14);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.15);
    });
  }

  private playNoiseBurst(duration: number, filterFreq: number, peakGain: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.35));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peakGain * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }
}

export const soundEngine = new SoundEngine();
