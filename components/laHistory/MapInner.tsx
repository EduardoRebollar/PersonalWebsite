'use client';

// Leaflet integration for the 1:1 replica. Loaded lazily by MapView via a
// useEffect import (see CLAUDE.md: never next/dynamic({ ssr: false }) under
// Next 16). Restyled to the original parchment map: Esri basemap tiles,
// teardrop `.map-marker` icons with fog-of-war states, rich thumbnail
// tooltips, an era-filter pill bar, and a location search box.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Maximize } from 'lucide-react';

import { cn } from '@/lib/cn';
import { locations } from '@/content/data/laHistory/locations';
import { ERA_META } from '@/lib/laHistory/display';
import { mapShortcut } from '@/lib/laHistory/keys';
import { useGameLayout } from '@/lib/laHistory/layout';
import { playSfx } from '@/lib/laHistory/sfx';
import { Music } from '@/lib/laHistory/music';
import {
  isLocationUnlocked,
  locationsInEra,
} from '@/lib/laHistory/gamification';
import { useLaHistoryStore } from '@/stores/useLaHistoryStore';
import {
  useLaHistorySettings,
  type MapTile,
} from '@/stores/useLaHistorySettings';
import { ERA_KEYS, type EraKey, type Location } from '@/types/laHistory';
import { PinList } from './PinList';
import { ALL_PINS, LA_CENTER, LA_ZOOM, useMapCamera } from './useMapCamera';

// CARTO's basemaps started requiring an API key (tiles render an "API KEY
// REQUIRED" watermark), so the three styles map onto keyless Esri ArcGIS
// equivalents. The setting keys stay the CARTO names because they're persisted
// in visitors' localStorage. The gray canvases ship unlabeled, so they pair
// with Esri's matching label overlay.
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';
const TILE_LAYERS: Record<MapTile, { base: string; labels?: string }> = {
  voyager: { base: `${ESRI}/World_Street_Map/MapServer/tile/{z}/{y}/{x}` },
  positron: {
    base: `${ESRI}/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
    labels: `${ESRI}/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`,
  },
  dark_matter: {
    base: `${ESRI}/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
    labels: `${ESRI}/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}`,
  },
};
const TILE_ATTRIBUTION =
  'Tiles &copy; <a href="https://www.esri.com/">Esri</a> &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors, and the GIS user community';

const LA_MAX_BOUNDS: [[number, number], [number, number]] = [
  [33.65, -118.8],
  [34.45, -117.55],
];
// A phone has to zoom out further to hold every pin, and has to slide a pin near
// the edge of the city up above the open sheet.
const SMALL_MAX_BOUNDS: [[number, number], [number, number]] = [
  [33.2, -119.3],
  [34.9, -117.1],
];

/** Pins closer than this on screen can't be told apart with a finger. */
const CROWDED = 30;

type Props = {
  selectedLocationId: number | null;
  onSelect: (locationId: number) => void;
};

// Marker dimensions from the marker-size setting (mirrors the original
// getMarkerDimensions): visual = base + 2 (matches --marker-size), with a
// 12px padded container so shadows / hover scale aren't clipped.
function markerDims(base: number) {
  const visual = base + 2;
  const padded = visual + 12;
  return { padded, offset: [0, -(visual + 8)] as [number, number] };
}

function buildIcon(args: {
  color: string;
  emoji: string;
  visited: boolean;
  unlocked: boolean;
  padded: number;
}): L.DivIcon {
  const { color, emoji, visited, unlocked, padded } = args;
  const classes = [
    'map-marker',
    visited && 'visited',
    !unlocked && 'locked',
    unlocked && 'unlocked',
  ]
    .filter(Boolean)
    .join(' ');
  const borderColor = unlocked ? 'rgba(255,255,255,0.9)' : '#ccc';
  return L.divIcon({
    className: '',
    html: `<div class="${classes}" style="background:${color};border-color:${borderColor}"><div class="map-marker-inner">${emoji}</div></div>`,
    iconSize: [padded, padded],
    iconAnchor: [padded / 2, padded - 6],
    popupAnchor: [0, -(padded - 6)],
  });
}

/** Recompute Leaflet's size when its container resizes (sidebar collapse). */
function ResizeInvalidator() {
  const map = useMap();
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);
  return null;
}

/** Soft tick on every zoom (matches the original map.js zoom cue). */
function ZoomSound() {
  useMapEvents({ zoomend: () => playSfx('zoom') });
  return null;
}

/** Put the pin list away as soon as the map moves or is tapped. */
function CloseOnMove({ onMove }: { onMove: () => void }) {
  useMapEvents({ click: onMove, dragstart: onMove, zoomstart: onMove });
  return null;
}

export function MapInner({ selectedLocationId, onSelect }: Props) {
  const visited = useLaHistoryStore((s) => s.visited);
  const quizPasses = useLaHistoryStore((s) => s.quizPasses);
  const conceptMaps = useLaHistoryStore((s) => s.conceptMaps);
  const mapTile = useLaHistorySettings((s) => s.mapTile);
  const markerSize = useLaHistorySettings((s) => s.markerSize);
  const dims = markerDims(markerSize);

  const [activeEras, setActiveEras] = useState<Set<EraKey>>(
    () => new Set<EraKey>(ERA_KEYS),
  );
  const [query, setQuery] = useState('');

  const { small, phone, touch } = useGameLayout();
  const [map, setMap] = useState<L.Map | null>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const showAllPins = useMapCamera(map, { selectedId: selectedLocationId, small, phone });
  // The places a tap found under one finger (small screens only).
  const [tapped, setTapped] = useState<number[]>([]);
  const clearTapped = useCallback(() => setTapped([]), []);

  // Slash: search. R: back to the starting view.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const key = mapShortcut(e);
      if (key === '/') {
        e.preventDefault(); // or the slash is typed into the box
        searchInput.current?.focus();
      } else if (key === 'r') showAllPins();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showAllPins]);

  const markers = useMemo(() => {
    return (locations as readonly Location[]).map((loc) => {
      const meta = ERA_META[loc.era];
      const unlocked = isLocationUnlocked(loc, { quizPasses, conceptMaps });
      const wasVisited = !!visited[loc.slug];
      return {
        loc,
        meta,
        unlocked,
        visited: wasVisited,
        color: unlocked ? meta.color : '#9e9e9e',
        emoji: unlocked ? meta.emoji : '🔒',
      };
    });
  }, [visited, quizPasses, conceptMaps]);

  const visibleMarkers = useMemo(
    () =>
      markers.filter(
        (m) =>
          !m.unlocked || activeEras.size === 0 || activeEras.has(m.loc.era),
      ),
    [markers, activeEras],
  );

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return markers
      .filter((m) => m.unlocked && m.loc.name.toLowerCase().includes(q))
      .slice(0, 6);
  }, [markers, query]);

  function openPlace(loc: Location) {
    setTapped([]);
    playSfx('marker-click');
    Music.play(loc.era);
    onSelect(loc.id);
  }

  function pressPin({ loc, unlocked }: { loc: Location; unlocked: boolean }) {
    if (small && map) {
      const at = (l: Location) => map.latLngToContainerPoint([l.latitude, l.longitude]);
      const here = at(loc);
      const near = visibleMarkers.filter((m) => at(m.loc).distanceTo(here) < CROWDED);
      if (near.length > 1 || !unlocked) {
        playSfx(near.some((m) => m.unlocked) ? 'panel-open' : 'locked');
        setTapped(near.map((m) => m.loc.id));
        return;
      }
    }
    if (unlocked) openPlace(loc);
    else playSfx('locked');
  }

  function toggleEra(era: EraKey) {
    playSfx('filter-toggle');
    setTapped([]);
    setActiveEras((prev) => {
      const next = new Set(prev);
      if (next.has(era)) next.delete(era);
      else next.add(era);
      return next;
    });
  }

  const tappedPins = markers.filter((m) => tapped.includes(m.loc.id));

  return (
    <>
      <MapContainer
        key={small ? 'small' : 'wide'}
        ref={setMap}
        {...(small
          ? {
              bounds: ALL_PINS,
              boundsOptions: { paddingTopLeft: [28, 160], paddingBottomRight: [28, 44] },
              minZoom: 9,
              zoomSnap: 0.25,
              maxBounds: SMALL_MAX_BOUNDS,
            }
          : {
              center: LA_CENTER,
              zoom: LA_ZOOM,
              minZoom: 11,
              maxBounds: LA_MAX_BOUNDS,
            })}
        maxBoundsViscosity={1.0}
        scrollWheelZoom
        zoomControl
        style={{ height: '100%', width: '100%', background: 'var(--bg)' }}
      >
        <TileLayer
          key={mapTile}
          attribution={TILE_ATTRIBUTION}
          url={TILE_LAYERS[mapTile].base}
          maxZoom={19}
        />
        {TILE_LAYERS[mapTile].labels && (
          <TileLayer
            key={`${mapTile}-labels`}
            url={TILE_LAYERS[mapTile].labels}
            maxZoom={19}
          />
        )}
        <ResizeInvalidator />
        <ZoomSound />
        <CloseOnMove onMove={clearTapped} />
        {visibleMarkers.map(({ loc, unlocked, visited: v, color, emoji }) => (
          <Marker
            key={loc.id}
            position={[loc.latitude, loc.longitude]}
            icon={buildIcon({ color, emoji, visited: v, unlocked, padded: dims.padded })}
            eventHandlers={{
              click: () => pressPin({ loc, unlocked }),
            }}
            keyboard
            alt={`${loc.name}${unlocked ? '' : ' (locked)'}`}
          >
            {touch ? null : (
              <Tooltip
                direction="top"
                offset={dims.offset}
                opacity={0.97}
                className={loc.imageUrl ? 'marker-tooltip-with-thumb' : ''}
              >
                {loc.imageUrl ? (
                  <div className="marker-tooltip-rich">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={loc.imageUrl}
                      className="marker-tooltip-thumb"
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="marker-tooltip-name">{loc.name}</span>
                  </div>
                ) : (
                  loc.name
                )}
              </Tooltip>
            )}
            {!unlocked && !small ? (
              <Popup maxWidth={240}>
                <div className="map-popup-name">🔒 {loc.name}</div>
                <div className="map-popup-locked">
                  {lockedHint(loc, { quizPasses, conceptMaps })}
                </div>
              </Popup>
            ) : null}
          </Marker>
        ))}
      </MapContainer>

      {small ? (
        <button
          type="button"
          id="map-reset-btn"
          aria-label="Show every pin"
          title="Show every pin"
          onClick={showAllPins}
        >
          <Maximize aria-hidden />
        </button>
      ) : null}

      <div id="era-filter-bar">
        {ERA_KEYS.map((key) => {
          const meta = ERA_META[key];
          const active = activeEras.has(key);
          return (
            <button
              key={key}
              type="button"
              className={cn('era-filter-btn', active && 'active')}
              style={
                active ? { background: meta.color, borderColor: meta.color } : undefined
              }
              onClick={() => toggleEra(key)}
              aria-pressed={active}
            >
              {meta.emoji} {meta.filterLabel}
            </button>
          );
        })}
      </div>

      <div id="map-search-wrap">
        <input
          ref={searchInput}
          id="map-search-input"
          type="search"
          placeholder="Search locations…"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setQuery('');
            // Put the on-screen keyboard away so the results aren't behind it.
            if (e.key === 'Enter' && touch) e.currentTarget.blur();
          }}
          aria-label="Search locations"
        />
        {searchResults.length > 0 ? (
          <div id="map-search-results">
            {searchResults.map((m) => (
              <button
                key={m.loc.id}
                type="button"
                className="map-search-result"
                onClick={() => {
                  playSfx('search-ping');
                  setTapped([]);
                  searchInput.current?.blur();
                  onSelect(m.loc.id);
                  setQuery('');
                }}
              >
                <span className="map-search-result-name">{m.loc.name}</span>
                <span className="map-search-result-era">
                  {m.meta.emoji} {m.meta.label}
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {tappedPins.length > 0 ? (
        <PinList
          key={tapped.join()}
          pins={tappedPins.map(({ loc, unlocked }) => ({
            loc,
            unlocked,
            hint: unlocked ? '' : lockedHint(loc, { quizPasses, conceptMaps }),
          }))}
          onPick={openPlace}
          onClose={clearTapped}
        />
      ) : null}
    </>
  );
}

function lockedHint(
  loc: Location,
  state: {
    quizPasses: Record<string, { passed: boolean } | undefined>;
    conceptMaps: Record<number, { submitted: boolean } | undefined>;
  },
): string {
  const prevOrder = loc.eraOrder - 1;
  const prevLocs = locationsInEra(prevOrder);
  if (prevLocs.length === 0) {
    return 'Complete earlier quizzes and submit the concept map to unlock this era.';
  }
  const label = ERA_META[prevLocs[0]!.era].label;
  const passed = prevLocs.filter((l) => state.quizPasses[l.slug]?.passed).length;
  const total = prevLocs.length;
  const quizDone = passed >= total;
  const cmDone = !!state.conceptMaps[prevOrder]?.submitted;
  if (quizDone && !cmDone) {
    return `Submit the ${label} era concept map to unlock this era.`;
  }
  if (cmDone && !quizDone) {
    const needed = total - passed;
    return `Pass ${needed} more quiz${needed === 1 ? '' : 'zes'} in the ${label} era to unlock this.`;
  }
  return `Pass all ${label} era quizzes (${passed}/${total} done) and submit the ${label} concept map.`;
}
