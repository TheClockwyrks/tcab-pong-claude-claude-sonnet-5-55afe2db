// Synthesized sound effects via the Web Audio API — no audio files, per
// specs/ui.md. Audio must not start until the player interacts, and the game
// must stay fully playable if it never starts at all.
import type { GameEvent } from "./game";

export class AudioEngine {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      this.ctx = new Ctor();
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  }

  // Call on the first user gesture (keydown/click) to satisfy autoplay
  // policies. Safe to call repeatedly.
  resume(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
  }

  private blip(freq: number, duration: number, type: OscillatorType, gainPeak: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  play(event: GameEvent): void {
    switch (event) {
      case "paddleHit":
        this.blip(360, 0.08, "square", 0.18);
        break;
      case "bounce":
        this.blip(720, 0.05, "triangle", 0.12);
        break;
      case "score":
        this.blip(160, 0.28, "sawtooth", 0.2);
        break;
    }
  }
}
