// Zero-dependency Web Audio API Boxing Sound & Voice Cue Engine

class BoxingAudioEngine {
  private ctx: AudioContext | null = null;
  public soundEnabled = true;
  public voiceEnabled = false;

  private ensureContext(): AudioContext | null {
    if (!this.soundEnabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playSingleBell(startOffset = 0, duration = 1.15) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;

    const partials = [
      { freq: 880, gain: 0.24 },
      { freq: 1325, gain: 0.14 },
      { freq: 2110, gain: 0.08 },
      { freq: 2940, gain: 0.05 },
    ];

    partials.forEach(({ freq, gain }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.996, now + duration);

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, now + duration);

      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    });
  }

  /** Classic boxing round start bell */
  public roundStart() {
    this.playSingleBell(0, 1.35);
  }

  /** Classic triple-ding round end bell */
  public roundEnd() {
    this.playSingleBell(0, 0.7);
    this.playSingleBell(0.24, 0.7);
    this.playSingleBell(0.48, 1.15);
  }

  /** 10-second wooden clapper warning */
  public tenSecondClap() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    [0, 0.16, 0.32].forEach((offset) => {
      const now = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.05);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    });
  }

  /** Crisp subtle tempo beat / punch snap */
  public punchSnap(accent = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = accent ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(accent ? 190 : 140, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.075);
    g.gain.setValueAtTime(accent ? 0.12 : 0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /** Victory / level-up arpeggio */
  public levelUp() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const now = ctx.currentTime + i * 0.09;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.48);
    });
  }

  /** Optional SpeechSynthesis live corner coach callouts */
  public speak(text: string, rate = 1.08) {
    if (!this.voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = rate;
      u.pitch = 0.94;
      u.volume = 0.85;
      u.lang = 'en-US';
      window.speechSynthesis.speak(u);
    } catch {
      // Ignore synthesis errors in restricted environments
    }
  }
}

export const boxingAudio = new BoxingAudioEngine();
