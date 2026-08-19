// Owns the mutable GameState and everything that drives it: keyboard input,
// menu navigation, the AI opponent, and the fixed-timestep physics tick. This
// is the render-free core specs/instrumentation.md requires: it never reads
// the canvas, requestAnimationFrame, or wall-clock time to make progress.
import { computeAiVelocity } from "./ai";
import {
  COUNTDOWN_TICKS,
  FIELD_H,
  FIELD_W,
  PADDLE_CY_MIN,
  PADDLE_CY_MAX,
  PADDLE_SPEED,
  TICK_DT,
} from "./constants";
import { Rng } from "./rng";
import { parkBall, tickPhysics, type SimEvent, type TrailPoint } from "./sim";
import type { BallState, GameState, Mode, PaddleState, Side } from "./types";
import { clamp } from "./util";

export type GameEvent = SimEvent;

const TITLE_ITEMS = 3; // SOLO, VERSUS, HOW TO PLAY
const PAUSE_ITEMS = 3; // Resume, Restart, Quit to menu
const MATCHOVER_ITEMS = 2; // Play again, Menu

function freshPaddle(): PaddleState {
  return { cy: FIELD_H / 2, vy: 0 };
}

function freshBall(): BallState {
  const ball: BallState = { x: 0, y: 0, vx: 0, vy: 0, spin: 0, held: true };
  parkBall(ball);
  return ball;
}

function createInitialState(): GameState {
  return {
    screen: "title",
    mode: "solo",
    score: { p1: 0, p2: 0 },
    winner: null,
    muted: false,
    paddles: { left: freshPaddle(), right: freshPaddle() },
    ball: freshBall(),
    simTime: 0,
    countdownTicks: COUNTDOWN_TICKS,
    servingToward: "left",
    titleIndex: 0,
    pauseIndex: 0,
    matchOverIndex: 0,
    pausedFrom: "playing",
    driverControl: false,
    aiControlRight: false,
    ai: { history: [] },
  };
}

export class Game {
  state: GameState = createInitialState();
  rng: Rng = new Rng(1);
  trail: TrailPoint[] = [];
  autoStep = true;

  private keys = new Set<string>();
  private events: GameEvent[] = [];
  onEvent: ((event: GameEvent) => void) | null = null;

  // ---- Fixed-timestep tick -------------------------------------------

  private currentKeyVelocity(upHeld: boolean, downHeld: boolean): number {
    if (upHeld === downHeld) return 0;
    return upHeld ? -PADDLE_SPEED : PADDLE_SPEED;
  }

  private resolveLeftVy(): number {
    if (this.state.driverControl) return this.state.paddles.left.vy;
    const up = this.keys.has("KeyW") || (this.state.mode === "solo" && this.keys.has("ArrowUp"));
    const down = this.keys.has("KeyS") || (this.state.mode === "solo" && this.keys.has("ArrowDown"));
    return this.currentKeyVelocity(up, down);
  }

  private resolveRightVy(): number {
    const aiDrives =
      this.state.mode === "solo" && (!this.state.driverControl || this.state.aiControlRight);
    if (aiDrives) return computeAiVelocity(this.state);
    if (this.state.driverControl) return this.state.paddles.right.vy;
    const up = this.keys.has("ArrowUp");
    const down = this.keys.has("ArrowDown");
    return this.currentKeyVelocity(up, down);
  }

  // Advances the simulation by exactly one fixed tick.
  tick(): void {
    const leftVy = this.resolveLeftVy();
    const rightVy = this.resolveRightVy();

    if (this.state.ball.held) this.trail.length = 0;

    this.events.length = 0;
    tickPhysics(this.state, this.rng, { leftVy, rightVy }, this.trail, this.events);

    const maxTrail = 24;
    if (this.trail.length > maxTrail) this.trail.splice(0, this.trail.length - maxTrail);
    if (this.state.ball.held) this.trail.length = 0;

    if (this.onEvent) {
      for (const e of this.events) this.onEvent(e);
    }
  }

  // Advances real time by dt seconds, in whole fixed ticks, when auto-step is
  // enabled. Called from the render loop.
  advanceRealTime(dt: number, accumulatorRef: { value: number }): void {
    if (!this.autoStep) return;
    accumulatorRef.value += dt;
    const maxTicksPerFrame = 10;
    let ticks = 0;
    while (accumulatorRef.value >= TICK_DT && ticks < maxTicksPerFrame) {
      this.tick();
      accumulatorRef.value -= TICK_DT;
      ticks++;
    }
    if (ticks >= maxTicksPerFrame) accumulatorRef.value = 0;
  }

  // ---- Debug/automation API surface -----------------------------------

  reset(seed?: number): void {
    this.state = createInitialState();
    this.rng = new Rng(seed ?? Date.now());
    this.trail.length = 0;
    this.keys.clear();
    this.autoStep = false;
  }

  step(ticks: number): void {
    this.autoStep = false;
    for (let i = 0; i < ticks; i++) this.tick();
  }

  setAutoStep(enabled: boolean): void {
    this.autoStep = enabled;
  }

  // Resets the field and score for a fresh match. Always clears driver
  // control; callers that need it (the debug API's startMatch) re-enable it
  // afterward.
  private beginMatch(mode: Mode): void {
    this.state.mode = mode;
    this.state.score = { p1: 0, p2: 0 };
    this.state.winner = null;
    this.state.paddles = { left: freshPaddle(), right: freshPaddle() };
    this.state.ball = freshBall();
    this.state.servingToward = "left";
    this.state.screen = "countdown";
    this.state.countdownTicks = COUNTDOWN_TICKS;
    this.state.ai = { history: [] };
    this.trail.length = 0;
    this.state.driverControl = false;
    this.state.aiControlRight = false;
  }

  startMatch(mode: Mode): void {
    this.beginMatch(mode);
    this.state.driverControl = true;
  }

  // Ends the countdown immediately (or re-serves mid-rally) by forcing the
  // countdown to elapse on the very next tick, then running that one tick
  // through the real serve path.
  serve(): void {
    this.state.driverControl = true;
    if (this.state.screen !== "countdown" && this.state.screen !== "playing") return;
    this.state.screen = "countdown";
    this.state.countdownTicks = 1;
    this.trail.length = 0;
    const events: GameEvent[] = [];
    const leftVy = this.state.paddles.left.vy;
    const rightVy = this.state.paddles.right.vy;
    tickPhysics(this.state, this.rng, { leftVy, rightVy }, this.trail, events);
  }

  setScore(p1: number, p2: number): void {
    this.state.driverControl = true;
    this.state.score = { p1, p2 };
  }

  setPaddle(side: Side, patch: { cy?: number; vy?: number }): void {
    this.state.driverControl = true;
    const paddle = side === "left" ? this.state.paddles.left : this.state.paddles.right;
    if (patch.cy !== undefined) paddle.cy = clamp(patch.cy, PADDLE_CY_MIN, PADDLE_CY_MAX);
    if (patch.vy !== undefined) paddle.vy = patch.vy;
  }

  setBall(index: number, patch: { x?: number; y?: number; vx?: number; vy?: number; spin?: number }): void {
    if (index !== 0) return;
    this.state.driverControl = true;
    const ball = this.state.ball;
    if (patch.x !== undefined) ball.x = patch.x;
    if (patch.y !== undefined) ball.y = patch.y;
    if (patch.vx !== undefined) ball.vx = patch.vx;
    if (patch.vy !== undefined) ball.vy = patch.vy;
    if (patch.spin !== undefined) ball.spin = patch.spin;
    ball.held = false;
  }

  setAiControl(enabled: boolean): void {
    this.state.driverControl = true;
    this.state.aiControlRight = enabled;
  }

  // ---- Keyboard input (both real and injected via the debug API) ------

  keyDown(code: string): void {
    if (this.keys.has(code)) return;
    this.keys.add(code);
    this.handlePress(code);
  }

  keyUp(code: string): void {
    this.keys.delete(code);
  }

  press(code: string): void {
    this.keyDown(code);
    this.keyUp(code);
  }

  private isUp(code: string): boolean {
    return code === "ArrowUp" || code === "KeyW";
  }
  private isDown(code: string): boolean {
    return code === "ArrowDown" || code === "KeyS";
  }
  private isConfirm(code: string): boolean {
    return code === "Enter" || code === "Space";
  }

  private handlePress(code: string): void {
    if (code === "KeyM") {
      this.state.muted = !this.state.muted;
      return;
    }

    const s = this.state;
    switch (s.screen) {
      case "title": {
        if (this.isUp(code)) s.titleIndex = (s.titleIndex + TITLE_ITEMS - 1) % TITLE_ITEMS;
        else if (this.isDown(code)) s.titleIndex = (s.titleIndex + 1) % TITLE_ITEMS;
        else if (this.isConfirm(code)) this.confirmTitle();
        break;
      }
      case "howto": {
        if (code === "Escape" || this.isConfirm(code)) {
          s.screen = "title";
          s.titleIndex = 0;
        }
        break;
      }
      case "playing":
      case "countdown": {
        if (code === "Escape" || code === "KeyP") {
          s.pausedFrom = s.screen;
          s.screen = "paused";
          s.pauseIndex = 0;
        }
        break;
      }
      case "paused": {
        if (this.isUp(code)) s.pauseIndex = (s.pauseIndex + PAUSE_ITEMS - 1) % PAUSE_ITEMS;
        else if (this.isDown(code)) s.pauseIndex = (s.pauseIndex + 1) % PAUSE_ITEMS;
        else if (this.isConfirm(code)) this.confirmPause();
        else if (code === "Escape") s.screen = s.pausedFrom;
        break;
      }
      case "matchover": {
        if (this.isUp(code)) s.matchOverIndex = (s.matchOverIndex + MATCHOVER_ITEMS - 1) % MATCHOVER_ITEMS;
        else if (this.isDown(code)) s.matchOverIndex = (s.matchOverIndex + 1) % MATCHOVER_ITEMS;
        else if (this.isConfirm(code)) this.confirmMatchOver();
        else if (code === "Escape") s.screen = "title";
        break;
      }
    }
  }

  private confirmTitle(): void {
    const s = this.state;
    if (s.titleIndex === 0) this.beginMatch("solo");
    else if (s.titleIndex === 1) this.beginMatch("versus");
    else s.screen = "howto";
  }

  private confirmPause(): void {
    const s = this.state;
    if (s.pauseIndex === 0) {
      s.screen = s.pausedFrom;
    } else if (s.pauseIndex === 1) {
      this.beginMatch(s.mode);
    } else {
      s.screen = "title";
      s.titleIndex = 0;
    }
  }

  private confirmMatchOver(): void {
    const s = this.state;
    if (s.matchOverIndex === 0) {
      this.beginMatch(s.mode);
    } else {
      s.screen = "title";
      s.titleIndex = 0;
    }
  }

  // ---- Read-only snapshot -----------------------------------------------

  snapshot() {
    const s = this.state;
    const ball = s.ball;
    return {
      version: 1,
      screen: s.screen,
      mode: s.mode,
      score: { p1: s.score.p1, p2: s.score.p2 },
      winner: s.winner,
      muted: s.muted,
      paddles: {
        left: { cy: s.paddles.left.cy, vy: s.paddles.left.vy },
        right: { cy: s.paddles.right.cy, vy: s.paddles.right.vy },
      },
      ball: {
        x: ball.x,
        y: ball.y,
        vx: ball.vx,
        vy: ball.vy,
        speed: Math.hypot(ball.vx, ball.vy),
        spin: ball.spin,
        held: ball.held,
      },
      simTime: s.simTime,
    };
  }
}

export const FIELD_SIZE = { w: FIELD_W, h: FIELD_H };
