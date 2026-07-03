/* "Every lever in the model" — merges the coefficient forest with the glossed
   lever list. One row per coefficient: a plain-English gloss, a bar on a shared
   coefficient scale (solid = significant, hollow = n.s.), and the value. Static;
   renders on the server. Reads from main.rows.
   Color follows sign/role (interaction violet, the AI penalty coral, structural
   controls grey); significance is carried by solid-vs-hollow + an "n.s." tag, so
   it never rides on color alone. */
import { main, signed } from '@/content/data/econWages/caseStudy';

/* shared coefficient scale (Country dwarfs the rest by design; value labels keep
   the small ones legible). */
const XMIN = -0.35;
const XMAX = 1.45;
const VW = 300; // bar viewBox width (stretched to the column via preserveAspectRatio)
const VH = 34;
const PAD = 8;
const sx = (x: number) => PAD + ((x - XMIN) / (XMAX - XMIN)) * (VW - 2 * PAD);

function LeverBar({ b, sig, interest }: { b: number; sig: boolean; interest: boolean }) {
  const x0 = sx(0);
  const xb = sx(b);
  const left = Math.min(x0, xb);
  const w = Math.max(Math.abs(xb - x0), 2);
  const y = VH / 2;
  const color = interest ? 'var(--accent)' : b < 0 ? 'var(--neg)' : 'var(--fg-mute)';
  return (
    <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="ew-lever-bar" aria-hidden="true">
      <line x1={x0} y1={4} x2={x0} y2={VH - 4} stroke="var(--line-2)" strokeWidth={1} />
      {sig ? (
        <rect
          x={left}
          y={y - 6.5}
          width={w}
          height={13}
          rx={3.5}
          fill={interest ? color : 'color-mix(in oklab, var(--fg-mute) 58%, transparent)'}
        />
      ) : (
        <rect x={left} y={y - 6} width={w} height={12} rx={3.5} fill="none" stroke={color} strokeWidth={1.4} />
      )}
    </svg>
  );
}

export function WageLevers() {
  return (
    <div className="ew-levers">
      <div className="ew-lever ew-lever-head" aria-hidden="true">
        <span className="hlbl">Lever</span>
        <svg viewBox={`0 0 ${VW} 16`} preserveAspectRatio="none" className="ew-lever-bar axis">
          {[-0.2, 0, 0.5, 1.0].map((t) => (
            <text key={t} x={sx(t)} y={12} textAnchor="middle" className="tk">
              {t > 0 ? '+' : ''}
              {t}
            </text>
          ))}
        </svg>
        <span className="hlbl r">Coef.</span>
      </div>

      {main.rows.map((r) => (
        <div
          key={r.key}
          className={`ew-lever${r.interest ? ' interest' : ''}${r.sig ? '' : ' ns'}`}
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
