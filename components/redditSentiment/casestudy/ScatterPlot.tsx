'use client';

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import {
  axisText,
  dotName,
  dotTag,
  dotText,
  noise,
  records,
  valueAt,
  type Mix,
  type Play,
  type View,
} from '@/content/data/redditSentiment/caseStudy';
import {
  T_95,
  bestFit,
  chartBox,
  flatLineFits,
  gridValues,
  isCovered,
  moodSteps,
  moodTicks,
  placeNames,
  placeTag,
  scales,
  shinePath,
  type Box,
  type Fit,
  type PlacedName,
} from './chartMath';
import { EASE } from './ease';
import { playOnce } from './scrollTrigger';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/* ---- The numbers ------------------------------------------------------------------- */

const GOLD = '#ffc445';
const BLUE = '#6d97ff';
/** The width drawn on the server, before the chart can be measured. */
const SSR_WIDTH = 700;
/** A phone on its side. The width keeps short windows on a computer as they are. */
const SHORT_SCREEN = '(max-height: 480px) and (max-width: 1279.98px)';
/** Tag width per character, until the real text can be measured (Geist 600, 15px). */
const TAG_PX_PER_CHAR = 7.2;
/** The entrance, and a turn of the knob, in seconds. */
const ENTER_S = 1.9;
const TURN_S = 1;
/** The picked record glides to the next one; faster while dragging the tuner. */
const GLIDE_S = 0.34;
const DRAG_GLIDE_S = 0.2;

type Spot = readonly [x: number, y: number];
type Rect = readonly [x0: number, y0: number, x1: number, y1: number];
type Fits = readonly [Fit, Fit, Fit];

const pointsOf = (view: View, mix: Mix) =>
  records(view).map((p) => [p.mood, valueAt(p, mix)] as const);
const fitsOf = (view: View): Fits => [
  bestFit(pointsOf(view, 0), T_95[view]),
  bestFit(pointsOf(view, 1), T_95[view]),
  bestFit(pointsOf(view, 2), T_95[view]),
];
/** The line of best fit and its band, per view and knob setting. */
const FITS: Record<View, Fits> = { week: fitsOf('week'), quarter: fitsOf('quarter') };
/** 25 even moods along the line, from the gloomiest record to the happiest. */
const SPOTS: Record<View, readonly number[]> = {
  week: moodSteps(pointsOf('week', 0)),
  quarter: moodSteps(pointsOf('quarter', 0)),
};

/** True when a flat line fits inside the band: picks the sentence above the chart. */
export const lineCouldBeFlat = (view: View, mix: Mix): boolean =>
  flatLineFits(FITS[view][mix], SPOTS[view]);

const f1 = (v: number) => v.toFixed(1);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/* ---- Where everything sits --------------------------------------------------------- */

/**
 * One moment of the chart: each record's value, the line's two ends, the
 * band's half-height along the line, and how far the dots (`s`, their size),
 * the line (`d`) and the band (`o`) have come in.
 */
type Look = {
  Y: readonly number[];
  F: readonly [number, number];
  B: readonly number[];
  s: number | readonly number[];
  d: number;
  o: number;
};

const sizeOf = (G: Look, i: number): number => (typeof G.s === 'number' ? G.s : (G.s[i] ?? 1));

/** One view of the chart at one width. One unit is one pixel. */
class Layout {
  readonly box: Box;
  readonly plays: readonly Play[];
  readonly moods: readonly number[];
  readonly spots: readonly number[];
  readonly ticks: readonly number[];
  readonly x: (mood: number) => number;
  readonly y: (value: number) => number;

  constructor(
    readonly view: View,
    width: number,
    short: boolean,
  ) {
    this.box = chartBox(width, view, short);
    this.plays = records(view);
    this.moods = this.plays.map((p) => p.mood);
    this.spots = SPOTS[view];
    this.ticks = moodTicks[view];
    const s = scales(this.box, view);
    this.x = s.x;
    this.y = s.y;
  }

  /** The finished chart for a knob setting. */
  goal(mix: Mix): Look {
    const fit = FITS[this.view][mix];
    const first = this.spots[0] ?? 0;
    const last = this.spots[this.spots.length - 1] ?? 0;
    return {
      Y: this.plays.map((p) => valueAt(p, mix)),
      F: [fit.at(first), fit.at(last)],
      B: this.spots.map(fit.half),
      s: 1,
      d: 1,
      o: 1,
    };
  }

  /** Before the entrance: every record on the zero line, too small to see; no line, no band. */
  zero(mix: Mix): Look {
    const g = this.goal(mix);
    return { ...g, Y: g.Y.map(() => 0), s: 0, d: 0, o: 0 };
  }

  /** Each record's place in a look. */
  dots(G: Look): Spot[] {
    return G.Y.map((v, i) => [this.x(this.moods[i] ?? 0), this.y(v)] as const);
  }
}

/** The records, the line and the band, as attributes. */
type Drawing = {
  dots: readonly { transform: string; fill: string }[];
  line: { x1: string; y1: string; x2: string; y2: string };
  lineShown: boolean;
  band: string;
  edge: string;
  bandShown: boolean;
};

function drawing(L: Layout, G: Look): Drawing {
  const last = L.spots.length - 1;
  const x0 = L.x(L.spots[0] ?? 0);
  const x1 = L.x(L.spots[last] ?? 0);
  const along = (k: number) => G.F[0] + (G.F[1] - G.F[0]) * k;
  const edgeAt = (i: number, side: 1 | -1) =>
    `${f1(L.x(L.spots[i] ?? 0))} ${f1(L.y(along(i / last) + side * (G.B[i] ?? 0) * G.o))}`;
  const upper = L.spots.map((_, i) => edgeAt(i, 1));
  const lower = L.spots.map((_, i) => edgeAt(last - i, -1));
  return {
    dots: G.Y.map((v, i) => ({
      transform: `translate(${f1(L.x(L.moods[i] ?? 0))} ${f1(L.y(v))}) scale(${sizeOf(G, i).toFixed(3)})`,
      fill: v > 0 ? GOLD : BLUE,
    })),
    line: {
      x1: f1(x0),
      y1: f1(L.y(along(0))),
      x2: f1(x0 + (x1 - x0) * G.d),
      y2: f1(L.y(along(G.d))),
    },
    lineShown: G.d > 0,
    band: `M${upper.join('L')}L${lower.join('L')}Z`,
    edge: `M${upper.join('L')}M${lower.join('L')}`,
    bandShown: G.o > 0,
  };
}

/** The picked record, its name tag on a short pole, the fader on the tuner, and the dotted line between. */
type PickDrawing = {
  pick: string;
  fill: string;
  tag: string;
  fader: string;
  drop: { x1: string; x2: string; y1: string; y2: string; opacity: string };
  tagBox: Rect;
  /** Mood numbers under the fader hide. */
  ticksHidden: readonly boolean[];
};

function pickDrawing(
  L: Layout,
  [x, y]: Spot,
  size: number,
  up: boolean,
  flag: number,
  tagW: number,
): PickDrawing {
  const { box } = L;
  const half = tagW / 2;
  const ty = y + flag;
  const tx = Math.max(box.left + half + 10, Math.min(box.width - half - 10, x));
  return {
    pick: `translate(${f1(x)} ${f1(y)}) scale(${size.toFixed(3)})`,
    fill: up ? GOLD : BLUE,
    tag: `translate(${f1(tx)} ${f1(ty)}) scale(${size.toFixed(3)})`,
    fader: `translate(${f1(x)} ${box.height + 46})`,
    drop: {
      x1: f1(x),
      x2: f1(x),
      y1: f1(Math.min(y, ty)),
      y2: f1(box.height + 24),
      opacity: String(size * 0.75),
    },
    tagBox: [tx - half, ty - 14, tx + half, ty + 14],
    ticksHidden: L.ticks.map((t) => Math.abs(L.x(t) - x) < 17),
  };
}

/** What the server draws: the finished chart, with the tag's width estimated. */
type FirstFrame = {
  draw: Drawing;
  pick: PickDrawing;
  tagW: number;
  flag: number;
  hiddenTicks: ReadonlySet<number>;
};

function firstFrame(L: Layout, mix: Mix, dot: number, tag: string): FirstFrame {
  const G = L.goal(mix);
  const tagW = Math.ceil(tag.length * TAG_PX_PER_CHAR) + 22;
  const spots = L.dots(G);
  const flag = placeTag(spots, dot, tagW, L.box);
  const pick = pickDrawing(L, spots[dot] ?? [0, 0], 1, (G.Y[dot] ?? 0) > 0, flag, tagW);
  return {
    draw: drawing(L, G),
    pick,
    tagW,
    flag,
    hiddenTicks: new Set(L.ticks.filter((_, i) => pick.ticksHidden[i])),
  };
}

/* ---- The engine -------------------------------------------------------------------- */

type RunOptions = { ease?: (p: number) => number; done?: () => void };
const noop = () => {};

/**
 * Moves the chart: the entrance (records pop onto the zero line and rise left
 * to right, the line draws across, the band opens), a turn of the knob (all of
 * it slides together), the picked record gliding along, its tag sliding up or
 * down its pole, and the tickers finding their places. GSAP tweens on plain
 * objects inside one gsap.context(), written straight to the DOM. Starting a
 * move again replaces it. Under reduced motion everything lands at once.
 */
class PlotEngine {
  private svg: SVGSVGElement | null = null;
  private screen: HTMLElement | null = null;
  private ctx: gsap.Context | null = null;
  private readonly tweens = new Map<string, gsap.core.Tween>();
  /** What is painted now. */
  private G: Look | null = null;
  /** How far the tag sits above (−) or below (+) the picked record. */
  private flag: number;
  private tagW: number;
  private pk: Spot = [0, 0];
  private tagBox: Rect = [0, 0, 0, 0];
  private names: { key: string; placed: PlacedName[] } | null = null;
  private arrivedYet = false;

  constructor(
    private L: Layout,
    private mix: Mix,
    private dot: number,
    first: FirstFrame,
  ) {
    this.flag = first.flag;
    this.tagW = first.tagW;
  }

  get arrived(): boolean {
    return this.arrivedYet;
  }

  /** True while the records are moving (entrance or knob). */
  get moving(): boolean {
    return this.tweens.has('dots');
  }

  attach(svg: SVGSVGElement, screen: HTMLElement): void {
    this.svg = svg;
    this.screen = screen;
    this.ctx = gsap.context(noop);
  }

  detach(): void {
    this.ctx?.revert();
    this.ctx = null;
    this.tweens.clear();
    this.screen?.classList.remove('rs-moving');
    this.svg = null;
    this.screen = null;
  }

  set(L: Layout, mix: Mix, dot: number): void {
    if (L.view !== this.L.view) this.names = null;
    this.L = L;
    this.mix = mix;
    this.dot = dot;
  }

  /* -- Arrival -- */

  /** Before the chart arrives: records on the zero line, no line, no band. */
  waitForArrival(): void {
    this.pole(0);
    this.paint(this.L.zero(this.mix));
    this.label();
  }

  /** The chart arrives: the entrance plays. The tag is hidden until now, so this is soon enough to measure it. */
  arrive(): void {
    this.arrivedYet = true;
    this.measure();
    this.moveDots(true);
  }

  /** Reduced motion: the finished chart, at once. */
  finish(): void {
    this.arrivedYet = true;
    this.measure();
    this.pole(0);
    this.paint(this.L.goal(this.mix));
    this.label();
  }

  /** Fonts loaded: text widths changed, so measure and place again. */
  fontsReady(): void {
    if (!this.arrivedYet) return;
    this.measure();
    this.pole(0);
    this.names = null;
    if (this.G && !this.moving) {
      this.paint(this.G);
      if (this.G.o) this.label();
    }
  }

  /** New width, same records. A moving chart picks it up on its next frame. */
  relayout(): void {
    if (!this.G || this.moving) return;
    this.pole(0);
    this.paint(this.G);
    if (this.G.o) this.label();
  }

  /* -- Moves -- */

  /**
   * `fresh`: the entrance, from the zero line (first arrival, or a new view).
   * Otherwise a turn of the knob: every record, the line and the band slide
   * from where they are to their new places.
   */
  moveDots(fresh: boolean): void {
    const to = this.L.goal(this.mix);
    const n = to.Y.length;
    const from = fresh || !this.G || this.G.Y.length !== n ? this.L.zero(this.mix) : this.G;
    const mid = (p: number, a: number, z: number) => clamp01((p - a) / (z - a));
    const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
    const { out, io } = EASE;

    this.stop('pick');
    this.svg?.querySelectorAll<SVGTextElement>('[data-tk]').forEach((t) => {
      t.style.opacity = '0';
    });
    this.pole(fresh ? 0 : 1);
    const calm = prefersReducedMotion();
    if (!calm) this.paint(from);
    // Slivers and holes hide while the records move.
    this.screen?.classList.toggle('rs-moving', !calm);

    const enter = (p: number): Look => ({
      Y: to.Y.map((v, i) => v * out(mid(p, 0.08 + (i / n) * 0.3, 0.5 + (i / n) * 0.3))),
      s: to.Y.map((_, i) => out(mid(p, (i / n) * 0.3, 0.2 + (i / n) * 0.3))),
      F: to.F,
      B: to.B,
      d: io(mid(p, 0.45, 0.85)),
      o: out(mid(p, 0.72, 1)),
    });
    const slide = (p: number): Look => ({
      Y: to.Y.map((v, i) => lerp(from.Y[i] ?? 0, v, io(mid(p, (i / n) * 0.25, 0.75 + (i / n) * 0.25)))),
      F: [lerp(from.F[0], to.F[0], io(p)), lerp(from.F[1], to.F[1], io(p))],
      B: to.B.map((v, i) => lerp(from.B[i] ?? 0, v, io(p))),
      s: 1,
      d: 1,
      o: 1,
    });
    this.run('dots', fresh ? ENTER_S : TURN_S, (p) => this.paint(fresh ? enter(p) : slide(p)), {
      ease: EASE.flat,
      done: () => {
        this.screen?.classList.remove('rs-moving');
        this.label();
      },
    });
  }

  /** The picked record glides to the new one (unless the records are moving: then it rides along). */
  glide(dragging: boolean): void {
    const G = this.G;
    if (!G || this.moving) return;
    const k = Math.min(this.dot, G.Y.length - 1);
    const v = G.Y[k] ?? 0;
    const [x, y] = this.pk;
    const X = this.L.x(this.L.moods[k] ?? 0);
    const Y = this.L.y(v);
    const ticker = this.svg?.querySelectorAll<SVGTextElement>('[data-tk]')[k];
    if (ticker) ticker.style.opacity = '0';
    const dur = dragging ? DRAG_GLIDE_S : GLIDE_S;
    this.pole(dur);
    this.run('pick', dur, (p) => this.pickAt([x + (X - x) * p, y + (Y - y) * p], 1, v > 0), {
      done: () => this.label(),
    });
  }

  /** Measure the tag's text and fit its card to it. */
  measure(): void {
    const t = this.svg?.querySelector<SVGTextElement>('[data-tagt]');
    const r = this.svg?.querySelector('[data-tagr]');
    if (!t || !r) return;
    const text = t.getComputedTextLength();
    if (!text) return;
    this.tagW = Math.ceil(text) + 22;
    r.setAttribute('width', String(this.tagW));
    r.setAttribute('x', String(-this.tagW / 2));
  }

  /* -- Pointer -- */

  /** Chart units under a pointer. */
  toChart(clientX: number, clientY: number): Spot {
    const r = this.svg?.getBoundingClientRect();
    if (!r || !r.width) return [-1e4, -1e4];
    const k = this.L.box.width / r.width;
    return [(clientX - r.left) * k, (clientY - r.top) * k];
  }

  /** Below the screen: the tuner strip, where only left and right count. */
  onTuner(y: number): boolean {
    return y >= this.L.box.height + 6;
  }

  /** The nearest record within `max` units, if it isn't the picked one. With `y` null, by mood only. */
  nearest(x: number, y: number | null, max: number): number | null {
    const G = this.G;
    if (!G) return null;
    let best = -1;
    let least = max;
    this.L.moods.forEach((m, i) => {
      const dx = this.L.x(m) - x;
      const d = y === null ? Math.abs(dx) : Math.hypot(dx, this.L.y(G.Y[i] ?? 0) - y);
      if (d < least) {
        least = d;
        best = i;
      }
    });
    return best >= 0 && best !== this.dot ? best : null;
  }

  /* -- Drawing -- */

  private paint(G: Look): void {
    this.G = G;
    const svg = this.svg;
    if (!svg) return;
    const d = drawing(this.L, G);
    svg.querySelectorAll<SVGGElement>('[data-dot]').forEach((g, i) => {
      const dot = d.dots[i];
      if (!dot) return;
      g.setAttribute('transform', dot.transform);
      g.firstElementChild?.setAttribute('fill', dot.fill);
    });
    svg.querySelectorAll<SVGLineElement>('[data-line]').forEach((l) => {
      l.setAttribute('x1', d.line.x1);
      l.setAttribute('y1', d.line.y1);
      l.setAttribute('x2', d.line.x2);
      l.setAttribute('y2', d.line.y2);
      l.style.display = d.lineShown ? '' : 'none';
    });
    const band = svg.querySelector<SVGPathElement>('[data-band]');
    const edge = svg.querySelector<SVGPathElement>('[data-edge]');
    band?.setAttribute('d', d.band);
    edge?.setAttribute('d', d.edge);
    [band, edge].forEach((e) => {
      if (e) e.style.display = d.bandShown ? '' : 'none';
    });
    if (!this.tweens.has('pick')) {
      const k = Math.min(this.dot, G.Y.length - 1);
      const v = G.Y[k] ?? 0;
      this.pickAt([this.L.x(this.L.moods[k] ?? 0), this.L.y(v)], sizeOf(G, k), v > 0);
    }
  }

  /** The picked record, its tag, the tuner's fader and the dotted line between them move as one. */
  private pickAt(at: Spot, size: number, up: boolean): void {
    const svg = this.svg;
    if (!svg) return;
    const p = pickDrawing(this.L, at, size, up, this.flag, this.tagW);
    this.pk = at;
    this.tagBox = p.tagBox;
    svg.querySelector('[data-pick]')?.setAttribute('transform', p.pick);
    svg.querySelector('[data-plab]')?.setAttribute('fill', p.fill);
    svg.querySelector('[data-tag]')?.setAttribute('transform', p.tag);
    svg.querySelector('[data-fad]')?.setAttribute('transform', p.fader);
    const drop = svg.querySelector<SVGLineElement>('[data-drop]');
    if (drop) {
      drop.setAttribute('x1', p.drop.x1);
      drop.setAttribute('x2', p.drop.x2);
      drop.setAttribute('y1', p.drop.y1);
      drop.setAttribute('y2', p.drop.y2);
      drop.style.opacity = p.drop.opacity;
    }
    svg.querySelectorAll<SVGTextElement>('[data-tn]').forEach((t, i) => {
      t.style.opacity = p.ticksHidden[i] ? '0' : '1';
    });
  }

  /** The tag slides up or down its pole until it covers as few records as it can. */
  private pole(dur: number): void {
    const spots = this.L.dots(this.L.goal(this.mix));
    const best = placeTag(spots, Math.min(this.dot, spots.length - 1), this.tagW, this.L.box);
    this.stop('flag');
    if (!dur) {
      this.flag = best;
      return;
    }
    const from = this.flag;
    this.run('flag', dur, (p) => {
      this.flag = from + (best - from) * p;
    });
  }

  /**
   * Tickers (three-month view only) go in the clearest spot around each
   * record. One that can't fit without touching something stays hidden until
   * its record is picked; so does any the tag or the picked record covers.
   */
  private label(): void {
    const svg = this.svg;
    const G = this.G;
    const names = svg ? Array.from(svg.querySelectorAll<SVGTextElement>('[data-tk]')) : [];
    if (this.L.view !== 'quarter' || !G) {
      names.forEach((t) => {
        t.style.opacity = '0';
      });
      return;
    }
    const { box } = this.L;
    const D = this.L.dots(G);
    const last = this.L.moods.length - 1;
    const line: Rect = [
      this.L.x(this.L.moods[0] ?? 0),
      this.L.y(G.F[0]),
      this.L.x(this.L.moods[last] ?? 0),
      this.L.y(G.F[1]),
    ];
    const key = `${this.mix} ${box.width}`;
    if (this.names?.key !== key) {
      const widths = names.map((t) => t.getComputedTextLength());
      this.names = { key, placed: placeNames(D, widths, line, this.L.y(0), box) };
    }
    const placed = this.names.placed;
    names.forEach((t, i) => {
      const N = placed[i];
      const at = D[i];
      if (!N || !at) return;
      t.setAttribute('x', f1(at[0] + N.dx));
      t.setAttribute('y', f1(at[1] + N.dy));
      t.setAttribute('text-anchor', N.anchor);
      const hidden = !N.fits || i === this.dot || isCovered(N, this.tagBox, this.pk, box.radius);
      t.style.opacity = hidden ? '0' : '1';
    });
  }

  /* -- Tweens -- */

  private stop(name: string): void {
    this.tweens.get(name)?.kill();
    this.tweens.delete(name);
  }

  /** One timed move. Starting the same name again replaces the old one. */
  private run(name: string, dur: number, draw: (p: number) => void, { ease = EASE.out, done }: RunOptions = {}): void {
    this.stop(name);
    if (!this.ctx || prefersReducedMotion()) {
      draw(1);
      done?.();
      return;
    }
    const o = { p: 0 };
    this.ctx.add(() => {
      this.tweens.set(
        name,
        gsap.to(o, {
          p: 1,
          duration: dur,
          ease,
          onUpdate: () => draw(o.p),
          onComplete: () => {
            this.tweens.delete(name);
            done?.();
          },
        }),
      );
    });
  }
}

/* ---- The chart ----------------------------------------------------------------------- */

type ScatterPlotProps = {
  view: View;
  mix: Mix;
  /** The picked record, in mood order. */
  dot: number;
  /** A record was picked on the chart or the tuner. */
  onDot: (index: number) => void;
};

const HIDDEN = { opacity: 0 } as const;
/** The line of best fit: three stacked strokes, so it looks like a neon tube. */
const TUBE = [
  { width: 13, color: '#ff5d7a', opacity: 0.13 },
  { width: 7, color: '#ff5d7a', opacity: 0.42 },
  { width: 2.8, color: '#fff', opacity: 1 },
] as const;

/**
 * The scatter plot in "Turn down the background noise": one small record per
 * data point, the line of best fit as a neon tube, its 95% band, and the
 * picked record with its name tag. The blue-to-pink strip under it is the mood
 * axis and a slider: drag along it, or use the invisible range input on top
 * of it. With a mouse, the nearest record within 24 px is picked on hover.
 *
 * One unit is one pixel: the wrapper is measured and the viewBox set to its
 * width, so records, lines and words keep their size on every screen. React
 * renders the structure and a constant first frame; everything that moves is
 * written by a PlotEngine.
 */
export function ScatterPlot({ view, mix, dot, onDot }: ScatterPlotProps) {
  const screen = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(SSR_WIDTH);
  const [short, setShort] = useState(false);
  const L = useMemo(() => new Layout(view, width, short), [view, width, short]);
  const { box, plays } = L;
  const play = plays[dot] ?? plays[0]!;
  const tag = dotTag(play, mix, box.small);
  const [first] = useState(() => firstFrame(L, mix, dot, tag));
  const [engine] = useState(() => new PlotEngine(L, mix, dot, first));
  const dragging = useRef(false);
  /** Stops the arrival trigger, while it's waiting. */
  const trigger = useRef<(() => void) | null>(null);

  // Measure the chart's width: one unit is one pixel.
  useIsoLayoutEffect(() => {
    const el = screen.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (!el.clientWidth) return;
      setWidth(el.clientWidth);
      setShort(window.matchMedia(SHORT_SCREEN).matches);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Wait for the draw line, then play the entrance; or, under reduced motion,
  // show the finished chart.
  useIsoLayoutEffect(() => {
    const s = svg.current;
    const w = screen.current;
    if (!s || !w) return;
    engine.attach(s, w);
    let live = true;
    void document.fonts.ready.then(() => {
      if (live) engine.fontsReady();
    });
    if (prefersReducedMotion()) {
      engine.finish();
      return () => {
        live = false;
        engine.detach();
      };
    }
    engine.waitForArrival();
    const stop = playOnce(w, 'draw', () => {
      trigger.current = null;
      engine.arrive();
    });
    trigger.current = stop;
    return () => {
      live = false;
      stop();
      trigger.current = null;
      engine.detach();
    };
  }, [engine]);

  // A new view, knob setting, picked record or size.
  const was = useRef<{ view: View; width: number; short: boolean; mix: Mix; dot: number } | null>(null);
  useIsoLayoutEffect(() => {
    const before = was.current;
    was.current = { view, width, short, mix, dot };
    engine.set(L, mix, dot);
    if (!before) return;
    const newView = view !== before.view;
    const newMix = mix !== before.mix;
    const newDot = dot !== before.dot;
    const newWidth = width !== before.width || short !== before.short;
    if (!newView && !newMix && !newDot && !newWidth) return;
    if (!engine.arrived) {
      // Still waiting for the draw line. Using the chart's controls plays the
      // entrance now; a new width only moves the waiting records.
      if (!newView && !newMix && !newDot) {
        engine.relayout();
        return;
      }
      trigger.current?.();
      trigger.current = null;
      engine.arrive();
      return;
    }
    engine.measure();
    if (newWidth && !newView) engine.relayout();
    if (newView) engine.moveDots(true);
    else if (newMix) engine.moveDots(false);
    else if (newDot) engine.glide(dragging.current);
  }, [engine, L, view, width, short, mix, dot]);

  const choose = (index: number | null) => {
    if (index !== null) onDot(index);
  };

  // A press on the chart picks the nearest record within 50 px. A click, not a
  // pointerdown, so swiping the page past the chart doesn't pick one.
  const onClick = (e: ReactMouseEvent<SVGSVGElement>) => {
    if (!engine.arrived) return;
    const [x, y] = engine.toChart(e.clientX, e.clientY);
    if (!engine.onTuner(y)) choose(engine.nearest(x, y, 50));
  };

  // On the tuner strip below it, only left and right count, so you can drag along it.
  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragging.current || !engine.arrived) return;
    const [x, y] = engine.toChart(e.clientX, e.clientY);
    if (!engine.onTuner(y)) return;
    dragging.current = true;
    choose(engine.nearest(x, null, Infinity));
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => choose(engine.nearest(engine.toChart(ev.clientX, ev.clientY)[0], null, Infinity));
    const up = () => {
      dragging.current = false;
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };

  // With a mouse, hovering picks the nearest record within 24 px.
  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.pointerType !== 'mouse' || dragging.current || !engine.arrived) return;
    const [x, y] = engine.toChart(e.clientX, e.clientY);
    if (!engine.onTuner(y)) choose(engine.nearest(x, y, 24));
  };

  const r = box.radius;
  const at = Math.min(dot, plays.length - 1);

  return (
    <div ref={screen} className="rs-scr">
      <input
        type="range"
        min={0}
        max={plays.length - 1}
        step={1}
        value={at}
        onChange={(e) => onDot(Number(e.currentTarget.value))}
        aria-label={noise.walkLabel}
        aria-valuetext={`${dotName(play)}. ${dotText(view, play, mix)}`}
      />
      <svg
        ref={svg}
        viewBox={`0 0 ${box.width} ${box.height + 88}`}
        role="img"
        aria-label={noise.plotLabel(plays.length, view)}
        onClick={onClick}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
      >
        <defs>
          <linearGradient id="rs-scrn" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#15151d" />
            <stop offset="1" stopColor="#08080c" />
          </linearGradient>
          <linearGradient id="rs-tune" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#5b8cff" />
            <stop offset="1" stopColor="#ff5d7a" />
          </linearGradient>
          <linearGradient id="rs-fade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#82828e" />
            <stop offset=".45" stopColor="#fff" />
            <stop offset=".55" stopColor="#fff" />
            <stop offset="1" stopColor="#82828e" />
          </linearGradient>
        </defs>

        {/* The screen, its grid and the mood ticks under it. */}
        <rect
          x={box.left}
          y="1.5"
          width={box.width - box.left - 1.5}
          height={box.height - 3}
          rx="14"
          fill="url(#rs-scrn)"
          stroke="#000"
          strokeWidth="3"
        />
        {gridValues[view].map((v) => {
          const y = L.y(v);
          const zero = v === 0;
          return (
            <g key={v}>
              <line
                x1={box.left + 1.5}
                x2={box.width - 3}
                y1={f1(y)}
                y2={f1(y)}
                stroke={zero ? '#9c9cab' : '#2c2c38'}
                strokeWidth={zero ? 1.8 : 1.2}
              />
              <text
                x={box.left - 12}
                y={f1(y + 5)}
                textAnchor="end"
                fontSize="15"
                fontWeight={zero ? 600 : 400}
                fill={zero ? '#fff' : '#c4c4cf'}
              >
                {axisText(v, mix, box.small)}
              </text>
            </g>
          );
        })}
        {L.ticks.map((v) => {
          const x = f1(L.x(v));
          return (
            <g key={v}>
              <line x1={x} x2={x} y1={box.height + 2} y2={box.height + 8} stroke="#77778a" strokeWidth="1.5" />
              <text
                data-tn=""
                x={x}
                y={box.height + 23}
                textAnchor="middle"
                fontSize="14"
                fill="#b9b9c6"
                style={first.hiddenTicks.has(v) ? HIDDEN : undefined}
              >
                {v ? v.toFixed(1) : '0'}
              </text>
            </g>
          );
        })}

        {/* The band, the line of best fit, and the dotted line down to the tuner. */}
        <path data-band="" d={first.draw.band} fill="#ff5d7a" opacity=".17" />
        <path data-edge="" d={first.draw.edge} fill="none" stroke="#ff5d7a" strokeWidth="1.2" opacity=".55" />
        {TUBE.map((t) => (
          <line
            key={t.width}
            data-line=""
            {...first.draw.line}
            stroke={t.color}
            strokeWidth={t.width}
            strokeLinecap="round"
            opacity={t.opacity}
          />
        ))}
        <line
          data-drop=""
          x1={first.pick.drop.x1}
          x2={first.pick.drop.x2}
          y1={first.pick.drop.y1}
          y2={first.pick.drop.y2}
          stroke="#fff"
          strokeWidth="1.5"
          strokeDasharray="2 5"
          strokeLinecap="round"
          opacity=".75"
        />

        {/* One small record per data point, and the tickers (three months only). */}
        {plays.map((p, i) => (
          <g key={i} data-dot="" transform={first.draw.dots[i]?.transform}>
            <circle r={r} fill={first.draw.dots[i]?.fill ?? GOLD} stroke="#0c0c12" strokeWidth="1.8" />
            <path className="rs-sh" d={shinePath(r - 0.9)} fill="#fff" />
            <circle className="rs-sh" r={(r * 0.22).toFixed(2)} fill="#0c0c12" />
          </g>
        ))}
        {plays.map((p, i) => (
          <text
            key={i}
            data-tk=""
            fontSize="13"
            fontWeight="600"
            fill="#e6e6ee"
            stroke="#0c0c12"
            strokeWidth="3.5"
            strokeLinejoin="round"
            paintOrder="stroke"
            style={HIDDEN}
          >
            {view === 'quarter' ? p.ticker : ''}
          </text>
        ))}

        {/* The tuner: the mood axis, and a slider. */}
        <rect x={box.left + 4} y={box.height + 42} width={box.width - box.left - 8} height="8" rx="4" fill="url(#rs-tune)" />
        <text x={box.left + 4} y={box.height + 83} fontSize="16" fill="#8fb0ff" fontWeight="600">
          {box.small ? noise.ends.gloomyShort : noise.ends.gloomy}
        </text>
        <text x={box.width - 4} y={box.height + 83} textAnchor="end" fontSize="16" fill="#ff9aaa" fontWeight="600">
          {box.small ? noise.ends.happyShort : noise.ends.happy}
        </text>
        <g data-fad="" transform={first.pick.fader}>
          <rect className="rs-kr" x="-16" y="-23" width="32" height="46" rx="10" fill="none" stroke="#fff" strokeWidth="3" />
          <rect
            x="-10"
            y="-17"
            width="20"
            height="34"
            rx="5"
            fill="url(#rs-fade)"
            stroke="#000"
            strokeWidth="3"
            paintOrder="stroke"
          />
          <path d="M0 -10V10" stroke="#e11d48" strokeWidth="2.6" strokeLinecap="round" />
        </g>

        {/* The picked record, and its name tag on a short pole. */}
        <g data-pick="" transform={first.pick.pick}>
          <circle r={r + 6} fill="#0c0c12" stroke="#fff" strokeWidth="2.6" />
          <circle data-plab="" r={r + 2} fill={first.pick.fill} />
          <path d={shinePath(r + 2)} fill="#fff" opacity=".42" />
          <circle r={((r + 2) * 0.22).toFixed(2)} fill="#0c0c12" />
        </g>
        <g data-tag="" transform={first.pick.tag}>
          <rect
            data-tagr=""
            x={-first.tagW / 2}
            y="-14"
            width={first.tagW}
            height="28"
            rx="5"
            fill="#fff7e6"
            stroke="#0c0c12"
            strokeWidth="3"
            paintOrder="stroke"
          />
          <text data-tagt="" textAnchor="middle" y="5" fontSize="15" fontWeight="600" fill="#000">
            {tag}
          </text>
        </g>
      </svg>
    </div>
  );
}
