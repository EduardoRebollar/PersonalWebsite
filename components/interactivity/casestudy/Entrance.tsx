import { RippleLink } from '@/components/ui/cta/RippleLink';
import { entrance, links, roomAnchor } from '@/content/data/interactivity/caseStudy';
import { newTab } from './newTab';
import { TitleLetters } from './TitleLetters';
import { TitleSketch } from './TitleSketch';
import { TitleWall } from './TitleWall';

/** Where the title's wall stands when the page opens, in percent from the left. */
const WALL_AT = 47;

/** Says what a side of the title stands for. */
function Tag({ version }: { version: 'static' | 'interactive' }) {
  const { lead, text } = entrance[version];
  return (
    <p className="bp-tag">
      <b>{lead}</b> {text}
    </p>
  );
}

/**
 * 1. Entrance: the title, what was studied and the result, in one screen. The
 * title is drawn in both versions with a wall between them, and the dimension
 * line above measures how much of each is showing.
 *
 * Each side's caption stands inside it, or below the box where the box is too
 * low, on small tablets and phones. Both are in the HTML and casestudy.css shows
 * one, so screen readers get one too.
 */
export function Entrance() {
  return (
    <section id={roomAnchor('entrance')} className="bp-entrance" aria-labelledby="bp-intro">
      <h1 id="bp-intro" className="bp-sr">
        {entrance.title}
      </h1>
      <TitleWall
        at={WALL_AT}
        label={entrance.wallLabel}
        static={
          <>
            <TitleSketch />
            <TitleLetters />
            <Tag version="static" />
          </>
        }
        interactive={
          <>
            <TitleSketch />
            <TitleLetters />
            <Tag version="interactive" />
          </>
        }
      />
      <div className="bp-foyer">
        <div className="bp-tags">
          <Tag version="static" />
          <Tag version="interactive" />
        </div>
        <p className="bp-about">{entrance.about}</p>
        <ul className="bp-legend">
          <li>
            <span className="bp-swatch bp-swatch--usable" aria-hidden="true" />
            <b>{entrance.key.usable}</b>
          </li>
          <li>
            <span className="bp-swatch bp-swatch--static" aria-hidden="true" />
            {entrance.key.static}
          </li>
          <li>
            <span className="bp-swatch bp-swatch--interactive" aria-hidden="true" />
            {entrance.key.interactive}
          </li>
        </ul>
        <p className="bp-result">{entrance.result}</p>
        <p className="bp-links">
          <RippleLink href={links.paper} className="bp-btn" rippleColor="rgba(10, 38, 87, 0.22)" {...newTab}>
            {entrance.links.paper}
          </RippleLink>
          <a href={links.repo} {...newTab}>
            {entrance.links.repo}
          </a>
          <a href={links.poster} {...newTab}>
            {entrance.links.poster}
          </a>
        </p>
      </div>
    </section>
  );
}
