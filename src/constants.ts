// Logical playfield, from specs/overview.md and specs/playfield.md.
export const FIELD_W = 1280;
export const FIELD_H = 720;

export const TICK_HZ = 120;
export const TICK_DT = 1 / TICK_HZ;

// Paddles
export const PADDLE_W = 16;
export const PADDLE_H = 110;
export const PADDLE_HALF_H = PADDLE_H / 2; // 55
export const PADDLE_SPEED = 720;
export const PADDLE_CY_MIN = 55;
export const PADDLE_CY_MAX = 665;
export const LEFT_PADDLE_X_MIN = 48;
export const LEFT_PADDLE_X_MAX = 64;
export const RIGHT_PADDLE_X_MIN = 1216;
export const RIGHT_PADDLE_X_MAX = 1232;
export const LEFT_PADDLE_FRONT_X = LEFT_PADDLE_X_MAX; // 64, faces the field
export const RIGHT_PADDLE_FRONT_X = RIGHT_PADDLE_X_MIN; // 1216, faces the field

// Obstacles
export const OBSTACLE_W = 20;
export const OBSTACLE_H = 140;
export const OBSTACLE_HW = OBSTACLE_W / 2; // 10
export const OBSTACLE_HH = OBSTACLE_H / 2; // 70
export const OBSTACLE_A = { x: 490, y: 220 };
export const OBSTACLE_B = { x: 790, y: 500 };

// Ball
export const BALL_RADIUS = 11;
export const SERVE_SPEED = 520;
export const PADDLE_SPEED_MULT = 1.04;
export const BALL_SPEED_CAP = 980;
export const SPIN_TRANSFER = 0.85;
export const SPIN_CAP = 900;
export const SPIN_HALF_LIFE = 0.8;

// Serve
export const COUNTDOWN_S = 1.0;
export const COUNTDOWN_TICKS = Math.round(COUNTDOWN_S * TICK_HZ);
export const SERVE_ANGLE_MIN_DEG = 5;
export const SERVE_ANGLE_MAX_DEG = 30;

// Scoring
export const WIN_SCORE = 11;
export const WIN_MARGIN = 2;

// AI
export const AI_MAX_SPEED = 560;
export const AI_REACTION_DELAY_S = 0.12;
export const AI_REACTION_DELAY_TICKS = Math.round(AI_REACTION_DELAY_S * TICK_HZ);
export const AI_DEADZONE = 10;
export const AI_CENTER_Y = FIELD_H / 2; // 360

// Palette, from specs/overview.md.
export const COLORS = {
  background: "#0b0e14",
  p1: "#3ae7c4",
  p2: "#ff5c8a",
  ball: "#f2f5f7",
  obstacle: "#ffb454",
  net: "#243044",
  textPrimary: "#e6edf3",
  textSecondary: "#8a94a6",
} as const;

export const MONO_FONT =
  '"Courier New", ui-monospace, "SFMono-Regular", Consolas, Menlo, monospace';
