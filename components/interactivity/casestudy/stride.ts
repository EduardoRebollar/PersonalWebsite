/* =============================================================================
   How a person stands and walks, as pure functions, so the server can draw
   people where they come to rest without loading GSAP. crowd.ts moves them
   after that. A person is 100 units tall with the feet at 0,0.
   ========================================================================== */

export type Point = readonly [x: number, y: number];
/** Which drawing shows: `st` standing, `sd` from the side (walking or pushing), `si` seated, from behind. */
export type Pose = 'st' | 'sd' | 'si';
/** The side view faces right. -1 mirrors it. */
export type Facing = 1 | -1;

/** Distance walked per radian of stride, for a person drawn at full size. */
export const STRIDE = 14.5;

const HIP: Point = [0, -51];
const SHOULDER: Point = [1, -72];
const THIGH = 23;
const SHIN = 23.5;
const UPPER_ARM = 13.5;
const FOREARM = 13;

/** A limb: shoulder, elbow and hand, or hip, knee and ankle. */
export type Joints = readonly [Point, Point, Point];
export type Leg = { joints: Joints; foot: { at: Point; degrees: number } };
export type Stride = {
  /** The leg and arm nearer to us, then the ones behind the body. */
  nearLeg: Leg;
  farLeg: Leg;
  nearArm: Joints;
  farArm: Joints;
  /** How far the body leans forward, in degrees, and how far it has dipped. */
  lean: number;
  dip: number;
};

/** The far end of a limb. An angle of 0 hangs straight down; a positive one swings forward. */
const reach = ([x, y]: Point, length: number, angle: number): Point => [
  x + length * Math.sin(angle),
  y + length * Math.cos(angle),
];

function leg(phase: number, pushing: boolean): Leg {
  const thigh = (pushing ? 0.34 : 0.5) * Math.sin(phase) - (pushing ? 0.36 : 0);
  const bend = Math.max(0, Math.sin(phase + 1.9)) * (pushing ? 0.5 : 0.95) + (pushing ? 0.12 : 0.05);
  const shin = thigh - bend;
  const knee = reach(HIP, THIGH, thigh);
  const ankle = reach(knee, SHIN, shin);
  return {
    joints: [HIP, knee, ankle],
    foot: { at: ankle, degrees: ((-shin * 180) / Math.PI) * 0.8 },
  };
}

function swingingArm(phase: number): Joints {
  const upper = 0.52 * Math.sin(phase);
  const elbow = reach(SHOULDER, UPPER_ARM, upper);
  return [SHOULDER, elbow, reach(elbow, FOREARM, upper + 0.42)];
}

/** Side-view joints for a moment in a stride. `pushing` leans the body and both hands into a wall. */
export function stride(phase: number, pushing = false): Stride {
  return {
    nearLeg: leg(phase, pushing),
    farLeg: leg(phase + Math.PI, pushing),
    nearArm: pushing ? [SHOULDER, [11, -65], [21, -71]] : swingingArm(phase + Math.PI),
    farArm: pushing ? [SHOULDER, [11, -72], [21, -79]] : swingingArm(phase),
    lean: pushing ? 17 : 3,
    dip: pushing ? 0 : 0.8 - Math.abs(Math.cos(phase)) * 1.4,
  };
}

/* ---- As SVG attributes --------------------------------------------------------- */

export const limbPath = (points: readonly Point[]): string =>
  `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;

export const footTransform = ({ at: [x, y], degrees }: Leg['foot']): string =>
  `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${degrees.toFixed(0)})`;

export const leanTransform = (degrees: number): string => `rotate(${degrees} ${HIP[0]} ${HIP[1]})`;

/** Stands a person on the plan, at `size` times full size. */
export const placeTransform = ([x, y]: Point, size: number, facing: Facing = 1): string =>
  `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${size * facing} ${size})`;

/** The same place for a stylesheet, where lengths have units. */
export const placeStyle = ([x, y]: Point, size: number, facing: Facing = 1): string =>
  `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${size * facing}, ${size})`;
