'use client';

import { useEffect } from 'react';
import { cn } from '@/lib/cn';
import { playSfx } from '@/lib/laHistory/sfx';
import { mapShortcut } from '@/lib/laHistory/keys';
import { useGameLayout } from '@/lib/laHistory/layout';
import { Sidebar } from './Sidebar';
import { MapView } from './MapView';
import { LocationDetail } from './LocationDetail';

// The map page shell — a 1:1 port of the original `.map-layout`
// (templates/map/index.html): left sidebar + collapse toggle, the Leaflet
// map region (#map, with the era-filter bar + search living inside MapInner),
// and the sliding right detail panel.

type Props = {
  selectedLocationId: number | null;
  sidebarOpen: boolean;
  onSidebarOpenChange: (open: boolean) => void;
  onSelect: (id: number) => void;
  onClose: () => void;
  onOpenQuiz: (id: number) => void;
  onOpenConceptMap: (eraOrder: number) => void;
};

export function MapScreen({
  selectedLocationId,
  sidebarOpen,
  onSidebarOpenChange,
  onSelect,
  onClose,
  onOpenQuiz,
  onOpenConceptMap,
}: Props) {
  const { drawer, phone } = useGameLayout();
  const drawerOpen = drawer && !phone && sidebarOpen;

  // S: toggle the sidebar. Esc puts it away where it covers the map.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const key = mapShortcut(e);
      if (key !== 's' && !(key === 'escape' && drawerOpen)) return;
      playSfx('sidebar-toggle');
      onSidebarOpenChange(!sidebarOpen);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sidebarOpen, drawerOpen, onSidebarOpenChange]);

  return (
    <div className="map-layout">
      {drawerOpen ? (
        <div className="sidebar-scrim" onClick={() => onSidebarOpenChange(false)} />
      ) : null}
      <Sidebar collapsed={!sidebarOpen} onOpenConceptMap={onOpenConceptMap} />

      <button
        type="button"
        id="sidebar-toggle"
        className={cn('sidebar-toggle', !sidebarOpen && 'collapsed')}
        title="Toggle sidebar"
        aria-label="Toggle sidebar"
        aria-expanded={sidebarOpen}
        onClick={() => {
          playSfx('sidebar-toggle');
          onSidebarOpenChange(!sidebarOpen);
        }}
      >
        {sidebarOpen ? '‹' : '›'}
      </button>

      <div id="map">
        <MapView selectedLocationId={selectedLocationId} onSelect={onSelect} />
      </div>

      <LocationDetail
        locationId={selectedLocationId}
        onClose={onClose}
        onOpenQuiz={onOpenQuiz}
      />
    </div>
  );
}
