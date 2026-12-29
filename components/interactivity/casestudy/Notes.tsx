import type { ReactNode } from 'react';
import { limitations, miniProject } from '@/content/data/interactivity/caseStudy';
import { Person } from './People';
import { placeTransform, type Pose } from './stride';

const STANDING: readonly Pose[] = ['st'];

type FigureProps = { k: number; x?: number; y?: number; size?: number; on?: boolean };

/** Someone who only ever stands there. */
const Figure = ({ k, x = 0, y = 0, size = 1, on }: FigureProps) => (
  <Person k={k} on={on} views={STANDING} transform={placeTransform([x, y], size)} />
);

/** A drawing for each limitation. */
const DRAWINGS: Readonly<Record<(typeof limitations.items)[number]['id'], ReactNode>> = {
  platform: (
    <g className="bp-monitor">
      <rect x="-46" y="-96" width="92" height="62" rx="3" />
      <path d="M-12 -34V-18M12 -34V-18M-26 -17H26M-34 -46L-18 -62L-4 -52L14 -76L34 -66" />
    </g>
  ),
  grader: <Figure k={5} />,
  sample: (
    <>
      <Figure k={1} x={-34} y={-8} size={0.9} />
      <Figure k={4} x={34} y={-8} size={0.9} />
      <Figure k={6} />
    </>
  ),
  builder: <Figure k={13} />,
};

/** The mini-project's six people: two used the static version, four the interactive one. */
const MINI = { width: 328, height: 132, wall: 110, feet: 121 } as const;
const USED_STATIC = [0, 3];
const USED_INTERACTIVE = [2, 7, 8, 11];

function MiniProjectPlan() {
  const { width, height, wall, feet } = MINI;
  return (
    <svg
      viewBox={`-7 -7 ${width + 14} ${height + 14}`}
      className="bp-mini"
      role="img"
      aria-label={miniProject.drawingLabel}
    >
      <rect className="bp-fill-static" width={wall} height={height} />
      <rect className="bp-fill-interactive" x={wall} width={width - wall} height={height} />
      <path className="bp-wall-line" d={`M0 0H${width}V${height}H0ZM${wall} 0V${height}`} />
      {USED_STATIC.map((k, i) => (
        <Figure key={k} k={k} x={31 + i * 47} y={feet} />
      ))}
      {USED_INTERACTIVE.map((k, i) => (
        <Figure key={k} k={k} x={142 + i * 51} y={feet} on />
      ))}
    </svg>
  );
}

/** Limitations beside the earlier mini-project, in one frame. */
export function Notes() {
  return (
    <div className="bp-notes">
      <section>
        <h3>{limitations.heading}</h3>
        <p>{limitations.text}</p>
        <ul className="bp-limits">
          {limitations.items.map((item) => (
            <li key={item.id}>
              <svg viewBox="-70 -112 140 116" aria-hidden="true">
                {DRAWINGS[item.id]}
              </svg>
              <b>{item.title}</b>
              <span>{item.text}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>{miniProject.heading}</h3>
        <p>{miniProject.text}</p>
        <MiniProjectPlan />
        <ul className="bp-findings">
          {miniProject.findings.map((finding) => (
            <li key={finding.lead}>
              <b>{finding.lead}</b> {finding.text}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
