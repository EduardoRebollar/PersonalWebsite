/* "Every lever in the model" — merges the coefficient forest with the glossed
   lever list. One row per coefficient: a plain-English gloss, a bar on a shared
   coefficient scale (solid = significant, hollow = n.s.), and the value. Static;
   renders on the server. Reads from main.rows.
   Bars are plain CSS (percentage left/width on a relative track) rather than a
   stretched SVG, so rounded ends stay crisp and a min-width keeps the small
   levers visible. Color follows sign/role (interaction violet, the AI penalty
   coral, structural controls grey); significance is carried by solid-vs-hollow +
   an "n.s." tag, so it never rides on color alone. */
import type { CSSProperties } from 'react';
import { main, signed } from '@/content/data/econWages/caseStudy';

/* shared coefficient scale — Country dwarfs the rest by design, so the small
   levers read as small; the numeric value carries the exact figure. */
const XMIN = -0.35;
const XMAX = 1.45;
const TICKS = [-0.2, 0, 0.5, 1.0];
const pct = (x: number) => ((x - XMIN) / (XMAX - XMIN)) * 100;

function LeverBar({ b, sig, interest }: { b: number; sig: boolean; interest: boolean }) {
  const zero = pct(0);
  const end = pct(b);
  const left = Math.min(zero, end);
  const width = Math.abs(end - zero);
  const tone = interest ? 'interest' : b < 0 ? 'neg' : 'pos';
  return (
    <div className="ew-lever-track" aria-hidden="true">
      {TICKS.map((t) => (
        <span
          key={t}
          className={`ew-lever-grid${t === 0 ? ' zero' : ''}`}
          style={{ left: `${pct(t)}%` }}
        />
      ))}
      <span
        className={`ew-lever-fill ${tone}${sig ? '' : ' ns'}`}
        style={{ left: `${left}%`, width: `${width}%` }}
      />
    </div>
  );
}

export function WageLevers() {
  return (
    <div className="ew-levers">
      <div className="ew-lever ew-lever-head" aria-hidden="true">
        <span className="hlbl">Lever</span>
        <div className="ew-lever-track axis">
          {TICKS.map((t) => (
            <span key={t} className="ew-lever-tick" style={{ left: `${pct(t)}%` }}>
              {t > 0 ? '+' : ''}
              {t}
            </span>
          ))}
        </div>
        <span className="hlbl r">Coef.</span>
      </div>

      {main.rows.map((r, i) => (
        <div
          key={r.key}
          className={`ew-lever${r.interest ? ' interest' : ''}${r.sig ? '' : ' ns'}`}
          style={{ '--i': i } as CSSProperties}
        >
          <div className="ew-lever-text">
            <div className="ew-lever-name">
              <span className="ew-lever-sym">{r.sym}</span>
              {r.label}
              {r.sig ? null : <span className="ew-lever-nstag">n.s.</span>}
            </div>
            {r.note ? <p className="ew-lever-note">{r.note}</p> : null}
          </div>
          <LeverBar b={r.b} sig={r.sig} interest={Boolean(r.interest)} />
          <div className="ew-lever-val">{signed(r.b)}</div>
        </div>
      ))}
    </div>
  );
}
