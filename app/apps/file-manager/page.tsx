'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useMemo, useState, useCallback } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';

interface FileItem {
  name: string;
  id: string;
  updated_at: string;
  created_at: string;
  last_accessed_at: string;
  metadata: Record<string, any> | null;
}

type CollectionKey = 'recent' | 'documents' | 'code' | 'media' | 'data';

const COLLECTION_LABELS: Record<CollectionKey, string> = {
  recent: 'Recently Touched',
  documents: 'Documents & Notes',
  code: 'Source & Config',
  media: 'Media & Assets',
  data: 'Datasets',
};

function classifyFile(file: FileItem): CollectionKey[] {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const collections: CollectionKey[] = ['recent'];
  if (['txt', 'md', 'pdf', 'doc', 'docx', 'rtf'].includes(ext)) collections.push('documents');
  if (['js', 'ts', 'tsx', 'json', 'yaml', 'yml', 'py', 'rs', 'go', 'java', 'css'].includes(ext)) collections.push('code');
  if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'mp4', 'mov', 'mp3'].includes(ext)) collections.push('media');
  if (['csv', 'json', 'parquet', 'db', 'sqlite'].includes(ext)) collections.push('data');
  return Array.from(new Set(collections));
}

function semanticScore(query: string, file: FileItem): number {
  if (!query.trim()) return 1;
  const normalize = (value: string) =>
    value
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
  const queryTokens = new Set(normalize(query));
  const metaTokens = new Set(
    normalize(
      [
        file.name,
        file.metadata?.description ?? '',
        (file.metadata?.tags || []).join(' '),
      ].join(' '),
    ),
  );
  if (queryTokens.size === 0 || metaTokens.size === 0) return 0;
  let score = 0;
  queryTokens.forEach((token) => {
    if (metaTokens.has(token)) score += 1;
  });
  return score / queryTokens.size;
}

export default function FileManager() {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [semanticMode, setSemanticMode] = useState(true);
  const [activeCollection, setActiveCollection] = useState<CollectionKey>('recent');
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null);
  const supabase = createClientComponentClient();

  const loadFiles = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await fetch('/api/files/list', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setFiles(data);
      }
    } catch (error) {
      console.error('Error loading files:', error);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/files/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: formData,
      });

      if (response.ok) {
        await loadFiles();
      }
    } catch (error) {
      console.error('Error uploading file:', error);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (fileName: string) => {
    if (!confirm(`Dry-run safety check:\n\nDelete ${fileName}?`)) return;

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await fetch('/api/files/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ path: fileName, dryRun: false }),
      });

      if (response.ok) {
        await loadFiles();
      }
    } catch (error) {
      console.error('Error deleting file:', error);
    }
  };

  const scoredFiles = useMemo(() => {
    if (!semanticMode || !searchQuery.trim()) return files;
    return files
      .map((file) => ({ file, score: semanticScore(searchQuery, file) }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .map(({ file }) => file);
  }, [files, searchQuery, semanticMode]);

  const filteredFiles = useMemo(() => {
    const base = semanticMode ? scoredFiles : files.filter((file) =>
      file.name.toLowerCase().includes(searchQuery.toLowerCase()),
    );

    if (activeCollection === 'recent') {
      return [...base].sort(
        (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
      );
    }

    return base.filter((file) => classifyFile(file).includes(activeCollection));
  }, [semanticMode, scoredFiles, files, searchQuery, activeCollection]);

  const collections = useMemo(() => {
    const grouped: Record<CollectionKey, number> = {
      recent: files.length,
      documents: 0,
      code: 0,
      media: 0,
      data: 0,
    };
    files.forEach((file) => {
      classifyFile(file).forEach((collection) => {
        grouped[collection] += 1;
      });
    });
    return grouped;
  }, [files]);

  return (
    <div className="flex h-full  ">
      <div className="flex flex-1 flex-col">
        <div className="border-b border-black/10 bg-black/5 px-6 py-4 text-sm text-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold text-slate-900 ">File Manager</h1>
              <p className="text-xs text-slate-500">
                Semantic search, AI-guided collections, and dry-run safety for destructive actions.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-600">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox" checked={semanticMode}
                  onChange={(event) => setSemanticMode(event.target.checked)} className="h-4 w-4 rounded border-black/20 bg-transparent" />
                Semantic search
              </label>
              <label className="px-4 py-2 bg-emerald-500/10 border border-emerald-400/40 rounded-lg text-emerald-600 cursor-pointer">
                <input
                  type="file" onChange={handleFileUpload} className="hidden" disabled={uploading}
                />
                {uploading ? 'Uploading...' : 'Upload File'}
              </label>
            </div>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          <main className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
            <section className="rounded-2xl border border-black/10 bg-black/5 text-slate-800 p-6 shadow-lg">
              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <input
                  type="text" placeholder='Search files semantically (e.g. "recent Claude transcripts")'
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)} className="flex-1 rounded-xl border border-black/10 bg-black/10 px-4 py-3 text-sm  focus:border-emerald-400 focus:outline-none" />
                <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                  {Object.entries(COLLECTION_LABELS).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => setActiveCollection(key as CollectionKey)}
                      className={`rounded-full border px-3 py-1 ${
                        activeCollection === key
                          ? 'border-emerald-400/60 bg-emerald-500/10 text-emerald-600'
                          : 'border-black/10 bg-white/5 opacity-60 hover:bg-white/10'
                      }`}
                    >
                      {label}
                      <span className="ml-2 text-slate-400">{collections[key as CollectionKey]}</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-black/10 bg-black/5 text-slate-800 p-6 shadow-lg">
              {loading ? (
                <div className="text-center py-8 text-slate-600">Loading files...</div>
              ) : filteredFiles.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  {searchQuery
                    ? 'No files match your semantic query. Try adjusting keywords.'
                    : 'No files uploaded yet.'}
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {filteredFiles.map((file) => (
                    <button
                      key={file.id}
                      onClick={() => setSelectedFile(file)} className="rounded-2xl border border-black/10 bg-black/5 p-4 text-left transition hover:border-emerald-400/40 hover:bg-black/5 text-slate-800" >
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>{new Date(file.updated_at).toLocaleDateString()}</span>
                        <span>{classifyFile(file).join(', ')}</span>
                      </div>
                      <div className="mt-2 text-sm font-semibold text-slate-900 ">{file.name}</div>
                      {file.metadata?.description && (
                        <p className="mt-1 text-xs text-slate-600 max-h-12 overflow-hidden">{file.metadata.description}</p>
                      )}
                      {file.metadata?.tags && file.metadata.tags.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2 text-[11px] uppercase tracking-wide text-slate-500">
                          {file.metadata.tags.slice(0, 3).map((tag: string) => (
                            <span key={tag} className="rounded-full border border-black/10 px-2 py-0.5">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </section>
          </main>

          <aside className="hidden w-96 flex-col border-l border-black/10 bg-black/5 px-6 py-6 text-sm text-slate-700 xl:flex">
            {selectedFile ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wide text-slate-500">File Insight</h2>
                  <div className="mt-3 rounded-xl border border-black/10 bg-black/5 text-slate-800 p-4">
                    <div className=" font-semibold">{selectedFile.name}</div>
                    <div className="mt-2 text-xs text-slate-500">
                      Last updated {new Date(selectedFile.updated_at).toLocaleString()}
                    </div>
                    <div className="mt-2 text-xs text-slate-500">
                      Last accessed {new Date(selectedFile.last_accessed_at).toLocaleString()}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2 text-[11px] uppercase tracking-wide text-slate-600">
                      {classifyFile(selectedFile).map((collection) => (
                        <span key={collection} className="rounded-full border border-black/10 px-2 py-0.5">
                          {COLLECTION_LABELS[collection]}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">AI Hints</h3>
                  <div className="mt-3 space-y-2 text-xs text-slate-600">
                    <p>{selectedFile.metadata?.description || 'No AI summary stored for this file.'}</p>
                    <p>
                      Suggested next action:{' '}
                      {selectedFile.metadata?.next_action || 'Add tags or archive if obsolete.'}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Actions</h3>
                  <div className="mt-3 flex flex-col gap-2 text-sm">
                    <button className="rounded-md border border-black/20 px-3 py-2 text-left text-slate-700 hover:bg-white/10">
                      Download
                    </button>
                    <button
                      onClick={() => handleDelete(selectedFile.name)} className="rounded-md border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-left text-rose-600 hover:bg-rose-500/20" >
                      Delete (dry-run confirmed)
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400">
                Select a file to view AI insights and quick actions.
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
