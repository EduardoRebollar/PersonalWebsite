'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/cn';
import { ERA_META } from '@/lib/laHistory/display';
import type { Location } from '@/types/laHistory';

// What a tap on the map shows when it can't open a place outright: the places
// pinned too close together to tell apart with a finger, or the one locked place
// that was tapped. It stands in for the pop-up and the hover preview.

export type Pin = { loc: Location; unlocked: boolean; hint: string };

export function PinList({
  pins,
  onPick,
  onClose,
}: {
  pins: Pin[];
  onPick: (loc: Location) => void;
  onClose: () => void;
}) {
  const card = useRef<HTMLDivElement>(null);
  const alone = pins.length === 1;
  const [openHint, setOpenHint] = useState(alone ? pins[0]!.loc.id : null);

  useEffect(() => {
    card.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const title = alone ? 'Locked for now' : `${pins.length} places here`;

  return (
    <div ref={card} className="pin-list" role="dialog" aria-label={title} tabIndex={-1}>
      <div className="pin-list-header">
        <h3>{title}</h3>
        <button type="button" className="detail-close" aria-label="Close" onClick={onClose}>
          ×
        </button>
      </div>
      <ul>
        {pins.map(({ loc, unlocked, hint }) => {
          const meta = ERA_META[loc.era];
          const showHint = !unlocked && openHint === loc.id;
          return (
            <li key={loc.id}>
              <button
                type="button"
                className={cn('pin-list-row', !unlocked && 'locked')}
                aria-expanded={unlocked ? undefined : showHint}
                onClick={() => {
                  if (unlocked) onPick(loc);
                  else setOpenHint(showHint ? null : loc.id);
                }}
              >
                {loc.imageUrl ? (
                  <Image src={loc.imageUrl} alt="" width={56} height={56} sizes="56px" />
                ) : null}
                <span>
                  <span className="pin-list-name">{loc.name}</span>
                  <span className="pin-list-era">
                    {meta.emoji} {meta.label}
                    {unlocked ? null : ' · 🔒 Locked'}
                  </span>
                </span>
              </button>
              {showHint ? <p className="pin-list-hint">{hint}</p> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
