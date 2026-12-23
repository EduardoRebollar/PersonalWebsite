'use client';

import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type ElementType,
  type Ref,
} from 'react';
import { usePathname } from 'next/navigation';
import type { Marked, MarkedPart } from '@/content/data/redditSentiment/caseStudy';
import { cn } from '@/lib/cn';
import { markedPart } from './MarkedText';
import { openingWait, playOnce } from './scrollTrigger';

/** Seconds between words, and the most a line may take to start them all. */
const STEP_S = 0.04;
const SWEEP_S = 0.8;

/**
 * Splits copy into words, keeping marked pieces whole. Only plain spaces
 * split, so a no-break space stays inside its word.
 */
function toWords(parts: readonly MarkedPart[]): MarkedPart[][] {
  const words: MarkedPart[][] = [];
  let word: MarkedPart[] = [];
  for (const part of parts) {
    if (part.mark) {
      word.push(part);
      continue;
    }
    part.text.split(/( +)/).forEach((bit, k) => {
      if (k % 2 === 1) {
        if (word.length) words.push(word);
        word = [];
      } else if (bit) {
        word.push({ text: bit });
      }
    });
  }
  if (word.length) words.push(word);
  return words;
}

type DropWordsProps = {
  as?: ElementType;
  text: string | Marked;
  /** Seconds to wait after arriving before the first word. */
  at?: number;
  /** Plays as the page opens: waits out the site's fade too (see `openingWait`). */
  opening?: boolean;
  /** How long a number in the line waits after it arrives (see Odometer). */
  countAt?: number;
  className?: string;
  id?: string;
};

/**
 * A line that drops in word by word when it reaches the text line (90% down
 * the screen), like a needle landing: each word rises from behind its own
 * mask and settles with a small overshoot, 40 ms after the one before. Used
 * for the plain question under each heading.
 *
 * Words wait below their masks only under `.rs-cs.anim-ok .rs-drop:not(.in)`,
 * so without motion the line is simply there. Words that change later (the
 * answer, the flip side) arrive finished, since `.in` stays. Marked words glow
 * once their own word has landed.
 */
export function DropWords({ as, text, at = 0, opening = false, countAt, className, id }: DropWordsProps) {
  const ref = useRef<HTMLElement | null>(null);
  const pathname = usePathname();
  const words = useMemo(() => toWords(typeof text === 'string' ? [{ text }] : text.parts), [text]);
  const step = Math.min(STEP_S, SWEEP_S / Math.max(1, words.length - 1));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.remove('in');
    void el.offsetWidth;
    return playOnce(el, 'text', () => {
      // Set here, not in render: the opening wait is only known in the browser.
      el.style.setProperty('--drop-at', `${at + (opening ? openingWait() : 0)}s`);
      el.classList.add('in');
    });
  }, [at, opening, pathname]);

  const Tag = (as ?? 'p') as ElementType;
  return (
    <Tag
      ref={ref as Ref<HTMLElement>}
      id={id}
      className={cn('rs-drop', className)}
      style={{ '--drop-step': `${step.toFixed(3)}s` } as CSSProperties}
    >
      {words.map((word, wi) => (
        <Fragment key={wi}>
          {wi > 0 && ' '}
          <span className="rs-dw">
            <span style={{ '--wi': wi } as CSSProperties}>
              {word.map((part, k) => markedPart(part, k, 0, countAt))}
            </span>
          </span>
        </Fragment>
      ))}
    </Tag>
  );
}
