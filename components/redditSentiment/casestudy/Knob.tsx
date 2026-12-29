'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { noise, type Mix } from '@/content/data/redditSentiment/caseStudy';
import { knobAngle } from './chartMath';
import { EASE, settle } from './ease';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** The knob turns to a new stop in 0.6 s, past it and back, like the gauge needles. */
const TURN_S = 0.6;
const STOPS: readonly Mix[] = [0, 1, 2];
/** Where each stop's label sits around the knob: left, top, right. */
const AREAS = ['l', 't', 'r'] as const;
/** 48 marks around the knob, dark and light in turn. */
const MARKS = Array.from({ length: 48 }, (_, i) => i * 7.5);
const STEP: Partial<Record<string, 1 | -1>> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };

const toMix = (v: number): Mix => (v <= 0 ? 0 : v >= 2 ? 2 : 1);
const nextMix = (m: Mix): Mix => (m === 2 ? 0 : m === 0 ? 1 : 2);
const noop = () => {};

/** The knob's pointer, written straight to the DOM. Under reduced motion it lands at once. */
class Pointer {
  private el: SVGGElement | null = null;
  private ctx: gsap.Context | null = null;
  private tween: gsap.core.Tween | null = null;

  constructor(private angle: number) {}

  attach(el: SVGGElement): void {
    this.el = el;
    this.ctx = gsap.context(noop);
  }

  detach(): void {
    this.ctx?.revert();
    this.ctx = null;
    this.tween = null;
    this.el = null;
  }

  turn(to: number): void {
    this.tween?.kill();
    this.tween = null;
    const from = this.angle;
    const draw = (p: number) => {
      this.angle = from + (to - from) * settle(p);
      this.el?.setAttribute('transform', `rotate(${this.angle.toFixed(2)})`);
    };
    if (prefersReducedMotion() || !this.ctx) {
      draw(1);
      return;
    }
    const o = { p: 0 };
    this.ctx.add(() => {
      this.tween = gsap.to(o, { p: 1, duration: TURN_S, ease: EASE.flat, onUpdate: () => draw(o.p) });
    });
  }
}

type KnobProps = {
  mix: Mix;
  /** The three stops' names: left, top, right. */
  labels: readonly [string, string, string];
  /** Called only when the setting changes. */
  onMix: (mix: Mix) => void;
  /** Any press on the knob (wakes the sound, so a drag can play it). */
  onPress?: () => void;
};

/**
 * The knob that turns down the background noise: three stops 60° apart, 48
 * marks, three lamps and a brushed metal cap. Press it for the next stop,
 * drag around it, use the arrow keys, or press a label.
 */
export function Knob({ mix, labels, onMix, onPress }: KnobProps) {
  const needle = useRef<SVGGElement>(null);
  const [first] = useState(() => knobAngle(mix));
  const [pointer] = useState(() => new Pointer(first));

  useIsoLayoutEffect(() => {
    const el = needle.current;
    if (!el) return;
    pointer.attach(el);
    return () => pointer.detach();
  }, [pointer]);

  const was = useRef(mix);
  useIsoLayoutEffect(() => {
    if (was.current === mix) return;
    was.current = mix;
    pointer.turn(knobAngle(mix));
  }, [pointer, mix]);

  const go = (m: number) => {
    const next = toMix(m);
    if (next !== mix) onMix(next);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = STEP[e.key];
    if (step) {
      e.preventDefault();
      go(mix + step);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onMix(nextMix(mix));
    }
  };

  // A press without moving goes to the next stop. Dragging around the knob
  // points it at the nearest stop. A finger has to start sideways: up and down
  // scrolls the page (`touch-action` in casestudy.css).
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    onPress?.();
    const k = e.currentTarget;
    const r = k.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const x0 = e.clientX;
    const y0 = e.clientY;
    k.setPointerCapture(e.pointerId);
    const isFinger = e.pointerType === 'touch';
    let moved = false;
    let turning = false;
    let now = mix;
    const stopAt = (v: PointerEvent): Mix => {
      const a = (Math.atan2(v.clientX - cx, cy - v.clientY) * 180) / Math.PI;
      return a < -20 ? 0 : a > 20 ? 2 : 1;
    };
    const move = (v: PointerEvent) => {
      const dx = Math.abs(v.clientX - x0);
      const dy = Math.abs(v.clientY - y0);
      if (Math.hypot(dx, dy) > 6) moved = true;
      if (moved && (!isFinger || dx > dy)) turning = true;
      if (!turning || Math.hypot(v.clientX - cx, v.clientY - cy) <= 14) return;
      const m = stopAt(v);
      if (m === now) return;
      now = m;
      onMix(m);
    };
    const up = (v: PointerEvent) => {
      k.removeEventListener('pointermove', move);
      k.removeEventListener('pointerup', up);
      k.removeEventListener('pointercancel', up);
      if (!moved && v.type === 'pointerup') onMix(nextMix(mix));
    };
    k.addEventListener('pointermove', move);
    k.addEventListener('pointerup', up);
    k.addEventListener('pointercancel', up);
  };

  return (
    <div className="rs-dial" role="group" aria-label={noise.knob.group}>
      {labels.map((t, i) => (
        <button
          key={i}
          type="button"
          className="rs-stop"
          style={{ gridArea: AREAS[i] }}
          aria-pressed={mix === i}
          onClick={() => go(i)}
        >
          {t}
        </button>
      ))}
      <div
        className="rs-knob"
        role="slider"
        tabIndex={0}
        aria-label={noise.knob.label}
        aria-valuemin={0}
        aria-valuemax={2}
        aria-valuenow={mix}
        aria-valuetext={labels[mix]}
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
      >
        <svg viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">
          {STOPS.map((s) => (
            <g key={s} transform={`rotate(${knobAngle(s)})`}>
              <circle className="rs-lamp" cy="-91" r="11" fill="#ff5d7a" opacity={mix === s ? 0.4 : 0} />
              <circle className="rs-lamp" cy="-91" r="5.5" fill={mix === s ? '#ffd0d8' : '#50505c'} />
            </g>
          ))}
          <circle r="79" fill="#000" />
          {MARKS.map((a, i) => (
            <path
              key={a}
              d="M0 -77V-68"
              transform={`rotate(${a.toFixed(1)})`}
              stroke={i % 2 ? '#d9d9e2' : '#5b5b68'}
              strokeWidth="4.6"
            />
          ))}
          <circle r="67" fill="#0b0b10" />
        </svg>
        <i className="rs-cap" aria-hidden="true" />
        <svg viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">
          <g ref={needle} transform={`rotate(${first})`}>
            <path d="M0 -49V-24" stroke="#000" strokeWidth="13" strokeLinecap="round" />
            <path d="M0 -49V-24" stroke="#ff5d7a" strokeWidth="7" strokeLinecap="round" />
          </g>
        </svg>
      </div>
    </div>
  );
}
