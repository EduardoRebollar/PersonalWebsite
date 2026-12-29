import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { PLAN, leafTransform, toReading, valueTowards } from './doorPlan';
import { doorSpring } from './ease';
import { SHARE, playOnce } from './scrollTrigger';

/** Swinging back to the estimate: soon after a drag, a little later after a key, in case another follows. */
const SWING_S = 1.1;
const AFTER_DRAG_S = 0.35;
const AFTER_KEY_S = 1.1;
/** On arrival it swings open from zero. */
const ARRIVE_WAIT_S = 0.2;
/** One press of an arrow key, as a share of the limit. */
const KEY_STEP = 0.08;
/** The leaf keeps up to this distance from the pointer that took hold of it, as a share of the limit. About 8 degrees. */
const GRIP = 0.11;

export type DoorTest = {
  /** Where the door rests: the estimated difference. */
  estimate: number;
  /** The largest difference it can swing to. */
  limit: number;
};

/** Hears the value under the leaf while somebody has moved it, and null once it's back at the estimate. */
type OnRead = (reading: number | null) => void;

/**
 * Swings one door. Its value lives here and is written straight to the leaf;
 * React only hears readings of two decimals. A press always takes over from
 * whatever is moving. Tweens live in a `gsap.context()` that `detach()`
 * reverts. Under reduced motion the door still follows the pointer and the
 * keys, but goes back to its estimate in one step.
 */
export class DoorEngine {
  private svg: SVGSVGElement | null = null;
  private leaf: SVGGElement | null = null;
  private onRead: OnRead | null = null;
  private ctx: gsap.Context | null = null;
  private swing: gsap.core.Tween | null = null;
  private stopTrigger: (() => void) | null = null;
  private readonly door: { value: number };
  /** From the pointer to the leaf, as a difference in value, or null when nobody holds it. */
  private grip: number | null = null;

  constructor(private readonly test: DoorTest) {
    this.door = { value: test.estimate };
  }

  attach(svg: SVGSVGElement, leaf: SVGGElement, onRead: OnRead): void {
    this.svg = svg;
    this.leaf = leaf;
    this.onRead = onRead;
    this.ctx = gsap.context(() => {});
    this.set(this.test.estimate);
    if (prefersReducedMotion()) return;
    this.set(0);
    this.stopTrigger = playOnce(svg, SHARE.door, () => this.swingBack(ARRIVE_WAIT_S));
  }

  detach(): void {
    this.stop();
    this.ctx?.revert();
    this.ctx = null;
    this.grip = null;
    this.svg = null;
    this.leaf = null;
    this.onRead = null;
  }

  grab(clientX: number, clientY: number): void {
    this.stop();
    const reach = GRIP * this.test.limit;
    this.grip = gsap.utils.clamp(-reach, reach, this.door.value - this.valueUnder(clientX, clientY));
    this.read();
  }

  drag(clientX: number, clientY: number): void {
    if (this.grip !== null) this.push(this.valueUnder(clientX, clientY) + this.grip);
  }

  drop(): void {
    if (this.grip === null) return;
    this.grip = null;
    this.swingBack(AFTER_DRAG_S);
  }

  /** One arrow key: -1 is left, 1 is right. */
  step(way: -1 | 1): void {
    this.stop();
    this.push(this.door.value + way * KEY_STEP * this.test.limit);
    this.swingBack(AFTER_KEY_S);
  }

  private swingBack(wait: number): void {
    const { estimate } = this.test;
    this.stop();
    this.ctx?.add(() => {
      this.swing = gsap.to(this.door, {
        value: estimate,
        duration: prefersReducedMotion() ? 0 : SWING_S,
        delay: wait,
        ease: doorSpring,
        onUpdate: () => this.draw(),
        onComplete: () => {
          this.set(estimate);
          this.onRead?.(null);
        },
      });
    });
  }

  /** Stops the door where it is. If it hasn't swung open yet, it won't any more. */
  private stop(): void {
    this.stopTrigger?.();
    this.stopTrigger = null;
    this.swing?.kill();
    this.swing = null;
  }

  private push(value: number): void {
    const { limit } = this.test;
    this.set(gsap.utils.clamp(-limit, limit, value));
    this.read();
  }

  private read(): void {
    this.onRead?.(toReading(this.door.value));
  }

  private set(value: number): void {
    this.door.value = value;
    this.draw();
  }

  private draw(): void {
    this.leaf?.setAttribute('transform', leafTransform(this.door.value, this.test.limit));
  }

  private valueUnder(clientX: number, clientY: number): number {
    if (!this.svg) return this.door.value;
    const { left, top, width } = this.svg.getBoundingClientRect();
    const scale = PLAN.width / width;
    return valueTowards([(clientX - left) * scale, (clientY - top) * scale], this.test.limit);
  }
}
