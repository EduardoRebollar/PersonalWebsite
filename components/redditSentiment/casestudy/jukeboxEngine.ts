'use client';

import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { routeState } from '@/lib/routeState';
import { useInViewport } from '@/lib/useInViewport';
import type { View } from '@/content/data/redditSentiment/caseStudy';
import { EASE } from './ease';
import { LightShow } from './lightShow';
import { flickerOn } from './Neon';
import type { Sound } from './sound';
import { ARM_REST, PLATTER } from './Turntable';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * ask: waiting for a guess. change: a record is being swapped. play: the song
 * runs. told: the verdict is in. all: every record in this view has played.
 */
export type Phase = 'ask' | 'change' | 'play' | 'told' | 'all';

/** Tone-arm angles: resting, playing, and where it creeps to on a hit. */
const ARM = { rest: ARM_REST, play: 110, hit: 125 } as const;
/** Record speed in degrees a second. LPs turn slower. */
const SPIN: Record<View, number> = { week: 270, quarter: 200 };
/** Play all: one record every 62 ms for singles, 120 ms for LPs. */
const SWEEP_MS: Record<View, number> = { week: 62, quarter: 120 };
/** The neon dips on a flop: the dimmer's opacity at fixed points over 1.5 s. */
const sagAt = (p: number): number =>
  p < 0.08 ? 0 : p < 0.16 ? 0.7 : p < 0.22 ? 0.2 : p < 0.55 ? 0.78 : p < 0.62 ? 0.1 : p < 0.7 ? 0.6 : 0;

type RunOptions = { wait?: number; ease?: (x: number) => number; done?: () => void };

const noop = () => {};
const n1 = (v: number) => v.toFixed(1);

/**
 * Drives the jukebox: the arm, the record (spin, and its flights between the
 * rack and the platter), the sticker, the coin, the dimmer, Play all, the
 * opening (tubes flicker on, the room wakes), the bubbles, the light show, and
 * the sound that goes with them (the song, the coin's clinks, Play all's
 * notes; see sound.ts).
 * Everything is written straight to the DOM; the stage changes React state
 * only when someone presses something, or when a timed move lands (a record
 * swapped in, a verdict told, a record played during Play all).
 *
 * Timed moves are GSAP tweens inside one gsap.context(), so detaching reverts
 * them all. The spin is a speed that eases toward a target on every tick, so
 * the record has weight. Under reduced motion every move lands at once and
 * nothing spins, flickers or glows. Sound still answers a press.
 *
 * Ported from the design's logic: `run()`, `later()`, `fly()`, `arm()`,
 * `swing()`, `turn()`, `upright()`, `load()`, `call()`, `stamp()`, `sag()`,
 * `coin()`, `playAll()`, `go()`, `pipes()`, and the opening and leaving parts
 * of `componentDidMount()` / `componentDidUpdate()`.
 */
export class JukeboxEngine {
  private root: HTMLElement | null = null;
  private ctx: gsap.Context | null = null;
  private tweens = new Map<string, gsap.core.Tween>();
  private ro: ResizeObserver | null = null;
  private lights = new LightShow();
  private armAt: number = ARM.rest;
  /** The record's angle, speed and target speed, in degrees and degrees a second. */
  private ang = 0;
  private vel = 0;
  private want = 0;
  /** How quickly the speed reaches its target: high grabs, low coasts. */
  private grip = 5;
  private spinning = false;
  private spinLast = 0;
  /** A record is loading or playing. */
  private busy = false;
  /** Play all is running. */
  private sweeping = false;
  private sweepTimer = 0;
  private visible = true;

  constructor(private readonly sound: Sound) {}

  /* ---- Lifecycle ---------------------------------------------------------- */

  attach(root: HTMLElement, speaker: HTMLCanvasElement, floor: HTMLCanvasElement): void {
    this.root = root;
    this.ctx = gsap.context(noop);
    this.lights.attach(speaker, floor, this.calm());
    this.arm(ARM.rest);
    this.pipes();
    this.ro = new ResizeObserver(() => {
      this.pipes();
      this.lights.measure();
    });
    const stand = this.one('[data-stand]');
    if (stand) this.ro.observe(stand);
    this.ro.observe(floor);
    this.opening();
  }

  detach(): void {
    this.sound.hush();
    window.clearInterval(this.sweepTimer);
    this.stopSpin();
    this.ctx?.revert();
    this.ctx = null;
    this.tweens.clear();
    this.ro?.disconnect();
    this.ro = null;
    this.lights.detach();
    for (const t of this.all('[data-tube]')) t.classList.remove('rs-tube--dark');
    this.one('[data-fan]')?.classList.remove('on');
    this.one('[data-bub]')?.classList.remove('is-on', 'is-still');
    this.root = null;
    this.busy = false;
    this.sweeping = false;
    this.want = 0;
    this.vel = 0;
    this.ang = 0;
    this.armAt = ARM.rest;
    this.visible = true;
  }

  /** Presses that load, call or play are ignored while a record loads or plays. */
  canPress(): boolean {
    return !this.busy && !this.sweeping;
  }

  /** Switching views waits for a loading or playing record, but cuts Play all short. */
  canSwitch(): boolean {
    return !this.busy;
  }

  /** The light show runs only while the speaker panel or the floor is on screen. */
  setLightsVisible(v: boolean): void {
    this.lights.setVisible(v);
  }

  /**
   * Bubbles pause offscreen. Leaving stops the sound; leaving mid-song also
   * lets the record slow down and puts the arm back.
   */
  setVisible(v: boolean): void {
    if (v === this.visible) return;
    this.visible = v;
    this.one('[data-bub]')?.classList.toggle('is-still', !v);
    if (v) return;
    this.sound.hush();
    if (this.want) this.leave();
  }

  /* ---- Presses ------------------------------------------------------------ */

  /** Before loading a record: the sound stops, the lights idle, the record stops dead and the arm goes back. */
  stopRecord(): void {
    this.sound.hush();
    this.lights.show('idle');
    this.want = 0;
    this.vel = 0;
    this.stopSpin();
    this.swing(ARM.rest, 0.4);
  }

  /** The record on the platter turns back upright (picking it again). */
  upright(): void {
    const a = this.ang;
    this.run('up', 0.35, (p) => {
      if (this.want) return;
      this.ang = a + ((a > 180 ? 360 : 0) - a) * p;
      this.writeSpin();
    });
  }

  /**
   * Swap records: the old one flies back to its slot (0.42 s, after 0.2 s),
   * then `swap` puts the new one in state and it flies up from its slot and
   * turns flat (0.95 s).
   */
  change(from: number, to: number, swap: () => void): void {
    this.busy = true;
    this.upright();
    this.run('fly', 0.42, (p) => this.fly(from, 1 - p), {
      ease: EASE.flat,
      wait: 0.2,
      done: () => {
        this.fly(from, 0);
        this.ang = 0;
        this.writeSpin();
        swap();
        this.run('fly', 0.95, (p) => this.fly(to, p), {
          ease: EASE.flat,
          done: () => {
            this.busy = false;
          },
        });
      },
    });
  }

  /**
   * A call: the arm drops (0.55 s), the record speeds up, the song starts and
   * the lights follow it (0.52 s), then the verdict lands (1.95 s) through
   * `told`. A hit keeps spinning while the arm creeps in; a flop slows down
   * with the sound, the room dims and the arm lifts back.
   */
  play(view: View, up: boolean, told: () => void): void {
    this.busy = true;
    // The song starts later, outside this press: open the sound now (Safari).
    this.sound.wake();
    this.swing(ARM.play, 0.55);
    this.later(() => {
      if (!this.visible) return;
      this.turn(SPIN[view]);
      this.sound.song(up);
      this.lights.show('play');
    }, 0.52);
    this.later(() => {
      this.busy = false;
      told();
      this.lights.show(up ? 'hit' : 'flop');
      if (up) this.swing(ARM.hit, 16);
      else {
        this.turn(0, 1.5);
        this.sag();
        this.swing(ARM.rest, 0.6, 1.5);
      }
      this.stamp();
      if (!this.visible) this.leave();
    }, 1.95);
  }

  /** The coin clinks, jumps and spins (0.5 s), then `next` loads another record. */
  coin(next: () => void): void {
    if (!this.canPress()) return;
    const e = this.one<SVGSVGElement>('[data-coin]');
    if (!e || this.calm()) {
      next();
      return;
    }
    this.sound.clink();
    this.run(
      'coin',
      0.5,
      (p) => {
        const rise = -34 * Math.sin(Math.min(1, p * 1.25) * Math.PI) + (p > 0.8 ? (p - 0.8) * 90 : 0);
        e.style.transform = `translateY(${n1(rise)}px) scaleX(${Math.cos(p * 15.7).toFixed(2)})`;
        e.style.opacity = p > 0.85 ? '0' : '1';
      },
      {
        ease: EASE.flat,
        done: () => {
          e.style.transform = '';
          e.style.opacity = '';
          next();
        },
      },
    );
  }

  /**
   * Play all: one record at a time, each a short note and a flash on the
   * lights, then `end`. `vsPeers` is how each record did against its peers,
   * in rack order: above zero is a hit, and the higher, the higher the note.
   */
  sweep(view: View, vsPeers: readonly number[], each: (j: number) => void, end: () => void): void {
    if (!this.canPress()) return;
    this.sweeping = true;
    this.sound.hush();
    this.sound.wake();
    this.lights.show('idle');
    this.swing(ARM.rest, 0.3);
    this.turn(0, 6);
    const done = () => {
      window.clearInterval(this.sweepTimer);
      this.sweeping = false;
      end();
    };
    if (this.calm()) {
      done();
      return;
    }
    let i = 0;
    this.sweepTimer = window.setInterval(() => {
      const v = vsPeers[i];
      if (v === undefined) {
        done();
        return;
      }
      const j = i;
      i += 1;
      if (this.visible) this.sound.note(v);
      this.lights.kick(v > 0, j / vsPeers.length);
      each(j);
    }, SWEEP_MS[view]);
  }

  /** Before the view switches: Play all and the sound stop, the lights idle, the record stops dead. */
  switchView(): void {
    this.sound.hush();
    window.clearInterval(this.sweepTimer);
    this.sweeping = false;
    this.tweens.get('coin')?.kill();
    this.lights.show('idle');
    this.want = 0;
    this.vel = 0;
    this.stopSpin();
    this.ang = 0;
  }

  /* ---- Reactions to new state (called after React commits) ------------------ */

  /** The view switched: the arm goes back and the new record rises from its slot. */
  arrived(at: number): void {
    this.swing(ARM.rest, 0.1);
    this.writeSpin();
    this.fly(at, this.calm() ? 1 : 0);
    this.run('fly', 0.95, (p) => this.fly(at, p), { ease: EASE.flat });
  }

  /** The headline changed: it rises 12 px and fades in. */
  said(): void {
    if (this.calm()) return;
    for (const e of this.all('[data-say]')) {
      e.animate(
        [
          { opacity: 0, transform: 'translateY(12px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 460, easing: 'cubic-bezier(.16,1,.3,1)' },
      );
    }
  }

  /** A new record: its sleeve turns in (0.8 s). */
  sleeveIn(): void {
    const e = this.one('[data-slv]');
    if (!e || this.calm()) return;
    const draw = (p: number) => {
      e.style.transform = p === 1 ? '' : `perspective(700px) rotateY(${n1(-80 * (1 - p))}deg)`;
      e.style.opacity = p === 1 ? '' : String(Math.min(1, p * 2));
    };
    draw(0);
    this.run('slv', 0.8, draw);
  }

  /* ---- Timed moves -------------------------------------------------------- */

  private calm(): boolean {
    return prefersReducedMotion();
  }

  private one<T extends Element = HTMLElement>(q: string): T | null {
    return this.root?.querySelector<T>(q) ?? null;
  }

  private all<T extends Element = HTMLElement>(q: string): T[] {
    return this.root ? Array.from(this.root.querySelectorAll<T>(q)) : [];
  }

  /** One timed move: `draw` gets the eased progress, 0 to 1. Starting the same name again replaces it. */
  private run(k: string, dur: number, draw: (p: number) => void, o: RunOptions = {}): void {
    this.tweens.get(k)?.kill();
    this.tweens.delete(k);
    if (this.calm() || !this.ctx) {
      draw(1);
      o.done?.();
      return;
    }
    const p = { k: 0 };
    let tween: gsap.core.Tween | undefined;
    this.ctx.add(() => {
      tween = gsap.to(p, {
        k: 1,
        duration: dur,
        delay: o.wait ?? 0,
        ease: o.ease ?? EASE.out,
        onUpdate: () => draw(p.k),
        onComplete: () => {
          if (this.tweens.get(k) === tween) this.tweens.delete(k);
          o.done?.();
        },
      });
    });
    if (tween) this.tweens.set(k, tween);
  }

  /** Runs `fn` after `s` seconds, or at once under reduced motion. */
  private later(fn: () => void, s: number): void {
    if (this.calm() || !this.ctx) {
      fn();
      return;
    }
    this.ctx.add(() => gsap.delayedCall(s, fn));
  }

  /** Leaving mid-song: the lights idle, the record slows down and the arm goes back. */
  private leave(): void {
    this.lights.show('idle');
    this.turn(0, 4);
    this.swing(ARM.rest, 0.4);
  }

  /** About 1.6 s, once: blue, gold and pink tubes flicker on, then the room wakes. */
  private opening(): void {
    if (this.calm()) return;
    // Arriving from another page plays the site's fade, which hides the start.
    const base = routeState.spaNavigated ? 0.3 : 0;
    // In the DOM the tubes run pink, gold, blue; they light from the inside out.
    this.all('[data-tube]')
      .reverse()
      .forEach((tube, i) => {
        this.ctx?.add(() =>
          flickerOn((lit) => tube.classList.toggle('rs-tube--dark', !lit), { wait: base + 0.15 + i * 0.28 }),
        );
      });
    this.lights.show('off');
    this.later(() => {
      if (this.lights.isOff()) this.lights.show('idle');
    }, base + 0.9);
    // The rays behind the title fade in from the edges toward the center with
    // the tubes, then brighten as the title finishes lighting (the timing is
    // `rs-ray-in` / `rs-fan-up` in casestudy.css).
    const fan = this.one('[data-fan]');
    if (fan) this.later(() => fan.classList.add('on'), base + 0.2);
  }

  /* ---- The arm ------------------------------------------------------------ */

  private arm(a: number): void {
    this.armAt = a;
    this.one('[data-arm]')?.setAttribute('transform', `rotate(${a.toFixed(2)})`);
  }

  private swing(to: number, dur = 0.7, wait = 0): void {
    const a = this.armAt;
    this.run('arm', dur, (p) => this.arm(a + (to - a) * p), { ease: EASE.io, wait });
  }

  /* ---- The spin ----------------------------------------------------------- */

  /** Aim the spin at `speed`. The record speeds up and slows down instead of starting and stopping dead. */
  private turn(speed: number, grip = 5): void {
    this.want = speed;
    this.grip = grip;
    if (this.calm() || this.spinning) return;
    this.spinning = true;
    this.spinLast = performance.now();
    gsap.ticker.add(this.spin);
  }

  private spin = (): void => {
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0, (now - this.spinLast) / 1000));
    this.spinLast = now;
    this.vel += (this.want - this.vel) * Math.min(1, dt * this.grip);
    this.ang = (this.ang + this.vel * dt) % 360;
    this.writeSpin();
    if (!this.want && this.vel < 4) {
      this.vel = 0;
      this.stopSpin();
    }
  };

  private stopSpin(): void {
    if (!this.spinning) return;
    this.spinning = false;
    gsap.ticker.remove(this.spin);
  }

  private writeSpin(): void {
    this.one('[data-spin]')?.setAttribute('transform', `rotate(${n1(this.ang)})`);
  }

  /* ---- The record's flight ---------------------------------------------------- */

  /**
   * The record between the rack and the platter: q = 0 sits in its slot, edge
   * on; q = 1 lies on the turntable. It lifts out of the slot, then swings
   * over in an arc, turning flat as it goes. Its slab hides while it's out.
   */
  private fly(i: number, q: number): void {
    const f = this.one<SVGGElement>('[data-fly]');
    const svg = f?.ownerSVGElement;
    if (!f || !svg) return;
    const slabs = this.all<SVGGElement>('[data-eg]');
    const pitch = svg.viewBox.baseVal.width / slabs.length;
    const sx0 = pitch * (i + 0.5);
    const lift = Math.min(1, q / 0.28);
    const t = EASE.io(Math.max(0, (q - 0.22) / 0.78));
    const y0 = 477 - 74 * EASE.out(lift);
    const x = sx0 + (PLATTER.x - sx0) * t;
    const y = y0 + (PLATTER.y - y0) * t - Math.sin(t * Math.PI) * 26;
    const sy = 0.155 + 0.845 * t;
    const sx = 0.02 + 0.98 * t * t;
    f.setAttribute(
      'transform',
      `translate(${n1(x)} ${n1(y)}) rotate(${n1(Math.sin(t * Math.PI) * -9)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`,
    );
    f.setAttribute('opacity', q <= 0 ? '0' : '1');
    slabs.forEach((e, j) => e.setAttribute('opacity', j === i && q > 0 ? '0' : '1'));
  }

  /* ---- The sticker, the dimmer, the bubbles ------------------------------------ */

  /** The Hit!/Flop sticker slaps on: from 2.7 times its size, turned, in 0.6 s. */
  private stamp(): void {
    const e = this.one<SVGSVGElement>('[data-stk]');
    if (!e || this.calm()) return;
    const draw = (p: number) => {
      e.style.transform = p === 1 ? '' : `scale(${(1 + (1 - p) * 1.7).toFixed(3)}) rotate(${n1(-28 * (1 - p))}deg)`;
      e.style.opacity = p === 1 ? '' : String(Math.min(1, p * 4));
    };
    // Before React shows it, so it never flashes at full size.
    draw(0);
    this.run('stk', 0.6, draw);
  }

  /** On a flop the neon dips and flickers for 1.5 s. */
  private sag(): void {
    const e = this.one('[data-dim]');
    if (!e || this.calm()) return;
    let was = -1;
    this.run(
      'sag',
      1.5,
      (p) => {
        const o = sagAt(p);
        if (o === was) return;
        was = o;
        e.style.opacity = String(o);
      },
      { ease: EASE.flat, wait: 0.2 },
    );
  }

  /**
   * Bubbles climb both sides of the gold tube and meet at the top of the arch.
   * Measures the tube's middle line and writes the two paths (`--l`, `--r`).
   */
  private pipes(): void {
    const S = this.one('[data-stand]');
    const g = this.one('[data-gold]');
    const b = this.one('[data-bub]');
    if (!S || !g || !b) return;
    const a = S.getBoundingClientRect();
    const r = g.getBoundingClientRect();
    const t = parseFloat(getComputedStyle(g).paddingLeft) / 2;
    const R = r.width / 2 - t;
    const L = r.left - a.left + t;
    const X = r.right - a.left - t;
    const T = r.top - a.top;
    const y = T + r.height - 40;
    const c = T + r.width / 2;
    const m = (L + X) / 2;
    b.style.setProperty('--l', `path("M${n1(L)} ${n1(y)}V${n1(c)}A${n1(R)} ${n1(R)} 0 0 1 ${n1(m)} ${n1(c - R)}")`);
    b.style.setProperty('--r', `path("M${n1(X)} ${n1(y)}V${n1(c)}A${n1(R)} ${n1(R)} 0 0 0 ${n1(m)} ${n1(c - R)}")`);
    b.classList.add('is-on');
  }
}

/**
 * Wires a JukeboxEngine to the page: attaches it to the machine, the speaker
 * panel and the dance floor (re-measuring on resize), pauses the bubbles and
 * the light show offscreen (lib/useInViewport.ts), and plays the moves
 * that answer a change of state, as the design's `componentDidUpdate()` did:
 * a new view flies its record up, a new phase or record pops the headline, a
 * new record turns its sleeve in. The engine instance is owned by the caller.
 */
export function useJukeboxMotion(
  engine: JukeboxEngine,
  refs: {
    wrap: RefObject<HTMLDivElement | null>;
    speaker: RefObject<HTMLCanvasElement | null>;
    floor: RefObject<HTMLCanvasElement | null>;
  },
  look: { view: View; at: number; phase: Phase },
): void {
  const { wrap, speaker, floor } = refs;
  const machineSeen = useInViewport(wrap);
  const speakerSeen = useInViewport(speaker);
  const floorSeen = useInViewport(floor);

  useIsoLayoutEffect(() => {
    const w = wrap.current;
    const s = speaker.current;
    const f = floor.current;
    if (!w || !s || !f) return;
    engine.attach(w, s, f);
    return () => engine.detach();
  }, [engine, wrap, speaker, floor]);

  useEffect(() => {
    engine.setVisible(machineSeen);
  }, [engine, machineSeen]);

  useEffect(() => {
    engine.setLightsVisible(speakerSeen || floorSeen);
  }, [engine, speakerSeen, floorSeen]);

  const { view, at, phase } = look;
  const was = useRef<{ view: View; at: number; phase: Phase } | null>(null);
  useIsoLayoutEffect(() => {
    const before = was.current;
    was.current = { view, at, phase };
    if (!before) return;
    if (view !== before.view) engine.arrived(at);
    if (phase !== before.phase || at !== before.at) engine.said();
    if (at !== before.at) engine.sleeveIn();
  }, [engine, view, at, phase]);
}
