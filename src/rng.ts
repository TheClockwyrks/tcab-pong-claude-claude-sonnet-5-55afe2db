// A small seedable PRNG (mulberry32) so randomness can be reproduced exactly
// from a seed, per specs/instrumentation.md.

export function hashSeed(seed: number): number {
  // Fold an arbitrary number into a well-mixed 32-bit unsigned state.
  let h = seed | 0;
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  h ^= h >>> 16;
  return h >>> 0;
}

export class Rng {
  private state: number;

  constructor(seed: number) {
    this.state = hashSeed(seed) || 1;
  }

  // Returns a float in [0, 1).
  next(): number {
    this.state |= 0;
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Returns a float in [min, max).
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  getState(): number {
    return this.state;
  }

  setState(state: number): void {
    this.state = state | 0;
  }
}
