'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { answer, hitsBetween, type View } from '@/content/data/redditSentiment/caseStudy';
import { prefersReducedMotion } from '@/lib/motion';
import { Neon } from './Neon';
import { ANSWER_ID } from './SkipToAnswer';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Section 2, the answer, under the jukebox: a gold neon heading that
 * flickers on when it arrives, one sentence, two groups of discs (gloomiest
 * against happiest, hits first), and how sure to be. Follows the jukebox's
 * Singles / LPs keys; on a switch the whole block rises 8 px and fades in.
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
      <Neon glow="gold" entrance="flicker" className="rs-sc">
        {a.heading}
      </Neon>
      <p className="rs-ask">{a.text}</p>
      <div className="rs-tallyup">
        {a.groups.map((g) => {
          const size = g.to - g.from;
          const hits = hitsBetween(view, g.from, g.to);
          const count = `${hits} of ${size}`;
          return (
            <figure key={g.label}>
              <figcaption>{g.label}</figcaption>
              <div className="rs-discs" role="img" aria-label={`${count} ${answer.wereHits}`}>
                {Array.from({ length: size }, (_, i) => (
                  <i key={i} className={i < hits ? 'rs-disc--hit' : 'rs-disc--flop'} />
                ))}
              </div>
              <p>
                <strong className="rs-n">{count}</strong> {answer.wereHits}
              </p>
            </figure>
          );
        })}
      </div>
      <p className="rs-dim rs-sure">{a.sure}</p>
    </div>
  );
}
