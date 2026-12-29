import { askedAbout, roomAnchor, studyDesign } from '@/content/data/interactivity/caseStudy';
import { dtp3Coverage } from '@/content/data/interactivity/dtp3Coverage';
import { seriesPath } from './chartMath';
import { LAYOUTS, narrowPlace, type Layout } from './layout';
import { Person } from './People';
import { PlanWalls } from './plan';
import { RoomHead } from './RoomHead';
import { DESKS, PERSON_SIZE, PLANS, ROOM, people, seatAt, seatsIn, type Version } from './seating';
import { placeStyle, placeTransform, type Pose } from './stride';
import { VersionSwap } from './VersionSwap';

const { width: W, height: H } = PLANS.wide;

/** The outer walls, and the one between the rooms with its opening. */
function wallsIn(layout: Layout): string {
  const { width, height, opening } = PLANS[layout];
  const outer = `M0 0H${width}V${height}H0Z`;
  return layout === 'wide'
    ? `${outer}M${ROOM.width} 0V${opening.from}M${ROOM.width} ${opening.to}V${height}`
    : `${outer}M0 ${ROOM.height}H${opening.from}M${opening.to} ${ROOM.height}H${width}`;
}

/** The same point as a CSS transform. */
const shift = ([x, y]: readonly [number, number]): string => `translate(${x}px, ${y}px)`;

const VERSIONS: readonly Version[] = ['static', 'interactive'];
const SIT_AND_WALK: readonly Pose[] = ['sd', 'si'];

/** The study's line chart, small enough for a 64×44 screen: every country, or just the two asked about. */
const onScreen = (countries: readonly string[]) =>
  dtp3Coverage
    .filter(({ country }) => countries.includes(country))
    .map(({ country, values }) => (
      <path
        key={country}
        d={seriesPath(
          values,
          (i) => -27 + (i / (values.length - 1)) * 54,
          (v) => -73 - (v / 100) * 27,
        )}
      />
    ));

/** What the screens show, drawn once each and reused at every desk. The copies take their line from `.bp-screen`. */
function Screens() {
  return (
    <defs>
      <g id="bp-desk-static">{onScreen(dtp3Coverage.map(({ country }) => country))}</g>
      <g id="bp-desk-interactive">
        {onScreen(askedAbout)}
        {/* The country filter, and the pointer. */}
        <path d="M-26 -106H-15M-10 -106H1M6 -106H17" />
        <path d="M15 -84L15 -71L18.5 -74L21.5 -68.5L24 -70L21 -75.3L25 -75.7Z" />
      </g>
    </defs>
  );
}

function Desk({ version, desk }: { version: Version; desk: number }) {
  const [x, y] = seatAt(version, desk, 'wide');
  return (
    <g
      className={`bp-desk bp-desk--${version}`}
      transform={`translate(${x} ${y})`}
      style={narrowPlace(shift(seatAt(version, desk, 'narrow')))}
    >
      <path d="M-47 -44V-10M47 -44V-10" />
      <rect x="-52" y="-57" width="104" height="13" />
      <rect x="-32" y="-112" width="64" height="44" rx="2" />
      <path d="M-7 -68V-60M7 -68V-60M-13 -59H13" />
      <use href={`#bp-desk-${version}`} className="bp-screen" />
    </g>
  );
}

/**
 * 2. Study design: everyone used both versions, half of them starting with
 * each. All 24 people sit at the version they really started with. On a phone
 * the interactive room stands under the static one instead of beside it.
 */
export function StudyDesign() {
  const seats = seatsIn(1, 'wide');
  const narrowSeats = seatsIn(1, 'narrow');
  return (
    <section id={roomAnchor('both')} className="bp-room" aria-labelledby="bp-study-design">
      <RoomHead id="bp-study-design" heading={studyDesign.heading} text={studyDesign.text} />
      <VersionSwap>
        <svg
          viewBox={`-16 -16 ${W + 32} ${H + 32}`}
          className="bp-draw"
          role="img"
          aria-label={studyDesign.drawingLabel}
        >
          <Screens />
          <rect className="bp-fill-static" width={ROOM.width} height={ROOM.height} />
          <rect
            className="bp-fill-interactive"
            width={ROOM.width}
            height={ROOM.height}
            transform={`translate(${ROOM.width} 0)`}
            style={narrowPlace(shift(PLANS.narrow.interactiveAt))}
          />
          {VERSIONS.map((version) =>
            Array.from({ length: DESKS }, (_, desk) => (
              <Desk key={`${version}-${desk}`} version={version} desk={desk} />
            )),
          )}
          {LAYOUTS.map((layout) => (
            <g key={layout} className={`bp-when-${layout}`}>
              <PlanWalls d={wallsIn(layout)} />
            </g>
          ))}
          <g>
            {people.map((k, i) => {
              const { at, version } = seats[i]!;
              return (
                <Person
                  key={k}
                  k={k}
                  on={version === 'interactive'}
                  pose="si"
                  views={SIT_AND_WALK}
                  transform={placeTransform(at, PERSON_SIZE)}
                  narrow={placeStyle(narrowSeats[i]!.at, PERSON_SIZE)}
                />
              );
            })}
          </g>
        </svg>
      </VersionSwap>
    </section>
  );
}
