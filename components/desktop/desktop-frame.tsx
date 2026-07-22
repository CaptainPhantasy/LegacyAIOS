'use client';

import { ReactNode } from 'react';
import { Cpu, ExternalLink } from 'lucide-react';
import { useDesktopPreferences } from './use-desktop-preferences';
import Image from 'next/image';

interface DesktopFrameProps {
  children: ReactNode;
}

const themeStyles = {
  warm: {
    background: 'bg-gradient-to-b from-amber-50/90 via-orange-50/70 to-rose-100/50',
    topBar: 'bg-gradient-to-b from-amber-100/95 to-transparent',
    border: 'border-amber-200/30',
    text: 'text-amber-900',
    textMuted: 'text-amber-700/60',
    icon: 'text-amber-700',
    iconGlow: 'text-amber-600/50',
    brandGradient: 'from-amber-700 to-orange-600',
    buttonBg: 'bg-amber-100/50 hover:bg-amber-200/50',
    buttonText: 'text-amber-800 hover:text-amber-900',
    glowLeft: 'bg-amber-500/20',
    glowRight: 'bg-orange-500/20',
    bottomBar: 'from-transparent via-amber-500/10 to-transparent',
    frameInner: 'from-amber-100/30 via-orange-100/40 to-yellow-100/30',
    frameBorder: 'border-amber-200/20'
  },
  cool: {
    background: 'bg-gradient-to-b from-sky-50/90 via-blue-50/70 to-indigo-100/50',
    topBar: 'bg-gradient-to-b from-sky-100/95 to-transparent',
    border: 'border-sky-200/30',
    text: 'text-slate-800',
    textMuted: 'text-slate-600/60',
    icon: 'text-sky-700',
    iconGlow: 'text-sky-600/50',
    brandGradient: 'from-sky-600 to-indigo-600',
    buttonBg: 'bg-sky-100/50 hover:bg-sky-200/50',
    buttonText: 'text-sky-800 hover:text-sky-900',
    glowLeft: 'bg-sky-500/20',
    glowRight: 'bg-indigo-500/20',
    bottomBar: 'from-transparent via-sky-500/10 to-transparent',
    frameInner: 'from-sky-100/30 via-blue-100/40 to-indigo-100/30',
    frameBorder: 'border-sky-200/20'
  },
  midnight: {
    background: 'bg-gradient-to-b from-slate-900/95 via-slate-800/85 to-slate-900/75',
    topBar: 'bg-gradient-to-b from-slate-900/95 to-transparent',
    border: 'border-white/10',
    text: 'text-white',
    textMuted: 'text-white/60',
    icon: 'text-emerald-400',
    iconGlow: 'text-emerald-400/50',
    brandGradient: 'from-emerald-400 to-cyan-400',
    buttonBg: 'bg-white/5 hover:bg-emerald-500/20',
    buttonText: 'text-white/80 hover:text-emerald-300',
    glowLeft: 'bg-emerald-500/20',
    glowRight: 'bg-cyan-500/20',
    bottomBar: 'from-transparent via-emerald-500/10 to-transparent',
    frameInner: 'from-slate-800/30 via-slate-900/40 to-black/30',
    frameBorder: 'border-white/10'
  },
  legacy: {
    background: 'bg-gradient-to-br from-yellow-50/90 via-green-50/50 to-sky-100/40',
    topBar: 'bg-gradient-to-b from-yellow-100/90 via-emerald-50/50 to-transparent',
    border: 'border-gradient-to-r from-yellow-400/30 to-green-500/30',
    text: 'text-slate-900',
    textMuted: 'text-slate-700/70',
    icon: 'text-sky-600',
    iconGlow: 'text-sky-500/60',
    brandGradient: 'from-yellow-500 via-sky-500 to-green-500',
    buttonBg: 'bg-gradient-to-r from-yellow-100/50 to-green-100/50 hover:from-yellow-200/60 hover:to-green-200/60',
    buttonText: 'text-slate-800 hover:text-slate-900',
    glowLeft: 'bg-yellow-400/25',
    glowRight: 'bg-green-500/25',
    bottomBar: 'from-transparent via-sky-500/10 to-transparent',
    frameInner: 'from-yellow-100/30 via-sky-50/40 to-green-100/30',
    frameBorder: 'border-sky-400/20'
  },
  matcha: {
    background: 'bg-gradient-to-b from-green-50/90 via-emerald-50/70 to-lime-100/50',
    topBar: 'bg-gradient-to-b from-green-100/95 to-transparent',
    border: 'border-green-200/30',
    text: 'text-green-900',
    textMuted: 'text-green-700/60',
    icon: 'text-green-700',
    iconGlow: 'text-green-600/50',
    brandGradient: 'from-green-700 to-emerald-600',
    buttonBg: 'bg-green-100/50 hover:bg-green-200/50',
    buttonText: 'text-green-800 hover:text-green-900',
    glowLeft: 'bg-green-500/20',
    glowRight: 'bg-emerald-500/20',
    bottomBar: 'from-transparent via-green-500/10 to-transparent',
    frameInner: 'from-green-100/30 via-emerald-100/40 to-lime-100/30',
    frameBorder: 'border-green-200/20'
  },
  taro: {
    background: 'bg-gradient-to-b from-purple-50/90 via-violet-50/70 to-fuchsia-100/50',
    topBar: 'bg-gradient-to-b from-purple-100/95 to-transparent',
    border: 'border-purple-200/30',
    text: 'text-purple-900',
    textMuted: 'text-purple-700/60',
    icon: 'text-purple-700',
    iconGlow: 'text-purple-600/50',
    brandGradient: 'from-purple-700 to-violet-600',
    buttonBg: 'bg-purple-100/50 hover:bg-purple-200/50',
    buttonText: 'text-purple-800 hover:text-purple-900',
    glowLeft: 'bg-purple-500/20',
    glowRight: 'bg-violet-500/20',
    bottomBar: 'from-transparent via-purple-500/10 to-transparent',
    frameInner: 'from-purple-100/30 via-violet-100/40 to-fuchsia-100/30',
    frameBorder: 'border-purple-200/20'
  }
};

export function DesktopFrame({ children }: DesktopFrameProps) {
  const theme = useDesktopPreferences((state) => state.theme);
  const styles = themeStyles[theme] || themeStyles.warm;

  return (
    <div className={`fixed inset-0 overflow-hidden ${styles.background}`} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}>
      {/* Top Bar */}
      <div className={`relative z-0 flex h-12 items-center justify-between ${styles.topBar} backdrop-blur-xl border-b ${styles.border} px-6`}>
        {/* Logo and Brand */}
        <div className="flex items-center gap-3">
          <Image src="/newlogo.png" alt="LegacyAI Logo" width={100} height={40} className="h-10 w-auto object-contain" unoptimized />
        </div>

        {/* Center Text */}
        <div className="absolute left-1/2 -translate-x-1/2">
          <p className={`text-sm ${styles.textMuted} tracking-wide`}>
            Development Based Computing
          </p>
        </div>

        {/* Right Links */}
        <div className="flex items-center gap-4">
          <a
            href="https://legacyai.space"
            target="_blank"
            rel="noopener noreferrer"
            className={`group flex items-center gap-2 rounded-lg ${styles.buttonBg} px-4 py-1.5 text-sm ${styles.buttonText} transition-all`}
          >
            <span>Visit Site</span>
            <ExternalLink className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
          <button className={`text-sm ${styles.textMuted} hover:${styles.text} transition`}>
            Blog
          </button>
          <button className={`text-sm ${styles.textMuted} hover:${styles.text} transition`}>
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Main Content Area with Image Frame */}
      <div className="relative flex h-[calc(100vh-3rem)] items-center justify-center">
        <div className="relative w-full h-full max-w-full max-h-full">
          {/* Frame Image as Overlay */}
          <Image
            src="/newframe.png"
            alt="OS Frame"
            fill
            className="object-cover pointer-events-none z-10"
            style={{ imageRendering: 'auto' }}
            unoptimized
            priority
          />

          {/* Content Container - positioned inside the frame with padding to account for frame borders */}
          <div className="absolute inset-0 p-[2.5%]">
            <div className="relative w-full h-full overflow-hidden">
              {children}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Status Bar (Optional - Minimal) */}
      <div className={`absolute bottom-0 left-0 right-0 h-px bg-black/10 pointer-events-none z-50`}></div>
    </div>
  );
}