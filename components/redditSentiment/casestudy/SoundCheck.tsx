'use client';

import { useState, type ReactNode } from 'react';
import { posts, signed, signedMood, soundCheck } from '@/content/data/redditSentiment/caseStudy';
import { useSound } from './CaseStudyShell';
import { moodAngle } from './chartMath';
import { Gauge, type GaugeFace } from './Gauge';
import { Reveal } from './Reveal';

const MINUS = '−';

/** The mood meter: −1 to +1, blue on the gloomy side, pink on the happy side. */
const MOOD: GaugeFace = {
  id: 'mood',
  name: soundCheck.meter.name,
  bands: [
    { from: -56, to: -2.8, color: '#3f74ff' },
    { from: -2.8, to: 2.8, color: '#8d8d99' },
    { from: 2.8, to: 56, color: '#ff4d6d' },
  ],
  scale: [`${MINUS}1`, '0', '+1'],
  low: { label: soundCheck.meter.low, color: '#7da3ff' },
  high: { label: soundCheck.meter.high, color: '#ff7d94' },
  rest: moodAngle(0),
  reading: (a) => signedMood(Math.max(-1, Math.min(1, a / 56))),
};

/**
 * Section 4, "Sound check": four made-up posts and the meter that scores
 * them. Pressing a post plays a soft tone (higher when happier), swings the
 * needle to VADER's score and lists the words it noticed. `intro` is the
 * server-rendered heading, question and text above the posts.
 */
export function SoundCheck({ intro }: { intro: ReactNode }) {
  const [picked, setPicked] = useState(0);
  const sound = useSound();
  const post = posts[picked] ?? posts[0]!;
  const score = post.score;

  const pick = (i: number) => {
    const next = posts[i];
    if (!next) return;
    sound.post(next.score);
    setPicked(i);
  };

  return (
    <div className="rs-desk">
      <div>
        {intro}
        <div className="rs-posts" role="group" aria-label={soundCheck.postsLabel}>
          {posts.map((p, i) => (
            <button key={i} type="button" className="rs-post" aria-pressed={i === picked} onClick={() => pick(i)}>
              {p.parts.map((part, k) => (
                <span key={k} className={part.tone ? `rs-w-${part.tone}` : undefined}>
                  {part.text}
                </span>
              ))}
            </button>
          ))}
        </div>
      </div>

      <div className="rs-panel">
        <Reveal as="h3" soft className="rs-h3">
          {soundCheck.gauge}
        </Reveal>
        <Gauge
          face={MOOD}
          angle={moodAngle(score)}
          value={signedMood(score)}
          lit={score < 0 ? 'low' : score > 0 ? 'high' : null}
          numClassName={score > 0 ? 'rs-neon' : score < 0 ? 'rs-neon rs-neon--blue' : undefined}
        >
          <Reveal soft wait={2} aria-live="polite">
            <span className="rs-sr">{signedMood(score)}. </span>
            {post.says}
          </Reveal>
        </Gauge>
        <Reveal as="div" soft wait={3} className="rs-heard">
          <p className="rs-dim">{post.words.length ? soundCheck.words : soundCheck.noWords}</p>
          <div>
            {post.words.map((w) => (
              <span key={w.word} className={w.score > 0 ? 'rs-w-happy' : 'rs-w-gloomy'}>
                {w.word}
                <b className="rs-n">{signed(w.score)}</b>
              </span>
            ))}
          </div>
        </Reveal>
      </div>
    </div>
  );
}
