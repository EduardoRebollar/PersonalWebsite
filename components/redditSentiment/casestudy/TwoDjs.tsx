'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { djs } from '@/content/data/redditSentiment/caseStudy';
import { robertaBands, vaderBands } from '@/content/data/redditSentiment/records';
import { prefersReducedMotion } from '@/lib/motion';
import { EASE } from './ease';
import { MarkedText } from './MarkedText';
import { Reveal } from './Reveal';
import { playOnce } from './scrollTrigger';

/** Bars are drawn out of 262 posts, just over the tallest band (259). */
const FULL = 262;
/** The equalizer rises in 1.1 s, waits 0.9 s, then slides to RoBERTa by itself. */
const RISE_S = 1.1;
const WAIT_S = 0.9;
/** The keys slide the crossfader across in 0.8 s. */
const SLIDE_S = 0.8;
/** VADER is pink, RoBERTa blue; bar colors blend between them. */
const PINK = [255, 93, 122] as const;
const BLUE = [91, 140, 255] as const;

/** Column i's height with the crossfader at f (0 is VADER, 1 is RoBERTa). */
function height(i: number, f: number): string {
  const v = vaderBands[i] ?? 0;
  const r = robertaBands[i] ?? 0;
  return `scaleY(${Math.max(0.02, (v + (r - v) * f) / FULL).toFixed(3)})`;
}

/** The bars' color with the crossfader at f. */
function tint(f: number): string {
  return `rgb(${PINK.map((c, k) => Math.round(c + ((BLUE[k] ?? c) - c) * f)).join(',')})`;
}

/**
 * Drives the equalizer: the crossfader's position lives here, not in React
 * state, and every change writes the 30 bars and the slider straight to the
 * DOM. React hears only when the fader crosses the middle (`onSide`), since
 * that changes the keys and the sentence. Tweens live in a `gsap.context()`
 * that `detach()` reverts. Under reduced motion everything lands at once.
 */
class Crossfader {
  private eq: HTMLElement | null = null;
  private bars: HTMLElement[] = [];
  private input: HTMLInputElement | null = null;
  private ctx: gsap.Context | null = null;
  private stopTrigger: (() => void) | null = null;
  private slider: gsap.core.Tween | null = null;
  private readonly at = { f: 0 };
  private ro = false;
  private touched = false;
  private arrived = false;

  constructor(private readonly onSide: (ro: boolean) => void) {}

  attach(eq: HTMLElement, input: HTMLInputElement): void {
    this.eq = eq;
    this.bars = Array.from(eq.querySelectorAll<HTMLElement>('i'));
    this.input = input;
    this.ctx = gsap.context(() => {});
  }

  detach(): void {
    this.stopTrigger?.();
    this.stopTrigger = null;
    this.ctx?.revert();
    this.ctx = null;
    this.slider = null;
    this.eq = null;
    this.bars = [];
    this.input = null;
  }

  /** Rises once the equalizer reaches the draw line. Without motion it's already up. */
  waitForArrival(): void {
    const eq = this.eq;
    if (!eq || prefersReducedMotion()) {
      this.arrived = true;
      return;
    }
    this.stopTrigger = playOnce(eq, 'draw', () => this.arrive());
  }

  /** The reader moved it: no slide by itself, and the rise plays now if it hasn't. */
  touch(): void {
    this.touched = true;
    if (!this.arrived) this.arrive();
  }

  /** Jumps to f, as the slider does while dragged. */
  set(f: number): void {
    this.slider?.kill();
    this.slider = null;
    this.at.f = f;
    this.draw();
  }

  /** Glides to f, as the two keys do. */
  slide(f: number): void {
    const ctx = this.ctx;
    if (!ctx || prefersReducedMotion()) {
      this.set(f);
      return;
    }
    this.slider?.kill();
    ctx.add(() => {
      this.slider = gsap.to(this.at, {
        f,
        duration: SLIDE_S,
        ease: EASE.io,
        onUpdate: () => this.draw(),
        onComplete: () => {
          this.slider = null;
        },
      });
    });
  }

  private arrive(): void {
    this.stopTrigger?.();
    this.stopTrigger = null;
    if (this.arrived) return;
    this.arrived = true;
    const eq = this.eq;
    const ctx = this.ctx;
    if (!eq || !ctx) return;
    const rise = (p: number) => {
      eq.style.transform = p >= 1 ? '' : `scaleY(${p.toFixed(3)})`;
    };
    // Hold it flat inline, then lift the CSS pre-state.
    rise(0);
    eq.classList.add('in');
    ctx.add(() => {
      const o = { p: 0 };
      gsap
        .timeline()
        .to(o, { p: 1, duration: RISE_S, ease: EASE.out, onUpdate: () => rise(o.p) })
        .call(
          () => {
            if (!this.touched) this.slide(1);
          },
          undefined,
          `+=${WAIT_S}`,
        );
    });
  }

  private draw(): void {
    const f = this.at.f;
    const color = tint(f);
    this.bars.forEach((b, i) => {
      b.style.transform = height(i, f);
      b.style.background = color;
    });
    if (this.input) this.input.value = String(Math.round(f * 100));
    const ro = f >= 0.5;
    if (ro !== this.ro) {
      this.ro = ro;
      this.onSide(ro);
    }
  }
}

/**
 * Section 7, "Two DJs, one stack of posts": how VADER and RoBERTa scored the
 * same posts, as a 30-band equalizer from very gloomy to very happy, with a
 * crossfader between the two. Bars and colors blend as it moves; the
 * sentence underneath changes at the halfway point. The server renders
 * VADER's bars, the finished state without JavaScript or motion.
 */
export function TwoDjs() {
  const [ro, setRo] = useState(false);
  const [fader] = useState(() => new Crossfader(setRo));
  // React draws the first frame once; after that the Crossfader owns the bars.
  const [first] = useState(() =>
    vaderBands.map((_, i): CSSProperties => ({ transform: height(i, 0), background: tint(0) })),
  );
  const eqRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const eq = eqRef.current;
    const input = inputRef.current;
    if (!eq || !input) return;
    fader.attach(eq, input);
    fader.waitForArrival();
    return () => fader.detach();
  }, [fader]);

  const go = (f: number) => {
    fader.touch();
    fader.slide(f);
  };

  return (
    <>
      <div ref={eqRef} className="rs-eq" role="img" aria-label={ro ? djs.label.roberta : djs.label.vader}>
        {first.map((look, i) => (
          <div key={i}>
            <i style={look} />
          </div>
        ))}
      </div>
      <div className="rs-eq-axis rs-dim">
        {djs.axis.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <div className="rs-walk rs-walk--djs">
        <button type="button" className="rs-key" aria-pressed={!ro} onClick={() => go(0)}>
          {djs.keys.vader}
        </button>
        <input
          ref={inputRef}
          type="range"
          className="rs-range rs-range--rev"
          min={0}
          max={100}
          step={1}
          defaultValue={0}
          onChange={(e) => {
            fader.touch();
            fader.set(Number(e.currentTarget.value) / 100);
          }}
          aria-label={djs.fader}
        />
        <button type="button" className="rs-key rs-key--blue" aria-pressed={ro} onClick={() => go(1)}>
          {djs.keys.roberta}
        </button>
      </div>
      <Reveal as="div" soft className="rs-eq-foot">
        <p className="rs-eq-says" aria-live="polite">
          {ro ? djs.roberta : djs.vader}
        </p>
        <p className="rs-dim">
          <MarkedText text={djs.note} />
        </p>
      </Reveal>
    </>
  );
}
