'use client';

import { useMemo, useState, type CSSProperties } from "react";
import {
  dtp3Coverage,
  FIRST_YEAR,
  LAST_YEAR,
} from "@/content/data/interactivity/dtp3Coverage";
import { useSceneStore } from "@/stores/useSceneStore";
import { LineSwatch, LineTrend, type LineSeries } from "./LineTrend";
import { ModeToggle, type DashboardMode } from "./ModeToggle";
import { chartNeutrals, colorFor, fontStack } from "./shared";

const ALL_COUNTRIES = dtp3Coverage.map((s) => s.country);

type YearRange = 'all' | 'since2000';

const yearsFrom = (start: number, step: number): number[] => {
  const ticks: number[] = [];
  for (let y = start; y <= LAST_YEAR; y += step) ticks.push(y);
  return ticks;
};

const YEAR_RANGES: Record<YearRange, { from: number; ticks: number[] }> = {
  all: { from: FIRST_YEAR, ticks: yearsFrom(FIRST_YEAR, 5) },
  since2000: { from: 2000, ticks: yearsFrom(2000, 4) },
};

/**
 * The senior comps' line chart, rebuilt with the same countries and data, with
 * a static <-> interactive switch so visitors can try one of the study's
 * questions both ways. Static is the picture every participant saw first or
 * second; interactive adds the study's controls under the chart (country
 * checkboxes, a 2000+ year range, Reset view) and a hover read-out.
 */
export function InteractivityViz() {
  const [mode, setMode] = useState<DashboardMode>('static');
  const [visible, setVisible] = useState<ReadonlySet<string>>(() => new Set(ALL_COUNTRIES));
  const [range, setRange] = useState<YearRange>('all');

  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const interactive = mode === 'interactive';

  // Static mode ignores the controls' state, so switching back to interactive
  // picks up where the visitor left off.
  const shownRange = YEAR_RANGES[interactive ? range : 'all'];
  const series = useMemo<LineSeries[]>(
    () =>
      dtp3Coverage
        .filter((s) => !interactive || visible.has(s.country))
        .map((s) => ({
          id: s.country,
          data: s.values
            .map((y, i) => ({ x: FIRST_YEAR + i, y }))
            .filter((d) => d.x >= shownRange.from),
        })),
    [interactive, visible, shownRange.from],
  );

  const toggleCountry = (country: string) => {
    setVisible((prev) => {
      const next = new Set(prev);
      if (!next.has(country)) next.add(country);
      else if (next.size > 1) next.delete(country);
      return next;
    });
  };

  const showAll = () => setVisible(new Set(ALL_COUNTRIES));
  const resetView = () => {
    showAll();
    setRange('all');
  };

  return (
    <figure
      style={{
        // A light card on a dark site: native checkboxes must render light too.
        colorScheme: 'light',
        margin: '2.5rem 0',
        padding: '20px 20px 16px',
        background: chartNeutrals.canvas,
        border: `1px solid ${chartNeutrals.rule}`,
        borderRadius: 12,
        color: chartNeutrals.text,
        fontFamily: fontStack,
      }}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 14,
        }}
      >
        <div>
          <div style={{ fontSize: 14, fontWeight: 700 }}>
            DTP3 coverage, {shownRange.from}–{LAST_YEAR}
          </div>
          <div style={{ fontSize: 11, color: chartNeutrals.subtext, marginTop: 2 }}>
            Share of one-year-olds given the third dose of the diphtheria, tetanus and
            pertussis vaccine
          </div>
        </div>
        <ModeToggle mode={mode} onChange={setMode} />
      </header>

      <TaskPrompt />

      <LineTrend
        series={series}
        xMin={shownRange.from}
        xMax={LAST_YEAR}
        xTicks={shownRange.ticks}
        interactive={interactive}
        reducedMotion={reducedMotion}
      />

      {interactive ? (
        <Controls
          visible={visible}
          range={range}
          onToggle={toggleCountry}
          onShowAll={showAll}
          onRange={setRange}
          onReset={resetView}
        />
      ) : (
        <StaticKey />
      )}

      <DataTable />

      <figcaption
        style={{ marginTop: 12, fontSize: 11, color: chartNeutrals.subtext, lineHeight: 1.5 }}
      >
        Source: WHO/UNICEF estimates of national immunization coverage (WUENIC, 2025
        release), via Our World in Data. Same eight countries and years as the study&apos;s
        line chart, redrawn for this page.
      </figcaption>
    </figure>
  );
}

function TaskPrompt() {
  return (
    <div
      style={{
        background: '#FFFFFF',
        border: `1px solid ${chartNeutrals.rule}`,
        borderRadius: 8,
        padding: '10px 12px',
        marginBottom: 12,
        fontSize: 13,
        lineHeight: 1.5,
      }}
    >
      <div
        style={{
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: chartNeutrals.subtext,
          marginBottom: 4,
        }}
      >
        A question from the study
      </div>
      <p style={{ margin: 0 }}>
        The Central African Republic&apos;s coverage became lower than Ethiopia&apos;s at some
        point after 2000. Roughly when did that first happen?
      </p>
      <details style={{ marginTop: 6 }}>
        <summary style={summaryStyle}>Show the answer</summary>
        <p style={{ margin: '4px 0 0' }}>
          <strong>2004–2008.</strong> It first dips below in 2007: 48% against
          Ethiopia&apos;s 50%.
        </p>
      </details>
    </div>
  );
}

function StaticKey() {
  return (
    <ul
      aria-label="Key"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '6px 14px',
        margin: '10px 0 0',
        padding: 0,
        listStyle: 'none',
        fontSize: 11,
        color: chartNeutrals.text,
      }}
    >
      {ALL_COUNTRIES.map((country) => (
        <li key={country} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <LineSwatch color={colorFor(country)} />
          {country}
        </li>
      ))}
    </ul>
  );
}

function Controls({
  visible,
  range,
  onToggle,
  onShowAll,
  onRange,
  onReset,
}: {
  visible: ReadonlySet<string>;
  range: YearRange;
  onToggle: (country: string) => void;
  onShowAll: () => void;
  onRange: (next: YearRange) => void;
  onReset: () => void;
}) {
  return (
    <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <fieldset style={{ ...groupStyle, flex: '1 1 320px' }}>
          <legend style={legendStyle}>Countries</legend>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 8px' }}>
            {ALL_COUNTRIES.map((country) => {
              const on = visible.has(country);
              return (
                <label
                  key={country}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '3px 9px 3px 6px',
                    borderRadius: 999,
                    border: `1px solid ${chartNeutrals.rule}`,
                    background: on ? '#FFFFFF' : 'transparent',
                    color: on ? chartNeutrals.text : chartNeutrals.subtext,
                    cursor: 'pointer',
                    fontSize: 11,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => onToggle(country)}
                    style={{ margin: 0, accentColor: chartNeutrals.text }}
                  />
                  <LineSwatch color={colorFor(country)} />
                  {country}
                </label>
              );
            })}
            <button type="button" onClick={onShowAll} style={linkButtonStyle}>
              Show all
            </button>
          </div>
        </fieldset>

        <fieldset style={groupStyle}>
          <legend style={legendStyle}>Years</legend>
          <div style={{ display: 'flex', gap: 4 }}>
            <RangeButton label={`${FIRST_YEAR}–${LAST_YEAR}`} on={range === 'all'} onClick={() => onRange('all')} />
            <RangeButton label={`2000–${LAST_YEAR}`} on={range === 'since2000'} onClick={() => onRange('since2000')} />
          </div>
        </fieldset>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          fontSize: 11,
          color: chartNeutrals.subtext,
        }}
      >
        <span>Hover the chart to read every country&apos;s value for a year.</span>
        <button
          type="button"
          onClick={onReset}
          style={{
            ...linkButtonStyle,
            textDecoration: 'none',
            border: `1px solid ${chartNeutrals.rule}`,
            borderRadius: 6,
            background: '#FFFFFF',
            color: chartNeutrals.text,
          }}
        >
          Reset view
        </button>
      </div>
    </div>
  );
}

function RangeButton({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      style={{
        appearance: 'none',
        border: `1px solid ${on ? chartNeutrals.text : chartNeutrals.rule}`,
        background: on ? chartNeutrals.text : '#FFFFFF',
        color: on ? '#FFFFFF' : chartNeutrals.subtext,
        borderRadius: 6,
        padding: '4px 10px',
        fontFamily: 'inherit',
        fontSize: 11,
        fontVariantNumeric: 'tabular-nums',
        cursor: 'pointer',
      }}
    >
      {label}
    </button>
  );
}

/** Every value behind the chart, for readers who can't use the lines. */
function DataTable() {
  const cell: CSSProperties = { padding: '3px 8px', textAlign: 'right', whiteSpace: 'nowrap' };
  return (
    <details style={{ marginTop: 12, fontSize: 11 }}>
      <summary style={summaryStyle}>View the data as a table</summary>
      <div
        style={{
          marginTop: 6,
          maxHeight: 280,
          overflow: 'auto',
          background: '#FFFFFF',
          border: `1px solid ${chartNeutrals.rule}`,
          borderRadius: 8,
        }}
      >
        <table style={{ borderCollapse: 'collapse', width: '100%', fontVariantNumeric: 'tabular-nums' }}>
          <caption style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
            DTP3 coverage (%) by year, {FIRST_YEAR}–{LAST_YEAR}
          </caption>
          <thead>
            <tr style={{ position: 'sticky', top: 0, background: '#FFFFFF' }}>
              <th scope="col" style={{ ...cell, textAlign: 'left' }}>Year</th>
              {ALL_COUNTRIES.map((c) => (
                <th key={c} scope="col" style={cell}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dtp3Coverage[0]?.values.map((_, i) => (
              <tr key={FIRST_YEAR + i} style={{ borderTop: `1px solid ${chartNeutrals.grid}` }}>
                <th scope="row" style={{ ...cell, textAlign: 'left', fontWeight: 600 }}>
                  {FIRST_YEAR + i}
                </th>
                {dtp3Coverage.map((s) => (
                  <td key={s.country} style={cell}>{s.values[i]}%</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

const summaryStyle: CSSProperties = {
  cursor: 'pointer',
  fontSize: 12,
  fontWeight: 600,
  color: chartNeutrals.text,
  width: 'fit-content',
};

const groupStyle: CSSProperties = {
  margin: 0,
  padding: '4px 10px 8px',
  border: `1px solid ${chartNeutrals.rule}`,
  borderRadius: 8,
  minWidth: 0,
};

const legendStyle: CSSProperties = {
  padding: '0 4px',
  fontSize: 10,
  fontWeight: 700,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: chartNeutrals.subtext,
};

const linkButtonStyle: CSSProperties = {
  appearance: 'none',
  border: 0,
  background: 'transparent',
  padding: '3px 9px',
  color: chartNeutrals.subtext,
  textDecoration: 'underline',
  cursor: 'pointer',
  fontFamily: 'inherit',
  fontSize: 11,
};
