'use client';

import { useEffect, useLayoutEffect, type RefObject } from 'react';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { routeState } from '@/lib/routeState';
import { useInViewport } from '@/lib/useInViewport';
import { HOME, ORDER_RESULTS, findOrder, type WordId } from '@/content/data/bilstm/demo';
import { StagePainter, aimWords, headSay, type Mode, type StageFrame } from './stagePaint';
import type { Side } from './yarn';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** What the stage is showing. */
export type StageTarget = { mode: Mode; covered: readonly WordId[]; order: readonly WordId[] };

/** A cubic-bezier easing, same as CSS (solved by bisection, as in the design). */
function bezier(x1: number, y1: number, x2: number, y2: number): (x: number) => number {
  const at = (a: number, b: number, t: number) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let t = x;
    for (let i = 0; i < 22; i++) {
      const v = at(x1, x2, t);
      if (Math.abs(v - x) < 1e-5) break;
      if (v < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return at(y1, y2, t);
  };
}

const EASE = {
  io: bezier(0.65, 0, 0.35, 1),
  go: bezier(0.45, 0, 0.2, 1),
  flat: (k: number) => k,
};

/**
 * A critically damped spring: it keeps its speed when the target changes and
 * never overshoots. `w` = 6.6 / seconds to settle. `next`/`wait` hold a target
 * that takes over after a delay.
 */
type Spring = { x: number; t: number; v: number; w: number; next?: number; nw: number; wait: number };

type Callbacks = {
  /** The opening finished: cover "you" unless the reader already pressed something. */
  opened: () => void;
  /** The replay reached the end. */
  played: () => void;
};

const noop = () => {};

/**
 * Drives the stage. Words, thread widths, spools and counters are springs;
 * the opening, beads, replay and edge threads are timed GSAP tweens. All of
 * it shares one gsap.ticker callback, which removes itself when everything is
 * still or the stage is offscreen, so an idle page runs no frames. Positions
 * and numbers are written straight to the DOM; React state changes only when
 * someone presses something.
 *
 * Ported from LoopSewn.dc.html (`to()`, `run()`, `frame()`, `aim()`,
 * `send()`, `nudge()`, `opening()`, `play()`).
 */
export class StageEngine {
  private painter: StagePainter | null = null;
  /** The stage block: stage, controls and edge threads. Text targets live here. */
  private block: HTMLElement | null = null;
  private edges: HTMLElement[] = [];
  private springs = new Map<string, Spring>();
  private tweens = new Map<string, gsap.core.Tween>();
  private ctx: gsap.Context | null = null;
  private ticking = false;
  private visible = true;
  private dirty = false;
  private last = 0;
  private was: StageTarget | null = null;
  private drawn = { l: HOME.map(() => 1), r: HOME.map(() => 1) };
  private cb: Callbacks = { opened: noop, played: noop };
  /** Replay progress, 0 to 7. */
  private pos = 7;

  on(cb: Callbacks): void {
    this.cb = cb;
  }

  /* ---- Lifecycle ---------------------------------------------------------- */

  attach(stage: HTMLElement, block: HTMLElement): boolean {
    const painter = StagePainter.collect(stage);
    if (!painter) return false;
    this.painter = painter;
    this.block = block;
    this.edges = Array.from(block.querySelectorAll<HTMLElement>('[data-edge]'));
    this.ctx = gsap.context(noop);
    painter.measure();
    return true;
  }

  detach(): void {
    this.sleep();
    this.ctx?.revert();
    this.ctx = null;
    this.tweens.clear();
    this.springs.clear();
    for (const e of this.edges) e.style.clipPath = '';
    this.painter = null;
    this.block = null;
    this.edges = [];
    this.was = null;
    this.drawn = { l: HOME.map(() => 1), r: HOME.map(() => 1) };
    this.pos = 7;
  }

  /** Re-read sizes (resize, late font swap) and redraw. */
  remeasure(): void {
    if (this.painter?.measure()) this.paint();
  }

  setVisible(v: boolean): void {
    this.visible = v;
    if (v) this.wake();
    else this.sleep();
  }

  /* ---- Springs and runs --------------------------------------------------- */

  private calm(): boolean {
    return prefersReducedMotion();
  }

  private spring(k: string): Spring {
    let m = this.springs.get(k);
    if (!m) {
      m = { x: 0, t: 0, v: 0, w: 10, nw: 10, wait: 0 };
      this.springs.set(k, m);
    }
    return m;
  }

  private val(k: string): number {
    return this.springs.get(k)?.x ?? 0;
  }

  /** Jump straight to `x`. */
  private set(k: string, x: number): void {
    const m = this.spring(k);
    m.x = m.t = x;
    m.v = 0;
    m.next = undefined;
    this.dirty = true;
  }

  /** Spring to `x`, settling in about `dur` seconds, after `wait` seconds. */
  private to(k: string, x: number, dur: number, wait = 0): void {
    const m = this.spring(k);
    if (this.calm()) {
      this.set(k, x);
      return;
    }
    m.next = x;
    m.wait = wait;
    m.nw = 6.6 / dur;
    this.wake();
  }

  /** A timed piece: `draw` gets the eased progress, 0 to 1. Replaces any run with the same key. */
  private run(
    k: string,
    dur: number,
    draw: (p: number) => void,
    o: { wait?: number; ease?: (x: number) => number; done?: () => void } = {},
  ): void {
    this.tweens.get(k)?.kill();
    this.tweens.delete(k);
    if (this.calm() || !this.ctx) {
      draw(1);
      this.dirty = true;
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
        ease: o.ease ?? EASE.io,
        onUpdate: () => {
          draw(p.k);
          this.dirty = true;
        },
        onComplete: () => {
          if (this.tweens.get(k) === tween) this.tweens.delete(k);
          this.dirty = true;
          o.done?.();
        },
      });
    });
    if (tween) this.tweens.set(k, tween);
    this.wake();
  }

  private wake(): void {
    if (this.ticking || !this.visible || !this.painter) return;
    this.ticking = true;
    this.last = performance.now();
    gsap.ticker.add(this.tick);
  }

  private sleep(): void {
    if (!this.ticking) return;
    this.ticking = false;
    gsap.ticker.remove(this.tick);
  }

  /** One frame: step every spring, then paint once if anything changed. */
  private tick = (): void => {
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    let busy = false;
    this.springs.forEach((m) => {
      if (m.next !== undefined) {
        m.wait -= dt;
        if (m.wait <= 0) {
          m.t = m.next;
          m.w = m.nw;
          m.next = undefined;
        } else busy = true;
      }
      const d = m.x - m.t;
      if (d === 0 && m.v === 0) return;
      const eps = 0.0004 * (1 + Math.abs(m.t));
      if (Math.abs(d) < eps && Math.abs(m.v) < eps * 12) {
        m.x = m.t;
        m.v = 0;
      } else {
        // Critically damped step (from the handoff README). Never overshoots.
        const c = m.v + m.w * d;
        const e = Math.exp(-m.w * dt);
        m.x = m.t + (d + c * dt) * e;
        m.v = (m.v - m.w * c * dt) * e;
        busy = true;
      }
      this.dirty = true;
    });
    if (this.dirty) this.paint();
    if (!busy && this.tweens.size === 0) this.sleep();
  };

  /* ---- Painting ----------------------------------------------------------- */

  private frame(): StageFrame {
    const order = this.was?.order ?? HOME;
    return {
      words: HOME.map((b) => ({
        y: this.val(`y${b}`),
        x: this.val(`x${b}`),
        l: this.val(`l${b}`),
        r: this.val(`r${b}`),
        patched: this.val(`k${b}`),
        // Yarn blurs smooth while it moves fast (perf rule 3 in the handoff).
        rush: Math.min(1, Math.abs(this.springs.get(`y${b}`)?.v ?? 0) / 1.1),
      })),
      slots: HOME.map((b) => order.indexOf(b)),
      drawn: this.drawn,
      mix: this.val('mix'),
      pos: this.pos,
      spool: { l: this.val('Nl'), r: this.val('Nr') },
      wind: { l: this.val('wl'), r: this.val('wr') },
    };
  }

  private paint(): void {
    this.dirty = false;
    this.painter?.paint(this.frame());
    this.writeText();
  }

  /**
   * Writes text into an element. Reuses its existing text node when it has
   * one (React may own it, and replacing it would leave React updating a
   * detached node); empty counter spans get a new one.
   */
  private write(sel: string, text: string): void {
    const el = this.block?.querySelector(sel);
    if (!el) return;
    const node = el.firstChild;
    if (node && node.nodeType === Node.TEXT_NODE) {
      if (node.nodeValue !== text) node.nodeValue = text;
    } else if (el.textContent !== text) {
      el.textContent = text;
    }
  }

  /** Counters that tick up as beads land, and the BiLSTM's score. */
  private writeText(): void {
    this.write('[data-n="left"]', String(Math.round(this.val('cl'))));
    this.write('[data-n="right"]', String(Math.round(this.val('cr'))));
    this.write('[data-sc="right"]', String(Math.round(this.val('sc') * 100)));
  }

  /* ---- The stage ---------------------------------------------------------- */

  /**
   * Move everything toward a new state. The first call sets the stage
   * directly and, when motion is allowed, plays the opening.
   */
  aim(next: StageTarget): void {
    if (!this.painter) return;
    const was = this.was;
    if (!was) {
      this.start(next);
      return;
    }
    const key = (t: StageTarget) => `${t.mode}|${[...t.covered].sort().join()}|${t.order.join()}`;
    if (key(next) === key(was)) return;
    this.was = next;
    const { mode, covered, order } = next;
    const box = this.painter.measured;
    const flipped = mode === 'cover' ? HOME.filter((b) => covered.includes(b) !== was.covered.includes(b)) : [];
    const shifted = order.join() !== was.order.join();
    const from = flipped.length === 1 ? order.indexOf(flipped[0]!) : -1;
    const land = shifted ? 0.5 : 0;
    const aims = aimWords(mode, covered, order);

    HOME.forEach((b) => {
      const a = aims[b]!;
      const s = a.slot;
      const far = from < 0 ? s : Math.abs(s - from);
      if (shifted) {
        this.painter?.raise(b, 1 + Math.round(Math.abs(s - this.val(`y${b}`))));
        this.to(`y${b}`, s, 0.95, s * 0.025);
        // Words pass each other like threads: going up swings left, going down
        // swings right, and longer trips swing wider.
        const go = s - this.val(`y${b}`);
        const side = Math.sign(go) * Math.min(1, Math.abs(go) / 4) * (box?.c ?? 0) * 0.74;
        this.to(`x${b}`, side, 0.42);
        this.run(`weave${b}`, 0.01, noop, {
          wait: 0.24 + s * 0.02,
          done: () => this.to(`x${b}`, 0, 0.62),
        });
      }
      const wait = land + 0.12 + far * 0.06;
      const lMoved = a.l !== 5;
      const rMoved = a.r !== 5;
      this.to(`l${b}`, a.l, 0.5, from >= 0 ? 0.12 : 0);
      this.to(`r${b}`, a.r, 0.7, rMoved ? wait : 0);
      this.to(`k${b}`, a.patched, 0.35);
      if (lMoved && (from < 0 || flipped.includes(b))) this.send('l', b, 0.2);
      if (rMoved) this.send('r', b, wait + 0.08);
    });

    if (mode === 'cover') {
      const n = covered.length;
      if (!n) {
        this.set('cl', 0);
        this.set('cr', 0);
      } else {
        this.to('cl', n, 0.4, 0.2);
        if (from >= 0) this.set('cr', 0);
        this.to('cr', 7, 0.75, 0.16);
      }
    }
    this.to('sc', mode === 'order' ? findOrder(order).score : ORDER_RESULTS[0]!.score, 0.7, land + 0.3);
    this.to('mix', mode === 'replay' ? 1 : 0, 0.5);
    this.paint();
  }

  private start(next: StageTarget): void {
    this.was = next;
    const aims = aimWords(next.mode, next.covered, next.order);
    HOME.forEach((b) => {
      const a = aims[b]!;
      this.set(`y${b}`, a.slot);
      this.set(`x${b}`, 0);
      this.set(`l${b}`, a.l);
      this.set(`r${b}`, a.r);
      this.set(`k${b}`, a.patched);
    });
    this.set('wl', 0);
    this.set('wr', 0);
    this.set('Nl', 1);
    this.set('Nr', 1);
    this.set('mix', next.mode === 'replay' ? 1 : 0);
    const n = next.mode === 'cover' ? next.covered.length : 0;
    this.set('cl', n);
    this.set('cr', n ? 7 : 0);
    this.set('sc', next.mode === 'order' ? findOrder(next.order).score : ORDER_RESULTS[0]!.score);
    if (!this.calm()) this.opening();
    this.paint();
  }

  /** A white bead carries the change from a word to its model's spool. */
  private send(side: Side, b: WordId, wait: number): void {
    if (this.calm() || !this.painter) return;
    this.painter.bead(side, b, null);
    this.run(
      `s${side}${b}`,
      0.78,
      (k) => this.painter?.bead(side, b, { slot: this.val(`y${b}`), dx: this.val(`x${b}`), k }),
      {
        wait,
        ease: EASE.go,
        done: () => {
          this.painter?.bead(side, b, null);
          this.nudge(side);
        },
      },
    );
  }

  /** The spool takes up the slack: a quarter turn of winding and a small bump. */
  private nudge(side: Side): void {
    const m = this.springs.get(`N${side}`);
    if (!m) return;
    m.v += side === 'l' ? 3.4 : 1.7;
    m.w = 11;
    this.to(`w${side}`, this.spring(`w${side}`).t + 9, 0.7);
    this.wake();
  }

  /**
   * About 3.4 s, once. The FFNN takes all seven words at once; the BiLSTM is
   * read in from both ends of the sentence, and each thread reaches full
   * weight on a second pass. Then the edge threads run down the page, and the
   * opening reports back so Stage can cover "you".
   */
  private opening(): void {
    // Arriving from another page plays the site's fade, which hides the start.
    const base = routeState.spaNavigated ? 0.3 : 0;
    const covered = this.was?.covered ?? [];
    this.drawn.l.fill(0);
    this.drawn.r.fill(0);
    this.set('Nl', 0);
    this.set('Nr', 0);

    HOME.forEach((b) => {
      const a = Math.min(b, 6 - b);
      const z = Math.max(b, 6 - b);
      this.set(`r${b}`, 2);
      this.run(`or${b}`, 0.75, (k) => {
        this.drawn.r[b] = k;
      }, {
        wait: base + 0.35 + a * 0.13,
        ease: EASE.go,
        done: () => this.to('Nr', Math.max(this.spring('Nr').t, ((z + 1) / 7) * 0.9), 0.4),
      });
      if (!covered.length) this.to(`r${b}`, 5, 0.5, base + 0.5 + z * 0.13);
    });
    this.run('ol', 0.95, (k) => this.drawn.l.fill(k), {
      wait: base + 0.35,
      ease: EASE.go,
      done: () => {
        this.to('Nl', 1, 0.35);
        this.nudge('l');
      },
    });
    this.run('orDone', 0.01, noop, {
      wait: base + 1.75,
      done: () => {
        this.to('Nr', 1, 0.4);
        this.nudge('r');
      },
    });
    this.to('wl', 63, 1.5, base + 0.9);
    this.to('wr', 63, 1.9, base + 0.6);

    // The edge threads run down the page: the two short stage pieces first.
    const clip = (k: number) => `inset(0 -14px ${((1 - k) * 100).toFixed(2)}% -14px)`;
    for (const e of this.edges) e.style.clipPath = clip(0);
    this.run(
      'edge',
      1.5,
      (k) =>
        this.edges.forEach((e, i) => {
          e.style.clipPath =
            k >= 1 ? '' : clip(Math.min(1, Math.max(0, i < 2 ? k * 6 : k * 1.2 - 0.2)));
        }),
      { wait: base + 1.25, ease: EASE.io },
    );
    this.run('first', 0.01, noop, { wait: base + 2.15, done: () => this.cb.opened() });
  }

  /* ---- Replay ------------------------------------------------------------- */

  /** Writes the slider and progress text straight to the page while playing. */
  private writeReplay(): void {
    const slider = this.block?.querySelector<HTMLInputElement>('[data-head-slider]');
    if (slider) {
      slider.value = String(this.pos);
      slider.setAttribute('aria-valuetext', headSay(this.pos));
    }
    this.write('[data-said="right"]', headSay(this.pos));
  }

  /** Play the BiLSTM's read: 3.6 s at a steady pace after a 0.35 s pause. */
  play(): void {
    if (this.calm()) {
      this.setPos(7);
      this.cb.played();
      return;
    }
    this.pos = 0;
    this.writeReplay();
    this.dirty = true;
    this.run(
      'play',
      3.6,
      (k) => {
        this.pos = 7 * k;
        this.writeReplay();
      },
      { wait: 0.35, ease: EASE.flat, done: () => this.cb.played() },
    );
  }

  /** Stop a running replay where it is. Returns the position it stopped at. */
  stopPlay(): number {
    const t = this.tweens.get('play');
    if (t) {
      t.kill();
      this.tweens.delete('play');
    }
    return this.pos;
  }

  /** Set the replay position by hand (the slider). */
  setPos(p: number): void {
    this.pos = p;
    this.writeReplay();
    this.paint();
  }
}

/**
 * Wires a StageEngine to the page: attaches it to the stage, re-measures on
 * resize and after fonts load, pauses it offscreen, and aims it at every new
 * state. The engine instance is owned by the caller (held in state), so this
 * hook returns nothing.
 */
export function useStageMotion(
  engine: StageEngine,
  refs: { stage: RefObject<HTMLDivElement | null>; block: RefObject<HTMLDivElement | null> },
  target: StageTarget,
  replay: { progress: number; playing: boolean },
  cb: Callbacks,
): void {
  const { stage, block } = refs;
  const inView = useInViewport(block);

  useIsoLayoutEffect(() => {
    engine.on(cb);
  });

  // Mount: attach, then re-measure on resize and once fonts are ready.
  useIsoLayoutEffect(() => {
    const st = stage.current;
    const bl = block.current;
    if (!st || !bl || !engine.attach(st, bl)) return;
    const ro = new ResizeObserver(() => engine.remeasure());
    ro.observe(st);
    let live = true;
    void document.fonts.ready.then(() => {
      if (live) engine.remeasure();
    });
    return () => {
      live = false;
      ro.disconnect();
      engine.detach();
    };
  }, [engine, stage, block]);

  const { mode, covered, order } = target;
  useIsoLayoutEffect(() => {
    engine.aim({ mode, covered, order });
  }, [engine, mode, covered, order]);

  const { progress, playing } = replay;
  useIsoLayoutEffect(() => {
    if (!playing) engine.setPos(progress);
  }, [engine, progress, playing]);

  useEffect(() => {
    engine.setVisible(inView);
  }, [engine, inView]);
}
