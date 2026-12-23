'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { closing } from '@/content/data/redditSentiment/caseStudy';
import { flickerOn } from './Neon';
import { playOnce } from './scrollTrigger';

/**
 * Lights the closing sign. It flickers on once when it reaches the draw line,
 * waiting at 12% under `.rs-cs.anim-ok .rs-flick:not(.on)` until then.
 * Switching it off (`.rs-off`: grey, no glow) is instant and cancels an
 * arrival still to come; switching it back on flickers it again, replacing
 * any flicker still running. This class owns the sign's `on` and `rs-off`
 * classes, so React's className for it never changes and never wipes them.
 * Tweens live in a `gsap.context()` that `detach()` reverts.
 */
class SignSwitch {
  private el: HTMLElement | null = null;
  private ctx: gsap.Context | null = null;
  private stopTrigger: (() => void) | null = null;
  private flicker: gsap.core.Tween | null = null;

  attach(el: HTMLElement): void {
    this.el = el;
    this.ctx = gsap.context(() => {});
    // Without motion there is no waiting state: it's simply lit.
    if (prefersReducedMotion()) return;
    this.stopTrigger = playOnce(el, 'draw', () => this.light(0.1));
  }

  detach(): void {
    this.cancel();
    this.ctx?.revert();
    this.ctx = null;
    this.el?.style.removeProperty('opacity');
    this.el = null;
  }

  /** Flickers on like a tube catching, after `wait` seconds. */
  light(wait: number): void {
    const el = this.el;
    const ctx = this.ctx;
    if (!el || !ctx) return;
    this.cancel();
    el.classList.remove('rs-off');
    ctx.add(() => {
      this.flicker = flickerOn(
        (lit) => {
          el.style.opacity = lit ? '1' : '0.1';
        },
        { wait, done: () => this.finish() },
      );
    });
  }

  /** Off at once. */
  off(): void {
    this.cancel();
    this.finish();
    this.el?.classList.add('rs-off');
  }

  private cancel(): void {
    this.stopTrigger?.();
    this.stopTrigger = null;
    this.flicker?.kill();
    this.flicker = null;
  }

  private finish(): void {
    this.flicker = null;
    this.el?.classList.add('on');
    this.el?.style.removeProperty('opacity');
  }
}

/**
 * Section 10, the closing sign: the finding as a pink neon sign, with a pull
 * chain on the right that switches it off and on. The text and links under
 * it are rendered by the page.
 */
export function ClosingSign() {
  const [on, setOn] = useState(true);
  const [sign] = useState(() => new SignSwitch());
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    sign.attach(el);
    return () => sign.detach();
  }, [sign]);

  const pull = () => {
    if (on) sign.off();
    else sign.light(0);
    setOn(!on);
  };

  return (
    <>
      <button type="button" className="rs-chain" onClick={pull} aria-label={on ? closing.pullOff : closing.pullOn}>
        <svg viewBox="0 0 44 200" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
          <path d="M22 -400V160" fill="none" stroke="#c9c9d6" strokeWidth="5" strokeLinecap="round" strokeDasharray="0 9.5" />
          <path d="M22 158L33 190H11Z" fill="#c9c9d6" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      </button>
      <h2 ref={ref} id="rs-end" className="rs-neon rs-flick rs-sc rs-sign">
        {closing.sign}
      </h2>
    </>
  );
}
