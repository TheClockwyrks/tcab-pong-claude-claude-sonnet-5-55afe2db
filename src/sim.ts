// The deterministic, render-free physics core. See specs/balls.md and
// specs/playfield.md. Advances state by exactly one fixed 120 Hz tick per
// call to tickPhysics; nothing here reads the clock, the canvas, or the DOM.
import {
  BALL_RADIUS,
  BALL_SPEED_CAP,
  COUNTDOWN_TICKS,
  FIELD_H,
  FIELD_W,
  LEFT_PADDLE_FRONT_X,
  LEFT_PADDLE_X_MAX,
  LEFT_PADDLE_X_MIN,
  OBSTACLE_A,
  OBSTACLE_B,
  OBSTACLE_HH,
  OBSTACLE_HW,
  PADDLE_CY_MIN,
  PADDLE_CY_MAX,
  PADDLE_HALF_H,
  PADDLE_SPEED_MULT,
  RIGHT_PADDLE_FRONT_X,
  RIGHT_PADDLE_X_MAX,
  RIGHT_PADDLE_X_MIN,
  SERVE_ANGLE_MAX_DEG,
  SERVE_ANGLE_MIN_DEG,
  SERVE_SPEED,
  SPIN_CAP,
  SPIN_HALF_LIFE,
  SPIN_TRANSFER,
  TICK_DT,
  WIN_MARGIN,
  WIN_SCORE,
} from "./constants";
import type { Rng } from "./rng";
import type { BallState, GameState, PaddleState, Side } from "./types";
import { clamp } from "./util";

export type SimEvent = "paddleHit" | "bounce" | "score";

export interface TickInput {
  leftVy: number;
  rightVy: number;
}

export interface TrailPoint {
  x: number;
  y: number;
}

export function parkBall(ball: BallState): void {
  ball.x = FIELD_W / 2;
  ball.y = FIELD_H / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.spin = 0;
  ball.held = true;
}

function movePaddle(paddle: PaddleState, vy: number): void {
  paddle.vy = vy;
  paddle.cy = clamp(paddle.cy + vy * TICK_DT, PADDLE_CY_MIN, PADDLE_CY_MAX);
}

function applySpin(ball: BallState): void {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 1e-6) {
    const dirX = ball.vx / speed;
    const dirY = ball.vy / speed;
    const perpX = -dirY;
    const perpY = dirX;
    ball.vx += perpX * ball.spin * TICK_DT;
    ball.vy += perpY * ball.spin * TICK_DT;
  }
  ball.spin *= Math.pow(0.5, TICK_DT / SPIN_HALF_LIFE);
}

function resolveWalls(ball: BallState, events: SimEvent[]): void {
  if (ball.y - BALL_RADIUS < 0) {
    ball.y = BALL_RADIUS;
    ball.vy = Math.abs(ball.vy);
    events.push("bounce");
  } else if (ball.y + BALL_RADIUS > FIELD_H) {
    ball.y = FIELD_H - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy);
    events.push("bounce");
  }
}

function resolveObstacle(
  ball: BallState,
  obstacle: { x: number; y: number },
  events: SimEvent[],
): void {
  const dx = ball.x - obstacle.x;
  const dy = ball.y - obstacle.y;
  const closestX = clamp(dx, -OBSTACLE_HW, OBSTACLE_HW);
  const closestY = clamp(dy, -OBSTACLE_HH, OBSTACLE_HH);
  const diffX = dx - closestX;
  const diffY = dy - closestY;
  const distSq = diffX * diffX + diffY * diffY;
  if (distSq >= BALL_RADIUS * BALL_RADIUS) return;

  if (diffX === 0 && diffY === 0) {
    // Ball center is inside the rectangle: push out along the shallower axis.
    const penX = OBSTACLE_HW - Math.abs(dx);
    const penY = OBSTACLE_HH - Math.abs(dy);
    if (penX < penY) {
      ball.x += Math.sign(dx || 1) * penX;
      ball.vx = -ball.vx;
    } else {
      ball.y += Math.sign(dy || 1) * penY;
      ball.vy = -ball.vy;
    }
  } else {
    const dist = Math.sqrt(distSq) || 1e-6;
    const nx = diffX / dist;
    const ny = diffY / dist;
    const overlap = BALL_RADIUS - dist;
    ball.x += nx * overlap;
    ball.y += ny * overlap;
    if (Math.abs(nx) > Math.abs(ny)) {
      ball.vx = -ball.vx;
    } else {
      ball.vy = -ball.vy;
    }
  }
  events.push("bounce");
}

function resolvePaddleCollision(
  ball: BallState,
  paddle: PaddleState,
  side: Side,
  events: SimEvent[],
): void {
  const isLeft = side === "left";
  if (isLeft && ball.vx > 0) return;
  if (!isLeft && ball.vx < 0) return;

  const minX = isLeft ? LEFT_PADDLE_X_MIN : RIGHT_PADDLE_X_MIN;
  const maxX = isLeft ? LEFT_PADDLE_X_MAX : RIGHT_PADDLE_X_MAX;
  const minY = paddle.cy - PADDLE_HALF_H;
  const maxY = paddle.cy + PADDLE_HALF_H;
  const closestX = clamp(ball.x, minX, maxX);
  const closestY = clamp(ball.y, minY, maxY);
  const dx = ball.x - closestX;
  const dy = ball.y - closestY;
  if (dx * dx + dy * dy > BALL_RADIUS * BALL_RADIUS) return;

  const offset = clamp((ball.y - paddle.cy) / PADDLE_HALF_H, -1, 1);
  const thetaRad = (offset * 55 * Math.PI) / 180;
  const currentSpeed = Math.hypot(ball.vx, ball.vy);
  const speed = Math.min(currentSpeed * PADDLE_SPEED_MULT, BALL_SPEED_CAP);
  const dirSign = isLeft ? 1 : -1;

  ball.vx = dirSign * speed * Math.cos(thetaRad);
  ball.vy = speed * Math.sin(thetaRad);
  ball.spin = clamp(ball.spin + paddle.vy * SPIN_TRANSFER, -SPIN_CAP, SPIN_CAP);
  ball.x = isLeft ? LEFT_PADDLE_FRONT_X + BALL_RADIUS : RIGHT_PADDLE_FRONT_X - BALL_RADIUS;

  events.push("paddleHit");
}

function launchServe(state: GameState, rng: Rng): void {
  const ball = state.ball;
  ball.x = FIELD_W / 2;
  ball.y = FIELD_H / 2;

  const magnitude = rng.range(SERVE_ANGLE_MIN_DEG, SERVE_ANGLE_MAX_DEG);
  const sign = rng.next() < 0.5 ? -1 : 1;
  const angleRad = ((sign * magnitude) * Math.PI) / 180;
  const dirSign = state.servingToward === "left" ? -1 : 1;

  ball.vx = dirSign * SERVE_SPEED * Math.cos(angleRad);
  ball.vy = SERVE_SPEED * Math.sin(angleRad);
  ball.spin = 0;
  ball.held = false;
  state.screen = "playing";
}

function scorePoint(state: GameState, scorer: "p1" | "p2", concededSide: Side, events: SimEvent[]): void {
  state.score[scorer] += 1;
  events.push("score");

  const leader = Math.max(state.score.p1, state.score.p2);
  const trailer = Math.min(state.score.p1, state.score.p2);

  parkBall(state.ball);

  if (leader >= WIN_SCORE && leader - trailer >= WIN_MARGIN) {
    state.winner = state.score.p1 > state.score.p2 ? "left" : "right";
    state.screen = "matchover";
    state.matchOverIndex = 0;
  } else {
    state.servingToward = concededSide;
    state.screen = "countdown";
    state.countdownTicks = COUNTDOWN_TICKS;
  }
}

// Advances the simulation by exactly one fixed tick. Movement/collision only
// happens while a rally is live (screen is "countdown" or "playing"); other
// screens are unaffected, per specs/instrumentation.md.
export function tickPhysics(
  state: GameState,
  rng: Rng,
  input: TickInput,
  trail: TrailPoint[],
  events: SimEvent[],
): void {
  if (state.screen !== "countdown" && state.screen !== "playing") return;

  movePaddle(state.paddles.left, input.leftVy);
  movePaddle(state.paddles.right, input.rightVy);

  if (state.screen === "countdown") {
    state.simTime += TICK_DT;
    state.countdownTicks -= 1;
    if (state.countdownTicks <= 0) {
      launchServe(state, rng);
    }
    return;
  }

  if (state.screen !== "playing") return;

  state.simTime += TICK_DT;
  const ball = state.ball;

  applySpin(ball);
  ball.x += ball.vx * TICK_DT;
  ball.y += ball.vy * TICK_DT;

  trail.push({ x: ball.x, y: ball.y });

  resolveWalls(ball, events);
  resolveObstacle(ball, OBSTACLE_A, events);
  resolveObstacle(ball, OBSTACLE_B, events);
  resolvePaddleCollision(ball, state.paddles.left, "left", events);
  resolvePaddleCollision(ball, state.paddles.right, "right", events);

  if (ball.x + BALL_RADIUS < 0) {
    scorePoint(state, "p2", "left", events);
  } else if (ball.x - BALL_RADIUS > FIELD_W) {
    scorePoint(state, "p1", "right", events);
  }
}
