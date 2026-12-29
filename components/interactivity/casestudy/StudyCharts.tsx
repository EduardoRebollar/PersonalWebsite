import type { CSSProperties } from 'react';
import { africaMap } from '@/content/data/interactivity/africaMap';
import { controlUse } from '@/content/data/interactivity/caseStudy';
import {
  bandOf,
  barChart,
  colorBands,
  heatmap,
  heatmapYears,
  scatterPlot,
} from '@/content/data/interactivity/studyCharts';
import { ScatterNames } from './ScatterNames';
import { DOT, PLOT, dots, xOf, yOf } from './scatterMath';

/* =============================================================================
   The study's other four charts, redrawn. The server draws them once, so their
   data and the map's shapes stay out of the client bundle. SortedChart and
   PickedChart, around them, set one attribute, and CSS does the rest.
   ========================================================================== */

const colorOf = (band: number) => colorBands[band]?.color;

/** Each row's place as the study listed it, and once sorted from the lowest `by` up. */
function placesOf<T>(rows: readonly T[], by: (row: T) => number): CSSProperties[] {
  const ranked = [...rows].sort((a, b) => by(a) - by(b));
  return rows.map((row, i) => ({ '--listed': i, '--ranked': ranked.indexOf(row) }) as CSSProperties);
}

const barPlaces = placesOf(barChart, ({ coverage }) => -coverage);
const heatmapPlaces = placesOf(heatmap, ({ values }) => Math.min(...values));

export function BarChart() {
  return (
    <div className="bp-bars" role="img" aria-label={controlUse.bars.label}>
      {barChart.map(({ country, coverage }, i) => (
        <div key={country} style={barPlaces[i]}>
          <span>{country}</span>
          <i style={{ '--percent': coverage } as CSSProperties} />
        </div>
      ))}
    </div>
  );
}

export function Heatmap() {
  return (
    <div className="bp-heatmap" role="img" aria-label={controlUse.heatmap.label}>
      <p>
        {heatmapYears.map((year) => (
          <b key={year}>{year}</b>
        ))}
      </p>
      {heatmap.map(({ country, values }, i) => (
        <div key={country} style={heatmapPlaces[i]}>
          <span>{country}</span>
          {values.map((value, year) => {
            const band = bandOf(value);
            return <i key={heatmapYears[year]} data-band={band} style={{ background: colorOf(band) }} />;
          })}
        </div>
      ))}
    </div>
  );
}

const TICKS = [0, 50, 100] as const;
const [WEST, EAST, SOUTH, NORTH] = [xOf(0), xOf(100), yOf(0), yOf(100)];
const GRID = TICKS.map((v) => `M${WEST} ${yOf(v)}H${EAST}M${xOf(v)} ${SOUTH}V${NORTH}`).join('');

export function ScatterPlot() {
  const { label, across, up } = controlUse.scatter;
  return (
    <svg className="bp-scatter" viewBox={`0 0 ${PLOT.width} ${PLOT.height}`} role="img" aria-label={label}>
      <path className="bp-grid" d={GRID} />
      {/* No change from 2000 to 2024. */}
      <path className="bp-diagonal" d={`M${WEST} ${SOUTH}L${EAST} ${NORTH}`} />
      {TICKS.map((v) => (
        <g key={v}>
          <text x={WEST - 8} y={yOf(v) + 5} textAnchor="end">
            {v}
          </text>
          <text x={xOf(v)} y={SOUTH + 22} textAnchor="middle">
            {v}
          </text>
        </g>
      ))}
      <text x={xOf(50)} y={SOUTH + 50} textAnchor="middle">
        {across}
      </text>
      <text transform={`translate(13 ${yOf(50)}) rotate(-90)`} textAnchor="middle">
        {up}
      </text>
      {dots.map(({ country, x, y, band }) => (
        <circle
          key={country}
          data-band={band}
          cx={x.toFixed(1)}
          cy={y.toFixed(1)}
          r={DOT}
          fill={colorOf(band)}
        />
      ))}
      <ScatterNames />
    </svg>
  );
}

/** The countries the question asked about have a color. The rest are only outlined. */
export function AfricaMap() {
  return (
    <svg className="bp-map" viewBox="0 0 300 330" role="img" aria-label={controlUse.map.label}>
      {africaMap.map(({ country, coverage, path }) => {
        if (coverage === null) return <path key={country} className="bp-land" d={path} />;
        const band = bandOf(coverage);
        return <path key={country} data-band={band} d={path} fill={colorOf(band)} />;
      })}
    </svg>
  );
}

/** What each picture shows, for the lines that say it in words. */
export const scatterCountries = scatterPlot.map(({ country, in2024 }) => ({
  country,
  coverage: in2024,
  band: bandOf(in2024),
}));
export const mapCountries = africaMap.flatMap(({ country, coverage }) =>
  coverage === null ? [] : [{ country, coverage, band: bandOf(coverage) }],
);
