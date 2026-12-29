'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { page, roomAnchor, rooms, type RoomId } from '@/content/data/interactivity/caseStudy';
import { cn } from '@/lib/cn';

/** How long each name runs down the building, in pixels, with its line. The rest of the height is shared out equally. */
const RUNS: Readonly<Record<RoomId, number>> = {
  entrance: 40,
  both: 96,
  chart: 75,
  floors: 72,
  results: 56,
  switches: 85,
  exit: 89,
};

/**
 * Each floor's length, and where the lift stops on it: `--px` pixels and
 * `--shares` of the height left over. casestudy.css adds them up. In the lobby
 * the lift stands right under the roof, and everywhere else in the middle.
 */
const floors = rooms.map(({ id, name, heading }, i) => {
  const above = rooms.slice(0, i).reduce((sum, room) => sum + RUNS[room.id], 0);
  const stop = i === 0 ? { px: 19, shares: 0 } : { px: above + RUNS[id] / 2, shares: i + 0.5 };
  return {
    id,
    name,
    heading,
    size: { '--px': RUNS[id], '--shares': 1 } as CSSProperties,
    stop: { '--px': stop.px, '--shares': stop.shares } as CSSProperties,
  };
});
const LAST = rooms.length - 1;
/** The band in the middle of the screen that a section has to reach to become the current one. */
const MIDDLE = '-45% 0px';

/**
 * The page as a narrow building in the margin: one named floor per section,
 * and a lift that goes to the section in the middle of the screen. It moves
 * when a new section gets there, and isn't tied to scroll position otherwise.
 */
export function SideMap() {
  const [now, setNow] = useState(0);

  useEffect(() => {
    const sections = rooms.map(({ id }) => document.getElementById(roomAnchor(id)));
    const io = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting, boundingClientRect } of entries) {
          const room = sections.findIndex((section) => section === target);
          // A page that opens on the garden, below the last room, belongs to that room.
          const isBelow = room === LAST && boundingClientRect.bottom < window.innerHeight / 2;
          if (isIntersecting || isBelow) setNow(room);
        }
      },
      { rootMargin: MIDDLE },
    );
    for (const section of sections) if (section) io.observe(section);
    return () => io.disconnect();
  }, []);

  return (
    <div className="bp-sidemap">
      <nav aria-label={page.mapLabel}>
        <div className="bp-sidemap-lane" aria-hidden="true">
          <div className="bp-sidemap-lift" style={floors[now]?.stop}>
            <svg viewBox="0 0 22 38">
              <circle cx="11" cy="9" r="4" />
              <path d="M5 17Q5 14 8 14H14Q17 14 17 17V23H14.5V32H11.7V25H10.3V32H7.5V23H5Z" />
            </svg>
          </div>
        </div>
        <ul>
          {floors.map(({ id, name, heading, size }, i) => (
            <li key={id} style={size}>
              <a
                href={`#${roomAnchor(id)}`}
                className={cn(i < now && 'bp-passed')}
                aria-current={i === now ? 'true' : undefined}
              >
                <b>{name}</b>
                <span aria-hidden="true">{heading}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
