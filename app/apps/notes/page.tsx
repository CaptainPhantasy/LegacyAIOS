'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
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

const supabase = createClientComponentClient();

interface Note {
  id: string;
  user_id: string;
  title: string;
  content: any; // TipTap JSON content
  content_text: string;
  tags: string[];
  folder_id: string | null;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

interface Folder {
  id: string;
  user_id: string;
  name: string;
  parent_id: string | null;
  created_at: string;
}

const emptyNote = (userId: string): Omit<Note, 'id' | 'created_at' | 'updated_at'> => ({
  user_id: userId,
  title: 'Untitled Note',
  content: { type: 'doc', content: [{ type: 'paragraph' }] },
  content_text: '',
  tags: [],
  folder_id: null,
  is_favorite: false,
});

export default function NotesApp() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [showFavorites, setShowFavorites] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [showTagInput, setShowTagInput] = useState(false);
  const [newTag, setNewTag] = useState('');

  // Load notes and folders
  useEffect(() => {
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          setError('Not authenticated');
          setLoading(false);
          return;
        }
        setUserId(session.user.id);

        const [notesRes, foldersRes] = await Promise.all([
          supabase
            .from('notes')
            .select('*')
            .order('updated_at', { ascending: false }),
          supabase
            .from('notes_folders')
            .select('*')
            .order('name'),
        ]);

        if (notesRes.error) throw notesRes.error;
        if (foldersRes.error) throw foldersRes.error;

        setNotes(notesRes.data || []);
        setFolders(foldersRes.data || []);

        if (notesRes.data && notesRes.data.length > 0) {
          setSelectedNoteId(notesRes.data[0].id);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load notes');
      } finally {
        setLoading(false);
      }
    })();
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

  // Debounced save
  const saveTimerRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const debouncedSave = useCallback(
    (id: string, title: string, content: any, text: string) => {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
          setSaving(true);
          try {
            const { error } = await supabase
              .from('notes')
              .update({
                content,
                content_text: text,
                title: title || 'Untitled Note'
              })
              .eq('id', id);

            if (error) throw error;

            // Update local state
            setNotes(prev => prev.map(n =>
              n.id === id
                ? { ...n, content, content_text: text, title, updated_at: new Date().toISOString() }
                : n
            ));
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

  // Filter notes
  const filteredNotes = useMemo(() => {
    let filtered = notes;

    if (showFavorites) {
      filtered = filtered.filter(n => n.is_favorite);
    }

    if (selectedFolder) {
      filtered = filtered.filter(n => n.folder_id === selectedFolder);
    }

    if (selectedTags.length > 0) {
      filtered = filtered.filter(n =>
        selectedTags.every(tag => n.tags.includes(tag))
      );
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(n =>
        n.title.toLowerCase().includes(query) ||
        n.content_text.toLowerCase().includes(query) ||
        n.tags.some(tag => tag.toLowerCase().includes(query))
      );
    }

    return filtered;
  }, [notes, showFavorites, selectedFolder, selectedTags, searchQuery]);

  // Get all unique tags
  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    notes.forEach(note => {
      note.tags.forEach(tag => tagSet.add(tag));
    });
    return Array.from(tagSet).sort();
  }, [notes]);

  // Create new note
  const createNote = async () => {
    if (!userId) return;

    try {
      const newNoteData = emptyNote(userId);
      const { data, error } = await supabase
        .from('notes')
        .insert([newNoteData])
        .select()
        .single();

      if (error) throw error;

      setNotes(prev => [data, ...prev]);
      setSelectedNoteId(data.id);
    } catch (err: any) {
      setError(err.message || 'Failed to create note');
    }
  };

  // Delete note
  const deleteNote = async (id: string) => {
    if (!confirm('Are you sure you want to delete this note?')) return;

    try {
      const { error } = await supabase
        .from('notes')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setNotes(prev => prev.filter(n => n.id !== id));
      if (selectedNoteId === id) {
        setSelectedNoteId(notes.filter(n => n.id !== id)[0]?.id || null);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to delete note');
    }
  };

  // Toggle favorite
  const toggleFavorite = async (id: string, isFavorite: boolean) => {
    try {
      const { error } = await supabase
        .from('notes')
        .update({ is_favorite: !isFavorite })
        .eq('id', id);

      if (error) throw error;

      setNotes(prev => prev.map(n =>
        n.id === id ? { ...n, is_favorite: !isFavorite } : n
      ));
    } catch (err: any) {
      setError(err.message || 'Failed to update favorite');
    }
  };

  // Update note title
  const updateTitle = async (id: string, title: string) => {
    try {
      const { error } = await supabase
        .from('notes')
        .update({ title })
        .eq('id', id);

      if (error) throw error;

      setNotes(prev => prev.map(n =>
        n.id === id ? { ...n, title } : n
      ));
    } catch (err: any) {
      setError(err.message || 'Failed to update title');
    }
  };

  // Add tag to note
  const addTag = async (noteId: string, tag: string) => {
    const note = notes.find(n => n.id === noteId);
    if (!note || note.tags.includes(tag)) return;

    const newTags = [...note.tags, tag];
    try {
      const { error } = await supabase
        .from('notes')
        .update({ tags: newTags })
        .eq('id', noteId);

      if (error) throw error;

      setNotes(prev => prev.map(n =>
        n.id === noteId ? { ...n, tags: newTags } : n
      ));
    } catch (err: any) {
      setError(err.message || 'Failed to add tag');
    }
  };

  // Remove tag from note
  const removeTag = async (noteId: string, tag: string) => {
    const note = notes.find(n => n.id === noteId);
    if (!note) return;

    const newTags = note.tags.filter(t => t !== tag);
    try {
      const { error } = await supabase
        .from('notes')
        .update({ tags: newTags })
        .eq('id', noteId);

      if (error) throw error;

      setNotes(prev => prev.map(n =>
        n.id === noteId ? { ...n, tags: newTags } : n
      ));
    } catch (err: any) {
      setError(err.message || 'Failed to remove tag');
    }
  };

  // AI: Generate summary
  const generateSummary = async () => {
    if (!selectedNote) return;

    setAiLoading(true);
    try {
      const { aiClient } = await import('@/lib/ai/client');

      const result = await aiClient.analyze(
        `Title: ${selectedNote.title}\n\nContent:\n${selectedNote.content_text}`,
        'summary',
        { maxLength: 100, model: 'openai/gpt-4o-mini' }
      );

      if ('summary' in result) {
        alert(`Summary:\n\n${result.summary}`);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to generate summary');
    } finally {
      setAiLoading(false);
    }
  };

  // AI: Suggest tags
  const suggestTags = async () => {
    if (!selectedNote) return;

    setAiLoading(true);
    try {
      const { aiClient } = await import('@/lib/ai/client');

      const result = await aiClient.analyze(
        `Title: ${selectedNote.title}\n\nContent:\n${selectedNote.content_text}`,
        'tags',
        { count: 5, model: 'openai/gpt-4o-mini' }
      );

      if ('tags' in result) {
        // Add suggested tags
        for (const tag of result.tags) {
          if (tag && !selectedNote.tags.includes(tag.toLowerCase())) {
            await addTag(selectedNote.id, tag.toLowerCase());
          }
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
                      toggleFavorite(note.id, note.is_favorite);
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

      {/* Main Editor */}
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
                    setNotes(prev => prev.map(n =>
                      n.id === selectedNote.id ? { ...n, title: newTitle } : n
                    ));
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
                    <button
                      onClick={() => removeTag(selectedNote.id, tag)}
                      className="ml-1 hover:text-rose-600"
                    >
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
            <div className="mt-4 text-xs text-slate-500 text-center">
              Processing...
            </div>
          )}
        </aside>
      )}
    </div>
  );
}