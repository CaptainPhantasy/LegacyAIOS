/**
 * Notes App - Refactored with Repository Pattern
 *
 * This is the refactored version of the Notes app using the Repository pattern.
 * Compare this with the original page.tsx to see the improvements.
 */

'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Link from '@tiptap/extension-link';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import {
  Search,
  Plus,
  Folder,
  Tag,
  Star,
  Trash2,
  Download,
  Sparkles,
  Bold,
  Italic,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Code,
  Quote,
  Undo,
  Redo,
  CheckSquare,
  X
} from 'lucide-react';

// NEW: Import repository instead of direct Supabase
import { notesRepository, noteFoldersRepository, Note, NoteFolder } from '@/lib/repositories/notes.repository';
import { query, filters, combineFilters } from '@/lib/data';

export default function NotesApp() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [folders, setFolders] = useState<NoteFolder[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [showFavorites, setShowFavorites] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [showTagInput, setShowTagInput] = useState(false);
  const [newTag, setNewTag] = useState('');

  // NEW: Load notes using repository
  useEffect(() => {
    (async () => {
      try {
        const [notesData, foldersData] = await Promise.all([
          notesRepository.findAll(
            query<Note>().orderBy('updated_at', 'desc').build()
          ),
          noteFoldersRepository.findAll(
            query<NoteFolder>().orderBy('name', 'asc').build()
          ),
        ]);

        setNotes(notesData);
        setFolders(foldersData);

        if (notesData.length > 0) {
          setSelectedNoteId(notesData[0].id);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load notes');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // NEW: Real-time subscription using repository
  useEffect(() => {
    const unsubscribe = notesRepository.subscribe((event) => {
      if (event.type === 'INSERT') {
        // createNote already prepends the new record; the realtime INSERT for the
        // same row must not add it a second time.
        setNotes((prev) => (prev.some((n) => n.id === event.record.id) ? prev : [event.record, ...prev]));
      } else if (event.type === 'UPDATE') {
        setNotes((prev) => prev.map((n) => (n.id === event.record.id ? event.record : n)));
      } else if (event.type === 'DELETE') {
        setNotes((prev) => prev.filter((n) => n.id !== event.record.id));
      }
    });

    return () => unsubscribe();
  }, []);

  const selectedNote = useMemo(
    () => notes.find((note) => note.id === selectedNoteId) || null,
    [notes, selectedNoteId]
  );

  // TipTap editor
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: 'Start writing your note...',
      }),
      Link.configure({
        openOnClick: false,
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
    ],
    content: selectedNote?.content || { type: 'doc', content: [{ type: 'paragraph' }] },
    onUpdate: ({ editor }) => {
      if (selectedNote) {
        debouncedSave(selectedNote.id, selectedNote.title, editor.getJSON(), editor.getText());
      }
    },
  });

  // Update editor when note changes
  // Content is loaded only when the user switches notes (keyed on the note
  // id), so the latest note is read through a ref rather than re-running on
  // every keystroke, which would reset the cursor.
  const selectedNoteRef = useRef(selectedNote);
  selectedNoteRef.current = selectedNote;
  useEffect(() => {
    const note = selectedNoteRef.current;
    if (editor && note) {
      editor.commands.setContent(note.content);
    }
  }, [selectedNote?.id, editor]);

  // NEW: Debounced save using repository
  const saveTimerRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const debouncedSave = useCallback(
    (id: string, title: string, content: any, text: string) => {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
          setSaving(true);
          try {
            // Repository handles the update and returns the updated record
            const updated = await notesRepository.update(id, {
              content,
              content_text: text,
              title: title || 'Untitled Note',
            });

            // Update local state with the returned data
            setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
          } catch (err: any) {
            setError(err.message || 'Failed to save note');
          } finally {
            setSaving(false);
          }
      }, 1000);
    },
    // State setters are stable and the timer lives in a ref.
    []
  );

  // NEW: Filter notes using repository helpers
  const filteredNotes = useMemo(() => {
    let filtered = notes;

    if (showFavorites) {
      filtered = filtered.filter((n) => n.is_favorite);
    }

    if (selectedFolder) {
      filtered = filtered.filter((n) => n.folder_id === selectedFolder);
    }

    if (selectedTags.length > 0) {
      filtered = filtered.filter((n) => selectedTags.every((tag) => n.tags.includes(tag)));
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (n) =>
          n.title.toLowerCase().includes(query) ||
          n.content_text.toLowerCase().includes(query) ||
          n.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    }

    return filtered;
  }, [notes, showFavorites, selectedFolder, selectedTags, searchQuery]);

  // Get all unique tags
  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    notes.forEach((note) => {
      note.tags.forEach((tag) => tagSet.add(tag));
    });
    return Array.from(tagSet).sort();
  }, [notes]);

  // NEW: Create note using repository
  const createNote = async () => {
    try {
      const created = await notesRepository.create({
        title: 'Untitled Note',
        content: { type: 'doc', content: [{ type: 'paragraph' }] },
        content_text: '',
        tags: [],
        folder_id: null,
        is_favorite: false,
      });

      setNotes((prev) => [created, ...prev]);
      setSelectedNoteId(created.id);
    } catch (err: any) {
      setError(err.message || 'Failed to create note');
    }
  };

  // NEW: Delete note using repository
  const deleteNote = async (id: string) => {
    if (!confirm('Are you sure you want to delete this note?')) return;

    try {
      await notesRepository.delete(id);

      setNotes((prev) => prev.filter((n) => n.id !== id));
      if (selectedNoteId === id) {
        setSelectedNoteId(notes.filter((n) => n.id !== id)[0]?.id || null);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to delete note');
    }
  };

  // NEW: Toggle favorite using repository helper
  const toggleFavorite = async (id: string) => {
    try {
      const updated = await notesRepository.toggleFavorite(id);
      setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
    } catch (err: any) {
      setError(err.message || 'Failed to update favorite');
    }
  };

  // Update note title
  const updateTitle = async (id: string, title: string) => {
    try {
      await notesRepository.update(id, { title });
      setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, title } : n)));
    } catch (err: any) {
      setError(err.message || 'Failed to update title');
    }
  };

  // NEW: Add tag using repository helper
  const addTag = async (noteId: string, tag: string) => {
    try {
      const updated = await notesRepository.addTag(noteId, tag);
      setNotes((prev) => prev.map((n) => (n.id === noteId ? updated : n)));
    } catch (err: any) {
      setError(err.message || 'Failed to add tag');
    }
  };

  // NEW: Remove tag using repository helper
  const removeTag = async (noteId: string, tag: string) => {
    try {
      const updated = await notesRepository.removeTag(noteId, tag);
      setNotes((prev) => prev.map((n) => (n.id === noteId ? updated : n)));
    } catch (err: any) {
      setError(err.message || 'Failed to remove tag');
    }
  };

  // AI: Generate summary (unchanged, uses API)
  const generateSummary = async () => {
    if (!selectedNote) return;

    setAiLoading(true);
    try {
      const response = await fetch('/api/ai/respond', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'openai/gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: 'You are a helpful assistant that creates concise summaries of notes. Provide a 2-3 sentence summary.',
            },
            {
              role: 'user',
              content: `Please summarize this note:\n\nTitle: ${selectedNote.title}\n\nContent:\n${selectedNote.content_text}`,
            },
          ],
          max_tokens: 200,
        }),
      });

      if (!response.ok) throw new Error(await response.text());

      const data = await response.json();
      alert(`Summary:\n\n${data.content}`);
    } catch (err: any) {
      setError(err.message || 'Failed to generate summary');
    } finally {
      setAiLoading(false);
    }
  };

  // AI: Suggest tags (unchanged, uses API)
  const suggestTags = async () => {
    if (!selectedNote) return;

    setAiLoading(true);
    try {
      const response = await fetch('/api/ai/respond', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'openai/gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: 'You are a helpful assistant that suggests relevant tags for notes. Provide 3-5 concise, lowercase tags separated by commas.',
            },
            {
              role: 'user',
              content: `Suggest tags for this note:\n\nTitle: ${selectedNote.title}\n\nContent:\n${selectedNote.content_text}`,
            },
          ],
          max_tokens: 50,
        }),
      });

      if (!response.ok) throw new Error(await response.text());

      const data = await response.json();
      const suggestedTags = data.content.split(',').map((t: string) => t.trim().toLowerCase());

      // Add suggested tags
      for (const tag of suggestedTags) {
        if (tag && !selectedNote.tags.includes(tag)) {
          await addTag(selectedNote.id, tag);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to suggest tags');
    } finally {
      setAiLoading(false);
    }
  };

  // Export note as markdown
  const exportAsMarkdown = () => {
    if (!selectedNote || !editor) return;

    const text = editor.getText();
    const blob = new Blob([`# ${selectedNote.title}\n\n${text}`], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedNote.title}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Export note as plain text
  const exportAsText = () => {
    if (!selectedNote || !editor) return;

    const text = editor.getText();
    const blob = new Blob([`${selectedNote.title}\n\n${text}`], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedNote.title}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center bg-black/5 text-slate-600">
        <div className="text-center">
          <div className="mb-2 text-sm">Loading notes...</div>
        </div>
      </div>
    );
  }

  // UI is identical to original - only the data layer changed
  return (
    <div className="flex h-full overflow-hidden">
      {/* Sidebar */}
      <aside className="w-80 border-r border-black/10 bg-black/5 text-slate-800 flex flex-col">
        {/* Header */}
        <div className="border-b border-black/10 px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">Notes</h1>
            <button
              onClick={createNote}
              className="rounded-md bg-emerald-500 p-2 text-white hover:bg-emerald-400 transition"
              title="New Note"
            >
              <Plus size={16} />
            </button>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Search notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-md border border-black/10 bg-white/50 pl-9 pr-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
            />
          </div>

          {/* Filters */}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() => setShowFavorites(!showFavorites)}
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs transition ${
                showFavorites
                  ? 'bg-amber-500/20 text-amber-700'
                  : 'bg-white/50 text-slate-600 hover:bg-white'
              }`}
            >
              <Star size={12} fill={showFavorites ? 'currentColor' : 'none'} />
              Favorites
            </button>
          </div>
        </div>

        {/* Notes List */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
          {filteredNotes.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-4">
              {searchQuery ? 'No notes found' : 'No notes yet. Create one to get started.'}
            </p>
          ) : (
            filteredNotes.map((note) => (
              <div
                key={note.id}
                className={`rounded-lg border px-3 py-3 text-sm cursor-pointer transition ${
                  selectedNoteId === note.id
                    ? 'border-emerald-400/60 bg-emerald-500/10'
                    : 'border-black/10 bg-white/30 hover:bg-white/50'
                }`}
                onClick={() => setSelectedNoteId(note.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-slate-900 truncate">{note.title}</div>
                    <div className="mt-1 text-xs text-slate-500 line-clamp-2">
                      {note.content_text || 'Empty note'}
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(note.id);
                    }}
                    className="ml-2 text-slate-400 hover:text-amber-500"
                  >
                    <Star size={14} fill={note.is_favorite ? 'currentColor' : 'none'} />
                  </button>
                </div>

                {note.tags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {note.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] text-emerald-700"
                      >
                        {tag}
                      </span>
                    ))}
                    {note.tags.length > 3 && (
                      <span className="text-[10px] text-slate-400">+{note.tags.length - 3}</span>
                    )}
                  </div>
                )}

                <div className="mt-2 text-[10px] text-slate-400">
                  {new Date(note.updated_at).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Status */}
        <div className="border-t border-black/10 px-4 py-2 text-[10px] text-slate-400">
          {saving ? 'Saving...' : error ? `Error: ${error}` : `${notes.length} notes`}
        </div>
      </aside>

      {/* Main Editor - UI identical to original */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {selectedNote ? (
          <>
            {/* Editor Header */}
            <div className="border-b border-black/10 bg-white/50 px-6 py-4">
              <div className="flex items-center justify-between mb-3">
                <input
                  type="text"
                  value={selectedNote.title}
                  onChange={(e) => {
                    const newTitle = e.target.value;
                    setNotes((prev) => prev.map((n) => (n.id === selectedNote.id ? { ...n, title: newTitle } : n)));
                    debouncedSave(selectedNote.id, newTitle, selectedNote.content, selectedNote.content_text);
                  }}
                  className="flex-1 text-2xl font-semibold text-slate-900 bg-transparent border-none focus:outline-none"
                />

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowAIPanel(!showAIPanel)}
                    className="rounded-md border border-black/10 bg-white/50 px-3 py-2 text-sm hover:bg-emerald-500/10 hover:border-emerald-400/50 transition"
                  >
                    <Sparkles size={16} className="inline mr-1" />
                    AI
                  </button>

                  <button
                    onClick={exportAsMarkdown}
                    className="rounded-md border border-black/10 bg-white/50 p-2 text-sm hover:bg-white transition"
                    title="Export as Markdown"
                  >
                    <Download size={16} />
                  </button>

                  <button
                    onClick={() => deleteNote(selectedNote.id)}
                    className="rounded-md border border-black/10 bg-white/50 p-2 text-sm hover:bg-rose-500/10 hover:border-rose-400/50 hover:text-rose-600 transition"
                    title="Delete Note"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {/* Tags */}
              <div className="flex items-center gap-2 flex-wrap">
                {selectedNote.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 px-2 py-1 text-xs text-emerald-700"
                  >
                    <Tag size={10} />
                    {tag}
                    <button onClick={() => removeTag(selectedNote.id, tag)} className="ml-1 hover:text-rose-600">
                      <X size={10} />
                    </button>
                  </span>
                ))}

                {showTagInput ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newTag.trim()) {
                          addTag(selectedNote.id, newTag.trim().toLowerCase());
                          setNewTag('');
                          setShowTagInput(false);
                        } else if (e.key === 'Escape') {
                          setNewTag('');
                          setShowTagInput(false);
                        }
                      }}
                      placeholder="Tag name..."
                      className="rounded border border-emerald-400 px-2 py-1 text-xs focus:outline-none"
                      autoFocus
                    />
                  </div>
                ) : (
                  <button
                    onClick={() => setShowTagInput(true)}
                    className="inline-flex items-center gap-1 rounded-md border border-dashed border-black/20 px-2 py-1 text-xs text-slate-500 hover:border-emerald-400 hover:text-emerald-600"
                  >
                    <Plus size={10} />
                    Add tag
                  </button>
                )}
              </div>
            </div>

            {/* Toolbar */}
            {editor && (
              <div className="border-b border-black/10 bg-white/30 px-6 py-2 flex items-center gap-1">
                <button
                  onClick={() => editor.chain().focus().toggleBold().run()}
                  className={`rounded p-1.5 hover:bg-black/10 ${editor.isActive('bold') ? 'bg-black/10' : ''}`}
                  title="Bold"
                >
                  <Bold size={16} />
                </button>
                <button
                  onClick={() => editor.chain().focus().toggleItalic().run()}
                  className={`rounded p-1.5 hover:bg-black/10 ${editor.isActive('italic') ? 'bg-black/10' : ''}`}
                  title="Italic"
                >
                  <Italic size={16} />
                </button>

                <div className="w-px h-6 bg-black/10 mx-1" />

                <button
                  onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                  className={`rounded p-1.5 hover:bg-black/10 ${editor.isActive('heading', { level: 1 }) ? 'bg-black/10' : ''}`}
                  title="Heading 1"
                >
                  <Heading1 size={16} />
                </button>
                <button
                  onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                  className={`rounded p-1.5 hover:bg-black/10 ${editor.isActive('heading', { level: 2 }) ? 'bg-black/10' : ''}`}
                  title="Heading 2"
                >
                  <Heading2 size={16} />
                </button>

                <div className="w-px h-6 bg-black/10 mx-1" />

                <button
                  onClick={() => editor.chain().focus().toggleBulletList().run()}
                  className={`rounded p-1.5 hover:bg-black/10 ${editor.isActive('bulletList') ? 'bg-black/10' : ''}`}
                  title="Bullet List"
                >
                  <List size={16} />
                </button>
                <button
                  onClick={() => editor.chain().focus().toggleOrderedList().run()}
                  className={`rounded p-1.5 hover:bg-black/10 ${editor.isActive('orderedList') ? 'bg-black/10' : ''}`}
                  title="Numbered List"
                >
                  <ListOrdered size={16} />
                </button>
                <button
                  onClick={() => editor.chain().focus().toggleTaskList().run()}
                  className={`rounded p-1.5 hover:bg-black/10 ${editor.isActive('taskList') ? 'bg-black/10' : ''}`}
                  title="Task List"
                >
                  <CheckSquare size={16} />
                </button>

                <div className="w-px h-6 bg-black/10 mx-1" />

                <button
                  onClick={() => editor.chain().focus().toggleCodeBlock().run()}
                  className={`rounded p-1.5 hover:bg-black/10 ${editor.isActive('codeBlock') ? 'bg-black/10' : ''}`}
                  title="Code Block"
                >
                  <Code size={16} />
                </button>
                <button
                  onClick={() => editor.chain().focus().toggleBlockquote().run()}
                  className={`rounded p-1.5 hover:bg-black/10 ${editor.isActive('blockquote') ? 'bg-black/10' : ''}`}
                  title="Quote"
                >
                  <Quote size={16} />
                </button>

                <div className="flex-1" />

                <button
                  onClick={() => editor.chain().focus().undo().run()}
                  disabled={!editor.can().undo()}
                  className="rounded p-1.5 hover:bg-black/10 disabled:opacity-30"
                  title="Undo"
                >
                  <Undo size={16} />
                </button>
                <button
                  onClick={() => editor.chain().focus().redo().run()}
                  disabled={!editor.can().redo()}
                  className="rounded p-1.5 hover:bg-black/10 disabled:opacity-30"
                  title="Redo"
                >
                  <Redo size={16} />
                </button>
              </div>
            )}

            {/* Editor */}
            <div className="flex-1 overflow-y-auto">
              <div className="max-w-4xl mx-auto px-6 py-6">
                <EditorContent
                  editor={editor}
                  className="prose prose-slate max-w-none focus:outline-none [&_.ProseMirror]:min-h-[500px] [&_.ProseMirror]:focus:outline-none [&_.ProseMirror_p.is-editor-empty:first-child::before]:content-[attr(data-placeholder)] [&_.ProseMirror_p.is-editor-empty:first-child::before]:text-slate-400 [&_.ProseMirror_p.is-editor-empty:first-child::before]:float-left [&_.ProseMirror_p.is-editor-empty:first-child::before]:h-0 [&_.ProseMirror_p.is-editor-empty:first-child::before]:pointer-events-none"
                />
              </div>
            </div>
          </>
        ) : (
          <div className="flex h-full items-center justify-center text-slate-500">
            <div className="text-center">
              <div className="mb-2 text-lg">No note selected</div>
              <p className="text-sm">Create or select a note to start editing</p>
            </div>
          </div>
        )}
      </main>

      {/* AI Panel */}
      {showAIPanel && selectedNote && (
        <aside className="w-80 border-l border-black/10 bg-black/5 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">AI Tools</h3>
            <button onClick={() => setShowAIPanel(false)} className="text-slate-400 hover:text-slate-600">
              <X size={16} />
            </button>
          </div>

          <div className="space-y-3">
            <button
              onClick={generateSummary}
              disabled={aiLoading}
              className="w-full rounded-lg border border-black/10 bg-white/50 px-4 py-3 text-left text-sm hover:bg-emerald-500/10 hover:border-emerald-400/50 transition disabled:opacity-50"
            >
              <div className="font-semibold text-slate-900">Generate Summary</div>
              <p className="mt-1 text-xs text-slate-500">Create a concise summary of this note</p>
            </button>

            <button
              onClick={suggestTags}
              disabled={aiLoading}
              className="w-full rounded-lg border border-black/10 bg-white/50 px-4 py-3 text-left text-sm hover:bg-emerald-500/10 hover:border-emerald-400/50 transition disabled:opacity-50"
            >
              <div className="font-semibold text-slate-900">Suggest Tags</div>
              <p className="mt-1 text-xs text-slate-500">AI will suggest relevant tags for this note</p>
            </button>

            <button
              onClick={exportAsText}
              className="w-full rounded-lg border border-black/10 bg-white/50 px-4 py-3 text-left text-sm hover:bg-blue-500/10 hover:border-blue-400/50 transition"
            >
              <div className="font-semibold text-slate-900">Export as Text</div>
              <p className="mt-1 text-xs text-slate-500">Download as plain text file</p>
            </button>
          </div>

          {aiLoading && (
            <div className="mt-4 text-xs text-slate-500 text-center">Processing...</div>
          )}
        </aside>
      )}
    </div>
  );
}
