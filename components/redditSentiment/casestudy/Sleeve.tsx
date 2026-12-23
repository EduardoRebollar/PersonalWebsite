import { machine } from '@/content/data/redditSentiment/caseStudy';

/* Rays behind the face, all from (100, 108). One path: they only meet under
   the face. Path data from the design. */
const RAYS =
  'M100 108L289 91L289 125ZM100 108L284 157L272 189ZM100 108L256 217L234 243ZM100 108L209 263L180 280ZM100 108L150 291L116 297ZM100 108L84 297L50 291ZM100 108L20 280L-9 263ZM100 108L-34 243L-56 217ZM100 108L-72 189L-84 157ZM100 108L-89 125L-89 91ZM100 108L-84 59L-72 27ZM100 108L-56 -1L-34 -27ZM100 108L-9 -47L20 -64ZM100 108L50 -75L84 -81ZM100 108L116 -81L150 -75ZM100 108L180 -64L209 -47ZM100 108L234 -27L256 -1ZM100 108L272 27L284 59Z';

/** A 28-point starburst, the sticker's edge. */
const BURST =
  'M41.0 0.0L46.8 10.7L36.9 17.8L37.5 29.9L25.6 32.1L20.8 43.2L9.1 40.0L0.0 48.0L-9.1 40.0L-20.8 43.2L-25.6 32.1L-37.5 29.9L-36.9 17.8L-46.8 10.7L-41.0 0.0L-46.8 -10.7L-36.9 -17.8L-37.5 -29.9L-25.6 -32.1L-20.8 -43.2L-9.1 -40.0L-0.0 -48.0L9.1 -40.0L20.8 -43.2L25.6 -32.1L37.5 -29.9L36.9 -17.8L46.8 -10.7Z';

/**
 * How bent the face is, from −1 (a mood of −0.03 or lower) to +1 (0.87 or
 * higher). A mood of 0.42 is a straight mouth.
 */
const bend = (mood: number): number => Math.max(-1, Math.min(1, (mood - 0.42) / 0.45));

type SleeveProps = {
  name: string;
  mood: number;
  gloomy: boolean;
  /** The Hit!/Flop sticker, shown once the verdict is in. Undefined hides it. */
  sticker?: 'hit' | 'flop';
};

/**
 * The record's sleeve: a face whose mouth and brows follow Reddit's mood.
 * White face on blue rays for the gloomier half, gold face on pink rays for
 * the happier half. The sticker lands on its corner with the verdict.
 */
export function Sleeve({ name, mood, gloomy, sticker }: SleeveProps) {
  const m = bend(mood);
  const corner = (127 - m * 6).toFixed(1);
  const mouth = `M72 ${corner}Q100 ${(127 + m * 31).toFixed(1)} 128 ${corner}`;
  // Brows only tilt when the face is gloomier than the middle.
  const frown = Math.min(0, m);
  const outer = (80 - frown * 5).toFixed(1);
  const inner = (80 + frown * 6).toFixed(1);
  const brows = `M68 ${outer}L87 ${inner}M132 ${outer}L113 ${inner}`;
  const nameSize = name.length > 13 ? 25 : name.length > 9 ? 29 : 34;

  return (
    <div className="rs-slv" data-slv>
      <svg viewBox="0 0 200 200" role="img" aria-label={machine.sleeveLabel(name, gloomy)}>
        <rect width="200" height="200" fill={gloomy ? '#a9bbff' : '#ffb3be'} />
        <path d={RAYS} fill="#fff" opacity="0.55" />
        <circle cx="100" cy="108" r="58" fill={gloomy ? '#ffffff' : '#ffc94d'} stroke="#000" strokeWidth="4" />
        <circle cx="78" cy="97" r="6.5" fill="#000" />
        <circle cx="122" cy="97" r="6.5" fill="#000" />
        <path d={mouth} fill="none" stroke="#000" strokeWidth="5.5" strokeLinecap="round" />
        <path d={brows} fill="none" stroke="#000" strokeWidth="4.5" strokeLinecap="round" />
        <text className="rs-script" x="100" y="36" textAnchor="middle" fontSize={nameSize} fill="#000">
          {name}
        </text>
      </svg>
      <svg
        className="rs-stk"
        data-stk
        viewBox="-52 -52 104 104"
        aria-hidden="true"
        focusable="false"
        style={sticker ? undefined : { visibility: 'hidden' }}
      >
        <path
          d={BURST}
          fill={sticker === 'hit' ? '#ffc445' : '#7da3ff'}
          stroke="#000"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <text className="rs-script" y="10" textAnchor="middle" fontSize="34" fill="#000" transform="rotate(-10)">
          {sticker === 'hit' ? machine.sticker.hit : machine.sticker.flop}
        </text>
      </svg>
    </div>
  );
}
