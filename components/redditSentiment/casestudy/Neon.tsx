'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type Ref,
} from 'react';
import { usePathname } from 'next/navigation';
import { gsap } from 'gsap';
import { cn } from '@/lib/cn';
import { prefersReducedMotion } from '@/lib/motion';
import { EASE } from './ease';
import { openingWait, playOnce, type TriggerLine } from './scrollTrigger';

/** How long a tube takes to catch, in seconds. */
const FLICKER_S = 0.9;

/** Lit at fixed points, like a real tube catching: 0.12–0.2, 0.32–0.42, then from 0.55. */
const litAt = (p: number): boolean =>
  p >= 1 || (p > 0.12 && p < 0.2) || (p > 0.32 && p < 0.42) || p > 0.55;

/**
 * Switches a neon piece on: 0.9 s at a steady pace, on and off at fixed
 * points. `set` is told only when the light changes, so the caller decides
 * what "lit" means: full opacity for text, no `.dark` for a tube, a hidden
 * shade for a gauge bulb. Call it inside a `gsap.context()`, so the caller's
 * cleanup kills the tween. Returns the tween, so a caller can cut it short;
 * under reduced motion it lights at once and returns null.
 */
export function flickerOn(
  set: (lit: boolean) => void,
  { wait = 0, done }: { wait?: number; done?: () => void } = {},
): gsap.core.Tween | null {
  if (prefersReducedMotion()) {
    set(true);
    done?.();
    return null;
  }
  let lit = false;
  set(false);
  const o = { p: 0 };
  return gsap.to(o, {
    p: 1,
    duration: FLICKER_S,
    delay: wait,
    ease: EASE.flat,
    onUpdate: () => {
      const now = litAt(o.p);
      if (now !== lit) {
        lit = now;
        set(now);
      }
    },
    onComplete: () => {
      if (!lit) set(true);
      done?.();
    },
  });
}

/* ---- Tubes: a heading that lights letter by letter -------------------------- */

/** Seconds between letters, and the most a heading may take to reach its last one. */
const LETTER_S = 0.034;
const SWEEP_S = 0.85;
/** A letter snaps on in 0.08 s; a stuttering one takes the full flicker (`rs-tube-stutter`). */
const CATCH_S = 0.08;

type Letter = { char: string; order: number; stutter: boolean };

/**
 * The heading's characters, each with its place in the sweep (spaces, −1,
 * don't light). Two letters stutter, three in a long heading, always the same
 * ones, at fixed points along it.
 */
function toLetters(text: string): { letters: Letter[]; step: number; last: number } {
  const chars = [...text];
  const lit = chars.filter((c) => /\S/.test(c)).length;
  const step = Math.min(LETTER_S, SWEEP_S / Math.max(1, lit - 1));
  const stutter = new Set((lit > 18 ? [0.22, 0.5, 0.8] : [0.3, 0.72]).map((f) => Math.round(f * (lit - 1))));
  let order = 0;
  let last = 0;
  const letters = chars.map((char) => {
    if (!/\S/.test(char)) return { char, order: -1, stutter: false };
    const letter = { char, order, stutter: stutter.has(order) };
    last = Math.max(last, order * step + (letter.stutter ? FLICKER_S : CATCH_S));
    order += 1;
    return letter;
  });
  return { letters, step, last };
}

export type Glow = 'pink' | 'gold' | 'blue';

type NeonProps = {
  as?: ElementType;
  /** Only the glow carries color: the letters stay white so they stay readable. */
  glow?: Glow;
  /**
   * `tubes`: waits unlit (the gray of a switched-off sign) and lights letter
   * by letter once it arrives, a few letters stuttering like a tube catching.
   */
  entrance?: 'tubes';
  /** With `tubes`: seconds to wait after arriving. */
  at?: number;
  /** With `tubes`: plays as the page opens, so also waits out the site's fade. */
  opening?: boolean;
  /** With `tubes`: the line it arrives at. Text by default, like the copy around it. */
  line?: TriggerLine;
  className?: string;
  id?: string;
  children: string;
};

/**
 * White letters with a three-layer neon glow in pink, gold or blue.
 *
 * With `entrance="tubes"` the heading waits unlit under
 * `.rs-cs.anim-ok .rs-tubes:not(.lit)` (so without motion it's simply lit).
 * On arrival it splits into letters, each snapping on in turn (a screen
 * reader gets the whole heading from a hidden copy). When the last one has
 * caught it adds `.lit` and goes back to plain text: one run of text with one
 * glow, exactly as it looks without the entrance. Kept split, each letter's
 * glow would paint over the letter before it. A new text (the answer's
 * heading, on a Singles / LPs switch) lights again once it's on screen.
 */
export function Neon({
  as,
  glow = 'pink',
  entrance,
  at = 0,
  opening = false,
  line = 'text',
  className,
  id,
  children,
}: NeonProps) {
  const ref = useRef<HTMLElement | null>(null);
  const pathname = usePathname();
  const tubes = entrance === 'tubes';
  const split = useMemo(() => toLetters(children), [children]);
  /** Seconds after arrival that the first letter lights, while lighting; null otherwise. */
  const [lightingAt, setLightingAt] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !tubes || prefersReducedMotion()) return;
    el.classList.remove('lit');
    let timer = 0;
    const stop = playOnce(el, line, () => {
      const wait = at + (opening ? openingWait() : 0);
      setLightingAt(wait);
      timer = window.setTimeout(
        () => {
          el.classList.add('lit');
          setLightingAt(null);
        },
        (wait + split.last) * 1000 + 40,
      );
    });
    return () => {
      stop();
      window.clearTimeout(timer);
    };
    // `children`: a new text lights again (the answer's heading, on a Singles / LPs switch).
  }, [tubes, at, opening, line, children, split.last, pathname]);

  const Tag = (as ?? 'h2') as ElementType;
  return (
    <Tag
      ref={ref as Ref<HTMLElement>}
      id={id}
      className={cn('rs-neon', glow !== 'pink' && `rs-neon--${glow}`, tubes && 'rs-tubes', className)}
    >
      {lightingAt === null ? (
        children
      ) : (
        <>
          <span className="rs-sr">{children}</span>
          <span aria-hidden="true">
            {split.letters.map((l, i) =>
              l.order < 0 ? (
                l.char
              ) : (
                <span
                  key={i}
                  className={l.stutter ? 'rs-tube rs-tube--stutter' : 'rs-tube'}
                  style={{ '--tube-at': `${(lightingAt + l.order * split.step).toFixed(3)}s` } as CSSProperties}
                >
                  {l.char}
                </span>
              ),
            )}
          </span>
        </>
      )}
    </Tag>
  );
}
