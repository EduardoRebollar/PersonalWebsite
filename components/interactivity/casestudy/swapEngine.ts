import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { Crowd, pathLength } from './crowd';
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
  private onHalf: ((half: Half) => void) | null = null;
  private ctx: gsap.Context | null = null;
  private stopTrigger: (() => void) | null = null;
  private firstSwap: gsap.core.Tween | null = null;

  /** `plan` holds the drawing, with the people in the order `seating.ts` lists them. */
  attach(plan: HTMLElement, onHalf: (half: Half) => void): void {
    this.onHalf = onHalf;
    this.ctx = gsap.context(() => {});
    this.crowd.attach(plan.querySelectorAll<SVGGElement>('.bp-p'), (el, at) =>
      el.classList.toggle('on', isInteractive(at)),
    );
    seatsIn(this.half).forEach((seat, i) => this.crowd.place(i, seat.at, 'si'));
    if (prefersReducedMotion()) return;
    this.stopTrigger = playOnce(plan, SHARE.swap, () =>
      this.ctx?.add(() => {
        this.firstSwap = gsap.delayedCall(FIRST_SWAP_WAIT_S, () => this.swap());
      }),
    );
  }

  detach(): void {
    this.cancelFirstSwap();
    this.crowd.detach();
    this.ctx?.revert();
    this.ctx = null;
    this.onHalf = null;
  }

  /** Sends everyone to the version they aren't using. */
  swap(): void {
    this.cancelFirstSwap();
    const from = seatsIn(this.half);
    this.half = this.half === 1 ? 2 : 1;
    this.onHalf?.(this.half);
    seatsIn(this.half).forEach((seat, i) => {
      const here = this.crowd.whereIs(i);
      if (atDesk(seat, here)) {
        // Pressed again before this person had set off.
        this.crowd.place(i, seat.at, 'si');
        return;
      }
      const stops = wayTo(seat, here);
      const start = from[i]!;
      const settingOff = atDesk(start, here);
      // Someone caught partway keeps their pace, and doesn't wait their turn.
      const whole = pathLength([start.at, ...wayTo(seat, start.at)]);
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
