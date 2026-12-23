import { gsap } from 'gsap';

/* =============================================================================
   The jukebox's light show: the speaker panel at the bottom of the cabinet and
   the dance floor under it react to the same song. One gsap.ticker callback
   draws both canvases. It runs only while one of them is on screen, and draws
   every second frame while idle. The stage reports when either canvas is
   on screen (lib/useInViewport.ts) through `setVisible`.

   Ported as they are from the design's logic: `panes()`, `glow()`, `drawSpk()`
   and `drawFloor()`. Don't speed it up: the idle cycle is 3.4 s and the lights
   land on every second note, on purpose.
   ========================================================================== */

/** off: the opening, before the room wakes. idle: a slow breath. play: the song. hit / flop: the verdict. */
export type LightMode = 'off' | 'idle' | 'play' | 'hit' | 'flop';

type Pane = { x: CanvasRenderingContext2D; w: number; h: number };
/** One floor tile: its four corners, row, column (from the middle), lit or dark square, glow and glow color. */
type Tile = { p: readonly number[]; r: number; c: number; on: boolean; g: number; k: number };
type FloorPane = Pane & { pool: HTMLCanvasElement | null; tiles: Tile[]; fade: CanvasGradient | null };
type Ring = { r: number; c: string };
/** A flash from Play all: strength, hit or flop, and where across the panel (−1 to 1). */
type Kick = { a: number; up: boolean; u: number };

/** The bars around the speaker sample these levels. */
const LEVELS = 57;
/** Pixel ratio cap: the canvases are soft glows, not text. */
const MAX_DPR = 1.5;
/** The song's notes are 0.24 s apart; the lights land on every second one. */
const BEAT = 0.48;
/** After the first rush of a hit, every third note. */
const HIT_BEAT = 0.72;
/** One slow breath while nothing plays. */
const IDLE_CYCLE = 3.4;
/** How dark the floor is before the room wakes. */
const FLOOR_OFF = 0.16;

const BAR_COLORS = ['#ffc445', '#ffe9c4', '#ff7d94', '#ffe9c4'] as const;
const RING_COLORS = ['#ffc445', '#ff7d94', '#7da3ff'] as const;
const TILE_COLORS = ['#ffc445', '#ff5d7a', '#5b8cff'] as const;
/** The speaker, outside in: radius as a share of the cone's, and color. */
const BULLSEYE = [
  [0.98, '#ffc445'],
  [0.88, '#000'],
  [0.68, '#ff5d7a'],
  [0.59, '#000'],
  [0.4, '#5b8cff'],
  [0.31, '#000'],
  [0.15, '#fff'],
] as const;
/** The machine's glow on the floor: color, center and radius as shares of the width. */
const POOLS = [
  ['#ff5d7a', 0.5, 0.36],
  ['#ffab1f', 0.3, 0.2],
  ['#5b8cff', 0.7, 0.2],
] as const;

const at = (list: readonly number[], i: number): number => list[i] ?? 0;

export class LightShow {
  private spkCanvas: HTMLCanvasElement | null = null;
  private floorCanvas: HTMLCanvasElement | null = null;
  private spk: Pane | null = null;
  private flr: FloorPane | null = null;
  private calm = false;
  private lv: number[] = [];
  private rings: Ring[] = [];
  private kk: Kick | null = null;
  private mode: LightMode = 'off';
  private modeAt = 0;
  private beatNo = -1;
  private fd = FLOOR_OFF;
  private odd = false;
  private lampAt = 0;
  private attached = false;
  private seen = true;
  private ticking = false;

  /* ---- Lifecycle ---------------------------------------------------------- */

  /** Under reduced motion the panels hold one still frame, lit at 62%. */
  attach(spk: HTMLCanvasElement, floor: HTMLCanvasElement, calm: boolean): void {
    this.spkCanvas = spk;
    this.floorCanvas = floor;
    this.calm = calm;
    this.lv = new Array<number>(LEVELS).fill(calm ? 0.62 : 0);
    this.rings = [];
    this.kk = null;
    this.fd = FLOOR_OFF;
    this.mode = 'off';
    this.modeAt = performance.now();
    this.attached = true;
    this.measure();
    this.lamps();
  }

  detach(): void {
    this.sleep();
    this.attached = false;
    this.spkCanvas = null;
    this.floorCanvas = null;
    this.spk = null;
    this.flr = null;
  }

  /** Whether the speaker panel or the floor is on screen. The loop runs only while one is. */
  setVisible(v: boolean): void {
    this.seen = v;
    if (v) this.lamps();
    else this.sleep();
  }

  /** Switch mood. The beat counts from now. */
  show(m: LightMode): void {
    this.mode = m;
    this.modeAt = performance.now();
    this.beatNo = -1;
    this.lamps();
  }

  isOff(): boolean {
    return this.mode === 'off';
  }

  /** A flash for one record during Play all, placed by its share of the rack (0 to 1). */
  kick(up: boolean, share: number): void {
    this.kk = { a: 1, up, u: share * 2 - 1 };
  }

  /* ---- Sizes (panes) ---------------------------------------------------------- */

  /** Size both canvases to their boxes, rebuild the floor's tiles and glow, and draw a frame. */
  measure(): void {
    const d = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    if (this.spkCanvas && !this.same(this.spkCanvas, this.spk)) this.spk = this.pane(this.spkCanvas, d);
    if (this.floorCanvas && !this.same(this.floorCanvas, this.flr)) {
      const p = this.pane(this.floorCanvas, d);
      this.flr = p ? { ...p, pool: null, tiles: [], fade: null } : null;
    }
    const f = this.flr;
    if (f && f.w && f.h >= 8) {
      f.pool = this.pool(f);
      f.tiles = this.tiles(f);
    }
    this.drawSpk(0);
    // The still frame is fully lit; with motion, keep the room's current level.
    this.drawFloor(0, this.calm ? 1 : this.fd);
  }

  private same(c: HTMLCanvasElement, was: Pane | null): boolean {
    return !!was && was.w === c.clientWidth && was.h === c.clientHeight;
  }

  /** A fresh 2D context for the canvas's current box, at the capped pixel ratio. */
  private pane(c: HTMLCanvasElement, d: number): Pane | null {
    const w = c.clientWidth;
    const h = c.clientHeight;
    c.width = Math.round(w * d);
    c.height = Math.round(h * d);
    const x = c.getContext('2d');
    if (!x) return null;
    x.setTransform(d, 0, 0, d, 0, 0);
    return { x, w, h };
  }

  /** The machine's glow, drawn once at quarter size and stretched over the floor. */
  private pool(f: Pane): HTMLCanvasElement | null {
    const g = document.createElement('canvas');
    g.width = Math.round(f.w / 4);
    g.height = Math.round(f.h / 4);
    const y = g.getContext('2d');
    if (!y) return null;
    y.scale(1 / 4, 1 / 4);
    for (const [c, u, r] of POOLS) {
      y.save();
      y.translate(f.w * u, 0);
      y.scale(1, (f.h * 0.95) / (f.w * r));
      const q = y.createRadialGradient(0, 0, 0, 0, 0, f.w * r);
      q.addColorStop(0, `${c}cc`);
      q.addColorStop(1, `${c}00`);
      y.fillStyle = q;
      y.globalCompositeOperation = 'lighter';
      y.fillRect(-f.w * r, 0, f.w * r * 2, f.w * r);
      y.restore();
    }
    return g;
  }

  /** A checkerboard in perspective: nine rows toward a horizon above the panel. */
  private tiles(f: Pane): Tile[] {
    const tw = f.w > 700 ? 150 : 92;
    const H = f.h;
    const yh = -0.9 * H;
    const yb = 1.06 * H;
    const Y = (z: number) => yh + (yb - yh) / z;
    const X = (c: number, z: number) => f.w / 2 + (c * tw) / z;
    const n = Math.ceil(((f.w / 2) * 2.18) / tw) + 1;
    const out: Tile[] = [];
    for (let r = 0; r < 9; r++) {
      const a = 1 + r * 0.131;
      const b = a + 0.131;
      for (let c = -n; c < n; c++) {
        const p = [X(c, a), Y(a), X(c + 1, a), Y(a), X(c + 1, b), Y(b), X(c, b), Y(b)];
        if (Math.max(at(p, 2), at(p, 4)) < 0 || Math.min(at(p, 0), at(p, 6)) > f.w) continue;
        out.push({ p, r: 8 - r, c: c + 0.5, on: ((r + c) & 1) === 1, g: 0, k: 0 });
      }
    }
    return out;
  }

  /* ---- The loop (glow) ------------------------------------------------------------ */

  private lamps(): void {
    if (this.calm || this.ticking || !this.attached || !this.seen) return;
    this.ticking = true;
    this.lampAt = performance.now();
    gsap.ticker.add(this.frame);
  }

  private sleep(): void {
    if (!this.ticking) return;
    this.ticking = false;
    gsap.ticker.remove(this.frame);
  }

  private frame = (): void => {
    const now = performance.now();
    const K = this.kk;
    // While idle, draw every second frame.
    if (this.mode === 'idle' && !(K && K.a > 0.05)) {
      this.odd = !this.odd;
      if (this.odd) return;
    }
    const dt = Math.min(0.06, (now - this.lampAt) / 1000);
    const t = now / 1000;
    const m = this.mode;
    const s = (now - this.modeAt) / 1000;
    this.lampAt = now;
    const step = m === 'hit' && s > 1.8 ? HIT_BEAT : BEAT;
    const bn =
      m === 'play' || m === 'hit' ? Math.floor(s / step) : m === 'idle' ? Math.floor(t / IDLE_CYCLE) : -1;
    const fr = m === 'idle' ? (t / IDLE_CYCLE) % 1 : (s / step) % 1;
    const env = m === 'play' || m === 'hit' ? Math.exp(-4.5 * fr) : 0;
    if (K) K.a *= Math.exp(-9 * dt);
    const fresh = bn !== this.beatNo;
    this.beatNo = bn;

    for (let i = 0; i < LEVELS; i++) {
      const u = (i - 28) / 28;
      const a = Math.abs(u);
      let to = 0;
      if (m === 'idle') to = 0.44 + 0.3 * Math.sin(t * 1.2 - a * 5.2) + 0.06 * Math.sin(t * 2 + i * 1.3);
      else if (m === 'play') to = 0.2 + (0.25 + 0.75 * Math.abs(Math.sin(i * 1.93 + bn * 2.4))) * (0.25 + 0.75 * env);
      else if (m === 'hit')
        to =
          s < 1.8
            ? 0.72 + 0.28 * Math.sin(t * 8.5 - a * 9)
            : 0.25 + (0.3 + 0.6 * Math.abs(Math.sin(i * 1.37 + bn * 1.9))) * (0.3 + 0.6 * env);
      else if (m === 'flop') to = s < 2.3 ? 0.02 : 0.3;
      if (K && K.a > 0.05) to = Math.max(to, K.a * Math.exp(-((u - K.u) ** 2) * 26));
      const v = at(this.lv, i);
      this.lv[i] = v + (to - v) * Math.min(1, dt * (m === 'flop' ? 2.4 : to > v ? 14 : 5.5));
    }
    if (m === 'flop' && s > 4) this.show('idle');
    if (fresh && bn >= 0) this.rings.push({ r: 0, c: m === 'idle' ? '#ffc445' : RING_COLORS[bn % 3] ?? '#ffc445' });
    this.rings = this.rings.filter((q) => {
      q.r += dt * (m === 'idle' ? 0.27 : 0.55);
      return q.r < 1;
    });
    this.drawSpk(m === 'idle' ? 0.35 * Math.max(0, Math.sin(t * 1.848)) : env + (K ? K.a * 0.6 : 0));

    const f = this.flr;
    if (!f || !f.tiles.length) return;
    for (const q of f.tiles) {
      q.g *= Math.exp(-(m === 'idle' ? 1.1 : m === 'flop' ? 3.6 : 2.1) * dt);
      const d = Math.hypot(q.c * 0.62, q.r * 0.9);
      const ab = Math.round(Math.abs(q.c) + 0.5);
      if (m === 'idle') {
        if (Math.random() < dt * 0.034) {
          q.g = 0.62;
          q.k = Math.floor(Math.random() * 3);
        }
      } else if (fresh && m === 'play') {
        if ((q.r * 2 + ab * 3 + bn * 2) % 5 === 0) {
          q.g = 0.85;
          q.k = (bn + ab + q.r) % 3;
        }
      } else if (m === 'hit') {
        // A wave of light crosses the floor, then the tiles keep the beat.
        const w = (s * 5.5) % 11;
        if (s < 3.8 ? Math.abs(d - w) < 0.9 : fresh && (q.r * 2 + ab * 3 + bn * 2) % 7 === 0) {
          q.g = s < 3.8 ? 1 : 0.6;
          q.k = s < 2 ? 0 : (bn + ab) % 3;
        }
      }
      if (K && K.a > 0.6 && Math.abs(q.c / (f.w / 300) - K.u * 3.4) < 0.5) {
        q.g = 0.85;
        q.k = K.up ? 0 : 2;
      }
    }
    const dim =
      m === 'flop'
        ? s < 2.3
          ? Math.max(FLOOR_OFF, 1 - s * 1.6)
          : Math.min(1, FLOOR_OFF + (s - 2.3) * 0.5)
        : m === 'off'
          ? FLOOR_OFF
          : 1;
    this.fd += (dim - this.fd) * Math.min(1, dt * 6);
    this.drawFloor(t, this.fd);
  };

  /* ---- Drawing ------------------------------------------------------------------------ */

  /** The speaker: light bars spreading out from a bullseye, rings pulsing outward on the beat. */
  private drawSpk(env: number): void {
    const S = this.spk;
    if (!S || !S.w) return;
    const { x, w, h } = S;
    const cx = w / 2;
    const cy = h * 0.66;
    const R0 = h * 0.52;
    const cool = this.mode === 'flop';
    const N = w < 420 ? 15 : w < 800 ? 25 : 37;
    x.clearRect(0, 0, w, h);
    x.fillStyle = '#4a0b1d';
    x.fillRect(0, 0, w, h);
    x.lineCap = 'round';
    for (let i = 0; i < N; i++) {
      const v = at(this.lv, Math.round((i / (N - 1)) * 56));
      // Each bar aims at a point walked along the panel's left, top and right edges.
      const q = ((i + 0.5) / N) * (2 * cy + w);
      const ex = q < cy ? 0 : q > cy + w ? w : q - cy;
      const ey = q < cy ? cy - q : q > cy + w ? q - cy - w : 0;
      const d = Math.hypot(ex - cx, ey - cy);
      const ca = (ex - cx) / d;
      const sa = (ey - cy) / d;
      const far = d + 8;
      const L = R0 + (far - R0) * Math.max(0, Math.min(1, v));
      x.lineWidth = i % 4 ? 3.4 : 6;
      x.strokeStyle = '#7d2039';
      x.beginPath();
      x.moveTo(cx + ca * R0, cy + sa * R0);
      x.lineTo(cx + ca * far, cy + sa * far);
      x.stroke();
      if (v > 0.03) {
        x.strokeStyle = cool ? '#7da3ff' : (BAR_COLORS[i % 4] ?? '#ffc445');
        x.beginPath();
        x.moveTo(cx + ca * R0, cy + sa * R0);
        x.lineTo(cx + ca * L, cy + sa * L);
        x.stroke();
        x.fillStyle = '#fff';
        x.beginPath();
        x.arc(cx + ca * L, cy + sa * L, i % 4 ? 2.6 : 4, 0, 6.3);
        x.fill();
      }
    }
    for (const q of this.rings) {
      x.globalAlpha = 0.75 * (1 - q.r) ** 1.5;
      x.strokeStyle = q.c;
      x.lineWidth = 5;
      x.beginPath();
      x.arc(cx, cy, R0 + q.r * w * 0.5, 0, 6.3);
      x.stroke();
    }
    x.globalAlpha = 1;
    const k = 1 + 0.09 * env;
    for (const [r, c] of BULLSEYE) {
      x.fillStyle = c;
      x.beginPath();
      x.arc(cx, cy, R0 * r * k, 0, 6.3);
      x.fill();
    }
  }

  /** The floor: gray squares, lit tiles, the machine's glow reflected, fading into the dark. */
  private drawFloor(t: number, dim: number): void {
    const f = this.flr;
    if (!f || !f.tiles.length) return;
    const { x, w, h } = f;
    x.globalCompositeOperation = 'source-over';
    x.globalAlpha = 1;
    x.fillStyle = '#000';
    x.fillRect(0, 0, w, h);
    const path = (p: readonly number[]) => {
      x.beginPath();
      x.moveTo(at(p, 0), at(p, 1));
      x.lineTo(at(p, 2), at(p, 3));
      x.lineTo(at(p, 4), at(p, 5));
      x.lineTo(at(p, 6), at(p, 7));
      x.fill();
    };
    x.fillStyle = '#6c6c76';
    x.globalAlpha = 0.9 * (0.3 + 0.7 * dim);
    for (const q of f.tiles) if (q.on) path(q.p);
    for (const q of f.tiles) {
      if (q.g < 0.03) continue;
      x.globalAlpha = q.g * dim;
      x.fillStyle = TILE_COLORS[q.k] ?? '#ffc445';
      path(q.p);
    }
    if (f.pool && f.pool.width && f.pool.height) {
      x.globalCompositeOperation = 'lighter';
      x.globalAlpha = 0.85 * dim;
      x.drawImage(f.pool, Math.sin(t * 0.34) * w * 0.05, 0, w, h);
    }
    x.globalCompositeOperation = 'source-over';
    x.globalAlpha = 1;
    if (!f.fade) {
      f.fade = x.createLinearGradient(0, 0, 0, h);
      f.fade.addColorStop(0, '#0000');
      f.fade.addColorStop(0.35, '#0003');
      f.fade.addColorStop(1, '#000');
    }
    x.fillStyle = f.fade;
    x.fillRect(0, 0, w, h);
  }
}
