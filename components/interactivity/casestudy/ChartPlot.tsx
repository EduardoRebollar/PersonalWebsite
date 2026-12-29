import { FIRST_YEAR, LAST_YEAR } from '@/content/data/interactivity/dtp3Coverage';
import { PLOT, linePath, spread, tickYears, valueIn, xOf, yOf, type CountryLine } from './chartMath';
import type { Version } from './seating';

const PERCENTS = [0, 25, 50, 75, 100];
/** The least space between two country names. */
const LABEL_GAP = 22;
/** What's left of a line while another has the focus. */
export const FADED = 0.16;

type ChartPlotProps = {
  version: Version;
  lines: readonly CountryLine[];
  /** The first year showing. */
  from?: number;
  focused?: string | null;
  /** Hears a click on a line. Only the interactive version has it. */
  onPick?: (country: string) => void;
};

/**
 * The study's line chart. Both versions draw the same figure on the same axes,
 * so a line runs straight through the wall between them. The static one names
 * its lines at the left end, the interactive one at the right.
 */
export function ChartPlot({ version, lines, from = FIRST_YEAR, focused = null, onPick }: ChartPlotProps) {
  const isStatic = version === 'static';
  const clip = `bp-plot-${version}`;
  const strength = (country: string) => (focused && focused !== country ? FADED : 1);

  // Names stand outside the plot, joined to their lines by a short stroke.
  const edge = isStatic ? PLOT.left : PLOT.right;
  const out = isStatic ? -1 : 1;
  const labelYear = isStatic ? FIRST_YEAR : LAST_YEAR;
  const names = spread(
    lines.map((line) => ({ line, y: yOf(valueIn(line, labelYear)) })),
    LABEL_GAP,
    PLOT.top,
    PLOT.bottom,
  );

  return (
    <svg viewBox={`0 0 ${PLOT.width} ${PLOT.height}`} aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <rect x={PLOT.left - 3} width={PLOT.right - PLOT.left + 6} height={PLOT.height} />
        </clipPath>
      </defs>
      {PERCENTS.map((v) => (
        <g key={v}>
          <path className="bp-grid" d={`M${PLOT.left} ${yOf(v)}H${PLOT.right}`} />
          <text x={isStatic ? 24 : PLOT.width - 24} y={yOf(v) + 6} textAnchor={isStatic ? 'start' : 'end'}>
            {v === 100 ? '100%' : v}
          </text>
        </g>
      ))}
      {tickYears(from).map((year) => (
        <text key={year} data-tick={year} x={xOf(year, from).toFixed(1)} y={PLOT.height - 20} textAnchor="middle">
          {year}
        </text>
      ))}
      <g clipPath={`url(#${clip})`}>
        {lines.map((line) => (
          <path
            key={line.country}
            className="bp-line"
            data-line={line.country}
            d={linePath(line, from)}
            stroke={line.color}
            opacity={strength(line.country)}
          />
        ))}
        {onPick &&
          lines.map((line) => (
            <path
              key={line.country}
              className="bp-line-hit"
              data-line={line.country}
              d={linePath(line, from)}
              onClick={() => onPick(line.country)}
            />
          ))}
      </g>
      {names.map(({ line, y, labelY }) => (
        <g key={line.country} className="bp-line-name" opacity={strength(line.country)}>
          <path d={`M${edge + out * 5} ${y.toFixed(1)}L${edge + out * 16} ${labelY.toFixed(1)}`} stroke={line.color} />
          <text x={edge + out * 21} y={(labelY + 6).toFixed(1)} textAnchor={isStatic ? 'end' : 'start'}>
            {line.country}
          </text>
        </g>
      ))}
    </svg>
  );
}
