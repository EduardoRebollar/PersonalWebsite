import { facingOf } from './floorPlan';
import { Person } from './People';
import { placeTransform } from './stride';
import { VerdictExplorer } from './VerdictExplorer';
import { PERSON_SIZE, drawingOrder, isFilledIn, spotsBy } from './verdictPlan';

/**
 * What people said about their accuracy against what they scored. The same 24
 * people as in Measures, standing where the first sorting puts them.
 */
export function Verdict() {
  return (
    <VerdictExplorer>
      {drawingOrder('said').map((k) => (
        <Person
          key={k}
          k={k}
          on={isFilledIn('said', k)}
          transform={placeTransform(spotsBy.said[k]!, PERSON_SIZE, facingOf(k))}
        />
      ))}
    </VerdictExplorer>
  );
}
