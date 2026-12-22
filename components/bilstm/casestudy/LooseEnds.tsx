import type { CSSProperties } from 'react';
import { looseEnds } from '@/content/data/bilstm/caseStudy';
import { Arrive } from './Arrive';
import { Reveal } from './Reveal';
import { Sewn } from './Sewn';

/** Twist marks every 6.4 px down the rope, stopping above the whipping. */
function twist(rope: number): string {
  const marks: string[] = [];
  for (let k = 0; 3.4 + 6.4 * k < rope - 18.8; k++) {
    const y = 3.4 + 6.4 * k;
    marks.push(`M16.4 ${y.toFixed(1)}L23.6 ${(y + 5.2).toFixed(1)}`);
  }
  return marks.join('');
}

/** The five frayed strands below the whipping: [c1x, c2x, endX, endDy]. */
const FRAY: readonly (readonly [number, number, number, number])[] = [
  [16, 5, 0, 36],
  [18, 13, 11, 38],
  [20, 21, 21, 37],
  [22, 28, 31, 39],
  [25, 36, 42, 37],
];

/** A length of rope hanging from the top, whipped, then frayed. */
function Rope({ rope, n }: { rope: number; n: number }) {
  const fray = rope - 14;
  const h = rope + 34;
  return (
    <svg
      className="bl-hang"
      viewBox={`0 0 40 ${h}`}
      width="40"
      height={h}
      aria-hidden="true"
      focusable="false"
      style={{ '--n': n } as CSSProperties}
    >
      <g stroke="#d6d7e4" strokeWidth="2.4" strokeLinecap="round" fill="none">
        {FRAY.map(([a, b, x, dy]) => (
          <path key={x} d={`M20 ${fray}C${a} ${fray + 14} ${b} ${fray + 20} ${x} ${fray + dy}`} />
        ))}
      </g>
      <path d={`M20 0V${rope - 12}`} stroke="#8d8ea3" strokeWidth="11" />
      <path d={twist(rope)} stroke="#f4f5fa" strokeWidth="4.4" strokeLinecap="round" />
      <rect x="13" y={rope - 20} width="14" height="9" rx="3" fill="#f4f5fa" />
    </svg>
  );
}

/**
 * Loose ends: four open questions, each hanging from a rope of a different
 * length. The ropes drop in one after another when the row arrives, and
 * sway a little on hover.
 */
export function LooseEnds() {
  return (
    <section className="bl-loose" aria-labelledby="bl-loose">
      <Arrive className="bl-ends">
        <div className="bl-ends__head">
          <Sewn id="bl-loose" className="bl-ends__title">
            Loose ends
          </Sewn>
          <Reveal wait={1} className="bl-ends__note">
            Four things I still can&rsquo;t answer, and what I&rsquo;d try next.
          </Reveal>
        </div>
        {looseEnds.map((end, i) => (
          <div className="bl-ends__item" key={end.title}>
            <Rope rope={end.rope} n={i} />
            <Reveal as="h3" wait={i} className="bl-ends__name">
              {end.title}
            </Reveal>
            <Reveal wait={i + 1} className="bl-ends__body">
              {end.body}
            </Reveal>
          </div>
        ))}
      </Arrive>
    </section>
  );
}
