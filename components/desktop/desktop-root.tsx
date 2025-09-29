'use client';

import { useEffect, useMemo, useState } from 'react';
import { WallpaperBackground } from './wallpaper';
import { WindowManager } from './window-manager';
import { StartMenu } from './start-menu';
import { Spotlight, SpotlightAction } from './spotlight';
import { windowDefinitions, windowRegistry } from './window-registry';
import { ChevronLeft, ChevronRight, ChevronUp, Target, RotateCcw } from 'lucide-react';
import { useDesktopStore, DesktopWindow } from './use-desktop-store';
import { useDesktopPreferences } from './use-desktop-preferences';

const STORAGE_KEY = 'legacyai-os/desktop';
const LEGACY_STORAGE_KEY = 'legacyai-os/windows';

interface PersistedDesktopState {
  version: number;
  windows: DesktopWindow[];
}

function serializeWindows(windows: DesktopWindow[]): DesktopWindow[] {
  return windows.map((window) => ({
    ...window,
    // Ensure values are serializable numbers
    position: { x: Math.round(window.position.x), y: Math.round(window.position.y) },
    size: { width: Math.round(window.size.width), height: Math.round(window.size.height) },
  }));
}

export function DesktopRoot() {
  const ensureWindow = useDesktopStore((state) => state.ensureWindow);
  const hydrateWindows = useDesktopStore((state) => state.hydrateWindows);
  const focusNextWindow = useDesktopStore((state) => state.focusNextWindow);
  const focusWindow = useDesktopStore((state) => state.focusWindow);
  const minimizeWindow = useDesktopStore((state) => state.minimizeWindow);
  const restoreWindow = useDesktopStore((state) => state.restoreWindow);
  const closeWindow = useDesktopStore((state) => state.closeWindow);
  const snapWindow = useDesktopStore((state) => state.snapWindow);
  const activeWindowId = useDesktopStore((state) => state.activeWindowId);
  const windows = useDesktopStore((state) => state.windows);
  const wallpaper = useDesktopPreferences((state) => state.wallpaper);

  const [spotlightOpen, setSpotlightOpen] = useState(false);

  // Load persisted layout once on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        hydrateWindows(parsed as DesktopWindow[]);
      } else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as PersistedDesktopState).windows)) {
        hydrateWindows((parsed as PersistedDesktopState).windows);
      }
    } catch (error) {
      console.warn('Failed to restore windows', error);
    }
  }, [hydrateWindows]);

  // Persist layout when windows change
  useEffect(() => {
    try {
      const payload: PersistedDesktopState = {
        version: 2,
        windows: serializeWindows(windows),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      if (localStorage.getItem(LEGACY_STORAGE_KEY)) {
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      }
    } catch (error) {
      console.warn('Failed to persist windows', error);
    }
  }, [windows]);


  // Keyboard shortcuts
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const meta = event.metaKey || event.ctrlKey;
      if (!meta) return;

      const key = event.key.toLowerCase();
      const activeId = activeWindowId;

      if (key === ' ') {
        event.preventDefault();
        setSpotlightOpen((prev) => !prev);
        return;
      }

      if (key === 'k') {
        event.preventDefault();
        setSpotlightOpen(true);
        return;
      }

      if (key === 'tab') {
        event.preventDefault();
        const direction = event.shiftKey ? -1 : 1;
        focusNextWindow(direction);
        return;
      }

      if (key === 'm' && activeId) {
        event.preventDefault();
        minimizeWindow(activeId);
        return;
      }

      if (key === 'w' && activeId) {
        event.preventDefault();
        closeWindow(activeId);
        return;
      }

      const isArrowKey = key === 'arrowleft' || key === 'arrowright' || key === 'arrowup' || key === 'arrowdown';
      if (isArrowKey && activeId && event.altKey) {
        event.preventDefault();
        if (key === 'arrowleft') {
          snapWindow(activeId, 'left');
        } else if (key === 'arrowright') {
          snapWindow(activeId, 'right');
        } else if (key === 'arrowup') {
          snapWindow(activeId, event.shiftKey ? 'top' : 'maximize');
        } else if (key === 'arrowdown') {
          snapWindow(activeId, event.shiftKey ? 'bottom' : 'center');
        }
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [activeWindowId, closeWindow, focusNextWindow, minimizeWindow, snapWindow]);

  const spotlightActions = useMemo<SpotlightAction[]>(() => {
    const applicationActions: SpotlightAction[] = windowDefinitions.map((definition) => ({
      id: `open-${definition.appId}`,
      label: `Open ${definition.title}`,
      description: definition.description,
      icon: definition.icon,
      group: 'Applications',
      keywords: [definition.appId, definition.title, ...(definition.keywords ?? [])],
      onSelect: () => {
        ensureWindow({ appId: definition.appId });
      },
    }));

    const windowActions: SpotlightAction[] = windows.flatMap((window) => {
      const definition = windowRegistry[window.appId];
      const baseKeywords = [window.title, window.appId, ...(definition?.keywords ?? [])];
      const icon = definition?.icon;

      const actions: SpotlightAction[] = [];

      if (window.state === 'minimized') {
        actions.push({
          id: `restore-${window.id}`,
          label: `Restore ${window.title}`,
          description: 'Bring this window back into view',
          icon,
          group: 'Active Windows',
          keywords: baseKeywords,
          onSelect: () => restoreWindow(window.id),
        });
      } else {
        actions.push({
          id: `focus-${window.id}`,
          label: `Focus ${window.title}`,
          description: 'Bring this window to the front',
          icon,
          group: 'Active Windows',
          keywords: baseKeywords,
          onSelect: () => focusWindow(window.id),
        });
        actions.push({
          id: `minimize-${window.id}`,
          label: `Minimize ${window.title}`,
          description: 'Minimize this window',
          icon,
          group: 'Active Windows',
          keywords: baseKeywords,
          shortcut: '⌘ M',
          onSelect: () => minimizeWindow(window.id),
        });
      }

      actions.push({
        id: `close-${window.id}`,
        label: `Close ${window.title}`,
        description: 'Close this window without saving state',
        icon,
        group: 'Active Windows',
        keywords: baseKeywords,
        shortcut: '⌘ W',
        onSelect: () => closeWindow(window.id),
      });

      return actions;
    });

    const desktopCommands: SpotlightAction[] = [];
    if (activeWindowId) {
      desktopCommands.push(
        {
          id: 'desktop-snap-left',
          label: 'Snap Active Window Left',
          description: 'Align the active window to the left half',
          icon: ChevronLeft,
          group: 'Desktop',
          keywords: ['snap', 'arrange', 'left'],
          shortcut: '⌘ ⌥ ←',
          onSelect: () => snapWindow(activeWindowId, 'left'),
        },
        {
          id: 'desktop-snap-right',
          label: 'Snap Active Window Right',
          description: 'Align the active window to the right half',
          icon: ChevronRight,
          group: 'Desktop',
          keywords: ['snap', 'arrange', 'right'],
          shortcut: '⌘ ⌥ →',
          onSelect: () => snapWindow(activeWindowId, 'right'),
        },
        {
          id: 'desktop-maximize',
          label: 'Maximize Active Window',
          description: 'Expand the active window to fill the desktop',
          icon: ChevronUp,
          group: 'Desktop',
          keywords: ['maximize', 'snap', 'full'],
          shortcut: '⌘ ⌥ ↑',
          onSelect: () => snapWindow(activeWindowId, 'maximize'),
        },
        {
          id: 'desktop-center',
          label: 'Center Active Window',
          description: 'Return the active window to its default size and position',
          icon: Target,
          group: 'Desktop',
          keywords: ['center', 'restore', 'snap'],
          shortcut: '⌘ ⌥ ↓',
          onSelect: () => snapWindow(activeWindowId, 'center'),
        },
      );
    }

    desktopCommands.push({
      id: 'desktop-reset-layout',
      label: 'Reset Saved Layout',
      description: 'Clear local window positions and reload defaults',
      icon: RotateCcw,
      group: 'Desktop',
      keywords: ['reset', 'layout', 'clear', 'defaults'],
      onSelect: () => {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(LEGACY_STORAGE_KEY);
        hydrateWindows([]);
      },
    });

    return [...applicationActions, ...windowActions, ...desktopCommands];
  }, [
    activeWindowId,
    closeWindow,
    ensureWindow,
    focusWindow,
    hydrateWindows,
    minimizeWindow,
    restoreWindow,
    snapWindow,
    windows,
  ]);

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      <WallpaperBackground key={wallpaper} preset={wallpaper} />
      <div className="relative z-10 flex h-full w-full flex-col">
        <div className="relative flex-1">
          <WindowManager />
        </div>
      </div>
      <StartMenu />
      <Spotlight open={spotlightOpen} onOpenChange={setSpotlightOpen} actions={spotlightActions} />
    </div>
  );
}
