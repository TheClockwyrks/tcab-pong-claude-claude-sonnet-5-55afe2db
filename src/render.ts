// All on-screen drawing. Pure function of the game's state — reads from
// Game but never mutates it. Canvas 2D, real-time rendered graphics, no art
// assets (specs/overview.md).
import {
  BALL_RADIUS,
  COLORS,
  COUNTDOWN_TICKS,
  FIELD_H,
  FIELD_W,
  LEFT_PADDLE_X_MIN,
  MONO_FONT,
  OBSTACLE_A,
  OBSTACLE_B,
  OBSTACLE_H,
  OBSTACLE_W,
  PADDLE_H,
  PADDLE_W,
  RIGHT_PADDLE_X_MIN,
} from "./constants";
import type { Game } from "./game";
import type { GameState } from "./types";

function font(size: number, weight = "700"): string {
  return `${weight} ${size}px ${MONO_FONT}`;
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function glowRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: string,
  alpha: number,
  glow: number,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.fillStyle = color;
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.restore();
}

function glowCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number,
  glow: number,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

interface TextOpts {
  size: number;
  color: string;
  align?: CanvasTextAlign;
  baseline?: CanvasTextBaseline;
  weight?: string;
  glow?: number;
  alpha?: number;
  letterSpacing?: number;
}

function drawText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, opts: TextOpts): void {
  ctx.save();
  ctx.font = font(opts.size, opts.weight ?? "700");
  ctx.fillStyle = opts.color;
  ctx.textAlign = opts.align ?? "left";
  ctx.textBaseline = opts.baseline ?? "alphabetic";
  ctx.globalAlpha = opts.alpha ?? 1;
  if (opts.glow) {
    ctx.shadowColor = opts.color;
    ctx.shadowBlur = opts.glow;
  }
  const spacing = opts.letterSpacing ?? 0;
  if (spacing > 0) {
    drawSpacedText(ctx, text, x, y, spacing, opts.align ?? "left");
  } else {
    ctx.fillText(text, x, y);
  }
  ctx.restore();
}

function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  spacing: number,
  align: CanvasTextAlign,
): void {
  const widths = [...text].map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, text.length - 1);
  let cursor = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = "left";
  for (let i = 0; i < text.length; i++) {
    ctx.fillText(text[i], cursor, y);
    cursor += widths[i] + spacing;
  }
  ctx.textAlign = prevAlign;
}

function drawBackground(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
}

function drawNet(ctx: CanvasRenderingContext2D, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = COLORS.net;
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 16]);
  ctx.beginPath();
  ctx.moveTo(FIELD_W / 2, 0);
  ctx.lineTo(FIELD_W / 2, FIELD_H);
  ctx.stroke();
  ctx.restore();
}

function drawObstacles(ctx: CanvasRenderingContext2D, alpha = 1): void {
  for (const o of [OBSTACLE_A, OBSTACLE_B]) {
    glowRect(ctx, o.x - OBSTACLE_W / 2, o.y - OBSTACLE_H / 2, OBSTACLE_W, OBSTACLE_H, 10, COLORS.obstacle, alpha, 18);
  }
}

function drawPaddles(ctx: CanvasRenderingContext2D, state: GameState, alpha = 1): void {
  glowRect(
    ctx,
    LEFT_PADDLE_X_MIN,
    state.paddles.left.cy - PADDLE_H / 2,
    PADDLE_W,
    PADDLE_H,
    8,
    COLORS.p1,
    alpha,
    22,
  );
  glowRect(
    ctx,
    RIGHT_PADDLE_X_MIN,
    state.paddles.right.cy - PADDLE_H / 2,
    PADDLE_W,
    PADDLE_H,
    8,
    COLORS.p2,
    alpha,
    22,
  );
}

function drawBallWithTrail(ctx: CanvasRenderingContext2D, game: Game, alpha = 1): void {
  const ball = game.state.ball;
  const trail = game.trail;

  if (trail.length > 1 && !ball.held) {
    const n = trail.length;
    for (let i = 0; i < n - 1; i++) {
      const t = i / (n - 1); // 0 = oldest, 1 = newest
      const p = trail[i];
      const q = trail[i + 1];
      const width = Math.max(0.6, BALL_RADIUS * 1.5 * t);
      const segAlpha = alpha * Math.pow(t, 1.4) * 0.85;
      ctx.save();
      ctx.globalAlpha = segAlpha;
      ctx.strokeStyle = COLORS.ball;
      ctx.shadowColor = COLORS.ball;
      ctx.shadowBlur = 10 * t;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  glowCircle(ctx, ball.x, ball.y, BALL_RADIUS, COLORS.ball, alpha, 16);
}

function drawHUD(ctx: CanvasRenderingContext2D, state: GameState): void {
  const p1 = String(state.score.p1).padStart(2, "0");
  const p2 = String(state.score.p2).padStart(2, "0");
  drawText(ctx, p1, 520, 40, { size: 76, color: COLORS.textPrimary, align: "center", baseline: "top", glow: 10 });
  drawText(ctx, p2, 760, 40, { size: 76, color: COLORS.textPrimary, align: "center", baseline: "top", glow: 10 });

  const label = state.mode === "solo" ? "SOLO" : "VERSUS";
  drawText(ctx, label, 24, 22, {
    size: 16,
    color: COLORS.textSecondary,
    align: "left",
    baseline: "top",
    letterSpacing: 4,
    weight: "400",
  });

  if (state.muted) {
    drawText(ctx, "MUTED", FIELD_W - 24, 22, {
      size: 14,
      color: COLORS.textSecondary,
      align: "right",
      baseline: "top",
      letterSpacing: 3,
      weight: "400",
    });
  }
}

function drawCountdownOverlay(ctx: CanvasRenderingContext2D, state: GameState): void {
  const progress = 1 - state.countdownTicks / COUNTDOWN_TICKS;
  const radius = BALL_RADIUS + progress * 46;
  const alpha = Math.max(0, 1 - progress);
  ctx.save();
  ctx.globalAlpha = alpha * 0.8;
  ctx.strokeStyle = COLORS.ball;
  ctx.shadowColor = COLORS.ball;
  ctx.shadowBlur = 14;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(FIELD_W / 2, FIELD_H / 2, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  glowCircle(ctx, FIELD_W / 2, FIELD_H / 2, BALL_RADIUS, COLORS.ball, 1, 20);
}

function drawMenuList(
  ctx: CanvasRenderingContext2D,
  items: string[],
  selected: number,
  centerX: number,
  startY: number,
  lineHeight: number,
  size: number,
  accentColor: string,
): void {
  items.forEach((label, i) => {
    const y = startY + i * lineHeight;
    const isSelected = i === selected;
    const color = isSelected ? accentColor : COLORS.textSecondary;
    if (isSelected) {
      drawText(ctx, "▸", centerX - ctx.measureText(label).width / 2 - 190, y, {
        size,
        color: accentColor,
        align: "center",
        baseline: "middle",
        glow: 14,
      });
      drawText(ctx, "◂", centerX + ctx.measureText(label).width / 2 + 190, y, {
        size,
        color: accentColor,
        align: "center",
        baseline: "middle",
        glow: 14,
      });
    }
    drawText(ctx, label, centerX, y, {
      size,
      color,
      align: "center",
      baseline: "middle",
      letterSpacing: 6,
      weight: isSelected ? "700" : "400",
      glow: isSelected ? 14 : 0,
    });
  });
}

function drawTitleScreen(ctx: CanvasRenderingContext2D, game: Game): void {
  const dimState = game.state;
  ctx.save();
  drawObstacles(ctx, 0.16);
  drawNet(ctx, 0.35);
  drawPaddles(ctx, dimState, 0.3);
  glowCircle(ctx, FIELD_W / 2, FIELD_H / 2, BALL_RADIUS, COLORS.ball, 0.3, 12);
  ctx.restore();

  drawText(ctx, "CAROM", FIELD_W / 2, 250, {
    size: 96,
    color: COLORS.p1,
    align: "center",
    baseline: "alphabetic",
    letterSpacing: 14,
    glow: 28,
  });

  drawText(ctx, "NEON PADDLE DUEL", FIELD_W / 2, 300, {
    size: 22,
    color: COLORS.textSecondary,
    align: "center",
    baseline: "alphabetic",
    letterSpacing: 8,
    weight: "400",
  });

  drawMenuList(ctx, ["SOLO", "VERSUS", "HOW TO PLAY"], game.state.titleIndex, FIELD_W / 2, 428, 62, 30, COLORS.p1);

  drawText(ctx, "▲ ▼ MOVE      ENTER SELECT      M MUTE", FIELD_W / 2, FIELD_H - 44, {
    size: 15,
    color: COLORS.textSecondary,
    align: "center",
    baseline: "alphabetic",
    letterSpacing: 3,
    weight: "400",
    alpha: 0.8,
  });
}

function drawHowToScreen(ctx: CanvasRenderingContext2D): void {
  drawText(ctx, "HOW TO PLAY", FIELD_W / 2, 120, {
    size: 42,
    color: COLORS.p1,
    align: "center",
    letterSpacing: 8,
    glow: 18,
  });

  const lines = [
    "SOLO:    W / S  OR  ↑ / ↓   MOVES YOUR PADDLE",
    "VERSUS:  P1 USES W / S     P2 USES ↑ / ↓",
    "",
    "SWIPE YOUR PADDLE AS THE BALL ARRIVES TO CURVE IT.",
    "A MOVING PADDLE ADDS SPIN; SPIN BENDS THE BALL'S PATH.",
    "BANK SHOTS OFF THE TWO ORANGE OBSTACLES TO CHANGE THE ANGLE.",
    "",
    "FIRST TO 11 WINS BY 2.",
    "",
    "ESC / P  PAUSE        M  MUTE",
  ];

  let y = 210;
  for (const line of lines) {
    if (line.length > 0) {
      drawText(ctx, line, FIELD_W / 2, y, {
        size: 19,
        color: COLORS.textPrimary,
        align: "center",
        weight: "400",
      });
    }
    y += 34;
  }

  drawText(ctx, "ESC / ENTER  BACK TO MENU", FIELD_W / 2, FIELD_H - 60, {
    size: 15,
    color: COLORS.textSecondary,
    align: "center",
    letterSpacing: 3,
    weight: "400",
    alpha: 0.8,
  });
}

function drawPanel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save();
  ctx.fillStyle = "rgba(11, 14, 20, 0.55)";
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = "#121826";
  ctx.shadowColor = "#000000";
  ctx.shadowBlur = 40;
  roundRectPath(ctx, x, y, w, h, 22);
  ctx.fill();
  ctx.restore();
}

function drawPausedOverlay(ctx: CanvasRenderingContext2D, game: Game): void {
  const w = 460;
  const h = 340;
  const x = FIELD_W / 2 - w / 2;
  const y = FIELD_H / 2 - h / 2;
  drawPanel(ctx, x, y, w, h);

  drawText(ctx, "PAUSED", FIELD_W / 2, y + 76, {
    size: 34,
    color: COLORS.textPrimary,
    align: "center",
    letterSpacing: 8,
    glow: 10,
  });

  drawMenuList(
    ctx,
    ["RESUME", "RESTART", "QUIT TO MENU"],
    game.state.pauseIndex,
    FIELD_W / 2,
    y + 160,
    56,
    24,
    COLORS.p1,
  );
}

function drawMatchOverOverlay(ctx: CanvasRenderingContext2D, game: Game): void {
  const state = game.state;
  const w = 560;
  const h = 400;
  const x = FIELD_W / 2 - w / 2;
  const y = FIELD_H / 2 - h / 2;
  drawPanel(ctx, x, y, w, h);

  const winnerColor = state.winner === "left" ? COLORS.p1 : COLORS.p2;
  const winnerLabel = state.winner === "left" ? "PLAYER ONE WINS" : "PLAYER TWO WINS";

  drawText(ctx, "MATCH OVER", FIELD_W / 2, y + 62, {
    size: 18,
    color: COLORS.textSecondary,
    align: "center",
    letterSpacing: 6,
    weight: "400",
  });

  drawText(ctx, winnerLabel, FIELD_W / 2, y + 122, {
    size: 40,
    color: winnerColor,
    align: "center",
    letterSpacing: 4,
    glow: 20,
  });

  drawText(ctx, `${state.score.p1}   —   ${state.score.p2}`, FIELD_W / 2, y + 182, {
    size: 44,
    color: COLORS.textPrimary,
    align: "center",
    letterSpacing: 4,
  });

  drawMenuList(ctx, ["PLAY AGAIN", "MENU"], state.matchOverIndex, FIELD_W / 2, y + 260, 52, 24, COLORS.p1);
}

export function render(ctx: CanvasRenderingContext2D, game: Game): void {
  const state = game.state;
  drawBackground(ctx);

  switch (state.screen) {
    case "title":
      drawTitleScreen(ctx, game);
      break;

    case "howto":
      drawHowToScreen(ctx);
      break;

    case "countdown":
    case "playing":
    case "paused": {
      drawNet(ctx);
      drawObstacles(ctx);
      drawPaddles(ctx, state);
      drawBallWithTrail(ctx, game);
      drawHUD(ctx, state);
      if (state.screen === "countdown") drawCountdownOverlay(ctx, state);
      if (state.screen === "paused") drawPausedOverlay(ctx, game);
      break;
    }

    case "matchover": {
      drawNet(ctx, 0.5);
      drawObstacles(ctx, 0.5);
      drawPaddles(ctx, state, 0.5);
      drawHUD(ctx, state);
      drawMatchOverOverlay(ctx, game);
      break;
    }
  }
}
