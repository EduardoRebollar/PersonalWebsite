'use client';

import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { useGameLayout } from '@/lib/laHistory/layout';
import { SheetDrag } from './sheetDrag';

// Something that is a column beside the concept map on a big screen, and slides
// over it on a small one. It stays mounted while closed, so a half-typed question
// and the tutor's answer are still there when it comes back.

export function Sheet({
  label,
  title,
  open,
  onClose,
  children,
}: {
  label: string;
  /** Left out when the content brings its own `[data-sheet-header]`. */
  title?: ReactNode;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const sheet = useRef<HTMLDivElement>(null);
  const drag = useRef<SheetDrag | null>(null);
  const { upright } = useGameLayout();

  useEffect(() => {
    const handle = sheet.current?.querySelector<HTMLElement>('[data-sheet-header]');
    if (!upright || !sheet.current || !handle) return;
    const engine = new SheetDrag(sheet.current, handle, { canGrow: false, onClose });
    drag.current = engine;
    return () => {
      engine.destroy();
      drag.current = null;
    };
  }, [upright, onClose]);

  useLayoutEffect(() => {
    if (open) drag.current?.reset();
  }, [open]);

  // Hand the keyboard to the sheet, and give it back to the button that opened it.
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement;
    sheet.current?.focus({ preventScroll: true });
    return () => {
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <>
      <div className={cn('cm-sheet-scrim', open && 'open')} onClick={onClose} />
      <div
        ref={sheet}
        className={cn('cm-sheet', open && 'open')}
        role="dialog"
        aria-label={label}
        inert={!open}
        tabIndex={-1}
      >
        {title ? (
          <div className="cm-sheet-header" data-sheet-header>
            <h3>{title}</h3>
            <button type="button" className="cm-close-btn" aria-label="Close" onClick={onClose}>
              ×
            </button>
          </div>
        ) : null}
        {children}
      </div>
    </>
  );
}
