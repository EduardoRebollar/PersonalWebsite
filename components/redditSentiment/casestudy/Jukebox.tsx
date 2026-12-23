import type { ReactNode } from 'react';

/* The fan behind the title: 27 thin rays from below the arch, in pink, gold
   and blue at 34%. Each color's rays are one path (they only meet at the
   point, which the mask hides). Path data from the design. */
const FAN: readonly { fill: string; d: string }[] = [
  {
    fill: '#ff5d7a',
    d: 'M500 430L1139.3 400.5L1138.4 385.1ZM500 430L1090.7 183.6L1084.6 169.5ZM500 430L970.8 -3.6L960.2 -14.7ZM500 430L794.1 -138.4L780.3 -145.3ZM500 430L581.9 -204.7L566.7 -206.5ZM500 430L359.9 -194.5L344.9 -190.9ZM500 430L154.8 -108.9L141.9 -100.5ZM500 430L-8.7 41.7L-17.9 54.0ZM500 430L-110.9 239.1L-115.3 253.8Z',
  },
  {
    fill: '#ffc445',
    d: 'M500 430L1131.6 326.4L1128.9 311.3ZM500 430L1058.1 116.7L1050.4 103.4ZM500 430L917.2 -55.3L905.5 -65.2ZM500 430L726.1 -168.7L711.7 -174.0ZM500 430L507.7 -210.0L492.3 -210.0ZM500 430L288.3 -174.0L273.9 -168.7ZM500 430L94.5 -65.2L82.8 -55.3ZM500 430L-50.4 103.4L-58.1 116.7ZM500 430L-128.9 311.3L-131.6 326.4Z',
  },
  {
    fill: '#5b8cff',
    d: 'M500 430L1115.3 253.8L1110.9 239.1ZM500 430L1017.9 54.0L1008.7 41.7ZM500 430L858.1 -100.5L845.2 -108.9ZM500 430L655.1 -190.9L640.1 -194.5ZM500 430L433.3 -206.5L418.1 -204.7ZM500 430L219.7 -145.3L205.9 -138.4ZM500 430L39.8 -14.7L29.2 -3.6ZM500 430L-84.6 169.5L-90.7 183.6ZM500 430L-138.4 385.1L-139.3 400.5Z',
  },
];

function Fan() {
  return (
    <svg className="rs-fan" viewBox="0 0 1000 420" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="rs-fd" cx="50%" cy="102%" r="78%">
          <stop offset="0.5" stopColor="#000" />
          <stop offset="0.86" stopColor="#fff" />
        </radialGradient>
        <mask id="rs-fm">
          <rect width="1000" height="420" fill="url(#rs-fd)" />
        </mask>
      </defs>
      <g mask="url(#rs-fm)" opacity="0.34">
        {FAN.map((ray) => (
          <path key={ray.fill} d={ray.d} fill={ray.fill} />
        ))}
      </g>
    </svg>
  );
}

/**
 * The cabinet: an arch of nested neon tubes (chrome, pink, gold, blue) around
 * a black body, on a chrome foot. Everything inside is passed as `children`
 * and drawn on the body, over the fan of rays.
 *
 * The halo and the dimmer are the light show's: the halo pulses with the beat
 * while a record plays, and the dimmer dips the room on a flop.
 */
export function Jukebox({ children }: { children: ReactNode }) {
  return (
    <div className="rs-stand">
      <div className="rs-tube rs-t0">
        <div className="rs-halo" aria-hidden="true" />
        <div className="rs-tube rs-t1">
          <div className="rs-tube rs-gap">
            <div className="rs-tube rs-t2">
              <div className="rs-tube rs-gap">
                <div className="rs-tube rs-t3">
                  <div className="rs-tube rs-body">
                    <Fan />
                    {children}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="rs-dimmer" aria-hidden="true" />
      <div className="rs-foot" aria-hidden="true" />
    </div>
  );
}
