'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LucideIcon } from 'lucide-react';

export interface SpotlightAction {
  id: string;
  label: string;
  description?: string;
  icon?: string | LucideIcon;
  shortcut?: string;
  keywords?: string[];
  group?: string;
  onSelect: () => void;
}

interface SpotlightProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actions?: SpotlightAction[];
}

export function Spotlight({ open, onOpenChange, actions = [] }: SpotlightProps) {
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setHighlightedIndex(0);
      const timeout = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(timeout);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return actions;

    const tokens = trimmed.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return actions;

    return actions.filter((action) => {
      const searchTarget = [
        action.label,
        action.description ?? '',
        ...(action.keywords ?? []),
        action.group ?? '',
      ]
        .join(' ')
        .toLowerCase();

      return tokens.every((token) => searchTarget.includes(token));
    });
  }, [actions, query]);

  useEffect(() => {
    if (highlightedIndex >= filtered.length) {
      setHighlightedIndex(filtered.length > 0 ? filtered.length - 1 : 0);
    }
  }, [filtered.length, highlightedIndex]);

  const handleSelect = (action: SpotlightAction) => {
    onOpenChange(false);
    action.onSelect();
  };

  const handleInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIndex((prev) => (filtered.length === 0 ? 0 : Math.min(prev + 1, filtered.length - 1)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((prev) => (filtered.length === 0 ? 0 : Math.max(prev - 1, 0)));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const action = filtered[highlightedIndex];
      if (action) {
        handleSelect(action);
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      onOpenChange(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="pointer-events-auto fixed inset-0 z-40 flex items-start justify-center bg-slate-900/40 backdrop-blur"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => onOpenChange(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="mt-24 w-full max-w-2xl overflow-hidden rounded-3xl border border-white/20 bg-white/80 shadow-2xl backdrop-blur-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="border-b border-white/30 px-6 py-4">
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Search apps or commands"
                className="w-full bg-transparent text-lg text-slate-700 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <div className="max-h-72 overflow-y-auto px-2 py-4">
              {filtered.length === 0 ? (
                <div className="rounded-2xl px-4 py-6 text-center text-sm text-slate-500">No results.</div>
              ) : (
                <ul className="space-y-1">
                  {filtered.map((action, index) => {
                    const previous = filtered[index - 1];
                    const showGroup = action.group && action.group !== previous?.group;

                    return (
                      <li key={action.id}>
                        {showGroup && (
                          <div className="px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                            {action.group}
                          </div>
                        )}
                      <button
                          onClick={() => handleSelect(action)}
                          onMouseEnter={() => setHighlightedIndex(index)}
                          className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm transition ${
                            highlightedIndex === index
                              ? 'border-emerald-300 bg-white shadow-md'
                              : 'border-white/20 bg-white/60 hover:border-emerald-200 hover:bg-white'
                          }`}
                      >
                          <div className="flex min-w-0 items-center gap-3">
                            {action.icon && (
                              typeof action.icon === 'string' ? (
                                <span className="text-lg leading-none">{action.icon}</span>
                              ) : (
                                <action.icon size={18} className="text-slate-600" />
                              )
                            )}
                            <div className="min-w-0">
                              <div className="truncate text-sm font-medium text-slate-700">{action.label}</div>
                              {action.description && (
                                <div className="mt-1 truncate text-xs text-slate-500">{action.description}</div>
                              )}
                            </div>
                          </div>
                          {action.shortcut && (
                            <span className="ml-4 whitespace-nowrap text-[11px] font-medium uppercase tracking-wide text-slate-400">
                              {action.shortcut}
                            </span>
                          )}
                      </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
