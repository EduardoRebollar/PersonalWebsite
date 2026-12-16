'use client';

import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type ElementType,
  type ReactNode,
  type Ref,
} from 'react';
import { usePathname } from 'next/navigation';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { TRIGGER_ROOT_MARGIN, pastTrigger } from './scrollTrigger';

// useLayoutEffect warns on the server; fall back to useEffect there (mirrors the
// other case-study clients — Reveal, NumberTicker).
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * A run of text sharing one accent class — the marked-up-heading form. The run's
 * text is split on whitespace into words; every word from the run carries
 * `className` (e.g. `is-em` for the violet italic, or `sf-close` / `sf-widen` for
 * the standfirst's sign-coded accents, whose existing scoped rules match by
 * descendant class). Runs let a headline reveal per word *and* keep its accents,
 * which a flat `text` string would drop.
 */
export type Segment = { text: string; className?: string };

interface SplitTextProps {
  /** Plain string to reveal (use `segments` for headings with inline accents). */
  text?: string;
  /** Marked-up form: accent-tagged runs, concatenated in order (single-spaced). */
  segments?: Segment[];
  as?: ElementType;
  className?: string;
  /** Reveal unit. `words` for body copy; `chars` for short, punchy lines. */
  splitType?: 'words' | 'chars';
  /** Per-unit stagger, ms (reactbits SplitText default 50). */
  delay?: number;
  /** Per-unit tween length, s (reactbits default 1.25). */
  duration?: number;
  /** Distance each unit rises from, px (reactbits default 40). */
  y?: number;
  /** Long paragraphs compress their stagger to land within this many seconds. */
  maxSweep?: number;
}

type Word = { text: string; className?: string };

/**
 * Per-unit scroll reveal for the AI & Developer Wages broadsheet — a "hot-metal
 * press" typesetting effect: each word/char sits behind a hard clip edge
 * (`.ew-word`, overflow:hidden) and its inner glyph (`.ew-word-in`) slides up
 * from fully below into the frame — no fade, so it reads as type slamming into
 * place rather than floating in. Fired from an IntersectionObserver (not
 * ScrollTrigger) so a late height shift can't stale it. This is deliberately
 * distinct from the LA History case study's soft rise+fade SplitText.
 *
 * Content is fully readable by default (SSR / no-JS / reduced-motion): the hidden
 * pre-state is only set when motion is allowed, in a layout effect before paint,
 * so there's no flash. Re-runs on client-side navigation so the entrance replays
 * on every arrival. The clip + inner span reuse `.ew-word` / `.ew-word-in` from
 * casestudy.css, so the reduced-motion fallback there already covers them.
 */
export function SplitText({
  text,
  segments,
  as,
  className,
  splitType = 'words',
  delay = 50,
  duration = 1.25,
  // `y` is retained for API compatibility but no longer used — the press slide
  // travels a font-relative `yPercent`, not a fixed pixel rise.
  y: _y = 40,
  maxSweep = 2.2,
}: SplitTextProps) {
  const ref = useRef<HTMLElement | null>(null);
  const pathname = usePathname();

  // Flatten to a single word stream (words carry their accent class). Whitespace
  // collapses to single spaces — fine for headlines / standfirst.
  const words = useMemo<Word[]>(() => {
    if (segments) {
      const out: Word[] = [];
      for (const seg of segments) {
        for (const w of seg.text.split(/\s+/).filter(Boolean)) {
          out.push({ text: w, className: seg.className });
        }
      }
      return out;
    }
    return (text ?? '').split(/\s+/).filter(Boolean).map((w) => ({ text: w }));
  }, [text, segments]);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    // Cleanup of the observer/listeners lives outside the GSAP context (which only
    // knows how to revert tweens); `stop` is assigned once they're wired.
    let stop = () => {};

    const ctx = gsap.context(() => {
      const targets = gsap.utils.toArray<HTMLElement>('[data-split]');
      if (!targets.length) return;
      // Commit the hidden pre-state before paint: each glyph sits fully below its
      // clip edge (yPercent is font-relative, so it scales with the type size).
      // No opacity — the clip does the hiding, giving a hard "press" edge.
      gsap.set(targets, { yPercent: 110 });

      let done = false;
      const reveal = () => {
        if (done) return;
        done = true;
        // A fixed per-unit stagger is perfect for a short headline, but a long
        // body paragraph would then sweep for several seconds. Once the total
        // would exceed `maxSweep`, distribute that fixed window across every unit
        // so long and short blocks reveal in one beat.
        const each = delay / 1000;
        const total = each * Math.max(targets.length - 1, 0);
        const stagger = total > maxSweep ? { amount: maxSweep } : each;
        // power4.out gives the firm, slightly-abrupt settle of type slamming home.
        gsap.to(targets, { yPercent: 0, duration, ease: 'power4.out', stagger });
        stop();
      };

      // Reveal a touch after the top edge enters (≈ ScrollTrigger's "top 80%").
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) reveal();
        },
        { threshold: 0.1, rootMargin: TRIGGER_ROOT_MARGIN },
      );
      io.observe(el);

      // Failsafe for elements that can never scroll their top into the trigger
      // band (e.g. anchored near the page bottom) — mirrors Reveal's guard.
      const atPageBottom = () =>
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const onScreen = () => {
        const r = el.getBoundingClientRect();
        return r.top < window.innerHeight && r.bottom > 0;
      };
      const onScroll = () => {
        if (atPageBottom() && onScreen()) reveal();
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      const failsafe = window.setInterval(() => {
        if (pastTrigger(el)) reveal();
        else if (atPageBottom() && onScreen()) reveal();
      }, 1500);

      stop = () => {
        io.disconnect();
        window.clearInterval(failsafe);
        window.removeEventListener('scroll', onScroll);
      };
    }, el);

    return () => {
      stop();
      ctx.revert();
    };
  }, [pathname, words, splitType, delay, duration, maxSweep]);

  const Tag = (as ?? 'p') as ElementType;
  return (
    <Tag ref={ref as Ref<HTMLElement>} className={className}>
      {renderUnits(words, splitType)}
    </Tag>
  );
}

/**
 * One clip-masked unit (word or char): an inline-block `.ew-word` clip whose inner
 * `.ew-word-in` glyph is what GSAP slides up from behind the edge. The trailing
 * inter-word space rides OUTSIDE the clip (as a sibling text node) so word gaps
 * are never swallowed by `overflow: hidden`. Accent classes land on the inner
 * span so the existing `.ew-word-in.is-em` / standfirst descendant rules match.
 */
function unit(content: string, space: string, key: number, accent?: string) {
  return (
    <Fragment key={key}>
      <span className="ew-word">
        <span data-split="" className={accent ? `ew-word-in ${accent}` : 'ew-word-in'}>
          {content}
        </span>
      </span>
      {space}
    </Fragment>
  );
}

/** Render the flat word stream as animatable clip-masked spans. */
function renderUnits(words: Word[], splitType: 'words' | 'chars'): ReactNode {
  let key = 0;
  return (
    <>
      {words.map((w, wi) => {
        const space = wi < words.length - 1 ? ' ' : '';
        if (splitType === 'chars') {
          const chars = Array.from(w.text);
          return (
            <Fragment key={`w${wi}`}>
              {chars.map((ch, ci) =>
                unit(ch, ci === chars.length - 1 ? space : '', key++, w.className),
              )}
            </Fragment>
          );
        }
        return unit(w.text, space, key++, w.className);
      })}
    </>
  );
}
