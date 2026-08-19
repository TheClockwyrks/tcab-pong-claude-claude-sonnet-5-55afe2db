// window.__carom — the debug and automation surface. See
// specs/instrumentation.md. A thin, validating wrapper around Game's own
// methods; installed once the game is running.
import type { Game } from "./game";
import type { Mode, Side } from "./types";

export interface CaromApi {
  version: number;
  reset(options?: { seed?: number }): void;
  step(ticks: number): void;
  setAutoStep(enabled: boolean): void;
  snapshot(): ReturnType<Game["snapshot"]>;
  startMatch(mode: Mode): void;
  serve(): void;
  setScore(p1: number, p2: number): void;
  setPaddle(side: Side, state: { cy?: number; vy?: number }): void;
  setBall(index: number, state: { x?: number; y?: number; vx?: number; vy?: number; spin?: number }): void;
  setAiControl(enabled: boolean): void;
  keyDown(code: string): void;
  keyUp(code: string): void;
  press(code: string): void;
}

export function installCaromApi(game: Game, onInput: () => void): CaromApi {
  const api: CaromApi = {
    version: 1,

    reset(options) {
      game.reset(options?.seed);
    },

    step(ticks) {
      if (!Number.isInteger(ticks) || ticks < 0) {
        throw new Error(`__carom.step(ticks): ticks must be a non-negative integer, got ${ticks}`);
      }
      game.step(ticks);
    },

    setAutoStep(enabled) {
      game.setAutoStep(!!enabled);
    },

    snapshot() {
      return game.snapshot();
    },

    startMatch(mode) {
      if (mode !== "solo" && mode !== "versus") {
        throw new Error(`__carom.startMatch(mode): mode must be "solo" or "versus", got ${mode}`);
      }
      game.startMatch(mode);
    },

    serve() {
      game.serve();
    },

    setScore(p1, p2) {
      game.setScore(p1, p2);
    },

    setPaddle(side, state) {
      if (side !== "left" && side !== "right") {
        throw new Error(`__carom.setPaddle(side): side must be "left" or "right", got ${side}`);
      }
      game.setPaddle(side, state ?? {});
    },

    setBall(index, state) {
      game.setBall(index, state ?? {});
    },

    setAiControl(enabled) {
      game.setAiControl(!!enabled);
    },

    keyDown(code) {
      onInput();
      game.keyDown(code);
    },

    keyUp(code) {
      game.keyUp(code);
    },

    press(code) {
      onInput();
      game.press(code);
    },
  };

  (window as unknown as { __carom: CaromApi }).__carom = api;
  return api;
}
