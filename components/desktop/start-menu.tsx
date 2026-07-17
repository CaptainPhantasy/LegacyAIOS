'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Grid3x3, X, Search } from 'lucide-react';
import { windowDefinitions } from './window-registry';
import { useDesktopStore } from './use-desktop-store';
import { appIcons } from '@/components/icons/app-icons';

export function StartMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const ensureWindow = useDesktopStore((state) => state.ensureWindow);

  // Close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  // Close menu on Escape
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen]);

  const handleLaunchApp = (appId: string) => {
    ensureWindow({ appId });
    setIsOpen(false);
    setSearchQuery('');
  };

  // Filter apps based on search
  const filteredApps = searchQuery
    ? windowDefinitions.filter(
        (app) =>
          app.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          app.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          app.keywords?.some((k) => k.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : windowDefinitions;

  // Group apps by category
  const groupedApps = filteredApps.reduce((acc, app) => {
    const category = app.category || 'other';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(app);
    return acc;
  }, {} as Record<string, typeof windowDefinitions>);

  const categoryOrder = ['ai', 'development', 'workspace', 'utilities', 'automation', 'data', 'files', 'internet', 'system', 'other'];
  const categoryLabels: Record<string, string> = {
    ai: 'AI & Intelligence',
    development: 'Development',
    workspace: 'Workspace',
    utilities: 'Utilities',
    automation: 'Automation',
    data: 'Data & Analytics',
    files: 'Files & Storage',
    internet: 'Internet & Web',
    system: 'System',
    other: 'Other',
  };

  return (
    <>
      {/* Start Button */}
      <button
        ref={buttonRef}
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-8 left-8 z-40 flex h-14 w-14 items-center justify-center rounded-2xl border transition-all ${
          isOpen
            ? 'border-emerald-400 bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
            : 'border-white/30 bg-white/60 text-slate-700 hover:bg-white/80 shadow-lg'
        } backdrop-blur-xl`}
        title="Start Menu"
      >
        {isOpen ? <X size={24} /> : <Grid3x3 size={24} />}
      </button>

      {/* Start Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={menuRef}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed bottom-24 left-8 z-50 w-96 max-h-[600px] overflow-hidden rounded-3xl border border-white/30 bg-white/90 shadow-2xl backdrop-blur-2xl"
          >
            {/* Search Bar */}
            <div className="border-b border-gray-200/50 p-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Search apps..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl bg-gray-100/50 py-2 pl-10 pr-4 text-sm text-gray-700 placeholder-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  autoFocus
                />
              </div>
            </div>

            {/* Apps List */}
            <div className="max-h-[500px] overflow-y-auto p-4">
              {filteredApps.length === 0 ? (
                <div className="py-8 text-center text-sm text-gray-500">
                  No apps found matching &ldquo;{searchQuery}&rdquo;
                </div>
              ) : searchQuery ? (
                // Show filtered results without categories
                <div className="space-y-1">
                  {filteredApps.map((app) => {
                    const Icon = appIcons[app.appId] || appIcons['system-preferences'];
                    return (
                      <button
                        key={app.id}
                        onClick={() => handleLaunchApp(app.appId)}
                        className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-gray-100/70"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-gray-50 to-gray-100 group-hover:from-emerald-50 group-hover:to-emerald-100">
                          <Icon size={20} className="text-gray-600 group-hover:text-emerald-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-700">{app.title}</div>
                          {app.description && (
                            <div className="text-xs text-gray-500 truncate">{app.description}</div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                // Show categorized view
                <div className="space-y-4">
                  {categoryOrder.map((category) => {
                    const apps = groupedApps[category];
                    if (!apps || apps.length === 0) return null;

                    return (
                      <div key={category}>
                        <h3 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
                          {categoryLabels[category] || category}
                        </h3>
                        <div className="space-y-1">
                          {apps.map((app) => {
                            const Icon = appIcons[app.appId] || appIcons['system-preferences'];
                            return (
                              <button
                                key={app.id}
                                onClick={() => handleLaunchApp(app.appId)}
                                className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-gray-100/70"
                              >
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-gray-50 to-gray-100 group-hover:from-emerald-50 group-hover:to-emerald-100">
                                  <Icon size={20} className="text-gray-600 group-hover:text-emerald-600" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-sm font-medium text-gray-700">{app.title}</div>
                                  {app.description && (
                                    <div className="text-xs text-gray-500 truncate">{app.description}</div>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-gray-200/50 px-4 py-3">
              <div className="text-xs text-gray-400">
                {filteredApps.length} app{filteredApps.length !== 1 ? 's' : ''} available
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}