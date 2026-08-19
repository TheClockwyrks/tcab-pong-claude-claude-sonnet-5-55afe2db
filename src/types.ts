export type Screen =
  | "title"
  | "howto"
  | "countdown"
  | "playing"
  | "paused"
  | "matchover";

export type Mode = "solo" | "versus";

export type Side = "left" | "right";

export interface PaddleState {
  cy: number;
  vy: number;
}

export interface BallState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  held: boolean;
}

export interface ScoreState {
  p1: number;
  p2: number;
}

export interface AiState {
  history: number[];
}

export interface GameState {
  screen: Screen;
  mode: Mode;
  score: ScoreState;
  winner: Side | null;
  muted: boolean;

  paddles: {
    left: PaddleState;
    right: PaddleState;
  };
  ball: BallState;

  simTime: number;

  // Countdown / serve bookkeeping.
  countdownTicks: number;
  servingToward: Side;

  // Menu selection state.
  titleIndex: number;
  pauseIndex: number;
  matchOverIndex: number;
  pausedFrom: Screen;

  // Debug/automation driver control (specs/instrumentation.md).
  driverControl: boolean;
  aiControlRight: boolean;

  // AI opponent bookkeeping.
  ai: AiState;
}

export interface KeyHeld {
  // Raw KeyboardEvent.code values currently held down.
  codes: Set<string>;
}
