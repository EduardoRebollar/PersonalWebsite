'use client';

import { useCallback, useEffect, useRef } from 'react';
import L from 'leaflet';
import { locations } from '@/content/data/laHistory/locations';
import { prefersReducedMotion } from '@/lib/motion';

// Where the map is looking. On a desktop it starts on a fixed view of the city
// that already holds every pin. On anything smaller it fits the pins to the space
// the search box, the filters and an open place leave free, and fits them again
// if the screen turns, until the visitor moves the map.

export const LA_CENTER: [number, number] = [34.05, -118.25];
export const LA_ZOOM = 11;
export const ALL_PINS = L.latLngBounds(locations.map((l) => [l.latitude, l.longitude]));

const PLACE_ZOOM = 13;
/** A pin stands about this tall above the point it marks. */
const PIN_HEIGHT = 40;

/** How far down the map the search box and the filters reach. */
function barsBottom(map: L.Map): number {
  const { top } = map.getContainer().getBoundingClientRect();
  const bars = document.querySelectorAll('#era-filter-bar, #map-search-input');
  return Math.max(0, ...[...bars].map((bar) => bar.getBoundingClientRect().bottom - top));
}

function showEveryPin(map: L.Map, animate: boolean) {
  map.fitBounds(ALL_PINS, {
    paddingTopLeft: [28, barsBottom(map) + PIN_HEIGHT + 6],
    paddingBottomRight: [28, 44],
    animate,
  });
}

/** Put a place in the middle of the part of the map that isn't covered. */
function showPlace(map: L.Map, id: number, underSheet: boolean, animate: boolean) {
  const place = locations.find((l) => l.id === id);
  if (!place) return;
  const spot = L.latLng(place.latitude, place.longitude);
  const zoom = Math.max(map.getZoom(), PLACE_ZOOM);
  const { y: height } = map.getSize();
  // The sheet may still be sliding up, so read where it comes to rest.
  const sheet = document.querySelector<HTMLElement>('.detail-panel.open');
  const bottom = underSheet && sheet ? sheet.offsetTop : height;
  const middle = (barsBottom(map) + bottom + PIN_HEIGHT) / 2;
  const centre = map.project(spot, zoom).subtract([0, middle - height / 2]);
  map.flyTo(map.unproject(centre, zoom), zoom, { duration: 0.9, animate });
}

/** Keeps the camera, and returns the button for looking at every pin again. */
export function useMapCamera(
  map: L.Map | null,
  { selectedId, small, phone }: { selectedId: number | null; small: boolean; phone: boolean },
): () => void {
  // What to keep in view if the map changes size: nothing once it has been moved.
  const holding = useRef<'pins' | 'place' | null>('pins');

  useEffect(() => {
    if (!map || !small) return;
    const container = map.getContainer();
    const letGo = () => {
      holding.current = null;
    };
    container.addEventListener('pointerdown', letGo);
    container.addEventListener('wheel', letGo, { passive: true });
    container.addEventListener('keydown', letGo);
    return () => {
      container.removeEventListener('pointerdown', letGo);
      container.removeEventListener('wheel', letGo);
      container.removeEventListener('keydown', letGo);
    };
  }, [map, small]);

  useEffect(() => {
    if (!map || !small) return;
    const hold = () => {
      if (holding.current === 'pins') showEveryPin(map, false);
      else if (holding.current === 'place' && selectedId != null) {
        showPlace(map, selectedId, phone, false);
      }
    };
    if (holding.current === 'pins' && selectedId == null) hold();
    map.on('resize', hold);
    return () => {
      map.off('resize', hold);
    };
  }, [map, small, phone, selectedId]);

  useEffect(() => {
    if (!map || selectedId == null) return;
    const animate = !prefersReducedMotion();
    if (small) {
      holding.current = null;
      map.invalidateSize({ pan: false });
      showPlace(map, selectedId, phone, animate);
      holding.current = 'place';
      return;
    }
    const place = locations.find((l) => l.id === selectedId);
    if (!place) return;
    map.flyTo([place.latitude, place.longitude], Math.max(map.getZoom(), PLACE_ZOOM), {
      duration: 0.9,
      animate,
    });
  }, [map, selectedId, small, phone]);

  return useCallback(() => {
    if (!map) return;
    const animate = !prefersReducedMotion();
    if (small) {
      holding.current = 'pins';
      showEveryPin(map, animate);
    } else {
      map.setView(LA_CENTER, LA_ZOOM, { animate });
    }
  }, [map, small]);
}
