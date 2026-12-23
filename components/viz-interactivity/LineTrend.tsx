'use client';

import { ResponsiveLine } from "@nivo/line";
import { chartNeutrals, colorFor, fontStack, nivoTheme } from "./shared";

export type LineSeries = {
  id: string;
  data: { x: number; y: number }[];
};

type Props = {
  series: LineSeries[];
  xMin: number;
  xMax: number;
  xTicks: number[];
  interactive: boolean;
  reducedMotion: boolean;
};

/**
 * The coverage line chart. Static mode is a picture: no crosshair, no tooltip.
 * Interactive mode adds the study's hover read-out (a crosshair and every
 * visible country's value for that year, highest first).
 */
export function LineTrend({ series, xMin, xMax, xTicks, interactive, reducedMotion }: Props) {
  return (
    <div style={{ height: 340 }}>
      <ResponsiveLine
        data={series}
        margin={{ top: 10, right: 16, bottom: 32, left: 44 }}
        xScale={{ type: 'linear', min: xMin, max: xMax }}
        yScale={{ type: 'linear', min: 0, max: 100 }}
        axisLeft={{
          tickSize: 0,
          tickPadding: 8,
          tickValues: [0, 25, 50, 75, 100],
          format: (v) => `${v}%`,
        }}
        axisBottom={{
          tickSize: 0,
          tickPadding: 8,
          tickValues: xTicks,
          format: (v) => `${v}`,
        }}
        axisRight={null}
        axisTop={null}
        gridYValues={[0, 25, 50, 75, 100]}
        colors={(serie) => colorFor(String(serie.id))}
        lineWidth={2}
        enablePoints={false}
        enableGridX={false}
        isInteractive={interactive}
        enableSlices={interactive ? 'x' : false}
        enableCrosshair={interactive}
        theme={nivoTheme}
        animate={!reducedMotion}
        motionConfig="gentle"
        sliceTooltip={({ slice }) => (
          <div
            style={{
              background: '#FFFFFF',
              border: `1px solid ${chartNeutrals.rule}`,
              borderRadius: 8,
              padding: '8px 10px',
              fontSize: 12,
              color: chartNeutrals.text,
              fontFamily: fontStack,
              boxShadow: '0 4px 14px rgba(15,27,45,0.10)',
              minWidth: 170,
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: 4 }}>
              {slice.points[0]?.data.xFormatted}
            </div>
            {[...slice.points]
              .sort((a, b) => Number(b.data.y) - Number(a.data.y))
              .map((p) => (
                <div
                  key={p.id}
                  style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <LineSwatch color={p.serieColor} />
                    {p.serieId}
                  </span>
                  <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{p.data.yFormatted}%</strong>
                </div>
              ))}
          </div>
        )}
      />
    </div>
  );
}

/** A short line segment in the series color: the key's mark for a line chart. */
export function LineSwatch({ color }: { color: string }) {
  return (
    <span
      aria-hidden
      style={{
        display: 'inline-block',
        width: 14,
        height: 3,
        borderRadius: 2,
        background: color,
        flexShrink: 0,
      }}
    />
  );
}
