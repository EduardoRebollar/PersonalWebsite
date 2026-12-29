import { alongPath, pathLength, rig, type SetStride } from './crowd';
import { Footprints } from './footprints';
import { STRIDE, type Point, type Pose } from './stride';
import { measureRoutes, type StrollRoute } from './strollRoutes';

/** How large they're drawn, 1 being 100 units tall, and how fast they walk, in pixels a second. */
const SIZE = 0.54;
const PACE = 56;
/** From one footprint to the next, and how large those are. */
const PRINT_EVERY = 23;
const PRINT_SIZE = 0.5;
/** Standing up, a person sways and bobs as they come towards you. */
const SWAY = 3.4;
const BOB = 1.6;
/** A leg this much wider than it is tall is walked in profile. */
const PROFILE = 1.2;

/** How often to look for a route to send someone down. */
const LOOK_EVERY_MS = 400;
const INDOORS_AT_ONCE = 2;
/** Someone this far above or below the window has left it. */
const GONE = { above: 120, below: 70 } as const;
/** How long a route rests after a full walk (each a little different), and after its walker left the window. */
const restAfterWalk = (route: number): number => 7000 + ((route * 2300) % 6000);
const REST_AFTER_LEAVING_MS = 2500;
/** No step covers more time than this, after a slow frame or a while in another tab. */
const LONGEST_FRAME_MS = 60;
/** The strips are too narrow for them below this. casestudy.css hides them at the same width. */
const ROOM_TO_WALK = '(min-width: 1000px)';

type Walker = { svg: SVGSVGElement; person: SVGGElement; pose: Pose; setStride: SetStride };
type Stroll = {
  walker: Walker;
  corners: readonly Point[];
  length: number;
  covered: number;
  lastPrint: number;
};
type View = { top: number; bottom: number };

/**
 * Sends people for a walk. One person at a time per route, two at most inside
 * the building, and only on routes that are on screen: someone who leaves the
 * window is done, and their route rests before the next person sets off.
 *
 * One frame loop moves everybody. It reads the page once, then writes, and it
 * stops when nobody is out, when the background is paused and in a hidden tab.
 * Going down the page people face you; along it they walk in profile.
 */
export class StrollEngine {
  private page: HTMLElement | null = null;
  private prints: Footprints | null = null;
  private free: Walker[] = [];
  private readonly out = new Map<number, Stroll>();
  private readonly restUntil = new Map<number, number>();
  /** Measured when needed, and again after the page changes size. */
  private routes: StrollRoute[] | null = null;
  private resized: ResizeObserver | null = null;
  private lookout: number | undefined;
  private frame = 0;
  private lastFrame = 0;

  attach(people: HTMLElement, prints: HTMLElement): void {
    this.page = people.closest<HTMLElement>('.bp-cs');
    if (!this.page) return;
    this.prints = new Footprints([...prints.querySelectorAll('svg')]);
    this.free = [...people.querySelectorAll('svg')].flatMap((svg) => {
      const person = svg.querySelector<SVGGElement>('.bp-p');
      return person ? [{ svg, person, pose: 'st', setStride: rig(person) }] : [];
    });
    this.resized = new ResizeObserver(() => {
      this.routes = null;
      this.sendAllHome();
    });
    this.resized.observe(this.page);
  }

  detach(): void {
    this.pause();
    this.sendAllHome();
    this.resized?.disconnect();
    this.resized = null;
    this.prints?.clear();
    this.prints = null;
    this.free = [];
    this.restUntil.clear();
    this.routes = null;
    this.page = null;
  }

  play(): void {
    this.pause();
    this.lookout = window.setInterval(this.look, LOOK_EVERY_MS);
    this.move();
  }

  /** Everyone stops where they are. */
  pause(): void {
    window.clearInterval(this.lookout);
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  /** Is there a route on screen that somebody could walk? */
  private readonly look = (): void => {
    if (!this.page || document.hidden || !window.matchMedia(ROOM_TO_WALK).matches) return;
    const view = viewOf(this.page);
    const now = performance.now();
    this.routes ??= measureRoutes(this.page);
    this.routes.forEach((route, i) => {
      if (this.isReady(route, i, view, now)) this.setOff(route, i, view);
    });
    this.move();
  };

  private isReady({ corners, indoors, showing, firstWait }: StrollRoute, i: number, view: View, now: number): boolean {
    if (this.out.has(i)) return false;
    const heights = corners.map(([, y]) => y);
    if (Math.max(...heights) < view.top + showing || Math.min(...heights) > view.bottom - showing) return false;
    const rested = this.restUntil.get(i);
    if (rested === undefined) this.restUntil.set(i, now + firstWait * 1000);
    if (rested === undefined || now < rested) return false;
    return !indoors || this.countIndoors() < INDOORS_AT_ONCE;
  }

  private countIndoors(): number {
    return [...this.out.keys()].filter((i) => this.routes?.[i]?.indoors).length;
  }

  /** From the start of the route, or from just above the window if it starts higher up. */
  private setOff({ corners }: StrollRoute, i: number, view: View): void {
    const length = pathLength(corners);
    let covered = 0;
    while (covered < length && alongPath(corners, covered).at[1] < view.top - 6) covered += 8;
    if (covered >= length) return;
    const walker = this.free.shift();
    if (!walker) return;
    const stroll: Stroll = { walker, corners, length, covered, lastPrint: covered };
    this.out.set(i, stroll);
    this.draw(stroll);
    walker.svg.style.visibility = 'visible';
  }

  private goHome(i: number, restMs: number): void {
    const stroll = this.out.get(i);
    if (!stroll) return;
    stroll.walker.svg.style.visibility = 'hidden';
    this.free.push(stroll.walker);
    this.out.delete(i);
    this.restUntil.set(i, performance.now() + restMs);
  }

  private sendAllHome(): void {
    for (const i of [...this.out.keys()]) this.goHome(i, REST_AFTER_LEAVING_MS);
  }

  private move(): void {
    if (this.frame || this.out.size === 0) return;
    this.lastFrame = performance.now();
    this.frame = requestAnimationFrame(this.step);
  }

  private readonly step = (now: number): void => {
    this.frame = 0;
    if (!this.page) return;
    const seconds = Math.min(LONGEST_FRAME_MS, Math.max(0, now - this.lastFrame)) / 1000;
    this.lastFrame = now;
    // The only read, before anything is written.
    const view = viewOf(this.page);
    for (const [i, stroll] of [...this.out]) {
      stroll.covered += PACE * seconds;
      const y = this.draw(stroll);
      if (stroll.covered >= stroll.length) this.goHome(i, restAfterWalk(i));
      else if (y - GONE.below > view.bottom || y < view.top - GONE.above) this.goHome(i, REST_AFTER_LEAVING_MS);
    }
    if (this.out.size) this.frame = requestAnimationFrame(this.step);
  };

  /** Puts someone where they've got to, and returns how far down the page that is. */
  private draw(stroll: Stroll): number {
    const { walker, corners, covered } = stroll;
    const { at: [x, y], sideways, down } = alongPath(corners, covered);
    const phase = covered / (SIZE * STRIDE);
    const isProfile = Math.abs(sideways) > Math.abs(down) * PROFILE;
    const pose: Pose = isProfile ? 'sd' : 'st';
    if (walker.pose !== pose) {
      walker.pose = pose;
      walker.person.dataset.pose = pose;
    }
    const bob = isProfile ? 0 : Math.abs(Math.sin(phase)) * BOB;
    walker.svg.style.transform = `translate(${x.toFixed(1)}px, ${(y - bob).toFixed(1)}px)`;
    if (isProfile) {
      walker.person.setAttribute('transform', `scale(${sideways < 0 ? -SIZE : SIZE} ${SIZE})`);
      walker.setStride(phase);
    } else {
      walker.person.setAttribute('transform', `rotate(${(Math.sin(phase) * SWAY).toFixed(2)}) scale(${SIZE})`);
    }
    if (covered - stroll.lastPrint > PRINT_EVERY) {
      stroll.lastPrint = covered;
      this.prints?.put(x, y - 2, Math.atan2(down, sideways), PRINT_SIZE);
    }
    return y;
  }
}

/** The part of the page that's in the window. */
function viewOf(page: HTMLElement): View {
  const top = -page.getBoundingClientRect().top;
  return { top, bottom: top + window.innerHeight };
}
