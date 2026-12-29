import { facingOf } from './floorPlan';
import { Person } from './People';
import { placeStyle, placeTransform } from './stride';
import { VerdictExplorer } from './VerdictExplorer';
import { PERSON_SIZE, drawingOrder, isFilledIn, spotsIn } from './verdictPlan';

/**
 * What people said about their accuracy against what they scored. The same 24
 * people as in Measures, standing where the first sorting puts them.
 */
export function Verdict() {
  return (
    <VerdictExplorer>
      {drawingOrder('said', 'wide').map((k) => (
        <Person
          key={k}
          k={k}
          on={isFilledIn('said', k)}
          transform={placeTransform(spotsIn.wide.said[k]!, PERSON_SIZE, facingOf(k))}
          narrow={placeStyle(spotsIn.narrow.said[k]!, PERSON_SIZE, facingOf(k))}
        />
      ))}
    </VerdictExplorer>
  );
}
