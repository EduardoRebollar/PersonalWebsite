import type { CSSProperties } from 'react';
import { RippleLink } from '@/components/ui/cta/RippleLink';
import { entrance, links } from '@/content/data/interactivity/caseStudy';
import { newTab } from './newTab';
import { TitleLetters } from './TitleLetters';
import { Wall } from './Wall';

/** Where the title's wall stands when the page opens, in percent from the left. */
const WALL_AT = 47;

/**
 * 1. Entrance: the title, what was studied and the result, in one screen. The
 * title is drawn in both versions with a wall between them, and the dimension
 * line above measures how much of each is showing.
 */
export function Entrance() {
  return (
    <section className="bp-entrance" aria-labelledby="bp-intro">
      <h1 id="bp-intro" className="bp-sr">
        {entrance.title}
      </h1>
      <div className="bp-dims" style={{ '--w': `${WALL_AT}%` } as CSSProperties} aria-hidden="true">
        <span>
          <b>{WALL_AT}%</b>
        </span>
        <span>
          <b>{100 - WALL_AT}%</b>
        </span>
      </div>
      <Wall
        at={WALL_AT}
        className="bp-wall--title"
        static={
          <>
            <TitleLetters />
            <p className="bp-tag">
              <b>{entrance.static.lead}</b> {entrance.static.text}
            </p>
          </>
        }
        interactive={
          <>
            <TitleLetters />
            <p className="bp-tag">
              <b>{entrance.interactive.lead}</b> {entrance.interactive.text}
            </p>
          </>
        }
      />
      <div className="bp-foyer">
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
