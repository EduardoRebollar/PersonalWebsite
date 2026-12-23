'use client';

import {
  useEffect,
  useRef,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { openingWait, playOnce } from './scrollTrigger';

/**
 * Plays a text entrance once, when `ref` reaches the fade line (80% down the
 * screen), by adding `.in`. The hidden pre-state lives only under
 * `.rs-cs.anim-ok`, so without motion this adds a class that changes nothing.
 * Keyed to the pathname so the entrance replays on every arrival, as the
 * BiLSTM and AI Wages pages do.
 *
 * `opening`: text in the title section plays as the page opens instead, on
 * mount, after the site's fade (`--open`). It mustn't wait for the text
 * line: on a short screen it can sit just under it, and the 30 px it starts
 * lowered would keep it there, blank, until a scroll.
 */
export function useTextArrival(ref: RefObject<HTMLElement | null>, { opening = false } = {}) {
  const pathname = usePathname();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.remove('in');
    void el.offsetWidth;
    if (!opening) return playOnce(el, 'fade', () => el.classList.add('in'));
    el.style.setProperty('--open', `${openingWait()}s`);
    el.classList.add('in');
  }, [ref, opening, pathname]);
}

type RevealProps = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  as?: ElementType;
  /** Position among neighbors: each step waits another 0.1 s. */
  wait?: number;
  /** Smaller text in a panel or readout: rises 12 px instead of 30. */
  soft?: boolean;
  /** Plays as the page opens: also waits out the site's fade (see `openingWait`). */
  opening?: boolean;
  children: ReactNode;
};

/**
 * Text that rises 30 px (12 px if `soft`) and fades in once it arrives. Other
 * attributes (`aria-live`, `data-*`, …) pass through to the element.
 */
export function Reveal({ as, wait = 0, soft = false, opening = false, className, style, children, ...rest }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  useTextArrival(ref, { opening });
  const Tag = (as ?? 'p') as ElementType;
  return (
    <Tag
      {...rest}
      ref={ref as Ref<HTMLElement>}
      className={cn('rs-fade', soft && 'rs-fade--soft', className)}
      style={wait ? ({ ...style, '--w': wait } as CSSProperties) : style}
    >
      {children}
    </Tag>
  );
}
