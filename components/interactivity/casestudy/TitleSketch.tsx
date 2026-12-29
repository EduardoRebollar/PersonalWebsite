import type { CSSProperties } from 'react';
import { dtp3Coverage } from '@/content/data/interactivity/dtp3Coverage';
import { barChart, scatterPlot } from '@/content/data/interactivity/studyCharts';
import { seriesPath } from './chartMath';
import { Loop } from './Loop';

/* =============================================================================
   Behind the title only: a drafting pen sketches the study's own charts, one
   after another, each stroke a path from the data. Decoration, so it carries no
   labels. Drawn for a title wall of 1280 by 376 and scaled along with it.
   ========================================================================== */

/** The title wall, and the plot inside it. */
const WALL = { width: 1280, height: 376 } as const;
const PLOT = { x: 80, y: 40, width: 1120, height: 224 } as const;
/** How far the axes run past the plot. */
const OVERRUN = 32;
/** The two countries question 6 asked about. */
const LINES = ['Ethiopia', 'Central African Rep.'];
const DOT = 9;

/** Each chart has this long before the next one starts. casestudy.css has the cycle, four times this. */
const TURN_S = 11;
/** The strokes start this far apart, or closer when there are many, to start within three seconds. */
const GAP_S = 0.5;
const STARTED_WITHIN_S = 3;

const yOf = (percent: number): number => PLOT.height * (1 - percent / 100);

const axes = [
  `M${-OVERRUN} ${PLOT.height}H${PLOT.width + OVERRUN}`,
  `M0 ${-OVERRUN}V${PLOT.height + OVERRUN}`,
  ...[0, 1, 2, 3].map((i) => `M-7 ${(i * PLOT.height) / 4}H7`),
].join('');

function bars(values: readonly { coverage: number }[]): string[] {
  const slot = PLOT.width / values.length;
  return values.map(({ coverage }, i) => {
    const left = (i + 0.2) * slot;
    const right = (i + 0.8) * slot;
    return `M${left.toFixed(1)} ${PLOT.height}V${yOf(coverage).toFixed(1)}H${right.toFixed(1)}V${PLOT.height}`;
  });
}

const lines = LINES.map((name) => {
  const series = dtp3Coverage.find(({ country }) => country === name);
  if (!series) throw new Error(`No coverage for ${name}`);
  const step = PLOT.width / (series.values.length - 1);
  return seriesPath(series.values, (i) => i * step, yOf);
});

/** The diagonal is where nothing changed between 2000 and 2024. */
const dots = [
  `M0 ${PLOT.height}L${PLOT.width} 0`,
  ...scatterPlot.map(({ in2000, in2024 }) => {
    const left = (in2000 / 100) * PLOT.width - DOT;
    return `M${left.toFixed(1)} ${yOf(in2024).toFixed(1)}a${DOT} ${DOT} 0 1 1 ${DOT * 2} 0a${DOT} ${DOT} 0 1 1 ${-DOT * 2} 0`;
  }),
];

/** In the order they're drawn. The first is the one that stays, finished, when nothing may move. */
const charts = [bars([...barChart].sort((a, b) => b.coverage - a.coverage)), lines, dots, bars(barChart)];

export function TitleSketch() {
  return (
    <Loop className="bp-sketch">
      <svg viewBox={`0 0 ${WALL.width} ${WALL.height}`}>
        {charts.map((marks, turn) => {
          const strokes = [axes, ...marks];
          const gap = Math.min(GAP_S, STARTED_WITHIN_S / strokes.length);
          const start = turn * TURN_S;
          return (
            <g
              key={turn}
              transform={`translate(${PLOT.x} ${PLOT.y})`}
              style={{ '--start': `${start}s` } as CSSProperties}
            >
              {strokes.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  pathLength="1"
                  style={{ '--start': `${(start + i * gap).toFixed(2)}s` } as CSSProperties}
                />
              ))}
            </g>
          );
        })}
      </svg>
    </Loop>
  );
}
