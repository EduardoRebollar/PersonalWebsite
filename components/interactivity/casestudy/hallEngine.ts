import { gsap } from 'gsap';
import { timePerQuestion } from '@/content/data/interactivity/caseStudy';
import { prefersReducedMotion } from '@/lib/motion';
import { rig } from './crowd';
import { PERSON_SIZE, clockAt, distanceBy, hasArrived, placeAt, type Version } from './hallPlan';
import { SHARE, playOnce } from './scrollTrigger';
import { STRIDE, placeTransform } from './stride';

/** Ten seconds of the study go by in one. */
const SPEED = 10;
/** The slower version's time, when both have arrived. */
const END = timePerQuestion.interactive;
/** The order the drawing lists its people and its clocks in. */
const VERSIONS: readonly Version[] = ['static', 'interactive'];

type Walker = {
  version: Version;
  el: SVGGElement;
  clock: Element;
  setStride: ReturnType<typeof rig>;
};

/**
 * Walks two people down their hallways. One tween moves the time, and both
 * people, their feet and their clocks are drawn from it, so they can't drift
 * apart. It plays once on arrival and again from the start on every press.
 * Under reduced motion both simply stand at the end.
 */
export class HallEngine {
  private walkers: Walker[] = [];
  private onWalk: ((walking: boolean) => void) | null = null;
  private ctx: gsap.Context | null = null;
  private walk: gsap.core.Tween | null = null;
  private stopTrigger: (() => void) | null = null;
  private readonly now = { seconds: END as number };

  /** `drawing` holds the hallways, each version's person and clock in the order of VERSIONS. */
  attach(drawing: HTMLElement, onWalk: (walking: boolean) => void): void {
    const people = drawing.querySelectorAll<SVGGElement>('.bp-p');
    const clocks = drawing.querySelectorAll('.bp-clock');
    this.walkers = VERSIONS.map((version, i) => {
      const el = people[i];
      const clock = clocks[i];
      if (!el || !clock) throw new Error(`The ${version} hallway has no person or no clock`);
      return { version, el, clock, setStride: rig(el) };
    });
    this.onWalk = onWalk;
    this.ctx = gsap.context(() => {});
    if (prefersReducedMotion()) {
      this.set(END);
      return;
    }
    this.set(0);
    this.stopTrigger = playOnce(drawing, SHARE.halls, () => this.start());
  }

  detach(): void {
    this.stop();
    this.ctx?.revert();
    this.ctx = null;
    this.onWalk = null;
    this.walkers = [];
  }

  /** Sends both off from the start, wherever they were. */
  start(): void {
    this.stop();
    if (prefersReducedMotion()) {
      this.set(END);
      return;
    }
    this.set(0);
    this.onWalk?.(true);
    this.ctx?.add(() => {
      this.walk = gsap.to(this.now, {
        seconds: END,
        duration: END / SPEED,
        ease: 'none',
        onUpdate: () => this.draw(),
        onComplete: () => {
          this.set(END);
          this.onWalk?.(false);
        },
      });
    });
  }

  private stop(): void {
    this.stopTrigger?.();
    this.stopTrigger = null;
    this.walk?.kill();
    this.walk = null;
  }

  private set(seconds: number): void {
    this.now.seconds = seconds;
    this.draw();
  }

  private draw(): void {
    const { seconds } = this.now;
    for (const { version, el, clock, setStride } of this.walkers) {
      const isWalking = seconds > 0 && !hasArrived(version, seconds);
      el.dataset.pose = isWalking ? 'sd' : 'st';
      el.setAttribute('transform', placeTransform(placeAt(version, seconds), PERSON_SIZE));
      if (isWalking) setStride(distanceBy(version, seconds) / (PERSON_SIZE * STRIDE));
      const time = clockAt(version, seconds);
      if (clock.textContent !== time) clock.textContent = time;
    }
  }
}
