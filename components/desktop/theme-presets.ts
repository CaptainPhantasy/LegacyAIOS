'use client';

export type DesktopTheme = 'warm' | 'cool' | 'midnight' | 'legacy' | 'matcha' | 'taro';

interface WindowThemeClasses {
  wrapper: string;
  titleBar: string;
  title: string;
  body: string;
  controlBase: string;
  controlClose: string;
  controlMinimize: string;
  controlMaximize: string;
}

export const windowThemeClasses: Record<DesktopTheme, WindowThemeClasses> = {
  warm: {
    wrapper:
      'rounded-2xl overflow-hidden border-2 border-amber-200/40 bg-gradient-to-br from-amber-50/95 via-orange-50/90 to-yellow-50/85 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_20px_60px_0_rgba(251,191,36,0.12),0_8px_32px_0_rgba(251,146,60,0.15)] ring-1 ring-amber-200/30',
    titleBar:
      'flex h-10 items-center gap-3 border-b border-amber-200/40 bg-gradient-to-r from-amber-100/90 via-orange-100/85 to-yellow-100/80 px-4 backdrop-blur-xl shadow-sm',
    title: 'text-sm font-semibold text-amber-900 truncate',
    body: 'flex-1 overflow-hidden bg-gradient-to-br from-amber-50/80 via-orange-50/75 to-yellow-50/70 backdrop-blur-lg text-amber-900',
    controlBase: 'h-3.5 w-3.5 rounded-full transition-all duration-200 shadow-md ring-1 ring-amber-300/30',
    controlClose: 'bg-rose-400 hover:bg-rose-500 hover:shadow-rose-500/50 hover:scale-110',
    controlMinimize: 'bg-amber-300 hover:bg-amber-400 hover:shadow-amber-400/50 hover:scale-110',
    controlMaximize: 'bg-emerald-400 hover:bg-emerald-500 hover:shadow-emerald-500/50 hover:scale-110',
  },
  cool: {
    wrapper:
      'rounded-2xl overflow-hidden border-2 border-sky-300/40 bg-gradient-to-br from-sky-50/95 via-blue-50/90 to-indigo-50/85 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_20px_60px_0_rgba(59,130,246,0.12),0_8px_32px_0_rgba(99,102,241,0.15)] ring-1 ring-sky-200/30',
    titleBar:
      'flex h-10 items-center gap-3 border-b border-sky-300/40 bg-gradient-to-r from-sky-100/90 via-blue-100/85 to-indigo-100/80 px-4 backdrop-blur-xl shadow-sm',
    title: 'text-sm font-semibold text-sky-900 truncate',
    body: 'flex-1 overflow-hidden bg-gradient-to-br from-sky-50/80 via-blue-50/75 to-indigo-50/70 backdrop-blur-lg text-sky-900',
    controlBase: 'h-3.5 w-3.5 rounded-full transition-all duration-200 shadow-md ring-1 ring-sky-300/30',
    controlClose: 'bg-rose-400 hover:bg-rose-500 hover:shadow-rose-500/50 hover:scale-110',
    controlMinimize: 'bg-amber-300 hover:bg-amber-400 hover:shadow-amber-400/50 hover:scale-110',
    controlMaximize: 'bg-emerald-400 hover:bg-emerald-500 hover:shadow-emerald-500/50 hover:scale-110',
  },
  midnight: {
    wrapper:
      'rounded-2xl overflow-hidden border-2 border-slate-600/60 bg-gradient-to-br from-slate-800/95 via-slate-900/92 to-black/90 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_20px_60px_0_rgba(0,0,0,0.4),0_8px_32px_0_rgba(0,0,0,0.25)] ring-1 ring-slate-700/40',
    titleBar:
      'flex h-10 items-center gap-3 border-b border-slate-600/50 bg-gradient-to-r from-slate-800/95 via-slate-900/90 to-black/85 px-4 backdrop-blur-xl shadow-sm',
    title: 'text-sm font-medium text-emerald-100 truncate',
    body: 'flex-1 overflow-hidden bg-gradient-to-br from-slate-800/90 via-slate-900/85 to-black/80 backdrop-blur-lg text-slate-100',
    controlBase: 'h-3.5 w-3.5 rounded-full transition-all duration-200 shadow-md ring-1 ring-slate-600/40',
    controlClose: 'bg-rose-500 hover:bg-rose-400 hover:scale-110',
    controlMinimize: 'bg-amber-400 hover:bg-amber-300 hover:scale-110',
    controlMaximize: 'bg-emerald-500 hover:bg-emerald-400 hover:scale-110',
  },
  legacy: {
    wrapper:
      'rounded-2xl overflow-hidden border-2 border-sky-400/30 bg-gradient-to-br from-yellow-50/95 via-sky-50/90 to-green-50/85 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_20px_60px_0_rgba(34,211,238,0.12),0_8px_32px_0_rgba(34,197,94,0.15)] ring-1 ring-sky-300/30',
    titleBar:
      'flex h-10 items-center gap-3 border-b border-sky-400/30 bg-gradient-to-r from-yellow-100/90 via-sky-100/85 to-green-100/80 px-4 backdrop-blur-xl shadow-sm',
    title: 'text-sm font-semibold text-slate-900 truncate',
    body: 'flex-1 overflow-hidden bg-gradient-to-br from-yellow-50/80 via-sky-50/75 to-green-50/70 backdrop-blur-lg text-slate-900',
    controlBase: 'h-3.5 w-3.5 rounded-full transition-all duration-200 shadow-md ring-1 ring-sky-400/30',
    controlClose: 'bg-rose-400 hover:bg-rose-500 hover:shadow-rose-500/50 hover:scale-110',
    controlMinimize: 'bg-yellow-400 hover:bg-yellow-500 hover:shadow-yellow-500/50 hover:scale-110',
    controlMaximize: 'bg-green-400 hover:bg-green-500 hover:shadow-green-500/50 hover:scale-110',
  },
  matcha: {
    wrapper:
      'rounded-2xl overflow-hidden border-2 border-green-400/40 bg-gradient-to-br from-green-50/95 via-emerald-50/90 to-lime-50/85 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_20px_60px_0_rgba(34,197,94,0.12),0_8px_32px_0_rgba(132,204,22,0.15)] ring-1 ring-green-300/30',
    titleBar:
      'flex h-10 items-center gap-3 border-b border-green-400/40 bg-gradient-to-r from-green-100/90 via-emerald-100/85 to-lime-100/80 px-4 backdrop-blur-xl shadow-sm',
    title: 'text-sm font-semibold text-green-900 truncate',
    body: 'flex-1 overflow-hidden bg-gradient-to-br from-green-50/80 via-emerald-50/75 to-lime-50/70 backdrop-blur-lg text-green-900',
    controlBase: 'h-3.5 w-3.5 rounded-full transition-all duration-200 shadow-md ring-1 ring-green-400/30',
    controlClose: 'bg-rose-400 hover:bg-rose-500 hover:shadow-rose-500/50 hover:scale-110',
    controlMinimize: 'bg-amber-300 hover:bg-amber-400 hover:shadow-amber-400/50 hover:scale-110',
    controlMaximize: 'bg-emerald-400 hover:bg-emerald-500 hover:shadow-emerald-500/50 hover:scale-110',
  },
  taro: {
    wrapper:
      'rounded-2xl overflow-hidden border-2 border-purple-300/40 bg-gradient-to-br from-purple-50/95 via-violet-50/90 to-fuchsia-50/85 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_20px_60px_0_rgba(147,51,234,0.12),0_8px_32px_0_rgba(217,70,239,0.15)] ring-1 ring-purple-300/30',
    titleBar:
      'flex h-10 items-center gap-3 border-b border-purple-300/40 bg-gradient-to-r from-purple-100/90 via-violet-100/85 to-fuchsia-100/80 px-4 backdrop-blur-xl shadow-sm',
    title: 'text-sm font-semibold text-purple-900 truncate',
    body: 'flex-1 overflow-hidden bg-gradient-to-br from-purple-50/80 via-violet-50/75 to-fuchsia-50/70 backdrop-blur-lg text-purple-900',
    controlBase: 'h-3.5 w-3.5 rounded-full transition-all duration-200 shadow-md ring-1 ring-purple-400/30',
    controlClose: 'bg-rose-400 hover:bg-rose-500 hover:shadow-rose-500/50 hover:scale-110',
    controlMinimize: 'bg-amber-300 hover:bg-amber-400 hover:shadow-amber-400/50 hover:scale-110',
    controlMaximize: 'bg-emerald-400 hover:bg-emerald-500 hover:shadow-emerald-500/50 hover:scale-110',
  },
};

export interface DesktopThemeOption {
  id: DesktopTheme;
  label: string;
  description: string;
  previewGradient: string;
}

export const desktopThemeOptions: DesktopThemeOption[] = [
  {
    id: 'warm',
    label: 'Warm Light',
    description: 'Soft, warm tones with frosted glass effects.',
    previewGradient: 'from-amber-100 via-orange-100 to-rose-100',
  },
  {
    id: 'cool',
    label: 'Cool Blue',
    description: 'Crisp, cool tones with icy transparency.',
    previewGradient: 'from-sky-100 via-blue-100 to-indigo-200',
  },
  {
    id: 'midnight',
    label: 'Midnight Dark',
    description: 'Deep, dark tones for nighttime comfort.',
    previewGradient: 'from-slate-800 via-slate-700 to-slate-900',
  },
  {
    id: 'legacy',
    label: 'Legacy',
    description: 'Inspired by the LegacyAI logo with golden circuits and natural growth.',
    previewGradient: 'from-yellow-100 via-sky-100 to-green-100',
  },
  {
    id: 'matcha',
    label: 'Matcha Tea',
    description: 'Fresh green tones inspired by matcha bubble tea.',
    previewGradient: 'from-green-100 via-emerald-100 to-lime-100',
  },
  {
    id: 'taro',
    label: 'Taro Milk',
    description: 'Soft purple hues reminiscent of taro milk tea.',
    previewGradient: 'from-purple-100 via-violet-100 to-fuchsia-100',
  },
];