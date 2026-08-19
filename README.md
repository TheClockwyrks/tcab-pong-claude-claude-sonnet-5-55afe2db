# Carom

A neon, top-down paddle duel for the browser. Two paddles face each other
across a dark field while a ball ricochets between them, off the top and
bottom walls, and off a pair of fixed obstacles in the middle of the field.
Curving your paddle's motion at the moment of contact puts spin on the ball,
bending its flight afterward — Carom is a duel of angles and bank shots, not
just blocking.

Built with plain TypeScript and Canvas 2D, bundled with Vite. No backend, no
accounts, no network calls at runtime — everything needed to play is in the
static bundle.

## Install

```sh
npm ci
```

## Develop

```sh
npm run dev
```

Starts a local dev server (Vite) with hot reload at the printed URL.

## Build

```sh
npm run build
```

Produces the static production build in `dist/`. Serve that directory as-is
from any static file server (`npm run preview`, or any static host) — it is
self-contained and needs no server-side logic.

## Controls

Keyboard only.

- **Menus:** `Up`/`Down` or `W`/`S` move the selection, `Enter`/`Space`
  confirms, `Esc` goes back.
- **Solo** (vs. the AI): move your paddle (left) with `W`/`S` or `Up`/`Down`.
- **Versus** (two players, one keyboard): player one moves the left paddle
  with `W`/`S`; player two moves the right paddle with `Up`/`Down`.
- `Esc` or `P` pauses at any time. `M` toggles mute (works on any screen).
- Backtick (`` ` ``) toggles a read-only debug overlay showing live
  simulation state.

Swipe your paddle as the ball arrives — a moving paddle imparts spin, curving
the ball's path after it leaves the paddle, on top of and after any wall or
obstacle bounce. Bank shots off the two orange obstacles to open up angles the
opponent doesn't expect. First to 11 points wins, by a margin of at least 2.

## Automation / debugging

The game exposes `window.__carom`, a small API for scripting and inspecting
the game deterministically (start a match, pose the ball and paddles, step
the simulation tick-by-tick, read back a full state snapshot). See
`specs/instrumentation.md` for the full surface.

## Project layout

- `src/constants.ts` — field geometry, physics constants, palette.
- `src/types.ts` — the game state shape.
- `src/rng.ts` — the seedable PRNG behind all randomness.
- `src/sim.ts` — the deterministic, render-free physics core (fixed 120 Hz
  timestep): paddle/ball motion, collision, spin, scoring.
- `src/ai.ts` — the Solo AI opponent.
- `src/game.ts` — the game/menu state machine, input handling, and the
  driver-control semantics the debug API relies on.
- `src/audio.ts` — synthesized sound effects (Web Audio API, no audio files).
- `src/render.ts` — all Canvas 2D drawing.
- `src/overlay.ts` — the debug overlay.
- `src/api.ts` — installs `window.__carom`.
- `src/main.ts` — wires it all together: canvas sizing, the render loop, and
  keyboard input.

## Proof of implementation

`proof/` holds screenshots and a short clip evidencing the build runs and its
called-out features work, captured from the built game with Playwright — see
`specs/proof.md`.
