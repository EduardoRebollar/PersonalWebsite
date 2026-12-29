import type { CSSProperties } from 'react';
import { dtp3Coverage } from '@/content/data/interactivity/dtp3Coverage';
import { barChart, scatterPlot } from '@/content/data/interactivity/studyCharts';
import { seriesPath } from './chartMath';
import { Loop } from './Loop';

/* =============================================================================
   Behind the title only: a drafting pen sketches the study's own charts, one
   after another, each stroke a path from the data. Decoration, so it carries no
   labels. Drawn twice, for the wide title wall and for a phone's, and scaled
   along with it. casestudy.css shows the one that fits.
   ========================================================================== */

type Sheet = {
  /** The title wall. */
  wall: { width: number; height: number };
  /** The plot inside it. */
  plot: { x: number; y: number; width: number; height: number };
  /** How far the axes run past the plot. */
  overrun: number;
  /** Half the length of a mark on the axis. */
  tick: number;
  /** Radius of a dot in the scatter plot. */
  dot: number;
};

const WIDE: Sheet = {
  wall: { width: 1280, height: 376 },
  plot: { x: 80, y: 40, width: 1120, height: 224 },
  overrun: 32,
  tick: 7,
  dot: 9,
};
/** The title wall of a phone 390px wide. */
const PHONE: Sheet = {
  wall: { width: 346, height: 216 },
  plot: { x: 27, y: 28, width: 292, height: 162 },
  overrun: 9,
  tick: 4,
  dot: 5,
};

/** The two countries question 6 asked about. */
const LINES = ['Ethiopia', 'Central African Rep.'];

/** Each chart has this long before the next one starts. casestudy.css has the cycle, four times this. */
const TURN_S = 11;
/** The strokes start this far apart, or closer when there are many, to start within three seconds. */
const GAP_S = 0.5;
const STARTED_WITHIN_S = 3;

/** Every chart's strokes, axes first. */
function draft({ plot: { width, height }, overrun, tick, dot }: Sheet): string[][] {
  const yOf = (percent: number): number => height * (1 - percent / 100);

  const axes = [
    `M${-overrun} ${height}H${width + overrun}`,
    `M0 ${-overrun}V${height + overrun}`,
    ...[0, 1, 2, 3].map((i) => `M${-tick} ${(i * height) / 4}H${tick}`),
  ].join('');

  const bars = (values: readonly { coverage: number }[]): string[] => {
    const slot = width / values.length;
    return values.map(({ coverage }, i) => {
      const left = (i + 0.2) * slot;
      const right = (i + 0.8) * slot;
      return `M${left.toFixed(1)} ${height}V${yOf(coverage).toFixed(1)}H${right.toFixed(1)}V${height}`;
    });
  };

  const lines = LINES.map((name) => {
    const series = dtp3Coverage.find(({ country }) => country === name);
    if (!series) throw new Error(`No coverage for ${name}`);
    const step = width / (series.values.length - 1);
    return seriesPath(series.values, (i) => i * step, yOf);
  });

  // The diagonal is where nothing changed between 2000 and 2024.
  const dots = [
    `M0 ${height}L${width} 0`,
    ...scatterPlot.map(({ in2000, in2024 }) => {
      const left = (in2000 / 100) * width - dot;
      return `M${left.toFixed(1)} ${yOf(in2024).toFixed(1)}a${dot} ${dot} 0 1 1 ${dot * 2} 0a${dot} ${dot} 0 1 1 ${-dot * 2} 0`;
    }),
  ];

  // In the order they're drawn. The first is the one that stays, finished, when nothing may move.
  const charts = [bars([...barChart].sort((a, b) => b.coverage - a.coverage)), lines, dots, bars(barChart)];
  return charts.map((marks) => [axes, ...marks]);
}

const sheets = [WIDE, PHONE].map((sheet) => ({ ...sheet, charts: draft(sheet) }));

export function TitleSketch() {
  return (
    <Loop className="bp-sketch">
      {sheets.map(({ wall, plot, charts }) => (
        <svg key={wall.width} viewBox={`0 0 ${wall.width} ${wall.height}`}>
          {charts.map((strokes, turn) => {
            const gap = Math.min(GAP_S, STARTED_WITHIN_S / strokes.length);
            const start = turn * TURN_S;
            return (
              <g
                key={turn}
                transform={`translate(${plot.x} ${plot.y})`}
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
      ))}
    </Loop>
  );
}
