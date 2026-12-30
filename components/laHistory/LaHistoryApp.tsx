'use client';

import { type CSSProperties, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { HydrationGate } from './HydrationGate';
import { Navbar } from './Navbar';
import { MapScreen } from './MapScreen';
import { QuizView } from './QuizView';
import { Dashboard } from './Dashboard';
import { SettingsPanel } from './SettingsPanel';
import { KeyboardShortcuts } from './KeyboardShortcuts';
import { Tutorial } from './Tutorial';
import { MusicEngine } from './MusicEngine';
import { TabBar, type TabKey } from './TabBar';
import { useLaHistorySettings } from '@/stores/useLaHistorySettings';
import { isTyping } from '@/lib/laHistory/keys';
import { useGameLayout } from '@/lib/laHistory/layout';

// The concept-map editor brings the chat library with it, about a third of the
// game's script, and nobody opens it in the first few seconds. It loads once the
// player first touches anything, so it's there by the time they get to it.
const loadConceptMap = () => import('./ConceptMapView');
const ConceptMapView = lazy(() => loadConceptMap().then((m) => ({ default: m.ConceptMapView })));

export type ViewKey = 'map' | 'dashboard';

/** The Font Size setting's default. Reading text in the game is in rem, drawn at this setting. */
const BASE_FONT_SIZE = 15;

export function LaHistoryApp() {
  const [view, setView] = useState<ViewKey>('map');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [tutorialForce, setTutorialForce] = useState(false);
  const [selectedLocationId, setSelectedLocationId] = useState<number | null>(
    null,
  );
  const [quizLocationId, setQuizLocationId] = useState<number | null>(null);
  // The concept map opens as a full-screen overlay for a given era (launched
  // from the sidebar / dashboard), matching the original.
  const [conceptMapEra, setConceptMapEra] = useState<number | null>(null);

  // The journey sidebar. Beside the map it starts open; as a drawer, or as the
  // Journey tab on a phone, it starts closed.
  const { drawer, phone } = useGameLayout();
  const [sidebarOpen, setSidebarOpen] = useState(!drawer);
  const [wasDrawer, setWasDrawer] = useState(drawer);
  if (drawer !== wasDrawer) {
    setWasDrawer(drawer);
    setSidebarOpen(!drawer);
  }

  const showView = useCallback(
    (next: ViewKey) => {
      // Where the sidebar covers the map, going to the map puts it away.
      if (next === 'map' && (view !== 'map' || drawer)) setSidebarOpen(!drawer);
      setView(next);
    },
    [view, drawer],
  );

  const selectLocation = useCallback(
    (id: number) => {
      setSelectedLocationId(id);
      if (drawer) setSidebarOpen(false);
    },
    [drawer],
  );

  const tab: TabKey = view === 'dashboard' ? 'dashboard' : sidebarOpen ? 'journey' : 'map';
  function openTab(next: TabKey) {
    // Tapping Map again puts an open place away.
    if (next === 'map' && tab === 'map') setSelectedLocationId(null);
    setView(next === 'dashboard' ? 'dashboard' : 'map');
    setSidebarOpen(next === 'journey');
  }

  // The tour opens the sidebar for the steps about it, and puts it away again
  // where it would cover the map.
  useEffect(() => {
    function onTour(e: Event) {
      const open = (e as CustomEvent<boolean>).detail;
      if (open || drawer) setSidebarOpen(open);
    }
    window.addEventListener('lah:tutorial-sidebar', onTour);
    return () => window.removeEventListener('lah:tutorial-sidebar', onTour);
  }, [drawer]);

  // UI preferences applied to the scoped `.lah-root` element.
  const theme = useLaHistorySettings((s) => s.theme);
  const animations = useLaHistorySettings((s) => s.animations);
  const fontSize = useLaHistorySettings((s) => s.fontSize);
  const markerSize = useLaHistorySettings((s) => s.markerSize);
  const themeAttr = theme === 'light' ? 'light' : 'dark';
  const mapDark = theme === 'dark';

  // Rem sizes follow the page's root, so that is where the Font Size setting goes.
  useLayoutEffect(() => {
    if (fontSize === BASE_FONT_SIZE) return;
    const root = document.documentElement;
    root.style.fontSize = `${(fontSize / BASE_FONT_SIZE) * 100}%`;
    return () => {
      root.style.removeProperty('font-size');
    };
  }, [fontSize]);

  useEffect(() => {
    const warmUp = () => {
      window.removeEventListener('pointerdown', warmUp);
      window.removeEventListener('keydown', warmUp);
      // If this fails, opening the editor tries again.
      loadConceptMap().catch(() => {});
    };
    window.addEventListener('pointerdown', warmUp);
    window.addEventListener('keydown', warmUp);
    return () => {
      window.removeEventListener('pointerdown', warmUp);
      window.removeEventListener('keydown', warmUp);
    };
  }, []);

  // Global `?` toggles the keyboard-shortcuts overlay.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== '?' || isTyping(e.target)) return;
      e.preventDefault();
      setShortcutsOpen((o) => !o);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <HydrationGate>
      <div
        className="lah-root"
        data-theme={themeAttr}
        data-anim={animations}
        {...(mapDark ? { 'data-map-dark': '' } : {})}
        style={
          {
            '--font-size-base': `${fontSize}px`,
            '--marker-size': `${markerSize + 2}px`,
          } as CSSProperties
        }
      >
        <Navbar
          view={view}
          onViewChange={showView}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />

        {view === 'map' ? (
          <MapScreen
            selectedLocationId={selectedLocationId}
            sidebarOpen={sidebarOpen}
            onSidebarOpenChange={setSidebarOpen}
            onSelect={selectLocation}
            onClose={() => setSelectedLocationId(null)}
            onOpenQuiz={(id) => setQuizLocationId(id)}
            onOpenConceptMap={(eraOrder) => setConceptMapEra(eraOrder)}
          />
        ) : (
          <div className="dashboard-view" style={{ paddingTop: 'var(--nav-height)' }}>
            <Dashboard
              onOpenConceptMap={(eraOrder) => setConceptMapEra(eraOrder)}
              onGoToMap={() => showView('map')}
              onOpenLocation={(id) => {
                showView('map');
                selectLocation(id);
              }}
            />
          </div>
        )}

        {phone ? (
          <TabBar
            current={tab}
            onTab={openTab}
            onOpenHelp={() => setShortcutsOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        ) : null}

        {conceptMapEra != null ? (
          <Suspense
            fallback={
              <div className="cm-overlay open">
                <div className="cm-empty-state">
                  <div className="cm-empty-state-text">Loading concept-map editor…</div>
                </div>
              </div>
            }
          >
            <ConceptMapView
              key={conceptMapEra}
              eraOrder={conceptMapEra}
              onClose={() => setConceptMapEra(null)}
            />
          </Suspense>
        ) : null}

        {quizLocationId != null ? (
          <QuizView
            key={quizLocationId}
            locationId={quizLocationId}
            onClose={() => setQuizLocationId(null)}
          />
        ) : null}

        {settingsOpen ? (
          <SettingsPanel
            onClose={() => setSettingsOpen(false)}
            onReplayTutorial={() => {
              // The tour points at the map, so that has to be what's showing.
              showView('map');
              setTutorialForce(true);
            }}
          />
        ) : null}

        <KeyboardShortcuts
          open={shortcutsOpen}
          onClose={() => setShortcutsOpen(false)}
        />

        <Tutorial
          forceOpen={tutorialForce}
          onForceClose={() => setTutorialForce(false)}
        />
        <MusicEngine />
      </div>
    </HydrationGate>
  );
}
