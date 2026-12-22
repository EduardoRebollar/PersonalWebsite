/* =============================================================================
   The stage's model and painter: what every thread, word and spool should
   look like for a given state, and the code that writes it straight to the
   DOM. No React here: Stage measures and calls `paint()`; in step 4 the spring
   loop (useStageMotion) feeds it in-between frames the same way.
   Ported from LoopSewn.dc.html (`moved()`, `aim()`, `measure()`, `drawStage()`).
   ========================================================================== */

import {
  FFNN_OWN_CHANGE,
  HOME,
  coverChange,
  findOrder,
  type WordId,
} from '@/content/data/bilstm/demo';
import {
  THIN_YARN,
  blend,
  mixRgb,
  passes,
  spot,
  threadPoints,
  yarn,
  type Rgb,
  type Side,
  type StageBox,
} from './yarn';

export type Mode = 'cover' | 'order' | 'replay';

/** Thread width in px before the `k` scale: 5 at rest, up to 18 at full change. */
export const threadWidth = (change: number) => 5 + 13 * change;

/** Where one word should settle. */
export type WordAim = {
  /** Row the word sits in, 0 (top) to 6. */
  slot: number;
  /** FFNN thread width, px before `k`. */
  l: number;
  /** BiLSTM thread width, px before `k`. */
  r: number;
  /** 1 when the word is covered by a patch (its threads turn white). */
  patched: number;
};

/** How far each word's reading moved in each model, from the measured data. */
function moved(mode: Mode, covered: readonly WordId[], order: readonly WordId[], b: WordId): [number, number] {
  if (mode === 'cover' && covered.length) {
    return [covered.includes(b) ? FFNN_OWN_CHANGE[b] : 0, coverChange(covered, b)];
  }
  if (mode === 'order') return [0, findOrder(order).change[b] ?? 0];
  return [0, 0];
}

/** Targets for every word, indexed by WordId. */
export function aimWords(mode: Mode, covered: readonly WordId[], order: readonly WordId[]): WordAim[] {
  return HOME.map((b) => {
    const [l, r] = moved(mode, covered, order, b);
    return {
      slot: order.indexOf(b),
      l: threadWidth(l),
      r: threadWidth(r),
      patched: covered.includes(b) ? 1 : 0,
    };
  });
}

/** One word's live values. */
export type WordFrame = {
  /** Row, fractional while moving. */
  y: number;
  /** Sideways swing while weaving past other words, px. */
  x: number;
  l: number;
  r: number;
  patched: number;
  /** 0 to 1: how fast the word is moving. Plies fade out as it rises. */
  rush: number;
};

export type StageFrame = {
  /** Indexed by WordId. */
  words: readonly WordFrame[];
  /** Target row of each word (the needles' passes are counted against it). */
  slots: readonly number[];
  /** How much of each thread is drawn, 0 to 1. */
  drawn: { l: readonly number[]; r: readonly number[] };
  /** 0 = cover/order view, 1 = replay view. */
  mix: number;
  /** Replay progress, 0 to 7. */
  pos: number;
  /** Spool size, 1 = full (it grows from 0.7 during the opening). */
  spool: Record<Side, number>;
  /** How far each spool has wound, px. */
  wind: Record<Side, number>;
};

/** A still frame: everything settled at its targets. */
export function restFrame(mode: Mode, covered: readonly WordId[], order: readonly WordId[]): StageFrame {
  const aims = aimWords(mode, covered, order);
  return {
    words: aims.map((a) => ({ y: a.slot, x: 0, l: a.l, r: a.r, patched: a.patched, rush: 0 })),
    slots: aims.map((a) => a.slot),
    drawn: { l: HOME.map(() => 1), r: HOME.map(() => 1) },
    mix: mode === 'replay' ? 1 : 0,
    pos: 7,
    spool: { l: 1, r: 1 },
    wind: { l: 0, r: 0 },
  };
}

/**
 * The BiLSTM's replay progress in words. `pos` runs 0 to 7; a word is done
 * when both needles (one from each end) have passed it.
 */
export function headSay(pos: number): string {
  if (pos >= 6.99) return 'Read from both ends';
  const ends = Math.min(7, Math.floor(pos + 0.5));
  const both = HOME.filter((i) => pos >= i + 0.5 && pos >= 6.5 - i).length;
  if (ends === 0) return 'Nothing read yet';
  if (both === 0) return `${ends} ${ends === 1 ? 'word' : 'words'} in from each end`;
  return `${both} of 7 read from both sides`;
}

/* ---- Painter ------------------------------------------------------------- */

// Base strand shadow → yarn color as a word rushes; white when patched.
const INK: Record<Side, [Rgb, Rgb]> = {
  l: [
    [63, 56, 184],
    [143, 153, 251],
  ],
  r: [
    [168, 67, 12],
    [253, 157, 77],
  ],
};
const WHITE: [Rgb, Rgb] = [
  [141, 142, 163],
  [255, 255, 255],
];

type Strand = { base: SVGPathElement; plies: SVGPathElement };
type WordDom = {
  row: HTMLElement;
  word: HTMLElement;
  strand: Record<Side, Strand>;
  bead: Record<Side, SVGCircleElement>;
};

const one = <T extends Element>(root: ParentNode, sel: string): T | null => root.querySelector<T>(sel);

/**
 * Owns the stage's DOM nodes and draws frames into them. Skips any thread
 * whose rounded values didn't change since the last frame (perf rule 1 in the
 * handoff), so a still stage costs nothing.
 */
export class StagePainter {
  private box: StageBox | null = null;
  private half: number[] = HOME.map(() => 40);
  private kept = new Map<string, string>();
  private thin = new Map<SVGPathElement, boolean>();
  private rowAt = new Map<HTMLElement, string>();

  private constructor(
    private readonly section: HTMLElement,
    private readonly stage: HTMLElement,
    private readonly col: HTMLElement,
    private readonly svg: SVGSVGElement,
    private readonly words: WordDom[],
    private readonly spools: Record<Side, { spool: SVGGElement; wind: SVGGElement }>,
    private readonly heads: [SVGGElement, SVGGElement],
  ) {}

  /** Finds the stage's nodes by their data attributes. Null if any is missing. */
  static collect(stage: HTMLElement): StagePainter | null {
    const section = stage.parentElement;
    const col = one<HTMLElement>(stage, '[data-col]');
    const svg = one<SVGSVGElement>(stage, '[data-threads]');
    if (!section || !col || !svg) return null;

    const words: WordDom[] = [];
    for (const b of HOME) {
      const row = one<HTMLElement>(stage, `[data-row="${b}"]`);
      const word = row && one<HTMLElement>(row, 'button');
      const lb = one<SVGPathElement>(svg, `[data-l="${b}"]`);
      const lt = one<SVGPathElement>(svg, `[data-lt="${b}"]`);
      const rb = one<SVGPathElement>(svg, `[data-r="${b}"]`);
      const rt = one<SVGPathElement>(svg, `[data-rt="${b}"]`);
      const sl = one<SVGCircleElement>(svg, `[data-sl="${b}"]`);
      const sr = one<SVGCircleElement>(svg, `[data-sr="${b}"]`);
      if (!row || !word || !lb || !lt || !rb || !rt || !sl || !sr) return null;
      words.push({
        row,
        word,
        strand: { l: { base: lb, plies: lt }, r: { base: rb, plies: rt } },
        bead: { l: sl, r: sr },
      });
    }
    const sl = one<SVGGElement>(svg, '[data-spool="l"]');
    const sr = one<SVGGElement>(svg, '[data-spool="r"]');
    const wl = one<SVGGElement>(svg, '[data-wind="l"]');
    const wr = one<SVGGElement>(svg, '[data-wind="r"]');
    const ha = one<SVGGElement>(svg, '[data-head="a"]');
    const hb = one<SVGGElement>(svg, '[data-head="b"]');
    if (!sl || !sr || !wl || !wr || !ha || !hb) return null;

    return new StagePainter(
      section,
      stage,
      col,
      svg,
      words,
      { l: { spool: sl, wind: wl }, r: { spool: sr, wind: wr } },
      [ha, hb],
    );
  }

  /** The measured stage, or null before the first successful measure. */
  get measured(): StageBox | null {
    return this.box;
  }

  /**
   * Reads the stage, column and word sizes. Call on resize and after
   * `document.fonts.ready`: threads stop at each word's edge, so a late font
   * swap would otherwise leave gaps. Returns false while the stage is hidden.
   */
  measure(): boolean {
    const w = this.stage.offsetWidth;
    if (!w) return false;
    const h = this.stage.offsetHeight;
    const e = (this.section.offsetWidth - w) / 2;
    this.box = {
      w,
      h,
      c: this.col.offsetWidth / 2,
      s: Math.min(1, (e - 1) / 43),
      k: Math.min(1, Math.max(0.62, h / 640)),
    };
    this.half = this.words.map((d) => d.word.offsetWidth / 2);
    this.kept.clear();
    return true;
  }

  /**
   * Moves a white bead `k` (0 to 1) of the way along a word's thread, from the
   * word to its spool. It fades out as it lands. Pass null to hide it.
   */
  bead(side: Side, b: WordId, at: { slot: number; dx: number; k: number } | null): void {
    const dot = this.words[b]?.bead[side];
    if (!dot) return;
    if (!at || !this.box) {
      dot.setAttribute('opacity', '0');
      return;
    }
    const pts = threadPoints(this.box, this.half[b] ?? 40, at.slot, at.dx, side);
    const [x, y] = spot(pts, pts[pts.length - 1]![2] * at.k);
    dot.setAttribute('cx', x.toFixed(1));
    dot.setAttribute('cy', y.toFixed(1));
    dot.setAttribute('opacity', Math.min(1, (1 - at.k) / 0.08).toFixed(2));
  }

  /** Stacks a moving word: longer trips pass over shorter ones. */
  raise(b: WordId, z: number): void {
    const row = this.words[b]?.row;
    if (row) row.style.zIndex = String(z);
  }

  paint(f: StageFrame): void {
    const box = this.box;
    if (!box) return;
    const { w, h, k, s } = box;
    const all = Math.min(1, f.pos / 0.7);

    this.words.forEach((d, b) => {
      const v = f.words[b];
      if (!v) return;
      const [p1, p2] = passes(f.pos, f.slots[b] ?? b);
      const sides: [Side, number, number][] = [
        ['l', 2 + 7 * all, 0.25 + 0.75 * all],
        ['r', 2 + 3.5 * (p1 + p2), 0.25 + 0.375 * (p1 + p2)],
      ];
      for (const [z, wide, faint] of sides) {
        const size = ((z === 'l' ? v.l : v.r) * (1 - f.mix) + wide * f.mix) * k;
        const q = f.drawn[z][b] ?? 1;
        const key = [v.y, v.x, size, q, v.patched, faint * f.mix, v.rush].map((n) => n.toFixed(2)).join();
        if (this.kept.get(z + b) === key) continue;
        this.kept.set(z + b, key);

        const { base, plies } = d.strand[z];
        const y = yarn(threadPoints(box, this.half[b] ?? 40, v.y, v.x, z), q, size);
        const ink = INK[z];
        base.setAttribute('d', q > 0 ? y.base : 'M0 0');
        base.setAttribute('stroke-width', size.toFixed(2));
        base.style.stroke = blend(
          mixRgb(ink[0], ink[1], v.rush * 0.9),
          mixRgb(WHITE[0], WHITE[1], v.rush),
          v.patched,
        );
        plies.setAttribute('d', q > 0 && v.rush < 1 ? y.plies : 'M0 0');
        plies.setAttribute('stroke-width', y.ply.toFixed(2));
        plies.style.stroke = blend(ink[1], WHITE[1], v.patched);
        const thin = size < THIN_YARN;
        if (this.thin.get(plies) !== thin) {
          this.thin.set(plies, thin);
          plies.style.strokeLinecap = thin ? 'butt' : 'round';
          plies.style.strokeDasharray = thin ? '3.6 1.7' : 'none';
        }
        const op = 1 - f.mix * (1 - faint);
        base.style.opacity = String(op);
        plies.style.opacity = String(op * (1 - v.rush));
      }
      const at = `translate3d(${v.x.toFixed(1)}px,${(v.y * 100).toFixed(2)}%,0)`;
      if (this.rowAt.get(d.row) !== at) {
        this.rowAt.set(d.row, at);
        d.row.style.transform = at;
      }
    });

    (['l', 'r'] as const).forEach((z) => {
      const { spool, wind } = this.spools[z];
      spool.setAttribute(
        'transform',
        `translate(${z === 'l' ? 0 : w} ${(h / 2).toFixed(1)}) scale(${(s * (0.7 + 0.3 * f.spool[z])).toFixed(3)})`,
      );
      wind.setAttribute('transform', `translate(0 ${(f.wind[z] % 9).toFixed(2)})`);
    });

    // Replay needles: one reads down from the top, the other up from the bottom.
    const on = f.mix * Math.min(1, Math.max(0, Math.min(f.pos, 7 - f.pos) / 0.35));
    const x = w / 2 + box.c + 6;
    const heads: [SVGGElement, number, number][] = [
      [this.heads[0], (f.pos / 7) * h, -90],
      [this.heads[1], h - (f.pos / 7) * h, 90],
    ];
    for (const [g, y, turn] of heads) {
      g.setAttribute(
        'transform',
        `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn}) scale(${(0.6 + 0.4 * k).toFixed(2)})`,
      );
      g.setAttribute('opacity', on.toFixed(3));
    }

    // Threads need measured sizes; the SVG stays hidden until the first frame.
    this.svg.dataset.ready = '';
  }
}
