'use client';

import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  type ElementType,
  type ReactNode,
  type Ref,
} from 'react';
import { usePathname } from 'next/navigation';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { playOnce } from './playOnce';

// useLayoutEffect warns on the server; fall back to useEffect there (mirrors the
// other case-study clients — WhisperText, ScrollExpandCover, ScrollRevealWords).
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface SplitTextProps {
  text: string;
  as?: ElementType;
  className?: string;
  /** Reveal unit. `words` for body copy; `chars` for short, punchy lines. */
  splitType?: 'words' | 'chars';
  /**
   * Float the first letter as an illuminated drop cap. The letter renders as a
   * bare leading text node so the existing `::first-letter` rule styles it (a
   * letter wrapped in an inline-block split span is unreachable by
   * `::first-letter`); only the remainder of the paragraph sweeps in.
   */
  dropCap?: boolean;
  /** Per-unit stagger, ms (reactbits SplitText default 50). */
  delay?: number;
  /** Per-unit tween length, s (reactbits default 1.25). */
  duration?: number;
  /** Distance each unit rises from, px (reactbits default 40). */
  y?: number;
  /** Long paragraphs compress their stagger to land within this many seconds. */
  maxSweep?: number;
}

/**
 * Per-unit scroll reveal for the LA History broadsheet's prose — the reactbits
 * "SplitText" effect (https://reactbits.dev/text-animations/split-text)
 * reproduced with GSAP for the tween (rise `y`px + fade, power3.out, staggered
 * left-to-right, once) but fired from an IntersectionObserver (playOnce.ts)
 * rather than GSAP ScrollTrigger, which caches its positions at creation and so
 * misfires when ZoomParallax grows the page by hundreds of vh after mount.
 *
 * Content is fully readable by default (SSR / no-JS / reduced-motion): the
 * hidden pre-state is only set when motion is allowed, in a layout effect before
 * paint, so there's no flash. It is written straight to the words: having GSAP do
 * it measured every word on the page at load. Re-runs on client-side navigation so the entrance
 * replays on every arrival. Units reuse `.srw-word` (inline-block) from
 * casestudy.css, so the print + reduced-motion fallbacks already cover them.
 */
export function SplitText({
  text,
  as,
  className,
  splitType = 'words',
  dropCap = false,
  delay = 50,
  duration = 1.25,
  y = 40,
  maxSweep = 2.2,
}: SplitTextProps) {
  const ref = useRef<HTMLElement | null>(null);
  const pathname = usePathname();

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    const targets = [...el.querySelectorAll<HTMLElement>('[data-split]')];
    if (!targets.length) return;
    for (const target of targets) {
      target.style.opacity = '0';
      target.style.transform = `translateY(${y}px)`;
    }

    let tween: gsap.core.Tween | undefined;
    // Plays a touch after the top edge enters (≈ ScrollTrigger's "top 80%").
    const stop = playOnce(el, { line: 0.88, share: 0.1 }, () => {
      // Reactbits uses a fixed per-unit stagger — perfect for a short headline, but
      // a long body paragraph would then sweep for several seconds. Once the total
      // would exceed `maxSweep`, distribute that fixed window across every unit so
      // long and short blocks reveal in one beat.
      const each = delay / 1000;
      const total = each * Math.max(targets.length - 1, 0);
      const stagger = total > maxSweep ? { amount: maxSweep } : each;
      tween = gsap.fromTo(
        targets,
        { opacity: 0, y },
        { opacity: 1, y: 0, duration, ease: 'power3.out', stagger },
      );
    });

    return () => {
      stop();
      tween?.kill();
      for (const target of targets) target.removeAttribute('style');
    };
  }, [pathname, text, splitType, dropCap, delay, duration, y, maxSweep]);

  const Tag = (as ?? 'p') as ElementType;
  return (
    <Tag ref={ref as Ref<HTMLElement>} className={className}>
      {renderUnits(text, splitType, dropCap)}
    </Tag>
  );
}

function unit(content: string, key: number) {
  // The trailing space rides inside the span (white-space: pre on .srw-word
  // preserves it) so inter-word gaps never collapse between inline-block units.
  return (
    <span key={key} data-split="" className="srw-word">
      {content}
    </span>
  );
}

/** Split `text` into animatable inline-block spans (words or chars). */
function renderUnits(text: string, splitType: 'words' | 'chars', dropCap: boolean): ReactNode {
  // Pull the drop-cap letter out as a bare leading text node (see `dropCap`).
  let lead = '';
  let body = text;
  if (dropCap) {
    const chars = Array.from(text);
    lead = chars[0] ?? '';
    body = chars.slice(1).join('');
  }

  let key = 0;
  // Honor hard line breaks (`\n`) — each line keeps sweeping in sequence and the
  // unit index runs unbroken across lines so the stagger never resets.
  const lines = body.split('\n').map((line, li) => (
    <Fragment key={`l${li}`}>
      {li > 0 && <br />}
      {line.split(' ').map((word, wi, words) => {
        const space = wi < words.length - 1 ? ' ' : '';
        if (splitType === 'chars') {
          const chars = Array.from(word);
          return (
            <Fragment key={`w${li}-${wi}`}>
              {chars.map((ch, ci) => unit(ch + (ci === chars.length - 1 ? space : ''), key++))}
            </Fragment>
          );
        }
        return unit(word + space, key++);
      })}
    </Fragment>
  ));

  return (
    <>
      {lead}
      {lines}
    </>
  );
}
