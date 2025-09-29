'use client';

import { create } from 'zustand';

import type { DesktopTheme } from './theme-presets';
import type { WallpaperPreset } from './wallpaper';

interface DesktopPreferencesState {
  wallpaper: WallpaperPreset;
  theme: DesktopTheme;
  setWallpaper: (preset: WallpaperPreset) => void;
  setTheme: (theme: DesktopTheme) => void;
}

export const useDesktopPreferences = create<DesktopPreferencesState>((set) => ({
  wallpaper: 'dreamy',
  theme: 'warm',
  setWallpaper: (preset) => set({ wallpaper: preset }),
  setTheme: (theme) => set({ theme }),
}));
