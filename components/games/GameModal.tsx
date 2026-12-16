'use client';

import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { easing } from '@/lib/motion';

// Manual lazy() + Suspense (not next/dynamic — see CLAUDE.md): the game's
// engine + ~440 sprite rects only download when the modal first opens.
const PacManiaGame = lazy(() => import('./pacMania/PacManiaGame'));

/**
 * GameModal — plays a portfolio game in place, over a dimmed backdrop.
 * Mirrors `Lightbox`: portal on <body>, Escape / × / backdrop click to close,
 * body scroll locked while open, enter/exit collapsed by the global
 * `MotionConfig reducedMotion="user"`. The game unmounts on close, which stops
 * its loop and resets it for the next open.
 */
export function GameModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Portals need a DOM target, which only exists after mount (avoids SSR crash).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Focus the panel (not the close button) so Space/Enter drive the game
    // instead of activating a focused button.
    const trigger = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      trigger?.focus();
    };
  }, [open, onClose]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Pac-Mania — playable game"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: easing.outExpo }}
          onClick={onClose}
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black/85 p-4 backdrop-blur-md md:p-10"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close game"
            className="absolute top-4 right-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-neutral-200 backdrop-blur-md transition-colors hover:border-accent/60 hover:text-accent md:top-6 md:right-6"
          >
            <X className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
          </button>

          <motion.div
            ref={panelRef}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.3, ease: easing.outExpo }}
            // Width is bounded by the viewport height too, so the 4:3 field
            // plus the controls row always fits without scrolling.
            className="w-full outline-none"
            style={{ maxWidth: 'min(960px, calc((100dvh - 9rem) * 4 / 3))' }}
          >
            <Suspense
              fallback={
                <div className="grid aspect-[4/3] w-full place-items-center rounded-xl border border-white/10 bg-black font-mono text-xs tracking-[0.12em] text-neutral-400 uppercase">
                  Loading Pac-Mania…
                </div>
              }
            >
              <PacManiaGame />
            </Suspense>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
