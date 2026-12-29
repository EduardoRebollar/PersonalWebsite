'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Lets a table that is wider than its card scroll sideways inside it. While it
 * overflows, the box can be reached with the keyboard (and scrolled with the arrow
 * keys). `data-start` and `data-more` say whether it is at its left edge and whether
 * there is more to the right, for the pinned column's background and the edge fade.
 */
export function TableScroll({
  label,
  className,
  children,
}: {
  label: string;
  className: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const hidden = el.scrollWidth - el.clientWidth;
      if (hidden > 1) el.tabIndex = 0;
      else el.removeAttribute('tabindex');
      el.toggleAttribute('data-start', el.scrollLeft < 1);
      el.toggleAttribute('data-more', hidden - el.scrollLeft > 1);
    };
    // reports once straight away, so this also covers the first measurement
    const watcher = new ResizeObserver(update);
    watcher.observe(el);
    if (el.firstElementChild) watcher.observe(el.firstElementChild);
    el.addEventListener('scroll', update, { passive: true });
    return () => {
      watcher.disconnect();
      el.removeEventListener('scroll', update);
    };
  }, []);

  return (
    <div ref={ref} className={className} role="region" aria-label={label}>
      {children}
    </div>
  );
}
