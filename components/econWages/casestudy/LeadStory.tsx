'use client';

import {
  memo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { logPay, netEffect, payChange, result } from '@/content/data/econWages/caseStudy';
import { useInViewport } from '@/lib/useInViewport';
import { useDrawOnView } from './useDrawOnView';

/* =============================================================================
   Lead Story · "Two Returns to Experience" — the case study's single interactive
   figure. Drag across the chart (or use the slider / presets) to set years of
   professional experience; both trend lines are read off live, along with how far
   AI users are ahead of non-users with the same experience (netEffect), zero at
   the 11.38-yr break-even. The gap is shaded by sign (red penalty wedge before the
   crossing, violet premium wedge after). The scatter cloud is illustrative
   (seeded noise).

   The model is a pair of straight lines in log pay. The chart shows percentages,
   so they're drawn as curves. The lead isn't one line's figure minus the other's:
   both are shares of pay at year zero, and the lead is a share of what non-users
   earn that year.

   Consolidates the former "Lead Story" net-effect chart and the "Fig. 2"
   two-line plate, which showed the same relation twice.

   The chart is drawn twice, on a wide sheet and on a taller, narrow one for
   phones, because shrinking the wide one puts its labels at 6px. Both are in the
   served page and the stylesheet shows one of them, so the right one is there
   from the first paint.
   ========================================================================== */

const EXP_MIN = 0;
const EXP_MAX = 40;
const BE = result.breakeven; // 11.38
/** Break-even as a fraction of the slider track (for the red→violet split). */
const BE_FRAC = ((BE - EXP_MIN) / (EXP_MAX - EXP_MIN)) * 100;

const XMAX = 40;
const YMIN = -0.35;
const YMAX = 2.5;

const aiAt = (x: number) => payChange(logPay.ai(x));
const nonAt = (x: number) => payChange(logPay.nonAi(x));

const fmtYr = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(2));
const pct = (v: number) => (v >= 0 ? '+' : '−') + Math.abs(v * 100).toFixed(1) + '%';

const Y_TICKS = [0, 0.5, 1, 1.5, 2];
const X_TICKS = [0, 10, 20, 30, 40];

/* Illustrative regression cloud — ~90 points of seeded noise (deterministic LCG,
   seed 7) around each group's line in log pay; computed once at module load. */
const CLOUD: { ai: boolean; x: number; y: number }[] = (() => {
  let seed = 7;
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const out: { ai: boolean; x: number; y: number }[] = [];
  for (let i = 0; i < 90; i++) {
    const ai = rnd() > 0.3;
    const x = rnd() * 40;
    const y = payChange((ai ? logPay.ai(x) : logPay.nonAi(x)) + (rnd() - 0.5) * 0.34);
    out.push({ ai, x, y: Math.max(YMIN + 0.02, Math.min(YMAX - 0.02, y)) });
  }
  return out;
})();

/** Points along a curve from one year to another, a year apart or closer. */
function curve(at: (x: number) => number, from: number, to: number) {
  const steps = Math.ceil(to - from);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const x = from + ((to - from) * i) / steps;
    return { x, y: at(x) };
  });
}

/** Rounds a drawing coordinate. Browsers can disagree with the server about the last
    digit of an exponential, and React would report the difference. */
const round = (v: number) => Math.round(v * 100) / 100;

type Layout = 'wide' | 'narrow';

/** One drawing of the chart: its size and margins (viewBox units), and the paths
    worked out from them. */
function makeSheet(
  layout: Layout,
  W: number,
  H: number,
  { PL, PR, PT, PB }: { PL: number; PR: number; PT: number; PB: number },
) {
  const sx = (x: number) => round(PL + (x / XMAX) * (W - PL - PR));
  const sy = (y: number) => round(PT + (1 - (y - YMIN) / (YMAX - YMIN)) * (H - PT - PB));
  const linePath = (arr: { x: number; y: number }[]) =>
    arr.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');
  /** The area between the two curves. */
  const wedge = (from: number, to: number) =>
    `${linePath([...curve(aiAt, from, to), ...curve(nonAt, from, to).reverse()])} Z`;
  /** Dots as one path: the round line caps draw them, so 90 points cost one element. */
  const dots = (ai: boolean) =>
    CLOUD.filter((p) => p.ai === ai)
      .map((p) => `M${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}h.01`)
      .join('');
  return {
    layout,
    W,
    H,
    PL,
    PR,
    PT,
    PB,
    sx,
    sy,
    pathAi: linePath(curve(aiAt, 0, XMAX)),
    pathNon: linePath(curve(nonAt, 0, XMAX)),
    /* Signed gap between the curves: penalty wedge (x ≤ BE) and premium wedge (x ≥ BE). */
    areaNeg: wedge(0, BE),
    areaPos: wedge(BE, XMAX),
    dotsAi: dots(true),
    dotsNon: dots(false),
  };
}
type Sheet = ReturnType<typeof makeSheet>;

const WIDE = makeSheet('wide', 640, 320, { PL: 58, PR: 96, PT: 26, PB: 44 });
const NARROW = makeSheet('narrow', 320, 300, { PL: 44, PR: 14, PT: 44, PB: 46 });

/** How far a finger moves sideways before it counts as a drag, in px. */
const DRAG_START = 6;

type Preset = { label: string; yr: number; hideYr?: boolean };
const PRESETS: Preset[] = [
  { label: 'Junior', yr: 2 },
  { label: 'Early', yr: 6 },
  { label: 'Break-even', yr: BE, hideYr: true },
  { label: 'Senior', yr: 20 },
  { label: 'Staff', yr: 35 },
];

/** Everything on the sheet that never changes, under the live marker. */
const ChartFrame = memo(function ChartFrame({ sheet }: { sheet: Sheet }) {
  const { layout, W, H, PL, PR, PT, PB, sx, sy } = sheet;
  const wide = layout === 'wide';
  const bx = sx(BE);
  return (
    <>
      {/* signed gap between the lines (= total AI effect) */}
      <path className="areaNeg" d={sheet.areaNeg} />
      <path className="areaPos" d={sheet.areaPos} />

      {/* gridlines + y labels */}
      {Y_TICKS.map((t) => (
        <g key={t}>
          <line
            className={t === 0 ? 'zero' : 'grid'}
            x1={PL}
            y1={sy(t)}
            x2={W - PR}
            y2={sy(t)}
          />
          <text className="tick" x={PL - (wide ? 9 : 7)} y={sy(t) + 4} textAnchor="end">
            {(t * 100).toFixed(0)}%
          </text>
        </g>
      ))}

      {/* x ticks + axis labels */}
      {X_TICKS.map((t) => (
        <text key={t} className="tick" x={sx(t)} y={H - PB + 18} textAnchor="middle">
          {t}
        </text>
      ))}
      <text
        className="axlbl"
        x={wide ? (PL + W - PR) / 2 : W / 2}
        y={H - 6}
        textAnchor="middle"
      >
        Years of professional experience
      </text>
      {wide ? (
        <text
          className="axlbl"
          transform={`translate(12 ${(PT + H - PB) / 2}) rotate(-90)`}
          textAnchor="middle"
        >
          Pay gain vs. year zero
        </text>
      ) : (
        <text className="axlbl" x={1} y={13}>
          Pay gain vs. year zero
        </text>
      )}

      {/* illustrative scatter cloud — settles in (fade + focus) on draw */}
      <g className="ew-plate-cloud">
        {wide ? (
          CLOUD.map((p, i) => (
            <circle
              key={i}
              cx={sx(p.x)}
              cy={sy(p.y)}
              r={2.1}
              fill={p.ai ? 'var(--accent)' : 'var(--fg-dim)'}
              opacity={p.ai ? 0.32 : 0.22}
            />
          ))
        ) : (
          <>
            <path className="dots ai" d={sheet.dotsAi} />
            <path className="dots non" d={sheet.dotsNon} />
          </>
        )}
      </g>

      {/* break-even marker */}
      <line className="xmark" x1={bx} y1={sy(YMAX)} x2={bx} y2={sy(YMIN)} />
      <text className="crosslab" x={bx} y={sy(YMAX) - 6} textAnchor="middle">
        break-even · 11.4 yrs
      </text>

      {/* the two relations — draw themselves on scroll-in (pathLength=1) */}
      <path className="lineNon" d={sheet.pathNon} pathLength={1} />
      <path className="lineAi" d={sheet.pathAi} pathLength={1} />

      {/* endpoint dots + series labels: beside the ends on the wide sheet, on the
          open side of each line on the narrow one */}
      <circle className="dot-non" cx={sx(XMAX)} cy={sy(nonAt(XMAX))} r={4} />
      <circle className="dot-ai" cx={sx(XMAX)} cy={sy(aiAt(XMAX))} r={4.5} />
      {wide ? (
        <>
          <g transform={`translate(${W - PR + 14}, ${sy(aiAt(XMAX))})`}>
            <text className="serieslab" x={0} y={-2} fill="var(--accent)" fontWeight="600">
              AI users
            </text>
            <text className="serieslab sub" x={0} y={14} fill="var(--fg-dim)">
              +3.3% / yr
            </text>
          </g>
          <g transform={`translate(${W - PR + 14}, ${sy(nonAt(XMAX))})`}>
            <text className="serieslab" x={0} y={-2} fill="var(--fg-mute)">
              Non-AI
            </text>
            <text className="serieslab sub" x={0} y={14} fill="var(--fg-dim)">
              +2.0% / yr
            </text>
          </g>
        </>
      ) : (
        <>
          <text className="serieslab" x={sx(33)} y={76} textAnchor="end">
            <tspan x={sx(33)} dy="-1.2em" fill="var(--accent)" fontWeight="600">
              AI users
            </tspan>
            <tspan x={sx(33)} dy="1.2em" fill="var(--fg-mute)">
              +3.3% / yr
            </tspan>
          </text>
          <text className="serieslab" x={sx(XMAX)} y={192} textAnchor="end">
            <tspan x={sx(XMAX)} fill="var(--fg)" fontWeight="600">
              Non-AI
            </tspan>
            <tspan x={sx(XMAX)} dy="1.2em" fill="var(--fg-mute)">
              +2.0% / yr
            </tspan>
          </text>
        </>
      )}
    </>
  );
});

/** One drawing of the chart, with the marker you drag. */
function LeadChart({
  sheet,
  exp,
  onPick,
}: {
  sheet: Sheet;
  exp: number;
  onPick: (years: number) => void;
}) {
  const { W, H, PL, PR, PT, sx, sy } = sheet;
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  /* Where a finger went down, until it's clear whether it is dragging the marker
     or scrolling the page past the chart. */
  const pendingRef = useRef<{ x: number; y: number } | null>(null);
  // Settle the scatter cloud + draw the two trend lines when the figure scrolls in.
  useDrawOnView(svgRef);

  /** Map a pointer's clientX to a whole-year experience value, clamped. The SVG
      fills its box width-for-width (viewBox 0..W ↔ 0..rect.width, no letterbox). */
  const pick = (e: ReactPointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0) return;
    const vbX = ((e.clientX - rect.left) / rect.width) * W;
    const xData = ((vbX - PL) / (W - PL - PR)) * XMAX;
    onPick(Math.max(EXP_MIN, Math.min(EXP_MAX, Math.round(xData))));
  };

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'touch') {
      pendingRef.current = { x: e.clientX, y: e.clientY };
      return;
    }
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    pick(e);
  };
  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const start = pendingRef.current;
    if (start) {
      const dx = Math.abs(e.clientX - start.x);
      if (dx < DRAG_START || dx < Math.abs(e.clientY - start.y)) return;
      pendingRef.current = null;
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragging(true);
    } else if (!dragging) {
      return;
    }
    pick(e);
  };
  const endDrag = (e: ReactPointerEvent<SVGSVGElement>) => {
    // a finger that went down and up in one place is a tap: move the marker there
    if (pendingRef.current && e.type === 'pointerup') pick(e);
    pendingRef.current = null;
    if (!dragging) return;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const aiY = aiAt(exp);
  const nonY = nonAt(exp);
  const { gap, even, ahead } = gapAt(exp);
  const xx = sx(exp);
  const aiDotY = sy(aiY);
  const nonDotY = sy(nonY);

  /* className stays static on purpose: useDrawOnView adds `.is-drawn` to this
     element imperatively, and a re-rendered className would wipe it (the
     lines/cloud vanished mid-drag). Drag state rides on a data attribute instead. */
  return (
    <svg
      ref={svgRef}
      className={`ew-lead-svg is-${sheet.layout}`}
      data-dragging={dragging ? '' : undefined}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Wage premium versus years of experience, AI users versus non-AI users. At ${fmtYr(exp)} years AI users are at ${pct(aiY)} and non-AI users at ${pct(nonY)}, so AI users are ${even ? 'level with non-AI users' : `${pct(gap)} against non-AI users with the same experience`}; the lines cross at ${BE} years. Drag left or right to change experience.`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={() => setDragging(false)}
    >
      <ChartFrame sheet={sheet} />

      {/* ---- live scrubber (drag-handle) ---- */}
      <line className="ew-plate-scrub" x1={xx} y1={PT - 4} x2={xx} y2={sy(YMIN)} />
      {/* gap segment between the two lines, tinted by sign */}
      <line
        className={`ew-lead-conn ${ahead ? 'pos' : 'neg'}`}
        x1={xx}
        y1={nonDotY}
        x2={xx}
        y2={aiDotY}
      />
      {/* non-AI marker (grey) */}
      <circle className="ew-lead-halo non" cx={xx} cy={nonDotY} r={dragging ? 12 : 9} />
      <circle className="ew-lead-dot non" cx={xx} cy={nonDotY} r={5} />
      {/* AI marker (violet above break-even, red below) */}
      <circle
        className={`ew-lead-halo${ahead || even ? '' : ' neg'}`}
        cx={xx}
        cy={aiDotY}
        r={dragging ? 13 : 10}
      />
      <circle
        className={`ew-lead-dot${ahead || even ? '' : ' neg'}`}
        cx={xx}
        cy={aiDotY}
        r={5.5}
      />
    </svg>
  );
}

/** AI users' lead over non-users (the total AI effect) and which side of zero it's on. */
function gapAt(exp: number) {
  const gap = netEffect(exp);
  const gapPct = Math.round(gap * 1000) / 10; // round to displayed precision first
  return { gap, even: gapPct === 0, ahead: gapPct > 0 };
}

export function LeadStory() {
  const [exp, setExp] = useState(20);
  const rootRef = useRef<HTMLDivElement>(null);
  /** The slider's value when a touch began on it. */
  const beforeTouchRef = useRef(exp);
  // The status dot and the slider pulse all the time, so stop them off screen.
  const inView = useInViewport(rootRef);

  const aiY = aiAt(exp);
  const nonY = nonAt(exp);
  const { gap, even, ahead } = gapAt(exp);

  return (
    <div className="ew-lead" ref={rootRef} data-offscreen={inView ? undefined : ''}>
      <div className="ew-lead-grid">
        {/* ---- left: story + control ---- */}
        <div className="ew-lead-story">
          <div className="ew-lead-meta">
            <span className="ew-lead-badge">Lead Story</span>
            <span className="ew-lead-live">
              <span className="dot" aria-hidden="true" />
              Live · Drag to set experience
            </span>
          </div>

          <h2 className="ew-lead-head">
            At <em className={ahead || even ? 'pos' : 'neg'}>{fmtYr(exp)}</em>{' '}
            {exp === 1 ? 'year' : 'years'},{' '}
            {even ? (
              <>
                the two paths <em className="pos">draw even</em>.
              </>
            ) : (
              <>
                AI users sit <em className={ahead ? 'pos' : 'neg'}>{pct(gap)}</em>{' '}
                {ahead ? 'ahead' : 'behind'}.
              </>
            )}
          </h2>

          <p className="ew-lead-body">
            AI users start their careers earning <b>13.8% less</b> than non-AI users, but their pay
            grows faster with each year of experience: <b>3.3%</b> a year versus <b>2.0%</b>. They
            catch up at <b>11.4 years</b> and pull ahead from there, so AI pays off most for senior
            developers.
          </p>

          {/* live readout: each line + AI users' lead at the current tenure */}
          <div className="ew-plate-readout">
            <div className="cell">
              <div className="k ai">AI users</div>
              <div className="v">{pct(aiY)}</div>
            </div>
            <div className="cell">
              <div className="k non">Non-AI</div>
              <div className="v">{pct(nonY)}</div>
            </div>
            <div className="cell">
              <div className="k">AI vs. non-AI</div>
              <div className={`v ${ahead ? 'pos' : even ? '' : 'neg'}`}>
                {even ? '±0.0%' : pct(gap)}
              </div>
            </div>
          </div>

          <div className="ew-lead-slider">
            <div className="ew-lead-sliderhead">
              <span className="ew-lead-sliderlbl">Years of experience</span>
              <span className="ew-lead-val">
                {fmtYr(exp)}
                <span>yr</span>
              </span>
            </div>
            <input
              className={`ew-lead-range${ahead || even ? '' : ' is-neg'}`}
              type="range"
              min={EXP_MIN}
              max={EXP_MAX}
              step={1}
              value={exp}
              onChange={(e) => setExp(Number(e.target.value))}
              onPointerDown={() => {
                beforeTouchRef.current = exp;
              }}
              // the touch turned out to be a page scroll, so undo what it set
              onPointerCancel={() => setExp(beforeTouchRef.current)}
              aria-label="Years of professional experience"
              aria-valuetext={
                even
                  ? `${fmtYr(exp)} years — AI and non-AI users draw even`
                  : `${fmtYr(exp)} years — AI users ${pct(gap)} ${ahead ? 'ahead of' : 'behind'} non-AI users`
              }
              style={{ '--be': `${BE_FRAC}%` } as CSSProperties}
            />
            <div className="ew-lead-ticks">
              {X_TICKS.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          </div>
        </div>

        {/* ---- right: live chart ---- */}
        <div className="ew-lead-chartwrap">
          <div className="ew-chart ew-lead-chart ew-plate-chart">
            <LeadChart sheet={WIDE} exp={exp} onPick={setExp} />
            <LeadChart sheet={NARROW} exp={exp} onPick={setExp} />
          </div>
          <p className="ew-lead-eq">
            <span>Log pay: AI = −0.148 + 0.033·Exp</span> · <span>Non-AI = 0.020·Exp</span> ·{' '}
            <span>Gap = β₁ + β₃·Exp</span>
          </p>
          {/* quick-jump presets, centered under the chart */}
          <div className="ew-lead-jump">
            <span className="ew-lead-jumplbl">Jump</span>
            <div className="ew-lead-jumprow">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className={`ew-lead-chip${exp === p.yr ? ' is-active' : ''}`}
                  aria-pressed={exp === p.yr}
                  onClick={() => setExp(p.yr)}
                >
                  {p.hideYr ? p.label : `${p.label} · ${p.yr}yr`}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
