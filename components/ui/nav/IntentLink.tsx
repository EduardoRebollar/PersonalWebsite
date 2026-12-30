'use client';

import Link from 'next/link';
import { useState, type ComponentProps } from 'react';

type IntentLinkProps = Omit<ComponentProps<typeof Link>, 'prefetch'>;

/**
 * A `<Link>` that loads its page ahead only once someone points at it, touches it
 * or tabs to it. Plain `<Link>`s start as soon as they're on screen, so on every
 * case study the site header was fetching the whole homepage while the case
 * study itself was still loading.
 */
export function IntentLink({ onPointerEnter, onFocus, ...rest }: IntentLinkProps) {
  const [wanted, setWanted] = useState(false);

  return (
    <Link
      {...rest}
      prefetch={wanted ? null : false}
      onPointerEnter={(e) => {
        setWanted(true);
        onPointerEnter?.(e);
      }}
      onFocus={(e) => {
        setWanted(true);
        onFocus?.(e);
      }}
    />
  );
}
