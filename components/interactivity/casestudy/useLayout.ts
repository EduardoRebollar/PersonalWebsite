import { useEffect, useState, type RefObject } from 'react';
import { watchLayout, type Layout } from './layout';

/** The layout on show, for what a component has to render differently. Wide until the page has loaded. */
export function useLayout(piece: RefObject<Element | null>): Layout {
  const [layout, setLayout] = useState<Layout>('wide');
  useEffect(() => {
    if (!piece.current) return;
    return watchLayout(piece.current, setLayout);
  }, [piece]);
  return layout;
}
