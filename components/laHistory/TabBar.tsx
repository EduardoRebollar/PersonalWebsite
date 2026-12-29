'use client';

import { Award, CircleQuestionMark, LayoutDashboard, Map, SlidersHorizontal } from 'lucide-react';
import { cn } from '@/lib/cn';

// The navbar's buttons and the sidebar, along the bottom of an upright phone
// where a thumb can reach them.

export type TabKey = 'map' | 'journey' | 'dashboard';

const TABS = [
  { key: 'map', label: 'Map', Icon: Map },
  { key: 'journey', label: 'Journey', Icon: Award },
  { key: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
] as const;

export function TabBar({
  current,
  onTab,
  onOpenHelp,
  onOpenSettings,
}: {
  current: TabKey;
  onTab: (tab: TabKey) => void;
  onOpenHelp: () => void;
  onOpenSettings: () => void;
}) {
  return (
    <nav className="tab-bar" aria-label="Game">
      {TABS.map(({ key, label, Icon }) => (
        <button
          key={key}
          type="button"
          className={cn('tab-btn', current === key && 'active')}
          aria-current={current === key ? 'page' : undefined}
          onClick={() => onTab(key)}
        >
          <Icon aria-hidden />
          {label}
        </button>
      ))}
      <button type="button" className="tab-btn" onClick={onOpenHelp}>
        <CircleQuestionMark aria-hidden />
        Help
      </button>
      <button type="button" className="tab-btn" onClick={onOpenSettings}>
        <SlidersHorizontal aria-hidden />
        Settings
      </button>
    </nav>
  );
}
