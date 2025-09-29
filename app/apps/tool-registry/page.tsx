'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useMemo, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';

interface ToolDefinition {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, any>;
    required?: string[];
  };
  dryRun: boolean;
}

export default function ToolRegistryPage() {
  const [tools, setTools] = useState<ToolDefinition[]>([]);
  const [selectedTool, setSelectedTool] = useState<ToolDefinition | null>(null);
  const [argsJson, setArgsJson] = useState('{}');
  const [dryRun, setDryRun] = useState(true);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const supabase = createClientComponentClient();

  useEffect(() => {
    (async () => {
      try {
        const response = await fetch('/api/tools/list', { cache: 'no-store' });
        const data = await response.json();
        setTools(data.tools);
        setSelectedTool(data.tools[0] ?? null);
        if (data.tools[0]) {
          const template = buildTemplateArgs(data.tools[0]);
          setArgsJson(JSON.stringify(template, null, 2));
          setDryRun(data.tools[0].dryRun ?? true);
        }
      } catch (err) {
        console.error('Failed to load tools', err);
      }
    })();
  }, []);

  const schemaProperties = useMemo(() => {
    if (!selectedTool) return [];
    return Object.entries(selectedTool.parameters.properties || {});
  }, [selectedTool]);

  function buildTemplateArgs(tool: ToolDefinition) {
    const template: Record<string, any> = {};
    Object.entries(tool.parameters.properties || {}).forEach(([key, value]) => {
      if (value?.type === 'string') template[key] = '';
      else if (value?.type === 'number') template[key] = 0;
      else if (value?.type === 'array') template[key] = [];
      else template[key] = null;
    });
    return template;
  }

  const handleSelect = (tool: ToolDefinition) => {
    setSelectedTool(tool);
    setArgsJson(JSON.stringify(buildTemplateArgs(tool), null, 2));
    setDryRun(tool.dryRun ?? true);
    setResult(null);
    setError(null);
  };

  const handleExecute = async () => {
    if (!selectedTool) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      let parsedArgs: Record<string, any> = {};
      if (argsJson.trim()) {
        parsedArgs = JSON.parse(argsJson);
      }

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const response = await fetch('/api/tools/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          name: selectedTool.name,
          args: parsedArgs,
          dryRun,
        }),
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const data = await response.json();
      setResult(data.result);
    } catch (err: any) {
      console.error(err);
      setError(err.message ?? 'Failed to execute tool');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-full  ">
      <aside className="w-72 border-r border-black/10 bg-black/5 text-slate-800 px-4 py-6">
        <h1 className="text-sm font-semibold text-slate-900 uppercase tracking-wide text-slate-500">Tool Registry</h1>
        <p className="mt-2 text-xs text-slate-400">
          Browse integrated tools and dry-run their payloads before enabling them in automations.
        </p>
        <div className="mt-4 space-y-3">
          {tools.map((tool) => (
            <button
              key={tool.name}
              onClick={() => handleSelect(tool)}
              className={`w-full rounded-xl border px-3 py-3 text-left transition ${
                selectedTool?.name === tool.name
                  ? 'border-emerald-400/60 bg-emerald-500/10'
                  : 'border-black/10 bg-white/5 hover:border-black/20'
              }`}
            >
              <div className="text-sm font-semibold text-slate-900 ">{tool.name}</div>
              <p className="mt-1 text-xs text-slate-600 max-h-12 overflow-hidden">{tool.description}</p>
            </button>
          ))}
          {tools.length === 0 && <p className="text-xs text-slate-400">No tools registered.</p>}
        </div>
      </aside>

      <main className="flex flex-1 flex-col overflow-y-auto px-6 py-6 space-y-6">
        {selectedTool ? (
          <>
            <section className="rounded-2xl border border-black/10 bg-black/5 text-slate-800 p-6 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 ">{selectedTool.name}</h2>
                  <p className="text-sm text-slate-600">{selectedTool.description}</p>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox" checked={dryRun}
                    onChange={(event) => setDryRun(event.target.checked)} className="h-4 w-4 rounded border-black/20 bg-transparent" />
                  Dry-run mode
                </label>
              </div>
              <div className="mt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Parameters</h3>
                <ul className="mt-2 space-y-2 text-sm text-slate-700">
                  {schemaProperties.length === 0 ? (
                    <li className="text-slate-400">No parameters required.</li>
                  ) : (
                    schemaProperties.map(([key, value]) => (
                      <li key={key} className="rounded-lg border border-black/10 bg-black/5 text-slate-800 p-3">
                        <div className="flex items-center justify-between">
                          <span className="font-medium ">{key}</span>
                          <span className="text-xs uppercase tracking-wide text-slate-400">{value.type}</span>
                        </div>
                        {value.description && (
                          <p className="mt-1 text-xs text-slate-500">{value.description}</p>
                        )}
                        {selectedTool.parameters.required?.includes(key) && (
                          <span className="mt-2 inline-flex rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[11px] uppercase tracking-wide text-amber-700">
                            Required
                          </span>
                        )}
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </section>

            <section className="rounded-2xl border border-black/10 bg-black/5 text-slate-800 p-6 shadow-lg">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Arguments</h3>
              <textarea
                value={argsJson}
                onChange={(event) => setArgsJson(event.target.value)}
                rows={10} className="mt-3 w-full rounded-xl border border-black/10 bg-black/10 p-4 font-mono text-xs  focus:border-emerald-400 focus:outline-none" spellCheck={false}
              />
              {error && (
                <p className="mt-3 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-600">{error}</p>
              )}
              <button
                onClick={handleExecute}
                disabled={loading} className="mt-4 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-emerald-500/40 disabled:text-emerald-600" >
                {loading ? 'Running...' : dryRun ? 'Dry-run Tool' : 'Execute Tool'}
              </button>
            </section>

            <section className="rounded-2xl border border-black/10 bg-black/5 text-slate-800 p-6 shadow-lg">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Result</h3>
              {result ? (
                <pre className="mt-3 max-h-96 overflow-auto rounded-lg border border-black/10 bg-black/10 p-4 text-xs text-emerald-600">
{JSON.stringify(result, null, 2)}
                </pre>
              ) : (
                <p className="mt-3 text-sm text-slate-500">Run the tool to preview output.</p>
              )}
            </section>
          </>
        ) : (
          <div className="rounded-2xl border border-black/10 bg-black/5 p-6 text-sm text-slate-500">
            Select a tool to inspect schema and run a dry-run.
          </div>
        )}
      </main>
    </div>
  );
}
