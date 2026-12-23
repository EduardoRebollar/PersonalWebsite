'use client';

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { gsap } from 'gsap';
import { cn } from '@/lib/cn';
import { prefersReducedMotion } from '@/lib/motion';
import {
  backText,
  companyName,
  crate,
  crateText,
  lpLabel,
  logos,
  sleeveText,
} from '@/content/data/redditSentiment/caseStudy';
import { longPlayers, postCounts } from '@/content/data/redditSentiment/records';
import { EASE } from './ease';
import { playOnce } from './scrollTrigger';

/** The crate opens on Amazon. */
const FIRST = 5;
const LAST = postCounts.length - 1;
/** Past this many steps from the front, an LP is hidden. */
const SHOWN = 7;
/** Only the front LP and this many on each side take Tab; the slider covers the rest. */
const TABBABLE = 3;
/** Dragging sideways moves one LP per 62 px, once the pointer has gone 12 px. */
const STEP_PX = 62;
const DRAG_PX = 12;
/** A drag swallows the click that ends it, for this long. */
const CLICK_GUARD_MS = 60;
/** The crate slides in from the right when it arrives. */
const SLIDE_S = 1.2;

const clamp = (n: number) => Math.max(0, Math.min(LAST, n));

/** The crate part-way in: p = 0 is 60% to the right and invisible, 1 is in place. */
function slideIn(el: HTMLElement, p: number): void {
  el.style.opacity = p >= 1 ? '' : String(Math.min(1, p * 2));
  el.style.transform = p >= 1 ? '' : `translateX(${(60 * (1 - p)).toFixed(2)}%)`;
}

const width = (part: number, total: number): string => `${((part / total) * 100).toFixed(1)}%`;

/**
 * Section 6, "Dig through the crate": the 23 companies as LPs in a wooden
 * crate, most talked about first. The picked LP faces forward and the rest
 * lean away on both sides; pressing the front one turns it over to show how
 * Reddit felt about it and what its stock did next.
 *
 * Each LP's place is two custom properties (`--a` steps from the front, `--g`
 * the side), and the CSS turns them into a transform, so the small-screen
 * spacing is a media query and moves between LPs are a 0.62 s transition.
 * Pick an LP by pressing it, dragging sideways, the arrow keys or the slider.
 */
export function Crate() {
  const [picked, setPicked] = useState(FIRST);
  const [turned, setTurned] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  /** True just after a drag, so the click that ends it doesn't pick an LP. */
  const dragged = useRef(false);
  /** Removes the listeners of a drag in progress. */
  const endDrag = useRef<(() => void) | null>(null);

  const pick = (n: number) => {
    setPicked(clamp(n));
    setTurned(false);
  };

  // Slides in from the right once, when the crate reaches the draw line. The
  // hidden state lives under `.rs-cs.anim-ok .rs-crate:not(.in)`.
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {});
    const stop = playOnce(el, 'draw', () => {
      slideIn(el, 0);
      el.classList.add('in');
      ctx.add(() => {
        const o = { p: 0 };
        gsap.to(o, { p: 1, duration: SLIDE_S, ease: EASE.out, onUpdate: () => slideIn(el, o.p) });
      });
    });
    return () => {
      stop();
      ctx.revert();
    };
  }, []);

  useEffect(() => () => endDrag.current?.(), []);

  const grab = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    endDrag.current?.();
    const x0 = e.clientX;
    const from = picked;
    let shown = picked;
    let far = false;
    const move = (m: PointerEvent) => {
      const dx = m.clientX - x0;
      if (Math.abs(dx) > DRAG_PX) far = true;
      if (!far) return;
      const n = clamp(from - Math.round(dx / STEP_PX));
      if (n === shown) return;
      shown = n;
      pick(n);
    };
    function stop() {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      endDrag.current = null;
    }
    function up() {
      stop();
      dragged.current = far;
      window.setTimeout(() => {
        dragged.current = false;
      }, CLICK_GUARD_MS);
    }
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    endDrag.current = stop;
  };

  const front = postCounts[picked] ?? postCounts[FIRST]!;
  const frontLp = longPlayers.find((x) => x.ticker === front.ticker);

  return (
    <>
      <div ref={ref} className="rs-crate" onPointerDown={grab}>
        {postCounts.map((c, i) => {
          const k = i - picked;
          const a = Math.abs(k);
          const lp = longPlayers.find((x) => x.ticker === c.ticker);
          const logo = logos[c.ticker];
          return (
            <button
              key={c.ticker}
              type="button"
              className={cn(
                'rs-lp',
                k === 0 && 'rs-lp--front',
                k === 0 && turned && 'rs-lp--back',
                a > SHOWN && 'rs-lp--gone',
              )}
              style={{ '--a': a, '--g': Math.sign(k) } as CSSProperties}
              tabIndex={a > TABBABLE ? -1 : 0}
              aria-label={lpLabel(c.ticker, c.total, k === 0, turned)}
              onClick={() => {
                if (dragged.current) return;
                if (k) pick(i);
                else setTurned((t) => !t);
              }}
            >
              <span>
                <svg viewBox="0 0 200 200" aria-hidden="true">
                  <use href={`#rs-cover-${c.ticker}`} width="200" height="200" />
                </svg>
                {logo && (
                  <span className="rs-logo">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a small local file on a cover; next/image would need fixed sizes for every logo. */}
                    <img src={logo} alt="" loading="lazy" decoding="async" draggable={false} />
                  </span>
                )}
              </span>
              <span className="rs-lp-bk">
                <b className="rs-script">{companyName[c.ticker]}</b>
                <span className="rs-bars rs-n">
                  <span>{crate.bars.happy}</span>
                  <i style={{ width: width(c.happy, c.total), background: '#ff5d7a' }} />
                  <span>{c.happy}</span>
                  <span>{crate.bars.neutral}</span>
                  <i style={{ width: width(c.neutral, c.total), background: '#8d8d99' }} />
                  <span>{c.neutral}</span>
                  <span>{crate.bars.gloomy}</span>
                  <i style={{ width: width(c.gloomy, c.total), background: '#3f74ff' }} />
                  <span>{c.gloomy}</span>
                </span>
                {lp && <span>{sleeveText(lp)}</span>}
              </span>
            </button>
          );
        })}
        <div className="rs-lip" aria-hidden="true">
          <i />
          <i />
          <b>{crate.tag}</b>
        </div>
      </div>

      <div className="rs-crate-foot">
        <p className="rs-n rs-lp-name" aria-live="polite">
          <strong>{companyName[front.ticker]}</strong>
          <br />
          <span className="rs-dim">{crateText(front.ticker, front.total)}</span>
          {turned && (
            <span className="rs-sr">
              {' '}
              {backText(front.happy, front.neutral, front.gloomy)} {frontLp && sleeveText(frontLp)}
            </span>
          )}
        </p>
        <div className="rs-walk">
          <button type="button" className="rs-key rs-key--arrow" aria-label={crate.prev} onClick={() => pick(picked - 1)}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M13 3L5 10L13 17" fill="none" stroke="#000" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <input
            type="range"
            className="rs-range"
            min={0}
            max={LAST}
            step={1}
            value={picked}
            onChange={(e) => pick(Number(e.currentTarget.value))}
            aria-label={crate.walk}
            aria-valuetext={companyName[front.ticker]}
          />
          <button type="button" className="rs-key rs-key--arrow" aria-label={crate.next} onClick={() => pick(picked + 1)}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M7 3L15 10L7 17" fill="none" stroke="#000" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </>
  );
}
