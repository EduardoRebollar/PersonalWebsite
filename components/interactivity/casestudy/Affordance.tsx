import { affordance } from '@/content/data/interactivity/caseStudy';
import { KeyComparison } from './KeyComparison';

/** Why the color keys were missed: the same key with and without a sign that it's a control. */
export function Affordance() {
  return (
    <div className="bp-affordance">
      <div>
        <h2>{affordance.heading}</h2>
        <p>
          {affordance.text} <span className="bp-divided">{affordance.drag}</span>
        </p>
      </div>
      <KeyComparison />
    </div>
  );
}
