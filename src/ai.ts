// The Solo AI opponent, see specs/modes/single-player.md.
import {
  AI_CENTER_Y,
  AI_DEADZONE,
  AI_MAX_SPEED,
  AI_REACTION_DELAY_TICKS,
} from "./constants";
import type { GameState } from "./types";

const HISTORY_CAP = AI_REACTION_DELAY_TICKS + 4;

// Computes the AI's paddle velocity for this tick and updates its reaction
// history. Mutates state.ai.history.
export function computeAiVelocity(state: GameState): number {
  const { ball, paddles, ai } = state;

  ai.history.push(ball.y);
  if (ai.history.length > HISTORY_CAP) {
    ai.history.shift();
  }

  let targetY: number;
  if (ball.vx > 0) {
    // Ball heading toward the AI: track its (delayed) y.
    const idx = ai.history.length - 1 - AI_REACTION_DELAY_TICKS;
    targetY = idx >= 0 ? ai.history[idx] : ai.history[0];
  } else {
    // Ball heading away: ease back to center.
    targetY = AI_CENTER_Y;
  }

  const diff = targetY - paddles.right.cy;
  if (Math.abs(diff) < AI_DEADZONE) return 0;
  return Math.sign(diff) * AI_MAX_SPEED;
}
