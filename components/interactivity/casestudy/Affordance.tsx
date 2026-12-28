import { affordance } from '@/content/data/interactivity/caseStudy';
import { Reserve } from './Reserve';
import { Wall } from './Wall';

/** Where the wall between the two color keys stands when the page opens, in percent from the left. */
const WALL_AT = 42.9;

/** One color key: what it is and how it's labeled. */
function KeyVersion({ version }: { version: 'study' | 'marked' }) {
  const { lead, text, note } = affordance[version];
  return (
    <div className={`bp-version bp-version--${version}`}>
      <p className="bp-version-top">
        <b>{lead}</b> {text}
      </p>
      <Reserve w={588} h={226} />
      <p className="bp-version-note">{note}</p>
    </div>
  );
}

/** The scatter plot's color key twice, with a wall between: as it was in the study, and marked as clickable. */
export function Affordance() {
  return (
    <div className="bp-affordance">
      <div>
        <h2>{affordance.heading}</h2>
        <p>{affordance.text}</p>
      </div>
      <div>
        <Wall
          at={WALL_AT}
          label={affordance.wallLabel}
          stay
          className="bp-wall--keys"
          static={<KeyVersion version="study" />}
          interactive={<KeyVersion version="marked" />}
        />
        <p className="bp-fine">{affordance.unpicked}</p>
      </div>
    </div>
  );
}
