'use client';

import { useCallback, useMemo, useState } from 'react';
import {
  Activity,
  Search,
  ArrowUpDown,
  Maximize2,
  Minimize2,
  X,
  Focus,
  XCircle,
  MinusCircle,
  Sparkles,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { useDesktopStore } from '@/components/desktop/use-desktop-store';
import { aiClient } from '@/lib/ai/client';

type SortField = 'name' | 'size' | 'zIndex';
type SortOrder = 'asc' | 'desc';

interface AIOptimizationResult {
  suggestions: string[];
  reasoning: string;
}

export default function ProcessManagerApp() {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('zIndex');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [aiStatus, setAiStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [aiResult, setAiResult] = useState<AIOptimizationResult | null>(null);

  const windows = useDesktopStore((state) => state.windows);
  const focusWindow = useDesktopStore((state) => state.focusWindow);
  const minimizeWindow = useDesktopStore((state) => state.minimizeWindow);
  const closeWindow = useDesktopStore((state) => state.closeWindow);
  const restoreWindow = useDesktopStore((state) => state.restoreWindow);
  const snapWindow = useDesktopStore((state) => state.snapWindow);

  const handleFocus = useCallback(
    (id: string) => {
      focusWindow(id);
    },
    [focusWindow]
  );

  const handleMinimize = useCallback(
    (id: string) => {
      minimizeWindow(id);
    },
    [minimizeWindow]
  );

  const handleMaximize = useCallback(
    (id: string) => {
      snapWindow(id, 'maximize');
    },
    [snapWindow]
  );

  const handleClose = useCallback(
    (id: string) => {
      closeWindow(id);
    },
    [closeWindow]
  );

  const handleRestore = useCallback(
    (id: string) => {
      restoreWindow(id);
    },
    [restoreWindow]
  );

  const handleCloseAll = useCallback(() => {
    windows.forEach((window) => {
      closeWindow(window.id);
    });
  }, [windows, closeWindow]);

  const handleMinimizeAll = useCallback(() => {
    windows.forEach((window) => {
      if (window.state !== 'minimized') {
        minimizeWindow(window.id);
      }
    });
  }, [windows, minimizeWindow]);

  const handleSort = useCallback(
    (field: SortField) => {
      if (sortField === field) {
        setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortField(field);
        setSortOrder('asc');
      }
    },
    [sortField]
  );

  const optimizeLayout = useCallback(async () => {
    setAiStatus('loading');
    setAiResult(null);

    try {
      const windowData = windows.map((w) => ({
        id: w.id,
        title: w.title,
        size: w.size,
        position: w.position,
        state: w.state,
      }));

      const prompt = `Analyze this window layout and suggest optimizations:\n\n${JSON.stringify(windowData, null, 2)}\n\nProvide suggestions for better window organization, including which windows could be tiled, which should be minimized, and how to improve workflow. Respond with JSON: {"suggestions": ["suggestion1", "suggestion2", ...], "reasoning": "brief explanation"}`;

      const response = await aiClient.chat(
        [{ role: 'user', content: prompt }],
        {
          model: 'openai/gpt-4o-mini',
          responseFormat: 'json_object',
        }
      );

      const parsed = JSON.parse(response.content) as AIOptimizationResult;

      if (parsed.suggestions && Array.isArray(parsed.suggestions)) {
        setAiResult({
          suggestions: parsed.suggestions,
          reasoning: parsed.reasoning || 'Layout optimization suggestions',
        });
        setAiStatus('ready');
      } else {
        throw new Error('Invalid AI response format');
      }
    } catch (error) {
      console.error('AI optimization failed:', error);
      setAiStatus('error');
      setAiResult({
        suggestions: ['Unable to generate suggestions at this time'],
        reasoning: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }, [windows]);

  const filteredAndSortedWindows = useMemo(() => {
    let filtered = windows;

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = windows.filter(
        (window) =>
          window.title.toLowerCase().includes(query) ||
          window.appId.toLowerCase().includes(query)
      );
    }

    const sorted = [...filtered].sort((a, b) => {
      let compareValue = 0;

      if (sortField === 'name') {
        compareValue = a.title.localeCompare(b.title);
      } else if (sortField === 'size') {
        const sizeA = a.size.width * a.size.height;
        const sizeB = b.size.width * b.size.height;
        compareValue = sizeA - sizeB;
      } else if (sortField === 'zIndex') {
        compareValue = a.zIndex - b.zIndex;
      }

      return sortOrder === 'asc' ? compareValue : -compareValue;
    });

    return sorted;
  }, [windows, searchQuery, sortField, sortOrder]);

  const stats = useMemo(() => {
    const total = windows.length;
    const minimized = windows.filter((w) => w.state === 'minimized').length;
    const maximized = windows.filter((w) => w.state === 'maximized').length;
    const normal = windows.filter((w) => w.state === 'normal').length;

    return { total, minimized, maximized, normal };
  }, [windows]);

  return (
    <div className="flex h-full flex-col bg-slate-950 text-slate-100">
      <header className="flex items-center gap-3 border-b border-white/10 bg-slate-900/80 px-6 py-4">
        <Activity className="h-5 w-5 text-blue-300" />
        <div>
          <h1 className="text-lg font-semibold text-white">Process Manager</h1>
          <p className="text-xs text-slate-400">
            Manage running applications and windows
          </p>
        </div>
      </header>

      <div className="border-b border-white/10 bg-slate-900/60 px-6 py-4">
        <div className="mb-4 grid grid-cols-4 gap-4 text-center">
          <div className="rounded-lg border border-white/10 bg-white/5 p-3">
            <div className="text-2xl font-bold text-white">{stats.total}</div>
            <div className="text-xs text-slate-400">Total Windows</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-3">
            <div className="text-2xl font-bold text-green-300">{stats.normal}</div>
            <div className="text-xs text-slate-400">Normal</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-3">
            <div className="text-2xl font-bold text-yellow-300">{stats.minimized}</div>
            <div className="text-xs text-slate-400">Minimized</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-3">
            <div className="text-2xl font-bold text-blue-300">{stats.maximized}</div>
            <div className="text-xs text-slate-400">Maximized</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search windows..."
              className="w-full rounded-lg border border-white/10 bg-white/5 py-2 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-400/50 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleMinimizeAll}
            disabled={windows.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-100 hover:border-white/20 hover:bg-white/10 disabled:opacity-50"
          >
            <MinusCircle className="h-4 w-4" />
            Minimize All
          </button>
          <button
            type="button"
            onClick={handleCloseAll}
            disabled={windows.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-red-400/40 bg-red-500/10 px-4 py-2 text-sm text-red-200 hover:bg-red-500/20 disabled:opacity-50"
          >
            <XCircle className="h-4 w-4" />
            Close All
          </button>
          <button
            type="button"
            onClick={optimizeLayout}
            disabled={windows.length === 0 || aiStatus === 'loading'}
            className="inline-flex items-center gap-2 rounded-lg border border-purple-400/40 bg-purple-500/10 px-4 py-2 text-sm text-purple-200 hover:bg-purple-500/20 disabled:opacity-50"
          >
            {aiStatus === 'loading' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            AI Optimize
          </button>
        </div>
      </div>

      {aiResult && (
        <div className="border-b border-white/10 bg-slate-900/40 px-6 py-4">
          <div className="rounded-lg border border-purple-400/20 bg-purple-500/10 p-4">
            <div className="mb-2 flex items-center gap-2">
              {aiStatus === 'error' ? (
                <AlertCircle className="h-4 w-4 text-red-300" />
              ) : (
                <Sparkles className="h-4 w-4 text-purple-300" />
              )}
              <h3 className="text-sm font-semibold text-white">
                AI Layout Suggestions
              </h3>
            </div>
            <p className="mb-3 text-xs text-slate-300">{aiResult.reasoning}</p>
            <ul className="space-y-2 text-sm text-slate-200">
              {aiResult.suggestions.map((suggestion, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="mt-1 text-purple-300">&bull;</span>
                  <span>{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-hidden">
        <div className="h-full overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 border-b border-white/10 bg-slate-900/90 text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-6 py-3 text-left">
                  <button
                    type="button"
                    onClick={() => handleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Window
                    {sortField === 'name' && (
                      <ArrowUpDown className="h-3 w-3" />
                    )}
                  </button>
                </th>
                <th className="px-6 py-3 text-left">State</th>
                <th className="px-6 py-3 text-left">
                  <button
                    type="button"
                    onClick={() => handleSort('size')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Size
                    {sortField === 'size' && (
                      <ArrowUpDown className="h-3 w-3" />
                    )}
                  </button>
                </th>
                <th className="px-6 py-3 text-left">Position</th>
                <th className="px-6 py-3 text-left">
                  <button
                    type="button"
                    onClick={() => handleSort('zIndex')}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Layer
                    {sortField === 'zIndex' && (
                      <ArrowUpDown className="h-3 w-3" />
                    )}
                  </button>
                </th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredAndSortedWindows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    {searchQuery
                      ? 'No windows match your search'
                      : 'No windows are currently open'}
                  </td>
                </tr>
              ) : (
                filteredAndSortedWindows.map((window) => (
                  <tr
                    key={window.id}
                    className="hover:bg-white/5 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="font-medium text-white">{window.title}</div>
                      <div className="text-xs text-slate-400">{window.appId}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                          window.state === 'minimized'
                            ? 'bg-yellow-500/20 text-yellow-200'
                            : window.state === 'maximized'
                              ? 'bg-blue-500/20 text-blue-200'
                              : 'bg-green-500/20 text-green-200'
                        }`}
                      >
                        {window.state}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-300">
                      {window.size.width} &times; {window.size.height}
                    </td>
                    <td className="px-6 py-4 text-slate-300">
                      ({window.position.x}, {window.position.y})
                    </td>
                    <td className="px-6 py-4 text-slate-300">{window.zIndex}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        {window.state === 'minimized' ? (
                          <button
                            type="button"
                            onClick={() => handleRestore(window.id)}
                            className="rounded-md border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:border-white/20 hover:text-white"
                            title="Restore"
                          >
                            <Maximize2 className="h-4 w-4" />
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleFocus(window.id)}
                              className="rounded-md border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:border-white/20 hover:text-white"
                              title="Focus"
                            >
                              <Focus className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMinimize(window.id)}
                              className="rounded-md border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:border-white/20 hover:text-white"
                              title="Minimize"
                            >
                              <Minimize2 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMaximize(window.id)}
                              className="rounded-md border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:border-white/20 hover:text-white"
                              title="Maximize"
                            >
                              <Maximize2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleClose(window.id)}
                          className="rounded-md border border-red-400/40 bg-red-500/10 p-1.5 text-red-200 hover:bg-red-500/20"
                          title="Close"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}