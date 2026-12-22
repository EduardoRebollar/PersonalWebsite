'use client';

import { useCallback, useRef } from 'react';
import { prefersReducedMotion } from '@/lib/motion';
import { Arrive } from './Arrive';
import { Cord } from './Cord';
import { Reveal } from './Reveal';
import { Sewn } from './Sewn';

/**
 * The answer: the two edge threads run in from the sides (the join cord,
 * 1.2 s) and tie on a button at the top of an orange canvas patch with
 * pinked edges. The patch's white running stitch is sewn round once it
 * arrives (1.9 s, the hoop's timing).
 *
 * The button is hidden only under `.anim-ok` until the cord has finished
 * (CSS keys it on the cord's `.is-drawn`), then pops in with a twist. Without
 * motion it is simply there.
 */
export function AnswerPatch() {
  const knotRef = useRef<SVGSVGElement | null>(null);

  const tie = useCallback(() => {
    const knot = knotRef.current;
    if (!knot || prefersReducedMotion()) return;
    knot.animate([{ transform: 'scale(.2) rotate(-150deg)' }, { transform: 'none' }], {
      duration: 720,
      easing: 'cubic-bezier(.16,1,.3,1)',
    });
  }, []);

  return (
    <>
      <Cord kind="join" height={136} duration={1.2} onDrawn={tie} />
      <section className="bl-answer" aria-labelledby="bl-answer">
        <Arrive className="bl-patch">
          <svg className="bl-cloth" aria-hidden="true" focusable="false">
            <rect width="100%" height="100%" fill="url(#bl-canvas)" />
          </svg>
          {/* The running stitch, 30 px in from the sides and 34 px from top and
              bottom. Its own SVG is inset by that much, so the rect is 100%. */}
          <svg className="bl-patch__stitch" aria-hidden="true" focusable="false">
            <mask id="bl-patchsew">
              <rect
                className="bl-stitchline"
                width="100%"
                height="100%"
                rx="6"
                fill="none"
                stroke="#fff"
                strokeWidth="16"
                pathLength="1"
                strokeDasharray="1"
              />
            </mask>
            <rect
              width="100%"
              height="100%"
              rx="6"
              fill="none"
              stroke="#fff"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="18 12"
              mask="url(#bl-patchsew)"
            />
          </svg>
          <div className="bl-patch__body">
            <Sewn id="bl-answer" variant="orange" className="bl-patch__title">
              The BiLSTM wins when it has plenty of examples to learn from
            </Sewn>
            <div className="bl-patch__grid">
              <Reveal wait={4}>
                On the three most common types, the BiLSTM raised 529 fewer false alarms and got the
                better score every time. It got everything right on 82.7% of comments, against 78.3%
                for the FFNN.
              </Reveal>
              <Reveal wait={6}>
                The simple one surprised me, though. On average it caught slightly more, about 89%
                against 87%, and it did a little better on all three rare types. My best guess is
                that toxic comments often use obvious words, and you don&rsquo;t need the whole
                sentence to spot those.
              </Reveal>
            </div>
          </div>
        </Arrive>
        <svg
          ref={knotRef}
          className="bl-knot"
          viewBox="-50 -50 100 100"
          aria-hidden="true"
          focusable="false"
        >
          <circle r="46" fill="#000" fillOpacity=".25" cy="5" />
          <circle r="45" fill="#f4f5fa" />
          <circle r="35" fill="none" stroke="#c4c5d4" strokeWidth="4" />
          <g fill="#25252c">
            <circle cx="-11" cy="-11" r="5.5" />
            <circle cx="11" cy="-11" r="5.5" />
            <circle cx="-11" cy="11" r="5.5" />
            <circle cx="11" cy="11" r="5.5" />
          </g>
          <path d="M11 -11L-11 11" stroke="#fb923c" strokeWidth="7" strokeLinecap="round" />
          <path d="M-11 -11L11 11" stroke="#6d6cf0" strokeWidth="7" strokeLinecap="round" />
        </svg>
      </section>
    </>
  );
}
