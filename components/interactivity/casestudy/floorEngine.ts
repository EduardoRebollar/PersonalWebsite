import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { Crowd } from './crowd';
import {
  COUNT_Y,
  PERSON_SIZE,
  SHAPES,
  drawingOrder,
  facingOf,
  floorsIn,
  giveWay,
  pushBehind,
  pushed,
  pushedWalls,
  wayTo,
  roomTransform,
  type Floor,
} from './floorPlan';
import { forgetNarrow, layoutOf, watchLayout, type Layout } from './layout';

/** A new measure: the walls slide to their places while the doors stand open. */
const WALLS_S = 0.8;
const DOORS_OPEN_S = 2.3;
/** Walking takes longer the further it is, up to a limit, and people set off in sevens. */
const WALK_S = { least: 0.7, perUnit: 0.0024, most: 1.8 } as const;
const FIRST_OFF_S = 0.12;
const NEXT_OFF_S = 0.06;
const SETS_OFF_IN = 7;
/** Moving someone to another place in the drawing order cancels their transitions, so colors change once that has been painted. */
const COLORS_AFTER_S = 0.05;
/** The people push the wall back: soon after a drag, a little later after a key, in case another follows. */
const HOME_S = 1.2;
const AFTER_DRAG_S = 0.2;
const AFTER_KEY_S = 0.7;
/** How far a pushed person slides per radian of stride. */
const SHUFFLE = 13;
/** A middle room thinner than this is only there while the walls slide. */
const A_ROOM = 2;
const GLIDE = 'power2.inOut';

/** How far the drawing reaches past the plan on both sides together, for the outer walls. */
export const OUTER_WALLS = 32;

/** What the engine moves. MeasureFloor draws all of it. */
const partsOf = (svg: SVGSVGElement) => {
  const part = (name: string): Element => {
    const found = svg.querySelector(`.${name}`);
    if (!found) throw new Error(`The floor plan has no .${name}`);
    return found;
  };
  return {
    svg,
    people: [...svg.querySelectorAll<SVGGElement>('.bp-p')],
    sameRoom: part('bp-fill-paper'),
    interactiveRoom: part('bp-fill-interactive'),
    sameWall: part('bp-wall-same'),
    interactiveWall: part('bp-wall-interactive'),
    sameCount: part('bp-num-same'),
    handle: part('bp-hold'),
  };
};

/**
 * The plan of one measure's floor. Picking another measure slides the walls and
 * walks everyone to their new side. Pushing a wall pushes the people behind it,
 * who lean on it and push it back once it's let go.
 *
 * Walks and pushes add up: `walls` is where the walls stand (or slide), `push`
 * how far somebody holds them from there. So any of it can be interrupted, and
 * nobody jumps. All of it is written straight to the drawing, never to React
 * state. Tweens live in a `gsap.context()` that `detach()` reverts. Under
 * reduced motion the wall still follows the pointer and the keys, but nothing
 * moves by itself.
 */
export class FloorEngine {
  private readonly crowd = new Crowd(PERSON_SIZE);
  private layout: Layout = 'wide';
  private floor: Floor;
  private walls: { same: number; interactive: number };
  private readonly push = { by: 0 };
  /** Everyone in the order they're drawn in now. */
  private drawn: readonly number[];
  /** People on their way through a gap. They fill in, or empty, as they cross the interactive room's wall. */
  private readonly crossing = new Set<number>();
  /** The push the pointer started from and where, or null when nobody holds the wall. */
  private grip: { push: number; at: number } | null = null;
  private parts: ReturnType<typeof partsOf> | null = null;
  private ctx: gsap.Context | null = null;
  private change: gsap.core.Timeline | null = null;
  private homing: gsap.core.Tween | null = null;
  private stopWatching: (() => void) | null = null;

  /** The server draws floor `now` in the wide layout, with the people in its drawing order. */
  constructor(private now: number) {
    this.floor = floorsIn.wide[now]!;
    this.walls = { ...this.floor.walls };
    this.drawn = drawingOrder(this.floor);
  }

  attach(svg: SVGSVGElement): void {
    const parts = partsOf(svg);
    // Numbered by person from here on, not by place in the drawing.
    const people = [...parts.people];
    this.drawn.forEach((person, i) => (people[person] = parts.people[i]!));
    this.parts = { ...parts, people };
    this.ctx = gsap.context(() => {});
    this.crowd.attach(people, (el, [x], person) => {
      if (this.crossing.has(person)) el.classList.toggle('on', x > this.wallsNow().interactive);
    });
    this.layIn(layoutOf(svg));
    this.stopWatching = watchLayout(svg, (layout) => {
      if (layout !== this.layout) this.layIn(layout);
    });
  }

  detach(): void {
    this.stopWatching?.();
    this.stopWatching = null;
    this.standStill();
    this.crowd.detach();
    this.ctx?.revert();
    this.ctx = null;
    this.parts = null;
  }

  /** Rearranges everything for another measure, from wherever it is now. */
  show(now: number): void {
    if (now === this.now) return;
    this.homing?.kill();
    this.grip = null;
    this.walls = this.wallsNow();
    this.push.by = 0;
    this.now = now;
    this.floor = floorsIn[this.layout][now]!;
    if (!this.parts) return;

    const { floor } = this;
    this.stack();
    this.crossing.clear();
    floor.spots.forEach((_, person) => this.sendHome(person));
    this.slideWalls();
  }

  grab(clientX: number): void {
    this.homing?.kill();
    this.grip = { push: pushBehind(this.floor, this.push.by), at: this.unitsAt(clientX) };
  }

  drag(clientX: number): void {
    if (this.grip) this.pushTo(giveWay(this.floor, this.grip.push + this.unitsAt(clientX) - this.grip.at));
  }

  drop(): void {
    if (!this.grip) return;
    this.grip = null;
    this.pushBack(AFTER_DRAG_S);
  }

  /** One arrow key: -1 is left, 1 is right. */
  step(way: -1 | 1): void {
    this.homing?.kill();
    this.pushTo(giveWay(this.floor, pushBehind(this.floor, this.push.by) + way * this.floor.shape.keyPush));
    this.pushBack(AFTER_KEY_S);
  }

  /** Puts everything in its place in one of the two layouts, at once. */
  private layIn(layout: Layout): void {
    this.standStill();
    this.layout = layout;
    this.floor = floorsIn[layout][this.now]!;
    this.walls = { ...this.floor.walls };
    this.push.by = 0;
    this.stack();
    this.floor.spots.forEach(({ at }, person) => this.crowd.place(person, at, 'st', facingOf(person)));
    this.colorEveryone();
    this.drawWalls();
  }

  /** Drops the wall and whatever was still moving. */
  private standStill(): void {
    this.change?.kill();
    this.homing?.kill();
    this.change = this.homing = null;
    this.crossing.clear();
    this.grip = null;
    this.parts?.svg.classList.remove('open');
  }

  /* ---- The people ------------------------------------------------------------------ */

  /** People in front are drawn in front. */
  private stack(): void {
    const { floor } = this;
    this.drawn = drawingOrder(floor);
    this.crowd.stack((person) => floor.spots[person]!.at[1]);
  }

  /** Walks someone to their place on the floor. */
  private sendHome(person: number): void {
    const { floor, crowd } = this;
    const spot = floor.spots[person]!;
    if (!spot.room) return;
    const here = crowd.whereIs(person);
    const stops = wayTo(floor, here, spot.at);
    if (stops.length > 1) this.crossing.add(person);
    const far = Math.hypot(spot.at[0] - here[0], spot.at[1] - here[1]);
    crowd.walk(person, {
      stops,
      seconds: Math.min(WALK_S.most, WALK_S.least + far * WALK_S.perUnit),
      wait: FIRST_OFF_S + (person % SETS_OFF_IN) * NEXT_OFF_S,
      pose: 'st',
      facing: facingOf(person),
      drift: () => pushed(floor, spot, this.push.by).x - spot.at[0],
      onArrive: () => {
        // The wall may have been pushed past their place, so the last crossing doesn't settle it.
        this.crossing.delete(person);
        this.colorIn(person);
        this.stand(person);
      },
    });
  }

  /** Puts someone in their place, up against the wall if it has reached them. */
  private stand(person: number): void {
    const spot = this.floor.spots[person]!;
    if (!spot.room) return;
    const [home, y] = spot.at;
    const { x, leaning } = pushed(this.floor, spot, this.push.by);
    if (leaning) this.crowd.lean(person, [x, y], x > home ? -1 : 1, (x - home) / SHUFFLE + person);
    else this.crowd.place(person, [x, y], 'st', facingOf(person));
  }

  /** Filled in at the interactive version, outlined everywhere else. Nobody's there without a usable timing. */
  private colorIn(person: number): void {
    const { room } = this.floor.spots[person]!;
    const { classList } = this.parts!.people[person]!;
    classList.toggle('gone', room === null);
    if (!this.crossing.has(person)) classList.toggle('on', room === 'interactive');
  }

  private colorEveryone(): void {
    this.floor.spots.forEach((_, person) => this.colorIn(person));
  }

  /* ---- The walls --------------------------------------------------------------------- */

  private slideWalls(): void {
    this.change?.kill();
    const { walls } = this.floor;
    if (prefersReducedMotion()) {
      this.walls = { ...walls };
      this.colorEveryone();
      this.drawWalls();
      return;
    }
    const { classList } = this.parts!.svg;
    classList.add('open');
    this.ctx?.add(() => {
      this.change = gsap
        .timeline()
        .to(this.walls, { ...walls, duration: WALLS_S, ease: GLIDE, onUpdate: () => this.drawWalls() }, 0)
        .call(() => this.colorEveryone(), undefined, COLORS_AFTER_S)
        .call(() => classList.remove('open'), undefined, DOORS_OPEN_S);
    });
  }

  /** Holds the walls `by` units from their place. Everyone who isn't on their way somewhere moves with them. */
  private pushTo(by: number): void {
    this.push.by = by;
    this.drawWalls();
    this.floor.spots.forEach((_, person) => {
      if (!this.crowd.isWalking(person)) this.stand(person);
    });
  }

  private pushBack(wait: number): void {
    this.homing?.kill();
    this.ctx?.add(() => {
      this.homing = gsap.to(this.push, {
        by: 0,
        duration: prefersReducedMotion() ? 0 : HOME_S,
        delay: wait,
        ease: GLIDE,
        onUpdate: () => this.pushTo(this.push.by),
        onComplete: () => this.pushTo(0),
      });
    });
  }

  private wallsNow(): { same: number; interactive: number } {
    return pushedWalls({ ...this.floor, walls: this.walls }, this.push.by);
  }

  private drawWalls(): void {
    if (!this.parts) return;
    const { sameRoom, interactiveRoom, sameWall, interactiveWall, sameCount, handle } = this.parts;
    [sameRoom, interactiveRoom, sameWall, interactiveWall, sameCount, handle].forEach(forgetNarrow);
    const { same, interactive } = this.wallsNow();
    const { countAt } = this.floor.shape;
    const move = (el: Element, x: number, y = 0) => el.setAttribute('transform', `translate(${x.toFixed(1)} ${y})`);
    sameRoom.setAttribute('transform', roomTransform(same, this.floor.shape));
    interactiveRoom.setAttribute('transform', roomTransform(interactive, this.floor.shape));
    move(sameWall, same);
    sameWall.setAttribute('opacity', same > A_ROOM && interactive - same > A_ROOM ? '1' : '0');
    move(interactiveWall, interactive);
    move(handle, interactive);
    move(sameCount, same + countAt.same, COUNT_Y);
  }

  /** The pointer's place in units of the plan. In either layout, the drawing is as wide as the wide plan. */
  private unitsAt(clientX: number): number {
    if (!this.parts) return 0;
    const { left, width } = this.parts.svg.getBoundingClientRect();
    return ((clientX - left) / width) * (SHAPES.wide.width + OUTER_WALLS);
  }
}
