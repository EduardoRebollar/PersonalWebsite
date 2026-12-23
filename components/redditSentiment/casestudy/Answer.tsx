'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { answer, hitsBetween, type View } from '@/content/data/redditSentiment/caseStudy';
import { prefersReducedMotion } from '@/lib/motion';
import { DropWords } from './DropWords';
import { MarkedText } from './MarkedText';
import { Neon } from './Neon';
import { Odometer } from './Odometer';
import { Reveal } from './Reveal';
import { ANSWER_ID } from './SkipToAnswer';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Section 2, the answer, under the jukebox: a gold neon heading that lights
 * letter by letter when it arrives, one sentence that drops in word by word
 * (its mood words glowing), two groups of discs (gloomiest against happiest,
 * hits first) whose hit counts roll up, and how sure to be. Follows the jukebox's
 * Singles / LPs keys; on a switch the whole block rises 8 px and fades in, and
 * the heading, sentence and counts play again once the block is on screen.
 */
export function Answer({ view }: { view: View }) {
  const ref = useRef<HTMLDivElement>(null);
  const a = answer[view];

  const was = useRef(view);
  useIsoLayoutEffect(() => {
    if (was.current === view) return;
    was.current = view;
    if (prefersReducedMotion()) return;
    ref.current?.animate(
      [
        { opacity: 0, transform: 'translateY(8px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 460, easing: 'cubic-bezier(.16,1,.3,1)' },
    );
  }, [view]);

  return (
    <div ref={ref} id={ANSWER_ID} className="rs-answer">
      <Neon glow="gold" entrance="tubes" className="rs-sc">
        {a.heading}
      </Neon>
      {/* Keyed, so a switch drops the new sentence in again, as the heading
          relights and the counts roll again (their figures are keyed by label). */}
      <DropWords key={view} className="rs-ask" text={a.text} at={0.35} />
      <div className="rs-tallyup">
        {a.groups.map((g) => {
          const size = g.to - g.from;
          const hits = hitsBetween(view, g.from, g.to);
          const count = `${hits} of ${size}`;
          return (
            <figure key={g.label}>
              <Reveal as="figcaption" soft>
                {g.label}
              </Reveal>
              <div className="rs-discs" role="img" aria-label={`${count} ${answer.wereHits}`}>
                {Array.from({ length: size }, (_, i) => (
                  <i key={i} className={i < hits ? 'rs-disc--hit' : 'rs-disc--flop'} />
                ))}
              </div>
              <Reveal soft wait={1}>
                <strong className="rs-n">
                  <Odometer value={String(hits)} at={0.3} /> of {size}
                </strong>{' '}
                {answer.wereHits}
              </Reveal>
            </figure>
          );
        })}
      </div>
      <Reveal className="rs-dim rs-sure" wait={2}>
        <MarkedText text={a.sure} countAt={0.3} />
      </Reveal>
    </div>
  );
}
