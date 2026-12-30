'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/cn';
import { useSceneStore } from '@/stores/useSceneStore';
import { DOCK_REST, DockEngine } from './dockEngine';
import { IntentLink } from './IntentLink';

/** How long a tapped icon's label stays up. */
const TAP_LABEL_MS = 1200;

export interface DockItem {
  title: string;
  href: string;
  icon: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

/**
 * Aceternity Floating Dock — mac-OS-style nav pill with cursor magnification.
 * Desktop-only here: the project's existing mobile hamburger drawer in Nav.tsx
 * handles small screens, so this component renders nothing under md.
 *
 * Source: https://ui.aceternity.com/components/floating-dock
 * Adaptations from upstream:
 *   - Stripped mobile (FloatingDockMobile) — kept project's existing drawer.
 *   - Dropped @tabler/icons-react dep (only used by the mobile collapse icon).
 *   - Recolored to project dark palette (bg-surface/80, border-hairline, etc.).
 *   - Magnification scale shrunk to fit h-14 + items-center (avoids overflow).
 *   - <a> → <Link> for in-page anchor links.
 *   - Added activeHref prop for active-section highlight.
 *   - reducedMotion: skip mouseMove → icons stay at base size, still clickable.
 *   - Touch: no magnification (a tap would leave it stuck); a tap shows the
 *     label for a moment instead of on hover.
 *   - No `motion`: the header is on every page, and the library was a sixth of
 *     the script on the ones that don't animate with it. The same spring lives
 *     in dockEngine.ts, and the label fades in CSS.
 */
export function FloatingDock({
  items,
  activeHref,
  className,
}: {
  items: DockItem[];
  activeHref?: string;
  className?: string;
}) {
  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const [engine] = useState(() => new DockEngine());
  const rowRef = useRef<HTMLDivElement>(null);
  useEffect(() => (rowRef.current ? engine.attach(rowRef.current) : undefined), [engine]);

  return (
    <div
      ref={rowRef}
      onPointerMove={
        reducedMotion
          ? undefined
          : (e) => {
              if (e.pointerType !== 'touch') engine.point(e.clientX);
            }
      }
      onPointerLeave={() => engine.point(Infinity)}
      className={cn('mx-auto hidden h-14 items-center gap-6 md:flex', className)}
    >
      {items.map((item) => (
        <DockIcon key={item.title} isActive={activeHref === item.href} {...item} />
      ))}
    </div>
  );
}

// One object, so React never writes the size again after the engine has.
const AT_REST = { '--dock-size': `${DOCK_REST}px` } as CSSProperties;

function DockIcon({ title, icon, href, onClick, isActive }: DockItem & { isActive: boolean }) {
  const [hovered, setHovered] = useState(false);
  const hideTimer = useRef<number>(0);
  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  return (
    <IntentLink
      href={href}
      aria-label={title}
      onClick={onClick}
      // Grows the 36px circle's touch area to 44px without moving anything.
      className="relative before:absolute before:-inset-1 before:content-['']"
      onPointerEnter={() => {
        window.clearTimeout(hideTimer.current);
        setHovered(true);
      }}
      onPointerLeave={(e) => {
        // A finger "leaves" as soon as it lifts, so give the label time to be read.
        if (e.pointerType === 'touch') {
          hideTimer.current = window.setTimeout(() => setHovered(false), TAP_LABEL_MS);
        } else {
          setHovered(false);
        }
      }}
    >
      <div
        data-dock-icon
        style={AT_REST}
        className={cn(
          'relative flex aspect-square size-(--dock-size) items-center justify-center rounded-full border bg-base/60 transition-[color,border-color,box-shadow] duration-200',
          isActive
            ? 'border-accent/60 text-accent shadow-[0_0_12px_-2px_var(--color-accent)]'
            : 'border-hairline text-fg-mute hover:border-accent/60 hover:text-fg hover:shadow-[0_0_14px_-2px_var(--color-accent),0_0_28px_-8px_var(--color-accent)]',
        )}
      >
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute -bottom-9 left-1/2 w-fit -translate-x-1/2 rounded-md border border-accent/40 bg-base/95 px-2 py-1 font-mono text-[10px] tracking-[0.16em] whitespace-pre text-fg uppercase backdrop-blur-md transition-[opacity,translate,visibility] duration-300',
            hovered ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0',
          )}
        >
          {title}
        </div>
        <div className="flex size-[calc(var(--dock-size)/2)] items-center justify-center">
          {icon}
        </div>
      </div>
    </IntentLink>
  );
}
