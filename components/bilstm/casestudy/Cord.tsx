'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { EASE } from './ease';
import { playOnce } from './scrollTrigger';
import { cordPaths, cordThickness, type CordKind, type CordPaths } from './yarn';

const STRANDS = ['lb', 'lt', 'rb', 'rt', 'ob', 'ot'] as const;
type Strand = (typeof STRANDS)[number];
const COLOR: Record<Strand, string> = {
  lb: '#3f38b8',
  lt: '#8f99fb',
  rb: '#a8430c',
  rt: '#fd9d4d',
  ob: '#3f38b8',
  ot: '#8f99fb',
};

/** Writes one frame of path data straight to the SVG. */
function paint(paths: Map<Strand, SVGPathElement>, c: CordPaths, thick: number) {
  paths.forEach((el, k) => {
    const top = k[1] === 't';
    el.setAttribute('d', c[k]);
    el.setAttribute('stroke-width', String(top ? c.ply : thick));
    el.style.strokeLinecap = top && !c.thin ? 'round' : 'butt';
    el.style.strokeDasharray = top && c.thin ? '4 1.8' : 'none';
  });
}

type CordProps = {
  kind: CordKind;
  /** Box height, px. */
  height: number;
  /** Draw time once it arrives, seconds. */
  duration: number;
  /** Called once the cord has finished drawing (the join cord ties its button on here). */
  onDrawn?: () => void;
};

/**
 * The two edge threads between sections, drawn once when the cord reaches
 * the 72% line (1.7 s in, 1.1 s out, 1.2 s join). Once drawn, the wrapper
 * gets `.is-drawn` (CSS keys the answer patch's button on it) and
 * `onDrawn` runs. Path data is computed from the measured
 * box and written straight to the DOM; a resize redraws at the current
 * progress. Reduced motion draws it finished.
 */
export function Cord({ kind, height, duration, onDrawn }: CordProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const box = boxRef.current;
    if (!wrap || !box) return;
    const paths = new Map<Strand, SVGPathElement>();
    STRANDS.forEach((k) => {
      const el = box.querySelector<SVGPathElement>(`[data-c="${k}"]`);
      if (el) paths.set(k, el);
    });

    wrap.classList.remove('is-drawn');
    const calm = prefersReducedMotion();
    const drawn = () => {
      wrap.classList.add('is-drawn');
      onDrawn?.();
    };
    const at = { q: calm ? 1 : 0 };
    const draw = () => {
      const w = box.offsetWidth;
      if (!w) return;
      const e = (wrap.offsetWidth - w) / 2;
      const thick = cordThickness(Math.min(1, (e - 1) / 43));
      paint(paths, cordPaths(kind, w, box.offsetHeight, thick, at.q), thick);
    };
    draw();
    if (calm) drawn();

    const ro = new ResizeObserver(draw);
    ro.observe(wrap);
    const ctx = gsap.context(() => {});
    const stop = calm
      ? () => {}
      : playOnce(box, 'draw', () => {
          ctx.add(() => {
            gsap.to(at, { q: 1, duration, ease: EASE.io, onUpdate: draw, onComplete: drawn });
          });
        });

    return () => {
      stop();
      ro.disconnect();
      ctx.revert();
    };
  }, [kind, duration, onDrawn]);

  return (
    <div className="bl-cord" ref={wrapRef}>
      <div className="bl-cord__box" ref={boxRef} style={{ height }}>
        <svg className="bl-cord__svg" aria-hidden="true" focusable="false">
          {STRANDS.map((k) =>
            kind === 'in' || (k !== 'ob' && k !== 'ot') ? (
              <path key={k} data-c={k} style={{ stroke: COLOR[k] }} />
            ) : null,
          )}
        </svg>
      </div>
    </div>
  );
}
