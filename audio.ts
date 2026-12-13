/**
 * CosmicAudio — the original DarkPlay synth, rebuilt around one `tone` helper.
 * Every sound keeps its original waveform, pitch sweep and length.
 *
 * Changes from the original:
 *  - nothing plays (and no AudioContext is created) before the first user
 *    gesture, so browsers no longer log autoplay warnings on hover
 *  - gains ramp to silence instead of being cut off, which removes clicks
 *  - everything runs through a master gain + compressor so overlapping
 *    sounds (launch + XP chime + level up) cannot clip
 */

type Curve = "exp" | "lin";

interface Tone {
  type: OscillatorType;
  from: number;
  to?: number;
  curve?: Curve;
  dur: number;
  gain: number;
  /** seconds from now */
  at?: number;
}

type AudioContextCtor = typeof AudioContext;

class CosmicAudio {
  enabled = true;
  private unlocked = false;
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private lastHover = 0;

  /** Call from the first pointer/key event. */
  unlock() {
    this.unlocked = true;
    this.ready();
  }

  private ready(): AudioContext | null {
    if (!this.enabled || !this.unlocked) return null;
    if (!this.ctx) {
      const Ctor: AudioContextCtor | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
      if (!Ctor) return null;
      try {
        const ctx = new Ctor();
        const master = ctx.createGain();
        master.gain.value = 0.85;
        const limiter = ctx.createDynamicsCompressor();
        master.connect(limiter);
        limiter.connect(ctx.destination);

        const length = Math.floor(ctx.sampleRate * 1.5);
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

        this.ctx = ctx;
        this.out = master;
        this.noise = buffer;
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  private tone(ctx: AudioContext, { type, from, to, curve = "exp", dur, gain, at = 0 }: Tone) {
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    if (to !== undefined) {
      if (curve === "exp") osc.frequency.exponentialRampToValueAtTime(to, t + dur);
      else osc.frequency.linearRampToValueAtTime(to, t + dur);
    }
    amp.gain.setValueAtTime(gain, t);
    amp.gain.linearRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp);
    amp.connect(this.out!);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  hoverCard() {
    const now = Date.now();
    if (now - this.lastHover < 90) return;
    this.lastHover = now;
    const ctx = this.ready();
    if (!ctx) return;
    this.tone(ctx, { type: "sine", from: 1400, to: 1800, dur: 0.03, gain: 0.02 });
  }

  uiClick() {
    const ctx = this.ready();
    if (!ctx) return;
    this.tone(ctx, { type: "sine", from: 600, to: 300, curve: "lin", dur: 0.04, gain: 0.1 });
  }

  explosion() {
    const ctx = this.ready();
    if (!ctx) return;
    this.tone(ctx, { type: "triangle", from: 120, to: 28, dur: 0.28, gain: 0.24 });
    if (!this.noise) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(900, t);
    filter.frequency.linearRampToValueAtTime(80, t + 0.25);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.18, t);
    amp.gain.linearRampToValueAtTime(0.0001, t + 0.25);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(this.out!);
    src.start(t);
    src.stop(t + 0.27);
  }

  meteorBlast() {
    const ctx = this.ready();
    if (!ctx) return;
    this.tone(ctx, { type: "square", from: 280, to: 45, dur: 0.2, gain: 0.25 });
  }

  planetSector(sector: string) {
    const ctx = this.ready();
    if (!ctx) return;
    switch (sector) {
      case "Horror":
        return this.tone(ctx, { type: "sawtooth", from: 80, to: 55, curve: "lin", dur: 0.35, gain: 0.18 });
      case "Racing":
        return this.tone(ctx, { type: "sawtooth", from: 140, to: 700, dur: 0.22, gain: 0.12 });
      case "Action":
        return this.tone(ctx, { type: "square", from: 320, to: 580, dur: 0.16, gain: 0.14 });
      case "Shooting":
        return this.tone(ctx, { type: "sawtooth", from: 900, to: 220, dur: 0.14, gain: 0.14 });
      case "Puzzle":
        this.tone(ctx, { type: "sine", from: 660, dur: 0.08, gain: 0.13 });
        return this.tone(ctx, { type: "sine", from: 990, dur: 0.1, gain: 0.13, at: 0.08 });
      case "Adventure":
        return this.tone(ctx, { type: "triangle", from: 330, to: 660, curve: "lin", dur: 0.25, gain: 0.15 });
      case "Favorites":
        return this.tone(ctx, { type: "sine", from: 660, to: 880, curve: "lin", dur: 0.25, gain: 0.15 });
      case "Recent":
        return this.tone(ctx, { type: "sine", from: 880, to: 440, dur: 0.18, gain: 0.12 });
      default:
        return this.tone(ctx, { type: "sine", from: 440, to: 880, dur: 0.15, gain: 0.12 });
    }
  }

  astroChirp() {
    const ctx = this.ready();
    if (!ctx) return;
    const notes = [520, 780, 1040, 1320, 920];
    const pick = () => notes[Math.floor(Math.random() * notes.length)];
    this.tone(ctx, { type: "sine", from: pick(), dur: 0.08, gain: 0.14 });
    this.tone(ctx, { type: "sine", from: pick(), dur: 0.14, gain: 0.1, at: 0.08 });
  }

  launchGame() {
    const ctx = this.ready();
    if (!ctx) return;
    this.tone(ctx, { type: "sawtooth", from: 200, to: 850, dur: 0.4, gain: 0.16 });
  }

  warpDrive() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const a = ctx.createOscillator();
    const b = ctx.createOscillator();
    const amp = ctx.createGain();
    a.type = "sawtooth";
    b.type = "sine";
    a.frequency.setValueAtTime(80, t);
    a.frequency.exponentialRampToValueAtTime(1200, t + 1.2);
    b.frequency.setValueAtTime(60, t);
    b.frequency.exponentialRampToValueAtTime(600, t + 1.2);
    amp.gain.setValueAtTime(0.05, t);
    amp.gain.linearRampToValueAtTime(0.24, t + 0.9);
    amp.gain.linearRampToValueAtTime(0.0001, t + 1.25);
    a.connect(amp);
    b.connect(amp);
    amp.connect(this.out!);
    a.start(t);
    b.start(t);
    a.stop(t + 1.27);
    b.stop(t + 1.27);
  }

  levelUp() {
    const ctx = this.ready();
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.tone(ctx, { type: "triangle", from: freq, dur: 0.35, gain: 0.15, at: i * 0.08 });
    });
  }

  xpChime() {
    const ctx = this.ready();
    if (!ctx) return;
    this.tone(ctx, { type: "sine", from: 880, to: 1760, dur: 0.08, gain: 0.08 });
  }

  hangarEquip() {
    const ctx = this.ready();
    if (!ctx) return;
    this.tone(ctx, { type: "sawtooth", from: 180, to: 40, dur: 0.12, gain: 0.18 });
  }
}

export const audio = new CosmicAudio();
