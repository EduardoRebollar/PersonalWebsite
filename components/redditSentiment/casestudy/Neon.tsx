'use client';

import {
  useEffect,
  useRef,
  type CSSProperties,
  type ElementType,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import { usePathname } from 'next/navigation';
import { gsap } from 'gsap';
import { cn } from '@/lib/cn';
import { prefersReducedMotion } from '@/lib/motion';
import { EASE } from './ease';
import { useTextArrival } from './Reveal';
import { playOnce } from './scrollTrigger';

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

/**
 * Flickers `ref` on once, when it reaches the draw line (74% down the screen).
 * It waits at 12% opacity under `.rs-cs.anim-ok .rs-flick:not(.on)`, so
 * without motion it is simply lit.
 */
function useFlickerArrival(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  const pathname = usePathname();

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    el.classList.remove('on');
    el.style.removeProperty('opacity');
    const ctx = gsap.context(() => {});
    const stop = playOnce(el, 'draw', () => {
      ctx.add(() =>
        flickerOn(
          (lit) => {
            el.style.opacity = lit ? '1' : '0.1';
          },
          {
            wait: 0.1,
            done: () => {
              el.classList.add('on');
              el.style.removeProperty('opacity');
            },
          },
        ),
      );
    });
    return () => {
      stop();
      ctx.revert();
    };
  }, [ref, enabled, pathname]);
}

export type Glow = 'pink' | 'gold' | 'blue';

type NeonProps = {
  as?: ElementType;
  /** Only the glow carries color: the letters stay white so they stay readable. */
  glow?: Glow;
  /**
   * `fade`: rises in with the text around it (section headings).
   * `flicker`: switches on like a tube once it arrives (the answer, the closing sign).
   */
  entrance?: 'fade' | 'flicker';
  /** With `fade`: position among neighbors, each step waits another 0.1 s. */
  wait?: number;
  className?: string;
  style?: CSSProperties;
  id?: string;
  children: ReactNode;
};

/** White letters with a three-layer neon glow in pink, gold or blue. */
export function Neon({
  as,
  glow = 'pink',
  entrance,
  wait = 0,
  className,
  style,
  id,
  children,
}: NeonProps) {
  const ref = useRef<HTMLElement | null>(null);
  useTextArrival(ref, entrance === 'fade');
  useFlickerArrival(ref, entrance === 'flicker');
  const Tag = (as ?? 'h2') as ElementType;
  return (
    <Tag
      ref={ref as Ref<HTMLElement>}
      id={id}
      className={cn(
        'rs-neon',
        glow !== 'pink' && `rs-neon--${glow}`,
        entrance === 'fade' && 'rs-fade',
        entrance === 'flicker' && 'rs-flick',
        className,
      )}
      style={wait ? ({ ...style, '--w': wait } as CSSProperties) : style}
    >
      {children}
    </Tag>
  );
}
