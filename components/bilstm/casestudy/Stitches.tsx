import type { CSSProperties } from 'react';
import { Arrive } from './Arrive';
import { Reveal } from './Reveal';
import { Sewn } from './Sewn';

const n = (v: number) => ({ '--n': v }) as CSSProperties;

/** The FFNN's seven separate stitches, left to right. */
const RUN = [
  'M21 66L59 58',
  'M101 69L139 56',
  'M181 66L219 58',
  'M261 69L299 56',
  'M341 66L379 58',
  'M421 69L459 56',
  'M501 66L539 58',
];

/** The BiLSTM's seven loops, each through the next. */
const CHAIN = [26, 96, 166, 236, 306, 376, 446].map(
  (x) => `M${x} 96C${x + 16} 38 ${x + 94} 46 ${x + 94} 96C${x + 94} 146 ${x + 16} 154 ${x} 96Z`,
);
/** Each loop is three strokes: a black gap, the shadow, the yarn. */
const LOOP_STROKES = [
  { stroke: '#000', w: 25 },
  { stroke: '#a8430c', w: 18 },
  { stroke: '#fd9d4d', w: 11 },
];

/** Seven separate stitches feeding one dot: each word goes in on its own. */
function RunningStitch() {
  return (
    <Arrive className="bl-stitch-art">
      <svg viewBox="0 0 560 210" role="img" aria-label="Seven separate stitches, none touching">
        <g stroke="#3f38b8" strokeWidth="20" strokeLinecap="round">
          {RUN.map((d, i) => (
            <path key={d} className="bl-pop" style={n(i)} d={d} />
          ))}
        </g>
        <g stroke="#8f99fb" strokeWidth="13" strokeLinecap="round">
          {RUN.map((d, i) => (
            <path key={d} className="bl-pop" style={n(i)} d={d} />
          ))}
        </g>
        <g fill="none" stroke="#5b52e0" strokeWidth="3" strokeDasharray="3 7" strokeLinecap="round">
          {[40, 120, 200, 280, 360, 440, 520].map((x, i) => (
            <path key={x} className="bl-pop" style={n(i + 2)} d={`M${x} 82C${x} 138 280 124 280 176`} />
          ))}
        </g>
        <circle className="bl-pop" style={n(9)} cx="280" cy="188" r="11" fill="#8f99fb" />
      </svg>
    </Arrive>
  );
}

/** Two balls of yarn, areas to scale: the BiLSTM has 60 times the settings. */
function YarnBalls() {
  return (
    <Arrive className="bl-balls__art">
      <svg
        viewBox="0 0 330 210"
        role="img"
        aria-label="Two balls of yarn drawn to scale. The BiLSTM's is 60 times the size of the FFNN's."
      >
        <g className="bl-pop" style={n(0)}>
          <g transform="translate(36 180)">
            <circle r="12" fill="#3f38b8" />
            <g clipPath="url(#bl-ball-a)" fill="none" stroke="#8f99fb" strokeWidth="2.6">
              <path d="M-13 -6C-4 -12 6 -10 13 -3M-13 -1C-4 -7 6 -5 13 2M-13 4C-4 -2 6 0 13 7M-12 9C-4 3 6 5 12 12" />
            </g>
          </g>
        </g>
        <g className="bl-pop" style={n(3)}>
          <g transform="translate(206 99)">
            <circle r="93" fill="#a8430c" />
            <g clipPath="url(#bl-ball-b)" fill="none" stroke="#fd9d4d" strokeWidth="6.4">
              <path d="M-96 -52C-50 -96 30 -98 92 -58M-98 -40C-46 -86 40 -86 98 -42M-100 -28C-44 -74 46 -74 100 -28M-100 -15C-44 -62 50 -62 100 -14M-100 -2C-44 -50 50 -50 100 0" />
              <path d="M-94 14C-60 78 -10 100 50 92M-92 0C-56 66 0 92 66 84M-88 -14C-48 54 8 82 78 72M-80 -26C-40 42 18 70 88 58M-70 -36C-30 30 28 58 94 42M-58 -44C-18 20 38 44 98 26M-44 -52C-6 8 46 30 98 10" />
            </g>
            <path
              d="M40 84C66 104 96 96 116 108"
              fill="none"
              stroke="#fd9d4d"
              strokeWidth="6"
              strokeLinecap="round"
            />
          </g>
        </g>
      </svg>
    </Arrive>
  );
}

/** Seven linked loops with a dashed thread running each way. Sewn loop by loop. */
function ChainStitch() {
  return (
    <Arrive className="bl-stitch-art">
      <svg
        viewBox="0 0 560 210"
        role="img"
        aria-label="Seven linked loops, each one through the next, with a thread running each way"
      >
        {CHAIN.map((d, i) =>
          LOOP_STROKES.map((s) => (
            <path
              key={`${i}-${s.stroke}`}
              className="bl-link"
              style={n(i)}
              pathLength="1"
              d={d}
              fill="none"
              stroke={s.stroke}
              strokeWidth={s.w}
              strokeLinejoin="round"
            />
          )),
        )}
        <g fill="none" stroke="#c2570c" strokeWidth="3" strokeDasharray="3 7" strokeLinecap="round">
          <path className="bl-pop" style={n(9)} d="M36 22H508" />
          <path className="bl-pop" style={n(10)} d="M524 170H52" />
        </g>
        <path className="bl-pop" style={n(11)} d="M546 22L508 15V29Z" fill="#f4f5fa" />
        <path className="bl-pop" style={n(12)} d="M14 170L52 163V177Z" fill="#f4f5fa" />
      </svg>
    </Arrive>
  );
}

/**
 * The threads split again: how each model is built. A running stitch for the
 * FFNN, a chain stitch for the BiLSTM, and two balls of yarn between them,
 * drawn to scale.
 */
export function Stitches() {
  return (
    <section className="bl-three" aria-label="How each model is put together">
      <div className="bl-three__side">
        <RunningStitch />
        <Sewn as="h3" className="bl-h3">
          The FFNN is a running stitch
        </Sewn>
        <Reveal wait={4} className="bl-three__say">
          Each stitch goes in on its own. The FFNN looks at one word at a time, counts them all
          equally, then decides. Pull one stitch out and the rest stay put.
        </Reveal>
      </div>
      <div className="bl-balls">
        <YarnBalls />
        <Reveal wait={2} className="bl-balls__say bl-nums">
          Beyond the word list they both use, the FFNN has{' '}
          <strong className="bl-ffnn-text">11,014</strong> settings to learn. The BiLSTM has{' '}
          <strong className="bl-bilstm-text">664,711</strong>, about 60 times more.
        </Reveal>
      </div>
      <div className="bl-three__side">
        <ChainStitch />
        <Sewn as="h3" className="bl-h3">
          The BiLSTM is a chain stitch
        </Sewn>
        <Reveal wait={4} className="bl-three__say">
          Every loop holds the next. The BiLSTM reads forwards and backwards, so each word is
          linked to its neighbors, and it learns how much attention to give each one. Pull one loop
          and they all move.
        </Reveal>
      </div>
    </section>
  );
}
