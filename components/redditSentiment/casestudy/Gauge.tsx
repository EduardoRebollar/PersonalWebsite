'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { cn } from '@/lib/cn';
import { prefersReducedMotion } from '@/lib/motion';
import { EASE } from './ease';
import { flickerOn } from './Neon';
import { playOnce } from './scrollTrigger';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/* ---- The face ------------------------------------------------------------------ */

/** The full scale runs from −56° to 56°. */
const FULL = 56;
/** The window the face shows through: an arch with rounded lower corners. */
const WINDOW = 'M-176 40V-62A176 136 0 0 1 176 -62V40Q176 52 164 52H-164Q-176 52 -176 40Z';
const NEEDLE = 'M-4.200 0L-1.300 -112L0 -139L1.300 -112L4.200 0Z';
const TIP = 'M-1.900 -92L-1.300 -112L0 -139L1.300 -112L1.900 -92Z';
/** Where the printed numbers sit, left to right. Three numbers use the ends and the middle. */
const NUMBER_AT = [
  [-132.6, -83.0],
  [-75.1, -134.8],
  [0, -153.5],
  [75.1, -134.8],
  [132.6, -83.0],
] as const;
const INK = '#1a1005';

const f1 = (v: number) => v.toFixed(1);
const rad = (deg: number) => (deg * Math.PI) / 180;
/** A point `r` from the pivot, `deg` from straight up. */
const at = (r: number, deg: number) => `${f1(r * Math.sin(rad(deg)))} ${f1(-r * Math.cos(rad(deg)))}`;
const tick = (inner: number, outer: number, deg: number) => `M${at(outer, deg)}L${at(inner, deg)}`;
const arc = (r: number, from: number, to: number) => `M${at(r, from)}A${r} ${r} 0 0 1 ${at(r, to)}`;

/** Long marks every 28°; short ones every 5.6° between them. */
const MAJOR = [-56, -28, 0, 28, 56].map((d) => tick(107, 141, d));
const MINOR = Array.from({ length: 21 }, (_, i) => -56 + i * 5.6)
  .filter((_, i) => i % 5 !== 0)
  .map((d) => tick(114, 124, d));

type Lamp = { label: string; color: string };

/** Everything that differs between the two meters. */
export type GaugeFace = {
  /** Prefix for the SVG ids, which are shared across the page: `rs-moodc`… */
  id: 'mood' | 'luck';
  /** Printed in script on the dark band. */
  name: string;
  /** Colored bands along the scale, in degrees. */
  bands: readonly { from: number; to: number; color: string }[];
  /** Printed numbers, left to right: three or five. */
  scale: readonly string[];
  /** The lamps, left and right. */
  low: Lamp;
  high: Lamp;
  /** Where the needle waits until the meter arrives. */
  rest: number;
  /** The number beside the meter while the needle swings, read from its angle. */
  reading: (angle: number) => string;
};

/* ---- The needle ------------------------------------------------------------- */

/** How long the needle takes to settle, in seconds. */
const SWING_S = 1.3;
/** Swings past its mark and settles. */
const settle = (p: number): number => (p >= 1 ? 1 : 1 - Math.exp(-6 * p) * Math.cos(11 * p));
/** The shade over the face: out before the meter arrives, half-lit while the bulb catches. */
const SHADE = { out: '0.82', catching: '0.7', lit: '0' } as const;

const noop = () => {};

/**
 * Moves one meter: the needle (and its shadow) swings past its mark and
 * settles, the number beside it rolls along with the needle and lands on the
 * exact value, and the bulb behind the face flickers on the first time the
 * meter arrives. GSAP tweens inside one gsap.context(), written straight to
 * the DOM. Under reduced motion everything lands at once.
 */
class Dial {
  private svg: SVGSVGElement | null = null;
  private num: HTMLElement | null = null;
  private ctx: gsap.Context | null = null;
  private tween: gsap.core.Tween | null = null;
  private angle: number;

  constructor(
    private readonly face: GaugeFace,
    angle: number,
  ) {
    this.angle = angle;
  }

  attach(svg: SVGSVGElement, num: HTMLElement): void {
    this.svg = svg;
    this.num = num;
    this.ctx = gsap.context(noop);
  }

  detach(): void {
    this.ctx?.revert();
    this.ctx = null;
    this.tween = null;
    this.svg = null;
    this.num = null;
  }

  /** Before the meter arrives: the needle rests, the number reads the rest, the bulb is out. */
  waitForArrival(): void {
    this.point(this.face.rest);
    this.write(this.face.reading(this.face.rest));
    this.shade(SHADE.out);
  }

  /** The meter arrives: the bulb flickers on while the needle swings to `to`. */
  arrive(to: number, value: string): void {
    this.ctx?.add(() => flickerOn((lit) => this.shade(lit ? SHADE.lit : SHADE.catching)));
    this.swing(to, value);
  }

  /** Swing from wherever the needle is to `to`, landing the number on `value`. */
  swing(to: number, value: string, dur = SWING_S): void {
    this.tween?.kill();
    this.tween = null;
    const from = this.angle;
    const draw = (p: number) => {
      const a = from + (to - from) * settle(p);
      this.point(a);
      this.write(p >= 1 ? value : this.face.reading(a));
    };
    if (prefersReducedMotion() || !this.ctx) {
      draw(1);
      return;
    }
    const o = { p: 0 };
    this.ctx.add(() => {
      this.tween = gsap.to(o, { p: 1, duration: dur, ease: EASE.flat, onUpdate: () => draw(o.p) });
    });
  }

  private point(a: number): void {
    this.angle = a;
    const t = `rotate(${a.toFixed(2)})`;
    this.svg?.querySelectorAll('[data-needle]').forEach((e) => e.setAttribute('transform', t));
  }

  private write(s: string): void {
    if (this.num && this.num.textContent !== s) this.num.textContent = s;
  }

  private shade(o: string): void {
    this.svg?.querySelector('[data-shade]')?.setAttribute('opacity', o);
  }
}

/* ---- The meter ------------------------------------------------------------------ */

type GaugeProps = {
  face: GaugeFace;
  /** Where the needle settles, in degrees (see `moodAngle()` / `chanceAngle()`). */
  angle: number;
  /** The number beside the meter once the needle settles. */
  value: string;
  /** Which lamp is on. */
  lit: 'low' | 'high' | null;
  /** Classes for the number (its glow). */
  numClassName?: string;
  /** Beside the number: the reading in words, in an aria-live region. */
  children: ReactNode;
};

/**
 * One meter, used for the mood (Sound check) and for luck (the noise board):
 * chrome frame, warm glass, printed scale, a needle with a red tip, two lamps,
 * and the number beside it. The face is decoration (aria-hidden); the
 * reading is in `children`. The needle and number swing in once the meter
 * reaches the draw line, and again whenever `angle` changes.
 *
 * The needle, the number and the bulb's shade are written by a Dial; React
 * renders their first frame only, so a re-render never fights a swing.
 */
export function Gauge({ face, angle, value, lit, numClassName, children }: GaugeProps) {
  const svg = useRef<SVGSVGElement>(null);
  const num = useRef<HTMLParagraphElement>(null);
  const [first] = useState(() => ({ angle, value }));
  const [dial] = useState(() => new Dial(face, angle));

  // Latest target, for the arrival (which fires later, from an observer).
  const target = useRef({ angle, value });
  useIsoLayoutEffect(() => {
    target.current = { angle, value };
  });

  useIsoLayoutEffect(() => {
    const s = svg.current;
    const n = num.current;
    if (!s || !n) return;
    dial.attach(s, n);
    if (prefersReducedMotion()) return () => dial.detach();
    dial.waitForArrival();
    const stop = playOnce(s, 'draw', () => dial.arrive(target.current.angle, target.current.value));
    return () => {
      stop();
      dial.detach();
    };
  }, [dial]);

  // A new reading: swing from wherever the needle is.
  const was = useRef<string | null>(null);
  useIsoLayoutEffect(() => {
    const now = `${angle} ${value}`;
    const before = was.current;
    was.current = now;
    if (before === null || before === now) return;
    dial.swing(angle, value);
  }, [dial, angle, value]);

  const id = (k: string) => `rs-${face.id}${k}`;
  const url = (k: string) => `url(#${id(k)})`;
  const needle = `rotate(${first.angle.toFixed(2)})`;
  const spots = face.scale.length === 3 ? [0, 2, 4] : [0, 1, 2, 3, 4];

  return (
    <>
      <svg ref={svg} className="rs-vu" viewBox="-200 -222 400 300" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={id('c')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" />
            <stop offset=".22" stopColor="#8f8f9c" />
            <stop offset=".45" stopColor="#f6f6fb" />
            <stop offset=".68" stopColor="#73737f" />
            <stop offset="1" stopColor="#e4e4ec" />
          </linearGradient>
          <radialGradient id={id('f')} gradientUnits="userSpaceOnUse" cx="0" cy="-48" r="205">
            <stop offset="0" stopColor="#fffdf0" />
            <stop offset=".45" stopColor="#ffefbf" />
            <stop offset=".82" stopColor="#ffd27a" />
            <stop offset="1" stopColor="#e89a35" />
          </radialGradient>
          <linearGradient id={id('k')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3b3b47" />
            <stop offset=".5" stopColor="#17171e" />
            <stop offset="1" stopColor="#050507" />
          </linearGradient>
          <linearGradient id={id('g')} x1="0" y1="0" x2=".7" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".62" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <clipPath id={id('w')}>
            <path d={WINDOW} />
          </clipPath>
        </defs>
        <path d={WINDOW} fill="none" stroke={url('c')} strokeWidth="26" strokeLinejoin="round" />
        <path d={WINDOW} fill="none" stroke="#000" strokeWidth="8" strokeLinejoin="round" />
        <g clipPath={url('w')}>
          <rect x="-180" y="-202" width="360" height="260" fill={url('f')} />
          {face.bands.map((b) => (
            <path key={b.from} d={arc(133, b.from, b.to)} fill="none" stroke={b.color} strokeWidth="13" />
          ))}
          <path d={arc(124, -FULL, FULL)} fill="none" stroke={INK} strokeWidth="2.5" />
          {MINOR.map((d) => (
            <path key={d} d={d} stroke={INK} strokeWidth="2" />
          ))}
          {MAJOR.map((d) => (
            <path key={d} d={d} stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          ))}
          {face.scale.map((t, i) => {
            const [x, y] = NUMBER_AT[spots[i] ?? 2] ?? NUMBER_AT[2];
            return (
              <text key={t} x={x} y={y} textAnchor="middle" fontSize="19" fontWeight="600" fill={INK}>
                {t}
              </text>
            );
          })}
          <g transform="translate(6 7)" opacity=".2">
            <g data-needle="" transform={needle}>
              <path d={NEEDLE} fill="#5a2c00" />
            </g>
          </g>
          <g data-needle="" transform={needle}>
            <path d={NEEDLE} fill={INK} />
            <path d={TIP} fill="#e0103a" stroke="#e0103a" strokeWidth="1.5" />
          </g>
          <circle r="27" fill={url('c')} stroke="#000" strokeWidth="3" />
          <path d="M-180 -6Q-60 -20 0 -20T180 -6V60H-180Z" fill={url('k')} />
          <path d="M-180 -6Q-60 -20 0 -20T180 -6" fill="none" stroke="#d9d9e2" strokeWidth="2.5" />
          <text y="27" textAnchor="middle" className="rs-vu-name" fontSize="38" fill="#fff1cf">
            {face.name}
          </text>
          <path d="M-180 -210H60C-20 -170 -110 -96 -180 24Z" fill={url('g')} opacity=".3" />
          <rect data-shade="" x="-180" y="-202" width="360" height="260" fill="#000" opacity="0" />
        </g>
        <GaugeLamp lamp={face.low} on={lit === 'low'} side={-1} />
        <GaugeLamp lamp={face.high} on={lit === 'high'} side={1} />
      </svg>
      <div className="rs-out">
        <p ref={num} className={cn('rs-num', numClassName)} aria-hidden="true">
          {first.value}
        </p>
        {children}
      </div>
    </>
  );
}

/** A lamp in the dark band, with its word: left (`side` −1) or right (1). */
function GaugeLamp({ lamp, on, side }: { lamp: Lamp; on: boolean; side: -1 | 1 }) {
  const x = 154 * side;
  return (
    <g>
      <circle cx={x} cy="20" r="10.5" fill="#000" stroke="#9a9aa7" strokeWidth="2.5" />
      <circle className="rs-lamp" cx={x} cy="20" r="16" fill={lamp.color} opacity={on ? 0.35 : 0} />
      <circle className="rs-lamp" cx={x} cy="20" r="7" fill={lamp.color} opacity={on ? 1 : 0.12} />
      <circle cx={x - 2.5} cy="17" r="2" fill="#fff" opacity=".7" />
      <text
        x={130 * side}
        y="26"
        textAnchor={side < 0 ? 'start' : 'end'}
        fontSize="17"
        fontWeight="500"
        fill="#fff"
      >
        {lamp.label}
      </text>
    </g>
  );
}
