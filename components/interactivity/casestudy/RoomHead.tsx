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

/** A room's heading and its paragraph. */
export function RoomHead({ id, heading, text, layout = 'split' }: RoomHeadProps) {
  return (
    <header className={cn('bp-head', `bp-head--${layout}`)}>
      <h2 id={id}>{heading}</h2>
      <p>{text}</p>
    </header>
  );
}
