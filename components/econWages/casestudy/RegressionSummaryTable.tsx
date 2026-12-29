/* The single combined table — sample descriptives (mean / SD / distribution)
   merged with the OLS regression output (coef / SE / t / sig), joined by
   variable. The dependent variable (log salary) fills only the descriptive
   side; the Constant fills only the regression side. Static; server-rendered.
   Ported from the two former tables (SummaryStatsTable + RegressionTable). */
import type { CSSProperties } from 'react';
import {
  main,
  summary,
  fmt,
  signed,
  type SummaryRow,
  type RegressionRow,
} from '@/content/data/econWages/caseStudy';

/* ---- distribution strip (from the old summary table) --------------------- */
const VW = 240;
const VH = 30;
const PAD = 12;
const MID = VH / 2;

const isBinary = (r: SummaryRow) => r.min === 0 && r.max === 1;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const endLbl = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

function ContinuousStrip({ r }: { r: SummaryRow }) {
  const span = r.max - r.min || 1;
  const sx = (v: number) => PAD + ((v - r.min) / span) * (VW - 2 * PAD);
  const sdLo = sx(clamp(r.mean - r.sd, r.min, r.max));
  const sdHi = sx(clamp(r.mean + r.sd, r.min, r.max));
  const xm = sx(r.mean);
  return (
    <div className="ew-strip cont">
      <span className="cap lo">{endLbl(r.min)}</span>
      <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="ew-tbl-strip" aria-hidden="true">
        {/* full min–max domain as a faint rounded rail */}
        <rect x={PAD} y={MID - 4} width={VW - 2 * PAD} height={8} rx={4} className="rail" />
        {/* ±1 SD spread as a brighter violet capsule */}
        <rect x={sdLo} y={MID - 4} width={Math.max(sdHi - sdLo, 4)} height={8} rx={4} className="sd" />
        {/* mean marker — a bright vertical tick */}
        <line x1={xm} y1={MID - 7} x2={xm} y2={MID + 7} className="mean-tick" />
      </svg>
      <span className="cap hi">{endLbl(r.max)}</span>
    </div>
  );
}

function BinaryStrip({ r }: { r: SummaryRow }) {
  const frac = clamp(r.mean, 0, 1);
  const w = Math.max((VW - 2 * PAD) * frac, 4);
  return (
    <div className="ew-strip bin">
      <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="ew-tbl-strip" aria-hidden="true">
        <rect x={PAD} y={MID - 4} width={VW - 2 * PAD} height={8} rx={4} className="track" />
        <rect x={PAD} y={MID - 4} width={w} height={8} rx={4} className="fill" />
      </svg>
      <span className="cap pct">{Math.round(frac * 100)}%</span>
    </div>
  );
}

const Strip = ({ r }: { r: SummaryRow }) => (isBinary(r) ? <BinaryStrip r={r} /> : <ContinuousStrip r={r} />);
const dash = <span className="ew-na">—</span>;

/* ---- combined rows -------------------------------------------------------- */
type Row = { sum?: SummaryRow; reg?: RegressionRow; cons?: boolean };

const byKey = new Map(main.rows.map((r) => [r.key, r]));
// descriptives lead the row order; the Constant (regression-only) sits last.
const rows: Row[] = [
  ...summary.map((s) => ({ sum: s, reg: byKey.get(s.key) })),
  { cons: true },
];

export function RegressionSummaryTable() {
  const m = main;
  return (
    <table className="ew-regtable ew-combtable">
      <thead>
        <tr className="grp" aria-hidden="true">
          {/* label sits over the Mean column */}
          <th />
          <th className="grp-desc">Sample</th>
          <th colSpan={2} />
          <th className="grp-reg" colSpan={4}>
            OLS · log wage
          </th>
        </tr>
        <tr>
          <th>Variable</th>
          <th>Mean</th>
          <th>SD</th>
          <th className="viz">Distribution</th>
          <th className="sep">Coef.</th>
          <th>Std. err.</th>
          <th>t</th>
          <th>Sig.</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ sum, reg, cons }, i) => {
          if (cons) {
            return (
              <tr key="cons" className="is-cons" style={{ '--i': i } as CSSProperties}>
                <td className="ew-regtable-cons">Constant</td>
                <td>{dash}</td>
                <td>{dash}</td>
                <td className="viz">{dash}</td>
                <td className="sep">{m.cons.toFixed(3)}</td>
                <td>{m.consSE.toFixed(3)}</td>
                <td>{m.consT.toFixed(1)}</td>
                <td>
                  <span className="sig-star">✱✱✱</span>
                </td>
              </tr>
            );
          }
          const s = sum!;
          const outcome = !reg; // the dependent variable — no coefficient
          return (
            <tr
              key={s.key}
              className={`${reg?.interest ? 'interest' : ''}${outcome ? ' is-outcome' : ''}`}
              style={{ '--i': i } as CSSProperties}
            >
              <td>
                {reg ? <span className="ew-sym">{reg.sym}</span> : null}
                {s.label}
                {reg?.interest ? ' ◀' : ''}
                {outcome ? <span className="ew-dep">dependent</span> : null}
              </td>
              <td>{s.mean.toFixed(3)}</td>
              <td>{s.sd.toFixed(3)}</td>
              <td className="viz">
                <Strip r={s} />
              </td>
              {reg ? (
                <>
                  <td className="sep">{signed(reg.b)}</td>
                  <td>{reg.se.toFixed(3)}</td>
                  <td>
                    {reg.t > 0 ? '' : '−'}
                    {Math.abs(reg.t).toFixed(2)}
                  </td>
                  <td>
                    {reg.sig ? <span className="sig-star">✱✱✱</span> : <span className="ns">n.s.</span>}
                  </td>
                </>
              ) : (
                <>
                  <td className="sep">{dash}</td>
                  <td>{dash}</td>
                  <td>{dash}</td>
                  <td>{dash}</td>
                </>
              )}
            </tr>
          );
        })}
      </tbody>
      <tfoot>
        <tr>
          <td colSpan={8}>
            <div className="ew-tablenote">
              N = {fmt(m.n)} · R² = {m.r2.toFixed(3)} · F({m.df}) = {fmt(m.f, 2)} · one-sided tests at 5% ·
              each bar spans the full range (<b>min–max</b>), the bright band covers the typical
              spread (<b>±1 SD</b>), the tick marks the <b>average</b>, and yes/no rows show the{' '}
              <b>share who said yes</b>
            </div>
          </td>
        </tr>
      </tfoot>
    </table>
  );
}
