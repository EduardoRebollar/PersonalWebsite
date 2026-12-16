'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useReducedMotion } from 'motion/react';

/**
 * The four article sections the rail tracks — ids match the section wrappers in
 * EconWagesCaseStudy.tsx (The Finding / The Numbers / the model / the literature).
 */
const SECTIONS = [
  { id: 'finding', n: '01', label: 'The Finding' },
  { id: 'numbers', n: '02', label: 'The Numbers' },
  { id: 'model', n: '03', label: 'The Model' },
  { id: 'literature', n: '04', label: 'Literature' },
] as const;

/**
 * Sticky scroll-spy rail for the AI & Developer Wages broadsheet — a fixed
 * vertical index (desktop only; hidden under 1100px in CSS) that fades in once the
 * reader clears the masthead and highlights the section in view, with a
 * scroll-linked progress beam. Ported from the LA History case study's SectionRail
 * (scoped `.ew-rail`); same IntersectionObserver scroll-spy + ref-written
 * `--rail-fill` (no per-frame React re-render) + per-section label flash.
 */
export function EconRail() {
  const reduced = useReducedMotion();
  const navRef = useRef<HTMLElement>(null);
  // Last section we flashed a label for (so re-fired entries with the same id
  // don't restart the timer) and the hide-timer handle.
  const flashedRef = useRef<string>('');
  const flashTimerRef = useRef<number>(0);
  // Current active section + whether the rail was visible last frame, so we can
  // flash the active label at the moment the rail itself fades in.
  const activeIdRef = useRef<string>(SECTIONS[0].id);
  const wasVisibleRef = useRef(false);
  const [active, setActive] = useState<string>(SECTIONS[0].id);
  // The section whose label is briefly shown — set on entry, cleared 1s later.
  const [flash, setFlash] = useState<string | null>(null);
  // Starts false so SSR and the first client render agree (reading scrollY at
  // init caused a hydration mismatch when hydrating already-scrolled). Synced on
  // mount in the scroll effect below.
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const onscreen = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const id = onscreen[0]?.target.id;
        if (!id) return;
        setActive(id);
        activeIdRef.current = id;
        if (id !== flashedRef.current) {
          flashedRef.current = id;
          setFlash(id);
          window.clearTimeout(flashTimerRef.current);
          flashTimerRef.current = window.setTimeout(() => setFlash(null), 1000);
        }
      },
      { rootMargin: '-32% 0px -58% 0px', threshold: 0 },
    );
    els.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  // Continuous, scroll-linked progress fill (mirrors the Journey timeline beam):
  // the 0–1 fraction is written straight to `--rail-fill` via a ref so the beam
  // tracks scroll with zero per-frame React re-renders, rAF-throttled.
  useEffect(() => {
    const first = document.getElementById(SECTIONS[0].id);
    const last = document.getElementById(SECTIONS[SECTIONS.length - 1]?.id ?? '');
    const nav = navRef.current;
    if (!first || !last || !nav) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const nowVisible = window.scrollY > window.innerHeight * 1.2;
      if (nowVisible && !wasVisibleRef.current) {
        flashedRef.current = activeIdRef.current;
        setFlash(activeIdRef.current);
        window.clearTimeout(flashTimerRef.current);
        flashTimerRef.current = window.setTimeout(() => setFlash(null), 1000);
      }
      wasVisibleRef.current = nowVisible;
      setVisible(nowVisible);
      const mark = window.scrollY + window.innerHeight / 2;
      const startY = first.getBoundingClientRect().top + window.scrollY;
      const endY = last.getBoundingClientRect().bottom + window.scrollY;
      const p = (mark - startY) / Math.max(1, endY - startY);
      nav.style.setProperty('--rail-fill', String(Math.min(1, Math.max(0, p))));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update(); // sync initial state post-hydration (covers reloads mid-page)
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const handleClick = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  // Index of the active section — drives the "already read" dot styling; the fill
  // amount itself is scroll-linked via the effect above, not this index.
  const activeIndex = Math.max(
    0,
    SECTIONS.findIndex((s) => s.id === active),
  );

  return (
    <nav ref={navRef} className={`ew-rail${visible ? ' is-visible' : ''}`} aria-label="Sections">
      <ol className="ew-rail-list">
        {SECTIONS.map((s, i) => {
          const on = s.id === active;
          const passed = i < activeIndex;
          const flashing = s.id === flash;
          return (
            <li
              key={s.id}
              className={`ew-rail-item${on ? ' on' : ''}${passed ? ' passed' : ''}${
                flashing ? ' flash' : ''
              }`}
            >
              <a
                href={`#${s.id}`}
                onClick={(e) => handleClick(e, s.id)}
                aria-current={on ? 'true' : undefined}
              >
                <span className="ew-rail-tick" aria-hidden="true" />
                <span className="ew-rail-n">{s.n}</span>
                <span className="ew-rail-l">{s.label}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
