import {
  GHOST,
  LOSE_SCREEN,
  ORANGE,
  PLAYER,
  STRAWBERRY,
  WIN_SCREEN,
  type GhostVariant,
  type Rect,
} from './sprites';

/**
 * Pac-Mania — a faithful TypeScript port of the original Java/AWT game
 * (`Personal Data/Personal Projects/Pac-Mania/Game.java`). Pac-Man feeds
 * oranges to a descending fleet of ghosts (they're allergic) while dodging
 * the strawberries they drop (he's allergic). Three levels, each faster and
 * more trigger-happy than the last.
 *
 * Kept from the original, on purpose: the 800×600 field, the 25 fps fixed
 * tick, the sprite pixel art (sprites.ts is generated from the Java draw()
 * calls), the ghost march (+1 px/frame, snap back 30 px and drop every 30th
 * frame), per-ghost strawberry odds (1/1300 → 1/1000 → 1/700), the drop speeds
 * (5 → 9 → 13), and the "Pac-Man keeps gliding until you reverse" controls.
 *
 * Added for the web: a title state (so the game doesn't start behind the modal
 * opening), and restart after a win/loss (the Java window just sat there).
 */

export const WIDTH = 800;
export const HEIGHT = 600;
export const FRAME_MS = 1000 / 25;

const PACMAN_START_X = 380;
const PACMAN_Y = 500;
const GHOSTS_X = 50;
const GHOSTS_Y = 50;
const COLS = 12;
const ROWS = 5;
const SPACING = 60;
const LEVEL_TEXT_X = 820;
const LEVEL_TEXT_Y = 35;

// java.awt.Color constants used by the original.
const GHOST_COLORS: Record<GhostVariant, string> = {
  red: '#ff0000',
  orange: '#ffc800',
  pink: '#ffafaf',
  cyan: '#00ffff',
};
const VARIANTS: readonly GhostVariant[] = ['red', 'orange', 'pink', 'cyan'];

const LEVEL_TITLES = ['Pac-Mania!', 'Level 2!', 'Final Level!'] as const;
/** Strawberry odds: one in N per ghost per frame. */
const DROP_ODDS = [1300, 1000, 700] as const;
/** Ghost drop distance each 30th frame (Java's static `speed_enemies_y`). */
const DROP_Y = [5, 9, 13] as const;

type Ghost = { x: number; y: number; variant: GhostVariant };
type Point = { x: number; y: number };

export type Status = 'title' | 'playing' | 'won' | 'lost';

export type GameState = {
  status: Status;
  level: 0 | 1 | 2;
  frame: number;
  pacX: number;
  pacSpeed: number;
  ghosts: Ghost[];
  oranges: Point[];
  strawberries: Point[];
  levelTextX: number;
};

function spawnGhosts(level: 0 | 1 | 2): Ghost[] {
  const ghosts: Ghost[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      // Level 1 hand-placed its 60 ghosts in a diagonal colour stripe; level 2
      // cycles colours per column; the final level picks them at random.
      const idx =
        level === 0
          ? (row + col) % 4
          : level === 1
            ? (row * COLS + col) % 4
            : Math.floor(Math.random() * 4);
      ghosts.push({
        x: GHOSTS_X + col * SPACING,
        y: GHOSTS_Y + row * SPACING,
        variant: VARIANTS[idx] ?? 'red',
      });
    }
  }
  return ghosts;
}

export function createGame(): GameState {
  return {
    status: 'title',
    level: 0,
    frame: 0,
    pacX: PACMAN_START_X,
    pacSpeed: 0,
    ghosts: spawnGhosts(0),
    oranges: [],
    strawberries: [],
    levelTextX: LEVEL_TEXT_X,
  };
}

export function start(s: GameState) {
  Object.assign(s, createGame(), { status: 'playing' satisfies Status });
}

export function steer(s: GameState, dir: -1 | 1) {
  if (s.status !== 'playing') return;
  s.pacSpeed = dir * 10;
}

export function fire(s: GameState) {
  if (s.status !== 'playing') return;
  s.oranges.push({ x: s.pacX, y: PACMAN_Y });
}

// ---- collision boxes, verbatim from the Java collidesWith() methods ----

const overlaps = (
  aL: number, aR: number, aT: number, aB: number,
  bL: number, bR: number, bT: number, bB: number,
) => aR >= bL && aL <= bR && aB >= bT && aT <= bB;

const ghostHitsOrange = (g: Ghost, o: Point) =>
  overlaps(g.x - 15, g.x + 24, g.y, g.y + 39, o.x - 6, o.x + 24, o.y, o.y + 21);

const ghostHitsPac = (g: Ghost, pacX: number) =>
  overlaps(g.x - 15, g.x + 24, g.y, g.y + 39, pacX - 15, pacX + 24, PACMAN_Y, PACMAN_Y + 42);

const berryHitsPac = (b: Point, pacX: number) =>
  overlaps(b.x - 9, b.x + 12, b.y, b.y + 21, pacX - 15, pacX + 24, PACMAN_Y, PACMAN_Y + 42);

function hasLost(s: GameState) {
  return (
    s.ghosts.some((g) => ghostHitsPac(g, s.pacX) || g.y + 10 > HEIGHT) ||
    s.strawberries.some((b) => berryHitsPac(b, s.pacX))
  );
}

/** Advance one 25 fps tick. */
export function tick(s: GameState) {
  if (s.status !== 'playing') return;
  s.frame++;

  // Pac-Man glides and wraps around the screen edges.
  s.pacX += s.pacSpeed;
  if (s.pacX < -25) s.pacX = WIDTH - 5;
  if (s.pacX > WIDTH) s.pacX = -10;

  // Level banner scrolls right-to-left on a loop.
  s.levelTextX -= 10;
  if (s.levelTextX === -1000) s.levelTextX = LEVEL_TEXT_X;

  for (let i = s.oranges.length - 1; i >= 0; i--) {
    const o = s.oranges[i];
    if (!o) continue;
    o.y -= 10;
    if (o.y < 0) s.oranges.splice(i, 1);
  }

  const snap = s.frame % 30 === 0;
  const odds = DROP_ODDS[s.level];
  for (let i = 0; i < s.ghosts.length; i++) {
    const g = s.ghosts[i];
    if (!g) continue;
    g.x += 1;
    if (snap) {
      g.x -= 30;
      g.y += DROP_Y[s.level];
    }
    if (Math.floor(Math.random() * odds) === 1) {
      s.strawberries.push({ x: g.x, y: g.y });
    }
    const hit = s.oranges.findIndex((o) => ghostHitsOrange(g, o));
    if (hit !== -1) {
      s.ghosts.splice(i, 1);
      s.oranges.splice(hit, 1);
      i--;
    }
  }

  for (let i = s.strawberries.length - 1; i >= 0; i--) {
    const b = s.strawberries[i];
    if (!b) continue;
    b.y += 10;
    if (b.y > HEIGHT) s.strawberries.splice(i, 1);
  }

  if (hasLost(s)) {
    s.status = 'lost';
    return;
  }

  if (s.ghosts.length === 0) {
    if (s.level === 2) {
      s.status = 'won';
      return;
    }
    s.level = s.level === 0 ? 1 : 2;
    s.ghosts = spawnGhosts(s.level);
    s.oranges = [];
    s.strawberries = [];
    s.levelTextX = LEVEL_TEXT_X;
  }
}

// ---- rendering ----

function paint(ctx: CanvasRenderingContext2D, rects: readonly Rect[], ox: number, oy: number) {
  for (const [x, y, w, h, fill] of rects) {
    ctx.fillStyle = fill;
    ctx.fillRect(ox + x, oy + y, w, h);
  }
}

function paintGhost(ctx: CanvasRenderingContext2D, g: Ghost) {
  const body = GHOST_COLORS[g.variant];
  for (const [x, y, w, h, fill, only] of GHOST) {
    if (only !== null && only !== g.variant) continue;
    ctx.fillStyle = fill === 'body' ? body : fill;
    ctx.fillRect(g.x + x, g.y + y, w, h);
  }
}

function text(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, color: string) {
  ctx.fillStyle = color;
  ctx.font = '30px Arial, Helvetica, sans-serif';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

export function render(ctx: CanvasRenderingContext2D, s: GameState) {
  if (s.status === 'won') {
    paint(ctx, WIN_SCREEN, 0, 0);
    text(ctx, 'NICE ONE!', 290, 440, '#000000');
    return;
  }
  if (s.status === 'lost') {
    paint(ctx, LOSE_SCREEN, 0, 0);
    text(ctx, 'TRY AGAIN!', 290, 450, '#ffffff');
    return;
  }

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  paint(ctx, PLAYER, s.pacX, PACMAN_Y);
  for (const g of s.ghosts) paintGhost(ctx, g);
  for (const o of s.oranges) paint(ctx, ORANGE, o.x, o.y);
  for (const b of s.strawberries) paint(ctx, STRAWBERRY, b.x, b.y);
  text(ctx, LEVEL_TITLES[s.level], s.levelTextX, LEVEL_TEXT_Y, '#ffffff');
}
