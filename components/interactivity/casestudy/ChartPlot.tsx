import { FIRST_YEAR, LAST_YEAR } from '@/content/data/interactivity/dtp3Coverage';
import {
  SHEETS,
  SHEET_NAMES,
  linePath,
  spread,
  tickYears,
  valueIn,
  xOf,
  yOf,
  type CountryLine,
  type SheetName,
} from './chartMath';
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

/** The chart on one of its sheets. */
function PlotOnSheet({ name, version, lines, from = FIRST_YEAR, focused = null, onPick }: ChartPlotProps & { name: SheetName }) {
  const sheet = SHEETS[name];
  const isStatic = version === 'static';
  const clip = `bp-plot-${version}-${name}`;
  const strength = (country: string) => (focused && focused !== country ? FADED : 1);

  // Names stand outside the plot, joined to their lines by a short stroke.
  const edge = isStatic ? sheet.left : sheet.right;
  const out = isStatic ? -1 : 1;
  const labelYear = isStatic ? FIRST_YEAR : LAST_YEAR;
  const names = sheet.hasNames
    ? spread(
        lines.map((line) => ({ line, y: yOf(valueIn(line, labelYear), sheet) })),
        LABEL_GAP,
        sheet.top,
        sheet.bottom,
      )
    : [];

  return (
    <svg className={`bp-chart--${name}`} viewBox={`0 0 ${sheet.width} ${sheet.height}`} data-sheet={name} aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <rect x={sheet.left - 3} width={sheet.right - sheet.left + 6} height={sheet.height} />
        </clipPath>
      </defs>
      {PERCENTS.map((v) => (
        <g key={v}>
          <path className="bp-grid" d={`M${sheet.left} ${yOf(v, sheet)}H${sheet.right}`} />
          <text
            x={isStatic ? sheet.labelsIn : sheet.width - sheet.labelsIn}
            y={yOf(v, sheet) + 6}
            textAnchor={isStatic ? 'start' : 'end'}
          >
            {v === 100 ? '100%' : v}
          </text>
        </g>
      ))}
      {tickYears(from, sheet).map((year) => (
        <text
          key={year}
          data-tick={year}
          x={xOf(year, from, sheet).toFixed(1)}
          y={sheet.height - sheet.labelsUp}
          textAnchor="middle"
        >
          {year}
        </text>
      ))}
      <g clipPath={`url(#${clip})`}>
        {lines.map((line) => (
          <path
            key={line.country}
            className="bp-line"
            data-line={line.country}
            d={linePath(line, from, sheet)}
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
              d={linePath(line, from, sheet)}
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

/**
 * The study's line chart. Both versions draw the same figure on the same axes,
 * so a line runs straight through the wall between them. The static one names
 * its lines at the left end, the interactive one at the right.
 */
export function ChartPlot(props: ChartPlotProps) {
  return SHEET_NAMES.map((name) => <PlotOnSheet key={name} name={name} {...props} />);
}
