'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { askedAbout, lineChart } from '@/content/data/interactivity/caseStudy';
import { FIRST_YEAR } from '@/content/data/interactivity/dtp3Coverage';
import { ByPointer } from './ByPointer';
import { ChartPlot } from './ChartPlot';
import { ChartQuestion } from './ChartQuestion';
import { ChartReadout } from './ChartReadout';
import { countryLines } from './chartMath';
import { SHARE, playOnce } from './scrollTrigger';
import { useIsoLayoutEffect } from './useIsoLayoutEffect';
import { Wall } from './Wall';
import { ZoomEngine } from './zoomEngine';

/** Where the chart's wall stands when the page opens, in percent from the left. */
const WALL_AT = 36;
/** The latest year the chart can start from. */
const LAST_START = 2010;

const countries = countryLines.map(({ country }) => country);

/** A country's dot, in the color of its line. */
function Dot({ country }: { country: string }) {
  return <i style={{ background: countryLines.find((line) => line.country === country)?.color }} />;
}

/**
 * The line chart with the wall through it, the controls of the interactive
 * version, and the question. The server draws what never changes: the static
 * version (`staticPlot`) and the table of every value.
 */
export function ChartExplorer({ staticPlot, table }: { staticPlot: ReactNode; table: ReactNode }) {
  const { filtering, zooming, focusing, tooltips, sorting } = lineChart;
  const figure = useRef<HTMLDivElement>(null);
  const [engine] = useState(() => new ZoomEngine());
  const [showing, setShowing] = useState<readonly string[]>(askedAbout);
  const [from, setFrom] = useState(FIRST_YEAR);
  const [focused, setFocused] = useState<string | null>(null);

  const lines = countryLines.filter(({ country }) => showing.includes(country));
  const showsAll = showing.length === countries.length;
  const showsAskedAbout = showing.length === askedAbout.length && askedAbout.every((c) => showing.includes(c));

  // The tooltip drops in once. `on` goes straight to the element, whose className never changes.
  useEffect(() => {
    const el = figure.current;
    if (!el) return;
    return playOnce(el, SHARE.tooltip, () => el.classList.add('on'));
  }, []);

  useIsoLayoutEffect(() => engine.zoomTo(from), [engine, from]);
  useIsoLayoutEffect(() => engine.linesChanged(), [engine, showing]);

  const toggleCountry = (country: string) => {
    setShowing((now) =>
      now.includes(country)
        ? now.filter((c) => c !== country)
        : countries.filter((c) => c === country || now.includes(c)),
    );
    setFocused((now) => (now === country ? null : now));
  };

  const toggleAll = () => {
    setShowing(showsAll ? askedAbout : countries);
    setFocused(null);
  };

  const pickLine = useCallback((country: string) => setFocused((now) => (now === country ? null : country)), []);

  /** Goes through the lines one by one, then back to none. */
  const focusNext = () => setFocused(showing[focused ? showing.indexOf(focused) + 1 : 0] ?? null);

  const years = zooming.years(from);
  const slid = { '--at': `${((from - FIRST_YEAR) / (LAST_START - FIRST_YEAR)) * 100}%` } as CSSProperties;

  return (
    <>
      <div ref={figure} className="bp-figure">
        <Wall
          at={WALL_AT}
          label={lineChart.wallLabel}
          stay
          onMove={engine.wallAt}
          className="bp-wall--chart"
          static={
            <>
              {staticPlot}
              <b className="bp-side">{lineChart.static}</b>
            </>
          }
          interactive={
            <ChartReadout engine={engine} lines={lines} from={from} focused={focused} labelledBy="bp-tooltips">
              <ChartPlot version="interactive" lines={lines} from={from} focused={focused} onPick={pickLine} />
              <b className="bp-side">{lineChart.interactive}</b>
            </ChartReadout>
          }
        />
      </div>
      {table}
      <div className="bp-panel">
        <div className="bp-panel-all">
          <h3>{filtering.heading}</h3>
          <p>{filtering.text}</p>
          <div className="bp-tools" role="group" aria-label={filtering.label}>
            {countries.map((country) => (
              <button
                key={country}
                type="button"
                className="bp-tog"
                aria-pressed={showing.includes(country)}
                onClick={() => toggleCountry(country)}
              >
                <Dot country={country} />
                {country}
              </button>
            ))}
            <button type="button" className="bp-tog" onClick={toggleAll}>
              {showsAll ? filtering.toTwo : filtering.all}
            </button>
          </div>
        </div>
        <div>
          <h3>{zooming.heading}</h3>
          <p>{zooming.text}</p>
          <label className="bp-years">
            <span>{years}</span>
            <input
              type="range"
              min={FIRST_YEAR}
              max={LAST_START}
              value={from}
              aria-label={zooming.label}
              aria-valuetext={years}
              onChange={(e) => setFrom(e.target.valueAsNumber)}
              style={slid}
            />
          </label>
        </div>
        <div>
          <h3>{focusing.heading}</h3>
          <p>
            <ByPointer {...focusing.text} />
          </p>
          <button
            type="button"
            className="bp-tog"
            aria-pressed={focused !== null}
            disabled={lines.length === 0}
            onClick={focusNext}
          >
            {focused ? (
              <>
                <Dot country={focused} />
                {focused}
              </>
            ) : (
              focusing.button
            )}
          </button>
        </div>
        <div>
          <h3 id="bp-tooltips">{tooltips.heading}</h3>
          <p>
            <ByPointer {...tooltips.text} />
          </p>
        </div>
        <div>
          <h3>{sorting.heading}</h3>
          <p>
            {sorting.text} <a href="#bp-control-use">{sorting.link}</a>.
          </p>
        </div>
      </div>
      <ChartQuestion filtered={showsAskedAbout} />
    </>
  );
}
