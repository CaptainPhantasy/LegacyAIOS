'use client';

import { useDesktopPreferences } from './use-desktop-preferences';

export interface ThemeClasses {
  // Content areas
  contentBg: string; // Main content background with subtle theme tint
  panelBg: string; // Panel/card background with higher contrast
  sidebarBg: string; // Sidebar background
  headerBg: string; // Header/toolbar background

  // Text colors
  textPrimary: string; // Main text color
  textSecondary: string; // Secondary/muted text
  textMuted: string; // Very muted text

  // Borders
  borderLight: string; // Light border
  borderMedium: string; // Medium border
  borderStrong: string; // Strong border

  // Interactive elements
  buttonPrimary: string; // Primary button style
  buttonSecondary: string; // Secondary button style
  inputBg: string; // Input background
  inputBorder: string; // Input border

  // Special elements
  codeBg: string; // Code block background
  highlightBg: string; // Highlighted/selected background
  successBg: string; // Success state background
  errorBg: string; // Error state background
}

const themeClasses: Record<string, ThemeClasses> = {
  warm: {
    contentBg: 'bg-gradient-to-br from-amber-50/40 via-orange-50/30 to-yellow-50/40',
    panelBg: 'bg-gradient-to-br from-amber-100/60 to-orange-100/50 border border-amber-200/30',
    sidebarBg: 'bg-gradient-to-b from-amber-100/70 to-orange-100/60 border-r border-amber-200/30',
    headerBg: 'bg-gradient-to-r from-amber-100/80 to-orange-100/70 border-b border-amber-200/30',

    textPrimary: 'text-amber-900',
    textSecondary: 'text-amber-700',
    textMuted: 'text-amber-600/70',

    borderLight: 'border-amber-200/20',
    borderMedium: 'border-amber-300/30',
    borderStrong: 'border-amber-400/40',

    buttonPrimary: 'bg-amber-500 hover:bg-amber-400 text-white',
    buttonSecondary: 'bg-amber-100/60 hover:bg-amber-200/60 text-amber-900 border border-amber-300/30',
    inputBg: 'bg-amber-50/50 focus:bg-amber-50/70',
    inputBorder: 'border-amber-300/30 focus:border-amber-400/50',

    codeBg: 'bg-amber-900/10',
    highlightBg: 'bg-amber-200/30',
    successBg: 'bg-emerald-100/40 border-emerald-300/30',
    errorBg: 'bg-rose-100/40 border-rose-300/30',
  },
  cool: {
    contentBg: 'bg-gradient-to-br from-sky-50/40 via-blue-50/30 to-indigo-50/40',
    panelBg: 'bg-gradient-to-br from-sky-100/60 to-blue-100/50 border border-sky-300/30',
    sidebarBg: 'bg-gradient-to-b from-sky-100/70 to-blue-100/60 border-r border-sky-300/30',
    headerBg: 'bg-gradient-to-r from-sky-100/80 to-blue-100/70 border-b border-sky-300/30',

    textPrimary: 'text-sky-900',
    textSecondary: 'text-sky-700',
    textMuted: 'text-sky-600/70',

    borderLight: 'border-sky-200/20',
    borderMedium: 'border-sky-300/30',
    borderStrong: 'border-sky-400/40',

    buttonPrimary: 'bg-sky-500 hover:bg-sky-400 text-white',
    buttonSecondary: 'bg-sky-100/60 hover:bg-sky-200/60 text-sky-900 border border-sky-300/30',
    inputBg: 'bg-sky-50/50 focus:bg-sky-50/70',
    inputBorder: 'border-sky-300/30 focus:border-sky-400/50',

    codeBg: 'bg-sky-900/10',
    highlightBg: 'bg-sky-200/30',
    successBg: 'bg-emerald-100/40 border-emerald-300/30',
    errorBg: 'bg-rose-100/40 border-rose-300/30',
  },
  midnight: {
    contentBg: 'bg-gradient-to-br from-slate-800/60 via-slate-900/70 to-black/60',
    panelBg: 'bg-gradient-to-br from-slate-800/80 to-slate-900/90 border border-slate-600/30',
    sidebarBg: 'bg-gradient-to-b from-slate-800/90 to-slate-900/95 border-r border-slate-600/30',
    headerBg: 'bg-gradient-to-r from-slate-800/95 to-slate-900/90 border-b border-slate-600/30',

    textPrimary: 'text-emerald-100',
    textSecondary: 'text-slate-300',
    textMuted: 'text-slate-400/70',

    borderLight: 'border-slate-700/30',
    borderMedium: 'border-slate-600/40',
    borderStrong: 'border-slate-500/50',

    buttonPrimary: 'bg-emerald-500 hover:bg-emerald-400 text-black',
    buttonSecondary: 'bg-slate-700/60 hover:bg-slate-600/60 text-emerald-100 border border-slate-600/40',
    inputBg: 'bg-slate-900/50 focus:bg-slate-800/70',
    inputBorder: 'border-slate-600/40 focus:border-emerald-400/50',

    codeBg: 'bg-black/40',
    highlightBg: 'bg-emerald-500/20',
    successBg: 'bg-emerald-900/40 border-emerald-400/30',
    errorBg: 'bg-rose-900/40 border-rose-400/30',
  },
  legacy: {
    contentBg: 'bg-gradient-to-br from-yellow-50/40 via-sky-50/30 to-green-50/40',
    panelBg: 'bg-gradient-to-br from-yellow-100/60 via-sky-100/50 to-green-100/60 border border-sky-400/30',
    sidebarBg: 'bg-gradient-to-b from-yellow-100/70 via-sky-100/60 to-green-100/70 border-r border-sky-400/30',
    headerBg: 'bg-gradient-to-r from-yellow-100/80 via-sky-100/70 to-green-100/80 border-b border-sky-400/30',

    textPrimary: 'text-slate-900',
    textSecondary: 'text-slate-700',
    textMuted: 'text-slate-600/70',

    borderLight: 'border-sky-300/25',
    borderMedium: 'border-sky-400/35',
    borderStrong: 'border-sky-500/45',

    buttonPrimary: 'bg-gradient-to-r from-sky-500 to-green-500 hover:from-sky-400 hover:to-green-400 text-white',
    buttonSecondary: 'bg-gradient-to-r from-yellow-100/70 to-green-100/70 hover:from-yellow-200/70 hover:to-green-200/70 text-slate-900 border border-sky-400/35',
    inputBg: 'bg-white/60 focus:bg-white/80',
    inputBorder: 'border-sky-400/35 focus:border-sky-500/50',

    codeBg: 'bg-slate-900/10',
    highlightBg: 'bg-sky-300/35',
    successBg: 'bg-green-100/50 border-green-500/30',
    errorBg: 'bg-rose-100/50 border-rose-500/30',
  },
  matcha: {
    contentBg: 'bg-gradient-to-br from-green-50/40 via-emerald-50/30 to-lime-50/40',
    panelBg: 'bg-gradient-to-br from-green-100/60 to-emerald-100/50 border border-green-400/30',
    sidebarBg: 'bg-gradient-to-b from-green-100/70 to-emerald-100/60 border-r border-green-400/30',
    headerBg: 'bg-gradient-to-r from-green-100/80 to-emerald-100/70 border-b border-green-400/30',

    textPrimary: 'text-green-900',
    textSecondary: 'text-green-700',
    textMuted: 'text-green-600/70',

    borderLight: 'border-green-300/20',
    borderMedium: 'border-green-400/30',
    borderStrong: 'border-green-500/40',

    buttonPrimary: 'bg-green-500 hover:bg-green-400 text-white',
    buttonSecondary: 'bg-green-100/60 hover:bg-green-200/60 text-green-900 border border-green-400/30',
    inputBg: 'bg-green-50/50 focus:bg-green-50/70',
    inputBorder: 'border-green-400/30 focus:border-green-500/50',

    codeBg: 'bg-green-900/10',
    highlightBg: 'bg-green-200/30',
    successBg: 'bg-emerald-100/40 border-emerald-400/30',
    errorBg: 'bg-rose-100/40 border-rose-400/30',
  },
  taro: {
    contentBg: 'bg-gradient-to-br from-purple-50/40 via-violet-50/30 to-fuchsia-50/40',
    panelBg: 'bg-gradient-to-br from-purple-100/60 to-violet-100/50 border border-purple-300/30',
    sidebarBg: 'bg-gradient-to-b from-purple-100/70 to-violet-100/60 border-r border-purple-300/30',
    headerBg: 'bg-gradient-to-r from-purple-100/80 to-violet-100/70 border-b border-purple-300/30',

    textPrimary: 'text-purple-900',
    textSecondary: 'text-purple-700',
    textMuted: 'text-purple-600/70',

    borderLight: 'border-purple-300/20',
    borderMedium: 'border-purple-400/30',
    borderStrong: 'border-purple-500/40',

    buttonPrimary: 'bg-purple-500 hover:bg-purple-400 text-white',
    buttonSecondary: 'bg-purple-100/60 hover:bg-purple-200/60 text-purple-900 border border-purple-400/30',
    inputBg: 'bg-purple-50/50 focus:bg-purple-50/70',
    inputBorder: 'border-purple-400/30 focus:border-purple-500/50',

    codeBg: 'bg-purple-900/10',
    highlightBg: 'bg-purple-200/30',
    successBg: 'bg-emerald-100/40 border-emerald-300/30',
    errorBg: 'bg-rose-100/40 border-rose-300/30',
  },
};

export function useThemeClasses(): ThemeClasses {
  const theme = useDesktopPreferences((state) => state.theme);
  return themeClasses[theme] || themeClasses.warm;
}