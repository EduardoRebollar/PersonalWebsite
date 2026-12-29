import { askedAbout, roomAnchor, studyDesign } from '@/content/data/interactivity/caseStudy';
import { dtp3Coverage } from '@/content/data/interactivity/dtp3Coverage';
import { seriesPath } from './chartMath';
import { Person } from './People';
import { PlanWalls } from './plan';
import { RoomHead } from './RoomHead';
import { DESKS, OPENING, PERSON_SIZE, PLAN, people, seatAt, seatsIn, type Version } from './seating';
import { placeTransform, type Pose } from './stride';
import { VersionSwap } from './VersionSwap';

const { width: W, height: H } = PLAN;
const WALLS = `M0 0H${W}V${H}H0ZM${W / 2} 0V${OPENING.from}M${W / 2} ${OPENING.to}V${H}`;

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
  const [x, y] = seatAt(version, desk);
  return (
    <g className={`bp-desk bp-desk--${version}`} transform={`translate(${x} ${y})`}>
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
 * each. All 24 people sit at the version they really started with.
 */
export function StudyDesign() {
  const seats = seatsIn(1);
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
          <rect className="bp-fill-static" width={W / 2} height={H} />
          <rect className="bp-fill-interactive" x={W / 2} width={W / 2} height={H} />
          {VERSIONS.map((version) =>
            Array.from({ length: DESKS }, (_, desk) => (
              <Desk key={`${version}-${desk}`} version={version} desk={desk} />
            )),
          )}
          <PlanWalls d={WALLS} />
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
                />
              );
            })}
          </g>
        </svg>
      </VersionSwap>
    </section>
  );
}
