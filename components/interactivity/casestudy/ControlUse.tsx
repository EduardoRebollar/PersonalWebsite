import type { ReactNode } from 'react';
import { controls, controlUse, roomAnchor } from '@/content/data/interactivity/caseStudy';
import { PARTICIPANTS } from '@/content/data/interactivity/measures';
import { cn } from '@/lib/cn';
import { ColorKey } from './ColorKey';
import { HuntScore, KeyHunt, PickedChart, PickedCountries } from './KeyHunt';
import { RoomHead } from './RoomHead';
import { SortedChart } from './SortedChart';
import { AfricaMap, BarChart, Heatmap, ScatterPlot, mapCountries, scatterCountries } from './StudyCharts';

/** One of the study's charts: its question, the chart, and what's under it. */
function ChartCell({ question, about, children }: { question: string; about: string; children: ReactNode }) {
  return (
    <article className="bp-cell">
      <h3>
        {question}
        <small>{about}</small>
      </h3>
      {children}
    </article>
  );
}

/** From one window to the next in the schedule. */
const STEP = 32;

/** One window per participant, filled for everyone who used the control. */
function Windows({ filled }: { filled: number }) {
  return (
    <svg viewBox={`0 0 ${PARTICIPANTS * STEP} 28`} preserveAspectRatio="none" aria-hidden="true">
      <path d={`M0 14H${PARTICIPANTS * STEP}`} />
      {Array.from({ length: PARTICIPANTS }, (_, i) => (
        <rect key={i} className={cn(i < filled && 'bp-used')} x={5 + i * STEP} y="5" width="22" height="18" />
      ))}
    </svg>
  );
}

/**
 * 6. Control use: the study's other four charts, where most participants missed
 * the three controls built into the color keys, and a schedule of how many
 * people used each control.
 */
export function ControlUse() {
  const { bars, heatmap, scatter, map, schedule } = controlUse;
  return (
    <section id={roomAnchor('switches')} className="bp-room" aria-labelledby="bp-control-use">
      <RoomHead id="bp-control-use" heading={controlUse.heading} text={controlUse.text} />
      <KeyHunt>
        <HuntScore />
        <div className="bp-cells">
          <ChartCell question={bars.question} about={bars.about}>
            <SortedChart sort={bars.sort} unsort={bars.unsort} used={bars.used}>
              <div className="bp-plot">
                <BarChart />
              </div>
            </SortedChart>
          </ChartCell>
          <ChartCell question={heatmap.question} about={heatmap.about}>
            <SortedChart sort={heatmap.sort} unsort={heatmap.unsort} used={heatmap.used}>
              <PickedChart name="heatmap">
                <Heatmap />
              </PickedChart>
              <ColorKey name="heatmap" />
            </SortedChart>
          </ChartCell>
          <ChartCell question={scatter.question} about={scatter.about}>
            <PickedChart name="scatter">
              <ScatterPlot />
            </PickedChart>
            <ColorKey name="scatter" />
            <PickedCountries name="scatter" countries={scatterCountries} className="bp-sr" />
          </ChartCell>
          <ChartCell question={map.question} about={map.about}>
            <PickedChart name="map">
              <AfricaMap />
            </PickedChart>
            <ColorKey name="map" />
            <PickedCountries name="map" countries={mapCountries} className="bp-picked-names" />
          </ChartCell>
        </div>
      </KeyHunt>
      <div className="bp-schedule">
        <div className="bp-sub">
          <h3>{schedule.heading}</h3>
          <p>{schedule.text}</p>
        </div>
        <ul>
          {controls.map((c) => (
            <li key={c.name} className={cn(c.inKey && 'bp-in-key')}>
              <span>
                {c.name}
                <small>{c.chart}</small>
              </span>
              <span className="bp-sr">{schedule.rowLabel(c.usedBy)}</span>
              <Windows filled={c.usedBy} />
              <b aria-hidden="true">{c.usedBy}</b>
            </li>
          ))}
        </ul>
        <p className="bp-fine">{schedule.note}</p>
      </div>
    </section>
  );
}
