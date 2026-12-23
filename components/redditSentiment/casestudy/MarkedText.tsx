import type { CSSProperties, ReactNode } from 'react';
import type { Marked, MarkedPart } from '@/content/data/redditSentiment/caseStudy';
import { Odometer } from './Odometer';

/**
 * One piece of marked copy (see `marked()` in caseStudy.ts): plain text, a
 * word in its mood's color, or a number that rolls up. `mi` is a colored
 * word's place among the colored words around it, so they light one after
 * another. `countAt` is how long a number waits after it arrives.
 */
export function markedPart(part: MarkedPart, key: number, mi: number, countAt?: number): ReactNode {
  if (!part.mark) return part.text;
  if (part.mark === 'count') return <Odometer key={key} value={part.text} at={countAt} />;
  return (
    <span key={key} className={`rs-mark rs-mark--${part.mark}`} style={{ '--mi': mi } as CSSProperties}>
      {part.text}
    </span>
  );
}

/**
 * Marked copy, inline. Colored words glow in their mood's color once the text
 * around them has arrived (an ancestor with `.in`: a Reveal, the playlist
 * cards), then settle to a tint; without motion they're simply tinted. See
 * "Marked words" in casestudy.css.
 */
export function MarkedText({ text, countAt }: { text: Marked; countAt?: number }) {
  let mi = 0;
  return (
    <>
      {text.parts.map((part, k) =>
        markedPart(part, k, part.mark && part.mark !== 'count' ? mi++ : 0, countAt),
      )}
    </>
  );
}
