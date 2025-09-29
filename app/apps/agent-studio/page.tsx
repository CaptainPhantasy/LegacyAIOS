'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useMemo, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
const supabase = createClientComponentClient();

interface AgentRecord {
  id: string;
  name: string;
  description: string;
  systemPrompt: string;
  tools: string[];
  model: string;
  temperature: number;
  createdAt: string;
  updatedAt: string;
}

interface ToolDefinition {
  name: string;
  description: string;
  dryRun: boolean;
}

const modelOptions = [
  { value: 'anthropic/claude-3.5-sonnet', label: 'Claude 3.5 Sonnet' },
  { value: 'openai/gpt-4o', label: 'GPT-4o' },
  { value: 'openai/gpt-4o-mini', label: 'GPT-4o Mini' },
];

const emptyAgent = (): AgentRecord => {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name: 'New Agent',
    description: '',
    systemPrompt: 'You are an expert LegacyAI OS assistant.',
    tools: [],
    model: modelOptions[0].value,
    temperature: 0.3,
    createdAt: now,
    updatedAt: now,
  };
};

export default function AgentStudio() {
  const [agents, setAgents] = useState<AgentRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [tools, setTools] = useState<ToolDefinition[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [agentsRes, toolsRes] = await Promise.all([
          fetch('/api/agents', { cache: 'no-store' }),
          fetch('/api/tools/list', { cache: 'no-store' }),
        ]);

        if (!agentsRes.ok) throw new Error(await agentsRes.text());
        if (!toolsRes.ok) throw new Error(await toolsRes.text());

        const agentsData = await agentsRes.json();
        const loadedAgents: AgentRecord[] = agentsData.agents || [];
        setAgents(loadedAgents);
        if (loadedAgents.length > 0) {
          setSelectedId(loadedAgents[0].id);
        }

        const toolsData = await toolsRes.json();
        setTools(toolsData.tools || []);
      } catch (err: any) {
        setError(err.message ?? 'Failed to load agents');
      }
    })();
  }, []);

  const selectedAgent = useMemo(
    () => agents.find((agent) => agent.id === selectedId) ?? null,
    [agents, selectedId],
  );

  const persistAgents = async (nextAgents: AgentRecord[]) => {
    setSyncing(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');


      const response = await fetch('/api/agents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ agents: nextAgents }),
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
    } catch (err: any) {
      setError(err.message ?? 'Failed to save agents');
    } finally {
      setSyncing(false);
    }
  };

  const createAgent = () => {
    const agent = emptyAgent();
    const next = [agent, ...agents];
    setAgents(next);
    setSelectedId(agent.id);
    setIsEditing(true);
    persistAgents(next);
  };

  const duplicateAgent = (agent: AgentRecord) => {
    const copy = {
      ...agent,
      id: crypto.randomUUID(),
      name: `${agent.name} Copy`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const next = [copy, ...agents];
    setAgents(next);
    setSelectedId(copy.id);
    setIsEditing(true);
    persistAgents(next);
  };

  const deleteAgent = (id: string) => {
    const next = agents.filter((agent) => agent.id !== id);
    setAgents(next);
    if (selectedId === id) {
      setSelectedId(next[0]?.id ?? null);
      setIsEditing(false);
    }
    persistAgents(next);
  };

  const saveAgent = (updated: AgentRecord) => {
    const next = agents.map((agent) => (agent.id === updated.id ? updated : agent));
    setAgents(next);
    setIsEditing(false);
    persistAgents(next);
  };

  return (
    <div className="flex h-full  ">
      <aside className="w-72 border-r border-black/10 bg-black/5 text-slate-800 px-4 py-6">
        <div className="flex items-center justify-between">
          <h1 className="text-sm font-semibold text-slate-900 uppercase tracking-wide text-slate-500">Agent Roster</h1>
          <button
            onClick={createAgent} className="rounded-md bg-emerald-500 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-400" >
            New
          </button>
        </div>
        <div className="mt-4 space-y-3">
          {agents.map((agent) => (
            <div
              key={agent.id}
              className={`rounded-xl border px-3 py-3 text-sm transition ${
                selectedId === agent.id
                  ? 'border-emerald-400/60 bg-emerald-500/10'
                  : 'border-black/10 bg-white/5 hover:border-black/20'
              }`}
            >
              <button
                onClick={() => {
                  setSelectedId(agent.id);
                  setIsEditing(false);
                }} className="block w-full text-left" >
                <div className="font-semibold ">{agent.name}</div>
                <div className="mt-1 text-xs text-slate-500">
                  {new Date(agent.updatedAt).toLocaleString()}
                </div>
                <div className="mt-1 text-[11px] uppercase tracking-wide text-slate-500">
                  {agent.tools.length > 0 ? `${agent.tools.length} tools linked` : 'No tools'}
                </div>
              </button>
              <div className="mt-2 flex gap-2 text-[11px] text-slate-500">
                <button onClick={() => duplicateAgent(agent)} className="hover:text-slate-800">Duplicate</button>
                <button onClick={() => deleteAgent(agent.id)} className="hover:text-rose-600">Delete</button>
              </div>
            </div>
          ))}
          {agents.length === 0 && (
            <p className="text-xs text-slate-400">No agents yet. Create one to orchestrate tools.</p>
          )}
        </div>
        <div className="mt-6 text-[11px] text-slate-400">
          {syncing ? 'Saving...' : 'Synced'}
        </div>
        {error && <p className="mt-3 text-xs text-rose-600">{error}</p>}
      </aside>

      <main className="flex flex-1 overflow-hidden">
        {selectedAgent ? (
          <AgentEditor
            key={selectedAgent.id}
            agent={selectedAgent}
            tools={tools}
            isEditing={isEditing}
            onEdit={() => setIsEditing(true)}
            onSave={saveAgent}
            onCancel={() => setIsEditing(false)}
          />
        ) : (
          <div className="m-auto text-sm text-slate-500">Select an agent to edit or create a new one.</div>
        )}
      </main>
    </div>
  );
}

function AgentEditor({
  agent,
  tools,
  isEditing,
  onEdit,
  onSave,
  onCancel,
}: {
  agent: AgentRecord;
  tools: ToolDefinition[];
  isEditing: boolean;
  onEdit: () => void;
  onSave: (agent: AgentRecord) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(agent);

  useEffect(() => {
    setDraft(agent);
  }, [agent]);

  const toggleTool = (toolName: string) => {
    setDraft((prev) => ({
      ...prev,
      tools: prev.tools.includes(toolName)
        ? prev.tools.filter((name) => name !== toolName)
        : [...prev.tools, toolName],
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleSave = () => {
    onSave({ ...draft, updatedAt: new Date().toISOString() });
  };

  return (
    <div className="flex flex-1 overflow-hidden">
      <div className="flex-1 overflow-y-auto border-r border-black/10 bg-black/5 text-slate-800 px-6 py-6 space-y-6">
        <div className="flex items-center justify-between">
          {isEditing ? (
            <input
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="rounded-md border border-black/10 bg-black/10 px-3 py-2 text-lg font-semibold text-slate-900  focus:border-emerald-400 focus:outline-none" />
          ) : (
            <h2 className="text-xl font-semibold text-slate-900 ">{agent.name}</h2>
          )}
          {!isEditing ? (
            <button
              onClick={onEdit} className="rounded-md border border-black/10 bg-white/5 px-4 py-2 text-sm  hover:border-emerald-400/50 hover:bg-emerald-500/10" >
              Edit
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={handleSave} className="rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-400" >
                Save
              </button>
              <button
                onClick={onCancel} className="rounded-md border border-black/10 bg-white/5 px-4 py-2 text-sm  hover:border-black/20" >
                Cancel
              </button>
            </div>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500">Model</label>
            {isEditing ? (
              <select
                value={draft.model}
                onChange={(event) => setDraft({ ...draft, model: event.target.value })} className="mt-2 w-full rounded-md border border-black/10 bg-black/10 px-3 py-2 text-sm  focus:border-emerald-400 focus:outline-none" >
                {modelOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : (
              <p className="mt-2 text-sm text-slate-600">{draft.model}</p>
            )}
          </div>
          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500">Temperature</label>
            {isEditing ? (
              <input
                type="number" min={0}
                max={1}
                step={0.1}
                value={draft.temperature}
                onChange={(event) => setDraft({ ...draft, temperature: Number(event.target.value) })} className="mt-2 w-full rounded-md border border-black/10 bg-black/10 px-3 py-2 text-sm  focus:border-emerald-400 focus:outline-none" />
            ) : (
              <p className="mt-2 text-sm text-slate-600">{draft.temperature}</p>
            )}
          </div>
        </div>

        <div>
          <label className="text-xs uppercase tracking-wide text-slate-500">Description</label>
          {isEditing ? (
            <textarea
              value={draft.description}
              onChange={(event) => setDraft({ ...draft, description: event.target.value })}
              rows={3} className="mt-2 w-full rounded-md border border-black/10 bg-black/10 px-3 py-2 text-sm  focus:border-emerald-400 focus:outline-none" placeholder="Brief description of agent purpose" />
          ) : (
            <p className="mt-2 text-sm text-slate-700">{draft.description || 'No description'}</p>
          )}
        </div>

        <div>
          <label className="text-xs uppercase tracking-wide text-slate-500">System Prompt</label>
          {isEditing ? (
            <textarea
              value={draft.systemPrompt}
              onChange={(event) => setDraft({ ...draft, systemPrompt: event.target.value })}
              rows={10} className="mt-2 w-full rounded-md border border-black/10 bg-black/10 px-3 py-2 font-mono text-sm  focus:border-emerald-400 focus:outline-none" />
          ) : (
            <pre className="mt-2 max-h-64 overflow-auto rounded-md border border-black/10 bg-black/10 p-3 text-xs text-slate-700">
{draft.systemPrompt}
            </pre>
          )}
        </div>
      </div>

      <aside className="hidden w-80 flex-col border-l border-black/10 bg-black/5 px-5 py-6 text-sm text-slate-700 xl:flex">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tool Access</h3>
        <div className="mt-3 space-y-2">
          {tools.length === 0 ? (
            <p className="text-xs text-slate-400">No tools registered.</p>
          ) : (
            tools.map((tool) => {
              const enabled = draft.tools.includes(tool.name);
              return (
                <button
                  key={tool.name}
                  disabled={!isEditing}
                  onClick={() => toggleTool(tool.name)}
                  className={`w-full rounded-lg border px-3 py-2 text-left transition ${
                    enabled
                      ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-600'
                      : 'border-black/10 bg-white/5 opacity-60 hover:border-black/20'
                  } ${!isEditing ? 'cursor-not-allowed opacity-60' : ''}`}
                >
                  <div className="text-sm font-semibold text-slate-900">{tool.name}</div>
                  <p className="mt-1 text-xs text-slate-500">{tool.description}</p>
                  <div className="mt-2 text-[10px] uppercase tracking-wide text-slate-400">
                    {tool.dryRun ? 'Dry-run supported' : 'Live execution'}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
