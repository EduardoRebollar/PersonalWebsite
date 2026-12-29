import { measuresSection, roomAnchor } from '@/content/data/interactivity/caseStudy';
import { OPENS_ON, PERSON_SIZE, drawingOrder, facingOf, floorsIn } from './floorPlan';
import { MeasureExplorer } from './MeasureExplorer';
import { Person } from './People';
import { RoomHead } from './RoomHead';
import { placeStyle, placeTransform } from './stride';

/** The floor the page opens on, in both layouts. */
const floor = floorsIn.wide[OPENS_ON]!;
const narrowFloor = floorsIn.narrow[OPENS_ON]!;

/**
 * 4. Measures: all 17 at once, one per floor of a building, with the plan of
 * one floor above it. Survey responses favored interactive; the six outcome
 * measures, under the gap, were mixed. The same 24 people are on every floor.
 */
export function Measures() {
  return (
    <section id={roomAnchor('floors')} className="bp-room bp-measures" aria-labelledby="bp-measures">
      <RoomHead id="bp-measures" layout="centered" heading={measuresSection.heading} text={measuresSection.text} />
      <MeasureExplorer>
        {drawingOrder(floor).map((k) => {
          const { at, room } = floor.spots[k]!;
          return (
            <Person
              key={k}
              k={k}
              on={room === 'interactive'}
              transform={placeTransform(at, PERSON_SIZE, facingOf(k))}
              narrow={placeStyle(narrowFloor.spots[k]!.at, PERSON_SIZE, facingOf(k))}
            />
          );
        })}
      </MeasureExplorer>
      <p className="bp-fine">{measuresSection.note}</p>
    </section>
  );
}
