'use client';

import { cn } from '@/lib/cn';
import { narrowPlace } from './layout';
import { ARMS, HAIR, lookOf, type Look, type Tone } from './looks';
import {
  footTransform,
  leanTransform,
  limbPath,
  stride,
  type Joints,
  type Leg,
  type Point,
  type Pose,
} from './stride';

/* =============================================================================
   The people in the blueprint: full figures, drawn standing on the plan.
   Filled in means the interactive version. Outline only means the static
   version, or no difference, like the letters of the title.

   A client file, though nothing in it listens or moves: drawn on the server
   only, all 24 people came down twice, once as HTML and once as React's copy of
   it, which doubled the page. Now the copy is just each person's number.
   crowd.ts finds its way around the
   side view by class: l1 and l2 are the legs, a1 and a2 the arms (1 is nearer),
   with s for a sleeve, f for a foot and h for a hand; `up` is the body from the
   hip and `bob` all of it. The names are short because there are thousands of
   them. casestudy.css scopes every one under `.bp-p`.
   ========================================================================== */

/** Clothes come in four tones. Bare arms and legs are skin. */
type Fill = Tone | 'k';

type LimbProps = { points: readonly Point[]; width: number; fill: Fill; part?: string };

/** An arm or a leg: its outline, then its fill, along the same line. */
function Limb({ points, width, fill, part }: LimbProps) {
  const d = limbPath(points);
  return (
    <>
      <path className={cn('lo', part)} d={d} strokeWidth={width + 3.4} />
      <path className={cn('lf', `s${fill}`, part)} d={d} strokeWidth={width} />
    </>
  );
}

const TORSO = {
  front: 'M-12.8 -72.5Q-13 -76.5 -8.5 -77.5L-4 -79.5H4L8.5 -77.5Q13 -76.5 12.8 -72.5L10.8 -50H-10.8Z',
  side: 'M-6 -76.5Q0 -79.5 5.5 -76Q8.8 -66 7 -50.5H-7Q-9 -66 -6 -76.5Z',
};
const COAT = {
  front: 'M-12.8 -72.5Q-13 -76.5 -8.5 -77.5L-4 -79.5H4L8.5 -77.5Q13 -76.5 12.8 -72.5L12.5 -40H-12.5Z',
  side: 'M-6 -76.5Q0 -79.5 5.5 -76Q8.8 -66 8 -40H-8.5Q-9 -66 -6 -76.5Z',
};
const STRIPES = 'M-12 -70H12M-11.5 -64H11.5M-11.2 -58H11.2';
/** Collars, buttons, stripes and pockets. */
const DETAIL: Readonly<Record<Look['top'], { front: string; side: string; back?: string }>> = {
  tee: { front: 'M-4.5 -79Q0 -74.5 4.5 -79', side: 'M3 -78Q5 -77 5.5 -76' },
  stripe: { front: STRIPES, side: 'M-7.5 -70H7.5M-7.8 -64H7.8M-7.5 -58H7.5', back: STRIPES },
  shirt: { front: 'M-4 -79L-1.5 -74.5L0 -77.5L1.5 -74.5L4 -79M0 -77V-51', side: 'M4 -78L7 -74' },
  hoodie: {
    front: 'M-6 -78Q0 -71 6 -78M-6.5 -52.5L-4.5 -60H4.5L6.5 -52.5',
    side: 'M-6 -77Q-9.5 -80 -6 -82M-7 -54H7',
    back: 'M-7 -78Q0 -68 7 -78',
  },
  coat: { front: 'M-4 -79L0 -68L4 -79M0 -68V-41', side: 'M5 -75Q3 -60 5 -41' },
};

type TopProps = { kind: Look['top']; tone: Tone; view: 'front' | 'side' | 'back' };

function Top({ kind, tone, view }: TopProps) {
  const shape = kind === 'coat' ? COAT : TORSO;
  const detail = DETAIL[kind][view];
  return (
    <>
      <path className={`o f${tone}`} d={view === 'side' ? shape.side : shape.front} />
      {detail && <path className="dt" d={detail} />}
    </>
  );
}

const shortSleeved = ({ top }: Look): boolean => top === 'tee' || top === 'stripe';

/* ---- Standing, from the front ------------------------------------------------------ */

function StandingArm({ points, look }: { points: Joints; look: Look }) {
  const [shoulder, elbow, hand] = points;
  /** A short sleeve ends partway down the upper arm. */
  const cuff: Point = [(shoulder[0] + elbow[0] * 1.6) / 2.6, (shoulder[1] + elbow[1] * 1.6) / 2.6];
  return (
    <g>
      {shortSleeved(look) ? (
        <>
          <Limb points={points} width={4.6} fill="k" />
          <Limb points={[shoulder, cuff]} width={6.4} fill={look.topTone} />
        </>
      ) : (
        <Limb points={points} width={5.8} fill={look.topTone} />
      )}
      <circle className="o k" cx={hand[0]} cy={hand[1]} r="2.9" />
    </g>
  );
}

function Standing({ look }: { look: Look }) {
  const hair = HAIR[look.hair];
  const hairTone = `o h${look.hairTone}`;
  const bottomTone = `o f${look.bottomTone}`;
  /** Folded, or holding something, so drawn over the body instead of behind it. */
  const armsInFront = look.arms === 'phone' || look.arms === 'cross' || look.arms === 'book';
  const [leftArm, rightArm] = ARMS[look.arms];
  const arms = (
    <>
      <StandingArm points={leftArm} look={look} />
      <StandingArm points={rightArm} look={look} />
    </>
  );
  return (
    <g className="st">
      {hair.behind && <path className={hairTone} d={hair.behind} />}
      {look.bottom === 'pants' ? (
        <path className={bottomTone} d="M-10.3 -52L-11 -5H-2.8L0 -38L2.8 -5H11L10.3 -52Z" />
      ) : (
        <>
          <Limb points={[[-5.5, -34], [-6.2, -5]]} width={5} fill="k" />
          <Limb points={[[5.5, -34], [6.2, -5]]} width={5} fill="k" />
          <path
            className={bottomTone}
            d={
              look.bottom === 'skirt'
                ? 'M-10 -53L-14 -27Q0 -24 14 -27L10 -53Z'
                : 'M-10.3 -52L-11.5 -29H-1.8L0 -39L1.8 -29H11.5L10.3 -52Z'
            }
          />
        </>
      )}
      <path
        className="o sh"
        d="M-11.5 -5.5H-2.8V-1Q-2.8 0 -4 0H-12.5Q-14 0 -13.5 -2ZM11.5 -5.5H2.8V-1Q2.8 0 4 0H12.5Q14 0 13.5 -2Z"
      />
      {!armsInFront && arms}
      <path className="o k" d="M-3.2 -84V-77Q0 -74.5 3.2 -77V-84Z" />
      <Top kind={look.top} tone={look.topTone} view="front" />
      <ellipse className="o k" cy="-89" rx="7.8" ry="9.2" />
      <path className="ey" d="M-3.2 -89.5V-88.3M3.2 -89.5V-88.3" />
      <path className="dt" d="M-2.2 -84.3Q0 -82.9 2.2 -84.3" />
      {hair.beard && <path className={hairTone} d={hair.beard} />}
      {hair.front && <path className={hairTone} d={hair.front} />}
      {look.glasses && <path className="dt" d="M-6 -90.5H-1V-86.8H-6ZM1 -90.5H6V-86.8H1ZM-1 -89.5H1" />}
      {armsInFront && arms}
      {look.arms === 'phone' && (
        <rect className="o f0" x="2" y="-74" width="5" height="8.5" rx="1" transform="rotate(-12 5 -70)" />
      )}
      {look.arms === 'book' && <path className="o f0" d="M-8.5 -66H8.5V-55H-8.5ZM0 -66V-55" />}
    </g>
  );
}

/* ---- Walking or pushing, from the side --------------------------------------------- */

/** Mid-step. crowd.ts takes over as soon as someone moves. */
const MID_STEP = stride(0.7);

function SideLeg({ part, leg, look }: { part: 'l1' | 'l2'; leg: Leg; look: Look }) {
  const pants = look.bottom === 'pants';
  return (
    <g>
      <Limb points={leg.joints} width={pants ? 7 : 5} fill={pants ? look.bottomTone : 'k'} part={part} />
      <path
        className={`o sh ${part}f`}
        d="M-3.5 -1.5H3L7.5 1.5Q9 4 6.5 4H-3.5Z"
        transform={footTransform(leg.foot)}
      />
    </g>
  );
}

type SideArmProps = { part: 'a1' | 'a2'; points: Joints; look: Look };

function SideArm({ part, points, look }: SideArmProps) {
  const [shoulder, elbow, hand] = points;
  const bare = shortSleeved(look);
  return (
    <g>
      <Limb points={points} width={bare ? 4.6 : 5.6} fill={bare ? 'k' : look.topTone} part={part} />
      <circle className={`o k ${part}h`} cx={hand[0].toFixed(1)} cy={hand[1].toFixed(1)} r="2.9" />
      {bare && <Limb points={[shoulder, elbow]} width={6} fill={look.topTone} part={`${part}s`} />}
    </g>
  );
}

function Side({ look }: { look: Look }) {
  const hair = HAIR[look.hair];
  const hairTone = `o h${look.hairTone}`;
  const lean = leanTransform(MID_STEP.lean);
  return (
    <g className="sd">
      <g className="bob">
        <g className="up" transform={lean}>
          <SideArm part="a2" points={MID_STEP.farArm} look={look} />
        </g>
        <SideLeg part="l2" leg={MID_STEP.farLeg} look={look} />
        <SideLeg part="l1" leg={MID_STEP.nearLeg} look={look} />
        <g className="up" transform={lean}>
          {look.bottom !== 'pants' && (
            <path
              className={`o f${look.bottomTone}`}
              d={
                look.bottom === 'skirt'
                  ? 'M-6.5 -53L-11 -28Q0 -25 11 -28L6.5 -53Z'
                  : 'M-7 -53L-8.5 -32H8.5L7 -53Z'
              }
            />
          )}
          <path className="o k" d="M-3.5 -84V-76H3V-83Z" />
          <Top kind={look.top} tone={look.topTone} view="side" />
          <path
            className="o k"
            d="M-7.5 -89Q-7.5 -98.2 .5 -98.2Q8 -98 8.2 -91L10.4 -87.2L8.3 -86.2Q8.5 -80 3 -79.8Q-7 -80 -7.5 -89Z"
          />
          <path className="ey" d="M5 -90V-88.6" />
          {hair.sideBeard && <path className={hairTone} d={hair.sideBeard} />}
          {hair.side && <path className={hairTone} d={hair.side} />}
          {look.glasses && <path className="dt" d="M3 -90.5H7.5V-87H4Q3 -88 3 -90.5M3 -90L-3 -90.5" />}
          <SideArm part="a1" points={MID_STEP.nearArm} look={look} />
        </g>
      </g>
    </g>
  );
}

/* ---- Seated at a desk, from behind --------------------------------------------------- */

function Seated({ look }: { look: Look }) {
  const { back } = HAIR[look.hair];
  return (
    <g className="si">
      <path className={`o f${look.bottomTone}`} d="M-11 -26H11V-17H-11Z" />
      <path className="o f3" d="M-1.8 -18H1.8V-6H-1.8ZM-10.5 -1L-1.5 -7H1.5L10.5 -1V1H-10.5Z" />
      <g transform="translate(0 28)">
        <Limb points={[[-11.5, -71], [-17.5, -60], [-9, -56]]} width={5.8} fill={look.topTone} />
        <Limb points={[[11.5, -71], [17.5, -60], [9, -56]]} width={5.8} fill={look.topTone} />
        <path className="o k" d="M-3.2 -84V-77H3.2V-84Z" />
        {/* A coat would hang past the seat. */}
        <Top kind={look.top === 'coat' ? 'tee' : look.top} tone={look.topTone} view="back" />
        {back.length === 0 && <ellipse className="o k" cy="-90" rx="8" ry="9.5" />}
        {back.map((d) => (
          <path key={d} className={`o h${look.hairTone}`} d={d} />
        ))}
      </g>
      <path
        className="o f3"
        d="M-9.5 -36Q-9.5 -38.5 -7 -38.5H7Q9.5 -38.5 9.5 -36V-26Q9.5 -23.5 7 -23.5H-7Q-9.5 -23.5 -9.5 -26Z"
      />
    </g>
  );
}

/* ---- One person ---------------------------------------------------------------------- */

type PersonProps = {
  /** Picks the look. The same `k` is the same person all over the page. */
  k: number;
  /** Filled in: at the interactive version. */
  on?: boolean;
  pose?: Pose;
  /** The drawings this person will need. Each is a few dozen elements, so ask for no more. */
  views?: readonly Pose[];
  transform?: string;
  /** Where they are in the narrow layout, for a drawing that has two. See layout.ts. */
  narrow?: string;
};

const STAND_AND_WALK: readonly Pose[] = ['st', 'sd'];

export function Person({ k, on, pose = 'st', views = STAND_AND_WALK, transform, narrow }: PersonProps) {
  const look = lookOf(k);
  return (
    <g
      className={cn('bp-p', on && 'on')}
      data-pose={pose}
      transform={transform}
      style={narrow === undefined ? undefined : narrowPlace(narrow)}
    >
      {views.includes('st') && <Standing look={look} />}
      {views.includes('sd') && <Side look={look} />}
      {views.includes('si') && <Seated look={look} />}
    </g>
  );
}
