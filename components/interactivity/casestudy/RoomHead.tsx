import { Fragment } from 'react';
import { cn } from '@/lib/cn';

type RoomHeadProps = {
  /** Names the room's section and is a link target. */
  id: string;
  heading: string;
  text: string;
  /**
   * `split`: heading left, paragraph right. `justified`: the same, with a
   * smaller heading and a paragraph that ends flush with its box, over the line
   * chart. `centered`: heading over a full-width paragraph.
   */
  layout?: 'split' | 'justified' | 'centered';
};

const NO_BREAK = '\u00a0';

/** Words joined by no-break spaces stay on one line, except on a phone, where they wouldn't fit. */
const keepTogether = (heading: string) =>
  heading.split(' ').map((words, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      {words.includes(NO_BREAK) ? <span className="bp-keep">{words.replaceAll(NO_BREAK, ' ')}</span> : words}
    </Fragment>
  ));

/** A room's heading and its paragraph. */
export function RoomHead({ id, heading, text, layout = 'split' }: RoomHeadProps) {
  return (
    <header className={cn('bp-head', `bp-head--${layout}`)}>
      <h2 id={id}>{keepTogether(heading)}</h2>
      <p>{text}</p>
    </header>
  );
}
