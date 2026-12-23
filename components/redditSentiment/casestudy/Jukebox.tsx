import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/cn';

/* The fan behind the title: 27 thin rays from below the arch, in pink, gold
   and blue at 42% with a soft glow. Path data from the design, one path per
   color (they only meet at the point, which the mask hides); `RAYS` splits it
   into single rays so they can arrive one by one. The jukebox's opening fades
   them in from the left and right edges toward the center, then brightens
   them to this (`data-fan`, `.rs-fan` in casestudy.css). */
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

/** The point every ray starts from, below the body. */
const FAN_X = 500;
const FAN_Y = 430;
/** Seconds from the outermost rays (left and right) starting to fade in to the center one starting. */
const RAY_SWEEP_S = 0.9;

/** Angle from straight up, in radians, either side: a ray `M500 430L x1 y1 L x2 y2 Z` aims at its tip's middle. */
function rayAngle(ray: string): number {
  const [, , x1 = FAN_X, y1 = 0, x2 = FAN_X, y2 = 0] = (ray.match(/-?[\d.]+/g) ?? []).map(Number);
  return Math.abs(Math.atan2((x1 + x2) / 2 - FAN_X, FAN_Y - (y1 + y2) / 2));
}

/** Every ray on its own, with `at`: its fade-in delay, 0 at the edges to RAY_SWEEP_S at the center. */
const RAYS: readonly { key: string; fill: string; d: string; at: string }[] = (() => {
  const rays = FAN.flatMap(({ fill, d }) =>
    d
      .split('M')
      .filter(Boolean)
      .map((seg, i) => ({ key: `${fill}-${i}`, fill, d: `M${seg}`, angle: rayAngle(seg) })),
  );
  const widest = Math.max(...rays.map((r) => r.angle));
  return rays.map(({ angle, ...ray }) => ({
    ...ray,
    at: `${((1 - angle / widest) * RAY_SWEEP_S).toFixed(2)}s`,
  }));
})();

function Fan() {
  return (
    <svg className="rs-fan" data-fan viewBox="0 0 1000 420" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="rs-fd" cx="50%" cy="102%" r="78%">
          <stop offset="0.5" stopColor="#000" />
          <stop offset="0.86" stopColor="#fff" />
        </radialGradient>
        <mask id="rs-fm">
          <rect width="1000" height="420" fill="url(#rs-fd)" />
        </mask>
        {/* Each ray over a blurred copy of itself, like a lit tube. Only the
            visible box is filtered: the rays run far past it. */}
        <filter id="rs-fg" filterUnits="userSpaceOnUse" x="0" y="0" width="1000" height="420">
          <feGaussianBlur stdDeviation="3" />
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g mask="url(#rs-fm)" filter="url(#rs-fg)" opacity="0.42">
        {RAYS.map((ray) => (
          <path
            key={ray.key}
            className="rs-ray"
            d={ray.d}
            fill={ray.fill}
            style={{ '--ray-at': ray.at } as CSSProperties}
          />
        ))}
      </g>
    </svg>
  );
}

/* 34 small lights that climb the gold tube, alternating left and right:
   size (times the base), seconds per climb, and how far into the climb each
   starts. Values from the design. */
const BUBBLES: readonly (readonly [number, number, number])[] = [
  [0.87, 11.2, 2.1], [1.16, 9, 7.5], [1.18, 9.5, 8.3], [0.98, 9.2, 5.7],
  [1.04, 11.7, 10.9], [0.66, 10.4, 1.7], [0.9, 14.5, 8.9], [1.09, 11.3, 11.2],
  [0.62, 10.7, 10.1], [1.06, 11.5, 1.3], [0.74, 10.3, 4.2], [1.12, 10.2, 13.3],
  [1.17, 9.3, 5.7], [0.89, 9.1, 6.4], [1.18, 9.7, 9], [0.63, 12.5, 13.4],
  [0.69, 9, 1.3], [0.93, 9.1, 1.3], [0.9, 14.5, 6.3], [0.83, 12.8, 1.4],
  [0.96, 10, 9.1], [1.22, 9.3, 8.3], [0.97, 9.9, 4], [1.25, 15, 1.8],
  [1.04, 14.7, 3.6], [0.98, 9.3, 5.5], [1.02, 12.5, 11.6], [0.61, 11.1, 13],
  [0.96, 11.7, 6], [1.24, 12.4, 0.3], [1.11, 11, 6.5], [0.7, 11.7, 4.9],
  [0.61, 12.8, 1.5], [1.1, 9.2, 11.7],
];

/**
 * The cabinet: an arch of nested neon tubes (chrome, pink, gold, blue) around
 * a black body, on a chrome foot. Everything inside is passed as `children`
 * and drawn on the body, over the fan of rays.
 *
 * `glow` sets the halo over the arch: it follows the beat while a record
 * plays, and flashes for a hit. The `data-*` hooks are the JukeboxEngine's:
 * it flickers the tubes on, dims the room on a flop, and lays the bubbles'
 * paths along the gold tube.
 */
export function Jukebox({ glow, children }: { glow?: 'playing' | 'party'; children: ReactNode }) {
  return (
    <div className="rs-stand" data-stand>
      <div className={cn('rs-tube rs-t0', glow && `is-${glow}`)}>
        <div className="rs-halo" aria-hidden="true" />
        <div className="rs-tube rs-t1" data-tube>
          <div className="rs-tube rs-gap">
            <div className="rs-tube rs-t2" data-tube data-gold>
              <div className="rs-tube rs-gap">
                <div className="rs-tube rs-t3" data-tube>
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
      <div className="rs-dimmer" data-dim aria-hidden="true" />
      <div className="rs-bub" data-bub aria-hidden="true">
        {BUBBLES.map(([k, s, d], i) => (
          <i
            key={i}
            style={{ '--p': i % 2 ? 'var(--r)' : 'var(--l)', '--k': k, '--s': s, '--d': d } as CSSProperties}
          />
        ))}
      </div>
      <div className="rs-foot" aria-hidden="true" />
    </div>
  );
}
