import { measuresSection, roomAnchor } from '@/content/data/interactivity/caseStudy';
import { PERSON_SIZE, drawingOrder, facingOf, openingFloor } from './floorPlan';
import { MeasureExplorer } from './MeasureExplorer';
import { Person } from './People';
import { RoomHead } from './RoomHead';
import { placeTransform } from './stride';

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
        {drawingOrder(openingFloor).map((k) => {
          const { at, room } = openingFloor.spots[k]!;
          return (
            <Person
              key={k}
              k={k}
              on={room === 'interactive'}
              transform={placeTransform(at, PERSON_SIZE, facingOf(k))}
            />
          );
        })}
      </MeasureExplorer>
      <p className="bp-fine">{measuresSection.note}</p>
    </section>
  );
}
