'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Code2, FolderGit2, Mail, Milestone, User } from 'lucide-react';
import { Container } from '../primitives/Container';
import { FloatingDock, type DockItem } from './FloatingDock';
import { RippleButton } from '../cta/RippleButton';
import { navLinks, site } from '@/content/data/site';
import { cn } from '@/lib/cn';
import { useIsLaHistoryDemoRoute } from '@/lib/laHistory/route';
import { useSceneStore } from '@/stores/useSceneStore';

const NAV_ICONS: Record<string, React.ReactNode> = {
  '#about': <User className="h-full w-full" strokeWidth={1.6} />,
  '#journey': <Milestone className="h-full w-full" strokeWidth={1.6} />,
  '#skills': <Code2 className="h-full w-full" strokeWidth={1.6} />,
  '#work': <FolderGit2 className="h-full w-full" strokeWidth={1.6} />,
  '#contact': <Mail className="h-full w-full" strokeWidth={1.6} />,
};

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeHref, setActiveHref] = useState<string | undefined>(undefined);
  const isDemoRoute = useIsLaHistoryDemoRoute();
  // The Nav also renders on the case-study routes (/work/[slug]), where the
  // in-page section anchors (#about, #work, …) don't exist. Off the homepage,
  // every nav target becomes a cross-page link to the homepage anchor (/#work)
  // so clicks actually navigate instead of dead-ending on the current URL.
  const pathname = usePathname();
  const isHome = pathname === '/';
  // Off-home nav clicks route to /#section. Mark the splash dismissed *before*
  // that navigation so the fresh SpiralSplash that mounts on `/` skips the
  // intro — the store persists across client-side route changes.
  const dismissSplash = useSceneStore((s) => s.dismissSplash);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const mobileNavRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback((e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: reduced ? 'auto' : 'smooth',
    });
    history.replaceState(null, '', '#contact');
  }, []);

  // Place the "work-controls" row's bottom edge flush at the bottom of the
  // viewport (minus a small gap). Computed explicitly because scrollIntoView's
  // block:'end' is honored inconsistently across browsers.
  const scrollWorkControlsIntoView = useCallback(() => {
    if (typeof window === 'undefined') return;
    const target = document.getElementById('work-controls');
    if (!target) return;
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const GAP = 16;
    const rect = target.getBoundingClientRect();
    const top = window.scrollY + rect.bottom - window.innerHeight + GAP;
    window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
  }, []);

  // "Work" scrolls to the carousel's arrow/dot controls (bottom of the
  // section) rather than the heading, so the interactive cards are framed.
  const scrollToWorkControls = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      scrollWorkControlsIntoView();
      history.replaceState(null, '', '#work');
    },
    [scrollWorkControlsIntoView],
  );

  // Skills lands further down than a plain section-top jump: the section carries
  // a tall top padding (pt-24) of empty starfield, so scrolling to its top leaves
  // the heading mid-screen and the orbit constellations below the fold. Instead,
  // tuck the heading just under the fixed nav so the orbits are framed. Tune CLEAR
  // to sit the heading higher (smaller) or lower (larger).
  const scrollToSkills = useCallback((e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (typeof window === 'undefined') return;
    const target =
      document.getElementById('skills-heading') ?? document.getElementById('skills');
    if (!target) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const CLEAR = 88; // fixed nav (h-16 = 64px) + breathing room
    const top = window.scrollY + target.getBoundingClientRect().top - CLEAR;
    window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    history.replaceState(null, '', '#skills');
  }, []);

  // About / Journey: scroll explicitly instead of leaning on Next's
  // <Link> hash navigation, which only scrolls when the hash *changes*. Once
  // the URL hash already matches the target (clicked before, or left stale),
  // a repeat click is a silent no-op — the "sometimes works" bug. Driving the
  // scroll ourselves fires every time and honors each section's
  // scroll-margin-top (scrollIntoView respects it) and reduced-motion.
  const scrollToSection = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      const href = e.currentTarget.getAttribute('href');
      if (typeof window === 'undefined' || !href?.startsWith('#')) return;
      const target = document.querySelector<HTMLElement>(href);
      if (!target) return;
      e.preventDefault();
      const reduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;
      target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
      history.replaceState(null, '', href);
    },
    [],
  );

  const dockItems = useMemo<DockItem[]>(
    () =>
      navLinks.map((link) => ({
        title: link.label,
        // Off the homepage the anchor must be prefixed with "/" so Next routes
        // to the homepage first; the in-page scroll handlers only apply at home.
        href: isHome ? link.href : `/${link.href}`,
        icon: NAV_ICONS[link.href] ?? null,
        // Off-home: don't preventDefault — let <Link> navigate to /#section,
        // just mark the splash dismissed so it won't replay on arrival.
        onClick: !isHome
          ? () => dismissSplash()
          : link.href === '#contact'
            ? scrollToBottom
            : link.href === '#work'
              ? scrollToWorkControls
              : link.href === '#skills'
                ? scrollToSkills
                : scrollToSection,
      })),
    [isHome, dismissSplash, scrollToBottom, scrollToWorkControls, scrollToSkills, scrollToSection],
  );

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Mobile-menu focus management: on open, move focus into the menu and trap Tab
  // within it (Escape closes); on close, the cleanup returns focus to the toggle.
  // The cleanup only fires on the open→close transition (and unmount), so the
  // initial closed render never steals focus.
  useEffect(() => {
    if (!open) return;
    const menu = mobileNavRef.current;
    // Capture the (always-mounted) toggle now so the cleanup focuses the same
    // node — satisfies react-hooks and is correct since the toggle never unmounts.
    const toggle = toggleRef.current;
    const focusables = () =>
      menu
        ? Array.from(
            menu.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
          )
        : [];
    focusables()[0]?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusables();
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey) {
        if (active === first || !menu?.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last || !menu?.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      toggle?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (isDemoRoute) return;
    const sections = navLinks
      .map((link) => document.querySelector<HTMLElement>(link.href))
      .filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActiveHref(`#${visible.target.id}`);
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: [0.25, 0.5] },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [isDemoRoute]);

  // When the hash becomes #work via real navigation (link click, initial load,
  // back/forward), the browser jumps to the section top — override it to land
  // on the controls. pushState/replaceState don't fire hashchange, so the nav
  // click handler above isn't double-triggered. The rAF lets the browser's
  // native jump and layout settle before we measure.
  //
  // Also collapses a duplicated/malformed hash (e.g. "#work#work") back to a
  // single segment: a cross-route Link back to "/#work" while the current URL
  // already carries a hash can leave the fragment doubled. We keep the last
  // segment (the intended target) and rewrite the URL cleanly.
  useEffect(() => {
    if (isDemoRoute) return;
    const handleHashWork = () => {
      const raw = window.location.hash;
      // A second "#" after index 0 means the fragment is duplicated/malformed.
      if (raw.indexOf('#', 1) !== -1) {
        const segs = raw.slice(1).split('#').filter(Boolean);
        const last = segs[segs.length - 1];
        history.replaceState(null, '', last ? `#${last}` : window.location.pathname);
      }
      if (window.location.hash !== '#work') return;
      requestAnimationFrame(() => scrollWorkControlsIntoView());
    };
    handleHashWork();
    window.addEventListener('hashchange', handleHashWork);
    return () => window.removeEventListener('hashchange', handleHashWork);
    // `pathname` so this re-runs on client navigation (pushState doesn't fire
    // hashchange, and Nav is persistent in the layout) — that's when the doubled
    // "/#work#work" arrives and needs collapsing.
  }, [isDemoRoute, scrollWorkControlsIntoView, pathname]);

  if (isDemoRoute) return null;

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-colors duration-300',
        scrolled || open ? 'bg-base/70 backdrop-blur-md' : 'bg-transparent',
      )}
    >
      <Container as="nav" className="flex h-16 items-center justify-between">
        <Link
          href={isHome ? '#hero' : '/'}
          aria-label={`${site.initials} — ${site.name}, home`}
          className="relative font-display text-2xl leading-none tracking-tight text-fg transition-colors before:absolute before:-inset-x-3 before:-inset-y-2.5 before:content-[''] hover:text-accent"
          onClick={() => {
            if (!isHome) dismissSplash();
            setOpen(false);
          }}
        >
          {site.initials}
        </Link>

        <FloatingDock items={dockItems} activeHref={activeHref} />

        <div className="flex items-center gap-2">
          <RippleButton
            ref={toggleRef}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-hairline bg-surface/60 text-fg backdrop-blur-md transition-colors hover:border-accent/60 hover:text-accent focus-visible:border-accent focus-visible:text-accent md:hidden"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              className="h-5 w-5"
            >
              {open ? (
                <path d="M6 6 L18 18 M18 6 L6 18" strokeLinecap="round" />
              ) : (
                <path d="M4 7 L20 7 M4 17 L20 17" strokeLinecap="round" />
              )}
            </svg>
          </RippleButton>
        </div>
      </Container>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            ref={mobileNavRef}
            id="mobile-nav"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-hairline bg-base/80 backdrop-blur-md md:hidden"
          >
            <Container className="py-4">
              <ul className="flex flex-col">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={isHome ? link.href : `/${link.href}`}
                      onClick={(e) => {
                        // Off the homepage, let Next navigate to /#section and
                        // mark the splash dismissed so it won't replay on
                        // arrival; only intercept for in-page scrolling at home.
                        if (isHome) {
                          if (link.href === '#contact') scrollToBottom(e);
                          else if (link.href === '#work') scrollToWorkControls(e);
                          else if (link.href === '#skills') scrollToSkills(e);
                          else scrollToSection(e);
                        } else {
                          dismissSplash();
                        }
                        setOpen(false);
                      }}
                      className="block py-3.5 font-mono text-[12px] tracking-wider text-fg-mute uppercase transition-colors hover:text-fg focus-visible:text-fg active:text-fg"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </Container>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
