import { gsap } from 'gsap';
import { FIRST_YEAR, LAST_YEAR } from '@/content/data/interactivity/dtp3Coverage';
import { prefersReducedMotion } from '@/lib/motion';
import { SHEETS, SHEET_NAMES, alongPlot, countryLines, linePath, xOf, yearAt, type Sheet, type SheetName } from './chartMath';

const ZOOM_S = 0.26;
/** The tooltip is about 234px wide and stands 16px from its line. */
const TIP_ROOM = 250;
/** Up to this year the tooltip goes to the right of its line, and after it to the left. */
const TIP_TURNS_AFTER = 2008;
/** Half of the 16px wall. */
const HALF_WALL = 8;

/** The one of the chart's sheets that casestudy.css shows. It says which in `--sheet`. */
function sheetOn(live: HTMLElement): Sheet {
  const now = getComputedStyle(live).getPropertyValue('--sheet').trim();
  return SHEETS[SHEET_NAMES.find((name) => name === now) ?? 'wide'];
}

const lineOf = new Map(countryLines.map((line) => [line.country, line]));

/**
 * Slides the interactive chart from one range of years to another, and keeps
 * the tooltip on its year. React draws the lines and years for the range that
 * was picked; this only draws the steps in between, straight to the DOM. It
 * also knows where the wall stands, because the wall decides which years show.
 */
export class ZoomEngine {
  private live: HTMLElement | null = null;
  private ctx: gsap.Context | null = null;
  private zooming: gsap.core.Tween | null = null;
  private readonly view = { from: FIRST_YEAR };
  private year: number | null = null;
  /** In percent from the left. */
  private wall = 0;

  attach(live: HTMLElement): void {
    this.live = live;
    this.ctx = gsap.context(() => {});
  }

  detach(): void {
    this.stop();
    this.ctx?.revert();
    this.ctx = null;
    this.live = null;
  }

  /** For the wall's `onMove`, so it has to keep its identity. */
  readonly wallAt = (percent: number): void => {
    this.wall = percent;
    this.placeTip();
  };

  /** Slides to a new first year from wherever the chart is now. */
  zoomTo(from: number): void {
    this.stop();
    if (from !== this.view.from && !prefersReducedMotion()) {
      this.ctx?.add(() => {
        this.zooming = gsap.to(this.view, {
          from,
          duration: ZOOM_S,
          ease: 'power2.out',
          onUpdate: () => this.draw(),
          onComplete: () => this.stop(),
        });
      });
    } else {
      this.view.from = from;
    }
    this.draw();
  }

  /** After React adds or removes a line. It draws them where the zoom will end, so a running zoom puts them back. */
  linesChanged(): void {
    if (this.zooming) this.draw();
  }

  /** Puts the tooltip and its line on a year, or forgets it. */
  show(year: number | null): void {
    this.year = year;
    this.placeTip();
  }

  /** The whole year nearest the pointer. */
  yearUnder(clientX: number): number {
    if (!this.live) return LAST_YEAR;
    const { left, width } = this.live.getBoundingClientRect();
    const { from } = this.view;
    const sheet = sheetOn(this.live);
    const year = Math.round(yearAt(((clientX - left) / width) * sheet.width, from, sheet));
    return gsap.utils.clamp(Math.ceil(from), LAST_YEAR, year);
  }

  /** The nearest year that's on the interactive side of the wall. */
  nearestShowing(year: number): number {
    if (!this.live) return year;
    const { from } = this.view;
    const sheet = sheetOn(this.live);
    const edge = (this.wall / 100) * sheet.width + HALF_WALL;
    const first = Math.min(LAST_YEAR, Math.ceil(Math.max(from, yearAt(edge, from, sheet))));
    return gsap.utils.clamp(first, LAST_YEAR, year);
  }

  private stop(): void {
    this.zooming?.kill();
    this.zooming = null;
  }

  private draw(): void {
    if (!this.live) return;
    const { from } = this.view;
    this.placeTip();
    this.live.querySelectorAll<SVGSVGElement>('[data-sheet]').forEach((plot) => {
      const sheet = SHEETS[plot.dataset.sheet as SheetName];
      plot.querySelectorAll<SVGPathElement>('[data-line]').forEach((path) => {
        const line = lineOf.get(path.dataset.line ?? '');
        if (line) path.setAttribute('d', linePath(line, from, sheet));
      });
      plot.querySelectorAll<SVGTextElement>('[data-tick]').forEach((label) => {
        const year = Number(label.dataset.tick);
        label.setAttribute('x', xOf(year, from, sheet).toFixed(1));
        label.setAttribute('visibility', year < from ? 'hidden' : 'visible');
      });
    });
  }

  /**
   * The tooltip crosses to the right of its line when the wall leaves no room on
   * the left. A year behind the wall keeps it on the left, so the wall hides all
   * of it and not just a part.
   */
  private placeTip(): void {
    const { live, year } = this;
    if (!live || year === null) return;
    const { from } = this.view;
    const sheet = sheetOn(live);
    const roomOnTheLeft = (xOf(year, from, sheet) / sheet.width - this.wall / 100) * live.clientWidth - HALF_WALL;
    const isBehindWall = roomOnTheLeft < 0;
    live.style.setProperty('--at', alongPlot(year, from).toFixed(4));
    live.classList.toggle('bp-tip-right', !isBehindWall && (year <= TIP_TURNS_AFTER || roomOnTheLeft < TIP_ROOM));
  }
}
