'use client';
export const dynamic = 'force-dynamic';

import { useMemo, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';

interface QueryAnalysis {
  summary?: string;
  tables?: string[];
  filters?: string[];
  risks?: string[];
}

interface QueryResponse {
  sql: string;
  results: any[];
  analysis: QueryAnalysis | null;
  executed: boolean;
  dryRun: boolean;
}

interface QueryHistoryItem extends QueryResponse {
  id: string;
  naturalLanguage: string;
  createdAt: string;
}

function similarityScore(query: string, item: QueryHistoryItem): number {
  if (!query.trim()) return 1;
  const tokenize = (text: string) =>
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
  const queryTokens = new Set(tokenize(query));
  const itemTokens = new Set(tokenize(`${item.naturalLanguage} ${item.sql} ${(item.analysis?.tables || []).join(' ')}`));
  if (queryTokens.size === 0 || itemTokens.size === 0) return 0;
  let intersection = 0;
  queryTokens.forEach((token) => {
    if (itemTokens.has(token)) intersection += 1;
  });
  return intersection / queryTokens.size;
}

export default function DatabaseBrowser() {
  const [query, setQuery] = useState('');
  const [semanticQuery, setSemanticQuery] = useState('');
  const [dryRun, setDryRun] = useState(true);
  const [current, setCurrent] = useState<QueryResponse | null>(null);
  const [history, setHistory] = useState<QueryHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClientComponentClient();

  const filteredHistory = useMemo(() => {
    if (!semanticQuery.trim()) return history;
    return history
      .map((item) => ({ item, score: similarityScore(semanticQuery, item) }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .map(({ item }) => item);
  }, [history, semanticQuery]);

  const tableInsights = useMemo(() => {
    const counts = new Map<string, number>();
    history.forEach((item) => {
      item.analysis?.tables?.forEach((table) => {
        counts.set(table, (counts.get(table) ?? 0) + 1);
      });
    });
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [history]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!query.trim()) return;
    setIsLoading(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const response = await fetch('/api/db/query', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          naturalLanguage: query.trim(),
          projectId: null,
          dryRun,
          includeAnalysis: true,
        }),
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const data: QueryResponse = await response.json();
      setCurrent(data);

      const historyEntry: QueryHistoryItem = {
        id: crypto.randomUUID(),
        naturalLanguage: query.trim(),
        createdAt: new Date().toISOString(),
        ...data,
      };

      setHistory((prev) => [historyEntry, ...prev].slice(0, 20));
    } catch (err: any) {
      console.error(err);
      setError(err.message ?? 'Failed to execute query');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-full flex-col  ">
      <div className="border-b border-black/10 bg-black/5 text-slate-800 px-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Database Browser</h1>
            <p className="text-sm text-slate-600">
              Ask natural-language questions, preview generated SQL, and run queries with dry-run safety.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox" checked={dryRun}
              onChange={(event) => setDryRun(event.target.checked)} className="h-4 w-4 rounded border-black/20 bg-transparent" />
            Dry-run (preview only)
          </label>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          <form onSubmit={handleSubmit} className="rounded-2xl border border-black/10 bg-black/5 text-slate-800 p-6 shadow-lg">
            <label className="text-xs uppercase tracking-wide text-slate-500">Ask LegacyAI</label>
            <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-center">
              <input
                type="text" value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Example: Show Claude usage by day for the last week" className="flex-1 rounded-xl border border-black/10 bg-black/10 px-4 py-3 text-sm  focus:border-emerald-400 focus:outline-none" disabled={isLoading}
              />
              <button
                type="submit" disabled={isLoading || !query.trim()} className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-emerald-500/40 disabled:text-emerald-600" >
                {dryRun ? 'Preview SQL' : 'Run Query'}
              </button>
            </div>
            {error && (
              <p className="mt-3 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-600">{error}</p>
            )}
          </form>

          {current && (
            <div className="space-y-6">
              <section className="rounded-2xl border border-black/10 bg-black/5 text-slate-800 p-6 shadow-lg">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900 ">Generated SQL</h2>
                    <p className="text-xs text-slate-500">
                      {current.executed ? 'Executed with row-level security.' : 'Dry-run only — SQL not executed.'}
                    </p>
                  </div>
                  <div className="flex gap-2 text-[11px] uppercase tracking-wide text-slate-600">
                    <span className="rounded-full border border-black/20 px-2 py-0.5">
                      {current.executed ? 'Executed' : 'Preview'}
                    </span>
                    {current.dryRun && (
                      <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-amber-700">
                        Dry Run
                      </span>
                    )}
                  </div>
                </div>
                <pre className="mt-4 max-h-80 overflow-auto rounded-lg border border-black/10 bg-black/10 p-4 text-sm text-emerald-600">
{current.sql}
                </pre>
              </section>

              {current.analysis && (
                <section className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-6 text-emerald-100 shadow-lg">
                  <h2 className="text-lg font-semibold text-slate-900">AI Analysis</h2>
                  {current.analysis.summary && (
                    <p className="mt-3 text-sm text-emerald-50">{current.analysis.summary}</p>
                  )}
                  <div className="mt-4 grid gap-4 text-xs text-emerald-100 md:grid-cols-3">
                    <div>
                      <h3 className="font-semibold uppercase tracking-wide text-emerald-600">Tables</h3>
                      <ul className="mt-2 space-y-1">
                        {current.analysis.tables?.map((table) => (
                          <li key={table} className="rounded-md border border-emerald-400/30 bg-emerald-500/10 px-2 py-1">
                            {table}
                          </li>
                        )) || <li className="text-emerald-600/70">No tables detected</li>}
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-semibold uppercase tracking-wide text-emerald-600">Filters</h3>
                      <ul className="mt-2 space-y-1">
                        {current.analysis.filters?.map((filter, index) => (
                          <li key={`${filter}-${index}`} className="rounded-md border border-emerald-400/30 bg-emerald-500/10 px-2 py-1">
                            {filter}
                          </li>
                        )) || <li className="text-emerald-600/70">No filters detected</li>}
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-semibold uppercase tracking-wide text-emerald-600">Risks</h3>
                      <ul className="mt-2 space-y-1">
                        {current.analysis.risks && current.analysis.risks.length > 0 ? (
                          current.analysis.risks.map((risk, index) => (
                            <li key={`${risk}-${index}`} className="rounded-md border border-amber-400/30 bg-amber-400/10 px-2 py-1 text-amber-700">
                              {risk}
                            </li>
                          ))
                        ) : (
                          <li className="text-emerald-600/70">No risks flagged</li>
                        )}
                      </ul>
                    </div>
                  </div>
                </section>
              )}

              {!current.dryRun && current.results && (
                <section className="rounded-2xl border border-black/10 bg-black/5 text-slate-800 p-6 shadow-lg">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-slate-900 ">
                      Result Preview ({current.results.length} rows)
                    </h2>
                  </div>
                  {current.results.length > 0 ? (
                    <div className="mt-4 overflow-auto rounded-lg border border-black/10">
                      <table className="min-w-full divide-y divide-white/10 text-sm">
                        <thead className="bg-white/5 text-slate-700">
                          <tr>
                            {Object.keys(current.results[0]).map((key) => (
                              <th key={key} className="px-4 py-2 text-left font-medium uppercase tracking-wide">
                                {key}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {current.results.map((row, rowIndex) => (
                            <tr key={rowIndex} className="odd:bg-white/0 even:bg-white/5">
                              {Object.values(row).map((value: any, cellIndex) => (
                                <td key={cellIndex} className="px-4 py-2 text-xs text-slate-800">
                                  {String(value)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="mt-4 text-sm text-slate-600">Query executed but returned no rows.</p>
                  )}
                </section>
              )}
            </div>
          )}

          <section className="rounded-2xl border border-black/10 bg-black/5 text-slate-800 p-6 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 ">Query History</h2>
                <p className="text-xs text-slate-500">Semantic search your previous prompts and reuse safe SQL.</p>
              </div>
              <input
                type="text" value={semanticQuery}
                onChange={(event) => setSemanticQuery(event.target.value)}
                placeholder="Semantic search" className="rounded-lg border border-black/10 bg-black/10 px-3 py-2 text-xs  focus:border-emerald-400 focus:outline-none" />
            </div>
            <div className="mt-4 space-y-3 text-sm">
              {filteredHistory.length === 0 ? (
                <p className="text-slate-400">No queries yet. Run one to seed your history.</p>
              ) : (
                filteredHistory.map((item) => (
                  <div key={item.id} className="rounded-xl border border-black/10 bg-black/5 text-slate-800 p-4">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{new Date(item.createdAt).toLocaleString()}</span>
                      <span>{item.executed ? 'Executed' : 'Dry-run'}</span>
                    </div>
                    <div className="mt-2 font-medium ">{item.naturalLanguage}</div>
                    <pre className="mt-3 max-h-32 overflow-auto rounded-lg border border-black/10 bg-black/10 p-3 text-xs text-emerald-600">
{item.sql}
                    </pre>
                    {item.analysis?.tables && item.analysis.tables.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2 text-[11px] uppercase tracking-wide text-slate-600">
                        {item.analysis.tables.map((table) => (
                          <span key={table} className="rounded-full border border-black/20 px-2 py-0.5">
                            {table}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </main>

        <aside className="hidden w-80 flex-col border-l border-black/10 bg-black/5 px-5 py-6 text-sm text-slate-700 lg:flex">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Workspace Insights</h2>
            <div className="mt-3 space-y-2 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span>Saved queries</span>
                <span className="font-semibold ">{history.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Dry-run previews</span>
                <span className="font-semibold ">{history.filter((item) => item.dryRun).length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Executed safely</span>
                <span className="font-semibold ">{history.filter((item) => item.executed).length}</span>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Top Tables</h2>
            {tableInsights.length === 0 ? (
              <p className="mt-3 text-xs text-slate-400">Run queries to populate insights.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-xs">
                {tableInsights.map(([table, count]) => (
                  <li key={table} className="flex items-center justify-between rounded-md border border-black/10 bg-black/5 text-slate-800 px-3 py-2">
                    <span>{table}</span>
                    <span className="text-slate-500">{count}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
