import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { walkingPace } from './ease';
import { forgetNarrow } from './layout';
import {
  STRIDE,
  footTransform,
  leanTransform,
  limbPath,
  placeTransform,
  stride,
  type Facing,
  type Joints,
  type Leg,
  type Point,
  type Pose,
} from './stride';

/** Turning to face the other way takes at least this much sideways travel in one leg of a walk. */
const TURN_PAST = 3;
/** Anything shorter than this isn't worth a walk. */
const NO_WALK = 2;

export type SetStride = (phase: number, pushing?: boolean) => void;

/**
 * Takes hold of the arms and legs of one person's side view. The function it
 * returns puts them where they are at a moment in a stride. Everything else
 * about the person stays put. See People.tsx for the class names.
 */
export function rig(person: Element): SetStride {
  const all = (part: string) => [...person.querySelectorAll(`.sd .${part}`)];
  const legs = [
    { limb: all('l1'), foot: all('l1f') },
    { limb: all('l2'), foot: all('l2f') },
  ] as const;
  const arms = [
    { limb: all('a1'), sleeve: all('a1s'), hand: all('a1h') },
    { limb: all('a2'), sleeve: all('a2s'), hand: all('a2h') },
  ] as const;
  const body = all('up');
  const whole = all('bob');
  const write = (els: Element[], name: string, value: string) => {
    for (const el of els) el.setAttribute(name, value);
  };

  const setLeg = ({ limb, foot }: (typeof legs)[number], leg: Leg) => {
    write(limb, 'd', limbPath(leg.joints));
    write(foot, 'transform', footTransform(leg.foot));
  };
  const setArm = ({ limb, sleeve, hand }: (typeof arms)[number], joints: Joints) => {
    const [shoulder, elbow, [x, y]] = joints;
    write(limb, 'd', limbPath(joints));
    write(sleeve, 'd', limbPath([shoulder, elbow]));
    write(hand, 'cx', x.toFixed(1));
    write(hand, 'cy', y.toFixed(1));
  };

  return (phase, pushing = false) => {
    const now = stride(phase, pushing);
    setLeg(legs[0], now.nearLeg);
    setLeg(legs[1], now.farLeg);
    setArm(arms[0], now.nearArm);
    setArm(arms[1], now.farArm);
    write(body, 'transform', leanTransform(now.lean));
    write(whole, 'transform', `translate(0 ${now.dip.toFixed(1)})`);
  };
}

/** Where a walk goes, and how the person ends up. */
export type Walk = {
  /** Corners to walk to, the last one being the place to stop. */
  stops: readonly Point[];
  seconds: number;
  wait?: number;
  /** Once there. */
  pose: Pose;
  facing?: Facing;
  /** How far to the side of the last stop to end up. Asked at every step, for a room that's being pushed around. */
  drift?: () => number;
  onArrive?: () => void;
};

/** Hears every step person `i` takes. */
type OnMove = (el: SVGGElement, at: Point, i: number) => void;

type Walker = {
  readonly i: number;
  readonly el: SVGGElement;
  readonly setStride: SetStride;
  at: Point;
  facing: Facing;
  pose: Pose | null;
  walk: gsap.core.Tween | null;
};

/**
 * Moves a set of people around a plan. The server draws them where they belong;
 * after that their places live here, not in React state, and are written
 * straight to the drawings. Each walk is one tween on the distance covered, so
 * the feet always match the ground, and nothing runs once everyone has arrived.
 * Tweens live in a `gsap.context()` that `detach()` reverts. Under reduced
 * motion people are simply at their destination.
 */
export class Crowd {
  private people: Walker[] = [];
  private onMove: OnMove | undefined;
  private ctx: gsap.Context | null = null;

  /** `size`: how large people are drawn, 1 being 100 units tall. */
  constructor(private readonly size: number) {}

  /** `onMove` hears every step, to change a person as they cross into another room. Place everyone right after this. */
  attach(els: Iterable<SVGGElement>, onMove?: OnMove): void {
    this.ctx = gsap.context(() => {});
    this.onMove = onMove;
    this.people = [...els].map((el, i) => {
      forgetNarrow(el);
      return { i, el, setStride: rig(el), at: [0, 0], facing: 1, pose: null, walk: null };
    });
  }

  detach(): void {
    for (const person of this.people) person.walk?.kill();
    this.ctx?.revert();
    this.ctx = null;
    this.onMove = undefined;
    this.people = [];
  }

  /** Where person `i` is now. Everyone is numbered in the order they were attached. */
  whereIs(i: number): Point {
    return this.person(i).at;
  }

  /** On a walk, or waiting to set off. */
  isWalking(i: number): boolean {
    return this.person(i).walk !== null;
  }

  /** Puts someone somewhere, at once. */
  place(i: number, at: Point, pose: Pose, facing: Facing = 1): void {
    const person = this.person(i);
    this.halt(person);
    this.put(person, at, facing, pose);
  }

  /** Puts someone up against a wall, both hands on it. `phase` is where their feet are in the stride. */
  lean(i: number, at: Point, facing: Facing, phase: number): void {
    this.place(i, at, 'sd', facing);
    this.person(i).setStride(phase, true);
  }

  /** Walks someone along `stops` from wherever they are, replacing any walk they were on. */
  walk(i: number, { stops, seconds, wait = 0, pose, facing = 1, drift, onArrive }: Walk): void {
    const person = this.person(i);
    const corners = [person.at, ...stops];
    const end = corners[corners.length - 1]!;
    const length = pathLength(corners);
    const arrive = () => {
      this.place(i, end, pose, facing);
      onArrive?.();
    };
    if (prefersReducedMotion() || length < NO_WALK) {
      arrive();
      return;
    }
    this.halt(person);
    const covered = { distance: 0 };
    this.ctx?.add(() => {
      person.walk = gsap.to(covered, {
        distance: length,
        duration: seconds,
        delay: wait,
        ease: walkingPace,
        onUpdate: () => {
          const { at, sideways } = alongPath(corners, covered.distance);
          const aside = drift ? (drift() * covered.distance) / length : 0;
          const turned = Math.abs(sideways) > TURN_PAST;
          this.put(person, [at[0] + aside, at[1]], turned ? (sideways > 0 ? 1 : -1) : person.facing, 'sd');
          person.setStride(covered.distance / (this.size * STRIDE));
        },
        onComplete: arrive,
      });
    });
  }

  /** People lower on the plan stand in front. `height` is how far down person `i` is, or will be. */
  stack(height: (i: number) => number): void {
    const order = this.people
      .map(({ el }, i) => ({ el, height: height(i) }))
      .sort((a, b) => a.height - b.height)
      .map(({ el }) => el);
    if (order.every((el, i) => i === 0 || order[i - 1]!.nextElementSibling === el)) return;
    for (const el of order) el.parentNode?.appendChild(el);
  }

  private person(i: number): Walker {
    const person = this.people[i];
    if (!person) throw new Error(`Nobody number ${i} in this crowd`);
    return person;
  }

  private halt(person: Walker): void {
    person.walk?.kill();
    person.walk = null;
  }

  private put(person: Walker, at: Point, facing: Facing, pose: Pose): void {
    person.at = at;
    person.facing = facing;
    if (person.pose !== pose) {
      person.pose = pose;
      person.el.dataset.pose = pose;
    }
    person.el.setAttribute('transform', placeTransform(at, this.size, facing));
    this.onMove?.(person.el, at, person.i);
  }
}

/* ---- Paths ------------------------------------------------------------------------ */

const distance = (a: Point, b: Point): number => Math.hypot(b[0] - a[0], b[1] - a[1]);

export const pathLength = (corners: readonly Point[]): number =>
  corners.slice(1).reduce((sum, corner, i) => sum + distance(corners[i]!, corner), 0);

/** The point `covered` along a path, and which way the leg it's on goes. */
export function alongPath(
  corners: readonly Point[],
  covered: number,
): { at: Point; sideways: number; down: number } {
  let left = covered;
  let i = 1;
  for (; i < corners.length - 1; i++) {
    const leg = distance(corners[i - 1]!, corners[i]!);
    if (left <= leg) break;
    left -= leg;
  }
  const a = corners[i - 1]!;
  const b = corners[i]!;
  const leg = distance(a, b);
  const k = leg ? Math.min(1, left / leg) : 1;
  const sideways = b[0] - a[0];
  const down = b[1] - a[1];
  return { at: [a[0] + sideways * k, a[1] + down * k], sideways, down };
}
