'use client';

import { useCallback, useRef, useState, type ComponentType, type CSSProperties, type KeyboardEvent } from 'react';
import { flushSync } from 'react-dom';
import { useInView } from 'motion/react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Gamepad2,
  Presentation,
} from 'lucide-react';
import { Container } from '@/components/ui/primitives/Container';
import { Heading } from '@/components/ui/primitives/Heading';
import { WaveText } from '@/components/ui/wave-text';
import { RippleLink } from '@/components/ui/cta/RippleLink';
import { RippleButton } from '@/components/ui/cta/RippleButton';
import { GameModal } from '@/components/games/GameModal';
import { projects } from '@/content/data/projects';
import { hasMDX } from '@/lib/mdx';
import { cn } from '@/lib/cn';
import { prefersReducedMotion } from '@/lib/motion';
import { isWorkStacked } from '@/lib/scrollToWork';
import type { Project } from '@/types/content';

/**
 * Work — featured-panel + filterable index (Direction B1, ported from the
 * work-section design handoff). A large card on the left shows the selected
 * build (abstract hued figure plate, tier badge, meta, title, blurb,
 * highlights, tech tags, CTAs); a numbered index on the right lets the visitor
 * hover / click / filter / keyboard-navigate. Each build recolors the panel to
 * its own accent hue via inline --f-* / --i-* CSS vars. All styling lives under
 * `.work-featured` in globals.css; reduced motion is handled by the global
 * @layer base clamp (the swap/hover transitions collapse to end-state).
 */

type FilterKey = 'all' | 'case' | 'project' | '2026' | '2025';

const FILTERS: Record<FilterKey, (p: Project) => boolean> = {
  all: () => true,
  case: (p) => p.tier === 'hero',
  project: (p) => p.tier === 'supporting',
  '2026': (p) => p.year === 2026,
  '2025': (p) => p.year === 2025,
};

const FILTER_ORDER: FilterKey[] = ['all', 'case', 'project', '2026', '2025'];
const FILTER_LABELS: Record<FilterKey, string> = {
  all: 'All',
  case: 'Case Studies',
  project: 'Projects',
  '2026': '2026',
  '2025': '2025',
};

// Stable 01–07 numbering keyed to the source-of-truth array order.
const NO_BY_SLUG = new Map(projects.map((p, i) => [p.slug, String(i + 1).padStart(2, '0')]));

const typeLabel = (p: Project) => (p.tier === 'hero' ? 'Case study' : 'Project');

/** hue → soft oklch surface tint (l = lightness, c = chroma). */
function tint(hue: number, l: number, c: number) {
  return `oklch(${l} ${c} ${hue})`;
}

// Icon shape shared by lucide icons and the inline GitHub mark below — lucide
// dropped its brand icons, so the repo glyph is hand-rolled to keep it.
type IconComponent = ComponentType<{ className?: string; strokeWidth?: number }>;

function GitHubIcon({ className, strokeWidth = 1.6 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.5a3 3 0 0 0-.9-2.4c3-.3 6.2-1.5 6.2-6.7A5.2 5.2 0 0 0 19 5.5a4.9 4.9 0 0 0-.1-3.6s-1.1-.3-3.6 1.4a12.4 12.4 0 0 0-6.6 0C6.2 1.6 5.1 1.9 5.1 1.9A4.9 4.9 0 0 0 5 5.5a5.2 5.2 0 0 0-1.4 3.6c0 5.2 3.2 6.4 6.2 6.7a3 3 0 0 0-.8 2.3V22" />
    </svg>
  );
}

type IconLink = {
  key: string;
  href: string;
  label: string;
  Icon: IconComponent;
  /** internal → client-routed <Link>; external → new-tab <a> (repos, PDFs). */
  internal: boolean;
};

// Primary CTA destination + the secondary repo/live/paper icon links, derived
// from the project's links + MDX presence. The repo icon is skipped when the
// repo *is* the primary destination (supporting builds with no case study), so
// it isn't duplicated. Playable builds (`p.game`) have no primary href — their
// CTA opens the GameModal instead — so their repo stays as an icon.
function deriveLinks(p: Project) {
  const isCase = hasMDX(p.slug);
  const primaryHref = isCase
    ? `/work/${p.slug}`
    : p.game
      ? ''
      : (p.links?.repo ?? p.links?.demo ?? '#');
  const primaryLabel = p.tier === 'hero' ? 'Read case study' : 'View project';
  const primaryInternal = primaryHref.startsWith('/');

  const icons: IconLink[] = [];
  if (p.links?.repo && p.links.repo !== primaryHref) {
    icons.push({ key: 'repo', href: p.links.repo, label: 'Repository', Icon: GitHubIcon, internal: false });
  }
  if (p.links?.demo && p.links.demo !== primaryHref) {
    icons.push({
      key: 'demo',
      href: p.links.demo,
      label: 'Live demo',
      Icon: ExternalLink,
      internal: p.links.demo.startsWith('/'),
    });
  }
  if (p.links?.live) {
    icons.push({ key: 'live', href: p.links.live, label: 'Live', Icon: ExternalLink, internal: false });
  }
  if (p.links?.paper) {
    // PDF asset under /public — open in a new tab rather than client-routing.
    icons.push({ key: 'paper', href: p.links.paper, label: 'Paper', Icon: FileText, internal: false });
  }
  if (p.links?.poster) {
    icons.push({ key: 'poster', href: p.links.poster, label: 'Poster', Icon: Presentation, internal: false });
  }
  return { primaryHref, primaryLabel, primaryInternal, icons };
}

/**
 * Stacked (phones and tablets), the card sits above the index and its height
 * changes with each build, which would slide the control out from under the
 * finger. Runs `change`, then scrolls by however far `el` moved.
 */
function holdInPlace(el: HTMLElement, change: () => void) {
  if (!isWorkStacked()) {
    change();
    return;
  }
  const before = el.getBoundingClientRect().top;
  flushSync(change);
  const moved = el.getBoundingClientRect().top - before;
  if (Math.abs(moved) > 1) window.scrollBy({ top: moved, behavior: 'instant' });
}

/** Selection + filter + keyboard-navigation state for the featured/index pair. */
function useFeatured() {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [selSlug, setSelSlug] = useState<string>(projects[0]?.slug ?? '');

  const list = projects.filter(FILTERS[filter]);
  const sel = projects.find((p) => p.slug === selSlug) ?? list[0];

  const pick = (key: FilterKey) => {
    setFilter(key);
    const next = projects.filter(FILTERS[key]);
    const target = next[0];
    if (target && !next.some((p) => p.slug === selSlug)) setSelSlug(target.slug);
  };

  const step = (dir: 1 | -1) => {
    if (list.length === 0) return;
    const idx = list.findIndex((p) => p.slug === selSlug);
    const ni = (idx + dir + list.length) % list.length;
    const target = list[ni];
    if (target) setSelSlug(target.slug);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    }
  };

  return { filter, pick, selSlug, setSelSlug, sel, list, step, onKeyDown };
}

export function Projects() {
  const { filter, pick, selSlug, setSelSlug, sel, list, step, onKeyDown } = useFeatured();
  const [gameOpen, setGameOpen] = useState(false);
  const closeGame = useCallback(() => setGameOpen(false), []);
  // In-view toggle drives the "archive indexing" entrance — same scaffold as
  // Skills/Contact: `useInView` is a plain IntersectionObserver wrapper; the
  // motion itself lives in globals.css under `.work-reveal.is-on`, gated on
  // prefers-reduced-motion. The aggressive `-45%` bottom margin holds the
  // entrance back until the grid is scrolled well into view (deeper than the
  // other sections), so the slow develop/print plays in front of the visitor.
  const revealRef = useRef<HTMLDivElement>(null);
  const featRef = useRef<HTMLDivElement>(null);
  // Stacked, the card is off the top of the screen by the time you reach the
  // index, so a tap brings it back into view (after React has drawn the new build).
  const choose = (slug: string) => {
    setSelSlug(slug);
    if (!isWorkStacked()) return;
    requestAnimationFrame(() => {
      featRef.current?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  };
  const inView = useInView(revealRef, { once: true, margin: '0px 0px -45% 0px' });
  // Flips once the entrance's last beat (the index foot) finishes, switching
  // rows shown by a later filter change to a quick print-in instead of
  // replaying the slow first-reveal stagger (see `.is-settled` in globals.css).
  const [settled, setSettled] = useState(false);
  // `sel` only falls through to undefined if the active filter matches nothing
  // (can't happen with the current data, but keeps the indexing type-safe).
  if (!sel) return null;
  const pos = list.findIndex((p) => p.slug === sel.slug);
  const selNo = NO_BY_SLUG.get(sel.slug);
  const { primaryHref, primaryLabel, primaryInternal, icons } = deriveLinks(sel);

  const featStyle = {
    '--f-accent': sel.accent,
    '--f-top': tint(sel.hue, 0.165, 0.05),
    '--f-base': tint(sel.hue, 0.12, 0.04),
    '--f-glow': tint(sel.hue, 0.34, 0.12),
  } as CSSProperties;

  return (
    <section
      id="work"
      aria-labelledby="work-heading"
      className="work-featured relative overflow-hidden pt-16 pb-12 md:pt-24 md:pb-16"
    >
      {/* Starfield sky is the shared <PageStarfield> (app/page.tsx). */}

      <Container className="flex flex-col gap-5">
        <Heading as="h2" id="work-heading" gapClassName="gap-2">
          <WaveText text="Selected work" />
        </Heading>

        {/* `#work-controls`: the Hero "See work" CTA + nav "Work" button align
            this element's bottom edge to the viewport, framing the grid above.
            `.work-reveal` + `.is-on` (added once in view) drive the archive-indexing
            entrance; the choreography lives in globals.css under `.work-reveal.is-on`. */}
        <div
          id="work-controls"
          ref={revealRef}
          className={cn('prod-grid work-reveal', inView && 'is-on', settled && 'is-settled')}
        >
          {/* ---- featured panel ---- */}
          <div ref={featRef} className="prod-feat" style={featStyle}>
            <div className="prod-vis">
              {/* Every build's plate image is stacked here and the selected one
                  crossfades in, so switching never waits on a fresh load.
                  Decorative (alt=""), and lazy so React 19 Float doesn't
                  preload them at startup (see CLAUDE.md). */}
              {projects.map((p) =>
                p.cardImage ? (
                  // eslint-disable-next-line @next/next/no-img-element -- small pre-optimized webp in a CSS-cropped strip; next/image adds nothing here
                  <img
                    key={p.slug}
                    src={p.cardImage.src}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className={cn(
                      'prod-vis-img',
                      p.cardImage.invert && 'invert',
                      p.cardImage.fit === 'contain' && 'contain',
                      p.slug === sel.slug && 'on',
                    )}
                    style={{ objectPosition: p.cardImage.position ?? 'center' }}
                  />
                ) : null,
              )}
              <span className="prod-vis-shade" aria-hidden="true" />
              <span className="prod-vis-no" aria-hidden="true">
                {selNo}
              </span>
            </div>

            <div className="prod-feat-body">
              <div className="prod-feat-top">
                <span className="bf-badge">
                  <span className="d" />
                  {typeLabel(sel)}
                </span>
                <span className="bf-meta">
                  <b>{sel.year}</b> · {sel.role}
                </span>
              </div>

              {/* re-mounted per selection (key) so the bf-swap entrance replays */}
              <div className="prod-swap" key={sel.slug}>
                <h3 className="bf-title">{sel.title}</h3>
                <p className="bf-blurb">{sel.tagline}</p>
                <ul className="bf-highlights">
                  {sel.highlights.map((h) => (
                    <li key={h}>
                      <Check className="h-[14px] w-[14px]" strokeWidth={1.8} />
                      {h}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="prod-feat-foot">
                <div className="bf-tagrow">
                  {sel.tech.map((t) => (
                    <span key={t} className="wk-tag">
                      {t}
                    </span>
                  ))}
                </div>
                <div className="bf-ctas">
                  {sel.game ? (
                    <RippleButton
                      className="bf-cta-primary"
                      style={{ '--c-accent': sel.accent } as CSSProperties}
                      aria-haspopup="dialog"
                      onClick={() => setGameOpen(true)}
                    >
                      Play game
                      <Gamepad2 className="h-[15px] w-[15px]" strokeWidth={1.7} />
                    </RippleButton>
                  ) : (
                    <RippleLink
                      href={primaryHref}
                      internal={primaryInternal}
                      className="bf-cta-primary"
                      style={{ '--c-accent': sel.accent } as CSSProperties}
                      {...(primaryInternal ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                    >
                      {primaryLabel}
                      <ArrowUpRight className="h-[15px] w-[15px]" strokeWidth={1.7} />
                    </RippleLink>
                  )}
                  {icons.length > 0 && (
                    <div className="bf-cta-links">
                      {icons.map(({ key, href, label, Icon, internal }) =>
                        internal ? (
                          <Link key={key} href={href} className="bf-cta-icon" aria-label={label} title={label}>
                            <Icon className="h-[17px] w-[17px]" strokeWidth={1.6} />
                          </Link>
                        ) : (
                          <a
                            key={key}
                            href={href}
                            className="bf-cta-icon"
                            aria-label={label}
                            title={label}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Icon className="h-[17px] w-[17px]" strokeWidth={1.6} />
                          </a>
                        ),
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ---- index ---- */}
          <div className="prod-index">
            <div className="prod-index-head">
              <span className="prod-index-label">Index</span>
            </div>

            <div className="bf-filters" role="tablist" aria-label="Filter work">
              {FILTER_ORDER.map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={filter === key}
                  aria-controls="prod-list"
                  className={cn('bf-filter', filter === key && 'on')}
                  onClick={(e) => holdInPlace(e.currentTarget, () => pick(key))}
                >
                  {FILTER_LABELS[key]}
                </button>
              ))}
            </div>

            <div
              id="prod-list"
              className="prod-list"
              style={{ '--rows': projects.length } as CSSProperties}
              role="listbox"
              aria-label="Projects"
              tabIndex={0}
              aria-activedescendant={`prod-opt-${sel.slug}`}
              onKeyDown={onKeyDown}
            >
              {list.map((p, i) => (
                <button
                  key={p.slug}
                  id={`prod-opt-${p.slug}`}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={p.slug === selSlug}
                  className={cn('prod-item', p.slug === selSlug && 'sel')}
                  style={
                    {
                      '--i-accent': p.accent,
                      '--i-tint': tint(p.hue, 0.17, 0.045),
                      '--row': i,
                    } as CSSProperties
                  }
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'mouse') return;
                    holdInPlace(e.currentTarget, () => setSelSlug(p.slug));
                  }}
                  onClick={() => choose(p.slug)}
                >
                  <span className="prod-item-no">{NO_BY_SLUG.get(p.slug)}</span>
                  <span>
                    <span className="prod-item-name">{p.short ?? p.title}</span>
                    <span className="prod-item-sub">{typeLabel(p)}</span>
                  </span>
                  <span className="prod-item-right">
                    <span className="prod-item-year">{p.year}</span>
                    <span className="prod-item-dot" />
                  </span>
                </button>
              ))}
            </div>

            {/* Without JavaScript the index can't switch the card, so link each build. */}
            <noscript>
              <ul className="mt-4 flex flex-col gap-3">
                {projects.map((p) => (
                  <li key={p.slug}>
                    <a className="underline" href={deriveLinks(p).primaryHref || p.links?.repo}>
                      {p.title}
                    </a>
                  </li>
                ))}
              </ul>
            </noscript>

            <div
              className="prod-index-foot"
              style={{ '--foot-accent': sel.accent } as CSSProperties}
              onAnimationEnd={(e) => {
                if (e.target === e.currentTarget) setSettled(true);
              }}
            >
              <span className="bf-count">
                <span className="bf-count-cur">{String(pos + 1).padStart(2, '0')}</span>
                <span className="bf-count-sep">/</span>
                <span className="bf-count-tot">{String(list.length).padStart(2, '0')}</span>
              </span>
              <span className="bf-nav">
                <button
                  type="button"
                  className="bf-navbtn"
                  aria-label="Previous project"
                  onClick={(e) => holdInPlace(e.currentTarget, () => step(-1))}
                >
                  <ChevronLeft className="h-[18px] w-[18px]" strokeWidth={1.7} />
                </button>
                <button
                  type="button"
                  className="bf-navbtn"
                  aria-label="Next project"
                  onClick={(e) => holdInPlace(e.currentTarget, () => step(1))}
                >
                  <ChevronRight className="h-[18px] w-[18px]" strokeWidth={1.7} />
                </button>
              </span>
            </div>
          </div>
        </div>
      </Container>

      <GameModal open={gameOpen} onClose={closeGame} />
    </section>
  );
}
