'use client';

import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

// useLayoutEffect warns on the server; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type PillOption<K extends string | number> = { key: K; label: ReactNode };

type PillsProps<K extends string | number> = {
  options: readonly PillOption<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Accessible name for the group. */
  label: string;
  /** Render as an ordered list (for steps that really are a sequence). */
  ordered?: boolean;
  className?: string;
  /** Extra class for every button (size variants live in casestudy.css). */
  pillClassName?: string;
  pillStyle?: CSSProperties;
};

/**
 * A row of stitched tab buttons with one white woven fill that slides to the
 * chosen button over 0.42 s, moving and resizing together. The fill is a single
 * element per group, positioned from the chosen button's offset and size and
 * written straight to the DOM (no React state per move).
 *
 * Native <button>s on purpose: these sit inside dense charts and controls
 * (CLAUDE.md rule 8), so they skip the RippleButton wrapper.
 */
export function Pills<K extends string | number>({
  options,
  value,
  onChange,
  label,
  ordered = false,
  className,
  pillClassName,
  pillStyle,
}: PillsProps<K>) {
  const groupRef = useRef<HTMLElement | null>(null);
  const fillRef = useRef<HTMLElement | null>(null);
  const placedRef = useRef(false);

  useIsoLayoutEffect(() => {
    const group = groupRef.current;
    const fill = fillRef.current;
    if (!group || !fill) return;

    const place = (animate: boolean) => {
      const on = group.querySelector<HTMLElement>('button[aria-pressed="true"]');
      if (!on) return;
      fill.style.transition = animate ? '' : 'none';
      fill.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
      fill.style.width = `${on.offsetWidth}px`;
      fill.style.height = `${on.offsetHeight}px`;
    };

    // First placement and every relayout jump straight there; only a new
    // choice slides.
    place(placedRef.current);
    placedRef.current = true;

    const ro = new ResizeObserver(() => place(false));
    ro.observe(group);
    let live = true;
    void document.fonts.ready.then(() => {
      if (live) place(false);
    });
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [value]);

  const button = (o: PillOption<K>) => (
    <button
      key={o.key}
      type="button"
      className={cn('bl-pill', pillClassName)}
      style={pillStyle}
      aria-pressed={o.key === value}
      onClick={() => onChange(o.key)}
    >
      {o.label}
    </button>
  );
  const buttons = options.map((o) => (ordered ? <li key={o.key}>{button(o)}</li> : button(o)));

  if (ordered) {
    return (
      <ol
        ref={(el) => {
          groupRef.current = el;
        }}
        className={cn('bl-pills', className)}
        aria-label={label}
      >
        <li
          ref={(el) => {
            fillRef.current = el;
          }}
          className="bl-pills__fill"
          aria-hidden="true"
        />
        {buttons}
      </ol>
    );
  }

  return (
    <div
      ref={(el) => {
        groupRef.current = el;
      }}
      className={cn('bl-pills', className)}
      role="group"
      aria-label={label}
    >
      <span
        ref={(el) => {
          fillRef.current = el;
        }}
        className="bl-pills__fill"
        aria-hidden="true"
      />
      {buttons}
    </div>
  );
}
