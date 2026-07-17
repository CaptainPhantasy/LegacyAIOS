'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';

import { wallpaperGradients, wallpaperImages, wallpaperPresets, type WallpaperPreset } from '@/components/desktop/wallpaper';
import { desktopThemeOptions } from '@/components/desktop/theme-presets';
import { useDesktopPreferences } from '@/components/desktop/use-desktop-preferences';
import { useDesktopStore } from '@/components/desktop/use-desktop-store';

const wallpaperLabels: Record<WallpaperPreset, { label: string; description: string }> = {
  dreamy: { label: 'Dreamy Pixel', description: 'Abstract digital art with vibrant colors.' },
  nature: { label: 'Nature Landscape', description: 'Serene outdoor scene with trees and sky.' },
  urban: { label: 'Urban Architecture', description: 'Modern city buildings and skyline.' },
  mountain: { label: 'Mountain View', description: 'Majestic mountains and natural beauty.' },
  forest: { label: 'Forest Path', description: 'Peaceful wooded trail.' },
  ocean: { label: 'Ocean Waves', description: 'Calm sea and coastal scenery.' },
  sunset: { label: 'Sunset Bloom', description: 'Vibrant gradient inspired by the original LegacyAI desktop.' },
  golden: { label: 'Golden Hour', description: 'Soft ambers and roses for a breezy afternoon workspace.' },
  misty: { label: 'Misty Dawn', description: 'Muted twilight tones for a gentle, focused canvas.' },
  desert: { label: 'Desert Mirage', description: 'Warm apricot haze straight from the Mojave horizon.' },
};

export default function SystemPreferencesApp() {
  const wallpaper = useDesktopPreferences((state) => state.wallpaper);
  const theme = useDesktopPreferences((state) => state.theme);
  const setWallpaper = useDesktopPreferences((state) => state.setWallpaper);
  const setTheme = useDesktopPreferences((state) => state.setTheme);
  const hydrateWindows = useDesktopStore((state) => state.hydrateWindows);
  const [layoutResetState, setLayoutResetState] = useState<'idle' | 'success' | 'error'>('idle');

  const wallpaperOptions = useMemo(() => wallpaperPresets, []);

  const handleResetLayout = () => {
    try {
      localStorage.removeItem('legacyai-os/desktop');
      localStorage.removeItem('legacyai-os/windows');
      hydrateWindows([]);
      setLayoutResetState('success');
      setTimeout(() => setLayoutResetState('idle'), 3000);
    } catch (error) {
      console.warn('Failed to reset layout', error);
      setLayoutResetState('error');
      setTimeout(() => setLayoutResetState('idle'), 4000);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-black/10 bg-white/5 px-6 py-4">
        <h1 className="text-xl font-semibold text-slate-900">System Preferences</h1>
        <p className="text-sm text-slate-600">Personalize LegacyAI OS, tune the desktop feel, and manage saved layouts.</p>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Wallpaper</h2>
            <p className="text-sm text-slate-600">Choose a gradient backdrop that fits your vibe. Changes apply instantly.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {wallpaperOptions.map((preset) => {
              const metadata = wallpaperLabels[preset];
              const active = wallpaper === preset;
              return (
                <button
                  key={preset}
                  onClick={() => setWallpaper(preset)}
                  className={`group flex flex-col overflow-hidden rounded-2xl border p-0 text-left transition ${
                    active
                      ? 'border-emerald-400/70 shadow-lg shadow-emerald-500/25'
                      : 'border-black/20 hover:border-emerald-300/60 hover:shadow-lg hover:shadow-emerald-500/10'
                  }`}
                >
                  {preset in wallpaperImages ? (
                    <Image
                      src={wallpaperImages[preset as keyof typeof wallpaperImages]}
                      alt={metadata.label}
                      width={300}
                      height={128}
                      className="h-32 w-full object-cover"
                      unoptimized
                    />
                  ) : (
                    <div className={`h-32 bg-gradient-to-br ${wallpaperGradients[preset as keyof typeof wallpaperGradients] || wallpaperGradients.sunset}`} />
                  )}
                  <div className="space-y-1 px-4 py-3">
                    <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                      {metadata.label}
                      {active && <span className="text-xs uppercase text-emerald-600">Selected</span>}
                    </div>
                    <p className="text-xs text-slate-500">{metadata.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Window Theme</h2>
            <p className="text-sm text-slate-600">Switch the chrome and accent palette used across every app window.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-3">
            {desktopThemeOptions.map((option) => {
              const active = theme === option.id;
              return (
                <button
                  key={option.id}
                  onClick={() => setTheme(option.id)}
                  className={`flex flex-col gap-3 rounded-2xl border px-5 py-4 text-left transition ${
                    active
                      ? 'border-emerald-400/70 bg-black/5 text-slate-800 shadow-lg shadow-emerald-500/25'
                      : 'border-black/20 bg-black/5 text-slate-800 hover:border-emerald-300/60 hover:bg-black/10 text-slate-800'
                  }`}
                >
                  <div className={`h-20 rounded-xl bg-gradient-to-r ${option.previewGradient}`} />
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                      {option.label}
                      {active && <span className="text-xs uppercase text-emerald-600">Active</span>}
                    </div>
                    <p className="text-xs text-slate-600">{option.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Layout Persistence</h2>
            <p className="text-sm text-slate-600">
              Windows and preferences are stored locally under your browser profile. Resetting clears saved positions and
              reloads defaults.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-black/20 bg-black/5 text-slate-800 px-5 py-4">
            <button
              onClick={handleResetLayout}
              className="rounded-lg bg-rose-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-400"
            >
              Reset Saved Layout
            </button>
            <span className="text-xs text-slate-500">
              {layoutResetState === 'success'
                ? 'Layout cleared. Fresh desktop coming right up.'
                : layoutResetState === 'error'
                  ? 'Reset failed—check console for details.'
                  : 'Helpful if the desktop feels cluttered or out of sync.'}
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}

