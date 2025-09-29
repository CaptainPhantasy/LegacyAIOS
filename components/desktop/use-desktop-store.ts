'use client';

import { create } from 'zustand';
import { windowRegistry } from './window-registry';

export type WindowState = 'normal' | 'minimized' | 'maximized';

export type SnapMode = 'left' | 'right' | 'top' | 'bottom' | 'maximize' | 'center';

export interface DesktopWindow {
  id: string;
  appId: string;
  title: string;
  position: { x: number; y: number };
  size: { width: number; height: number };
  zIndex: number;
  state: WindowState;
}

export interface CreateWindowOptions {
  appId: string;
  position?: { x: number; y: number };
  size?: { width: number; height: number };
  focus?: boolean;
}

export interface DesktopStoreState {
  windows: DesktopWindow[];
  activeWindowId: string | null;
  zIndexCursor: number;
  createWindow: (options: CreateWindowOptions) => string | null;
  ensureWindow: (options: CreateWindowOptions) => string | null;
  focusWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  restoreWindow: (id: string) => void;
  updateWindow: (id: string, updates: Partial<DesktopWindow>) => void;
  closeWindow: (id: string) => void;
  snapWindow: (id: string, mode: SnapMode) => void;
  hydrateWindows: (windows: DesktopWindow[]) => void;
  focusNextWindow: (direction?: number) => void;
}

export const useDesktopStore = create<DesktopStoreState>((set, get) => ({
  windows: [],
  activeWindowId: null,
  zIndexCursor: 1,
  createWindow: ({ appId, position, size, focus = true }) => {
    const definition = windowRegistry[appId];
    if (!definition) {
      console.warn(`No window definition found for appId: ${appId}`);
      return null;
    }

    const id = crypto.randomUUID();
    const nextZ = get().zIndexCursor + 1;

    const windowEntry: DesktopWindow = {
      id,
      appId,
      title: definition.title,
      position:
        position ?? {
          x: definition.initialPosition?.x ?? 160,
          y: definition.initialPosition?.y ?? 120,
        },
      size:
        size ?? {
          width: definition.initialSize?.width ?? 960,
          height: definition.initialSize?.height ?? 640,
        },
      zIndex: focus ? nextZ : get().zIndexCursor,
      state: 'normal',
    };

    set((state) => ({
      windows: [...state.windows, windowEntry],
      activeWindowId: focus ? id : state.activeWindowId,
      zIndexCursor: focus ? nextZ : state.zIndexCursor,
    }));

    if (focus) {
      get().focusWindow(id);
    }

    return id;
  },
  ensureWindow: (options) => {
    const existing = get().windows.find((window) => window.appId === options.appId);
    if (existing) {
      if (existing.state === 'minimized') {
        get().restoreWindow(existing.id);
      } else if (options.focus !== false) {
        get().focusWindow(existing.id);
      }
      return existing.id;
    }
    return get().createWindow(options);
  },
  focusWindow: (id) => {
    const current = get();
    const target = current.windows.find((window) => window.id === id);
    if (!target) return;

    const nextZ = current.zIndexCursor + 1;
    set((state) => ({
      windows: state.windows.map((window) =>
        window.id === id
          ? {
              ...window,
              zIndex: nextZ,
              state: 'normal',
            }
          : window,
      ),
      activeWindowId: id,
      zIndexCursor: nextZ,
    }));
  },
  updateWindow: (id, updates) => {
    set((state) => ({
      windows: state.windows.map((window) =>
        window.id === id
          ? {
              ...window,
              ...updates,
              position: updates.position ?? window.position,
              size: updates.size ?? window.size,
            }
          : window,
      ),
    }));
  },
  minimizeWindow: (id) => {
    set((state) => ({
      windows: state.windows.map((window) =>
        window.id === id
          ? {
              ...window,
              state: 'minimized',
            }
          : window,
      ),
      activeWindowId: state.activeWindowId === id ? null : state.activeWindowId,
    }));
  },
  restoreWindow: (id) => {
    const window = get().windows.find((w) => w.id === id);
    if (!window) return;
    const nextZ = get().zIndexCursor + 1;
    set((state) => ({
      windows: state.windows.map((w) =>
        w.id === id
          ? {
              ...w,
              state: 'normal',
              zIndex: nextZ,
            }
          : w,
      ),
      activeWindowId: id,
      zIndexCursor: nextZ,
    }));
  },
  closeWindow: (id) => {
    set((state) => ({
      windows: state.windows.filter((window) => window.id !== id),
      activeWindowId: state.activeWindowId === id ? null : state.activeWindowId,
    }));
  },
  snapWindow: (id, mode) => {
    if (typeof window === 'undefined') return;
    const target = get().windows.find((window) => window.id === id);
    if (!target) return;

    const workArea = document.querySelector<HTMLElement>('[data-desktop-workarea]');
    if (!workArea) return;

    const rect = workArea.getBoundingClientRect();
    const definition = windowRegistry[target.appId];
    const minWidth = definition?.minSize?.width ?? 480;
    const minHeight = definition?.minSize?.height ?? 360;
    const margin = 16;

    const areaWidth = Math.max(rect.width - margin * 2, minWidth);
    const areaHeight = Math.max(rect.height - margin * 2, minHeight);
    if (areaWidth <= 0 || areaHeight <= 0) return;

    const clampDimensions = (width: number, height: number) => ({
      width: Math.min(Math.max(width, minWidth), areaWidth),
      height: Math.min(Math.max(height, minHeight), areaHeight),
    });

    let width = target.size.width;
    let height = target.size.height;
    let x = margin;
    let y = margin;

    switch (mode) {
      case 'left': {
        const dims = clampDimensions(areaWidth / 2, areaHeight);
        width = dims.width;
        height = dims.height;
        x = margin;
        y = margin;
        break;
      }
      case 'right': {
        const dims = clampDimensions(areaWidth / 2, areaHeight);
        width = dims.width;
        height = dims.height;
        x = margin + (areaWidth - width);
        y = margin;
        break;
      }
      case 'top': {
        const dims = clampDimensions(areaWidth, areaHeight / 2);
        width = dims.width;
        height = dims.height;
        x = margin;
        y = margin;
        break;
      }
      case 'bottom': {
        const dims = clampDimensions(areaWidth, areaHeight / 2);
        width = dims.width;
        height = dims.height;
        x = margin;
        y = margin + (areaHeight - height);
        break;
      }
      case 'maximize': {
        width = areaWidth;
        height = areaHeight;
        x = margin;
        y = margin;
        break;
      }
      case 'center':
      default: {
        const baseWidth = definition?.initialSize?.width ?? target.size.width;
        const baseHeight = definition?.initialSize?.height ?? target.size.height;
        const dims = clampDimensions(baseWidth, baseHeight);
        width = dims.width;
        height = dims.height;
        x = margin + Math.round((areaWidth - width) / 2);
        y = margin + Math.round((areaHeight - height) / 2);
        break;
      }
    }

    const nextPosition = { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
    const nextSize = { width: Math.round(width), height: Math.round(height) };

    get().updateWindow(id, { position: nextPosition, size: nextSize, state: 'normal' });
    get().focusWindow(id);
  },
  hydrateWindows: (windows) => {
    const seen = new Set<string>();
    const sanitized = windows
      .filter((window) => windowRegistry[window.appId])
      .map((window) => {
        const fallbackId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
        let id = typeof window.id === 'string' && window.id.length ? window.id : fallbackId;
        if (seen.has(id)) {
          id = `${id}-${typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10)}`;
        }
        seen.add(id);

        const definition = windowRegistry[window.appId];
        const minSize = definition?.minSize ?? { width: 480, height: 360 };

        return {
          ...window,
          id,
          position: {
            x: Number.isFinite(window.position?.x) ? window.position.x : definition?.initialPosition?.x ?? 160,
            y: Number.isFinite(window.position?.y) ? window.position.y : definition?.initialPosition?.y ?? 120,
          },
          size: {
            width: Math.max(Number.isFinite(window.size?.width) ? window.size.width : definition?.initialSize?.width ?? 960, minSize.width),
            height: Math.max(Number.isFinite(window.size?.height) ? window.size.height : definition?.initialSize?.height ?? 640, minSize.height),
          },
          zIndex: Number.isFinite(window.zIndex) ? window.zIndex : 1,
          state: window.state === 'minimized' || window.state === 'maximized' ? window.state : 'normal',
        } satisfies DesktopWindow;
      });

    const maxZ = sanitized.reduce((acc, window) => Math.max(acc, window.zIndex), 1);
    set({
      windows: sanitized,
      activeWindowId: sanitized.length ? sanitized[sanitized.length - 1].id : null,
      zIndexCursor: maxZ,
    });
  },
  focusNextWindow: (direction = 1) => {
    const candidates = get().windows.filter((window) => window.state !== 'minimized');
    if (candidates.length === 0) return;
    const sorted = [...candidates].sort((a, b) => a.zIndex - b.zIndex);
    const activeId = get().activeWindowId;
    let index = sorted.findIndex((window) => window.id === activeId);
    if (index === -1) {
      const target = sorted[sorted.length - 1];
      get().focusWindow(target.id);
      return;
    }
    index = (index + direction + sorted.length) % sorted.length;
    get().focusWindow(sorted[index].id);
  },
}));
