import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { Crowd } from './crowd';
import { facingOf } from './floorPlan';
import { SHARE, playOnce } from './scrollTrigger';
import { PERSON_SIZE, PLAN, WALLS, drawingOrder, isFilledIn, spotsBy, type Sorting } from './verdictPlan';

/** Time to read what people said before the scores come in. */
const FIRST_SORT_WAIT_S = 1.7;
/** Walking takes longer the further it is, up to a limit, and people set off in sixes. */
const WALK_S = { least: 0.9, perUnit: 0.0024, most: 1.8 } as const;
const SETS_OFF_IN = 6;
const NEXT_OFF_S = 0.06;
/** Moving someone to another place in the drawing order cancels their transitions, so colors change once that has been painted. */
const COLORS_AFTER_S = 0.05;
/** The second wall comes in once people have made room for it, and leaves right away. */
const WALL_S = 1;
const WALL_COMES_AFTER_S = 0.5;
/** Out of sight, past the outer wall. */
export const WALL_AWAY = PLAN.width + 14;

/**
 * Sorts the crowd by what people said, or by what they scored: everyone walks
 * to their place, and a second wall splits the people who said it helped. It
 * goes to the scores by itself once, soon after it's on screen, unless the
 * reader has picked a sorting first. A press partway sends everyone on from
 * where they are. All of it is written straight to the drawing; only the
 * sorting is React state. Under reduced motion people are simply in their place.
 */
export class VerdictEngine {
  private readonly crowd = new Crowd(PERSON_SIZE);
  private sorting: Sorting = 'said';
  /** Everyone in the order they're drawn in now. */
  private drawn = drawingOrder('said');
  /** How far in the second wall is, from 0 to 1. */
  private readonly wall = { in: 0 };
  private wallEl: Element | null = null;
  private people: readonly SVGGElement[] = [];
  private onSort: ((sorting: Sorting) => void) | null = null;
  private ctx: gsap.Context | null = null;
  private sliding: gsap.core.Tween | null = null;
  private coloring: gsap.core.Tween | null = null;
  private stopTrigger: (() => void) | null = null;
  private firstSort: gsap.core.Tween | null = null;

  /** `plan` holds the drawing, with the people in the order `verdictPlan.ts` lists them. */
  attach(plan: SVGSVGElement, onSort: (sorting: Sorting) => void): void {
    const inOrder = plan.querySelectorAll<SVGGElement>('.bp-p');
    // Numbered by person from here on, not by place in the drawing.
    const people: SVGGElement[] = [];
    this.drawn.forEach((person, i) => (people[person] = inOrder[i]!));
    this.people = people;
    this.wallEl = plan.querySelector('.bp-wall-higher');
    this.onSort = onSort;
    this.ctx = gsap.context(() => {});
    this.crowd.attach(people);
    spotsBy[this.sorting].forEach((spot, person) => this.crowd.place(person, spot, 'st', facingOf(person)));
    this.colorEveryone();
    this.wall.in = this.wallBelongs();
    this.drawWall();
    if (prefersReducedMotion()) return;
    this.stopTrigger = playOnce(plan, SHARE.verdict, () =>
      this.ctx?.add(() => {
        this.firstSort = gsap.delayedCall(FIRST_SORT_WAIT_S, () => this.sortBy('scored'));
      }),
    );
  }

  detach(): void {
    this.cancelFirstSort();
    this.sliding?.kill();
    this.coloring?.kill();
    this.sliding = this.coloring = null;
    this.crowd.detach();
    this.ctx?.revert();
    this.ctx = null;
    this.onSort = null;
    this.wallEl = null;
    this.people = [];
  }

  sortBy(sorting: Sorting): void {
    this.cancelFirstSort();
    if (sorting === this.sorting) return;
    this.sorting = sorting;
    this.onSort?.(sorting);
    const spots = spotsBy[sorting];
    this.drawn = drawingOrder(sorting);
    this.crowd.stack((person) => spots[person]![1]);
    spots.forEach((spot, person) => {
      const far = Math.abs(spot[0] - this.crowd.whereIs(person)[0]);
      this.crowd.walk(person, {
        stops: [spot],
        seconds: Math.min(WALK_S.most, WALK_S.least + far * WALK_S.perUnit),
        wait: (person % SETS_OFF_IN) * NEXT_OFF_S,
        pose: 'st',
        facing: facingOf(person),
      });
    });
    this.change();
  }

  /** The colors and the wall. */
  private change(): void {
    this.sliding?.kill();
    this.coloring?.kill();
    if (prefersReducedMotion()) {
      this.colorEveryone();
      this.wall.in = this.wallBelongs();
      this.drawWall();
      return;
    }
    this.ctx?.add(() => {
      this.coloring = gsap.delayedCall(COLORS_AFTER_S, () => this.colorEveryone());
      this.sliding = gsap.to(this.wall, {
        in: this.wallBelongs(),
        duration: WALL_S,
        delay: this.sorting === 'scored' ? WALL_COMES_AFTER_S : 0,
        ease: 'power2.inOut',
        onUpdate: () => this.drawWall(),
      });
    });
  }

  private wallBelongs(): 0 | 1 {
    return this.sorting === 'scored' ? 1 : 0;
  }

  private colorEveryone(): void {
    this.people.forEach((el, person) => el.classList.toggle('on', isFilledIn(this.sorting, person)));
  }

  private drawWall(): void {
    const x = WALL_AWAY - (WALL_AWAY - WALLS.higher) * this.wall.in;
    this.wallEl?.setAttribute('transform', `translate(${x.toFixed(1)} 0)`);
    this.wallEl?.setAttribute('opacity', this.wall.in > 0 ? '1' : '0');
  }

  private cancelFirstSort(): void {
    this.stopTrigger?.();
    this.stopTrigger = null;
    this.firstSort?.kill();
    this.firstSort = null;
  }
}
