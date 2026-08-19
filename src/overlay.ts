// The read-only debug overlay, toggled with backtick. Draws over the running
// game; never changes gameplay. See specs/instrumentation.md.
import { MONO_FONT } from "./constants";
import type { Game } from "./game";

export function renderDebugOverlay(ctx: CanvasRenderingContext2D, game: Game): void {
  const s = game.state;
  const ball = s.ball;
  const speed = Math.hypot(ball.vx, ball.vy);

  const lines = [
    `screen: ${s.screen}   mode: ${s.mode}`,
    `score: p1=${s.score.p1} p2=${s.score.p2}   winner: ${s.winner ?? "-"}`,
    `ball: x=${ball.x.toFixed(1)} y=${ball.y.toFixed(1)} vx=${ball.vx.toFixed(1)} vy=${ball.vy.toFixed(1)}`,
    `      speed=${speed.toFixed(1)} spin=${ball.spin.toFixed(1)} held=${ball.held}`,
    `paddle.left:  cy=${s.paddles.left.cy.toFixed(1)} vy=${s.paddles.left.vy.toFixed(1)}`,
    `paddle.right: cy=${s.paddles.right.cy.toFixed(1)} vy=${s.paddles.right.vy.toFixed(1)}`,
    `simTime: ${s.simTime.toFixed(3)}   autoStep: ${game.autoStep}`,
  ];

  const pad = 10;
  const lineH = 16;
  const w = 400;
  const h = pad * 2 + lineH * lines.length;

  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = "#000000";
  ctx.fillRect(8, 8, w, h);
  ctx.strokeStyle = "#3a4358";
  ctx.lineWidth = 1;
  ctx.strokeRect(8.5, 8.5, w, h);

  ctx.globalAlpha = 1;
  ctx.fillStyle = "#7ee6ff";
  ctx.font = `12px ${MONO_FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  lines.forEach((line, i) => {
    ctx.fillText(line, 8 + pad, 8 + pad + i * lineH);
  });
  ctx.restore();
}
