'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useMemo, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
const supabase = createClientComponentClient();

interface PromptVersion {
  id: string;
  createdAt: string;
  summary: string;
  content: string;
}

interface PromptRecord {
  id: string;
  name: string;
  content: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  versions: PromptVersion[];
}

const emptyPrompt = (): PromptRecord => {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name: 'New Prompt',
    content: '',
    tags: [],
    createdAt: now,
    updatedAt: now,
    versions: [],
  };
};

export default function PromptStudio() {
  const [prompts, setPrompts] = useState<PromptRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const response = await fetch('/api/prompts', { cache: 'no-store' });
        if (!response.ok) throw new Error(await response.text());
        const data = await response.json();
        const loaded: PromptRecord[] = (data.prompts || []).map((prompt: any) => ({
          ...prompt,
          versions: prompt.versions || [],
        }));
        setPrompts(loaded);
        if (loaded.length > 0) {
          setSelectedId(loaded[0].id);
        }
      } catch (err: any) {
        setError(err.message ?? 'Failed to load prompts');
      }
    })();
  }, []);

  const selectedPrompt = useMemo(
    () => prompts.find((prompt) => prompt.id === selectedId) ?? null,
    [prompts, selectedId],
  );

  const persistPrompts = async (nextPrompts: PromptRecord[]) => {
    setSyncing(true);
    setError(null);
    try {
      const response = await fetch('/api/prompts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // Authorization handled by Supabase client
        },
        body: JSON.stringify({ prompts: nextPrompts }),
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
    } catch (err: any) {
      setError(err.message ?? 'Failed to save prompts');
    } finally {
      setSyncing(false);
    }
  };

  const createPrompt = () => {
    const prompt = emptyPrompt();
    const next = [prompt, ...prompts];
    setPrompts(next);
    setSelectedId(prompt.id);
    setIsEditing(true);
    persistPrompts(next);
  };

  const duplicatePrompt = (prompt: PromptRecord) => {
    const copy = {
      ...prompt,
      id: crypto.randomUUID(),
      name: `${prompt.name} Copy`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      versions: [...prompt.versions],
    };
    const next = [copy, ...prompts];
    setPrompts(next);
    setSelectedId(copy.id);
    setIsEditing(true);
    persistPrompts(next);
  };

  const deletePrompt = (promptId: string) => {
    const next = prompts.filter((prompt) => prompt.id !== promptId);
    setPrompts(next);
    if (selectedId === promptId) {
      setSelectedId(next[0]?.id ?? null);
      setIsEditing(false);
    }
    persistPrompts(next);
  };

  const savePrompt = (updated: PromptRecord) => {
    const next = prompts.map((prompt) => (prompt.id === updated.id ? updated : prompt));
    setPrompts(next);
    setIsEditing(false);
    persistPrompts(next);
  };

  return (
    <div className="flex h-full  ">
      <aside className="w-72 border-r border-black/10 bg-black/5 text-slate-800 px-4 py-6">
        <div className="flex items-center justify-between">
          <h1 className="text-sm font-semibold text-slate-900 uppercase tracking-wide text-slate-500">Prompt Library</h1>
          <button
            onClick={createPrompt} className="rounded-md bg-emerald-500 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-400" >
            New
          </button>
        </div>
        <div className="mt-4 space-y-3">
          {prompts.map((prompt, index) => (
            <div
              key={prompt.id}
              className={`rounded-xl border px-3 py-3 text-sm transition ${
                selectedId === prompt.id
                  ? 'border-emerald-400/60 bg-emerald-500/10'
                  : 'border-black/10 bg-white/5 hover:border-black/20'
              }`}
            >
              <button
                onClick={() => {
                  setSelectedId(prompt.id);
                  setIsEditing(false);
                }} className="block w-full text-left" >
                <div className="font-semibold ">{prompt.name}</div>
                <div className="mt-1 text-xs text-slate-500">
                  {new Date(prompt.updatedAt).toLocaleString()}
                </div>
                <div className="mt-1 flex flex-wrap gap-1 text-[11px] uppercase tracking-wide text-slate-500">
                  {prompt.tags.slice(0, 3).map((tag) => (
                    <span key={`${tag}-${index}`} className="rounded-full border border-black/20 px-2 py-0.5">
                      {tag}
                    </span>
                  ))}
                </div>
              </button>
              <div className="mt-2 flex gap-2 text-[11px] text-slate-500">
                <button onClick={() => duplicatePrompt(prompt)} className="hover:text-slate-800">Duplicate</button>
                <button onClick={() => deletePrompt(prompt.id)} className="hover:text-rose-600">Delete</button>
              </div>
            </div>
          ))}
          {prompts.length === 0 && (
            <p className="text-xs text-slate-400">No prompts yet. Create one to get started.</p>
          )}
        </div>
        <div className="mt-6 text-[11px] text-slate-400">
          {syncing ? 'Saving...' : 'Synced'}
        </div>
        {error && <p className="mt-3 text-xs text-rose-600">{error}</p>}
      </aside>

      <main className="flex flex-1 overflow-hidden">
        {selectedPrompt ? (
          <PromptEditor
            key={selectedPrompt.id}
            prompt={selectedPrompt}
            isEditing={isEditing}
            onEdit={() => setIsEditing(true)}
            onSave={savePrompt}
            onCancel={() => setIsEditing(false)}
          />
        ) : (
          <div className="m-auto text-sm text-slate-500">Select a prompt to edit or create a new one.</div>
        )}
      </main>
    </div>
  );
}

function PromptEditor({
  prompt,
  isEditing,
  onEdit,
  onSave,
  onCancel,
}: {
  prompt: PromptRecord;
  isEditing: boolean;
  onEdit: () => void;
  onSave: (prompt: PromptRecord) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(prompt.name);
  const [content, setContent] = useState(prompt.content);
  const [tags, setTags] = useState(prompt.tags.join(', '));

  const handleSave = () => {
    const now = new Date().toISOString();
    const newVersion: PromptVersion | null = content !== prompt.content
      ? {
          id: crypto.randomUUID(),
          createdAt: now,
          summary: `Updated by user on ${new Date(now).toLocaleString()}`,
          content: prompt.content,
        }
      : null;

    onSave({
      ...prompt,
      name,
      content,
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      updatedAt: now,
      versions: newVersion ? [newVersion, ...prompt.versions].slice(0, 10) : prompt.versions,
    });
  };

  return (
    <div className="flex flex-1 overflow-hidden">
      <div className="flex-1 overflow-y-auto border-r border-black/10 bg-black/5 text-slate-800 px-6 py-6">
        <div className="flex items-center justify-between">
          {isEditing ? (
            <input
              value={name}
              onChange={(event) => setName(event.target.value)} className="rounded-md border border-black/10 bg-black/10 px-3 py-2 text-lg font-semibold text-slate-900  focus:border-emerald-400 focus:outline-none" />
          ) : (
            <h2 className="text-xl font-semibold text-slate-900 ">{prompt.name}</h2>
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

        <div className="mt-6 space-y-5">
          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500">Tags</label>
            {isEditing ? (
              <input
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                placeholder="tag1, tag2, tag3" className="mt-2 w-full rounded-md border border-black/10 bg-black/10 px-3 py-2 text-sm  focus:border-emerald-400 focus:outline-none" />
            ) : (
              <div className="mt-2 flex flex-wrap gap-2 text-[11px] uppercase tracking-wide text-slate-600">
                {prompt.tags.length > 0 ? prompt.tags.map((tag, index) => (
                  <span key={`${tag}-${index}`} className="rounded-full border border-black/10 px-2 py-0.5">
                    {tag}
                  </span>
                )) : <span className="text-slate-400">No tags assigned.</span>}
              </div>
            )}
          </div>

          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500">Prompt Body</label>
            {isEditing ? (
              <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                rows={20} className="mt-2 w-full rounded-md border border-black/10 bg-black/10 p-3 font-mono text-sm  focus:border-emerald-400 focus:outline-none" placeholder="Enter prompt..." />
            ) : (
              <pre className="mt-2 max-h-[60vh] overflow-auto rounded-md border border-black/10 bg-black/10 p-3 text-xs text-slate-800">
{prompt.content || 'No content yet.'}
              </pre>
            )}
          </div>
        </div>
      </div>

      <aside className="hidden w-80 flex-col border-l border-black/10 bg-black/5 px-5 py-6 text-sm text-slate-700 xl:flex">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Version History</h3>
        <div className="mt-3 space-y-3">
          {prompt.versions.length === 0 ? (
            <p className="text-xs text-slate-400">No previous versions saved.</p>
          ) : (
            prompt.versions.map((version) => (
              <details key={version.id} className="rounded-lg border border-black/10 bg-black/5 text-slate-800 p-3">
                <summary className="cursor-pointer text-xs text-slate-600">
                  {new Date(version.createdAt).toLocaleString()}
                </summary>
                <p className="mt-2 text-xs text-slate-500">{version.summary}</p>
                <pre className="mt-2 max-h-40 overflow-auto rounded-md border border-black/10 bg-black/10 p-2 text-xs text-slate-700">
{version.content}
                </pre>
              </details>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
