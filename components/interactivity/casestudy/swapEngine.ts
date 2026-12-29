import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { Crowd, pathLength } from './crowd';
import { layoutOf, watchLayout, type Layout } from './layout';
import { SHARE, playOnce } from './scrollTrigger';
import { PERSON_SIZE, isInteractive, seatsIn, waitAt, wayTo, type Half, type Seat } from './seating';

/** From one version to the other, whatever the distance. */
const WALK_S = 4.3;
/** Time to see who sits where before the first swap. */
const FIRST_SWAP_WAIT_S = 1.3;

const atDesk = ({ at: [x, y] }: Seat, [px, py]: readonly [number, number]): boolean => x === px && y === py;

/**
 * Swaps the versions in the study design: everyone gets up, walks through the
 * opening and sits down at the other one. It plays once on arrival, unless the
 * reader has already pressed the button. A press partway turns everyone round.
 */
export class SwapEngine {
  private readonly crowd = new Crowd(PERSON_SIZE);
  private half: Half = 1;
  private layout: Layout = 'wide';
  private onHalf: ((half: Half) => void) | null = null;
  private ctx: gsap.Context | null = null;
  private stopWatching: (() => void) | null = null;
  private stopTrigger: (() => void) | null = null;
  private firstSwap: gsap.core.Tween | null = null;

  /** `plan` holds the drawing, with the people in the order `seating.ts` lists them. */
  attach(plan: HTMLElement, onHalf: (half: Half) => void): void {
    this.onHalf = onHalf;
    this.ctx = gsap.context(() => {});
    this.crowd.attach(plan.querySelectorAll<SVGGElement>('.bp-p'), (el, at) =>
      el.classList.toggle('on', isInteractive(at, this.layout)),
    );
    this.layIn(layoutOf(plan));
    this.stopWatching = watchLayout(plan, (layout) => {
      if (layout !== this.layout) this.layIn(layout);
    });
    if (prefersReducedMotion()) return;
    this.stopTrigger = playOnce(plan, SHARE.swap, () =>
      this.ctx?.add(() => {
        this.firstSwap = gsap.delayedCall(FIRST_SWAP_WAIT_S, () => this.swap());
      }),
    );
  }

  detach(): void {
    this.cancelFirstSwap();
    this.stopWatching?.();
    this.stopWatching = null;
    // Back in the order they were attached in, which is how `attach` numbers them.
    this.crowd.stack((i) => i);
    this.crowd.detach();
    this.ctx?.revert();
    this.ctx = null;
    this.onHalf = null;
  }

  /** Seats everyone in one of the two layouts. */
  private layIn(layout: Layout): void {
    this.layout = layout;
    const seats = seatsIn(this.half, layout);
    this.stack(seats);
    seats.forEach((seat, i) => this.crowd.place(i, seat.at, 'si'));
  }

  /** Whoever sits lower on the plan stands in front, all the way there. */
  private stack(seats: readonly Seat[]): void {
    this.crowd.stack((i) => seats[i]!.at[1]);
  }

  /** Sends everyone to the version they aren't using. */
  swap(): void {
    this.cancelFirstSwap();
    const { layout } = this;
    const from = seatsIn(this.half, layout);
    this.half = this.half === 1 ? 2 : 1;
    this.onHalf?.(this.half);
    const to = seatsIn(this.half, layout);
    this.stack(to);
    to.forEach((seat, i) => {
      const here = this.crowd.whereIs(i);
      if (atDesk(seat, here)) {
        // Pressed again before this person had set off.
        this.crowd.place(i, seat.at, 'si');
        return;
      }
      const stops = wayTo(seat, here, layout);
      const start = from[i]!;
      const settingOff = atDesk(start, here);
      // Someone caught partway keeps their pace, and doesn't wait their turn.
      const whole = pathLength([start.at, ...wayTo(seat, start.at, layout)]);
      this.crowd.walk(i, {
        stops,
        seconds: (WALK_S * pathLength([here, ...stops])) / whole,
        wait: settingOff ? waitAt(seat) : 0,
        pose: 'si',
      });
    });
  }

  private cancelFirstSwap(): void {
    this.stopTrigger?.();
    this.stopTrigger = null;
    this.firstSwap?.kill();
    this.firstSwap = null;
  }
}
