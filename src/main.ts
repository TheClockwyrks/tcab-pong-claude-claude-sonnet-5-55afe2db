import { AudioEngine } from "./audio";
import { installCaromApi } from "./api";
import { FIELD_H, FIELD_W } from "./constants";
import { Game } from "./game";
import { renderDebugOverlay } from "./overlay";
import { render } from "./render";

const canvas = document.getElementById("game") as HTMLCanvasElement;
const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
if (!ctx) throw new Error("2D canvas context is unavailable");

const game = new Game();
const audio = new AudioEngine();

let debugOverlayOn = false;

game.onEvent = (event) => {
  if (!game.state.muted) audio.play(event);
};

// ---- Responsive letterboxed canvas, per specs/overview.md -----------------

function resize(): void {
  const dpr = window.devicePixelRatio || 1;
  const availW = window.innerWidth;
  const availH = window.innerHeight;
  const scale = Math.min(availW / FIELD_W, availH / FIELD_H);
  const cssW = FIELD_W * scale;
  const cssH = FIELD_H * scale;

  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  canvas.width = Math.max(1, Math.round(cssW * dpr));
  canvas.height = Math.max(1, Math.round(cssH * dpr));

  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
}

window.addEventListener("resize", resize);
resize();

// ---- Input ------------------------------------------------------------

const GAME_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "KeyW",
  "KeyS",
  "Enter",
  "Space",
  "Escape",
  "KeyP",
  "KeyM",
]);

function onUserGesture(): void {
  audio.resume();
}

window.addEventListener(
  "keydown",
  (e) => {
    if (e.code === "Backquote") {
      debugOverlayOn = !debugOverlayOn;
      e.preventDefault();
      return;
    }
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    onUserGesture();
    game.keyDown(e.code);
  },
  { passive: false },
);

window.addEventListener("keyup", (e) => {
  if (GAME_KEYS.has(e.code)) e.preventDefault();
  game.keyUp(e.code);
});

window.addEventListener("pointerdown", onUserGesture);

// ---- Main loop ----------------------------------------------------------

installCaromApi(game, onUserGesture);

const accumulator = { value: 0 };
let lastTime: number | null = null;

function frame(now: number): void {
  if (lastTime === null) lastTime = now;
  let dt = (now - lastTime) / 1000;
  lastTime = now;
  // Guard against huge dt after a tab was backgrounded.
  if (dt > 0.25) dt = 0.25;

  game.advanceRealTime(dt, accumulator);

  render(ctx, game);
  if (debugOverlayOn) renderDebugOverlay(ctx, game);

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
