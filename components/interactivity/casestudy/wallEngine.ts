import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { SHARE, playOnce } from './scrollTrigger';

/** One press of an arrow key, in percent of the box. */
const KEY_STEP = 4;
/** Sliding back to the data: soon after a drag, a little later after a key, in case another follows. */
const HOME_S = 0.9;
const AFTER_DRAG_S = 0.12;
const AFTER_KEY_S = 0.6;
/** The slide into place on arrival. */
const ARRIVE_S = 1.3;
const ARRIVE_WAIT_S = 0.25;
/** The nudge: three shoves, each smaller than the last, the first a little over 3%. */
const NUDGE_S = 1.5;
const NUDGE_WAIT_S = 2.7;
const NUDGE_BY = 3.2;
/** GSAP's `power2.inOut` is the design's own curve, a cubic that starts and stops at rest. */
const GLIDE = 'power2.inOut';

export type WallPlan = {
  /** Where the wall belongs, in percent from the left. */
  at: number;
  /** Leave it where it's dropped. Otherwise it slides back to `at`. */
  stay: boolean;
  /** Start here instead, and slide to `at` on arrival. */
  from?: number;
  /** A small shove soon after the page opens, to show that the wall moves. */
  nudge: boolean;
};

/** How far a wall can go. One that slides back may be pushed almost to the edge. */
export const wallReach = (stay: boolean): { min: number; max: number } => (stay ? { min: 5, max: 95 } : { min: 1, max: 99 });

/**
 * Moves a wall between two versions. Its position lives here, not in React
 * state: every change writes `--w` straight to the box, and CSS does the rest.
 * A press always takes over from whatever is moving. Tweens live in a
 * `gsap.context()` that `detach()` reverts. Under reduced motion the wall still
 * follows the pointer and the keys, but never moves by itself.
 */
export class WallEngine {
  private box: HTMLElement | null = null;
  private post: HTMLElement | null = null;
  private onMove: ((x: number) => void) | undefined;
  private ctx: gsap.Context | null = null;
  private moving: gsap.core.Tween | null = null;
  private stopTrigger: (() => void) | null = null;
  private readonly pos: { x: number };
  /** How far from the wall's middle the pointer took hold of it, or null when nobody has. */
  private grip: number | null = null;

  constructor(private readonly plan: WallPlan) {
    this.pos = { x: plan.at };
  }

  attach(box: HTMLElement, post: HTMLElement, onMove?: (x: number) => void): void {
    this.box = box;
    this.post = post;
    this.onMove = onMove;
    this.ctx = gsap.context(() => {});
    const { at, from, nudge } = this.plan;
    this.set(at);
    if (prefersReducedMotion()) return;
    if (from !== undefined) {
      this.set(from);
      this.stopTrigger = playOnce(box, SHARE.wall, () => this.slideTo(at, ARRIVE_S, ARRIVE_WAIT_S));
    }
    if (nudge) this.shove();
  }

  detach(): void {
    this.stopTrigger?.();
    this.stopTrigger = null;
    this.stop();
    this.ctx?.revert();
    this.ctx = null;
    this.grip = null;
    this.box = null;
    this.post = null;
    this.onMove = undefined;
  }

  grab(clientX: number): void {
    this.stop();
    this.grip = this.percentAt(clientX) - this.pos.x;
  }

  drag(clientX: number): void {
    if (this.grip !== null) this.push(this.percentAt(clientX) - this.grip);
  }

  drop(): void {
    if (this.grip === null) return;
    this.grip = null;
    this.goHome(AFTER_DRAG_S);
  }

  /** One arrow key: -1 is left, 1 is right. */
  step(way: -1 | 1): void {
    this.stop();
    this.push(this.pos.x + way * KEY_STEP);
    this.goHome(AFTER_KEY_S);
  }

  private goHome(wait: number): void {
    if (!this.plan.stay) this.slideTo(this.plan.at, prefersReducedMotion() ? 0 : HOME_S, wait);
  }

  private slideTo(x: number, seconds: number, wait: number): void {
    this.play(() =>
      gsap.to(this.pos, {
        x,
        duration: seconds,
        delay: wait,
        ease: GLIDE,
        onUpdate: () => this.draw(),
        onComplete: () => this.set(x),
      }),
    );
  }

  private shove(): void {
    const { at } = this.plan;
    const run = { k: 0 };
    this.play(() =>
      gsap.to(run, {
        k: 1,
        duration: NUDGE_S,
        delay: NUDGE_WAIT_S,
        ease: 'none',
        onUpdate: () => this.set(at - NUDGE_BY * Math.sin(run.k * Math.PI * 3) * (1 - run.k)),
        onComplete: () => this.set(at),
      }),
    );
  }

  /** Runs one tween at a time, inside the context, so a new one always replaces the last. */
  private play(start: () => gsap.core.Tween): void {
    this.stop();
    this.ctx?.add(() => {
      this.moving = start();
    });
  }

  private stop(): void {
    this.moving?.kill();
    this.moving = null;
  }

  private push(x: number): void {
    const { min, max } = wallReach(this.plan.stay);
    this.set(gsap.utils.clamp(min, max, x));
  }

  private set(x: number): void {
    this.pos.x = x;
    this.draw();
  }

  private draw(): void {
    const { x } = this.pos;
    this.box?.style.setProperty('--w', `${x}%`);
    this.post?.setAttribute('aria-valuenow', String(Math.round(x)));
    this.onMove?.(x);
  }

  /** The pointer's place in percent of the box, inside any border. */
  private percentAt(clientX: number): number {
    const box = this.box;
    if (!box) return this.pos.x;
    return ((clientX - box.getBoundingClientRect().left - box.clientLeft) / box.clientWidth) * 100;
  }
}
